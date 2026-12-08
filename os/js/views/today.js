/* views/today.js — the command center. */
import { app, MODES, AREA_LABEL } from '../core.js';
import { h, icon, ring, bar, money, pct, field, selectEl } from '../ui.js';
import { greeting, fmtDateLong, fmtDate, fmtTime, localDateOf, partsIn, pad, monthName } from '../dates.js';
import { cycleStatus, cycleWeeks, cycleMonthOf } from '../plan.js';
import { buildBriefing } from '../briefing.js';
import { savingsMilestones } from '../finance.js';
import { taskRow, checkBtn, openTaskSheet, openCapture, rerender } from './shared.js';

let clockTimer = null;

export function render() {
  const tz = app.tz(), today = app.today(), set = app.settings();
  const cycle = app.cycle(), st = cycle && cycleStatus(cycle, today);
  const d = app.derived(), exec = app.thisWeekExec(), ds = app.dayScore();
  const goal = set.weekly_execution_goal || 85;
  const mode = app.mode(today);

  /* date and time: a display clock only. Nothing is scheduled by it. */
  const clock = h('span', { id: 'clock', 'aria-live': 'off' });
  const tick = () => { const p = partsIn(app.now(), tz); clock.textContent = `${p.hh % 12 || 12}:${pad(p.mm)} ${p.hh < 12 ? 'AM' : 'PM'}`; };
  tick(); clearInterval(clockTimer); clockTimer = setInterval(() => { if (!document.contains(clock)) { clearInterval(clockTimer); return; } tick(); }, 15000);

  const phaseText = !cycle ? 'No active plan' : st.phase === 'pre' ? `Starts in ${st.daysUntilStart} day${st.daysUntilStart === 1 ? '' : 's'}` : st.phase === 'active' ? `Week ${st.week} of ${cycleWeeks(cycle)} · ${st.daysRemaining} days left` : st.phase === 'review' ? 'Quarterly review days' : 'Cycle complete';

  const head = h('div', { class: 'page-head' },
    h('div', { class: 'eyebrow' }, cycle ? cycle.title : 'Becoming Her OS'),
    h('h1', {}, `${greeting(tz, app.now())}, ${set.name || 'Kyla'}.`),
    h('p', {}, fmtDateLong(today), ' · ', clock, ` · ${tz.replace('_', ' ')} · `, h('strong', {}, phaseText)));

  /* scores */
  const dayProt = ds.protected ? ds.protected : null;
  const scores = h('div', { class: 'card' },
    h('div', { class: 'card-head' }, h('h3', {}, 'Execution'), h('a', { href: '#/plan' }, 'Plan')),
    h('div', { class: 'row', style: 'justify-content:space-around' },
      ring(ds.score, 'Today', { protectedLabel: dayProt ? `${dayProt} day, protected` : undefined }),
      ring(exec ? exec.score : null, 'This week', { protectedLabel: exec ? undefined : 'not started' })),
    h('p', { class: 'small muted', style: 'margin-top:10px' }, exec && exec.score != null ? `Goal ${goal}%. ${exec.protectedDays ? exec.protectedDays + ' protected day(s) already reduced this week\'s targets.' : ''}` : st && st.phase === 'pre' ? 'Weekly scoring begins when the cycle starts.' : 'Log actions below to start the week\'s score.'));

  /* the money row */
  const rev = d.revenue;
  const hs = d.housing;
  const stat = (label, num, sub, href) => h('div', { class: 'card stat' }, h('div', { class: 'label' }, label), h('div', { class: 'num' }, num), sub ? h('div', { class: 'sub' }, sub) : null, href ? h('a', { class: 'tiny', href }, 'Open') : null);
  const ms = savingsMilestones(d.cash.housing, set.savings_milestones || [1000, 5000, 10000, 20000]);
  const pays7 = app.payments(7), pays30 = app.payments(30);
  const stats = h('div', { class: 'grid g4' },
    stat('Cash on hand', money(d.cash.cashOnHand), `Checking, cash and savings. Credit available: ${money(d.cash.availableCredit)}`, '#/money'),
    stat('Housing savings', money(d.cash.housing), hs.entered ? `${Math.round(hs.pct * 100)}% of ${money(hs.required)} needed` : ms.next ? `${Math.round(ms.pctToNext * 100)}% to ${money(ms.next)}` : 'Set a target rent in Money to see the goal', '#/money/housing'),
    stat('Solar commissions', money(rev.solar.earned), `earned · ${money(rev.solar.projected)} projected · ${money(rev.solar.received)} received`, '#/money/revenue'),
    stat('Brand deals', money(rev.brand.signed), `signed · ${money(rev.brand.received)} cash collected`, '#/money/revenue'),
    stat('Bills due', money(app.paymentsTotal(7)), `next 7 days (${pays7.length}) · ${money(app.paymentsTotal(30))} in 30 days`, '#/money/bills'),
    stat('Quarter', st ? (st.phase === 'active' ? `Week ${st.week}` : st.phase === 'pre' ? `${st.daysUntilStart}d to go` : '—') : '—', st ? phaseText : 'Create a plan', '#/plan'));

  /* top 3 + appointments */
  const top = app.topTasks(3);
  const topCard = h('div', { class: 'card' },
    h('div', { class: 'card-head' }, h('h3', {}, 'Today\'s three'), h('button', { class: 'link', onclick: () => openTaskSheet(null, { priority: 1 }) }, '+ add')),
    top.length ? top.map((t) => taskRow(t)) : h('div', { class: 'empty' }, 'No open tasks. Add the one thing that would make today a win.'));
  const evs = app.get('events').filter((e) => e.status !== 'skipped' && localDateOf(e.start_at, tz) === today).sort((a, b) => a.start_at.localeCompare(b.start_at));
  const apptCard = h('div', { class: 'card' },
    h('div', { class: 'card-head' }, h('h3', {}, 'Today\'s schedule'), h('a', { href: '#/calendar' }, 'Calendar')),
    evs.length ? evs.map((e) => h('div', { class: 'item' }, h('div', { class: 'body' }, h('div', { class: 't' }, e.title), h('div', { class: 'm' }, e.all_day ? 'All day' : `${fmtTime(e.start_at, tz)} – ${fmtTime(e.end_at, tz)}`, ` · ${AREA_LABEL[e.area] || e.area}`, e.location ? ` · ${e.location}` : '')))) : h('div', { class: 'empty' }, 'Nothing scheduled today.'));

  /* lead indicators */
  const tactics = cycle ? app.get('tactics').filter((t) => t.cycle_id === cycle.id && !t.archived_at) : [];
  const lead = (title, rows, note) => h('div', { class: 'card' }, h('h3', {}, title),
    rows.length ? rows.map((r) => {
      const quick = r.tactic.source === 'manual' ? (r.tactic.unit === 'hours' ? [1] : [1, 5]) : [];
      return h('div', { class: 'stack', style: 'gap:6px;margin:10px 0' },
        h('div', { class: 'row between' }, h('span', { class: 'small' }, r.tactic.title), h('span', { class: 'small muted' }, `${fmt(r.actual)} / ${fmt(r.effTarget)} ${r.tactic.unit || ''}`)),
        bar(r.pct || 0, r.pct >= 1 ? 'good' : ''),
        quick.length ? h('div', { class: 'row' }, quick.map((q) => h('button', { class: 'btn ghost small', 'aria-label': `Log ${q} ${r.tactic.unit} for ${r.tactic.title}`, onclick: async () => { await app.logTactic(r.tactic, q); rerender(); } }, `+${q}`))) : null);
    }) : h('div', { class: 'empty' }, note));
  const rowsOf = (...areas) => exec ? exec.rows.filter((r) => areas.includes(r.tactic.area) && r.included) : [];
  const leadNote = st && st.phase === 'pre' ? 'Weekly tracking begins on ' + fmtDate(cycle.start_date) + '.' : 'No weekly actions set for this.';
  const leadGrid = h('div', { class: 'grid g2' },
    lead('Solar prospecting', rowsOf('solar'), leadNote), lead('Brand outreach and content', rowsOf('brand'), leadNote),
    lead('Workouts and hygiene', rowsOf('fitness', 'hygiene', 'nutrition'), leadNote), lead('Money and wellness', rowsOf('money', 'wellness', 'product'), leadNote));

  /* routine and milestones */
  const items = app.routineFor(mode);
  const doneN = items.filter((i) => app.isChecked(i.id, today)).length;
  const hyg = items.filter((i) => i.area === 'hygiene'); const hygDone = hyg.filter((i) => app.isChecked(i.id, today)).length;
  const routineCard = h('div', { class: 'card' },
    h('div', { class: 'card-head' }, h('h3', {}, `${MODES[mode].label} routine`), h('a', { href: '#/routine' }, 'Open')),
    h('div', { class: 'row between small' }, h('span', {}, `${doneN} of ${items.length} done`), h('span', { class: 'muted' }, hyg.length ? `Hygiene ${hygDone}/${hyg.length}` : '')), bar(items.length ? doneN / items.length : 0, doneN === items.length && items.length ? 'good' : ''),
    h('div', { style: 'margin-top:8px' }, items.filter((i) => !app.isChecked(i.id, today)).slice(0, 3).map((i) => h('div', { class: 'item' }, checkBtn(false, `Complete: ${i.title}`, async () => { await app.toggleRoutine(i, today); rerender(); }), h('div', { class: 'body' }, h('div', { class: 't' }, i.title))))));
  const month = cycle && st && st.phase === 'active' ? cycleMonthOf(st.week) : 1;
  const mls = cycle ? app.get('milestones').filter((m) => m.cycle_id === cycle.id && m.level === 'monthly' && m.period === month) : [];
  const msCard = h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('h3', {}, `Business milestones · month ${month}`), h('a', { href: '#/plan' }, 'Plan')),
    mls.length ? mls.map((m) => h('div', { class: `item ${m.done ? 'done' : ''}` }, checkBtn(m.done, `${m.done ? 'Reopen' : 'Complete'} milestone: ${m.title}`, async () => { await app.save('milestones', { ...m, done: !m.done, done_at: m.done ? null : app.now().toISOString() }); rerender(); }), h('div', { class: 'body' }, h('div', { class: 't' }, m.title)))) : h('div', { class: 'empty' }, 'No milestones for this month.'));

  /* briefing */
  const b = buildBriefing(app);
  const brief = h('div', { class: 'card brief' }, h('div', { class: 'card-head' }, h('h2', {}, 'Daily briefing'), h('span', { class: 'pill' }, 'built from your records')),
    h('p', { class: 'small muted' }, b.header, ' This briefing is written by rules from what you have entered, so it never invents a number. AI-written briefings arrive in Phase 3.'),
    b.sections.map(([q, lines]) => [h('h3', {}, q), h('ul', {}, lines.map((l) => h('li', {}, l)))]));

  /* quick capture */
  const capText = h('input', { type: 'text', 'aria-label': 'Quick capture', placeholder: 'Capture a task, expense, idea or note…' });
  const capKind = selectEl([['task', 'Task'], ['idea', 'Idea'], ['note', 'Note'], ['contact', 'Contact'], ['opportunity', 'Opportunity'], ['expense', 'Expense…']], 'task', { 'aria-label': 'Capture type', style: 'max-width:150px' });
  const quick = async (e) => {
    e && e.preventDefault(); const v = capText.value.trim(); if (!v) return;
    if (capKind.value === 'expense') { openCapture('expense'); return; }
    if (capKind.value === 'task') await app.save('tasks', { title: v, status: 'todo', priority: 0, area: 'life', notes: null, due_date: null, scheduled_date: null, est_minutes: null, goal_id: null, repeat: null, sort: 0, data: { captured: true } });
    else await app.save('captures', { kind: capKind.value, body: v, status: 'inbox', data: {} });
    rerender();
  };
  const capture = h('form', { class: 'card', onsubmit: quick }, h('h3', {}, 'Quick capture'), h('div', { class: 'row', style: 'flex-wrap:nowrap' }, capText, capKind, h('button', { class: 'btn', type: 'submit' }, 'Save')));

  /* mode switch, affirmation */
  const modeCard = h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('h3', {}, 'Today\'s mode')),
    h('div', { class: 'tabs', role: 'group', 'aria-label': 'Daily mode' }, Object.entries(MODES).map(([k, m]) => h('button', { class: 'chip', 'aria-pressed': String(k === mode), onclick: async () => { await app.setMode(today, k); rerender(); } }, m.label))),
    h('p', { class: 'small muted' }, MODES[mode].blurb));
  const affirm = h('div', { class: 'card' }, h('div', { class: 'eyebrow' }, 'Today\'s affirmation'), h('p', { class: 'affirm', style: 'margin-top:8px' }, app.affirmation() || 'Add affirmations in Settings.'));

  return h('div', { class: 'stack' }, head,
    h('div', { class: 'grid g3' }, scores, modeCard, affirm),
    stats, h('div', { class: 'grid g2' }, topCard, apptCard), capture, leadGrid, h('div', { class: 'grid g2' }, routineCard, msCard), brief);
}
const fmt = (n) => (Math.round(n * 10) / 10).toString();
