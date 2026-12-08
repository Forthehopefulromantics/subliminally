#!/usr/bin/env node
/* os-e2e.cjs — drives Becoming Her OS in a real browser against the local dev server.
   Local test mode only: data lives in the browser, time is frozen with ?now=, and no
   network service is touched. Not part of the deploy.
     npm run test:os-e2e                                                              */
'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');

const BASE = 'http://localhost:';
const NOW = '2027-01-12T18:00:00Z';                      // Tue Jan 12 2027, 10:00 AM in Los Angeles: week 2 of the cycle
let passed = 0; const failures = [];
let cleanup = async () => {};
async function step(name, fn) {
  try { await fn(); passed++; process.stdout.write('.'); }
  catch (e) { const msg = `${name}\n    ${e.message.split('\n').slice(0, 5).join('\n    ')}`; failures.push(msg); process.stdout.write('F\n  FAIL ' + msg + '\n'); }
  try { await cleanup(); } catch { /* page may be navigating */ }   // a failed step must not leave a sheet open for the next one
}

(async () => {
  const { start } = await import('./os-dev-server.mjs');
  const server = await start(0); const port = server.address().port;
  const browser = await chromium.launch();
  const errors = [];
  const open = async (opts = {}) => {
    const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1280, height: 900 }, timezoneId: 'America/Los_Angeles', acceptDownloads: true, storageState: opts.storageState });
    ctx.setDefaultTimeout(6000);
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    await page.goto(`${BASE}${port}/os/?local=1&now=${opts.now || NOW}${opts.hash || ''}`);
    await page.waitForFunction(() => window.__ready, null, { timeout: 15000 });
    return { ctx, page };
  };
  const go = async (page, r) => { await page.evaluate((r) => { location.hash = '#/' + r; }, r); await page.waitForTimeout(80); };
  const text = (page, sel) => page.locator(sel).first().innerText();
  const state = (page, key) => page.evaluate((k) => window.__bhos.get(k), key);

  const { ctx, page } = await open();
  cleanup = () => page.evaluate(() => { document.querySelectorAll('.scrim').forEach((e) => e.remove()); document.body.style.overflow = ''; });

  /* ------------------------------------------------------------ first run */
  await step('first run seeds the Foundation Era and nothing fabricated', async () => {
    assert.match(await text(page, 'h1'), /Good (morning|afternoon), Kyla/);
    assert.match(await text(page, '.page-head p'), /Week 2 of 12/);
    assert.match(await text(page, '.page-head p'), /75 days left/);
    const s = await page.evaluate(() => { const a = window.__bhos; return { goals: a.get('goals').length, routine: a.get('routineItems').length, tx: a.get('transactions').length, deals: a.get('deals').length, acct: a.get('accounts').length, ev: a.get('events').length, tpl: a.get('workoutTemplates').length, cycle: a.cycle().title }; });
    assert.equal(s.goals, 10); assert.ok(s.routine >= 25); assert.equal(s.tx + s.deals + s.acct + s.ev, 0); assert.ok(s.tpl >= 5); assert.equal(s.cycle, 'Q1 2027: The Foundation Era');
  });
  await step('command center has every required tile', async () => {
    const body = await page.locator('main').innerText();
    for (const t of ['Cash on hand', 'Housing savings', 'Solar commissions', 'Brand deals', 'Bills due', 'Today\'s three', 'Today\'s schedule', 'Solar prospecting', 'Brand outreach', 'Workouts and hygiene', 'milestones', 'Today\'s affirmation', 'Daily briefing', 'Quick capture', 'TODAY', 'THIS WEEK']) assert.ok(body.toLowerCase().includes(t.toLowerCase()), `missing: ${t}`);
    for (const q of ['What needs my attention today?', 'What can I do to generate money today?', 'What deadlines or payments are approaching?', 'Which opportunities require follow-up?', 'What should I deprioritize?', 'What moves me closest to my quarterly goals?']) assert.ok(body.includes(q), q);
    assert.match(body, /built from your records/i); assert.match(body, /10:00 AM/);
  });
  await step('the 12-week arithmetic shows through the plan screen', async () => {
    await go(page, 'plan');
    const body = await page.locator('main').innerText();
    assert.match(body, /Mon, Jan 4 to Sun, Mar 28 \(12 weeks\)/); assert.match(body, /Generate \$100,000 in solar commissions/); assert.match(body, /Complete 36–48 workouts/);
    assert.match(body, /three monthly targets add up to \$60,000, which is less than your \$100,000/);
    assert.equal(await page.locator('table.t td button:has-text("Edit")').count() > 10, true);
  });

  /* ----------------------------------------------------- capture and tasks */
  await step('quick capture: a task lands in today\'s three, completing it works', async () => {
    await go(page, 'today');
    await page.click('.fab'); await page.fill('.sheet textarea', 'Call utility about SRA paperwork'); await page.click('.sheet button:has-text("Save")');
    await page.waitForSelector('.toast');
    assert.match(await text(page, '[data-task]'), /Call utility about SRA paperwork/);
    await page.click('[data-task] .check'); await page.waitForTimeout(100);
    assert.equal((await state(page, 'tasks'))[0].status, 'done');
    assert.equal(await page.locator('[data-task]').count(), 0);
  });
  await step('capture routes each kind to the right place and logs an expense that moves a balance', async () => {
    await page.evaluate(async () => { await window.__bhos.save('accounts', { name: 'Checking', kind: 'checking', balance: 100, credit_limit: null, institution: null, source: 'manual', data: {} }); window.__bhos.render(); });
    await page.click('.fab'); await page.click('.sheet .chip:has-text("Idea")'); await page.fill('.sheet textarea', 'Voice-note journal prompts'); await page.click('.sheet button:has-text("Save")');
    await page.click('.fab'); await page.click('.sheet .chip:has-text("Expense")'); await page.fill('.sheet textarea', 'Iced coffee'); await page.fill('.sheet input[type=number]', '6.5'); await page.selectOption('.sheet select', { label: 'Checking (its balance is adjusted)' }).catch(async () => { await page.selectOption('.sheet select', { index: 1 }); }); await page.check('.sheet input[type=checkbox]'); await page.click('.sheet button:has-text("Save")');
    await page.waitForTimeout(150);
    const r = await page.evaluate(() => ({ caps: window.__bhos.get('captures').map((c) => c.kind), tx: window.__bhos.get('transactions').map((t) => [t.amount, t.is_discretionary]), bal: window.__bhos.get('accounts')[0].balance }));
    assert.deepEqual(r.caps, ['idea']); assert.deepEqual(r.tx, [[-6.5, true]]); assert.equal(r.bal, 93.5);
  });
  await step('deleting a manual transaction puts the balance back', async () => {
    await page.evaluate(async () => { const a = window.__bhos; await a.deleteTransaction(a.get('transactions')[0]); });
    assert.equal(await page.evaluate(() => window.__bhos.get('accounts')[0].balance), 100);
  });
  await step('recurring tasks come back when finished', async () => {
    await page.evaluate(async () => { const a = window.__bhos; const t = await a.save('tasks', { title: 'Weekly beauty maintenance', status: 'todo', priority: 0, area: 'hygiene', due_date: '2027-01-12', scheduled_date: null, repeat: 'weekly', sort: 0, data: {}, notes: null, est_minutes: null, goal_id: null }); await a.completeTask(t); });
    const t = await state(page, 'tasks'); const open = t.filter((x) => x.title.startsWith('Weekly beauty') && x.status === 'todo');
    assert.equal(open.length, 1); assert.equal(open[0].due_date, '2027-01-19');
  });

  /* ------------------------------------------------------------- routine */
  await step('routine: anchors, check-off, scores, mode switch keeps history', async () => {
    await go(page, 'routine');
    assert.match(await page.locator('main').innerText(), /When I wake up/); assert.match(await page.locator('main').innerText(), /When I eat lunch/);
    await page.locator('.item .check').first().click(); await page.waitForTimeout(80);
    const before = await page.evaluate(() => window.__bhos.get('routineChecks').length); assert.equal(before, 1);
    await page.click('.card .chip:has-text("Survival")'); await page.waitForTimeout(80);
    assert.match(await page.locator('main').innerText(), /Basic hygiene/);
    await page.click('.card .chip:has-text("Standard")'); await page.waitForTimeout(80);
    assert.equal(await page.evaluate(() => window.__bhos.get('routineChecks').length), 1, 'history survives mode changes');
    assert.equal(await page.locator('.item.done').count(), 1);
  });
  await step('a protected day has no score and shrinks the week\'s targets', async () => {
    const wk = () => page.evaluate(() => { const a = window.__bhos; const c = a.cycle(); return a.weekExec(c, 2).rows.find((r) => r.tactic.title === 'Solar work hours').effTarget; });
    const t0 = await wk(); assert.equal(t0, 20);
    await page.click('.card .chip:has-text("Rest day")'); await page.waitForTimeout(80);
    assert.ok(Math.abs((await wk()) - 20 * 6 / 7) < 1e-9);
    assert.match(await page.locator('main').innerText(), /protected day/i);
    await go(page, 'today'); assert.match(await page.locator('.ring.protected').first().innerText(), /rest day/i);
    await go(page, 'routine'); await page.click('.card .chip:has-text("Rest day")');   // un-protect
    assert.equal(await wk(), 20);
  });

  /* ------------------------------------------------------------ plan / 12wy */
  await step('logging lead indicators moves the weekly score; per-action cap holds', async () => {
    await go(page, 'today');
    const btn = page.locator('.card:has(h3:has-text("Solar prospecting")) button:has-text("+5")').first(); await btn.click(); await page.waitForTimeout(80);
    const s1 = await page.evaluate(() => window.__bhos.thisWeekExec().score); assert.ok(s1 > 0 && s1 < 20, `score ${s1}`);
    await page.evaluate(async () => { const a = window.__bhos; const t = a.get('tactics').find((x) => x.title.startsWith('Solar prospecting')); await a.logTactic(t, 500); });   // absurd overachievement
    const s2 = await page.evaluate(() => window.__bhos.thisWeekExec().score);
    const sixth = await page.evaluate(() => { const e = window.__bhos.thisWeekExec(); const w = e.rows.reduce((s, r) => s + r.weight, 0); return (2 / w) * 100; });
    assert.ok(Math.abs(s2 - sixth) < 1e-6, `capped contribution only: ${s2} vs ${sixth}`);
  });
  await step('Sunday CEO review: approving creates starred tasks planned for next Monday', async () => {
    await go(page, 'plan');
    await page.fill('textarea[aria-label^="Next week priorities"]', 'Book 3 solar appointments\nSend 25 brand pitches\nFind therapist shortlist');
    await page.click('button:has-text("Approve next week")'); await page.waitForTimeout(150);
    const t = (await state(page, 'tasks')).filter((x) => x.data && x.data.from_review === 2);
    assert.equal(t.length, 3); assert.ok(t.every((x) => x.priority === 1 && x.scheduled_date === '2027-01-18'));
  });
  await step('plans can be duplicated, edited and archived without touching history', async () => {
    await page.click('button:has-text("Duplicate")'); await page.fill('.sheet input[type=text]', 'Q2 2027: Expansion'); await page.click('.sheet button:has-text("Duplicate")'); await page.waitForTimeout(250);
    const r = await page.evaluate(() => { const a = window.__bhos; const [x, y] = a.get('cycles'); return { n: a.get('cycles').length, newStart: y.start_date, goals: a.get('goals').filter((g) => g.cycle_id === y.id).length, doneOld: a.get('milestones').filter((m) => m.cycle_id === y.id && m.done).length }; });
    assert.equal(r.n, 2); assert.equal(r.newStart, '2027-04-05'); assert.equal(r.goals, 10); assert.equal(r.doneOld, 0);
    assert.equal((await state(page, 'cycles'))[0].status, 'active');
  });

  /* ------------------------------------------------------------- calendar */
  await step('events: create, conflict warning requires approval, capacity requires approval', async () => {
    await go(page, 'calendar'); await page.click('button:has-text("+ Event")');
    await page.fill('.sheet input[type=text]', 'Solar block A'); await page.fill('.sheet input[type=time] >> nth=0', '09:00'); await page.fill('.sheet input[type=time] >> nth=1', '12:00'); await page.click('.sheet button:has-text("Add to calendar")'); await page.waitForTimeout(150);
    assert.equal((await state(page, 'events')).length, 1);
    await page.click('button:has-text("+ Event")'); await page.fill('.sheet input[type=text]', 'Overlapping call'); await page.selectOption('.sheet select >> nth=0', 'appointment'); await page.fill('.sheet input[type=time] >> nth=0', '11:00'); await page.fill('.sheet input[type=time] >> nth=1', '12:00'); await page.click('.sheet button:has-text("Add to calendar")');
    await page.waitForSelector('.sheet:has-text("Schedule conflict")'); assert.match(await page.locator('.sheet:has-text("Schedule conflict")').last().innerText(), /next free/);
    await page.click('.sheet button:has-text("Cancel")'); await page.waitForTimeout(80);
    assert.equal((await state(page, 'events')).length, 1, 'declining the conflict saves nothing');
  });
  await step('capacity: 20h solar budget is enforced with an approval gate', async () => {
    await page.evaluate(async () => { const a = window.__bhos; const z = (d, s, e) => ({ title: 'Solar ' + d, kind: 'block', area: 'solar', status: 'planned', all_day: false, location: null, notes: null, data: {}, start_at: `2027-01-${d}T${s}:00Z`, end_at: `2027-01-${d}T${e}:00Z` }); for (const [d, s, e] of [['11', '16', '24'], ['13', '16', '24']]) await a.save('events', z(d, s, e)); a.render(); });
    // a 5th hour tips Tuesday+Wednesday+first block over 20h: 3 + 8 + 8 = 19h -> add 2h more
    await page.click('button:has-text("+ Event")'); await page.fill('.sheet input[type=text]', 'Solar overflow'); await page.fill('.sheet input[type=time] >> nth=0', '14:00'); await page.fill('.sheet input[type=time] >> nth=1', '16:00'); await page.click('.sheet button:has-text("Add to calendar")');
    await page.waitForSelector('.sheet:has-text("Over your weekly capacity")'); assert.match(await page.locator('.sheet:has-text("Over your weekly capacity")').last().innerText(), /21h|against your 20h/);
    await page.click('.sheet button:has-text("Approve and schedule")'); await page.waitForTimeout(150);
    assert.equal((await state(page, 'events')).length, 4);
    assert.match(await page.locator('main').innerText(), /21 \/ 20h/);
  });
  await step('drag and drop moves a block to another day, keeping its duration', async () => {
    const id = (await state(page, 'events')).find((e) => e.title === 'Solar block A').id;
    const ev = page.locator(`[data-event="${id}"]`); const target = page.locator('.slot[data-day="2027-01-14"][data-hour="9"]');
    await ev.dragTo(target, { targetPosition: { x: 20, y: 4 } }); await page.waitForTimeout(250);
    const e = (await state(page, 'events')).find((x) => x.id === id);
    assert.equal(e.start_at, '2027-01-14T17:00:00.000Z'); assert.equal(new Date(e.end_at) - new Date(e.start_at), 3 * 3600e3);
  });
  await step('month, quarter and year views; tapping a day opens its history', async () => {
    for (const v of ['Month', 'Quarter', 'Year']) { await page.click(`.tabs .chip:has-text("${v}")`); await page.waitForTimeout(80); }
    await page.click('.tabs .chip:has-text("Month")'); await page.click('.cal-cell[data-day="2027-01-12"]'); await page.waitForSelector('.sheet');
    const t = await page.locator('.sheet').innerText(); assert.match(t, /Tuesday, January 12, 2027/); assert.match(t, /routine completed/i); assert.match(t, /Call utility about SRA paperwork/);
    await page.click('.sheet button[aria-label="Close"]');
  });
  await step('timezone change moves what is displayed, not what happened', async () => {
    const before = await page.evaluate(() => { const e = window.__bhos.get('events')[0]; return e.start_at; });
    await page.evaluate(async () => { await window.__bhos.patchSettings({ timezone: 'Asia/Tokyo' }); window.__bhos.render(); });
    assert.equal(await page.evaluate(() => window.__bhos.get('events')[0].start_at), before);
    await page.evaluate(async () => { await window.__bhos.patchSettings({ timezone: 'America/Los_Angeles' }); window.__bhos.render(); });
  });

  /* ------------------------------------------------------------- wellness */
  await step('wellness: log a workout from a portable template; counts toward the week and quarter', async () => {
    await go(page, 'wellness'); await page.click('.tabs .chip:has-text("Workouts")'); await page.click('button:has-text("Log a workout")');
    await page.selectOption('.sheet select >> nth=0', { index: 5 }).catch(() => {}); await page.fill('.sheet input[type=text] >> nth=0', 'Portable: hotel room');
    await page.click('.sheet button:has-text("+ Exercise")'); await page.locator('.sheet input[aria-label="Exercise name"]').last().fill('Split squat'); await page.locator('.sheet input[aria-label="Set 1 reps"]').last().fill('10'); await page.locator('.sheet input[aria-label="Set 1 weight"]').last().fill('25');
    await page.click('.sheet button:has-text("Log workout")'); await page.waitForTimeout(150);
    const w = (await state(page, 'workouts'))[0]; assert.equal(w.exercises.at(-1).sets[0].weight, 25);
    assert.match(await page.locator('main').innerText(), /1 of 3/);
    const prog = await page.evaluate(() => { const a = window.__bhos; const c = a.cycle(); const g = a.get('goals').find((x) => x.source === 'workouts'); return a.goalProgress(g).current; }); assert.equal(prog, 1);
  });
  await step('meals: three eaten counts the day; recovery does not count as a workout', async () => {
    await page.click('.tabs .chip:has-text("Daily log")');
    for (let i = 0; i < 3; i++) await page.locator('.card:has(h3:has-text("Meals")) .check').nth(i).click();
    await page.waitForTimeout(100); assert.match(await page.locator('main').innerText(), /All three meals/);
    await page.evaluate(async () => { await window.__bhos.save('workouts', { log_date: '2027-01-12', kind: 'recovery', title: 'Stretch', duration_min: 20, exercises: [], notes: null, data: {}, template_id: null }); });
    assert.equal(await page.evaluate(() => { const a = window.__bhos; return a.goalProgress(a.get('goals').find((x) => x.source === 'workouts')).current; }), 1);
    assert.equal(await page.evaluate(() => { const a = window.__bhos; return a.goalProgress(a.get('goals').find((x) => x.source === 'meals')).current; }), 1);
  });
  await step('private wellness: therapy scheduling and care inventory', async () => {
    await page.click('.tabs .chip:has-text("Care and therapy")'); await page.click('button:has-text("+ Add")'); await page.fill('.sheet input[type=text]', 'Retinol serum'); await page.click('.sheet button:has-text("Save")'); await page.waitForTimeout(100);
    await page.click('button[aria-label^="Retinol serum"]'); assert.equal((await state(page, 'careItems'))[0].status, 'low');
    await page.click('button:has-text("+ Schedule")'); await page.fill('.sheet input[type=text] >> nth=0', 'Intake call'); await page.click('.sheet button:has-text("Add to calendar")'); await page.waitForTimeout(150);
    assert.equal((await state(page, 'events')).filter((e) => e.kind === 'therapy').length, 1);
  });

  /* ---------------------------------------------------------------- money */
  await step('money: CSV import is previewed, deduped on re-import, and does not move balances', async () => {
    await go(page, 'money/accounts');
    const csv = 'Date,Description,Amount\n01/05/2027,COFFEE SHOP #12,-4.50\n01/05/2027,COFFEE SHOP #98,-4.50\n01/06/2027,PAYCHECK,1200.00\nnot a date,BAD,1\n';
    const fileName = path.join(require('os').tmpdir(), 'bhos-test.csv'); require('fs').writeFileSync(fileName, csv);
    for (let round = 1; round <= 2; round++) {
      await page.click('button:has-text("Import CSV")'); await page.setInputFiles('.sheet input[type=file]', fileName); await page.waitForTimeout(200);
      const t = await page.locator('.sheet').innerText();
      if (round === 1) { assert.match(t, /3 rows read. 3 new, 0 already/); assert.match(t, /Row 5 skipped/); await page.click('.sheet button:has-text("Import 3")'); await page.waitForTimeout(150); }
      else { assert.match(t, /3 rows read. 0 new, 3 already imported/); await page.click('.sheet button[aria-label="Close"]'); }
    }
    assert.equal((await state(page, 'transactions')).length, 3); assert.equal(await page.evaluate(() => window.__bhos.get('accounts')[0].balance), 100);
  });
  await step('money: bills feed the 7- and 30-day totals on Today; watchdog flags a duplicate', async () => {
    await page.evaluate(async () => { const a = window.__bhos; await a.save('recurring', { name: 'Phone', kind: 'bill', amount: 55, cadence: 'monthly', next_due: '2027-01-14', account_id: null, autopay: false, status: 'active', category: null, is_business: false, data: {} });
      await a.save('transactions', { account_id: null, txn_date: '2027-01-10', amount: -12.99, description: 'STREAMCO', category: 'subscriptions', is_business: false, is_discretionary: false, source: 'manual', dedupe_hash: null, data: {} });
      await a.save('transactions', { account_id: null, txn_date: '2027-01-11', amount: -12.99, description: 'STREAMCO', category: 'subscriptions', is_business: false, is_discretionary: false, source: 'manual', dedupe_hash: null, data: {} }); });
    await go(page, 'today'); assert.match(await page.locator('.stat:has-text("Bills due")').innerText(), /\$55/);
    await go(page, 'money'); assert.match(await page.locator('main').innerText(), /Possible duplicate charge: STREAMCO/); assert.match(await page.locator('main').innerText(), /Phone .* is due/);
  });
  await step('revenue: a deal advancing through stages is never double counted; goals read the right measure', async () => {
    await go(page, 'money/revenue'); await page.click('button:has-text("+ New deal")');
    await page.fill('.sheet input[type=text] >> nth=0', 'Solar: J. Rivera'); await page.fill('.sheet input[type=number] >> nth=0', '6000'); await page.click('.sheet button:has-text("Save")'); await page.waitForTimeout(120);
    const read = () => page.evaluate(() => { const r = window.__bhos.derived().revenue.solar; return [r.projected, r.signed, r.earned, r.received]; });
    assert.deepEqual(await read(), [6000, 0, 0, 0]);
    for (const [stage, want] of [['signed', [6000, 6000, 0, 0]], ['earned', [0, 6000, 6000, 0]], ['received', [0, 6000, 6000, 6000]]]) {
      await page.click('button:has-text("Edit") >> nth=-1'); await page.selectOption('.sheet select >> nth=1', stage); await page.click('.sheet button:has-text("Save")'); await page.waitForTimeout(120); assert.deepEqual(await read(), want, stage);
    }
    await go(page, 'plan'); assert.match(await page.locator('main').innerText(), /\$6,000 of \$100,000/);
  });
  await step('housing readiness: blank until a rent is entered, then real numbers', async () => {
    await go(page, 'money/housing'); assert.match(await page.locator('main').innerText(), /Enter a target monthly rent/);
    await page.fill('label:has-text("Target monthly rent") input', '1500'); await page.fill('label:has-text("Furniture and basics") input', '400'); await page.fill('label:has-text("Verified monthly income") input', '5000'); await page.click('button:has-text("Save and recalculate")'); await page.waitForTimeout(150);
    const t = await page.locator('main').innerText(); assert.match(t, /needed \(move-in \+ reserve\)/i); assert.match(t, /\$4,900/); assert.match(t, /move-in \$3,400 \+ reserve \$1,500/i);   // 1500 deposit + 1500 first month + 400 basics; reserve = 1 month of rent
    assert.match(t, /Income check: .* means \$4,500\/month/); assert.match(t, /That clears it/);
  });
  await step('72-hour wishlist: waits, then asks for a decision', async () => {
    await go(page, 'money/wishlist'); await page.click('button:has-text("+ Add item")'); await page.fill('.sheet input[type=text]', 'Lip set'); await page.fill('.sheet input[type=number]', '38'); await page.click('.sheet button:has-text("Start the 72 hours")'); await page.waitForTimeout(120);
    assert.match(await page.locator('main').innerText(), /Wait 72 more hour/);
    await page.evaluate(() => { window.__bhos.nowOverride = '2027-01-16T00:00:00Z'; window.__bhos.render(); });
    await page.click('button:has-text("Let it go")'); await page.waitForTimeout(100); assert.match(await page.locator('main').innerText(), /\$38 kept by letting go/);
    await page.evaluate(() => { window.__bhos.nowOverride = '2027-01-12T18:00:00Z'; });
  });
  await step('weekly financial report is generated from real records', async () => {
    await go(page, 'money/report'); const t = await page.locator('pre').innerText(); assert.match(t, /WEEKLY FINANCIAL REPORT/); assert.match(t, /Revenue \(kept separate\)/); assert.ok(!/journal/i.test(t));
  });

  /* ----------------------------------------------------- journal and privacy */
  await step('journal saves privately, ticks the routine, and is never searchable', async () => {
    await go(page, 'journal'); await page.click('.tabs .chip:has-text("Evening reflection")'); await page.click('button:has-text("Start: Evening reflection")');
    await page.locator('.sheet textarea').first().fill('Avoiding the utility callback.'); await page.click('.sheet button:has-text("Save")'); await page.waitForTimeout(150);
    assert.equal((await state(page, 'journal')).length, 1);
    assert.equal(await page.evaluate(() => { const a = window.__bhos; const it = a.routineFor('standard').find((i) => i.key === 'journal_pm'); return a.isChecked(it.id, a.today()); }), true);
    await page.fill('.top input[type=search]', 'utility'); await page.waitForTimeout(100);
    const hits = await page.locator('.results a').allInnerTexts(); assert.ok(hits.some((h) => /Call utility/.test(h)), 'task found'); assert.ok(!hits.some((h) => /Avoiding/.test(h)), 'journal text never surfaces');
    await page.fill('.top input[type=search]', '');
  });

  /* ---------------------------------------------------------- inbox + search */
  await step('inbox: an idea stays in the vault; a contact becomes a follow-up task on request', async () => {
    await go(page, 'inbox'); await page.click('button:has-text("Keep in vault")'); await page.waitForTimeout(80);
    assert.match(await page.locator('.card:has(h3:has-text("Idea vault"))').innerText(), /Voice-note journal prompts/);
    await page.click('.fab'); await page.click('.sheet .chip:has-text("Contact")'); await page.fill('.sheet textarea', 'Maya at GlowCo, met at expo'); await page.click('.sheet button:has-text("Save")'); await page.waitForTimeout(120);
    await page.click('button:has-text("Make a task")'); await page.waitForTimeout(120);
    assert.ok((await state(page, 'tasks')).some((t) => t.title === 'Follow up: Maya at GlowCo, met at expo'));
  });

  /* -------------------------------------------------- persistence + settings */
  await step('everything survives a reload', async () => {
    const before = await page.evaluate(() => ['tasks', 'events', 'workouts', 'transactions', 'deals', 'journal'].map((k) => window.__bhos.get(k).length));
    const storage = await ctx.storageState(); const p2 = await open({ storageState: storage });
    const after = await p2.page.evaluate(() => ['tasks', 'events', 'workouts', 'transactions', 'deals', 'journal'].map((k) => window.__bhos.get(k).length));
    assert.deepEqual(after, before); await p2.ctx.close();
  });
  await step('settings are editable and applied (timezone, weekly goal, capacity)', async () => {
    await go(page, 'settings'); await page.selectOption('label:has-text("Timezone") select', 'America/New_York'); await page.fill('label:has-text("Weekly execution goal") input', '90'); await page.fill('label:has-text("Solar (hours/week)") input', '18'); await page.click('button:has-text("Save settings")'); await page.waitForTimeout(150);
    const s = await page.evaluate(() => window.__bhos.settings()); assert.equal(s.timezone, 'America/New_York'); assert.equal(s.weekly_execution_goal, 90); assert.equal(s.capacity.solar, 18); assert.equal(s.weekly_work_hours, 33);
    assert.match(await page.locator('main').innerText(), /Added recurring cost today: \$0/); assert.match(await page.locator('main').innerText(), /Not connected/i);
    await page.evaluate(async () => { await window.__bhos.patchSettings({ timezone: 'America/Los_Angeles', weekly_execution_goal: 85, capacity: { solar: 20, brand: 10, fthr: 5 } }); });
  });
  await step('export includes every table; erase removes everything and the plan is re-seeded fresh', async () => {
    await go(page, 'settings');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('button:has-text("Export everything")')]);
    const json = JSON.parse(require('fs').readFileSync(await dl.path(), 'utf8')); assert.equal(Object.keys(json.tables).length, 22); assert.ok(json.tables.os_journal.length === 1 && json.tables.os_tasks.length > 3);
    await page.click('button:has-text("Erase all OS data")'); await page.fill('.sheet input[aria-label="Type ERASE"]', 'ERASE'); await Promise.all([page.waitForNavigation(), page.click('.sheet button:has-text("Erase all Becoming Her OS data")')]);
    await page.waitForFunction(() => window.__ready); const n = await page.evaluate(() => ({ tasks: window.__bhos.get('tasks').length, journal: window.__bhos.get('journal').length, goals: window.__bhos.get('goals').length }));
    assert.deepEqual(n, { tasks: 0, journal: 0, goals: 10 });
  });
  await ctx.close().catch(() => {}); cleanup = async () => {};

  /* ------------------------------------------------- pre-season and mobile */
  await step('before the cycle starts it counts down instead of scoring', async () => {
    const p = await open({ now: '2026-12-07T18:00:00Z' }); const body = await p.page.locator('.page-head').innerText();
    assert.match(body, /Starts in 28 days/); assert.match(await p.page.locator('main').innerText(), /Weekly scoring begins when the cycle starts/); await go(p.page, 'plan'); assert.match(await p.page.locator('main').innerText(), /Starts in 28 days|first review is Sunday/); await p.ctx.close();
  });
  await step('phone: bottom nav, FAB, no sideways scrolling on any screen, every control named', async () => {
    const p = await open({ viewport: { width: 390, height: 844 } });
    assert.equal(await p.page.locator('.bottom').isVisible(), true); assert.equal(await p.page.locator('.side').isVisible(), false); assert.equal(await p.page.locator('.fab').isVisible(), true);
    for (const r of ['today', 'routine', 'plan', 'tasks', 'calendar', 'wellness', 'money', 'money/accounts', 'money/bills', 'money/revenue', 'money/housing', 'money/wishlist', 'journal', 'inbox', 'settings']) {
      await go(p.page, r); await p.page.waitForTimeout(450);
      const o = await p.page.evaluate(() => { const els = [...document.querySelectorAll('main *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.scroll-x')); return { overflow: document.documentElement.scrollWidth - innerWidth, wide: els.slice(0, 3).map((e) => e.tagName + '.' + e.className) }; });
      assert.ok(o.overflow <= 1, `${r} scrolls sideways by ${o.overflow}px: ${o.wide}`);
      const unnamed = await p.page.evaluate(() => [...document.querySelectorAll('button, a[href], input, select, textarea')].filter((e) => { if (e.type === 'hidden') return false; const name = (e.getAttribute('aria-label') || e.innerText || e.value || e.placeholder || '').trim() || (e.labels && e.labels.length ? 'x' : ''); return !name; }).map((e) => e.outerHTML.slice(0, 80)));
      assert.deepEqual(unnamed, [], `${r} has unnamed controls`);
    }
    await p.page.click('.bottom button[aria-label="More"]'); assert.match(await p.page.locator('.sheet').innerText(), /Money/); await p.ctx.close();
  });
  await step('night sky and reduced motion apply', async () => {
    const p = await open({ now: '2027-01-12T05:00:00Z' }); assert.equal(await p.page.evaluate(() => document.body.dataset.sky), 'night');   // 9 PM in LA
    await p.page.evaluate(async () => { await window.__bhos.patchSettings({ reduce_motion: 'reduce' }); window.__bhos.render(); }); assert.equal(await p.page.evaluate(() => document.body.dataset.motion), 'reduce');
    const m = await browser.newContext({ reducedMotion: 'reduce' }); const pg = await m.newPage(); await pg.goto(`${BASE}${port}/os/?local=1&now=${NOW}`); await pg.waitForFunction(() => window.__ready);
    assert.equal(await pg.evaluate(() => getComputedStyle(document.querySelector('.sky .cloud')).animationName), 'none'); await m.close(); await p.ctx.close();
  });

  await step('no console errors anywhere', async () => { assert.deepEqual(errors, []); });
  await browser.close(); server.close();
  console.log(`\n${passed} passed, ${failures.length} failed`);
  if (failures.length) { console.log('\n' + failures.map((f) => 'FAIL ' + f).join('\n\n')); process.exit(1); }
})();
