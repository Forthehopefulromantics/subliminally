/* views/wellness.js — the Wellness Sanctuary. Everything here is private: it is never
   included in a business report or sent to an outside service. */
import { app, MODES } from '../core.js';
import { h, bar, field, selectEl, openSheet, confirmSheet, toast, icon } from '../ui.js';
import { addDays, fmtDate, fmtTime, localDateOf, weekStart } from '../dates.js';
import { cycleStatus, weekRange, mealsComplete } from '../plan.js';
import { checkBtn, rerender, openEventSheet, openTaskSheet, openForm } from './shared.js';

let tab = 'today', date = null;
const MEALS = ['Breakfast', 'Lunch', 'Dinner'];
const KINDS = [['gym', 'Gym'], ['no-equipment', 'No equipment'], ['portable', 'Portable / travel'], ['volleyball', 'Volleyball'], ['recovery', 'Recovery'], ['other', 'Other']];

export function render() {
  const today = app.today(); if (!date) date = today;
  const tabs = [['today', 'Daily log'], ['workouts', 'Workouts'], ['templates', 'Templates'], ['care', 'Care and therapy']];
  return h('div', { class: 'stack' },
    h('div', { class: 'page-head' }, h('div', { class: 'eyebrow' }, 'Wellness sanctuary'), h('h1', {}, 'Take care of her'), h('p', {}, 'Private to you. Nothing on this page is used in reports or sent anywhere. Three workouts a week is the plan, a fourth is a bonus, and rest counts.')),
    h('div', { class: 'tabs', role: 'tablist' }, tabs.map(([k, l]) => h('button', { class: 'chip', role: 'tab', 'aria-selected': String(tab === k), 'aria-pressed': String(tab === k), onclick: () => { tab = k; rerender(); } }, l))),
    { today: dailyLog, workouts: workoutsTab, templates: templatesTab, care: careTab }[tab]());
}

/* ------------------------------------------------------------------ daily */
function dailyLog() {
  const set = app.settings(); const goal = set.water_goal || 8;
  const row = app.get('wellness').find((w) => w.log_date === date) || { log_date: date, sleep_hours: null, water_count: 0, meals: MEALS.map((slot) => ({ slot, text: '', done: false })), mood: null, energy: null, notes: null, data: {} };
  const meals = MEALS.map((slot, i) => (row.meals || [])[i] || { slot, text: '', done: false });
  const save = async (patch) => { const saved = await app.save('wellness', { ...row, meals, ...patch }); if (saved) rerender(); };
  const scale = (key, label) => h('div', {}, h('div', { class: 'small muted' }, label), h('div', { class: 'row' }, [1, 2, 3, 4, 5].map((n) => h('button', { class: 'chip', 'aria-pressed': String(row[key] === n), 'aria-label': `${label} ${n} of 5`, onclick: () => save({ [key]: row[key] === n ? null : n }) }, n))));
  const sleep = h('input', { type: 'number', step: '0.25', min: 0, max: 24, value: row.sleep_hours ?? '', style: 'max-width:110px', 'aria-label': 'Hours slept', onchange: (e) => save({ sleep_hours: e.target.value === '' ? null : Number(e.target.value) }) });
  const hyg = app.routineFor(app.mode(date)).filter((i) => i.area === 'hygiene');
  const planText = h('textarea', { 'aria-label': 'Meal prep and meal service plan', value: set.meal_plan || '', placeholder: 'Meal prep or meal-service plan for the week (optional)' });
  return h('div', { class: 'stack' },
    h('div', { class: 'row' }, h('button', { class: 'btn ghost small', 'aria-label': 'Previous day', onclick: () => { date = addDays(date, -1); rerender(); } }, '‹'), h('strong', {}, date === app.today() ? 'Today' : fmtDate(date)),
      h('button', { class: 'btn ghost small', 'aria-label': 'Next day', onclick: () => { date = addDays(date, 1); rerender(); } }, '›'), date !== app.today() ? h('button', { class: 'link', onclick: () => { date = app.today(); rerender(); } }, 'Back to today') : null),
    h('div', { class: 'grid g2' },
      h('div', { class: 'card' }, h('h3', {}, 'Meals'), h('p', { class: 'small muted' }, 'Three nourishing meals when possible. Tick a meal when you have eaten it.'),
        meals.map((m, i) => h('div', { class: `item ${m.done ? 'done' : ''}` }, checkBtn(m.done, `${m.slot} ${m.done ? 'eaten' : 'not yet'}`, () => { const n = meals.map((x, j) => (j === i ? { ...x, done: !x.done } : x)); save({ meals: n }); }),
          h('div', { class: 'body' }, h('div', { class: 'm' }, m.slot), h('input', { type: 'text', value: m.text || '', placeholder: 'What did you eat or plan?', 'aria-label': `${m.slot} details`, onchange: (e) => { const n = meals.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)); save({ meals: n }); } })))),
        h('p', { class: 'small' }, mealsComplete({ meals }) ? 'All three meals. That counts for the week.' : `${meals.filter((m) => m.done).length} of 3 eaten.`)),
      h('div', { class: 'stack' },
        h('div', { class: 'card' }, h('h3', {}, 'Sleep and water'), h('div', { class: 'row' }, field('Hours slept', sleep), h('div', {}, h('div', { class: 'small muted' }, `Water (${goal} glasses)`),
          h('div', { class: 'row' }, h('button', { class: 'btn ghost small', 'aria-label': 'One less glass', onclick: () => save({ water_count: Math.max(0, row.water_count - 1) }) }, '−'), h('strong', { 'aria-live': 'polite' }, `${row.water_count}`), h('button', { class: 'btn small', 'aria-label': 'One more glass', onclick: () => save({ water_count: row.water_count + 1 }) }, '+')))),
          bar(Math.min(1, row.water_count / goal), row.water_count >= goal ? 'good' : '')),
        h('div', { class: 'card' }, h('h3', {}, 'Mood and energy'), h('div', { class: 'stack' }, scale('mood', 'Mood'), scale('energy', 'Energy'))),
        h('div', { class: 'card' }, h('h3', {}, 'Hygiene and beauty'), hyg.length ? hyg.map((i) => { const on = app.isChecked(i.id, date); return h('div', { class: `item ${on ? 'done' : ''}` }, checkBtn(on, `${on ? 'Undo' : 'Complete'}: ${i.title}`, async () => { await app.toggleRoutine(i, date); rerender(); }), h('div', { class: 'body' }, h('div', { class: 't' }, i.title))); }) : h('p', { class: 'small muted' }, 'No hygiene items in this mode\'s routine.'),
          h('button', { class: 'link', onclick: () => openTaskSheet(null, { area: 'hygiene', repeat: 'weekly', title: 'Weekly beauty maintenance: ' }) }, '+ weekly beauty maintenance task')))),
    h('div', { class: 'card' }, h('h3', {}, 'Notes for this day'), h('textarea', { 'aria-label': 'Wellness notes', value: row.notes || '', onchange: (e) => save({ notes: e.target.value || null }) })),
    h('div', { class: 'card' }, h('h3', {}, 'Meal prep or meal service plan'), planText, h('button', { class: 'btn small', style: 'margin-top:8px', onclick: async () => { if (await app.patchSettings({ meal_plan: planText.value })) toast('Saved.', 'good'); } }, 'Save plan')));
}

/* -------------------------------------------------------------- workouts */
function workoutsTab() {
  const today = app.today(), cycle = app.cycle(), st = cycle && cycleStatus(cycle, today);
  const real = (ws) => ws.filter((w) => w.kind !== 'recovery');
  const wk = weekRange({ start_date: weekStart(today), end_date: addDays(weekStart(today), 6), review_end_date: null }, 1);
  const thisWeek = real(app.get('workouts').filter((w) => w.log_date >= wk.start && w.log_date <= wk.end));
  const inCycle = cycle ? real(app.get('workouts').filter((w) => w.log_date >= cycle.start_date && w.log_date <= cycle.end_date)) : [];
  const g = cycle && app.get('goals').find((x) => x.cycle_id === cycle.id && x.source === 'workouts' && !x.archived_at);
  const recent = app.get('workouts').slice().sort((a, b) => b.log_date.localeCompare(a.log_date) || (b.created_at || '').localeCompare(a.created_at || '')).slice(0, 30);
  return h('div', { class: 'stack' },
    h('div', { class: 'grid g2' },
      h('div', { class: 'card stat' }, h('div', { class: 'label' }, 'This week'), h('div', { class: 'num' }, `${thisWeek.length} of 3`), bar(Math.min(1, thisWeek.length / 3), thisWeek.length >= 3 ? 'good' : ''), h('div', { class: 'sub' }, thisWeek.length > 3 ? 'Bonus session done.' : thisWeek.length === 3 ? 'Weekly target met. A fourth is optional.' : `${3 - thisWeek.length} to go. Recovery sessions are logged but do not count toward the three.`)),
      h('div', { class: 'card stat' }, h('div', { class: 'label' }, 'Quarter'), h('div', { class: 'num' }, `${inCycle.length}${g ? ` of ${g.target}–${g.stretch || g.target}` : ''}`), g ? bar(Math.min(1, inCycle.length / g.target), inCycle.length >= g.target ? 'good' : '') : null, h('div', { class: 'sub' }, st && st.phase === 'pre' ? 'Counting begins when the cycle starts.' : 'Workouts in this cycle'))),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => workoutSheet(null) }, '+ Log a workout')),
    h('div', { class: 'card' }, h('h3', {}, 'History'), recent.length ? recent.map((w) => h('div', { class: 'item' }, h('div', { class: 'body' }, h('div', { class: 't' }, w.title), h('div', { class: 'm' }, `${fmtDate(w.log_date)} · ${KINDS.find((k) => k[0] === w.kind)?.[1] || w.kind}${w.duration_min ? ' · ' + w.duration_min + ' min' : ''}${(w.exercises || []).length ? ' · ' + w.exercises.length + ' exercises' : ''}`)), h('button', { class: 'link', onclick: () => workoutSheet(w) }, 'Open'))) : h('div', { class: 'empty' }, 'No workouts logged yet.')));
}

function workoutSheet(w, fromTemplate) {
  const t = w || { log_date: app.today(), kind: fromTemplate ? fromTemplate.kind : 'gym', title: fromTemplate ? fromTemplate.name : '', template_id: fromTemplate ? fromTemplate.id : null, duration_min: null, notes: '', data: {},
    exercises: fromTemplate ? (fromTemplate.exercises || []).map((e) => ({ name: e.name, sets: Array.from({ length: e.sets || 1 }, () => ({ reps: e.reps ?? '', weight: e.weight ?? '' })) })) : [] };
  const ex = JSON.parse(JSON.stringify(t.exercises || []));
  const f = { date: h('input', { type: 'date', value: t.log_date }), title: h('input', { type: 'text', value: t.title }), kind: selectEl(KINDS, t.kind), dur: h('input', { type: 'number', min: 0, value: t.duration_min ?? '' }), notes: h('textarea', { value: t.notes || '' }) };
  const list = h('div', { class: 'stack' });
  const draw = () => {
    list.replaceChildren(...ex.map((e, i) => h('div', { class: 'card', style: 'padding:12px' },
      h('div', { class: 'row between' }, h('input', { type: 'text', value: e.name, 'aria-label': 'Exercise name', style: 'flex:1', oninput: (ev) => { e.name = ev.target.value; } }), h('button', { class: 'link', onclick: () => { ex.splice(i, 1); draw(); } }, 'Remove')),
      e.sets.map((s, j) => h('div', { class: 'row', style: 'margin-top:6px;flex-wrap:nowrap' }, h('span', { class: 'small muted', style: 'width:42px' }, `Set ${j + 1}`),
        h('input', { type: 'number', min: 0, value: s.reps, placeholder: 'reps', 'aria-label': `Set ${j + 1} reps`, oninput: (ev) => { s.reps = ev.target.value === '' ? '' : Number(ev.target.value); } }),
        h('input', { type: 'number', min: 0, step: '0.5', value: s.weight, placeholder: 'weight', 'aria-label': `Set ${j + 1} weight`, oninput: (ev) => { s.weight = ev.target.value === '' ? '' : Number(ev.target.value); } }),
        h('button', { class: 'link', 'aria-label': `Remove set ${j + 1}`, onclick: () => { e.sets.splice(j, 1); draw(); } }, '×'))),
      h('button', { class: 'link', style: 'margin-top:6px', onclick: () => { const last = e.sets[e.sets.length - 1]; e.sets.push({ reps: last ? last.reps : '', weight: last ? last.weight : '' }); draw(); } }, '+ set'))));
  };
  draw();
  const tpls = app.get('workoutTemplates').filter((x) => !x.archived_at);
  const load = selectEl([['', 'Start from a template…'], ...tpls.map((x) => [x.id, `${x.name}${x.portable ? ' (portable)' : ''}`])], '', { 'aria-label': 'Template', onchange: (ev) => { const tp = tpls.find((x) => x.id === ev.target.value); if (!tp) return; f.title.value = tp.name; f.kind.value = tp.kind; t.template_id = tp.id; ex.length = 0; (tp.exercises || []).forEach((e) => ex.push({ name: e.name, sets: Array.from({ length: e.sets || 1 }, () => ({ reps: e.reps ?? '', weight: e.weight ?? '' })) })); draw(); } });
  const body = h('div', { class: 'stack' }, w ? null : load, h('div', { class: 'form cols' }, field('Name', f.title, 'full'), field('Date', f.date), field('Type', f.kind), field('Minutes', f.dur)), list,
    h('button', { class: 'btn ghost small', onclick: () => { ex.push({ name: '', sets: [{ reps: '', weight: '' }] }); draw(); } }, '+ Exercise'), field('Notes', f.notes),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: async () => { if (!f.title.value.trim()) { toast('Name the workout.', 'bad'); return; }
      const clean = ex.filter((e) => e.name.trim()).map((e) => ({ name: e.name.trim(), sets: e.sets.filter((s) => s.reps !== '' || s.weight !== '').map((s) => ({ reps: s.reps === '' ? null : s.reps, weight: s.weight === '' ? null : s.weight })) }));
      if (await app.save('workouts', { ...t, log_date: f.date.value, title: f.title.value.trim(), kind: f.kind.value, duration_min: f.dur.value ? Number(f.dur.value) : null, notes: f.notes.value || null, exercises: clean })) { s.close(); toast('Workout logged.', 'good'); rerender(); } } }, w ? 'Save' : 'Log workout'),
      w ? h('button', { class: 'btn danger', onclick: async () => { if (await confirmSheet('Delete workout?', 'This removes it from your count.', 'Delete', true)) { await app.remove('workouts', w.id); s.close(); rerender(); } } }, 'Delete') : null));
  const s = openSheet(w ? 'Workout' : 'Log a workout', body);
}

/* -------------------------------------------------------------- templates */
const fmtEx = (e) => `${e.name} ${e.sets || 1}x${e.reps ?? ''}${e.weight ? ' @ ' + e.weight : ''}`;
const parseEx = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const m = l.match(/^(.*?)\s+(\d+)\s*x\s*(\d+)(?:\s*@\s*([\d.]+))?$/i); return m ? { name: m[1], sets: +m[2], reps: +m[3], weight: m[4] ? +m[4] : null } : { name: l, sets: 1, reps: null, weight: null }; });
function templatesTab() {
  const tpls = app.get('workoutTemplates').filter((x) => !x.archived_at);
  const edit = (tp) => { const t = tp || { name: '', kind: 'gym', portable: false, exercises: [], notes: null };
    openForm(tp ? 'Edit template' : 'New template', [{ key: 'name', label: 'Name', full: true }, { key: 'kind', label: 'Type', type: 'select', options: KINDS }, { key: 'portable', label: 'Portable (works anywhere, no equipment needed)', type: 'checkbox' },
      { key: 'ex', label: 'Exercises, one per line: "Squat 4x8 @ 60"', type: 'textarea', full: true }], { ...t, ex: (t.exercises || []).map(fmtEx).join('\n') },
    async (v) => { if (!v.name.trim()) { toast('Name the template.', 'bad'); return false; } return app.save('workoutTemplates', { ...t, name: v.name.trim(), kind: v.kind, portable: v.portable, exercises: parseEx(v.ex || ''), archived_at: null }); },
    tp ? { onDelete: () => app.save('workoutTemplates', { ...tp, archived_at: app.now().toISOString() }), deleteLabel: 'Archive', deleteMessage: 'Workouts already logged from it are kept.' } : {}); };
  const group = (title, list) => list.length ? h('div', { class: 'card' }, h('h3', {}, title), list.map((tp) => h('div', { class: 'item' }, h('div', { class: 'body' }, h('div', { class: 't' }, tp.name), h('div', { class: 'm' }, (tp.exercises || []).map((e) => e.name).join(', '))),
    h('button', { class: 'link', onclick: () => workoutSheet(null, tp) }, 'Start'), h('button', { class: 'link', onclick: () => edit(tp) }, 'Edit')))) : null;
  return h('div', { class: 'stack' }, h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => edit(null) }, '+ New template')),
    group('Portable (travel, couch, no gym)', tpls.filter((x) => x.portable)), group('Gym', tpls.filter((x) => !x.portable)));
}

/* ----------------------------------------------------------- care + therapy */
function careTab() {
  const items = app.get('careItems'); const tz = app.tz(); const now = app.now().toISOString();
  const therapy = app.get('events').filter((e) => e.kind === 'therapy' && e.status !== 'skipped').sort((a, b) => a.start_at.localeCompare(b.start_at));
  const next = therapy.filter((e) => e.end_at >= now), past = therapy.filter((e) => e.end_at < now).slice(-3).reverse();
  const cycle = app.cycle(); const tg = cycle && app.get('goals').find((g) => g.cycle_id === cycle.id && /therap/i.test(g.title) && !g.archived_at);
  const edit = (it) => openForm(it ? 'Edit item' : 'Add care item', [{ key: 'name', label: 'Item', full: true }, { key: 'category', label: 'Category', type: 'select', options: ['skincare', 'haircare', 'makeup', 'hygiene', 'supplements', 'other'] }, { key: 'status', label: 'Stock', type: 'select', options: [['ok', 'Have it'], ['low', 'Running low'], ['out', 'Out']] }, { key: 'note', label: 'Note', full: true }],
    it || { name: '', category: 'skincare', status: 'ok', note: '' }, async (v) => { if (!v.name.trim()) { toast('Name the item.', 'bad'); return false; } return app.save('careItems', { ...(it || {}), ...v, name: v.name.trim() }); }, it ? { onDelete: () => app.remove('careItems', it.id) } : {});
  return h('div', { class: 'grid g2' },
    h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('h3', {}, 'Therapy'), h('button', { class: 'btn small', onclick: () => openEventSheet(null, { kind: 'therapy', area: 'wellness', title: 'Therapy session' }) }, '+ Schedule')),
      tg ? h('div', { class: 'row' }, checkBtn(tg.current >= 1, `${tg.title}: mark ${tg.current >= 1 ? 'not done' : 'done'}`, async () => { await app.save('goals', { ...tg, current: tg.current >= 1 ? 0 : 1 }); rerender(); }), h('span', { class: 'small' }, tg.title)) : null,
      next.length ? next.map((e) => h('div', { class: 'item' }, h('div', { class: 'body' }, h('div', { class: 't' }, e.title), h('div', { class: 'm' }, `${fmtDate(localDateOf(e.start_at, tz))} · ${fmtTime(e.start_at, tz)}${e.location ? ' · ' + e.location : ''}`)), h('button', { class: 'link', onclick: () => openEventSheet(e) }, 'Edit'))) : h('div', { class: 'empty' }, 'No upcoming appointments. Looking for an accessible provider? Add each call or email as a task so it does not slip.'),
      past.length ? [h('div', { class: 'anchor' }, 'Recent'), past.map((e) => h('div', { class: 'small muted' }, `${fmtDate(localDateOf(e.start_at, tz))}: ${e.title}`))] : null,
      h('a', { class: 'small', href: '#/journal' }, 'Prepare for therapy in your journal')),
    h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('h3', {}, 'Personal care inventory'), h('button', { class: 'btn small', onclick: () => edit(null) }, '+ Add')),
      items.length ? items.map((it) => h('div', { class: 'item' }, h('div', { class: 'body' }, h('div', { class: 't' }, it.name), h('div', { class: 'm' }, it.category + (it.note ? ' · ' + it.note : ''))),
        h('button', { class: `pill ${it.status === 'ok' ? 'good' : it.status === 'low' ? 'warn' : 'bad'}`, style: 'border:none', 'aria-label': `${it.name}: ${it.status}. Tap to change`, onclick: async () => { await app.save('careItems', { ...it, status: { ok: 'low', low: 'out', out: 'ok' }[it.status] }); rerender(); } }, it.status === 'ok' ? 'have it' : it.status === 'low' ? 'low' : 'out'),
        h('button', { class: 'link', onclick: () => edit(it) }, 'Edit'))) : h('div', { class: 'empty' }, 'Track skincare, haircare and makeup so you notice before you run out.')));
}
