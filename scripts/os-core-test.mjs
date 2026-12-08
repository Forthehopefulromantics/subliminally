#!/usr/bin/env node
/* os-core-test.mjs — the rules inside Becoming Her OS that must never be wrong.
   Not part of the site (scripts/ is excluded from the deploy).
     npm run test:os-core
     TZ=Pacific/Kiritimati node scripts/os-core-test.mjs     (run it under a few zones) */
import assert from 'node:assert/strict';
import * as D from '../os/js/dates.js';
import * as P from '../os/js/plan.js';
import * as F from '../os/js/finance.js';
import * as C from '../os/js/calendar.js';
import { buildSeed } from '../lib/os-seed.js';

let n = 0;
const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error(`FAIL  ${name}\n`, e.message); process.exitCode = 1; } };

/* ---------------------------------------------------------------- dates */
t('Foundation Era is exactly 12 weeks, Mon Jan 4 to Sun Mar 28, 2027', () => {
  assert.equal(D.dow('2027-01-04'), 1);
  assert.equal(D.dow('2027-03-28'), 0);
  assert.equal(D.diffDays('2027-01-04', '2027-03-28') + 1, 84);
});
t('addDays / addMonths clamp and cross boundaries', () => {
  assert.equal(D.addDays('2027-02-27', 2), '2027-03-01');
  assert.equal(D.addMonths('2027-01-31', 1), '2027-02-28');
  assert.equal(D.addMonths('2027-02-28', 1, 31), '2027-03-31');
  assert.equal(D.addMonths('2027-11-15', 3), '2028-02-15');
  assert.equal(D.weekStart('2027-01-10'), '2027-01-04');
});
t('todayIn follows the zone, not the machine', () => {
  const inst = new Date('2027-01-04T03:30:00Z');
  assert.equal(D.todayIn('America/Los_Angeles', inst), '2027-01-03');
  assert.equal(D.todayIn('Asia/Tokyo', inst), '2027-01-04');
});
t('zonedToUtc handles standard time and DST', () => {
  assert.equal(D.zonedToUtc('2027-01-15', '09:00', 'America/Los_Angeles'), '2027-01-15T17:00:00.000Z');
  assert.equal(D.zonedToUtc('2027-07-15', '09:00', 'America/Los_Angeles'), '2027-07-15T16:00:00.000Z');
  assert.equal(D.zonedToUtc('2027-03-14', '12:00', 'America/New_York'), '2027-03-14T16:00:00.000Z'); // after spring-forward
});
t('the same event reads differently after she changes timezone, without being rewritten', () => {
  const iso = D.zonedToUtc('2027-01-15', '09:00', 'America/Los_Angeles');
  assert.equal(D.fmtTime(iso, 'America/Los_Angeles'), '9:00 AM');
  assert.equal(D.fmtTime(iso, 'America/New_York'), '12:00 PM');
  assert.equal(D.localDateOf(iso, 'Asia/Tokyo'), '2027-01-16');
});

/* ---------------------------------------------------------------- cycle */
const cycle = { start_date: '2027-01-04', end_date: '2027-03-28', review_end_date: '2027-03-31' };
t('cycleStatus: pre-season countdown from today (2026-12-07) is 28 days', () => {
  const s = P.cycleStatus(cycle, '2026-12-07');
  assert.equal(s.phase, 'pre'); assert.equal(s.daysUntilStart, 28);
});
t('cycleStatus: week and days remaining across the quarter', () => {
  assert.deepEqual([P.cycleStatus(cycle, '2027-01-04').week, P.cycleStatus(cycle, '2027-01-04').daysRemaining], [1, 83]);
  assert.equal(P.cycleStatus(cycle, '2027-01-10').week, 1);
  assert.equal(P.cycleStatus(cycle, '2027-01-11').week, 2);
  assert.equal(P.cycleStatus(cycle, '2027-03-28').week, 12);
  assert.equal(P.cycleStatus(cycle, '2027-03-28').daysRemaining, 0);
  assert.equal(P.cycleStatus(cycle, '2027-03-29').phase, 'review');
  assert.equal(P.cycleStatus(cycle, '2027-03-31').phase, 'review');
  assert.equal(P.cycleStatus(cycle, '2027-04-01').phase, 'post');
  assert.deepEqual(P.weekRange(cycle, 12), { start: '2027-03-22', end: '2027-03-28' });
});

/* ------------------------------------------------------------ execution */
const wk = { start: '2027-01-04', end: '2027-01-10' };
const tac = (id, weight, target, source = 'manual') => ({ id, weight, weekly_target: target, source, title: id, unit: 'x' });
const log = (tactic_id, log_date, amount) => ({ tactic_id, log_date, amount });

t('weekly execution is the weighted percent, each action capped at 100%', () => {
  const tactics = [tac('a', 1, 10), tac('b', 1, 10)];
  // a overachieves massively (30 of 10) but b does nothing: must be 50%, not 100%+
  const ctx = { logs: [log('a', '2027-01-05', 30)] };
  assert.equal(P.weeklyExecution(tactics, wk, ctx).score, 50);
});
t('weights apply', () => {
  const tactics = [tac('a', 3, 10), tac('b', 1, 10)];
  const ctx = { logs: [log('a', '2027-01-05', 10), log('b', '2027-01-05', 0)] };
  assert.equal(P.weeklyExecution(tactics, wk, ctx).score, 75);
});
t('logs outside the week do not count', () => {
  const ctx = { logs: [log('a', '2027-01-03', 10), log('a', '2027-01-11', 10)] };
  assert.equal(P.weeklyExecution([tac('a', 1, 10)], wk, ctx).score, 0);
});
t('a protected day shrinks targets by 1/7 and never lowers the score', () => {
  const tactics = [tac('a', 1, 14)];
  const ctx = { logs: [log('a', '2027-01-05', 12)], dayLogs: [{ log_date: '2027-01-06', protected: 'rest' }, { log_date: '2027-01-07', protected: 'safety' }] };
  const r = P.weeklyExecution(tactics, wk, ctx);
  assert.equal(r.protectedDays, 2); assert.equal(r.rows[0].effTarget, 10);
  assert.equal(r.score, 100);                              // 12 of an effective 10, capped
  const without = P.weeklyExecution(tactics, wk, { logs: ctx.logs });
  assert.ok(r.score > without.score);
});
t('seven protected days leaves nothing to score', () => {
  const dayLogs = Array.from({ length: 7 }, (_, i) => ({ log_date: D.addDays(wk.start, i), protected: 'health' }));
  assert.equal(P.weeklyExecution([tac('a', 1, 10)], wk, { logs: [], dayLogs }).score, null);
});
t('workouts and meals and routine-key sources are counted from real records', () => {
  const items = [
    { id: 'h1', mode: 'standard', enabled: true, key: 'hygiene' }, { id: 'h2', mode: 'standard', enabled: true, key: 'hygiene' },
  ];
  const ctx = {
    settings: { mode: 'standard' }, routineItems: items,
    routineChecks: [
      { log_date: '2027-01-04', item_id: 'h1' }, { log_date: '2027-01-04', item_id: 'h2' },   // full day
      { log_date: '2027-01-05', item_id: 'h1' },                                               // half day: does not count
    ],
    workouts: [{ log_date: '2027-01-05', kind: 'gym' }, { log_date: '2027-01-06', kind: 'recovery' }, { log_date: '2027-01-08', kind: 'volleyball' }],
    wellness: [{ log_date: '2027-01-05', meals: [{ done: true }, { done: true }, { done: true }] }, { log_date: '2027-01-06', meals: [{ done: true }, { done: false }, { done: true }] }],
  };
  assert.equal(P.tacticActual({ source: 'routine:hygiene' }, wk, ctx), 1);
  assert.equal(P.tacticActual({ source: 'workouts' }, wk, ctx), 2);       // recovery is not a workout
  assert.equal(P.tacticActual({ source: 'meals' }, wk, ctx), 1);
});
t('changing mode for one day does not erase history: scoring reads that day\'s own mode', () => {
  const items = [
    { id: 's1', mode: 'survival', enabled: true, key: 'hygiene' },
    { id: 'n1', mode: 'standard', enabled: true, key: 'hygiene' }, { id: 'n2', mode: 'standard', enabled: true, key: 'hygiene' },
  ];
  const ctx = { settings: { mode: 'standard' }, routineItems: items, dayLogs: [{ log_date: '2027-01-04', mode: 'survival' }],
    routineChecks: [{ log_date: '2027-01-04', item_id: 's1' }] };
  assert.equal(P.routineKeyDone('hygiene', '2027-01-04', ctx), true);      // survival day: one item is the whole routine
  assert.equal(P.routineKeyDone('hygiene', '2027-01-05', ctx), false);     // standard day: nothing done
});
t('dayScore: protected days have no score; otherwise items plus planned tasks', () => {
  const items = [{ id: 'a', mode: 'standard', enabled: true }, { id: 'b', mode: 'standard', enabled: true }];
  const base = { settings: { mode: 'standard' }, routineItems: items, routineChecks: [{ log_date: 'D', item_id: 'a' }],
    tasks: [{ status: 'done', scheduled_date: 'D' }, { status: 'dropped', scheduled_date: 'D' }] };
  const r = P.dayScore('D', base);
  assert.equal(r.total, 3); assert.equal(r.done, 2);
  assert.equal(P.dayScore('D', { ...base, dayLogs: [{ log_date: 'D', protected: 'rest' }] }).score, null);
});
t('CEO recommendations are rule-based and name the weakest actions', () => {
  const exec = P.weeklyExecution([tac('a', 1, 10), tac('b', 1, 10)], wk, { logs: [log('a', '2027-01-05', 10), log('b', '2027-01-05', 2)] });
  const recs = P.ceoRecommendations(exec, 40, 85);
  assert.ok(recs.some((r) => r.includes('b:')));
  assert.ok(recs.some((r) => r.startsWith('Up ')));
});

/* ---------------------------------------------------------------- money */
t('revenue is never double counted as a deal moves through its stages', () => {
  const deal = (stage, o) => ({ stream: 'solar', stage, projected: 0, signed: 0, earned: 0, received: 0, ...o });
  // One $6,000 commission, tracked at each stage in turn.
  const at = (stage, o) => F.revenueTotals([deal(stage, o)]).all;
  assert.deepEqual([at('projected', { projected: 6000 }).projected, at('projected', { projected: 6000 }).earned], [6000, 0]);
  const signed = at('signed', { projected: 6000, signed: 6000 });
  assert.deepEqual([signed.projected, signed.signed, signed.earned], [6000, 6000, 0]);
  const earned = at('earned', { projected: 6000, signed: 6000, earned: 6000 });
  assert.deepEqual([earned.projected, earned.signed, earned.earned, earned.received, earned.outstanding], [0, 6000, 6000, 0, 6000]);
  const paid = at('received', { projected: 6000, signed: 6000, earned: 6000, received: 6000 });
  assert.deepEqual([paid.projected, paid.signed, paid.earned, paid.received, paid.outstanding], [0, 6000, 6000, 6000, 0]);
  const lost = F.revenueTotals([deal('lost', { projected: 6000 })]).all;
  assert.deepEqual([lost.projected, lost.signed, lost.earned, lost.received], [0, 0, 0, 0]);
});
t('streams are separate and totals do not mix measures', () => {
  const r = F.revenueTotals([
    { stream: 'solar', stage: 'earned', projected: 5000, signed: 5000, earned: 5000, received: 0 },
    { stream: 'brand', stage: 'signed', projected: 3000, signed: 3000, earned: 0, received: 0 },
  ]);
  assert.equal(r.solar.earned, 5000); assert.equal(r.brand.earned, 0);
  assert.equal(r.brand.signed, 3000); assert.equal(r.all.signed, 8000);
});
t('cash position keeps cash, earmarked savings, credit and invoices apart', () => {
  const a = (kind, balance, extra) => ({ kind, balance, ...extra });
  const p = F.cashPosition([a('checking', 200), a('cash', 20), a('housing', 1500), a('emergency', 300), a('credit', 400, { credit_limit: 1000 }), a('debt', 250), a('checking', 99, { archived_at: 'x' })]);
  assert.equal(p.cashOnHand, 220); assert.equal(p.housing, 1500); assert.equal(p.emergency, 300);
  assert.equal(p.availableCredit, 600); assert.equal(p.netWorth, 220 + 1500 + 300 - 400 - 250);
});
t('upcoming payments: monthly, weekly, rolled-forward stale dates, 7 vs 30 day windows', () => {
  const recs = [
    { name: 'Phone', kind: 'bill', amount: 50, cadence: 'monthly', next_due: '2026-12-10', status: 'active' },
    { name: 'App', kind: 'subscription', amount: 10, cadence: 'weekly', next_due: '2026-12-01', status: 'active' },   // stale
    { name: 'Old', kind: 'subscription', amount: 99, cadence: 'monthly', next_due: '2026-12-09', status: 'cancelled' },
    { name: 'Pay', kind: 'income', amount: 500, cadence: 'weekly', next_due: '2026-12-08', status: 'active' },
  ];
  const w = F.upcomingPayments(recs, '2026-12-07', 7);
  assert.deepEqual(w.map((p) => p.rec.name + p.date), ['App2026-12-08', 'Phone2026-12-10']);   // Dec 15 is outside the 7-day window; cancelled and income excluded
  assert.equal(F.sumPayments(w), 60);
  assert.equal(F.upcomingPayments(recs, '2026-12-07', 30).filter((p) => p.rec.name === 'Phone').length, 1);   // Dec 10 only: Jan 10 is past day 30
});
t('monthly bills on the 31st come back to the 31st', () => {
  const rec = { kind: 'bill', status: 'active', cadence: 'monthly', next_due: '2027-01-31', amount: 1 };
  assert.deepEqual(F.occurrences(rec, '2027-01-01', '2027-04-30'), ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
});
t('cash runway finds the first shortage and counts only listed bills and income', () => {
  const recs = [{ kind: 'bill', status: 'active', cadence: 'monthly', next_due: '2027-01-05', amount: 300 }];
  const r = F.cashRunway(100, recs, '2027-01-01', 10);
  assert.equal(r.shortageDate, '2027-01-05'); assert.equal(r.low.balance, -200);
  assert.equal(F.cashRunway(500, recs, '2027-01-01', 10).shortageDate, null);
});
t('housing readiness: move-in, reserve, income rule, gap and months to go', () => {
  const h = { target_rent: 1500, deposit_months: 1, first_month: true, last_month: false, application_fees: 100, moving_costs: 200, essentials: 400, reserve_months: 1, verified_monthly_income: 4000, monthly_expenses: 800, rent_income_ratio: 3, monthly_saving: 1000 };
  const r = F.housingReadiness(h, 2000);
  assert.equal(r.moveIn, 1500 + 1500 + 100 + 200 + 400);
  assert.equal(r.reserve, 2300); assert.equal(r.required, 6000);
  assert.equal(r.gap, 4000); assert.equal(r.monthsToGo, 4);
  assert.equal(r.incomeNeeded, 4500); assert.equal(r.incomeOk, false); assert.equal(r.ready, false);
  assert.equal(F.housingReadiness({ ...h, verified_monthly_income: 4500 }, 6000).ready, true);
  assert.equal(F.housingReadiness({}, 5000).entered, false);       // nothing entered -> never "ready"
});
t('savings milestones', () => {
  const m = F.savingsMilestones(5200, [1000, 5000, 10000, 20000]);
  assert.deepEqual(m.reached, [1000, 5000]); assert.equal(m.next, 10000);
  assert.ok(Math.abs(m.pctToNext - 0.04) < 1e-9);
  assert.equal(F.savingsMilestones(25000, [1000, 20000]).next, null);
});
t('72-hour wishlist', () => {
  const now = new Date('2027-01-01T00:00:00Z');
  const until = F.coolOffUntil(now);
  assert.equal(until, '2027-01-04T00:00:00.000Z');
  assert.equal(F.wishReady({ status: 'waiting', cool_off_until: until }, new Date('2027-01-03T23:59:00Z')), false);
  assert.equal(F.wishReady({ status: 'waiting', cool_off_until: until }, new Date('2027-01-04T00:00:00Z')), true);
  assert.equal(F.wishReady({ status: 'bought', cool_off_until: until }, new Date('2027-02-01Z')), false);
});
t('CSV: signed amounts, debit/credit columns, quoted commas, bad rows reported', () => {
  const a = F.parseTransactionsCsv('Date,Description,Amount\n01/05/2027,"COFFEE, DOWNTOWN",-4.50\n2027-01-06,PAYCHECK,1200.00\nxx,BAD,1\n');
  assert.equal(a.rows.length, 2); assert.equal(a.errors.length, 1);
  assert.deepEqual(a.rows[0], { txn_date: '2027-01-05', amount: -4.5, description: 'COFFEE, DOWNTOWN' });
  const b = F.parseTransactionsCsv('Posted Date,Payee,Debit,Credit\n1/7/27,GAS,30.00,\n1/8/27,REFUND,,12.00\n');
  assert.deepEqual(b.rows.map((r) => r.amount), [-30, 12]);
  assert.equal(F.parseTransactionsCsv('foo,bar\n1,2').rows.length, 0);
});
t('CSV re-import adds nothing; two identical lines in one file are both kept', () => {
  const rows = F.withDedupeHashes([{ txn_date: '2027-01-05', amount: -4.5, description: 'COFFEE #12' }, { txn_date: '2027-01-05', amount: -4.5, description: 'COFFEE #98' }], 'acct');
  assert.notEqual(rows[0].dedupe_hash, rows[1].dedupe_hash);
  const again = F.withDedupeHashes([{ txn_date: '2027-01-05', amount: -4.5, description: 'COFFEE #12' }, { txn_date: '2027-01-05', amount: -4.5, description: 'COFFEE #98' }], 'acct');
  assert.deepEqual(rows.map((r) => r.dedupe_hash), again.map((r) => r.dedupe_hash));
});
t('watchdog: duplicate charges, unlisted recurring, price increase, stale subscription, spike', () => {
  const tx = (d, amt, desc, acc = 'a') => ({ id: d + desc + amt, account_id: acc, txn_date: d, amount: amt, description: desc, category: 'x', is_business: false });
  assert.equal(F.findDuplicateCharges([tx('2027-01-05', -9.99, 'STREAMCO'), tx('2027-01-06', -9.99, 'STREAMCO')]).length, 1);
  assert.equal(F.findDuplicateCharges([tx('2027-01-05', -9.99, 'STREAMCO'), tx('2027-01-20', -9.99, 'STREAMCO')]).length, 0);
  const monthly = [tx('2026-10-03', -12, 'GYMCLUB'), tx('2026-11-02', -12, 'GYMCLUB'), tx('2026-12-03', -12, 'GYMCLUB')];
  assert.equal(F.findUnlistedRecurring(monthly, []).length, 1);
  assert.equal(F.findUnlistedRecurring(monthly, [{ name: 'GymClub' }]).length, 0);
  const rising = [tx('2026-10-03', -10, 'APPCO'), tx('2026-11-03', -10, 'APPCO'), tx('2026-12-03', -12, 'APPCO')];
  assert.equal(F.findPriceIncreases(rising).length, 1);
  assert.equal(F.staleSubscriptions([{ kind: 'subscription', status: 'active', data: {} }, { kind: 'subscription', status: 'active', data: { reviewed_at: '2026-12-01' } }], '2026-12-07').length, 1);
  const base = []; for (let w = 1; w <= 4; w++) base.push(tx(D.addDays('2026-12-07', -7 * w), -50, 'GROCER' + w));
  assert.equal(F.spendingSpike([...base, tx('2026-12-06', -300, 'SHOES')], '2026-12-07').spike, true);
  assert.equal(F.spendingSpike(base, '2026-12-07').spike, false);
});

/* ------------------------------------------------------------- calendar */
const TZ = 'America/Los_Angeles';
const ev = (id, day, a, b, extra) => ({ id, title: id, status: 'planned', kind: 'block', area: 'solar', all_day: false, start_at: D.zonedToUtc(day, a, TZ), end_at: D.zonedToUtc(day, b, TZ), ...extra });
t('conflicts: overlaps found, back-to-back and skipped and all-day ignored', () => {
  const list = [ev('a', '2027-01-05', '09:00', '10:00'), ev('b', '2027-01-05', '09:30', '10:30'), ev('c', '2027-01-05', '10:30', '11:00'),
    ev('d', '2027-01-05', '09:00', '12:00', { status: 'skipped' }), ev('e', '2027-01-05', '00:00', '23:59', { all_day: true })];
  const c = C.findConflicts(list);
  assert.equal(c.length, 1); assert.deepEqual(c[0].map((e) => e.id), ['a', 'b']);
  assert.equal(C.conflictsWith(ev('x', '2027-01-05', '10:00', '10:45'), list).length, 2);
});
t('free blocks and slot suggestion', () => {
  const list = [ev('a', '2027-01-05', '09:00', '10:00'), ev('b', '2027-01-05', '12:00', '13:00')];
  const f = C.freeBlocks(list, '2027-01-05', TZ, { dayStart: '08:00', dayEnd: '15:00', minMinutes: 30 });
  assert.deepEqual(f, [{ start: 480, end: 540 }, { start: 600, end: 720 }, { start: 780, end: 900 }]);
  const slot = C.suggestSlot(list, '2027-01-05', TZ, 90, { dayStart: '08:00', dayEnd: '15:00' });
  assert.equal(slot.start_at, D.zonedToUtc('2027-01-05', '10:00', TZ));
  assert.equal(C.suggestSlot(list, '2027-01-05', TZ, 300, { dayStart: '08:00', dayEnd: '15:00' }), null);
});
t('capacity: only work blocks count and she is warned before exceeding an area', () => {
  const list = [ev('s1', '2027-01-04', '09:00', '17:00'), ev('s2', '2027-01-05', '09:00', '17:00'), ev('s3', '2027-01-06', '09:00', '14:00'),   // 21h solar
    ev('b1', '2027-01-07', '09:00', '12:00', { area: 'brand' }), ev('t1', '2027-01-07', '13:00', '14:00', { kind: 'therapy', area: 'solar' }),
    ev('next', '2027-01-11', '09:00', '17:00')];
  const w = C.weeklyLoad(list, '2027-01-06', TZ, { solar: 20, brand: 10, fthr: 5 });
  assert.equal(w.rows[0].planned, 21); assert.equal(w.rows[0].over, true);
  assert.equal(w.rows[1].planned, 3); assert.equal(w.over, true);
  assert.equal(C.weeklyLoad(list.slice(3, 5), '2027-01-06', TZ, { solar: 20, brand: 10, fthr: 5 }).over, false);
});

/* ----------------------------------------------------------------- seed */
t('seed: Q1 framework, editable targets, and nothing fabricated', () => {
  const s = buildSeed({ timezone: 'America/Chicago' });
  assert.equal(s.os_cycles[0].start_date, '2027-01-04'); assert.equal(s.os_cycles[0].end_date, '2027-03-28');
  assert.equal(s.os_cycles[0].data.weekly_target, 85); assert.equal(s.os_settings[0].data.weekly_execution_goal, 85);
  assert.equal(s.os_settings[0].data.timezone, 'America/Chicago');
  assert.equal(s.os_goals.length, 10);
  assert.equal(s.os_goals[0].target, 100000); assert.equal(s.os_goals[1].target, 50000);
  assert.deepEqual(s.os_cycles[0].data.income_targets.map((m) => [m.minimum, m.target, m.stretch]), Array(3).fill([10000, 20000, 80000]));
  assert.deepEqual(Object.keys(s).filter((k) => !k.startsWith('os_') && k !== '_generated_at'), []);
  for (const k of ['os_transactions', 'os_deals', 'os_fin_accounts', 'os_events', 'os_workouts', 'os_recurring']) assert.equal(s[k], undefined, `${k} must not be seeded`);
  const modes = ['survival', 'standard', 'expansion'].map((m) => s.os_routine_items.filter((i) => i.mode === m).length);
  assert.ok(modes[0] >= 7 && modes[1] >= 8 && modes[2] > modes[1], `routine items ${modes}`);
  const ids = new Set([...s.os_goals, ...s.os_tactics, ...s.os_routine_items].map((r) => r.id));
  assert.equal(ids.size, s.os_goals.length + s.os_tactics.length + s.os_routine_items.length);
  for (const tc of s.os_tactics) assert.ok(tc.goal_id == null || s.os_goals.some((g) => g.id === tc.goal_id));
  assert.equal(s.os_workout_templates.filter((w) => w.portable).length >= 2, true);
  // every not-null column is present, because os_seed() does not apply defaults
  for (const g of s.os_goals) for (const k of ['cycle_id', 'title', 'area', 'kind', 'source', 'current', 'weight', 'sort', 'data']) assert.notEqual(g[k], undefined, `goal.${k}`);
  for (const r of s.os_routine_items) for (const k of ['mode', 'anchor', 'title', 'area', 'is_core', 'sort', 'enabled', 'data']) assert.notEqual(r[k], undefined, `routine.${k}`);
});
t('the seed documents the four quarterly income numbers it cannot reconcile', () => {
  const s = buildSeed();
  const monthlyTargets = s.os_cycles[0].data.income_targets.reduce((x, m) => x + m.target, 0);
  assert.equal(monthlyTargets, 60000);    // 3 x $20k < the $100k goal: the plan screen must surface this
});

console.log(`os-core: ${n} checks ran${process.exitCode ? ' — with failures' : ', all passed'}`);
