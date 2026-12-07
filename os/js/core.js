/* core.js — the app object every view talks to: state, saving, and the numbers
   derived from it. It has no knowledge of any particular view. */
import { todayIn, addDays, weekStart, diffDays } from './dates.js';
import { cycleStatus, weekRange, weeklyExecution, dayScore, goalProgress } from './plan.js';
import { cashPosition, revenueTotals, housingReadiness, upcomingPayments, sumPayments } from './finance.js';
import { toast } from './ui.js';

export const MODES = {
  survival: { label: 'Survival', blurb: 'Safety, food, one solar follow-up, five pitches, rest. Enough is enough.' },
  standard: { label: 'Standard', blurb: 'Personal care, four hours solar, two brand, one business, movement, reflection.' },
  expansion: { label: 'Expansion', blurb: 'Standard plus content batching, product work, networking and creative career.' },
};
export const AREAS = ['solar', 'brand', 'fthr', 'product', 'business', 'fitness', 'wellness', 'hygiene', 'nutrition', 'money', 'housing', 'creative', 'growth', 'rest', 'life'];
export const AREA_LABEL = { solar: 'Solar', brand: 'Brand', fthr: 'FTHR', product: 'Products', business: 'Business dev', fitness: 'Fitness', wellness: 'Wellness', hygiene: 'Hygiene', nutrition: 'Nutrition', money: 'Money', housing: 'Housing', creative: 'Creative', growth: 'Growth', rest: 'Rest', life: 'Life' };

export const app = {
  state: {}, store: null, user: null, localMode: false, nowOverride: null, render: () => {},

  async init(store) { this.store = store; this.state = await store.loadAll(); },
  now() { return this.nowOverride ? new Date(this.nowOverride) : new Date(); },
  get(key) { return this.state[key] || []; },
  find(key, id) { return this.get(key).find((r) => r.id === id); },

  settings() { return (this.get('settings')[0] || { data: {} }).data; },
  tz() { return this.settings().timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; },
  today() { return todayIn(this.tz(), this.now()); },
  mode(date) { const d = this.get('dayLogs').find((l) => l.log_date === (date || this.today())); return (d && d.mode) || this.settings().mode || 'standard'; },
  dayLog(date) { return this.get('dayLogs').find((l) => l.log_date === date); },

  /* Saving never claims success it did not get: on failure the state is left alone. */
  async save(key, row) {
    try {
      const saved = await this.store.save(key, row);
      const list = this.state[key] || (this.state[key] = []);
      const i = list.findIndex((r) => r.id === saved.id);
      if (i >= 0) list[i] = saved; else list.push(saved);
      return saved;
    } catch (e) { toast(`Couldn't save that: ${e.message}. Nothing was changed.`, 'bad'); return null; }
  },
  async saveMany(key, rows) {
    try {
      const saved = await this.store.saveMany(key, rows);
      const list = this.state[key] || (this.state[key] = []);
      for (const s of saved) { const i = list.findIndex((r) => r.id === s.id); if (i >= 0) list[i] = s; else list.push(s); }
      return saved;
    } catch (e) { toast(`Couldn't save: ${e.message}`, 'bad'); return null; }
  },
  async remove(key, id) {
    try { await this.store.remove(key, id); this.state[key] = this.get(key).filter((r) => r.id !== id); return true; }
    catch (e) { toast(`Couldn't delete that: ${e.message}`, 'bad'); return false; }
  },
  async patchSettings(patch) {
    const row = this.get('settings')[0]; if (!row) return null;
    return this.save('settings', { ...row, data: { ...row.data, ...patch } });
  },

  /* ---- the plan ---- */
  cycle() {
    const live = this.get('cycles').filter((c) => c.status !== 'archived' && !c.archived_at);
    return live.find((c) => c.status === 'active') || live[0] || null;
  },
  ctx() {
    const s = this.state;
    const r = this.derived();
    return {
      logs: s.tacticLogs || [], workouts: s.workouts || [], routineItems: s.routineItems || [], routineChecks: s.routineChecks || [],
      dayLogs: s.dayLogs || [], wellness: s.wellness || [], tasks: s.tasks || [], settings: this.settings(),
      revenue: r.revenue, housingSaved: r.cash.housing, housingTarget: r.housing.entered ? r.housing.required : null,
    };
  },
  derived() {
    const cash = cashPosition(this.get('accounts'));
    return { cash, revenue: revenueTotals(this.get('deals')), housing: housingReadiness(this.settings().housing || {}, cash.housing) };
  },
  weekExec(cycle, week) {
    const tactics = this.get('tactics').filter((t) => t.cycle_id === cycle.id);
    return weeklyExecution(tactics, weekRange(cycle, week), this.ctx());
  },
  /* "This week" for scoring: the cycle week if one is running, else the calendar week. */
  thisWeekExec() {
    const cycle = this.cycle(); if (!cycle) return null;
    const st = cycleStatus(cycle, this.today());
    if (st.phase === 'active' || st.phase === 'review') return this.weekExec(cycle, st.week);
    return null;
  },
  dayScore(date) { return dayScore(date || this.today(), this.ctx()); },
  goalProgress(goal) {
    const cycle = this.get('cycles').find((c) => c.id === goal.cycle_id);
    const range = cycle ? { start: cycle.start_date, end: cycle.end_date } : { start: '0000-01-01', end: '9999-12-31' };
    return goalProgress(goal, range, this.ctx());
  },

  /* ---- tasks ---- */
  topTasks(n = 3) {
    const today = this.today();
    const open = this.get('tasks').filter((t) => t.status === 'todo' || t.status === 'doing');
    const rank = (t) => {
      const day = t.scheduled_date || t.due_date;
      return [t.priority === 1 ? 0 : 1, day && day <= today ? 0 : 1, t.due_date || '9999', t.sort || 0, t.created_at || ''];
    };
    return open.sort((a, b) => { const x = rank(a), y = rank(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1; return 0; }).slice(0, n);
  },
  async completeTask(task) {
    const now = this.now().toISOString();
    const done = await this.save('tasks', { ...task, status: 'done', completed_at: now });
    if (done && task.repeat) {
      const base = task.due_date || task.scheduled_date || this.today();
      const step = { daily: 1, weekdays: 1, weekly: 7, monthly: 30 }[task.repeat] || 1;
      let next = addDays(base, step);
      if (task.repeat === 'weekdays') { while ([0, 6].includes(new Date(next + 'T00:00:00Z').getUTCDay())) next = addDays(next, 1); }
      const { id, created_at, updated_at, completed_at, ...rest } = task;
      await this.save('tasks', { ...rest, status: 'todo', due_date: task.due_date ? next : null, scheduled_date: task.scheduled_date ? next : null });
    }
    return done;
  },

  /* ---- routines ---- */
  routineFor(mode) { return this.get('routineItems').filter((i) => i.mode === mode && i.enabled).sort((a, b) => a.sort - b.sort); },
  isChecked(itemId, date) { return this.get('routineChecks').some((c) => c.item_id === itemId && c.log_date === date); },
  async toggleRoutine(item, date) {
    const existing = this.get('routineChecks').find((c) => c.item_id === item.id && c.log_date === date);
    if (existing) return this.remove('routineChecks', existing.id);
    return this.save('routineChecks', { log_date: date, item_id: item.id, item_title: item.title, mode: item.mode, area: item.area, key: item.key, done_at: this.now().toISOString() });
  },
  async setDayLog(date, patch) {
    const existing = this.dayLog(date);
    return this.save('dayLogs', { ...(existing || { log_date: date, data: {} }), ...patch });
  },
  async setMode(date, mode) {
    await this.setDayLog(date, { mode });
    if (date === this.today()) await this.patchSettings({ mode });      // today's choice is also the default going forward
  },

  /* ---- transactions ----
     A transaction she types in moves the balance of the account it is charged to
     (credit cards and debt hold the amount owed, so spending raises them). A CSV import
     does not: its balance comes from the statement. `data.adjusted` remembers which, so
     deleting one puts the balance back exactly. */
  async addTransaction(txn, adjust) {
    const acct = txn.account_id ? this.find('accounts', txn.account_id) : null;
    const doAdjust = !!(adjust && acct);
    const saved = await this.save('transactions', { ...txn, data: { ...(txn.data || {}), adjusted: doAdjust } });
    if (saved && doAdjust) await this.save('accounts', { ...acct, balance: this.moveBalance(acct, txn.amount) });
    return saved;
  },
  moveBalance(acct, amount) {
    const owed = acct.kind === 'credit' || acct.kind === 'debt';
    return Math.round((Number(acct.balance) + (owed ? -amount : amount)) * 100) / 100;
  },
  async deleteTransaction(txn) {
    const acct = txn.account_id ? this.find('accounts', txn.account_id) : null;
    const ok = await this.remove('transactions', txn.id);
    if (ok && acct && txn.data && txn.data.adjusted) await this.save('accounts', { ...acct, balance: this.moveBalance(acct, -txn.amount) });
    return ok;
  },

  /* ---- tactic logging (lead indicators) ---- */
  async logTactic(tactic, amount, date) {
    return this.save('tacticLogs', { tactic_id: tactic.id, log_date: date || this.today(), amount, note: null });
  },

  /* ---- money ---- */
  payments(days) { return upcomingPayments(this.get('recurring'), this.today(), days); },
  paymentsTotal(days) { return sumPayments(this.payments(days)); },
  affirmation() {
    const list = this.settings().affirmations || []; if (!list.length) return '';
    return list[diffDays('2026-01-01', this.today()) % list.length];
  },
  weekStart() { return weekStart(this.today()); },
};
