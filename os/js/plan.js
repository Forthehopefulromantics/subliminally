/* plan.js — the 12 Week Year arithmetic. Pure functions, no DOM, no storage.

   The rules that matter, and where they live:
   - Weekly execution = weighted % of planned actions completed. Each action's
     completion is capped at 100% so a big week in one area cannot hide a miss in
     another. (weeklyExecution)
   - A protected day (rest, safety, health) is never held against her: it shrinks
     that week's targets by 1/7 per protected day, and a protected day has no daily
     score at all. (effectiveTarget, dayScore)
   - Revenue goals read one measure each and never add measures together.
     (goalProgress, and revenueTotals in finance.js) */
import { addDays, diffDays, weekStart } from './dates.js';

/* Where a date sits in a cycle. */
export function cycleStatus(cycle, ymd) {
  const { start_date: start, end_date: end } = cycle;
  const reviewEnd = cycle.review_end_date || end;
  const length = diffDays(start, end) + 1;
  if (ymd < start) return { phase: 'pre', week: 0, day: 0, length, daysUntilStart: diffDays(ymd, start), daysRemaining: length };
  if (ymd <= end) {
    const day = diffDays(start, ymd) + 1;
    return { phase: 'active', week: Math.ceil(day / 7), day, length, daysUntilStart: 0, daysRemaining: diffDays(ymd, end) };
  }
  if (ymd <= reviewEnd) return { phase: 'review', week: Math.ceil(length / 7), day: length, length, daysUntilStart: 0, daysRemaining: 0 };
  return { phase: 'post', week: Math.ceil(length / 7), day: length, length, daysUntilStart: 0, daysRemaining: 0 };
}

export const weekRange = (cycle, week) => {
  const start = addDays(cycle.start_date, (week - 1) * 7);
  return { start, end: addDays(start, 6) };
};
export const cycleWeeks = (cycle) => Math.ceil((diffDays(cycle.start_date, cycle.end_date) + 1) / 7);
export const cycleMonthOf = (week) => Math.min(3, Math.ceil(week / 4));   // 4-week blocks: weeks 1-4, 5-8, 9-12

const inRange = (d, r) => d >= r.start && d <= r.end;

/* ctx = { logs, workouts, routineItems, routineChecks, dayLogs, wellness, settings } — arrays of rows. */

/* Did she complete every enabled routine item carrying this key, in that day's mode? */
export function routineKeyDone(key, date, ctx) {
  const dl = (ctx.dayLogs || []).find((d) => d.log_date === date);
  const mode = (dl && dl.mode) || (ctx.settings && ctx.settings.mode) || 'standard';
  const need = (ctx.routineItems || []).filter((i) => i.enabled && i.mode === mode && i.key === key);
  if (!need.length) return false;
  const done = new Set((ctx.routineChecks || []).filter((c) => c.log_date === date).map((c) => c.item_id));
  return need.every((i) => done.has(i.id));
}

export function mealsComplete(w) {
  return !!w && Array.isArray(w.meals) && w.meals.filter((m) => m && m.done).length >= 3;
}

export function tacticActual(tactic, range, ctx) {
  const src = tactic.source || 'manual';
  if (src === 'manual') {
    return (ctx.logs || []).filter((l) => l.tactic_id === tactic.id && inRange(l.log_date, range)).reduce((s, l) => s + Number(l.amount || 0), 0);
  }
  if (src === 'workouts') return (ctx.workouts || []).filter((w) => inRange(w.log_date, range) && w.kind !== 'recovery').length;
  if (src === 'meals') return (ctx.wellness || []).filter((w) => inRange(w.log_date, range) && mealsComplete(w)).length;
  if (src.startsWith('routine:')) {
    const key = src.slice(8);
    let n = 0;
    for (let d = range.start; d <= range.end; d = addDays(d, 1)) if (routineKeyDone(key, d, ctx)) n++;
    return n;
  }
  return 0;
}

export function protectedDaysIn(range, dayLogs) {
  return (dayLogs || []).filter((d) => d.protected && inRange(d.log_date, range)).length;
}

/* A weekly target shrinks by 1/7 for every protected day, never below zero. */
export function effectiveTarget(target, protectedDays) {
  const p = Math.min(7, Math.max(0, protectedDays));
  return Number(target) * (7 - p) / 7;
}

export function weeklyExecution(tactics, range, ctx) {
  const prot = protectedDaysIn(range, ctx.dayLogs);
  const rows = tactics.filter((t) => !t.archived_at).map((t) => {
    const actual = tacticActual(t, range, ctx);
    const eff = effectiveTarget(t.weekly_target, prot);
    const included = eff > 0 && Number(t.weight) > 0;
    const pct = included ? Math.min(actual / eff, 1) : null;       // capped at 100% per action
    return { tactic: t, actual, target: Number(t.weekly_target), effTarget: eff, pct, weight: Number(t.weight) || 0, included };
  });
  const inc = rows.filter((r) => r.included);
  const wsum = inc.reduce((s, r) => s + r.weight, 0);
  const score = wsum > 0 ? inc.reduce((s, r) => s + r.weight * r.pct, 0) / wsum * 100 : null;
  return { rows, score, protectedDays: prot, range };
}

/* Daily score: routine items for that day's mode plus tasks planned for that day.
   A protected day returns score null: there is nothing to be behind on. */
export function dayScore(date, ctx) {
  const dl = (ctx.dayLogs || []).find((d) => d.log_date === date);
  const mode = (dl && dl.mode) || (ctx.settings && ctx.settings.mode) || 'standard';
  if (dl && dl.protected) return { score: null, protected: dl.protected, mode, done: 0, total: 0 };
  const items = (ctx.routineItems || []).filter((i) => i.enabled && i.mode === mode);
  const checked = new Set((ctx.routineChecks || []).filter((c) => c.log_date === date).map((c) => c.item_id));
  const doneItems = items.filter((i) => checked.has(i.id)).length;
  const tasks = (ctx.tasks || []).filter((t) => t.status !== 'dropped' &&
    (t.scheduled_date === date || (!t.scheduled_date && t.due_date === date)));
  const doneTasks = tasks.filter((t) => t.status === 'done').length;
  const total = items.length + tasks.length;
  return { score: total ? (doneItems + doneTasks) / total * 100 : null, protected: null, mode, done: doneItems + doneTasks, total };
}

/* Progress toward a goal from the data the app already has. `housingTarget` comes
   from the housing readiness calculator. */
export function goalProgress(goal, range, ctx) {
  const src = goal.source || 'manual';
  const target = goal.target == null ? null : Number(goal.target);
  let current = Number(goal.current || 0);
  if (src === 'deals_earned_solar') current = ctx.revenue ? ctx.revenue.solar.earned : 0;
  else if (src === 'deals_signed_brand') current = ctx.revenue ? ctx.revenue.brand.signed : 0;
  else if (src === 'housing_savings') {
    current = ctx.housingSaved || 0;
    return { current, target: ctx.housingTarget || null, pct: ctx.housingTarget ? Math.min(current / ctx.housingTarget, 1) : null, auto: true };
  } else if (src === 'workouts') current = (ctx.workouts || []).filter((w) => inRange(w.log_date, range) && w.kind !== 'recovery').length;
  else if (src === 'meals') current = (ctx.wellness || []).filter((w) => inRange(w.log_date, range) && mealsComplete(w)).length;
  else if (src.startsWith('routine:')) {
    const key = src.slice(8); let n = 0;
    for (let d = range.start; d <= range.end; d = addDays(d, 1)) if (routineKeyDone(key, d, ctx)) n++;
    current = n;
  }
  const auto = src !== 'manual' && src !== 'binary';
  return { current, target, pct: target ? Math.min(current / target, 1) : null, auto };
}

/* Execution score for each week of a cycle that has started. */
export function weeklySeries(cycle, tactics, today, ctx) {
  const st = cycleStatus(cycle, today);
  const last = st.phase === 'pre' ? 0 : st.week;
  const out = [];
  for (let w = 1; w <= cycleWeeks(cycle); w++) {
    const range = weekRange(cycle, w);
    out.push({ week: w, range, started: w <= last, score: w <= last ? weeklyExecution(tactics, range, ctx).score : null });
  }
  return out;
}

/* Sunday CEO review: plain, rule-based recommendations from real numbers. No model is
   involved, so none of this can invent a result. */
export function ceoRecommendations(exec, prevScore, target) {
  const out = [];
  const inc = exec.rows.filter((r) => r.included);
  if (exec.score == null) return ['No planned actions were scored this week. Add weekly actions in the plan.'];
  const s = Math.round(exec.score);
  if (s >= target) out.push(`Execution was ${s}%, at or above your ${target}% goal. Keep the plan as is.`);
  else if (s >= target - 15) out.push(`Execution was ${s}%, close to your ${target}% goal. Fix the one or two actions below rather than adding anything.`);
  else out.push(`Execution was ${s}%, well under ${target}%. Next week, protect the essentials and cut scope before adding effort.`);
  const misses = inc.filter((r) => r.pct < 0.85).sort((a, b) => (a.pct - b.pct) || (b.weight - a.weight)).slice(0, 3);
  for (const r of misses) {
    const unit = r.tactic.unit || '';
    out.push(`${r.tactic.title}: ${fmtN(r.actual)} of ${fmtN(r.effTarget)} ${unit}. Schedule it into a calendar block first thing Monday.`);
  }
  if (prevScore != null) {
    const d = Math.round(exec.score - prevScore);
    out.push(d > 0 ? `Up ${d} points on last week.` : d < 0 ? `Down ${-d} points on last week. Look at what changed: housing, travel, sleep, or an over-full schedule.` : 'Level with last week.');
  }
  if (exec.protectedDays) out.push(`${exec.protectedDays} protected day(s) reduced this week's targets. Rest was counted as part of the plan, not against it.`);
  return out;
}
const fmtN = (n) => (Math.round(n * 10) / 10).toString();

export { weekStart };
