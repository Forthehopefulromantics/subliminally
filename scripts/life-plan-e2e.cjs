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
    assert.equal(await view(p), 'today');
    assert.ok(await p.isVisible('.today-links button:has-text("Evidence Bank")'));
    assert.ok(await p.isVisible('.today-links button:has-text("Life Plan")'));
    await p.click('.today-links button:has-text("Evidence Bank")');
    await p.waitForSelector('#plPig');
    assert.equal(await p.isVisible('#evidenceUpgrade'), false);
    assert.equal((await p.textContent('.pl-count b')).trim(), '2', 'the pig shows the real number of saved entries');
    assert.match(await p.textContent('#evBody'), /Deposit when you.re confident/);
    assert.match(await p.textContent('#evBody'), /Withdraw when you.re doubtful/);
    await p.screenshot({ path: `${SHOTS}/${tag}-5-evidence-home.png`, fullPage: true });

    // ---- deposit: ticket, validation, bank animation, real data
    await p.click('#evBody .pl-btn:has-text("Deposit")'); await p.waitForSelector('#evTitle');
    await p.fill('#evTitle', ''); await p.click('#evSubmit');
    assert.match(await p.textContent('#evFormMsg'), /short title/); assert.equal((await rows(p, 'evidence_entries')).length, 2, 'invalid deposit writes nothing');
    await p.setInputFiles('#evPhoto', { name: 'x.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') });
    await p.fill('#evTitle', 'With bad file'); await p.click('#evSubmit');
    assert.match(await p.textContent('#evFormMsg'), /JPG, PNG/); assert.equal((await rows(p, 'evidence_entries')).length, 2);
    await p.setInputFiles('#evPhoto', []);
    await p.fill('#evTitle', 'Finished my first 10k'); await p.fill('#evDesc', 'Hurt at km 7. Kept going.'); await p.fill('#evProves', 'I follow through when it hurts.');
    await p.selectOption('#evCategory', 'accomplishment'); await p.fill('#evTags', 'Running, Courage');
    await p.screenshot({ path: `${SHOTS}/${tag}-6-evidence-ticket.png`, fullPage: true });
    await p.click('#evSubmit'); await p.waitForSelector('#plBankedMsg');
    assert.match(await p.textContent('#plBankedMsg'), /Your evidence is safely banked/);
    assert.ok(await p.locator('.pl-banking .pl-ticket').count() === 1, 'the ticket is there to fold into the pig');
    await p.waitForTimeout(1300);
    assert.ok(await p.evaluate(() => document.getElementById('plPig').classList.contains('bounce')), 'the pig bounces');
    assert.equal((await p.textContent('.pl-count b')).trim(), '3');
    await p.screenshot({ path: `${SHOTS}/${tag}-7-evidence-banked.png`, fullPage: true });
    let r = await rows(p, 'evidence_entries'); assert.equal(r.length, 3);
    const tenK = r.find(x => x.title === 'Finished my first 10k');
    assert.deepEqual(tenK.tags, ['running', 'courage']); assert.equal(tenK.user_id, 'user-1'); assert.equal(tenK.proves, 'I follow through when it hurts.');
    // photo upload
    await p.click('#evBody .pl-btn:has-text("Deposit another")'); await p.waitForSelector('#evPhoto', { state: 'attached' });
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    await p.setInputFiles('#evPhoto', { name: 'proof.png', mimeType: 'image/png', buffer: png });
    await p.fill('#evTitle', 'Screenshot of the offer email'); await p.click('#evSubmit'); await p.waitForSelector('#plBankedMsg');
    const withPhoto = (await rows(p, 'evidence_entries')).find(x => x.title === 'Screenshot of the offer email');
    assert.match(withPhoto.photo_path, /^user-1\/.+\.png$/, 'photo stored in the person\'s own folder');
    // offline: the words stay, nothing is lost
    await p.click('#evBody .pl-btn:has-text("Deposit another")'); await p.waitForSelector('#evTitle');
    await p.fill('#evTitle', 'Written while offline');
    await p.context().setOffline(true); await p.click('#evSubmit');
    assert.match(await p.textContent('#evFormMsg'), /offline/i); assert.equal(await p.inputValue('#evTitle'), 'Written while offline');
    await p.context().setOffline(false);
    assert.equal((await rows(p, 'evidence_entries')).length, 4);
    ok(++n, `${tag}: bank home shows the real count; ticket deposit validates, banks with animation, keeps photo in own folder, survives offline`);

    // ---- withdraw: shake the bank
    await p.click('#evBody .pl-back'); await p.click('#evBody .pl-btn:has-text("Withdraw")'); await p.waitForSelector('#evShakeBtn');
    assert.ok(await p.locator('.pl-chip:has-text("Courage")').count() && await p.locator('.pl-chip:has-text("Growth")').count() && await p.locator('.pl-chip:has-text("Consistency")').count() && await p.locator('.pl-chip:has-text("Surprise me")').count());
    await p.screenshot({ path: `${SHOTS}/${tag}-8-evidence-withdraw.png`, fullPage: true });
    await p.fill('#evAsk', 'Show me evidence that I can do hard things'); await p.click('#evShakeBtn');
    await p.waitForFunction(() => document.getElementById('plPig').classList.contains('shake') || document.querySelector('.pl-paper'));
    await p.waitForSelector('.pl-paper');
    assert.match(await p.textContent('.pl-paper'), /difficult talk/);
    assert.match(await p.textContent('#evBody'), /Nothing was added or changed/);
    await p.screenshot({ path: `${SHOTS}/${tag}-9-evidence-reveal.png`, fullPage: true });
    await p.waitForTimeout(300);
    const e1 = (await rows(p, 'evidence_entries')).find(x => x.id === 'e1');
    assert.equal(e1.withdraw_count, 1, 'withdrawing counts a view'); assert.ok(e1.last_withdrawn_at);
    assert.equal((await rows(p, 'evidence_entries')).length, 4, 'withdrawing deleted nothing');
    const shownId = await p.getAttribute('.pl-paper', 'data-id');
    await p.click('.pl-fav'); await p.waitForFunction(id => JSON.parse(localStorage.getItem('mockdb')).tables.evidence_entries.find(e => e.id === id).is_favorite === true, shownId);
    assert.equal(await p.getAttribute('.pl-fav', 'aria-pressed'), 'true', 'favorite is shown in text and state, not colour alone');
    await p.click('#evBody .pl-btn:has-text("Withdraw another")'); await p.waitForSelector('.pl-paper');
    assert.ok((await rows(p, 'evidence_entries')).every(e => e.title), 'every revealed entry is a real, saved one');
    await p.click('#evBody .pl-btn:has-text("Keep this close")'); await p.waitForSelector('#plPig');
    await p.click('#evBody .pl-btn:has-text("Withdraw")'); await p.waitForSelector('#evAsk');
    await p.fill('#evAsk', 'qwertyzzz'); await p.press('#evAsk', 'Enter');
    await p.waitForFunction(() => /Nothing in your bank matched/.test(document.getElementById('evAskMsg').textContent));
    assert.equal(await p.locator('.pl-paper').count(), 0, 'no match means no made-up reminder');
    await p.click('.pl-chip:has-text("Surprise me")'); await p.click('#evShakeBtn'); await p.waitForSelector('.pl-paper');
    assert.equal((await rows(p, 'evidence_entries')).length, 4, 'random withdraw deleted nothing');
    await p.click('#evBody .pl-back'); await p.click('#evBody .pl-btn:has-text("Withdraw")'); await p.click('.pl-chip:has-text("Consistency")'); await p.click('#evShakeBtn'); await p.waitForSelector('.pl-paper');
    assert.match(await p.textContent('.pl-paper'), /mornings/, 'a category shortcut finds the matching real entry');
    ok(++n, `${tag}: shake reveals real entries only; shortcuts, Surprise me, favorite, another; no match invents nothing; nothing deleted`);

    // ---- all evidence: bankbook
    await p.click('#evBody .pl-back'); await p.click('#evBody .pl-btn:has-text("All evidence")'); await p.waitForSelector('#evAllList .ev-card');
    assert.equal(await p.locator('#evAllList .ev-card').count(), 4);
    await p.fill('#evSearch', 'mornings'); assert.equal(await p.locator('#evAllList .ev-card').count(), 1);
    await p.fill('#evSearch', 'follow through'); assert.equal(await p.locator('#evAllList .ev-card').count(), 1, 'what it proves is searchable');
    await p.fill('#evSearch', ''); await p.selectOption('#evCatFilter', 'growth'); assert.equal(await p.locator('#evAllList .ev-card').count(), 1);
    await p.selectOption('#evCatFilter', 'all');
    await p.screenshot({ path: `${SHOTS}/${tag}-10-evidence-bankbook.png`, fullPage: true });
    await p.locator('.ev-card[data-id="e2"] button:has-text("Edit")').click();
    await p.waitForSelector('#evTitle'); assert.equal(await p.inputValue('#evTitle'), '30 mornings in a row');
    await p.fill('#evTitle', '31 mornings in a row'); await p.click('#evSubmit');
    await p.waitForFunction(() => /Changes saved/.test(document.getElementById('evMsg').textContent));
    assert.equal((await rows(p, 'evidence_entries')).find(x => x.id === 'e2').title, '31 mornings in a row');
    await p.locator('.ev-card[data-id="e2"] button:has-text("Delete")').click();
    await p.waitForFunction(() => !(document.querySelector('#evAllList .ev-card[data-id="e2"]')));
    assert.equal((await rows(p, 'evidence_entries')).length, 3);
    assert.equal(await p.locator('.ev-card[data-id="e2"], .pl-paper[data-id="e2"]').count(), 0, 'deleted evidence is gone from every screen');
    assert.ok(await noHScroll(p), 'no sideways scroll ' + tag);
    ok(++n, `${tag}: bankbook search (incl. what it proves), filter, edit, delete`);

    // ---- mandala: seedling -> flower
    await p.evaluate(() => showMandalaPage()); await p.waitForSelector('#mdStartVision');
    assert.ok(await p.isVisible('.pl-seedling-svg'), 'a potted seedling');
    await p.screenshot({ path: `${SHOTS}/${tag}-11-mandala-seedling.png`, fullPage: true });
    await p.click('#mdPlantBtn'); assert.match(await p.textContent('#mdMsg'), /who you are becoming/i, 'a vision is needed'); assert.equal((await rows(p, 'mandala_plans')).length, 0);
    await p.fill('#mdStartVision', 'I am a calm, capable person who builds a life on purpose.');
    await p.click('#mdPlantBtn'); await p.waitForSelector('.pl-flower-svg');
    assert.equal(await p.locator('.pl-petal').count(), 8);
    assert.deepEqual(await p.locator('.pl-petal-name').allTextContents(), ['Self', 'Health', 'Love', 'Money', 'Career', 'Creativity', 'Home', 'Spirit']);
    assert.ok(await p.evaluate(() => !!document.querySelector('.pl-petal.pl-bloom')), 'the flower blooms after planting');
    assert.match(await p.textContent('.pl-center'), /calm, capable/);
    assert.equal((await rows(p, 'mandala_nodes')).filter(x => x.kind === 'category').length, 8);
    assert.ok(await noHScroll(p), 'no sideways scroll on the flower ' + tag);
    await p.waitForTimeout(1300);
    await p.screenshot({ path: `${SHOTS}/${tag}-12-mandala-flower.png`, fullPage: true });
    // keyboard: petals are focusable buttons
    await p.focus('.pl-petal[aria-label^="Money"]'); await p.keyboard.press('Enter'); await p.waitForSelector('.pl-leafcard');
    assert.match(await p.textContent('#mandalaBody .pl-title'), /Money/);
    for (const t of ['Open a high-yield savings account', 'Automate $200 a month']) { await p.fill('#mdNewStep', t); await p.press('#mdNewStep', 'Enter'); await p.waitForFunction(t => document.querySelector('.pl-steps')?.textContent.includes(t), t); }
    assert.equal(await p.locator('.pl-step').count(), 2);
    await p.click('.pl-step:first-child .pl-leaf');
    await p.waitForFunction(() => document.querySelector('.pl-step:first-child .pl-leaf').getAttribute('aria-checked') === 'true');
    assert.match(await p.textContent('.pl-cat-head'), /1 of 2 steps done/, 'progress is stated in words');
    // reorder
    await p.click('.pl-step:first-child .pl-reorder .pl-iconbtn:last-child');
    await p.waitForFunction(() => document.querySelector('.pl-step:first-child .pl-step-title').textContent.includes('Automate'));
    await p.click('.pl-step:first-child .pl-reorder .pl-iconbtn:last-child');   // and back
    await p.waitForFunction(() => document.querySelector('.pl-step:first-child .pl-step-title').textContent.includes('Open a high-yield'));
    // rename (the dialog handler answers 'Money & Freedom')
    await p.click('.pl-cat-head .pl-link'); await p.waitForFunction(() => /Money & Freedom/.test(document.querySelector('.pl-cat-head .pl-title').textContent));
    await p.screenshot({ path: `${SHOTS}/${tag}-13-mandala-category.png`, fullPage: true });
    // details + evidence link still work
    await p.click('.pl-step:first-child .pl-step-title'); await p.fill('#mdDue', '2026-12-31'); await p.click('.pl-editor button[type="submit"]');
    await p.waitForSelector('.pl-step-meta:has-text("by")');
    await p.click('.pl-step:first-child .pl-step-title'); await p.click('button:has-text("Add evidence")');
    await p.waitForSelector('#evGoal'); assert.match(await p.locator('#evGoal option:checked').textContent(), /Open a high-yield/, 'deposit is pre-linked to the step');
    await p.evaluate(() => showMandalaPage()); await p.waitForSelector('.pl-flower-svg');
    assert.match(await p.textContent('.pl-summary'), /1 of 2 steps done/);
    assert.match(await p.getAttribute('.pl-petal[aria-label^="Money"]', 'aria-label'), /1 of 2 steps done/, 'petal progress is in text for screen readers');
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('button:has-text("Export (JSON)")')]);
    const exported = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
    assert.equal(exported.categories.length, 8); assert.equal(exported.progress.done, 1); assert.ok(!JSON.stringify(exported).includes('user-1'));
    ok(++n, `${tag}: seedling to flower, 8 renameable petals, keyboard, add/tick/reorder steps, progress in words, link to evidence, export`);

    // ---- Add to Morning Routine
    const stepId = (await rows(p, 'mandala_nodes')).find(x => x.title === 'Open a high-yield savings account').id;
    await p.evaluate(() => openMandalaCategory(mNodes.find(n => n.kind === 'category' && /Money/.test(n.title)).id));
    await p.waitForSelector('.pl-leafcard');
    await p.click(`.pl-step[data-id="${stepId}"] .pl-step-actions .pl-link:first-child`); await p.waitForSelector('#plSheet');
    assert.match(await p.textContent('#plSheet'), /Add to morning routine/i);
    assert.match(await p.textContent('#plSheet .origin'), /Money & Freedom/, 'shows the life category');
    assert.match(await p.textContent('#plSheet'), /Open a high-yield savings account/, 'shows the original action');
    assert.equal(await p.getAttribute('input[name="plKind"][value="daily"]', 'checked') !== null, true, 'defaults to Daily');
    for (const l of ['Daily', 'Weekdays', 'Custom days', 'Once']) assert.ok(await p.locator(`#plSheet label:has-text("${l}")`).count());
    await p.screenshot({ path: `${SHOTS}/${tag}-14-routine-sheet.png` });
    await p.fill('#plTaskName', 'Check my savings'); await p.check('input[name="plKind"][value="weekdays"]');
    await p.click('#plSheetSave'); await p.waitForFunction(() => !document.getElementById('plSheet'));
    assert.match(await p.textContent('#mdMsg'), /A little step toward the life you.re creating/);
    let hab = (await rows(p, 'habits')).filter(h => h.mandala_node_id === stepId); assert.equal(hab.length, 1);
    assert.deepEqual(hab[0].days_of_week, [1, 2, 3, 4, 5]); assert.equal(hab[0].time_of_day, 'morning'); assert.equal(hab[0].name, 'Check my savings'); assert.equal(hab[0].user_id, 'user-1');
    assert.match(await p.textContent(`.pl-step[data-id="${stepId}"] .pl-linkbadge`), /In your Morning Routine · Weekdays/, 'the step shows it is linked');
    // duplicates: a linked step offers edit, never a second link
    await p.click(`.pl-step[data-id="${stepId}"] .pl-step-actions .pl-link:first-child`); await p.waitForSelector('#plSheet');
    assert.match(await p.textContent('#plSheet'), /Your morning routine step/); assert.equal(await p.locator('#plSheetSave:has-text("Save my routine step")').count(), 1);
    await p.evaluate(async id => { habitsCache = habitsCache.filter(h => h.mandala_node_id !== id); }, stepId);   // even if the task list were stale...
    await p.click('#plSheetSave');   // ...a second link is refused, with a reason, and nothing is written
    await p.waitForFunction(() => /already in your routine/.test(document.getElementById('plSheetMsg').textContent));
    assert.equal((await rows(p, 'habits')).filter(h => h.mandala_node_id === stepId && !h.archived).length, 1, 'still exactly one linked task');
    await p.click('#plSheet button:has-text("Not now")'); await p.waitForFunction(() => !document.getElementById('plSheet'));
    // edit the schedule: custom days
    await p.click(`.pl-step[data-id="${stepId}"] .pl-step-actions .pl-link:first-child`); await p.waitForSelector('#plSheet');
    await p.check('input[name="plKind"][value="custom"]'); await p.click('.pl-day[data-d="2"]'); await p.click('.pl-day[data-d="4"]');
    await p.click('#plSheetSave'); await p.waitForFunction(() => !document.getElementById('plSheet'));
    hab = (await rows(p, 'habits')).filter(h => h.mandala_node_id === stepId); assert.deepEqual(hab[0].days_of_week, [2, 4]);
    assert.match(await p.textContent(`.pl-step[data-id="${stepId}"] .pl-linkbadge`), /Tue, Thu/);
    // unlink keeps both the task and the step
    await p.click(`.pl-step[data-id="${stepId}"] .pl-step-actions .pl-link:first-child`); await p.waitForSelector('#plSheet');
    await p.click('#plSheet button:has-text("Unlink from my Mandala")'); await p.waitForFunction(() => !document.getElementById('plSheet'));
    assert.equal((await rows(p, 'habits')).find(h => h.id === hab[0].id).mandala_node_id, null); assert.ok((await rows(p, 'habits')).find(h => h.id === hab[0].id), 'the routine task stays');
    assert.ok((await rows(p, 'mandala_nodes')).find(x => x.id === stepId), 'the Mandala step stays');
    assert.equal(await p.locator(`.pl-step[data-id="${stepId}"] .pl-linkbadge`).count(), 0);
    ok(++n, `${tag}: bottom sheet (origin, wording, Daily default, 4 schedules), link, success message, duplicate-proof, edit schedule, unlink keeps step and task`);

    // ---- synchronized progress
    const second = (await rows(p, 'mandala_nodes')).find(x => x.title === 'Automate $200 a month').id;
    // (a) a RECURRING link: every tick is its own check-in and never completes the step
    await p.click(`.pl-step[data-id="${second}"] .pl-step-actions .pl-link:first-child`); await p.waitForSelector('#plSheet');
    await p.click('#plSheetSave'); await p.waitForFunction(() => !document.getElementById('plSheet'));   // Daily, the default
    const daily = (await rows(p, 'habits')).find(h => h.mandala_node_id === second);
    assert.deepEqual(daily.days_of_week, [0, 1, 2, 3, 4, 5, 6]);
    const today = await p.evaluate(() => localDateStr()), yday = await p.evaluate(() => shiftDateStr(localDateStr(), -1));
    await p.evaluate(() => { document.body.setAttribute('data-view', 'today'); });
    await p.evaluate(async ({ id, d }) => { await loadHabits({ force: true, silent: true }); await toggleHabitOnDate(id, d); }, { id: daily.id, d: today });
    await p.waitForSelector('#plWin');
    assert.match(await p.textContent('#plWin'), /Look at you keeping a promise to yourself\. Would you like to bank this win\?/);
    assert.ok(await p.locator('#plWin button:has-text("Deposit Evidence")').count() && await p.locator('#plWin button:has-text("Not Now")').count());
    assert.equal((await rows(p, 'evidence_entries')).length, 3, 'no evidence is created without a tap');
    assert.equal((await rows(p, 'mandala_nodes')).find(x => x.id === second).done, false, 'one occurrence never completes a recurring goal');
    await p.screenshot({ path: `${SHOTS}/${tag}-15-win-prompt.png` });
    await p.click('#plWin button:has-text("Not Now")'); await p.waitForFunction(() => !document.getElementById('plWin'));
    assert.equal((await rows(p, 'evidence_entries')).length, 3, 'Not Now banks nothing');
    // idempotent: untick and tick the same day again -> one check-in, no second prompt
    await p.evaluate(async ({ id, d }) => { await toggleHabitOnDate(id, d); await toggleHabitOnDate(id, d); }, { id: daily.id, d: today });
    await p.waitForTimeout(500);
    assert.equal(await p.locator('#plWin').count(), 0, 'asked at most once per task per day');
    assert.equal((await rows(p, 'habit_checkins')).filter(c => c.habit_id === daily.id && c.done_on === today).length, 1, 'one check-in per task per day');
    // another day is its own occurrence, and Deposit Evidence opens a prefilled draft
    await p.evaluate(async ({ id, d }) => { await toggleHabitOnDate(id, d); }, { id: daily.id, d: yday });
    await p.waitForSelector('#plWin');
    assert.equal((await rows(p, 'habit_checkins')).filter(c => c.habit_id === daily.id).length, 2, 'each occurrence is recorded');
    await p.click('#plWin button:has-text("Deposit Evidence")'); await p.waitForSelector('#evTitle');
    assert.equal(await p.inputValue('#evTitle'), 'Automate $200 a month', 'accomplishment prefilled');
    assert.match(await p.locator('#evGoal option:checked').textContent(), /Automate \$200/, 'Mandala step prefilled');
    assert.equal((await rows(p, 'evidence_entries')).length, 3, 'still nothing saved until they tap Deposit');
    await p.fill('#evTitle', 'Automated my savings (edited)'); await p.click('#evSubmit'); await p.waitForSelector('#plBankedMsg');
    assert.ok((await rows(p, 'evidence_entries')).find(e => e.title === 'Automated my savings (edited)' && e.mandala_node_id === second));
    // sparkle waits for the next visit to the flower, once
    await p.evaluate(() => showMandalaPage()); await p.waitForSelector('.pl-flower-svg');
    assert.equal(await p.locator('.pl-petal.pl-sparkle').count(), 1, 'the petal sparkles');
    await p.evaluate(() => showMandalaPage()); await p.waitForSelector('.pl-flower-svg');
    assert.equal(await p.locator('.pl-petal.pl-sparkle').count(), 0, 'and only once');
    // the routine row carries the flower + category
    await p.evaluate(async () => { await loadHabits({ force: true }); });
    assert.match(await p.evaluate(() => document.querySelector('#habitListMorning .pl-origin')?.textContent || ''), /Money & Freedom/, 'routine task names its Mandala origin');
    // (b) a ONE-TIME link completes its step, and un-ticking reopens it
    await p.evaluate(() => openMandalaCategory(mNodes.find(n => n.kind === 'category' && /Money/.test(n.title)).id));
    await p.evaluate(async () => { const c = mNodes.find(n => n.kind === 'category' && /Money/.test(n.title)); await sb.from('mandala_nodes').insert({ plan_id: mPlan.id, user_id: currentUser.id, parent_id: c.id, kind: 'action', position: 5, title: 'Call the bank' }); await mReload(); });
    const bank = (await rows(p, 'mandala_nodes')).find(x => x.title === 'Call the bank').id;
    await p.click(`.pl-step[data-id="${bank}"] .pl-step-actions .pl-link:first-child`); await p.waitForSelector('#plSheet');
    await p.check('input[name="plKind"][value="once"]'); await p.fill('#plOnceDate', today);
    assert.match(await p.textContent('#plRuleNote'), /also mark your Mandala step done/);
    await p.click('#plSheetSave'); await p.waitForFunction(() => !document.getElementById('plSheet'));
    const once = (await rows(p, 'habits')).find(h => h.mandala_node_id === bank); assert.equal(once.once_on, today);
    await p.evaluate(async id => { await loadHabits({ force: true, silent: true }); await toggleHabitOnDate(id, localDateStr()); }, once.id);
    await p.waitForFunction(id => JSON.parse(localStorage.getItem('mockdb')).tables.mandala_nodes.find(n => n.id === id).done === true, bank);
    await p.evaluate(() => { document.getElementById('plWin')?.remove(); mReload(); }); await p.waitForTimeout(300);
    assert.equal(await p.getAttribute(`.pl-step[data-id="${bank}"] .pl-leaf`, 'aria-checked'), 'true', 'a one-time task completes its Mandala step');
    await p.evaluate(async id => { await toggleHabitOnDate(id, localDateStr()); }, once.id);
    await p.waitForFunction(id => JSON.parse(localStorage.getItem('mockdb')).tables.mandala_nodes.find(n => n.id === id).done === false, bank);
    ok(++n, `${tag}: recurring ticks are separate occurrences (idempotent); one-time completes/reopens its step; sparkle once; win prompt asks first and prefills an editable draft; origin flower on routine row`);

    // ---- night mode, reduced motion
    await p.evaluate(() => document.body.setAttribute('data-sky', 'night'));
    await p.screenshot({ path: `${SHOTS}/${tag}-16-category-night.png`, fullPage: true });
    await p.evaluate(() => showMandalaPage()); await p.waitForSelector('.pl-flower-svg'); await p.waitForTimeout(200);
    await p.screenshot({ path: `${SHOTS}/${tag}-17-flower-night.png`, fullPage: true });
    assert.ok(await noHScroll(p), 'no sideways scroll at night ' + tag);
    await p.evaluate(() => document.body.setAttribute('data-sky', 'day'));
    await p.emulateMedia({ reducedMotion: 'reduce' }); await p.evaluate(() => PlayfulArt.applyMotionClass());
    assert.equal(await p.evaluate(() => document.body.classList.contains('pl-motion')), false, 'reduced motion turns every playful animation off');
    await p.emulateMedia({ reducedMotion: 'no-preference' }); await p.evaluate(() => PlayfulArt.applyMotionClass());
    ok(++n, `${tag}: night and day both draw; reduced motion switches animation off; no sideways scroll`);

    // a Ritual member that lapses can still read/delete/export but not edit
    await p.evaluate(() => { const db = JSON.parse(localStorage.getItem('mockdb')); db.tables.subscribers = []; localStorage.setItem('mockdb', JSON.stringify(db)); });
    await p.reload(); await p.waitForFunction(() => document.body.getAttribute('data-auth') === 'in'); await p.waitForTimeout(500);
    await p.evaluate(() => showEvidencePage()); await p.waitForSelector('#evidenceUpgrade', { state: 'visible' });
    assert.ok((await rows(p, 'evidence_entries')).length >= 3, 'lapsing never deletes the bank');
    assert.equal((await rows(p, 'mandala_nodes')).length >= 10, true, 'nor the plan');
    ok(++n, `${tag}: after the plan lapses nothing is deleted and the pages lock again`);
    assert.deepEqual(p.errors, [], 'no page errors (ritual) ' + tag + ': ' + p.errors.join('|'));
    await p.context().close();
  }
  await browser.close();
  console.log('life-plan e2e: all passed. Screenshots in ' + SHOTS);
})().catch(e => { console.error(e); process.exit(1); });
