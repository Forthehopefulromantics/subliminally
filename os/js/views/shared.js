/* views/shared.js — pieces several screens use: task rows and editors, the event
   editor (with conflict and capacity approval), and quick capture. */
import { app, AREAS, AREA_LABEL } from '../core.js';
import { h, icon, field, selectEl, openSheet, confirmSheet, toast, money } from '../ui.js';
import { fmtDate, fmtTime, localDateOf, zonedToUtc, localMinutesOf, minutesToHm, addDays } from '../dates.js';
import { conflictsWith, weeklyLoad, suggestSlot } from '../calendar.js';

export const rerender = () => app.render();
export const A = (a) => AREA_LABEL[a] || a;

export function checkBtn(on, label, onclick) {
  return h('button', { class: `check ${on ? 'on' : ''}`, role: 'checkbox', 'aria-checked': on ? 'true' : 'false', 'aria-label': label, onclick }, on ? icon('check') : null);
}

export function taskRow(t, { showDate = true } = {}) {
  const today = app.today();
  const day = t.due_date;
  const late = day && day < today && t.status !== 'done';
  const done = t.status === 'done';
  return h('div', { class: `item ${done ? 'done' : ''}`, 'data-task': t.id },
    checkBtn(done, `${done ? 'Mark not done' : 'Complete'}: ${t.title}`, async () => {
      if (done) await app.save('tasks', { ...t, status: 'todo', completed_at: null }); else await app.completeTask(t);
      rerender();
    }),
    h('div', { class: 'body' },
      h('button', { class: 'link t', style: 'text-decoration:none;color:inherit;text-align:left;font-size:15px', onclick: () => openTaskSheet(t) }, t.priority === 1 ? '★ ' : '', t.title),
      h('div', { class: 'm' }, [A(t.area), showDate && day ? ` · due ${fmtDate(day)}` : '', t.scheduled_date ? ` · planned ${fmtDate(t.scheduled_date)}` : '', t.est_minutes ? ` · ${t.est_minutes} min` : '', t.repeat ? ` · repeats ${t.repeat}` : '']),
      late ? h('span', { class: 'pill bad' }, 'overdue') : null));
}

export function openTaskSheet(task, defaults) {
  const t = task || { title: '', status: 'todo', priority: 0, area: 'life', ...defaults };
  const f = {
    title: h('input', { type: 'text', value: t.title, required: true, 'aria-label': 'Task' }),
    notes: h('textarea', { value: t.notes || '' }),
    due: h('input', { type: 'date', value: t.due_date || '' }),
    sched: h('input', { type: 'date', value: t.scheduled_date || '' }),
    est: h('input', { type: 'number', min: 0, step: 5, value: t.est_minutes || '' }),
    area: selectEl(AREAS.map((a) => [a, A(a)]), t.area),
    pri: selectEl([[0, 'Normal'], [1, 'Top priority (shows in today\'s three)']], String(t.priority || 0)),
    repeat: selectEl([['', 'Does not repeat'], ['daily', 'Daily'], ['weekdays', 'Weekdays'], ['weekly', 'Weekly'], ['monthly', 'Monthly']], t.repeat || ''),
    goal: selectEl([['', 'No goal'], ...app.get('goals').filter((g) => !g.archived_at).map((g) => [g.id, g.title])], t.goal_id || ''),
  };
  const save = async () => {
    if (!f.title.value.trim()) { toast('Give the task a name first.', 'bad'); return; }
    const row = { ...t, title: f.title.value.trim(), notes: f.notes.value || null, due_date: f.due.value || null, scheduled_date: f.sched.value || null,
      est_minutes: f.est.value ? Number(f.est.value) : null, area: f.area.value, priority: Number(f.pri.value), repeat: f.repeat.value || null, goal_id: f.goal.value || null,
      status: t.status || 'todo', sort: t.sort || 0, data: t.data || {} };
    if (await app.save('tasks', row)) { s.close(); rerender(); }
  };
  const body = h('div', { class: 'stack' },
    h('div', { class: 'form cols' },
      field('Task', f.title, 'full'), field('Due date', f.due), field('Planned for', f.sched), field('Estimate (minutes)', f.est), field('Area', f.area),
      field('Priority', f.pri), field('Repeat', f.repeat), field('Quarterly goal', f.goal, 'full'), field('Notes', f.notes, 'full')),
    h('div', { class: 'row' },
      h('button', { class: 'btn', onclick: save }, task ? 'Save task' : 'Add task'),
      task && task.status !== 'done' ? h('button', { class: 'btn ghost', onclick: async () => { await app.completeTask(task); s.close(); rerender(); } }, 'Mark done') : null,
      task ? h('button', { class: 'btn ghost', title: 'Move to tomorrow', onclick: async () => { await app.save('tasks', { ...task, scheduled_date: addDays(app.today(), 1), due_date: task.due_date && task.due_date < addDays(app.today(), 1) ? addDays(app.today(), 1) : task.due_date }); s.close(); rerender(); } }, 'Reschedule to tomorrow') : null,
      task ? h('button', { class: 'btn danger', onclick: async () => { if (await confirmSheet('Delete task?', `“${task.title}” will be removed. This cannot be undone.`, 'Delete', true)) { await app.remove('tasks', task.id); s.close(); rerender(); } } }, 'Delete') : null));
  const s = openSheet(task ? 'Edit task' : 'New task', body);
}

/* ---------------------------------------------------------------- events */

export function eventKinds() { return [['block', 'Work or focus block'], ['appointment', 'Appointment'], ['therapy', 'Therapy'], ['class', 'Class or lesson'], ['routine', 'Routine'], ['deadline', 'Deadline (all day)']]; }

export function openEventSheet(event, defaults) {
  const tz = app.tz();
  /* `defaults` carries UI hints (date, startMin, minutes, taskId) as well as row fields.
     Only the row fields may reach the database, so the hints are taken out here. */
  const { date: dDate, startMin: dStart, minutes: dMinutes, taskId, ...rowDefaults } = defaults || {};
  const base = event || { title: '', kind: 'block', area: 'solar', status: 'planned', all_day: false, location: null, notes: null, ...rowDefaults, data: taskId ? { task_id: taskId } : {} };
  const date = event ? localDateOf(event.start_at, tz) : dDate || app.today();
  const startM = event && !event.all_day ? localMinutesOf(event.start_at, tz) : dStart ?? 9 * 60;
  const endM = event && !event.all_day ? localMinutesOf(event.end_at, tz) : startM + (dMinutes || 60);
  const f = {
    title: h('input', { type: 'text', value: base.title }), date: h('input', { type: 'date', value: date }),
    start: h('input', { type: 'time', value: minutesToHm(startM) }), end: h('input', { type: 'time', value: minutesToHm(endM % 1440) }),
    kind: selectEl(eventKinds(), base.kind), area: selectEl(AREAS.map((a) => [a, A(a)]), base.area),
    loc: h('input', { type: 'text', value: base.location || '' }), notes: h('textarea', { value: base.notes || '' }),
    status: selectEl([['planned', 'Planned'], ['done', 'Done'], ['skipped', 'Skipped']], base.status),
  };
  const warn = h('div', { class: 'stack', 'aria-live': 'polite' });
  const build = () => {
    const allDay = f.kind.value === 'deadline';
    const start_at = zonedToUtc(f.date.value, allDay ? '00:00' : f.start.value, tz);
    let end_at = zonedToUtc(f.date.value, allDay ? '23:59' : f.end.value, tz);
    if (new Date(end_at) <= new Date(start_at)) end_at = new Date(new Date(start_at).getTime() + 3600e3).toISOString();
    return { ...base, title: f.title.value.trim(), kind: f.kind.value, area: f.area.value, all_day: allDay, start_at, end_at, location: f.loc.value || null, notes: f.notes.value || null, status: f.status.value, data: base.data || {} };
  };
  const save = async () => {
    if (!f.title.value.trim()) { toast('Give it a title first.', 'bad'); return; }
    if (!f.date.value) { toast('Pick a date.', 'bad'); return; }
    const row = build(); const others = app.get('events');
    if (row.status !== 'skipped' && !row.all_day) {
      const hits = conflictsWith(row, others);
      if (hits.length) {
        const gap = suggestSlot(others.filter((e) => e.id !== row.id), f.date.value, tz, Math.round((new Date(row.end_at) - new Date(row.start_at)) / 60000));
        const msg = `This overlaps ${hits.map((e) => `“${e.title}” (${fmtTime(e.start_at, tz)})`).join(', ')}.` + (gap ? ` The next free ${Math.round((new Date(row.end_at) - new Date(row.start_at)) / 60000)}-minute gap that day starts at ${fmtTime(gap.start_at, tz)}.` : '');
        if (!(await confirmSheet('Schedule conflict', msg, 'Schedule anyway'))) return;
      }
    }
    if (row.kind === 'block' && row.status !== 'skipped') {
      const cap = app.settings().capacity || {};
      const before = weeklyLoad(others.filter((e) => e.id !== row.id), f.date.value, tz, cap);
      const after = weeklyLoad([...others.filter((e) => e.id !== row.id), row], f.date.value, tz, cap);
      const area = row.area === 'product' ? 'fthr' : row.area;
      const rowAfter = after.rows.find((r) => r.area === area);
      if (rowAfter && rowAfter.over && !(before.rows.find((r) => r.area === area) || {}).over) {
        if (!(await confirmSheet('Over your weekly capacity', `This takes ${A(area)} to ${rowAfter.planned}h against your ${rowAfter.capacity}h budget for the week. Schedule it anyway?`, 'Approve and schedule'))) return;
      }
    }
    const savedEv = await app.save('events', row);
    if (savedEv) {
      const tid = savedEv.data && savedEv.data.task_id, tk = tid && app.find('tasks', tid);
      if (tk && tk.scheduled_date !== f.date.value) await app.save('tasks', { ...tk, scheduled_date: f.date.value });
      s.close(); rerender();
    }
  };
  const live = () => {
    warn.replaceChildren();
    if (!f.date.value) return; const row = build();
    if (row.kind !== 'deadline') { const hits = conflictsWith(row, app.get('events')); if (hits.length) warn.append(h('div', { class: 'note warn' }, `Overlaps: ${hits.map((e) => e.title).join(', ')}`)); }
  };
  [f.date, f.start, f.end, f.kind].forEach((el) => el.addEventListener('change', live));
  const body = h('div', { class: 'stack' },
    h('div', { class: 'form cols' }, field('Title', f.title, 'full'), field('Date', f.date), field('Type', f.kind), field('Starts', f.start), field('Ends', f.end),
      field('Area', f.area), field('Status', f.status), field('Location', f.loc, 'full'), field('Notes', f.notes, 'full')),
    h('p', { class: 'tiny muted' }, `Times are in ${tz}.`), warn,
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: save }, event ? 'Save' : 'Add to calendar'),
      event ? h('button', { class: 'btn danger', onclick: async () => { if (await confirmSheet('Delete this event?', `“${event.title}” will be removed.`, 'Delete', true)) { await app.remove('events', event.id); s.close(); rerender(); } } }, 'Delete') : null));
  const s = openSheet(event ? 'Edit event' : 'New event', body); live();
}

/* --------------------------------------------------------- quick capture */

export function openCapture(kind0) {
  let kind = kind0 || 'task';
  const kinds = [['task', 'Task'], ['expense', 'Expense'], ['idea', 'Idea'], ['note', 'Note'], ['contact', 'Contact'], ['opportunity', 'Opportunity']];
  const text = h('textarea', { 'aria-label': 'What to capture', placeholder: '', style: 'min-height:72px' });
  const extra = h('div', { class: 'form cols' });
  const chips = h('div', { class: 'tabs', role: 'group', 'aria-label': 'Capture type' });
  const hint = h('p', { class: 'tiny muted' });
  const ex = {
    due: h('input', { type: 'date' }), amount: h('input', { type: 'number', step: '0.01', min: 0, placeholder: '0.00' }),
    account: selectEl([['', 'No account'], ...app.get('accounts').filter((a) => !a.archived_at).map((a) => [a.id, a.name])], ''),
    disc: h('input', { type: 'checkbox' }),
  };
  const draw = () => {
    chips.replaceChildren(...kinds.map(([k, l]) => h('button', { class: 'chip', 'aria-pressed': String(k === kind), onclick: () => { kind = k; draw(); } }, l)));
    extra.replaceChildren();
    text.placeholder = { task: 'What needs doing?', expense: 'What was it for? (e.g. Coffee)', idea: 'The idea, as it came', note: 'Note', contact: 'Name and how you know them', opportunity: 'Who or what, and the next step' }[kind];
    if (kind === 'task') extra.append(field('Due date (optional)', ex.due));
    if (kind === 'expense') extra.append(field('Amount ($)', ex.amount), field('Account (its balance is adjusted)', ex.account), h('label', { class: 'row small full' }, ex.disc, 'Nonessential / impulse (counts toward discretionary spending)'));
    hint.textContent = kind === 'contact' || kind === 'opportunity' ? 'Saved to your Inbox. The Solar and Brand CRMs arrive in Phase 2; until then you can turn it into a follow-up task from the Inbox.' : kind === 'idea' ? 'Ideas go to the vault, not your active plan.' : '';
  };
  const save = async () => {
    const body = text.value.trim(); if (!body) { toast('Write something first.', 'bad'); return; }
    let ok = null;
    if (kind === 'task') ok = await app.save('tasks', { title: body, status: 'todo', priority: 0, area: 'life', due_date: ex.due.value || null, notes: null, scheduled_date: null, est_minutes: null, goal_id: null, repeat: null, sort: 0, data: { captured: true } });
    else if (kind === 'expense') {
      const amt = Number(ex.amount.value); if (!(amt > 0)) { toast('Enter the amount spent.', 'bad'); return; }
      ok = await app.addTransaction({ account_id: ex.account.value || null, txn_date: app.today(), amount: -Math.round(amt * 100) / 100, description: body, category: 'uncategorized', is_business: false, is_discretionary: ex.disc.checked, source: 'manual', dedupe_hash: null, data: {} }, true);
    } else ok = await app.save('captures', { kind, body, status: 'inbox', data: {} });
    if (ok) { toast(kind === 'task' ? 'Task added.' : kind === 'expense' ? `Logged ${money(Number(ex.amount.value))}.` : 'Captured to your Inbox.', 'good'); s.close(); rerender(); }
  };
  const body = h('div', { class: 'stack' }, chips, text, extra, hint, h('button', { class: 'btn', onclick: save }, 'Save'));
  const s = openSheet('Quick capture', body); draw();
}

/* ------------------------------------------------------------ generic form */
/* spec: [{ key, label, type: text|number|date|select|textarea|checkbox, options, full, step, min, placeholder, help }]
   onSave(values) -> truthy closes the sheet. */
export function openForm(title, spec, values, onSave, { onDelete, deleteLabel = 'Delete', deleteMessage, saveLabel = 'Save', extra } = {}) {
  const els = {};
  const nodes = spec.map((s) => {
    const v = values[s.key];
    let el;
    if (s.type === 'select') el = selectEl(s.options, v == null ? '' : String(v));
    else if (s.type === 'textarea') el = h('textarea', { value: v == null ? '' : v, placeholder: s.placeholder || '' });
    else if (s.type === 'checkbox') el = h('input', { type: 'checkbox', checked: !!v });
    else el = h('input', { type: s.type || 'text', value: v == null ? '' : v, step: s.step, min: s.min, placeholder: s.placeholder || '' });
    els[s.key] = el;
    if (s.type === 'checkbox') return h('label', { class: 'row small full' }, el, s.label);
    return field(s.label, el, s.full ? 'full' : '');
  });
  const read = () => {
    const o = {};
    for (const s of spec) {
      const el = els[s.key];
      if (s.type === 'checkbox') o[s.key] = el.checked;
      else if (s.type === 'number') o[s.key] = el.value === '' ? null : Number(el.value);
      else o[s.key] = el.value === '' && s.nullable !== false && s.type !== 'text' && s.type !== 'textarea' ? null : el.value;
    }
    return o;
  };
  const save = async () => { const out = await onSave(read()); if (out) { s.close(); rerender(); } };
  const body = h('div', { class: 'stack' }, h('div', { class: 'form cols' }, nodes), extra || null,
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: save }, saveLabel),
      onDelete ? h('button', { class: 'btn danger', onclick: async () => { if (await confirmSheet(`${deleteLabel}?`, deleteMessage || 'This cannot be undone.', deleteLabel, true)) { await onDelete(); s.close(); rerender(); } } }, deleteLabel) : null));
  const s = openSheet(title, body);
  return s;
}
