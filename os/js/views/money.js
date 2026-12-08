/* views/money.js — the Money Watchdog (manual entry and CSV in Phase 1).
   It never asks for a bank password, never moves money, never cancels anything.
   Bank connections arrive in Phase 3 through an authorized provider. */
import { app } from '../core.js';
import { h, bar, money, field, selectEl, openSheet, confirmSheet, toast } from '../ui.js';
import { addDays, fmtDate, diffDays, monthName, weekStart, localDateOf } from '../dates.js';
import * as F from '../finance.js';
import { rerender, checkBtn, openCapture, openForm } from './shared.js';

let tab = 'overview', txFilter = { account: '', q: '' };
const TABS = [['overview', 'Overview'], ['accounts', 'Accounts and transactions'], ['bills', 'Bills and subscriptions'], ['revenue', 'Revenue'], ['housing', 'Housing'], ['wishlist', '72-hour wishlist'], ['report', 'Weekly report']];
const ACCOUNT_KINDS = [['checking', 'Checking'], ['savings', 'Savings'], ['cash', 'Cash'], ['credit', 'Credit card (balance = owed)'], ['debt', 'Debt (balance = owed)'], ['emergency', 'Emergency savings'], ['housing', 'Housing savings'], ['tax', 'Tax reserve']];
const CATEGORIES = ['uncategorized', 'food', 'groceries', 'transport', 'housing', 'bills', 'subscriptions', 'beauty', 'clothing', 'fitness', 'health', 'entertainment', 'business', 'income', 'transfer', 'other'];

export function setTab(t) { if (TABS.some(([k]) => k === t)) tab = t; }

export function render() {
  return h('div', { class: 'stack' },
    h('div', { class: 'page-head' }, h('div', { class: 'eyebrow' }, 'Money watchdog'), h('h1', {}, 'Where the money stands'),
      h('p', {}, 'Cash you have, money you are owed, and money you hope for are three different things here, and they are never added together.')),
    h('div', { class: 'note' }, 'Balances and transactions are typed in or imported from a CSV you download yourself. Never enter a bank password anywhere. Bank connections come in Phase 3 through an authorized provider, and this app never pays, transfers or cancels anything.'),
    h('div', { class: 'tabs', role: 'tablist' }, TABS.map(([k, l]) => h('button', { class: 'chip', role: 'tab', 'aria-pressed': String(tab === k), 'aria-selected': String(tab === k), onclick: () => { tab = k; location.hash = k === 'overview' ? '#/money' : '#/money/' + k; } }, l))),
    { overview, accounts, bills, revenue, housing, wishlist, report }[tab]());
}

/* ---------------------------------------------------------------- alerts */
export function alerts() {
  const today = app.today(), txns = app.get('transactions'), recs = app.get('recurring'), d = app.derived(), out = [];
  const pays3 = app.payments(3), run = F.cashRunway(d.cash.cashOnHand, recs, today, 30);
  if (run.shortageDate) out.push({ level: 'bad', text: `Cash is projected to run short on ${fmtDate(run.shortageDate)} (low point ${money(run.low.balance)}), counting only bills and income you have listed.` });
  pays3.forEach((p) => out.push({ level: 'warn', text: `${p.rec.name} ${money(p.amount)} is due ${p.date === today ? 'today' : fmtDate(p.date)}.` }));
  F.findDuplicateCharges(txns).slice(0, 3).forEach(([a]) => out.push({ level: 'warn', text: `Possible duplicate charge: ${a.description} ${money(-a.amount, 2)} on ${fmtDate(a.txn_date)}.` }));
  F.findUnlistedRecurring(txns, recs).slice(0, 3).forEach((r) => out.push({ level: 'warn', text: `“${r.merchant}” has charged about ${money(r.amount, 2)} monthly for ${r.count} months and is not on your bills list. A forgotten subscription?` }));
  F.findPriceIncreases(txns).slice(0, 3).forEach((r) => out.push({ level: 'warn', text: `“${r.merchant}” went from ${money(r.from, 2)} to ${money(r.to, 2)} since ${fmtDate(r.since)}.` }));
  const sp = F.spendingSpike(txns, today); if (sp.spike) out.push({ level: 'warn', text: `Spending this week is ${money(sp.thisWeek)} against a usual ${money(sp.usualWeek)}.` });
  F.unusualTransactions(txns).slice(-2).forEach((t) => out.push({ level: 'warn', text: `Unusually large: ${t.description} ${money(-t.amount, 2)} on ${fmtDate(t.txn_date)}.` }));
  const stale = F.staleSubscriptions(recs, today); if (stale.length) out.push({ level: 'info', text: `${stale.length} subscription(s) not reviewed in 90 days: ${stale.slice(0, 3).map((r) => r.name).join(', ')}.` });
  const ready = app.get('wishlist').filter((w) => F.wishReady(w, app.now())); if (ready.length) out.push({ level: 'info', text: `${ready.length} wishlist item(s) finished the 72-hour wait. Buy or let go.` });
  return out;
}

/* -------------------------------------------------------------- overview */
function overview() {
  const d = app.derived(), c = d.cash, rev = d.revenue.all, today = app.today();
  const run = F.cashRunway(c.cashOnHand, app.get('recurring'), today, 30), al = alerts();
  const col = (title, note, rows) => h('div', { class: 'card' }, h('h3', {}, title), h('p', { class: 'tiny muted' }, note), rows.map(([l, v]) => h('div', { class: 'row between', style: 'padding:6px 0;border-top:1px solid var(--hairline)' }, h('span', { class: 'small' }, l), h('strong', {}, v))));
  return h('div', { class: 'stack' },
    h('div', { class: 'grid g3' },
      col('In your hands', 'Real money you can spend or have set aside.', [['Cash on hand', money(c.cashOnHand)], ['Emergency savings', money(c.emergency)], ['Housing savings', money(c.housing)], ['Tax reserve', money(c.taxReserve)]]),
      col('Borrowable', 'Available, not yours.', [['Available credit', money(c.availableCredit)], ['Card balances owed', money(c.owedCards)], ['Other debt owed', money(c.owedDebt)], ['Net worth', money(c.netWorth)]]),
      col('Owed to you and forecast', 'Never counted as cash.', [['Earned, not yet received', money(rev.outstanding)], ['Signed (contracts)', money(rev.signed)], ['Projected (pipeline)', money(rev.projected)], ['Cash received', money(rev.received)]])),
    h('div', { class: 'grid g2' },
      h('div', { class: 'card' }, h('h3', {}, 'Needs your eye'), al.length ? h('ul', { class: 'brief' }, al.map((a) => h('li', {}, h('span', { class: `pill ${a.level === 'bad' ? 'bad' : a.level === 'warn' ? 'warn' : ''}` }, a.level === 'info' ? 'note' : a.level === 'bad' ? 'urgent' : 'watch'), ' ', a.text))) : h('div', { class: 'empty' }, 'Nothing flagged. Watchdog checks bills, duplicates, price increases, spikes and shortages as you add data.')),
      h('div', { class: 'card' }, h('h3', {}, 'Next 30 days of cash'), spark(run.series), h('p', { class: 'small muted' }, `Counts only bills and recurring income you have listed. Lowest point ${money(run.low.balance)} on ${fmtDate(run.low.date)}. Due in 7 days: ${money(app.paymentsTotal(7))}. In 30 days: ${money(app.paymentsTotal(30))}.`))),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => openCapture('expense') }, '+ Log an expense'), h('button', { class: 'btn ghost', onclick: () => { location.hash = '#/money/accounts'; } }, 'Accounts'), h('button', { class: 'btn ghost', onclick: () => { location.hash = '#/money/bills'; } }, 'Bills')));
}
function spark(series) {
  if (!series.length) return null; const W = 520, H = 110, min = Math.min(0, ...series.map((s) => s.balance)), max = Math.max(1, ...series.map((s) => s.balance)); const x = (i) => 8 + i * (W - 16) / (series.length - 1 || 1), y = (v) => H - 14 - (H - 28) * (v - min) / (max - min || 1);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'chart'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', `Projected cash over 30 days, from ${money(series[0].balance)} to ${money(series[series.length - 1].balance)}`);
  svg.innerHTML = `<line x1="8" x2="${W - 8}" y1="${y(0)}" y2="${y(0)}" stroke="var(--hairline)"/><polyline fill="none" stroke="var(--lilac)" stroke-width="2.5" stroke-linejoin="round" points="${series.map((s, i) => `${x(i)},${y(s.balance)}`).join(' ')}"/>`; return svg;
}

/* -------------------------------------------------------------- accounts */
function accountForm(a) {
  openForm(a ? 'Edit account' : 'Add account', [{ key: 'name', label: 'Name', full: true }, { key: 'kind', label: 'Type', type: 'select', options: ACCOUNT_KINDS }, { key: 'balance', label: 'Balance now ($)', type: 'number', step: '0.01' },
    { key: 'credit_limit', label: 'Credit limit ($, cards only)', type: 'number', step: '0.01' }, { key: 'institution', label: 'Where it is (optional)' }], a || { name: '', kind: 'checking', balance: 0, credit_limit: null, institution: '' },
  async (v) => { if (!v.name.trim()) { toast('Name the account.', 'bad'); return false; } return app.save('accounts', { ...(a || { source: 'manual', data: {} }), name: v.name.trim(), kind: v.kind, balance: v.balance || 0, credit_limit: v.kind === 'credit' ? v.credit_limit : null, institution: v.institution || null }); },
  a ? { onDelete: () => app.save('accounts', { ...a, archived_at: app.now().toISOString() }), deleteLabel: 'Archive', deleteMessage: 'Its transactions stay. It stops counting toward your balances.' } : {});
}
function accounts() {
  const accts = app.get('accounts').filter((a) => !a.archived_at); let txns = app.get('transactions');
  if (txFilter.account) txns = txns.filter((t) => t.account_id === txFilter.account); if (txFilter.q) txns = txns.filter((t) => t.description.toLowerCase().includes(txFilter.q.toLowerCase()));
  txns = txns.slice().sort((a, b) => b.txn_date.localeCompare(a.txn_date) || (b.created_at || '').localeCompare(a.created_at || '')).slice(0, 100);
  return h('div', { class: 'stack' },
    h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('h3', {}, 'Accounts'), h('button', { class: 'btn small', onclick: () => accountForm(null) }, '+ Account')),
      accts.length ? accts.map((a) => h('div', { class: 'item' }, h('div', { class: 'body' }, h('div', { class: 't' }, a.name), h('div', { class: 'm' }, (ACCOUNT_KINDS.find((k) => k[0] === a.kind) || [])[1] || a.kind, a.kind === 'credit' && a.credit_limit ? ` · limit ${money(a.credit_limit)}` : '')), h('strong', {}, money(a.balance, 2)), h('button', { class: 'link', onclick: () => accountForm(a) }, 'Edit')))
        : h('div', { class: 'empty' }, 'Add your accounts with today\'s balances. Starting cash is $0, so a first entry might just be a checking account at $0.00.')),
    h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('h3', {}, 'Transactions'), h('div', { class: 'row' }, h('button', { class: 'btn small', onclick: () => txnForm(null) }, '+ Transaction'), h('button', { class: 'btn ghost small', onclick: csvSheet }, 'Import CSV'))),
      h('div', { class: 'row' }, selectEl([['', 'All accounts'], ...accts.map((a) => [a.id, a.name])], txFilter.account, { 'aria-label': 'Filter account', style: 'width:auto', onchange: (e) => { txFilter.account = e.target.value; rerender(); } }),
        h('input', { type: 'text', placeholder: 'Search…', 'aria-label': 'Search transactions', value: txFilter.q, style: 'max-width:200px', onchange: (e) => { txFilter.q = e.target.value; rerender(); } })),
      txns.length ? h('div', { class: 'scroll-x' }, h('table', { class: 't' }, h('thead', {}, h('tr', {}, h('th', {}, 'Date'), h('th', {}, 'Description'), h('th', {}, 'Category'), h('th', { class: 'r' }, 'Amount'), h('th', {}, ''))),
        h('tbody', {}, txns.map((t) => h('tr', {}, h('td', {}, fmtDate(t.txn_date)), h('td', {}, t.description, t.is_discretionary ? h('span', { class: 'pill warn', style: 'margin-left:6px' }, 'impulse') : null, t.is_business ? h('span', { class: 'pill', style: 'margin-left:6px' }, 'business') : null), h('td', {}, t.category), h('td', { class: 'r' }, money(t.amount, 2)), h('td', {}, h('button', { class: 'link', onclick: () => txnForm(t) }, 'Edit'))))))) : h('div', { class: 'empty' }, 'No transactions yet. Nothing here is made up: add real ones, or import a CSV from your bank.')));
}
function txnForm(t) {
  const accts = app.get('accounts').filter((a) => !a.archived_at);
  const v0 = t ? { ...t, kind: t.amount < 0 ? 'out' : 'in', amt: Math.abs(t.amount) } : { txn_date: app.today(), description: '', amt: null, kind: 'out', category: 'uncategorized', account_id: accts[0] ? accts[0].id : '', is_business: false, is_discretionary: false };
  openForm(t ? 'Edit transaction' : 'New transaction', [{ key: 'txn_date', label: 'Date', type: 'date' }, { key: 'kind', label: 'Direction', type: 'select', options: [['out', 'Money out'], ['in', 'Money in']] }, { key: 'description', label: 'Description', full: true },
    { key: 'amt', label: 'Amount ($)', type: 'number', step: '0.01', min: 0 }, { key: 'category', label: 'Category', type: 'select', options: CATEGORIES }, { key: 'account_id', label: 'Account', type: 'select', options: [['', 'No account'], ...accts.map((a) => [a.id, a.name])], full: true },
    { key: 'is_business', label: 'Business expense', type: 'checkbox' }, { key: 'is_discretionary', label: 'Nonessential / impulse', type: 'checkbox' }], v0,
  async (v) => { if (!v.description.trim() || !(v.amt > 0) || !v.txn_date) { toast('Add a date, a description and an amount.', 'bad'); return false; }
    const row = { ...(t || { source: 'manual', dedupe_hash: null, data: {} }), txn_date: v.txn_date, description: v.description.trim(), amount: (v.kind === 'out' ? -1 : 1) * Math.round(v.amt * 100) / 100, category: v.category, account_id: v.account_id || null, is_business: v.is_business, is_discretionary: v.is_discretionary };
    if (t) return app.save('transactions', row); return app.addTransaction(row, true); },
  t ? { onDelete: () => app.deleteTransaction(t) } : {});
}
function csvSheet() {
  const accts = app.get('accounts').filter((a) => !a.archived_at);
  const acct = selectEl([['', 'No account'], ...accts.map((a) => [a.id, a.name])], accts[0] ? accts[0].id : '', { 'aria-label': 'Import into account' });
  const file = h('input', { type: 'file', accept: '.csv,text/csv', 'aria-label': 'CSV file' }); const out = h('div', { class: 'stack', 'aria-live': 'polite' }); let parsed = null;
  file.addEventListener('change', async () => {
    const f = file.files[0]; if (!f) return; const res = F.parseTransactionsCsv(await f.text()); const rows = F.withDedupeHashes(res.rows, acct.value || null);
    const have = new Set(app.get('transactions').map((t) => t.dedupe_hash).filter(Boolean)); const fresh = rows.filter((r) => !have.has(r.dedupe_hash)); parsed = { fresh };
    out.replaceChildren(h('p', {}, `${res.rows.length} rows read. ${fresh.length} new, ${rows.length - fresh.length} already imported.`), res.errors.length ? h('div', { class: 'note warn' }, res.errors.slice(0, 5).join(' ')) : null,
      fresh.slice(0, 6).map((r) => h('div', { class: 'small' }, `${fmtDate(r.txn_date)}  ${r.description}  ${money(r.amount, 2)}`)),
      fresh.length ? h('button', { class: 'btn', onclick: async () => { const saved = await app.saveMany('transactions', fresh.map((r) => ({ ...r, account_id: acct.value || null, category: r.amount > 0 ? 'income' : 'uncategorized', is_business: false, is_discretionary: false, source: 'csv', data: { adjusted: false } }))); if (saved) { toast(`Imported ${saved.length} transactions.`, 'good'); s.close(); rerender(); } } }, `Import ${fresh.length}`) : null);
  });
  acct.addEventListener('change', () => { file.value = ''; out.replaceChildren(); });
  const s = openSheet('Import transactions from CSV', h('div', { class: 'stack' }, h('p', { class: 'small muted' }, 'Download a CSV from your bank\'s website yourself and choose it here. It needs Date, Description and Amount (or Debit and Credit) columns. The file is read in your browser. Importing the same statement twice adds nothing, and importing does not change an account\'s balance.'), field('Into account', acct), field('CSV file', file), out));
}

/* ----------------------------------------------------------------- bills */
function billForm(r) {
  const accts = app.get('accounts').filter((a) => !a.archived_at);
  openForm(r ? 'Edit' : 'Add bill, subscription or income', [{ key: 'name', label: 'Name', full: true }, { key: 'kind', label: 'Type', type: 'select', options: [['bill', 'Bill'], ['subscription', 'Subscription'], ['debt', 'Debt payment'], ['income', 'Recurring income']] },
    { key: 'amount', label: 'Amount ($)', type: 'number', step: '0.01', min: 0 }, { key: 'cadence', label: 'How often', type: 'select', options: [['weekly', 'Weekly'], ['biweekly', 'Every 2 weeks'], ['monthly', 'Monthly'], ['quarterly', 'Quarterly'], ['yearly', 'Yearly']] },
    { key: 'next_due', label: 'Next date', type: 'date' }, { key: 'status', label: 'Status', type: 'select', options: [['active', 'Active'], ['paused', 'Paused'], ['cancelled', 'Cancelled (kept for history)']] },
    { key: 'account_id', label: 'Paid from', type: 'select', options: [['', 'Unspecified'], ...accts.map((a) => [a.id, a.name])] }, { key: 'autopay', label: 'Autopay', type: 'checkbox' }, { key: 'is_business', label: 'Business expense', type: 'checkbox' }],
  r || { name: '', kind: 'bill', amount: null, cadence: 'monthly', next_due: addDays(app.today(), 7), status: 'active', account_id: '', autopay: false, is_business: false },
  async (v) => { if (!v.name.trim() || v.amount == null) { toast('Add a name and an amount.', 'bad'); return false; } if (v.status === 'active' && !v.next_due) { toast('Add the next date so it can be tracked.', 'bad'); return false; } return app.save('recurring', { ...(r || { data: {} }), ...v, name: v.name.trim(), account_id: v.account_id || null }); },
  r ? { onDelete: () => app.remove('recurring', r.id) } : {});
}
function bills() {
  const recs = app.get('recurring'); const today = app.today(); const p7 = app.payments(7), p30 = app.payments(30);
  const section = (title, kinds) => { const list = recs.filter((r) => kinds.includes(r.kind)).sort((a, b) => (a.status === 'active' ? 0 : 1) - (b.status === 'active' ? 0 : 1) || (a.next_due || '9').localeCompare(b.next_due || '9'));
    return h('div', { class: 'card' }, h('h3', {}, title), list.length ? list.map((r) => h('div', { class: `item ${r.status !== 'active' ? 'done' : ''}` }, h('div', { class: 'body' }, h('div', { class: 't' }, r.name, r.autopay ? h('span', { class: 'pill', style: 'margin-left:6px' }, 'autopay') : null), h('div', { class: 'm' }, `${money(r.amount, 2)} ${r.cadence}${r.next_due && r.status === 'active' ? ' · next ' + fmtDate(r.next_due) : ''}${r.status !== 'active' ? ' · ' + r.status : ''}`)),
      r.kind === 'subscription' && r.status === 'active' ? h('button', { class: 'link', title: 'You still want it', onclick: async () => { await app.save('recurring', { ...r, data: { ...r.data, reviewed_at: today } }); toast(`${r.name} marked reviewed.`); rerender(); } }, 'Reviewed') : null,
      r.status === 'active' && r.next_due && r.next_due <= today ? h('button', { class: 'link', title: 'Bookkeeping only: nothing is paid for you', onclick: async () => { await app.save('recurring', { ...r, next_due: F.addCadence(r.next_due, r.cadence, +r.next_due.slice(8)) }); rerender(); } }, r.kind === 'income' ? 'Received' : 'Mark paid') : null,
      h('button', { class: 'link', onclick: () => billForm(r) }, 'Edit'))) : h('div', { class: 'empty' }, 'None yet.')); };
  return h('div', { class: 'stack' },
    h('div', { class: 'grid g3' }, h('div', { class: 'card stat' }, h('div', { class: 'label' }, 'Due in 7 days'), h('div', { class: 'num' }, money(F.sumPayments(p7))), h('div', { class: 'sub' }, `${p7.length} payment(s)`)), h('div', { class: 'card stat' }, h('div', { class: 'label' }, 'Due in 30 days'), h('div', { class: 'num' }, money(F.sumPayments(p30))), h('div', { class: 'sub' }, `${p30.length} payment(s)`)),
      h('div', { class: 'card stat' }, h('div', { class: 'label' }, 'Cash on hand'), h('div', { class: 'num' }, money(app.derived().cash.cashOnHand)), h('div', { class: 'sub' }, 'what these come out of'))),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => billForm(null) }, '+ Add'), h('span', { class: 'small muted' }, '“Mark paid” and “Reviewed” only update this app. Nothing is paid, cancelled or transferred for you.')),
    p30.length ? h('div', { class: 'card' }, h('h3', {}, 'Coming up'), p30.map((p) => h('div', { class: 'row between small', style: 'padding:4px 0' }, h('span', {}, `${fmtDate(p.date)} · ${p.rec.name}`), h('strong', {}, money(p.amount, 2))))) : null,
    section('Bills and debt payments', ['bill', 'debt']), section('Subscriptions', ['subscription']), section('Recurring income', ['income']));
}

/* --------------------------------------------------------------- revenue */
const STAGES = [['projected', 'Projected (forecast)'], ['signed', 'Signed'], ['earned', 'Earned'], ['received', 'Received (cash)'], ['lost', 'Lost or cancelled']];
function dealForm(d) {
  const t = d || { stream: 'solar', title: '', counterparty: '', stage: 'projected', projected: 0, signed: 0, earned: 0, received: 0, notes: '' };
  openForm(d ? 'Edit deal' : 'New deal', [{ key: 'title', label: 'Deal', full: true }, { key: 'stream', label: 'Stream', type: 'select', options: [['solar', 'Solar commission'], ['brand', 'Brand partnership'], ['product', 'Product sales'], ['other', 'Other']] }, { key: 'counterparty', label: 'Customer or brand (use initials for solar customers)' },
    { key: 'stage', label: 'Where it is now', type: 'select', options: STAGES, full: true }, { key: 'projected', label: 'Projected ($)', type: 'number', step: '0.01', min: 0 }, { key: 'signed', label: 'Signed ($)', type: 'number', step: '0.01', min: 0 },
    { key: 'earned', label: 'Earned ($)', type: 'number', step: '0.01', min: 0 }, { key: 'received', label: 'Received ($)', type: 'number', step: '0.01', min: 0 }, { key: 'notes', label: 'Notes', type: 'textarea', full: true }], t,
  async (v) => {
    if (!v.title.trim()) { toast('Name the deal.', 'bad'); return false; } const today = app.today(); const x = { ...t, ...v, title: v.title.trim() };
    ['projected', 'signed', 'earned', 'received'].forEach((k) => { x[k] = x[k] || 0; });
    const rank = { projected: 0, signed: 1, earned: 2, received: 3, lost: -1 };
    if (rank[x.stage] >= 1 && !x.signed) x.signed = x.projected; if (rank[x.stage] >= 2 && !x.earned) x.earned = x.signed; if (rank[x.stage] >= 3 && !x.received) x.received = x.earned;
    if (rank[x.stage] >= 1 && !x.signed_date) x.signed_date = today; if (rank[x.stage] >= 2 && !x.earned_date) x.earned_date = today; if (rank[x.stage] >= 3 && !x.received_date) x.received_date = today;
    return app.save('deals', x); }, d ? { onDelete: () => app.remove('deals', d.id) } : {});
}
function revenue() {
  const r = F.revenueTotals(app.get('deals')); const cycle = app.cycle(); const goals = cycle ? app.get('goals').filter((g) => g.cycle_id === cycle.id && !g.archived_at) : [];
  const sg = goals.find((g) => g.source === 'deals_earned_solar'), bg = goals.find((g) => g.source === 'deals_signed_brand');
  const tile = (label, v, sub) => h('div', { class: 'card stat' }, h('div', { class: 'label' }, label), h('div', { class: 'num' }, money(v)), h('div', { class: 'sub' }, sub));
  const stream = (title, key, goal, measure, blurb) => h('div', { class: 'card' }, h('h3', {}, title), h('div', { class: 'grid g2', style: 'margin:8px 0' },
    ['projected', 'signed', 'earned', 'received'].map((m) => h('div', {}, h('div', { class: 'tiny muted', style: 'text-transform:uppercase;letter-spacing:.08em' }, m), h('strong', {}, money(r[key][m]))))),
    h('div', { class: 'small muted' }, `Earned but unpaid: ${money(r[key].outstanding)}`), goal && goal.target ? [h('div', { class: 'small', style: 'margin-top:10px' }, `${goal.title}: ${money(r[key][measure])} ${measure} of ${money(goal.target)}`), bar(r[key][measure] / goal.target, r[key][measure] >= goal.target ? 'good' : '')] : null, h('p', { class: 'tiny muted' }, blurb));
  const deals = app.get('deals').slice().sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
  return h('div', { class: 'stack' }, h('div', { class: 'note' }, 'Each deal is one row. Its projected, signed, earned and received amounts are separate measures, and each total below adds only its own measure, so a deal can never be counted twice. Projected is a forecast, not money.'),
    h('div', { class: 'grid g2' }, stream('Solar commissions', 'solar', sg, 'earned', 'Goal progress counts commission earned. Cash received is shown apart because of the payment lag.'), stream('Brand partnerships', 'brand', bg, 'signed', 'Goal progress counts signed paid partnerships. Cash collected is shown apart.')),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => dealForm(null) }, '+ New deal'), h('span', { class: 'small muted' }, 'The Solar and Brand CRMs (Phase 2) will create and advance these automatically.')),
    h('div', { class: 'card' }, h('h3', {}, 'All deals'), deals.length ? h('div', { class: 'scroll-x' }, h('table', { class: 't' }, h('thead', {}, h('tr', {}, ['Deal', 'Stage', 'Projected', 'Signed', 'Earned', 'Received', ''].map((x, i) => h('th', { class: i > 1 && i < 6 ? 'r' : '' }, x)))),
      h('tbody', {}, deals.map((d) => h('tr', {}, h('td', {}, d.title, h('div', { class: 'tiny muted' }, `${d.stream}${d.counterparty ? ' · ' + d.counterparty : ''}`)), h('td', {}, (STAGES.find((s) => s[0] === d.stage) || [])[1] || d.stage), ...['projected', 'signed', 'earned', 'received'].map((k) => h('td', { class: 'r' }, d[k] ? money(d[k], 2) : '—')), h('td', {}, h('button', { class: 'link', onclick: () => dealForm(d) }, 'Edit'))))))) : h('div', { class: 'empty' }, 'No deals yet. Nothing here is pre-filled; add a real one when it exists.')));
}

/* --------------------------------------------------------------- housing */
function housing() {
  const set = app.settings(), hs0 = set.housing || {}, d = app.derived(), res = d.housing;
  const accts = app.get('accounts').filter((a) => a.kind === 'housing' && !a.archived_at);
  const ms = F.savingsMilestones(d.cash.housing, set.savings_milestones || [1000, 5000, 10000, 20000]);
  const inputs = [['target_rent', 'Target monthly rent ($)'], ['deposit_months', 'Security deposit (months of rent)'], ['application_fees', 'Application fees ($)'], ['moving_costs', 'Moving costs ($)'], ['essentials', 'Furniture and basics ($)'], ['reserve_months', 'Emergency reserve (months of expenses)'],
    ['verified_monthly_income', 'Verified monthly income ($)'], ['monthly_expenses', 'Other monthly expenses ($)'], ['rent_income_ratio', 'Income needed as a multiple of rent'], ['monthly_saving', 'What you can save per month ($)']];
  const els = {}; const form = h('div', { class: 'form cols' }, inputs.map(([k, l]) => { els[k] = h('input', { type: 'number', step: 'any', min: 0, value: hs0[k] ?? '' }); return field(l, els[k]); }),
    h('label', { class: 'row small' }, els.first = h('input', { type: 'checkbox', checked: hs0.first_month !== false }), 'First month up front'), h('label', { class: 'row small' }, els.last = h('input', { type: 'checkbox', checked: !!hs0.last_month }), 'Last month up front'));
  const msEl = h('input', { type: 'text', value: (set.savings_milestones || [1000, 5000, 10000, 20000]).join(', '), 'aria-label': 'Savings milestones' });
  const saveH = async () => { const nh = { ...hs0 }; inputs.forEach(([k]) => { nh[k] = els[k].value === '' ? 0 : Number(els[k].value); }); nh.first_month = els.first.checked; nh.last_month = els.last.checked; if (await app.patchSettings({ housing: nh })) { toast('Saved.', 'good'); rerender(); } };
  return h('div', { class: 'stack' },
    h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('h2', {}, 'Housing readiness')), res.entered ? [bar(res.pct, res.ready ? 'good' : ''), h('div', { class: 'grid g3', style: 'margin-top:12px' },
      h('div', { class: 'stat' }, h('div', { class: 'label' }, 'Saved for housing'), h('div', { class: 'num' }, money(res.saved))), h('div', { class: 'stat' }, h('div', { class: 'label' }, 'Needed (move-in + reserve)'), h('div', { class: 'num' }, money(res.required)), h('div', { class: 'sub' }, `Move-in ${money(res.moveIn)} + reserve ${money(res.reserve)}`)),
      h('div', { class: 'stat' }, h('div', { class: 'label' }, 'Still to save'), h('div', { class: 'num' }, money(res.gap)), h('div', { class: 'sub' }, res.monthsToGo ? `about ${res.monthsToGo} month(s) at ${money(hs0.monthly_saving)}/mo` : 'add a monthly savings amount for an estimate'))),
      h('div', { class: `note ${res.incomeOk ? '' : 'warn'}`, style: 'margin-top:12px' }, `Income check: ${money(hs0.rent_income_ratio)}× rent means ${money(res.incomeNeeded)}/month verified income. You entered ${money(hs0.verified_monthly_income)}. ${res.incomeOk ? 'That clears it.' : 'That is short; landlords will look at this.'}`),
      res.ready ? h('div', { class: 'note', style: 'margin-top:8px' }, 'Savings and income both clear the bar. You are ready to apply.') : null]
      : h('p', { class: 'muted' }, 'Enter a target monthly rent below to see the real number you are saving toward. Until you do, this stays blank; nothing is guessed.')),
    h('div', { class: 'card' }, h('h3', {}, 'Your numbers'), form, h('div', { class: 'row', style: 'margin-top:12px' }, h('button', { class: 'btn', onclick: saveH }, 'Save and recalculate'))),
    h('div', { class: 'card' }, h('h3', {}, 'Savings milestones'), h('div', { class: 'row' }, (set.savings_milestones || []).slice().sort((a, b) => a - b).map((m) => h('span', { class: `pill ${d.cash.housing >= m ? 'good' : ''}` }, `${d.cash.housing >= m ? '✓ ' : ''}${money(m)}`))),
      ms.next ? [h('div', { class: 'small', style: 'margin-top:10px' }, `Next: ${money(ms.next)} (${money(ms.next - d.cash.housing)} to go)`), bar(ms.pctToNext)] : null,
      h('div', { class: 'row', style: 'margin-top:12px;flex-wrap:nowrap' }, msEl, h('button', { class: 'btn ghost small', onclick: async () => { const v = msEl.value.split(',').map((x) => Number(x.trim())).filter((x) => x > 0); if (v.length && await app.patchSettings({ savings_milestones: v })) rerender(); } }, 'Update')),
      accts.length ? h('p', { class: 'small muted' }, `Counting: ${accts.map((a) => a.name).join(', ')}.`) : [h('p', { class: 'small muted' }, 'Housing savings come from an account of type “Housing savings”.'), h('button', { class: 'btn small', onclick: () => accountForm({ name: 'Housing fund', kind: 'housing', balance: 0, credit_limit: null, institution: '' }) }, 'Create housing fund')]));
}

/* -------------------------------------------------------------- wishlist */
function wishlist() {
  const now = app.now(), list = app.get('wishlist'); const waiting = list.filter((w) => w.status === 'waiting').sort((a, b) => a.cool_off_until.localeCompare(b.cool_off_until));
  const passed = list.filter((w) => w.status === 'passed'); const saved = passed.reduce((s, w) => s + Number(w.price), 0);
  const item = (w) => { const ready = F.wishReady(w, now); const hrs = Math.max(0, Math.ceil((new Date(w.cool_off_until) - now) / 3600e3));
    return h('div', { class: 'item' }, h('div', { class: 'body' }, h('div', { class: 't' }, w.item, ' ', h('strong', {}, money(w.price, 2))), h('div', { class: 'm' }, w.reason ? w.reason + ' · ' : '', ready ? 'The 72 hours are up. Still want it?' : `Wait ${hrs} more hour(s)`)),
      ready ? [h('button', { class: 'btn small', onclick: async () => { await app.save('wishlist', { ...w, status: 'bought', decided_at: now.toISOString() }); openCapture('expense'); } }, 'Buy it'), h('button', { class: 'btn ghost small', onclick: async () => { await app.save('wishlist', { ...w, status: 'passed', decided_at: now.toISOString() }); toast(`Let go. ${money(w.price)} stays with you.`, 'good'); rerender(); } }, 'Let it go')] : h('button', { class: 'link', onclick: async () => { if (await confirmSheet('Remove from the list?', 'It leaves the wishlist without counting as saved.', 'Remove', true)) { await app.remove('wishlist', w.id); rerender(); } } }, 'Remove')); };
  return h('div', { class: 'stack' }, h('div', { class: 'card' }, h('h3', {}, 'Wait 72 hours before any nonessential purchase'), h('p', { class: 'small muted' }, 'Put it here instead of buying it. After three days, decide. Most of the time the want has passed.'),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => openForm('Add to the wishlist', [{ key: 'item', label: 'What is it?', full: true }, { key: 'price', label: 'Price ($)', type: 'number', step: '0.01', min: 0 }, { key: 'reason', label: 'Why do you want it?', type: 'textarea', full: true }], { item: '', price: null, reason: '' },
      async (v) => { if (!v.item.trim()) { toast('Name the item.', 'bad'); return false; } return app.save('wishlist', { item: v.item.trim(), price: v.price || 0, reason: v.reason || null, cool_off_until: F.coolOffUntil(now), status: 'waiting', decided_at: null }); }, { saveLabel: 'Start the 72 hours' }) }, '+ Add item'),
      h('span', { class: 'pill good' }, `${money(saved)} kept by letting go`))), h('div', { class: 'card' }, h('h3', {}, `Waiting (${waiting.length})`), waiting.length ? waiting.map(item) : h('div', { class: 'empty' }, 'Nothing waiting.')));
}

/* ---------------------------------------------------------------- report */
export function weeklyReportText() {
  const today = app.today(), from = addDays(weekStart(today), -7), to = addDays(from, 6), d = app.derived(), txns = app.get('transactions').filter((t) => t.txn_date >= from && t.txn_date <= to);
  const sum = (f) => Math.round(txns.filter(f).reduce((s, t) => s + t.amount, 0) * 100) / 100;
  const inc = sum((t) => t.amount > 0), out = -sum((t) => t.amount < 0), biz = -sum((t) => t.amount < 0 && t.is_business), disc = -sum((t) => t.amount < 0 && t.is_discretionary);
  const cats = {}; txns.filter((t) => t.amount < 0).forEach((t) => { cats[t.category] = (cats[t.category] || 0) - t.amount; });
  const L = [`WEEKLY FINANCIAL REPORT: ${fmtDate(from)} to ${fmtDate(to)}`, '',
    `Cash on hand: ${money(d.cash.cashOnHand)}   Housing savings: ${money(d.cash.housing)}   Emergency: ${money(d.cash.emergency)}   Net worth: ${money(d.cash.netWorth)}`,
    `Money in: ${money(inc, 2)}   Money out: ${money(out, 2)}   (business ${money(biz, 2)}, nonessential ${money(disc, 2)})`, '',
    'Spending by category:', ...(Object.keys(cats).length ? Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([c, v]) => `  ${c}: ${money(v, 2)}`) : ['  no spending recorded']), '',
    `Revenue (kept separate): projected ${money(d.revenue.all.projected)} | signed ${money(d.revenue.all.signed)} | earned ${money(d.revenue.all.earned)} | received ${money(d.revenue.all.received)} | earned but unpaid ${money(d.revenue.all.outstanding)}`, '',
    `Due in the next 7 days: ${money(app.paymentsTotal(7))}   Next 30 days: ${money(app.paymentsTotal(30))}`, ...app.payments(7).map((p) => `  ${fmtDate(p.date)}  ${p.rec.name}  ${money(p.amount, 2)}`), '',
    'Watchdog:', ...(alerts().length ? alerts().map((a) => `  - ${a.text}`) : ['  nothing flagged'])];
  return L.join('\n');
}
function report() {
  const text = weeklyReportText();
  return h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('h2', {}, 'Weekly financial report'), h('div', { class: 'row' }, h('button', { class: 'btn small', onclick: async () => { try { await navigator.clipboard.writeText(text); toast('Copied.', 'good'); } catch { toast('Select the text and copy it.', 'bad'); } } }, 'Copy'), h('button', { class: 'btn ghost small', onclick: () => window.print() }, 'Print'))),
    h('p', { class: 'small muted' }, 'Covers last Monday to Sunday. It is built from the records you entered; a scheduled Sunday version arrives with automation in Phase 3.'), h('pre', { style: 'white-space:pre-wrap;font-family:var(--sans);font-size:14px;line-height:1.6' }, text));
}
