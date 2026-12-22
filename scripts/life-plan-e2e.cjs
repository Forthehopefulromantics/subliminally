/* Evidence Bank + Mandala in a real browser, phone and desktop, with the Supabase
   client mocked (scripts/fixtures/mock-supabase.js).
   Serve the repo first:  python3 -m http.server 8123
   Run:  SHOTS=/some/dir node scripts/life-plan-e2e.cjs
   Needs Playwright (PLAYWRIGHT_MODULE=/path/to/playwright if not global). */
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('fs'); const assert = require('assert/strict');
const BASE = process.env.BASE || 'http://localhost:8123';
const MOCK = fs.readFileSync(__dirname + '/fixtures/mock-supabase.js', 'utf8');
const SHOTS = process.env.SHOTS || require('os').tmpdir();
fs.mkdirSync(SHOTS, { recursive: true });
const ok = (n, s) => console.log(`✔ ${n}. ${s}`);
let n = 0;

async function newPage(browser, { tier, mobile, seed }) {
  const ctx = await browser.newContext(mobile
    ? { ...devices['iPhone 13'], deviceScaleFactor: 2, acceptDownloads: true }
    : { viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1, acceptDownloads: true });
  await ctx.route('**/*', route => {
    const url = route.request().url();
    if (url.includes('supabase-js')) return route.fulfill({ contentType: 'application/javascript', body: MOCK });
    if (url.startsWith(BASE + '/api/')) return route.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
    if (url.startsWith(BASE)) return route.continue();
    return route.abort();
  });
  const page = await ctx.newPage(); page.setDefaultTimeout(20000);
  page.errors = []; page.on('pageerror', e => page.errors.push(e.message)); page.on('dialog', d => d.accept('Money & Freedom'));
  await page.addInitScript(({ tier, seed }) => {
    if (window !== window.top || localStorage.getItem('mockdb')) return;
    const tables = { profiles: [{ id: 'user-1', onboarding_completed: true, display_name: 'Tester' }],
      subscribers: tier === 'ritual' ? [{ user_id: 'user-1', tier: 'ritual', status: 'active' }] : [] };
    Object.assign(tables, seed || {});
    localStorage.setItem('mockdb', JSON.stringify({ tables, storage: {} }));
  }, { tier, seed });
  await page.goto(BASE + '/');
  await page.waitForFunction(() => document.body.getAttribute('data-auth') === 'in');
  await page.waitForTimeout(500);
  return page;
}
const view = p => p.evaluate(() => document.body.getAttribute('data-view'));
const rows = (p, t) => p.evaluate(t => (JSON.parse(localStorage.getItem('mockdb')).tables[t] || []), t);
const noHScroll = p => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

(async () => {
  const browser = await chromium.launch();
  const SEED = { evidence_entries: [
    { id: 'e1', user_id: 'user-1', title: 'Gave the difficult talk with my manager', description: 'I rehearsed it twice and said every word.', occurred_on: '2026-09-20', category: 'capability', tags: ['courage', 'work'], withdraw_count: 0 },
    { id: 'e2', user_id: 'user-1', title: '30 mornings in a row', description: 'Up before the alarm, every day.', occurred_on: '2026-10-30', category: 'growth', tags: ['consistency'], withdraw_count: 0 } ] };

  for (const mobile of [true, false]) {
    const tag = mobile ? 'phone' : 'desktop';

    /* ---------- a FREE account: both pages are locked, nothing is writable ---------- */
    {
      const p = await newPage(browser, { tier: 'none', mobile });
      await p.evaluate(() => showEvidencePage());
      await p.waitForSelector('#evidenceUpgrade', { state: 'visible' });
      assert.equal(await view(p), 'evidence');
      assert.equal(await p.isVisible('#evidencePanel'), false, 'free: no Evidence Bank panel');
      assert.match(await p.textContent('#evidenceUpgradeText'), /Ritual/);
      assert.match(await p.textContent('#evidenceUpgradeText'), /\$14\.99/, 'price comes off the plan catalog');
      await p.screenshot({ path: `${SHOTS}/${tag}-1-evidence-free-locked.png` });
      await p.click('#evidenceUpgrade .btn-primary');
      await p.waitForSelector('#upgradeOverlay.open');
      assert.match(await p.textContent('#upgradeModalTitle'), /proof/i);
      await p.screenshot({ path: `${SHOTS}/${tag}-2-evidence-upgrade-modal.png` });
      await p.evaluate(() => closeUpgradeModal('test'));
      await p.evaluate(() => showMandalaPage());
      await p.waitForSelector('#mandalaUpgrade', { state: 'visible' });
      assert.equal(await p.isVisible('#mandalaPanel'), false, 'free: no Mandala panel');
      await p.screenshot({ path: `${SHOTS}/${tag}-3-mandala-free-locked.png` });
      /* even calling the write paths directly is stopped client-side (the database is the real wall) */
      await p.evaluate(async () => { await startMandalaPlan(); });
      await p.waitForSelector('#upgradeOverlay.open');
      assert.equal((await rows(p, 'mandala_plans')).length, 0, 'free: no plan row written');
      assert.deepEqual(p.errors, [], 'no page errors (free) ' + tag);
      ok(++n, `${tag}: free account sees both locked, with the upgrade path, and writes nothing`);
      await p.context().close();
    }

    /* ---------- a RITUAL account ---------- */
    const p = await newPage(browser, { tier: 'ritual', mobile, seed: SEED });
    // today page + entry points
    assert.equal(await view(p), 'today');
    assert.ok(await p.isVisible('.today-links button:has-text("Evidence Bank")'));
    assert.ok(await p.isVisible('.today-links button:has-text("Life Plan")'));
    await p.screenshot({ path: `${SHOTS}/${tag}-4-today-with-new-links.png`, fullPage: true });
    await p.click('.today-links button:has-text("Evidence Bank")');
    await p.waitForSelector('#evTitle');
    assert.equal(await p.isVisible('#evidenceUpgrade'), false);
    assert.match(await p.textContent('#evidenceCount'), /2 pieces/);
    await p.screenshot({ path: `${SHOTS}/${tag}-5-evidence-deposit.png`, fullPage: true });

    // deposit
    await p.fill('#evTitle', 'Finished my first 10k'); await p.fill('#evDesc', 'Hurt at km 7. Kept going.');
    await p.selectOption('#evCategory', 'accomplishment'); await p.fill('#evTags', 'Running, Courage');
    await p.click('#evSubmit'); await p.waitForFunction(() => /Deposited/.test(document.getElementById('evMsg').textContent));
    let r = await rows(p, 'evidence_entries'); assert.equal(r.length, 3);
    assert.deepEqual(r.find(x => x.title === 'Finished my first 10k').tags, ['running', 'courage']);
    assert.equal(r.find(x => x.title === 'Finished my first 10k').user_id, 'user-1');
    // validation
    await p.fill('#evTitle', ''); await p.click('#evSubmit');
    assert.match(await p.textContent('#evMsg'), /short title/); assert.equal((await rows(p, 'evidence_entries')).length, 3);
    // photo is validated
    await p.setInputFiles('#evPhoto', { name: 'x.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') });
    await p.fill('#evTitle', 'With bad file'); await p.click('#evSubmit');
    assert.match(await p.textContent('#evMsg'), /JPG, PNG/); assert.equal((await rows(p, 'evidence_entries')).length, 3);
    // photo upload works
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    await p.setInputFiles('#evPhoto', { name: 'proof.png', mimeType: 'image/png', buffer: png });
    await p.fill('#evTitle', 'Screenshot of the offer email'); await p.click('#evSubmit');
    await p.waitForFunction(() => /Deposited/.test(document.getElementById('evMsg').textContent));
    r = await rows(p, 'evidence_entries'); const withPhoto = r.find(x => x.title === 'Screenshot of the offer email');
    assert.match(withPhoto.photo_path, /^user-1\/.+\.png$/, 'photo stored in the person\'s own folder');
    ok(++n, `${tag}: Ritual deposit (validated, tagged, photo in own folder)`);

    // withdraw
    await p.click('#evidencePanel .journal-tabs button[data-evtab="withdraw"]');
    await p.fill('#evAsk', 'Show me evidence that I can do hard things'); await p.click('.ev-ask .candlebtn');
    await p.waitForSelector('#evWithdrawOut .ev-card');
    assert.match(await p.textContent('#evWithdrawOut'), /difficult talk/);
    assert.match(await p.textContent('#evWithdrawOut'), /Nothing is added or changed/);
    await p.screenshot({ path: `${SHOTS}/${tag}-6-evidence-withdraw.png`, fullPage: true });
    await p.waitForTimeout(300);
    const e1 = (await rows(p, 'evidence_entries')).find(x => x.id === 'e1');
    assert.equal(e1.withdraw_count, 1, 'withdrawing counts a view'); assert.ok(e1.last_withdrawn_at);
    assert.equal((await rows(p, 'evidence_entries')).length, 4, 'withdrawing deleted nothing');
    await p.fill('#evAsk', 'qwertyzzz'); await p.press('#evAsk', 'Enter');
    assert.match(await p.textContent('#evWithdrawOut'), /Nothing matched/);
    await p.click('.ev-chip-random'); await p.waitForSelector('.ev-card-big');
    assert.equal((await rows(p, 'evidence_entries')).length, 4, 'random withdraw deleted nothing');
    ok(++n, `${tag}: withdraw by phrase, no-match state, random; nothing deleted`);

    // all / filter / edit / delete
    await p.click('#evidencePanel .journal-tabs button[data-evtab="all"]');
    await p.waitForSelector('#evAllList .ev-card');
    assert.equal(await p.locator('#evAllList .ev-card').count(), 4);
    await p.fill('#evSearch', 'mornings'); assert.equal(await p.locator('#evAllList .ev-card').count(), 1);
    await p.fill('#evSearch', ''); await p.selectOption('#evCatFilter', 'growth'); assert.equal(await p.locator('#evAllList .ev-card').count(), 1);
    await p.selectOption('#evCatFilter', 'all');
    await p.screenshot({ path: `${SHOTS}/${tag}-7-evidence-all.png`, fullPage: true });
    await p.locator('.ev-card[data-id="e2"] button:has-text("Edit")').click();
    await p.waitForSelector('#evTitle'); assert.equal(await p.inputValue('#evTitle'), '30 mornings in a row');
    await p.fill('#evTitle', '31 mornings in a row'); await p.click('#evSubmit');
    await p.waitForFunction(() => /Changes saved/.test(document.getElementById('evMsg').textContent));
    assert.equal((await rows(p, 'evidence_entries')).find(x => x.id === 'e2').title, '31 mornings in a row');
    await p.click('#evidencePanel .journal-tabs button[data-evtab="all"]');
    await p.locator('.ev-card[data-id="e2"] button:has-text("Delete")').click();
    await p.waitForFunction(() => !(document.querySelector('#evAllList .ev-card[data-id="e2"]')));
    assert.equal((await rows(p, 'evidence_entries')).length, 3);
    /* a deleted entry must not linger anywhere on the page, e.g. in the Withdraw results */
    assert.equal(await p.locator('.ev-card[data-id="e2"]').count(), 0, 'deleted evidence is gone from every tab');
    assert.ok(await noHScroll(p), 'no sideways scroll ' + tag);
    ok(++n, `${tag}: search, filter, edit, delete`);

    // mandala
    await p.evaluate(() => showMandalaPage()); await p.waitForSelector('#mdStartVision');
    await p.screenshot({ path: `${SHOTS}/${tag}-8-mandala-start.png`, fullPage: true });
    await p.fill('#mdStartVision', 'I am a calm, capable person who builds a life on purpose.');
    await p.click('.md-start .candlebtn'); await p.waitForSelector('.md-grid');
    assert.equal(await p.locator('.md-cat').count(), 8); assert.equal(await p.locator('.md-center').count(), 1);
    assert.equal((await rows(p, 'mandala_nodes')).filter(x => x.kind === 'category').length, 8);
    await p.screenshot({ path: `${SHOTS}/${tag}-9-mandala-overview.png`, fullPage: true });
    await p.locator('.md-cat').nth(2).click(); await p.waitForSelector('.md-act');
    assert.equal(await p.locator('.md-act').count(), 8);
    await p.locator('.md-act').first().click(); await p.fill('#mdTitle', 'Open a high-yield savings account');
    await p.fill('#mdDue', '2026-12-31'); await p.click('.md-editor .candlebtn[type="submit"]');
    await p.waitForSelector('.md-act:not(.md-empty)');
    await p.locator('.md-act').nth(1).click(); await p.fill('#mdTitle', 'Automate $200 a month'); await p.click('.md-editor .candlebtn[type="submit"]');
    await p.locator('.md-act').first().click(); await p.check('#mdDone'); await p.click('.md-editor .candlebtn[type="submit"]');
    await p.waitForSelector('.md-done');
    assert.match(await p.textContent('.md-center-cat'), /1\/2 done/);
    await p.fill('#mdTitle', '').catch(() => {});
    await p.screenshot({ path: `${SHOTS}/${tag}-10-mandala-category.png`, fullPage: true });
    await p.locator('.md-act').first().click(); await p.click('button:has-text("Add evidence")');
    await p.waitForSelector('#evGoal'); assert.match(await p.locator('#evGoal option:checked').textContent(), /Open a high-yield/, 'deposit is pre-linked to the step');
    await p.evaluate(() => showMandalaPage()); await p.waitForSelector('.md-cat');
    assert.match(await p.textContent('.md-summary'), /1 of 2 steps done/);
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('button:has-text("Export (JSON)")')]);
    const exported = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
    assert.equal(exported.categories.length, 8); assert.equal(exported.progress.done, 1); assert.ok(!JSON.stringify(exported).includes('user-1'));
    assert.ok(await noHScroll(p), 'no sideways scroll on the plan ' + tag);
    ok(++n, `${tag}: Mandala start, 8 categories, 3x3 steps, progress, deadline, link to evidence, JSON export`);

    // a Ritual member that lapses can still read/delete/export but not edit
    await p.evaluate(() => { const db = JSON.parse(localStorage.getItem('mockdb')); db.tables.subscribers = []; localStorage.setItem('mockdb', JSON.stringify(db)); });
    await p.reload(); await p.waitForFunction(() => document.body.getAttribute('data-auth') === 'in'); await p.waitForTimeout(500);
    await p.evaluate(() => showEvidencePage()); await p.waitForSelector('#evidenceUpgrade', { state: 'visible' });
    assert.equal((await rows(p, 'evidence_entries')).length, 3, 'lapsing never deletes the bank');
    assert.equal((await rows(p, 'mandala_nodes')).length >= 10, true, 'nor the plan');
    ok(++n, `${tag}: after the plan lapses nothing is deleted and the pages lock again`);
    assert.deepEqual(p.errors, [], 'no page errors (ritual) ' + tag + ': ' + p.errors.join('|'));
    await p.context().close();
  }
  await browser.close();
  console.log('life-plan e2e: all passed. Screenshots in ' + SHOTS);
})().catch(e => { console.error(e); process.exit(1); });
