/* finance.js — the money rules. Pure functions, no DOM, no storage.

   The principles that are enforced here rather than left to the screen:
   - Cash on hand, earmarked savings, available credit, projected commissions and
     outstanding invoices are different things and are returned as different numbers.
     Nothing in this file adds one to another.
   - A deal carries four separate measures (projected / signed / earned / received).
     Each is summed on its own, and a deal that moves through the stages is counted
     once in each stage's measure, never twice in one.
   - Nothing here moves money. There is no function that pays, cancels or transfers. */
import { addDays, addMonths, diffDays } from './dates.js';

const r2 = (n) => Math.round(n * 100) / 100;
const sum = (a, f) => a.reduce((s, x) => s + Number(f(x) || 0), 0);

/* ------------------------------------------------------------ positions */

export function cashPosition(accounts) {
  const live = accounts.filter((a) => !a.archived_at);
  const bal = (kinds) => r2(sum(live.filter((a) => kinds.includes(a.kind)), (a) => a.balance));
  const cashOnHand = bal(['checking', 'cash', 'savings']);          // what she can actually spend
  const emergency = bal(['emergency']);
  const housing = bal(['housing']);
  const taxReserve = bal(['tax']);
  const owedCards = bal(['credit']);
  const owedDebt = bal(['debt']);
  const creditLimit = r2(sum(live.filter((a) => a.kind === 'credit'), (a) => a.credit_limit));
  const availableCredit = r2(Math.max(0, creditLimit - owedCards));
  const assets = r2(cashOnHand + emergency + housing + taxReserve);
  return { cashOnHand, emergency, housing, taxReserve, owedCards, owedDebt, creditLimit, availableCredit, assets, liabilities: r2(owedCards + owedDebt), netWorth: r2(assets - owedCards - owedDebt) };
}

export function revenueTotals(deals) {
  const live = deals.filter((d) => d.stage !== 'lost');
  const empty = () => ({ projected: 0, signed: 0, earned: 0, received: 0, outstanding: 0, count: 0 });
  const out = { all: empty(), solar: empty(), brand: empty(), product: empty(), other: empty() };
  for (const d of live) {
    const s = out[d.stream] || out.other;
    const pipeline = d.stage === 'projected' || d.stage === 'signed';
    const wasSigned = d.stage === 'signed' || d.stage === 'earned' || d.stage === 'received';
    const wasEarned = d.stage === 'earned' || d.stage === 'received';
    const add = (key, v) => { s[key] += v; out.all[key] += v; };
    if (pipeline) add('projected', Number(d.projected || 0));
    if (wasSigned) add('signed', Number(d.signed || 0));
    if (wasEarned) add('earned', Number(d.earned || 0));
    add('received', Number(d.received || 0));
    if (wasEarned) add('outstanding', Math.max(0, Number(d.earned || 0) - Number(d.received || 0)));
    s.count++; out.all.count++;
  }
  for (const k of Object.keys(out)) for (const m of ['projected', 'signed', 'earned', 'received', 'outstanding']) out[k][m] = r2(out[k][m]);
  return out;
}

/* ------------------------------------------------------ bills and cash */

export function addCadence(ymd, cadence, anchorDay) {
  switch (cadence) {
    case 'weekly': return addDays(ymd, 7);
    case 'biweekly': return addDays(ymd, 14);
    case 'quarterly': return addMonths(ymd, 3, anchorDay);
    case 'yearly': return addMonths(ymd, 12, anchorDay);
    default: return addMonths(ymd, 1, anchorDay);
  }
}

/* Every date a recurring item falls on inside [from, to]. next_due may be stale (a
   bill she has not updated), so it is rolled forward from the date she gave. */
export function occurrences(rec, from, to) {
  if (rec.status !== 'active' || !rec.next_due) return [];
  const anchor = +rec.next_due.slice(8, 10);
  const out = []; let d = rec.next_due; let guard = 0;
  while (d <= to && guard++ < 400) {
    if (d >= from) out.push(d);
    d = addCadence(d, rec.cadence, anchor);
  }
  return out;
}

export function upcomingPayments(recs, from, days) {
  const to = addDays(from, days);
  const out = [];
  for (const r of recs) {
    if (!['bill', 'subscription', 'debt'].includes(r.kind)) continue;
    for (const date of occurrences(r, from, to)) out.push({ rec: r, date, amount: Number(r.amount) });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
export const sumPayments = (list) => r2(sum(list, (p) => p.amount));

/* Day-by-day available cash, counting only what is certain: bills she has listed and
   income she has listed as recurring. Invoices and commissions are NOT counted here;
   they are shown beside this, never inside it. */
export function cashRunway(startCash, recs, from, days) {
  const series = []; let bal = startCash; let low = { date: from, balance: startCash }; let shortageDate = null;
  const flow = {};
  for (const r of recs) {
    for (const date of occurrences(r, from, addDays(from, days))) {
      flow[date] = (flow[date] || 0) + (r.kind === 'income' ? Number(r.amount) : -Number(r.amount));
    }
  }
  for (let i = 0; i <= days; i++) {
    const date = addDays(from, i);
    bal = r2(bal + (flow[date] || 0));
    series.push({ date, balance: bal });
    if (bal < low.balance) low = { date, balance: bal };
    if (bal < 0 && !shortageDate) shortageDate = date;
  }
  return { series, low, shortageDate };
}

/* ------------------------------------------------------------ watchdog */

const norm = (s) => String(s || '').toLowerCase().replace(/[0-9#*]+/g, ' ').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
export const merchantKey = norm;

/* Same account, same amount, same merchant, within two days. */
export function findDuplicateCharges(txns) {
  const out = [];
  const outflows = txns.filter((t) => t.amount < 0).sort((a, b) => a.txn_date.localeCompare(b.txn_date));
  for (let i = 0; i < outflows.length; i++) {
    for (let j = i + 1; j < outflows.length; j++) {
      const a = outflows[i], b = outflows[j];
      if (diffDays(a.txn_date, b.txn_date) > 2) break;
      if (a.account_id === b.account_id && a.amount === b.amount && merchantKey(a.description) === merchantKey(b.description)) out.push([a, b]);
    }
  }
  return out;
}

/* Charges that repeat about monthly and are not in her list of bills/subscriptions. */
export function findUnlistedRecurring(txns, recs) {
  const listed = new Set(recs.map((r) => merchantKey(r.name)));
  const groups = {};
  for (const t of txns) if (t.amount < 0) (groups[merchantKey(t.description)] ||= []).push(t);
  const out = [];
  for (const [key, list] of Object.entries(groups)) {
    if (!key || list.length < 3) continue;
    if ([...listed].some((l) => l && (key.includes(l) || l.includes(key)))) continue;
    const dates = list.map((t) => t.txn_date).sort();
    const gaps = dates.slice(1).map((d, i) => diffDays(dates[i], d));
    const monthly = gaps.length >= 2 && gaps.every((g) => g >= 26 && g <= 35);
    if (monthly) out.push({ merchant: key, count: list.length, amount: Math.abs(list[list.length - 1].amount), last: dates[dates.length - 1] });
  }
  return out;
}

/* Subscriptions she has not looked at in 90 days (data.reviewed_at). */
export function staleSubscriptions(recs, today, days = 90) {
  return recs.filter((r) => r.kind === 'subscription' && r.status === 'active' &&
    (!(r.data && r.data.reviewed_at) || diffDays(r.data.reviewed_at, today) >= days));
}

export function findPriceIncreases(txns) {
  const groups = {};
  for (const t of txns) if (t.amount < 0) (groups[merchantKey(t.description)] ||= []).push(t);
  const out = [];
  for (const [key, list] of Object.entries(groups)) {
    if (!key || list.length < 3) continue;
    const s = list.slice().sort((a, b) => a.txn_date.localeCompare(b.txn_date));
    const first = Math.abs(s[0].amount), last = Math.abs(s[s.length - 1].amount), prev = Math.abs(s[s.length - 2].amount);
    if (last > first * 1.03 && last > prev) out.push({ merchant: key, from: first, to: last, since: s[0].txn_date });
  }
  return out;
}

/* This week's spending against her usual week, from the previous four. */
export function spendingSpike(txns, today) {
  const spent = (a, b) => -sum(txns.filter((t) => t.amount < 0 && !t.is_business && t.txn_date >= a && t.txn_date <= b), (t) => t.amount);
  const thisWeek = spent(addDays(today, -6), today);
  const prior = [1, 2, 3, 4].map((i) => spent(addDays(today, -6 - 7 * i), addDays(today, -7 * i)));
  const avg = sum(prior, (x) => x) / 4;
  const spike = avg > 0 ? thisWeek > avg * 1.5 && thisWeek - avg > 50 : false;
  return { thisWeek: r2(thisWeek), usualWeek: r2(avg), spike };
}

export function unusualTransactions(txns) {
  const out = txns.filter((t) => t.amount < 0).map((t) => Math.abs(t.amount)).sort((a, b) => a - b);
  if (out.length < 8) return [];
  const median = out[Math.floor(out.length / 2)];
  return txns.filter((t) => t.amount < 0 && Math.abs(t.amount) > Math.max(100, median * 4));
}

export function discretionaryByCategory(txns, today, days = 30) {
  const from = addDays(today, -days + 1);
  const m = {};
  for (const t of txns) if (t.amount < 0 && t.is_discretionary && t.txn_date >= from && t.txn_date <= today) m[t.category] = r2((m[t.category] || 0) - t.amount);
  return Object.entries(m).map(([category, total]) => ({ category, total })).sort((a, b) => b.total - a.total);
}

/* ------------------------------------------------------------- housing */

export function housingReadiness(h, saved) {
  const rent = Number(h.target_rent) || 0;
  const deposit = rent * (Number(h.deposit_months) || 0);
  const first = h.first_month ? rent : 0;
  const last = h.last_month ? rent : 0;
  const moveIn = r2(deposit + first + last + (+h.application_fees || 0) + (+h.moving_costs || 0) + (+h.essentials || 0));
  const reserve = r2(((rent + (+h.monthly_expenses || 0)) * (+h.reserve_months || 0)));
  const required = r2(moveIn + reserve);
  const gap = r2(Math.max(0, required - saved));
  const incomeNeeded = r2(rent * (+h.rent_income_ratio || 0));
  const income = +h.verified_monthly_income || 0;
  const incomeOk = rent > 0 ? income >= incomeNeeded : false;
  const monthsToGo = gap > 0 && +h.monthly_saving > 0 ? Math.ceil(gap / +h.monthly_saving) : null;
  return {
    entered: rent > 0, moveIn, reserve, required, saved: r2(saved), gap, incomeNeeded, incomeOk,
    pct: required > 0 ? Math.min(saved / required, 1) : 0, monthsToGo,
    ready: required > 0 && saved >= required && incomeOk,
  };
}

export function savingsMilestones(saved, list) {
  const sorted = [...list].sort((a, b) => a - b);
  const reached = sorted.filter((m) => saved >= m);
  const next = sorted.find((m) => saved < m) ?? null;
  const prev = reached.length ? reached[reached.length - 1] : 0;
  return { reached, next, pctToNext: next ? Math.max(0, Math.min(1, (saved - prev) / (next - prev))) : 1 };
}

/* 72-hour rule: a nonessential purchase waits three days. */
export const COOL_OFF_HOURS = 72;
export const coolOffUntil = (now = new Date()) => new Date(now.getTime() + COOL_OFF_HOURS * 3600e3).toISOString();
export const wishReady = (w, now = new Date()) => w.status === 'waiting' && new Date(w.cool_off_until) <= now;

/* ----------------------------------------------------------------- CSV */

export function parseCsvRows(text) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); if (row.some((x) => x.trim() !== '')) rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  row.push(cur); if (row.some((x) => x.trim() !== '')) rows.push(row);
  return rows;
}

export function normalizeDate(s) {
  s = String(s || '').trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (m) { const y = m[3].length === 2 ? '20' + m[3] : m[3]; return `${y}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`; }
  return null;
}
const money = (s) => {
  if (s == null || String(s).trim() === '') return null;
  const neg = /^\(.*\)$/.test(String(s).trim()) || /^-/.test(String(s).trim());
  const n = parseFloat(String(s).replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) ? (neg ? -n : n) : null;
};

/* Bank CSVs differ. Accept a header row with a date column, a description column and
   either one signed amount column or separate debit/credit columns. */
export function parseTransactionsCsv(text) {
  const rows = parseCsvRows(text);
  if (rows.length < 2) return { rows: [], errors: ['The file has no data rows.'] };
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const find = (...names) => head.findIndex((h) => names.some((n) => h === n || h.includes(n)));
  const di = find('date', 'posted'), ni = find('description', 'merchant', 'payee', 'name', 'memo');
  const ai = head.findIndex((h) => h === 'amount' || h === 'amount ($)'), db = find('debit', 'withdrawal'), cr = find('credit', 'deposit');
  const errors = [];
  if (di < 0 || ni < 0 || (ai < 0 && db < 0 && cr < 0)) return { rows: [], errors: ['Could not find Date, Description and Amount (or Debit/Credit) columns in the first row.'] };
  const out = [];
  rows.slice(1).forEach((r, idx) => {
    const date = normalizeDate(r[di]);
    let amount = ai >= 0 ? money(r[ai]) : null;
    if (amount == null && (db >= 0 || cr >= 0)) {
      const d = db >= 0 ? money(r[db]) : null, c = cr >= 0 ? money(r[cr]) : null;
      amount = c != null && c !== 0 ? Math.abs(c) : d != null ? -Math.abs(d) : null;
    }
    const description = String(r[ni] || '').trim();
    if (!date || amount == null || !description) { errors.push(`Row ${idx + 2} skipped: could not read ${!date ? 'the date' : amount == null ? 'the amount' : 'the description'}.`); return; }
    out.push({ txn_date: date, amount: r2(amount), description });
  });
  return { rows: out, errors };
}

/* Stable hash so re-importing the same statement adds nothing. Identical lines within
   one file (two coffees, same day) are kept apart by an occurrence counter. */
export function withDedupeHashes(rows, accountId) {
  const seen = {};
  return rows.map((r) => {
    const base = [accountId || '-', r.txn_date, r.amount.toFixed(2), merchantKey(r.description)].join('|');
    seen[base] = (seen[base] || 0) + 1;
    return { ...r, dedupe_hash: `${base}|${seen[base]}` };
  });
}
