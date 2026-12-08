/* views/plan.js — the 12 Week Year module: vision, goals, weekly actions, monthly
   targets, milestones, performance, quarter comparison and the Sunday CEO review. */
import { app, AREAS, AREA_LABEL } from '../core.js';
import { h, bar, barChart, money, pct, field, openSheet, confirmSheet, toast, selectEl } from '../ui.js';
import { addDays, fmtDate, diffDays, monthName, weekStart, dow, isValidYmd } from '../dates.js';
import { cycleStatus, cycleWeeks, weekRange, weeklySeries, weeklyExecution, ceoRecommendations, cycleMonthOf } from '../plan.js';
import { uuid } from '../store.js';
import { openForm, rerender, checkBtn } from './shared.js';

let selId = null, selWeek = null;

export function render() {
  const cycles = app.get('cycles').filter((c) => c.status !== 'archived' && !c.archived_at);
  const archived = app.get('cycles').filter((c) => c.status === 'archived' || c.archived_at);
  const cycle = cycles.find((c) => c.id === selId) || app.cycle();
  const head = h('div', { class: 'page-head' }, h('div', { class: 'eyebrow' }, '12 Week Year'), h('h1', {}, 'The plan'),
    h('p', {}, 'Twelve weeks is long enough to matter and short enough to feel. Lead indicators are what you do; lag indicators are what happens.'));
  const bar_ = h('div', { class: 'row' },
    cycles.map((c) => h('button', { class: 'chip', 'aria-pressed': String(cycle && c.id === cycle.id), onclick: () => { selId = c.id; selWeek = null; rerender(); } }, c.title)),
    h('button', { class: 'btn small', onclick: () => newCycle(null) }, '+ New plan'));
  if (!cycle) return h('div', { class: 'stack' }, head, bar_, h('div', { class: 'card empty' }, 'No active plan. Create one to start scoring weeks.'), archivedList(archived));

  const st = cycleStatus(cycle, app.today());
  const goal = (cycle.data && cycle.data.weekly_target) || app.settings().weekly_execution_goal || 85;
  return h('div', { class: 'stack' }, head, bar_, cycleHeader(cycle, st), ceoCard(cycle, st, goal), performance(cycle, st, goal),
    goalsCard(cycle), tacticsCard(cycle, st), incomeCard(cycle), milestonesCard(cycle), identityCard(cycle), compareCard(cycles, goal), archivedList(archived));
}

function cycleHeader(cycle, st) {
  return h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('h2', {}, cycle.title),
    h('div', { class: 'row' }, h('button', { class: 'btn ghost small', onclick: () => editCycle(cycle) }, 'Edit dates'), h('button', { class: 'btn ghost small', onclick: () => newCycle(cycle) }, 'Duplicate'),
      h('button', { class: 'btn ghost small', onclick: async () => { if (await confirmSheet('Archive this plan?', 'It stays in your history and comparisons but stops scoring new weeks.', 'Archive')) { await app.save('cycles', { ...cycle, status: 'archived', archived_at: app.now().toISOString() }); selId = null; rerender(); } } }, 'Archive'))),
    h('p', { class: 'small muted' }, `${fmtDate(cycle.start_date)} to ${fmtDate(cycle.end_date)} (${cycleWeeks(cycle)} weeks)` + (cycle.review_end_date && cycle.review_end_date > cycle.end_date ? `, then review ${fmtDate(addDays(cycle.end_date, 1))} to ${fmtDate(cycle.review_end_date)}` : '') + '. '
      + (st.phase === 'pre' ? `Starts in ${st.daysUntilStart} days.` : st.phase === 'active' ? `Week ${st.week}, ${st.daysRemaining} days remaining.` : st.phase === 'review' ? 'In quarterly review.' : 'Complete.')));
}

/* ---------------------------------------------------------- performance */
function performance(cycle, st, goal) {
  const tactics = app.get('tactics').filter((t) => t.cycle_id === cycle.id);
  const series = weeklySeries(cycle, tactics, app.today(), app.ctx());
  const week = selWeek || (st.phase === 'active' ? st.week : st.phase === 'pre' ? 1 : cycleWeeks(cycle));
  const exec = weeklyExecution(tactics, weekRange(cycle, week), app.ctx());
  return h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('h2', {}, 'Weekly performance'), h('span', { class: 'small muted' }, `Goal ${goal}%`)),
    barChart(series.map((s) => ({ label: `W${s.week}`, value: s.score })), { goal }),
    h('div', { class: 'row', style: 'margin:8px 0' }, series.map((s) => h('button', { class: 'chip', 'aria-pressed': String(s.week === week), onclick: () => { selWeek = s.week; rerender(); } }, `W${s.week}`))),
    h('div', { class: 'row between' }, h('strong', {}, `Week ${week}: ${exec.score == null ? 'no score yet' : Math.round(exec.score) + '%'}`), h('span', { class: 'small muted' }, `${fmtDate(exec.range.start)} to ${fmtDate(exec.range.end)}` + (exec.protectedDays ? ` · ${exec.protectedDays} protected` : ''))),
    h('div', { class: 'scroll-x' }, h('table', { class: 't' }, h('thead', {}, h('tr', {}, h('th', {}, 'Action'), h('th', { class: 'r' }, 'Done'), h('th', { class: 'r' }, 'Target'), h('th', { class: 'r' }, 'Score'))),
      h('tbody', {}, exec.rows.map((r) => h('tr', {}, h('td', {}, r.tactic.title, h('div', { class: 'tiny muted' }, `${AREA_LABEL[r.tactic.area] || r.tactic.area} · weight ${r.weight} · ${r.tactic.source === 'manual' ? 'logged by you' : 'counted automatically'}`)),
        h('td', { class: 'r' }, fmt(r.actual)), h('td', { class: 'r' }, r.included ? fmt(r.effTarget) : '—'), h('td', { class: 'r' }, r.pct == null ? '—' : Math.round(r.pct * 100) + '%')))))),
    h('p', { class: 'tiny muted' }, 'Each action is capped at 100% so an extra-strong area cannot hide a missed one. Protected days shrink targets; they never lower the score.'));
}

/* ------------------------------------------------------------- CEO review */
function ceoCard(cycle, st, goal) {
  const tactics = app.get('tactics').filter((t) => t.cycle_id === cycle.id);
  const reviews = (cycle.data && cycle.data.reviews) || {};
  if (st.phase === 'pre') return h('div', { class: 'card' }, h('h2', {}, 'Sunday CEO review'), h('p', { class: 'small muted' }, `Your first review is Sunday ${fmtDate(addDays(cycle.start_date, 6))}. Until the cycle starts there are no results to review. Use the time to set your numbers and fill week one.`));
  const week = st.phase === 'active' ? st.week : cycleWeeks(cycle);
  const exec = weeklyExecution(tactics, weekRange(cycle, week), app.ctx());
  const prev = week > 1 ? weeklyExecution(tactics, weekRange(cycle, week - 1), app.ctx()).score : null;
  const recs = ceoRecommendations(exec, prev, goal);
  const nextWeek = week + 1 <= cycleWeeks(cycle) ? week + 1 : null; const rv = reviews[week];
  const ta = h('textarea', { 'aria-label': 'Next week priorities, one per line', placeholder: 'One priority per line (up to 3 become starred tasks for Monday)', value: (rv && rv.priorities || []).join('\n') });
  return h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('h2', {}, 'Sunday CEO review'), h('span', { class: 'pill' }, `Week ${week}${rv ? ' · approved' : ''}`)),
    h('p', { class: 'small muted' }, dow(app.today()) === 0 ? 'Recommendations are rule-based from your actual results. You decide what next week\'s priorities are.' : 'Your review day is Sunday. Until then this is a look at where the week stands so far, so a low number now is not a verdict.'),
    h('ul', { class: 'brief' }, recs.map((r) => h('li', {}, r))),
    nextWeek ? [field('Next week\'s priorities', ta), h('div', { class: 'row', style: 'margin-top:10px' }, h('button', { class: 'btn', onclick: async () => {
      const lines = ta.value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 3);
      if (!lines.length) { toast('Write at least one priority to approve.', 'bad'); return; }
      const monday = weekRange(cycle, nextWeek).start;
      const had = (rv && rv.task_ids) || []; for (const id of had) { const t = app.find('tasks', id); if (t && t.status === 'todo') await app.remove('tasks', id); }
      const ids = []; for (const title of lines) { const t = await app.save('tasks', { title, status: 'todo', priority: 1, area: 'business', notes: 'From Sunday CEO review', due_date: null, scheduled_date: monday, est_minutes: null, goal_id: null, repeat: null, sort: 0, data: { from_review: week } }); if (t) ids.push(t.id); }
      await app.save('cycles', { ...cycle, data: { ...cycle.data, reviews: { ...reviews, [week]: { at: app.now().toISOString(), priorities: lines, task_ids: ids, score: exec.score } } } });
      toast(`Approved. ${lines.length} starred task(s) planned for ${fmtDate(monday)}.`, 'good'); rerender(); } }, rv ? 'Update approval' : 'Approve next week\'s priorities'))] : h('p', { class: 'small' }, 'This is the last week. Next: quarterly review.'));
}

/* ---------------------------------------------------------------- goals */
function goalsCard(cycle) {
  const goals = app.get('goals').filter((g) => g.cycle_id === cycle.id && !g.archived_at).sort((a, b) => a.sort - b.sort);
  const form = (g) => {
    const t = g || { cycle_id: cycle.id, title: '', area: 'life', kind: 'lag', source: 'manual', target: null, stretch: null, current: 0, unit: '', weight: 1, sort: goals.length, data: {} };
    openForm(g ? 'Edit goal' : 'New goal', [
      { key: 'title', label: 'Goal', full: true }, { key: 'area', label: 'Area', type: 'select', options: AREAS.map((a) => [a, AREA_LABEL[a]]) },
      { key: 'kind', label: 'Indicator', type: 'select', options: [['lag', 'Lag (a result)'], ['lead', 'Lead (an action)']] },
      { key: 'source', label: 'Measured by', type: 'select', options: [['manual', 'Numbers I enter'], ['binary', 'Done / not done'], ['deals_earned_solar', 'Solar commissions earned (Money)'], ['deals_signed_brand', 'Brand deals signed (Money)'], ['housing_savings', 'Housing savings (Money)'], ['workouts', 'Workouts logged'], ['meals', 'Days with three meals'], ['routine:hygiene', 'Hygiene routine days']], full: true },
      { key: 'target', label: 'Target', type: 'number', step: 'any' }, { key: 'stretch', label: 'Stretch', type: 'number', step: 'any' },
      { key: 'current', label: 'Current (manual goals)', type: 'number', step: 'any' }, { key: 'unit', label: 'Unit' }, { key: 'weight', label: 'Weight', type: 'number', step: 'any', min: 0 }], t,
    async (v) => { if (!v.title.trim()) { toast('Name the goal.', 'bad'); return false; } return app.save('goals', { ...t, ...v, title: v.title.trim(), current: v.current || 0, weight: v.weight ?? 1 }); },
    g ? { onDelete: () => app.save('goals', { ...g, archived_at: app.now().toISOString() }), deleteLabel: 'Archive', deleteMessage: 'The goal moves to your archive.' } : {});
  };
  return h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('h2', {}, 'Quarterly goals'), h('button', { class: 'btn small', onclick: () => form(null) }, '+ Goal')),
    goals.map((g) => { const p = app.goalProgress(g); const bin = g.source === 'binary';
      return h('div', { class: 'item' }, bin ? checkBtn(g.current >= 1, `${g.title}: mark ${g.current >= 1 ? 'not done' : 'done'}`, async () => { await app.save('goals', { ...g, current: g.current >= 1 ? 0 : 1 }); rerender(); }) : null,
        h('div', { class: 'body' }, h('div', { class: 't' }, g.title), !bin ? [bar(p.pct || 0, p.pct >= 1 ? 'good' : ''), h('div', { class: 'm' }, goalText(g, p))] : h('div', { class: 'm' }, `${AREA_LABEL[g.area] || g.area} · ${g.kind === 'lag' ? 'lag' : 'lead'} · done / not done`)),
        h('button', { class: 'link', onclick: () => form(g) }, 'Edit')); }));
}
function goalText(g, p) {
  const u = g.unit === 'USD' ? (n) => money(n) : (n) => `${fmt(n)}${g.unit ? ' ' + g.unit : ''}`;
  if (p.target == null) return `${u(p.current)} so far. ${g.source === 'housing_savings' ? 'Set your target rent in Money to size this goal.' : 'Add a target.'}`;
  return `${u(p.current)} of ${u(p.target)}${g.stretch ? ` (stretch ${u(g.stretch)})` : ''} · ${AREA_LABEL[g.area] || g.area} · ${p.auto ? 'counted automatically' : 'entered by you'}`;
}

/* ------------------------------------------------------- weekly actions */
function tacticsCard(cycle, st) {
  const ts = app.get('tactics').filter((t) => t.cycle_id === cycle.id && !t.archived_at).sort((a, b) => a.sort - b.sort);
  const form = (t0) => {
    const t = t0 || { cycle_id: cycle.id, goal_id: null, title: '', area: 'life', source: 'manual', unit: '', weekly_target: 1, weight: 1, sort: ts.length, data: {} };
    openForm(t0 ? 'Edit weekly action' : 'New weekly action', [
      { key: 'title', label: 'Action', full: true }, { key: 'area', label: 'Area', type: 'select', options: AREAS.map((a) => [a, AREA_LABEL[a]]) }, { key: 'unit', label: 'Unit (hours, touches…)' },
      { key: 'weekly_target', label: 'Target per week', type: 'number', step: 'any', min: 0 }, { key: 'weight', label: 'Weight', type: 'number', step: 'any', min: 0 },
      { key: 'source', label: 'Counted from', type: 'select', options: [['manual', 'Entries I log'], ['workouts', 'Workouts logged'], ['meals', 'Days with three meals'], ['routine:hygiene', 'Hygiene routine days'], ['routine:money_check', 'Money check routine days'], ['routine:journal_pm', 'Evening reflection days']], full: true },
      { key: 'goal_id', label: 'Feeds goal', type: 'select', options: [['', 'None'], ...app.get('goals').filter((g) => g.cycle_id === cycle.id && !g.archived_at).map((g) => [g.id, g.title])], full: true }], t,
    async (v) => { if (!v.title.trim()) { toast('Name the action.', 'bad'); return false; } return app.save('tactics', { ...t, ...v, title: v.title.trim(), weekly_target: v.weekly_target ?? 0, weight: v.weight ?? 1, goal_id: v.goal_id || null }); },
    t0 ? { onDelete: () => app.save('tactics', { ...t0, archived_at: app.now().toISOString() }), deleteLabel: 'Archive', deleteMessage: 'Past weeks keep their logs; the action stops counting.' } : {});
  };
  const defaults = ts.some((t) => t.data && t.data.default_target);
  return h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('h2', {}, 'Weekly actions (lead indicators)'), h('button', { class: 'btn small', onclick: () => form(null) }, '+ Action')),
    defaults ? h('div', { class: 'note' }, 'The weekly targets are starting defaults. Your time budget is 20h solar, 10h brand and content, 5h FTHR. Edit any number to match what you can really do.') : null,
    h('div', { class: 'scroll-x' }, h('table', { class: 't' }, h('thead', {}, h('tr', {}, h('th', {}, 'Action'), h('th', { class: 'r' }, 'Per week'), h('th', { class: 'r' }, 'Weight'), h('th', {}, ''))),
      h('tbody', {}, ts.map((t) => h('tr', {}, h('td', {}, t.title, h('div', { class: 'tiny muted' }, `${AREA_LABEL[t.area] || t.area} · ${t.source === 'manual' ? 'logged by you' : 'automatic'}`)), h('td', { class: 'r' }, `${fmt(t.weekly_target)} ${t.unit || ''}`), h('td', { class: 'r' }, t.weight), h('td', {}, h('button', { class: 'link', onclick: () => form(t) }, 'Edit'))))))));
}

/* --------------------------------------------------------- income targets */
function incomeCard(cycle) {
  const targets = (cycle.data && cycle.data.income_targets) || [];
  const goals = app.get('goals').filter((g) => g.cycle_id === cycle.id && !g.archived_at);
  const solarGoal = goals.find((g) => g.source === 'deals_earned_solar');
  const sum = targets.reduce((s, m) => s + Number(m.target || 0), 0);
  const deals = app.get('deals').filter((d) => d.stage !== 'lost');
  const inMonth = (date, m) => date && date.slice(0, 7) === m;
  const rows = targets.map((m) => ({ m, signed: deals.filter((d) => inMonth(d.signed_date, m.month)).reduce((s, d) => s + Number(d.signed), 0),
    earned: deals.filter((d) => inMonth(d.earned_date, m.month)).reduce((s, d) => s + Number(d.earned), 0), received: deals.filter((d) => inMonth(d.received_date, m.month)).reduce((s, d) => s + Number(d.received), 0) }));
  const edit = (i) => { const m = targets[i];
    openForm(`${monthName(m.month + '-01')} income targets`, [{ key: 'minimum', label: 'Minimum ($)', type: 'number', step: 'any' }, { key: 'target', label: 'Target ($)', type: 'number', step: 'any' }, { key: 'stretch', label: 'Stretch ($)', type: 'number', step: 'any' }], m,
      async (v) => app.save('cycles', { ...cycle, data: { ...cycle.data, income_targets: targets.map((x, j) => (j === i ? { ...x, minimum: v.minimum || 0, target: v.target || 0, stretch: v.stretch || 0 } : x)) } })); };
  const gap = solarGoal && solarGoal.target && sum < solarGoal.target ? h('div', { class: 'note warn' }, `Your three monthly targets add up to ${money(sum)}, which is less than your ${money(solarGoal.target)} solar commission goal. Raise the monthly targets or lower the goal so the plan agrees with itself. Nothing has been changed for you.`) : null;
  return h('div', { class: 'card' }, h('h2', {}, 'Monthly income targets'), h('p', { class: 'small muted' }, 'Signed, earned and received are different things and are shown apart. They are never added together.'), gap,
    h('div', { class: 'scroll-x' }, h('table', { class: 't' }, h('thead', {}, h('tr', {}, ['Month', 'Minimum', 'Target', 'Stretch', 'Signed', 'Earned', 'Received', ''].map((x, i) => h('th', { class: i > 0 && i < 7 ? 'r' : '' }, x)))),
      h('tbody', {}, rows.map(({ m, signed, earned, received }, i) => h('tr', {}, h('td', {}, monthName(m.month + '-01') + ' ' + m.month.slice(0, 4)), h('td', { class: 'r' }, money(m.minimum)), h('td', { class: 'r' }, money(m.target)), h('td', { class: 'r' }, money(m.stretch)),
        h('td', { class: 'r' }, money(signed)), h('td', { class: 'r' }, money(earned)), h('td', { class: 'r' }, money(received)), h('td', {}, h('button', { class: 'link', onclick: () => edit(i) }, 'Edit'))))))));
}

/* ------------------------------------------------------------- milestones */
function milestonesCard(cycle) {
  const ms = app.get('milestones').filter((m) => m.cycle_id === cycle.id);
  const add = (level, period) => openForm(level === 'monthly' ? `Month ${period} project` : `Week ${period} milestone`, [{ key: 'title', label: 'What', full: true }], { title: '' },
    async (v) => { if (!v.title.trim()) { toast('Write what it is.', 'bad'); return false; } return app.save('milestones', { cycle_id: cycle.id, goal_id: null, level, period, title: v.title.trim(), done: false, done_at: null, data: {} }); });
  const row = (m) => h('div', { class: `item ${m.done ? 'done' : ''}` }, checkBtn(m.done, `${m.done ? 'Reopen' : 'Complete'}: ${m.title}`, async () => { await app.save('milestones', { ...m, done: !m.done, done_at: m.done ? null : app.now().toISOString() }); rerender(); }), h('div', { class: 'body' }, h('div', { class: 't' }, m.title)),
    h('button', { class: 'link', 'aria-label': `Remove ${m.title}`, onclick: async () => { await app.remove('milestones', m.id); rerender(); } }, 'Remove'));
  const weeks = [...new Set(ms.filter((m) => m.level === 'weekly').map((m) => m.period))].sort((a, b) => a - b);
  return h('div', { class: 'card' }, h('h2', {}, 'Monthly projects and weekly milestones'),
    [1, 2, 3].map((p) => h('div', {}, h('div', { class: 'card-head', style: 'margin-top:12px' }, h('h3', {}, `Month ${p} (weeks ${(p - 1) * 4 + 1}–${p * 4})`), h('button', { class: 'link', onclick: () => add('monthly', p) }, '+ project')), ms.filter((m) => m.level === 'monthly' && m.period === p).map(row))),
    h('div', { class: 'card-head', style: 'margin-top:16px' }, h('h3', {}, 'Weekly milestones'), h('button', { class: 'link', onclick: () => openForm('New weekly milestone', [{ key: 'week', label: 'Week (1–12)', type: 'number', min: 1 }, { key: 'title', label: 'What', full: true }], { week: 1, title: '' }, async (v) => { if (!v.title.trim() || !v.week) { toast('Add a week and a title.', 'bad'); return false; } return app.save('milestones', { cycle_id: cycle.id, goal_id: null, level: 'weekly', period: v.week, title: v.title.trim(), done: false, done_at: null, data: {} }); }) }, '+ milestone')),
    weeks.map((w) => h('div', {}, h('div', { class: 'anchor' }, `Week ${w}`), ms.filter((m) => m.level === 'weekly' && m.period === w).map(row))));
}

/* --------------------------------------------- vision, identity, constraints */
function identityCard(cycle) {
  const d = cycle.data || {};
  const lines = (k) => (d[k] || []).join('\n');
  const f = { vision: h('textarea', { value: d.vision || '' }), anti: h('textarea', { value: d.anti_vision || '' }), identity: h('textarea', { value: lines('identity') }), cons: h('textarea', { value: lines('constraints') }) };
  const split = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);
  return h('div', { class: 'card' }, h('h2', {}, 'Vision, identity and constraints'),
    h('div', { class: 'form' }, field('Annual vision', f.vision), field('Anti-vision (the life I refuse to drift into)', f.anti), field('Identity statements (one per line)', f.identity), field('Personal constraints and non-negotiables (one per line)', f.cons)),
    h('div', { class: 'row', style: 'margin-top:12px' }, h('button', { class: 'btn', onclick: async () => { if (await app.save('cycles', { ...cycle, data: { ...d, vision: f.vision.value, anti_vision: f.anti.value, identity: split(f.identity.value), constraints: split(f.cons.value) } })) { toast('Saved.', 'good'); rerender(); } } }, 'Save')));
}

/* ------------------------------------------------------------ compare */
function compareCard(cycles, goal) {
  if (cycles.length < 2) return h('div', { class: 'card' }, h('h2', {}, 'Quarter over quarter'), h('p', { class: 'small muted' }, 'Once you have a second plan (duplicate this one when the quarter ends), its results sit beside this one here.'));
  const rows = cycles.map((c) => { const ts = app.get('tactics').filter((t) => t.cycle_id === c.id); const ser = weeklySeries(c, ts, app.today(), app.ctx()).filter((s) => s.score != null);
    const avg = ser.length ? ser.reduce((s, x) => s + x.score, 0) / ser.length : null; const gs = app.get('goals').filter((g) => g.cycle_id === c.id && !g.archived_at);
    const p = gs.map((g) => app.goalProgress(g).pct).filter((x) => x != null); return { c, avg, weeks: ser.length, goalsAvg: p.length ? p.reduce((s, x) => s + x, 0) / p.length : null }; });
  return h('div', { class: 'card' }, h('h2', {}, 'Quarter over quarter'), h('table', { class: 't' }, h('thead', {}, h('tr', {}, h('th', {}, 'Plan'), h('th', { class: 'r' }, 'Weeks scored'), h('th', { class: 'r' }, 'Avg execution'), h('th', { class: 'r' }, 'Goal progress'))),
    h('tbody', {}, rows.map((r) => h('tr', {}, h('td', {}, r.c.title), h('td', { class: 'r' }, r.weeks), h('td', { class: 'r' }, r.avg == null ? '—' : Math.round(r.avg) + '%'), h('td', { class: 'r' }, r.goalsAvg == null ? '—' : Math.round(r.goalsAvg * 100) + '%'))))));
}
function archivedList(archived) {
  if (!archived.length) return null;
  return h('details', { class: 'card' }, h('summary', {}, `Archived plans (${archived.length})`), archived.map((c) => h('div', { class: 'item' }, h('div', { class: 'body' }, c.title, h('div', { class: 'm' }, `${fmtDate(c.start_date)} to ${fmtDate(c.end_date)}`)), h('button', { class: 'link', onclick: async () => { await app.save('cycles', { ...c, status: 'draft', archived_at: null }); rerender(); } }, 'Restore'))));
}

/* ------------------------------------------------- create / duplicate / edit */
function newCycle(from) {
  const firstMondayOnOrAfter = (ymd) => { let d = ymd; while (dow(d) !== 1) d = addDays(d, 1); return d; };
  const start = firstMondayOnOrAfter(from ? addDays(from.review_end_date || from.end_date, 1) : addDays(app.today(), 7));
  openForm(from ? 'Duplicate plan' : 'New 12 week plan', [{ key: 'title', label: 'Name', full: true }, { key: 'start', label: 'Starts (a Monday)', type: 'date' }, { key: 'review', label: 'Review days after week 12', type: 'number', min: 0 }],
    { title: from ? from.title.replace(/Q\d \d{4}/, '').trim() + ' (copy)' : 'My 12 week plan', start, review: 3 },
    async (v) => {
      if (!v.title.trim() || !isValidYmd(v.start)) { toast('Add a name and a start date.', 'bad'); return false; }
      if (dow(v.start) !== 1) { toast('A 12 week year starts on a Monday. Pick a Monday.', 'bad'); return false; }
      const end = addDays(v.start, 83), id = uuid();
      const cyc = await app.save('cycles', { id, title: v.title.trim(), start_date: v.start, end_date: end, review_end_date: addDays(end, v.review ?? 3), status: 'draft', archived_at: null,
        data: from ? { ...from.data, reviews: {}, income_targets: (from.data.income_targets || []).map((m, i) => ({ ...m, month: addDays(v.start, i * 28).slice(0, 7) })) } : { weekly_target: app.settings().weekly_execution_goal || 85, vision: '', anti_vision: '', identity: [], constraints: [], income_targets: [] } });
      if (!cyc) return false;
      if (from) {
        const gmap = {};
        for (const g of app.get('goals').filter((x) => x.cycle_id === from.id && !x.archived_at)) { const ng = await app.save('goals', { ...g, id: uuid(), cycle_id: id, current: g.source === 'binary' ? 0 : g.current }); if (ng) gmap[g.id] = ng.id; }
        for (const t of app.get('tactics').filter((x) => x.cycle_id === from.id && !x.archived_at)) await app.save('tactics', { ...t, id: uuid(), cycle_id: id, goal_id: gmap[t.goal_id] || null });
        for (const m of app.get('milestones').filter((x) => x.cycle_id === from.id)) await app.save('milestones', { ...m, id: uuid(), cycle_id: id, goal_id: gmap[m.goal_id] || null, done: false, done_at: null });
      }
      selId = id; return true;
    }, { saveLabel: from ? 'Duplicate' : 'Create plan' });
}
function editCycle(c) {
  openForm('Edit plan', [{ key: 'title', label: 'Name', full: true }, { key: 'start_date', label: 'Starts (a Monday)', type: 'date' }, { key: 'review_end_date', label: 'Review ends', type: 'date' }, { key: 'weekly_target', label: 'Weekly execution goal (%)', type: 'number', min: 1 },
    { key: 'status', label: 'Status', type: 'select', options: [['active', 'Active'], ['draft', 'Draft']] }], { ...c, weekly_target: (c.data && c.data.weekly_target) || 85 },
  async (v) => { if (!isValidYmd(v.start_date) || dow(v.start_date) !== 1) { toast('Pick a Monday to start on.', 'bad'); return false; }
    const end = addDays(v.start_date, 83); return app.save('cycles', { ...c, title: v.title.trim() || c.title, start_date: v.start_date, end_date: end, review_end_date: v.review_end_date && v.review_end_date >= end ? v.review_end_date : addDays(end, 3), status: v.status, data: { ...c.data, weekly_target: v.weekly_target || 85 } }); });
}
const fmt = (n) => (Math.round(Number(n) * 10) / 10).toString();
