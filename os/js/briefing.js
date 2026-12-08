/* briefing.js — the daily briefing, written from her own records by plain rules.
   It answers the six questions the brief asks. No model is involved, so it cannot
   invent a number, a prospect or a payment; when the data is not there it says so.
   (AI-written briefings are Phase 3 and will read the same facts.) */
import { addDays, diffDays, fmtDate, localDateOf, fmtTime } from './dates.js';
import { cycleStatus, cycleWeeks } from './plan.js';
import { money } from './ui.js';
import { wishReady } from './finance.js';

export function buildBriefing(app) {
  const today = app.today(), tz = app.tz(), mode = app.mode(today);
  const cycle = app.cycle(), st = cycle && cycleStatus(cycle, today);
  const tasks = app.get('tasks').filter((t) => t.status === 'todo' || t.status === 'doing');
  const overdue = tasks.filter((t) => t.due_date && t.due_date < today);
  const dueSoon = tasks.filter((t) => t.due_date && t.due_date >= today && t.due_date <= addDays(today, 3));
  const events = app.get('events').filter((e) => e.status !== 'skipped' && localDateOf(e.start_at, tz) === today && !e.all_day).sort((a, b) => a.start_at.localeCompare(b.start_at));
  const pays7 = app.payments(7), pays3 = app.payments(3);
  const d = app.derived(), rev = d.revenue;
  const wishes = app.get('wishlist').filter((w) => wishReady(w, app.now()));
  const inbox = app.get('captures').filter((c) => c.status === 'inbox');
  const exec = app.thisWeekExec();
  const protectedToday = app.dayLog(today) && app.dayLog(today).protected;

  const attention = [];
  if (protectedToday) attention.push(`Today is marked ${protectedToday}. Nothing is scored against you. Take care of what you need first.`);
  if (mode === 'survival') attention.push('You are in Survival mode: the day is hygiene, food, safety and housing for tonight, one solar follow-up, five pitches, and rest.');
  events.forEach((e) => attention.push(`${fmtTime(e.start_at, tz)}: ${e.title}`));
  overdue.slice(0, 4).forEach((t) => attention.push(`Overdue: ${t.title} (was due ${fmtDate(t.due_date)})`));
  if (pays3.length) attention.push(`Due in 3 days: ${pays3.map((p) => `${p.rec.name} ${money(p.amount)} on ${fmtDate(p.date)}`).join('; ')}`);
  if (wishes.length) attention.push(`${wishes.length} wishlist item(s) have finished the 72-hour wait. Decide: buy it or let it go.`);
  if (inbox.length) attention.push(`${inbox.length} captured item(s) in your Inbox need sorting.`);

  const money_ = [];
  if (rev.all.outstanding > 0) money_.push(`${money(rev.all.outstanding)} is earned but not yet received. Follow up on payment.`);
  const lowSignal = exec && exec.rows.filter((r) => r.included && ['solar', 'brand'].includes(r.tactic.area) && r.pct < 1);
  if (lowSignal && lowSignal.length) lowSignal.forEach((r) => money_.push(`${r.tactic.title}: ${fmt(r.actual)} of ${fmt(r.effTarget)} ${r.tactic.unit || ''} this week. This is the most direct money action.`));
  else if (!exec) money_.push('Today\'s money moves: one solar follow-up and five qualified brand pitches or follow-ups. Log them on the Today screen.');
  if (rev.all.projected > 0) money_.push(`${money(rev.all.projected)} is projected in your pipeline (not yet signed). It is a forecast, not cash.`);
  if (!money_.length) money_.push('Keep prospecting and pitching today. Log each touch so the week is measured, not guessed.');

  const deadlines = [];
  pays7.slice(0, 6).forEach((p) => deadlines.push(`${p.rec.name}: ${money(p.amount)} on ${fmtDate(p.date)}`));
  dueSoon.slice(0, 5).forEach((t) => deadlines.push(`Task due ${fmtDate(t.due_date)}: ${t.title}`));
  if (d.cash.cashOnHand < app.paymentsTotal(7)) deadlines.push(`Cash on hand (${money(d.cash.cashOnHand)}) is less than the ${money(app.paymentsTotal(7))} due in the next 7 days.`);
  if (!deadlines.length) deadlines.push('Nothing due in the next few days that you have entered.');

  const follow = [];
  app.get('deals').filter((x) => x.stage === 'signed' && x.signed > 0 && !x.earned).slice(0, 4).forEach((x) => follow.push(`${x.title}: signed, not yet earned. Check the next step.`));
  inbox.filter((c) => c.kind === 'opportunity' || c.kind === 'contact').slice(0, 4).forEach((c) => follow.push(`${c.kind === 'contact' ? 'Contact' : 'Opportunity'} captured: ${c.body}`));
  if (!follow.length) follow.push('No follow-ups on record yet. The Solar and Brand CRMs arrive in Phase 2 and will fill this in; until then, capture opportunities with the + button.');

  const less = [];
  if (mode === 'survival') less.push('Everything outside the Survival list. It is allowed to wait.');
  tasks.filter((t) => !t.due_date && !t.goal_id && t.priority !== 1).slice(0, 3).forEach((t) => less.push(`${t.title} (no deadline, no goal)`));
  if (wishes.length === 0 && app.get('wishlist').some((w) => w.status === 'waiting')) less.push('Wishlist purchases: still inside the 72-hour wait.');
  if (!less.length) less.push('Nothing flagged. Do not add new projects today; park ideas in the Inbox.');

  const closest = [];
  if (exec) {
    exec.rows.filter((r) => r.included && r.pct < 1).sort((a, b) => (b.weight * (1 - b.pct)) - (a.weight * (1 - a.pct))).slice(0, 3)
      .forEach((r) => closest.push(`${r.tactic.title}: ${fmt(Math.max(0, r.effTarget - r.actual))} ${r.tactic.unit || ''} left this week.`));
    if (!closest.length) closest.push('Every weekly action is at target. Protect your rest and get ahead only if you have energy.');
  } else if (st && st.phase === 'pre') {
    closest.push(`The Foundation Era starts in ${st.daysUntilStart} days. Use them: set your target rent in Money, line up therapy providers, and fill your first week on the calendar.`);
  } else closest.push('Set up a plan with weekly actions to see what moves you closest.');

  const header = !cycle ? 'No active plan.' : st.phase === 'pre' ? `Pre-season: ${st.daysUntilStart} days until ${cycle.title}.` : st.phase === 'active' ? `Week ${st.week} of ${cycleWeeks(cycle)}, ${st.daysRemaining} days left.` : st.phase === 'review' ? 'Quarterly review days.' : 'Cycle complete.';
  return { header, sections: [
    ['What needs my attention today?', attention.length ? attention : ['Nothing urgent on record. A calm day is a good day to move one big thing.']],
    ['What can I do to generate money today?', money_],
    ['What deadlines or payments are approaching?', deadlines],
    ['Which opportunities require follow-up?', follow],
    ['What should I deprioritize?', less],
    ['What moves me closest to my quarterly goals?', closest],
  ] };
}
const fmt = (n) => (Math.round(n * 10) / 10).toString();
