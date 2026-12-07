/* views/calendar.js — today, week, month, quarter and year. Week view supports
   drag-and-drop (and the edit sheet moves things on touch screens). Any day, past or
   future, opens a day sheet that shows everything that happened on it. */
import { app, AREAS, AREA_LABEL, MODES } from '../core.js';
import { h, bar, selectEl, openSheet, confirmSheet, toast, pct, field } from '../ui.js';
import { addDays, weekStart, weekDays, monthStart, daysInMonth, addMonths, dow, fmtDate, fmtDateLong, fmtTime, fmtMinutes, localDateOf, localMinutesOf, zonedToUtc, monthName, dayName, minutesToHm } from '../dates.js';
import { findConflicts, conflictsWith, freeBlocks, weeklyLoad, durationMin } from '../calendar.js';
import { cycleStatus, cycleWeeks, weekRange, weeklyExecution } from '../plan.js';
import { openEventSheet, openTaskSheet, taskRow, rerender, A } from './shared.js';

const S = { view: 'week', anchor: null, area: '', q: '' };
const FIRST = 5, LAST = 23, ROW = 44;                       // visible hours and pixel height of an hour
const VIEWS = [['today', 'Today'], ['week', 'Week'], ['month', 'Month'], ['quarter', 'Quarter'], ['year', 'Year']];

const visible = (events) => events.filter((e) => (!S.area || e.area === S.area) && (!S.q || (e.title + ' ' + (e.notes || '') + ' ' + (e.location || '')).toLowerCase().includes(S.q.toLowerCase())));

export function render() {
  const today = app.today(); if (!S.anchor) S.anchor = today;
  const nav = (n) => { const u = S.view; S.anchor = u === 'week' ? addDays(S.anchor, 7 * n) : u === 'today' ? addDays(S.anchor, n) : u === 'month' ? addMonths(monthStart(S.anchor), n) : u === 'quarter' ? addDays(S.anchor, 84 * n) : addMonths(S.anchor, 12 * n); rerender(); };
  const title = S.view === 'today' ? fmtDateLong(S.anchor) : S.view === 'week' ? `${fmtDate(weekStart(S.anchor))} – ${fmtDate(addDays(weekStart(S.anchor), 6))}` : S.view === 'month' ? `${monthName(S.anchor)} ${S.anchor.slice(0, 4)}` : S.view === 'quarter' ? 'Quarter at a glance' : S.anchor.slice(0, 4);
  const head = h('div', { class: 'page-head' }, h('div', { class: 'eyebrow' }, 'Life planner'), h('h1', {}, 'Calendar'), h('p', {}, `Times are shown in ${app.tz()}. Change timezone in Settings when you travel; events keep their real moment and just read differently.`));
  const bar_ = h('div', { class: 'stack' },
    h('div', { class: 'row between' },
      h('div', { class: 'tabs', style: 'margin:0', role: 'group', 'aria-label': 'Calendar view' }, VIEWS.map(([k, l]) => h('button', { class: 'chip', 'aria-pressed': String(S.view === k), onclick: () => { S.view = k; rerender(); } }, l))),
      h('div', { class: 'row' }, h('button', { class: 'btn ghost small', 'aria-label': 'Previous', onclick: () => nav(-1) }, '‹'), h('button', { class: 'btn ghost small', onclick: () => { S.anchor = today; rerender(); } }, 'Today'), h('button', { class: 'btn ghost small', 'aria-label': 'Next', onclick: () => nav(1) }, '›'),
        h('button', { class: 'btn small', onclick: () => openEventSheet(null, { date: S.view === 'today' || S.view === 'week' ? S.anchor : today }) }, '+ Event'))),
    h('div', { class: 'row' }, h('strong', { class: 'grow', style: 'font-family:var(--serif);font-size:20px' }, title),
      h('input', { type: 'text', placeholder: 'Search calendar…', 'aria-label': 'Search calendar', value: S.q, style: 'max-width:200px', oninput: (e) => { S.q = e.target.value; clearTimeout(S.t); S.t = setTimeout(() => { rerender(); const i = document.querySelector('[aria-label="Search calendar"]'); if (i) { i.focus(); i.setSelectionRange(S.q.length, S.q.length); } }, 250); } }),
      selectEl([['', 'All areas'], ...AREAS.map((a) => [a, A(a)])], S.area, { 'aria-label': 'Filter by area', style: 'width:auto', onchange: (e) => { S.area = e.target.value; rerender(); } })));
  const v = { today: todayView, week: weekView, month: monthView, quarter: quarterView, year: yearView }[S.view]();
  return h('div', { class: 'stack' }, head, bar_, v);
}

/* ---------------------------------------------------------------- helpers */
const eventsOn = (ymd) => visible(app.get('events')).filter((e) => localDateOf(e.start_at, app.tz()) === ymd).sort((a, b) => a.start_at.localeCompare(b.start_at));
const tasksOn = (ymd) => app.get('tasks').filter((t) => t.status !== 'dropped' && (t.scheduled_date === ymd || (!t.scheduled_date && t.due_date === ymd)));

async function moveEvent(id, ymd, minutes) {
  const e = app.find('events', id); if (!e) return; const tz = app.tz();
  const dur = new Date(e.end_at) - new Date(e.start_at);
  const startMin = minutes ?? (e.all_day ? 0 : localMinutesOf(e.start_at, tz));
  const start_at = e.all_day ? zonedToUtc(ymd, '00:00', tz) : zonedToUtc(ymd, minutesToHm(startMin), tz);
  const moved = { ...e, start_at, end_at: new Date(new Date(start_at).getTime() + dur).toISOString() };
  const hits = e.all_day ? [] : conflictsWith(moved, app.get('events'));
  if (hits.length && !(await confirmSheet('Schedule conflict', `Moving “${e.title}” overlaps ${hits.map((x) => `“${x.title}” (${fmtTime(x.start_at, tz)})`).join(', ')}. Move it anyway?`, 'Move anyway'))) return;
  if (moved.kind === 'block') {
    const cap = app.settings().capacity || {}; const others = app.get('events').filter((x) => x.id !== e.id);
    const a = e.area === 'product' ? 'fthr' : e.area; const after = weeklyLoad([...others, moved], ymd, tz, cap).rows.find((r) => r.area === a), before = weeklyLoad([...others, e], ymd, tz, cap).rows.find((r) => r.area === a);
    if (after && after.over && !(before && before.planned === after.planned) && !(await confirmSheet('Over your weekly capacity', `That week would hold ${after.planned}h of ${A(a)} against your ${after.capacity}h budget. Move it anyway?`, 'Approve'))) return;
  }
  if (await app.save('events', moved)) rerender();
}
const dragSet = (el, id) => { el.draggable = true; el.addEventListener('dragstart', (ev) => { ev.dataTransfer.setData('text/plain', 'event:' + id); ev.dataTransfer.effectAllowed = 'move'; }); };
const dropTarget = (el, onDrop) => {
  el.addEventListener('dragover', (ev) => { ev.preventDefault(); el.classList.add('drop'); });
  el.addEventListener('dragleave', () => el.classList.remove('drop'));
  el.addEventListener('drop', (ev) => { ev.preventDefault(); el.classList.remove('drop'); const d = ev.dataTransfer.getData('text/plain'); if (d) onDrop(d, ev); });
};

/* ------------------------------------------------------------------ today */
function todayView() {
  const tz = app.tz(), day = S.anchor, evs = eventsOn(day), tasks = tasksOn(day);
  const conf = findConflicts(evs); const free = freeBlocks(app.get('events'), day, tz, { minMinutes: 45 });
  return h('div', { class: 'grid g2' },
    h('div', { class: 'card' }, h('h3', {}, 'Schedule'),
      evs.length ? evs.map((e) => h('div', { class: 'item' }, h('div', { class: 'body' }, h('button', { class: 'link', style: 'color:inherit;text-decoration:none;font-size:15px', onclick: () => openEventSheet(e) }, e.title),
        h('div', { class: 'm' }, e.all_day ? 'All day' : `${fmtTime(e.start_at, tz)} – ${fmtTime(e.end_at, tz)} (${fmtMinutes(durationMin(e))})`, ` · ${A(e.area)}`, e.status !== 'planned' ? ` · ${e.status}` : '')))) : h('div', { class: 'empty' }, 'Nothing scheduled.'),
      conf.length ? h('div', { class: 'note bad' }, `Conflicts: ${conf.map(([a, b]) => `${a.title} / ${b.title}`).join('; ')}`) : null),
    h('div', { class: 'stack' }, h('div', { class: 'card' }, h('h3', {}, 'Open time'), free.length ? free.map((f) => h('div', { class: 'item' }, h('div', { class: 'body' }, `${fmtT(f.start)} – ${fmtT(f.end)}`, h('div', { class: 'm' }, fmtMinutes(f.end - f.start))), h('button', { class: 'link', onclick: () => openEventSheet(null, { date: day, startMin: f.start, minutes: Math.min(60, f.end - f.start) }) }, 'Block it'))) : h('div', { class: 'empty' }, 'No open gaps of 45 minutes or more (8 AM – 9 PM).')),
      h('div', { class: 'card' }, h('h3', {}, 'Tasks for the day'), tasks.length ? tasks.map((t) => taskRow(t, { showDate: false })) : h('div', { class: 'empty' }, 'No tasks planned.')),
      h('button', { class: 'btn ghost', onclick: () => dayDetail(day) }, 'Day history and notes')));
}
const fmtT = (m) => { const h12 = Math.floor(m / 60) % 12 || 12; return `${h12}:${String(m % 60).padStart(2, '0')} ${m < 720 ? 'AM' : 'PM'}`; };

/* ------------------------------------------------------------------- week */
function weekView() {
  const tz = app.tz(), days = weekDays(S.anchor), today = app.today(), hours = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i);
  const all = app.get('events'); const evs = visible(all);
  const conflictIds = new Set(findConflicts(all).flat().map((e) => e.id));
  const grid = h('div', { class: 'week' }, h('div', {}),
    days.map((d) => h('button', { class: `hd ${d === today ? 'today' : ''}`, style: 'background:none;border:none;border-bottom:1px solid var(--hairline);color:inherit', onclick: () => dayDetail(d) }, dayName(d, true), ' ', +d.slice(8), tasksOn(d).length ? h('div', { class: 'tiny muted' }, `${tasksOn(d).length} task${tasksOn(d).length > 1 ? 's' : ''}`) : null)),
    h('div', {}, hours.map((hr) => h('div', { class: 'hr' }, hr === 12 ? '12 PM' : hr > 12 ? `${hr - 12} PM` : `${hr} AM`))),
    days.map((d) => {
      const col = h('div', { style: `position:relative;height:${hours.length * ROW}px` });
      hours.forEach((hr) => { const slot = h('div', { class: 'slot', 'data-day': d, 'data-hour': hr, role: 'button', tabindex: '-1', 'aria-label': `Add event ${fmtDate(d)} ${hr}:00`, onclick: () => openEventSheet(null, { date: d, startMin: hr * 60 }) });
        dropTarget(slot, async (data, ev) => { const r = slot.getBoundingClientRect(); const mins = hr * 60 + Math.min(45, Math.round(((ev.clientY - r.top) / ROW * 60) / 15) * 15);
          if (data.startsWith('event:')) await moveEvent(data.slice(6), d, mins);
          else if (data.startsWith('task:')) { const t = app.find('tasks', data.slice(5)); if (t) openEventSheet(null, { date: d, startMin: mins, title: t.title, area: ['solar', 'brand', 'fthr', 'product'].includes(t.area) ? t.area : 'fthr', minutes: t.est_minutes || 60, taskId: t.id }); } });
        col.append(slot); });
      evs.filter((e) => localDateOf(e.start_at, tz) === d).forEach((e) => {
        const sm = e.all_day ? FIRST * 60 : localMinutesOf(e.start_at, tz); const dur = e.all_day ? 45 : durationMin(e);
        const top = Math.max(0, (sm - FIRST * 60) / 60 * ROW), height = Math.max(20, Math.min(dur / 60 * ROW, hours.length * ROW - top)) - 2;
        const el = h('button', { class: `ev ${conflictIds.has(e.id) ? 'conflict' : ''} ${e.status === 'done' ? 'done' : ''}`, 'data-area': e.area, 'data-event': e.id, style: `top:${top}px;height:${height}px`, title: `${e.title}${e.all_day ? '' : ' · ' + fmtTime(e.start_at, tz) + ' – ' + fmtTime(e.end_at, tz)}`, onclick: (ev) => { ev.stopPropagation(); openEventSheet(e); } },
          h('strong', {}, e.title), height > 34 && !e.all_day ? h('div', {}, fmtTime(e.start_at, tz)) : null);
        dragSet(el, e.id); col.append(el);
      });
      return col; }));
  const load = weeklyLoad(all, S.anchor, tz, app.settings().capacity || {});
  const conf = findConflicts(all.filter((e) => days.includes(localDateOf(e.start_at, tz))));
  const unscheduled = app.get('tasks').filter((t) => (t.status === 'todo' || t.status === 'doing') && !t.scheduled_date).slice(0, 12);
  return h('div', { class: 'stack' },
    h('div', { class: 'card' }, h('div', { class: 'scroll-x' }, grid), h('p', { class: 'tiny muted' }, 'Drag a block to move it. On a touch screen, tap a block and change its day and time.')),
    h('div', { class: 'grid g2' },
      h('div', { class: 'card' }, h('h3', {}, 'Capacity this week'), load.rows.map((r) => h('div', { style: 'margin:8px 0' }, h('div', { class: 'row between small' }, h('span', {}, { solar: 'Solar', brand: 'Brand and content', fthr: 'FTHR and Subliminally' }[r.area]), h('span', { class: r.over ? 'pill bad' : 'muted' }, `${fmtH(r.planned)} / ${r.capacity}h`)), bar(r.capacity ? r.planned / r.capacity : 0, r.over ? 'bad' : r.planned >= r.capacity ? 'good' : '')))
        , h('p', { class: 'tiny muted' }, `Work budget ${load.capacity}h. You are asked before anything goes over it.`),
        conf.length ? h('div', { class: 'note bad' }, `Conflicts: ${conf.map(([a, b]) => `${a.title} / ${b.title}`).join('; ')}`) : null),
      h('div', { class: 'card' }, h('h3', {}, 'Unscheduled tasks'), h('p', { class: 'tiny muted' }, 'Drag one onto the week to time-block it.'),
        unscheduled.length ? unscheduled.map((t) => { const el = h('div', { class: 'item', 'data-task-drag': t.id }, h('div', { class: 'body' }, h('div', { class: 't' }, t.title), h('div', { class: 'm' }, `${A(t.area)}${t.est_minutes ? ' · ' + t.est_minutes + ' min' : ''}`)), h('button', { class: 'link', onclick: () => openTaskSheet(t) }, 'Edit'));
          el.draggable = true; el.addEventListener('dragstart', (ev) => ev.dataTransfer.setData('text/plain', 'task:' + t.id)); return el; }) : h('div', { class: 'empty' }, 'Every open task has a day.'))));
}
const fmtH = (n) => (Math.round(n * 10) / 10).toString();

/* ------------------------------------------------------------------ month */
function monthView() {
  const first = monthStart(S.anchor), today = app.today(); const lead = (dow(first) + 6) % 7; const cells = Math.ceil((lead + daysInMonth(first)) / 7) * 7;
  const start = addDays(first, -lead);
  return h('div', { class: 'card' }, h('div', { class: 'cal-month' }, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => h('div', { class: 'cal-dow' }, d)),
    Array.from({ length: cells }, (_, i) => { const d = addDays(start, i); const evs = eventsOn(d); const ds = d <= today ? app.dayScore(d) : null;
      const cell = h('button', { class: `cal-cell ${d.slice(0, 7) !== first.slice(0, 7) ? 'out' : ''} ${d === today ? 'today' : ''}`, 'data-day': d, 'aria-label': `${fmtDateLong(d)}, ${evs.length} event${evs.length === 1 ? '' : 's'}${ds && ds.score != null ? ', ' + Math.round(ds.score) + ' percent complete' : ''}`, onclick: () => dayDetail(d) },
        h('div', { class: 'd' }, +d.slice(8), ds && ds.protected ? ' ◐' : ds && ds.score != null && ds.score > 0 ? ` · ${Math.round(ds.score)}%` : ''),
        evs.slice(0, 3).map((e) => h('div', { class: 'e' }, e.title)), evs.length > 3 ? h('div', { class: 'tiny muted' }, `+${evs.length - 3} more`) : null, h('div', { class: 'dots' }, evs.slice(0, 5).map(() => h('i', {}))));
      dropTarget(cell, (data) => { if (data.startsWith('event:')) moveEvent(data.slice(6), d); }); return cell; })));
}

/* ---------------------------------------------------------------- quarter */
function quarterView() {
  const cycle = app.cycle(); if (!cycle) return h('div', { class: 'card empty' }, 'Create a plan to see it here.');
  const st = cycleStatus(cycle, app.today()); const tactics = app.get('tactics').filter((t) => t.cycle_id === cycle.id); const tz = app.tz();
  const goal = (cycle.data && cycle.data.weekly_target) || 85;
  return h('div', { class: 'card' }, h('h2', {}, cycle.title), h('div', { class: 'stack', style: 'margin-top:10px' }, Array.from({ length: cycleWeeks(cycle) }, (_, i) => i + 1).map((w) => {
    const r = weekRange(cycle, w); const started = st.phase !== 'pre' && w <= st.week; const ex = started ? weeklyExecution(tactics, r, app.ctx()) : null;
    const n = app.get('events').filter((e) => { const d = localDateOf(e.start_at, tz); return d >= r.start && d <= r.end; }).length;
    const ms = app.get('milestones').filter((m) => m.cycle_id === cycle.id && m.level === 'weekly' && m.period === w);
    return h('button', { class: 'item', style: 'background:none;border:none;border-bottom:1px solid var(--hairline);width:100%;text-align:left;color:inherit', 'aria-label': `Week ${w}`, onclick: () => { S.view = 'week'; S.anchor = r.start; rerender(); } },
      h('div', { style: 'width:70px' }, h('strong', {}, `Week ${w}`), h('div', { class: 'tiny muted' }, fmtDate(r.start))),
      h('div', { class: 'body' }, bar(ex && ex.score != null ? ex.score / 100 : 0, ex && ex.score != null ? (ex.score >= goal ? 'good' : ex.score >= goal - 20 ? 'warn' : 'bad') : ''), h('div', { class: 'm' }, `${ex && ex.score != null ? Math.round(ex.score) + '% execution' : started ? 'no score yet' : 'upcoming'} · ${n} event${n === 1 ? '' : 's'}${ms.length ? ' · ' + ms.map((m) => (m.done ? '✓ ' : '') + m.title).join('; ') : ''}`)));
  })));
}

/* ------------------------------------------------------------------- year */
function yearView() {
  const y = S.anchor.slice(0, 4), today = app.today(); const tz = app.tz();
  const busy = {}; app.get('events').forEach((e) => { const d = localDateOf(e.start_at, tz); busy[d] = (busy[d] || 0) + 1; });
  return h('div', { class: 'grid g3' }, Array.from({ length: 12 }, (_, m) => { const first = `${y}-${String(m + 1).padStart(2, '0')}-01`; const lead = (dow(first) + 6) % 7;
    return h('div', { class: 'card' }, h('button', { class: 'link', style: 'color:inherit;text-decoration:none;font-family:var(--serif);font-size:17px', onclick: () => { S.view = 'month'; S.anchor = first; rerender(); } }, monthName(first)),
      h('div', { style: 'display:grid;grid-template-columns:repeat(7,1fr);gap:3px;margin-top:8px' }, Array.from({ length: lead }, () => h('i', {})), Array.from({ length: daysInMonth(first) }, (_, i) => { const d = addDays(first, i); const sc = d <= today ? app.dayScore(d) : null;
        const lvl = Math.min(3, (busy[d] || 0)) + (sc && sc.score > 0 ? 1 : 0);
        return h('button', { 'data-day': d, 'aria-label': `${fmtDateLong(d)}${busy[d] ? ', ' + busy[d] + ' events' : ''}`, style: `aspect-ratio:1;border-radius:5px;border:${d === today ? '1.5px solid var(--lilac)' : 'none'};font-size:9.5px;color:inherit;background:${sc && sc.protected ? 'var(--dusk)' : `color-mix(in srgb, var(--lilac) ${lvl * 22}%, var(--sunk))`}`, onclick: () => dayDetail(d) }, +d.slice(8)); })));
  }));
}

/* ----------------------------------------------------- day detail (history) */
export function dayDetail(ymd) {
  const tz = app.tz(), ds = app.dayScore(ymd), dl = app.dayLog(ymd), mode = app.mode(ymd), isPast = ymd < app.today();
  const checks = app.get('routineChecks').filter((c) => c.log_date === ymd), tasks = tasksOn(ymd), done = app.get('tasks').filter((t) => t.completed_at && localDateOf(t.completed_at, tz) === ymd && t.scheduled_date !== ymd && t.due_date !== ymd);
  const workouts = app.get('workouts').filter((w) => w.log_date === ymd), well = app.get('wellness').find((w) => w.log_date === ymd), evs = eventsOn(ymd);
  const hasJournal = app.get('journal').some((j) => j.log_date === ymd);
  const note = h('textarea', { 'aria-label': 'Day note', value: (dl && dl.note) || '', placeholder: 'A note about this day…' });
  const body = h('div', { class: 'stack' },
    h('div', { class: 'row' }, h('span', { class: 'pill' }, MODES[mode].label), ds.protected ? h('span', { class: 'pill good' }, `${ds.protected} day, protected`) : ds.score != null ? h('span', { class: 'pill' }, `${Math.round(ds.score)}% complete`) : h('span', { class: 'pill' }, 'no score'), hasJournal ? h('span', { class: 'pill' }, 'journal entry (private)') : null),
    section('Schedule', evs.map((e) => `${e.all_day ? 'All day' : fmtTime(e.start_at, tz)} ${e.title}${e.status !== 'planned' ? ' (' + e.status + ')' : ''}`)),
    section('Routine completed', checks.map((c) => c.item_title)),
    section('Tasks', [...tasks, ...done].map((t) => `${t.status === 'done' ? '✓' : '○'} ${t.title}`)),
    section('Workouts', workouts.map((w) => `${w.title}${w.duration_min ? ' · ' + w.duration_min + ' min' : ''}`)),
    section('Wellness', well ? [`Sleep ${well.sleep_hours ?? '—'}h · water ${well.water_count} · meals ${(well.meals || []).filter((m) => m.done).length}/3${well.mood ? ' · mood ' + well.mood + '/5' : ''}${well.energy ? ' · energy ' + well.energy + '/5' : ''}`] : []),
    field('Note', note),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: async () => { if (await app.setDayLog(ymd, { note: note.value || null })) { toast('Saved.', 'good'); s.close(); rerender(); } } }, 'Save note'), h('button', { class: 'btn ghost', onclick: () => { s.close(); openEventSheet(null, { date: ymd }); } }, 'Add event'),
      h('button', { class: 'btn ghost', onclick: () => { s.close(); location.hash = '#/routine'; } }, isPast ? 'Open routine' : 'Routine')));
  const s = openSheet(fmtDateLong(ymd), body);
}
function section(title, lines) { return h('div', {}, h('div', { class: 'anchor', style: 'margin:0 0 4px' }, title), lines.length ? lines.map((l) => h('div', { class: 'small' }, l)) : h('div', { class: 'small muted' }, 'Nothing recorded.')); }
