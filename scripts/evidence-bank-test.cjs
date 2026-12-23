/* Evidence Bank rules.  Run:  npm run test:evidence */
const assert = require('node:assert/strict');
const E = require('../js/evidence-logic.js');
const mk = (o) => Object.assign({ id: Math.random().toString(36).slice(2), title: 't', description: '', occurred_on: '2026-10-01', category: 'moment', tags: [], withdraw_count: 0 }, o);

/* ---- deposit validation ---- */
{
  assert.equal(E.validateDeposit({ title: '  ', occurred_on: '2026-10-01', category: 'moment' }).ok, false, 'a title is required');
  assert.equal(E.validateDeposit({ title: 'x', occurred_on: 'not-a-date', category: 'moment' }).ok, false);
  assert.equal(E.validateDeposit({ title: 'x', occurred_on: '2026-10-01', category: 'bogus' }).ok, false);
  assert.equal(E.validateDeposit({ title: 'x'.repeat(121), occurred_on: '2026-10-01', category: 'moment' }).ok, false);
  const ok = E.validateDeposit({ title: ' Ran 5k ', description: ' d ', occurred_on: '2026-10-01', category: 'capability', tags: 'Running, running, Courage,,' });
  assert.equal(ok.ok, true);
  assert.equal(ok.value.title, 'Ran 5k');
  assert.deepEqual(ok.value.tags, ['running', 'courage'], 'tags are lowercased and de-duplicated');
  assert.equal(E.normalizeTags(Array.from({ length: 30 }, (_, i) => 't' + i)).length, 12, 'at most 12 tags');
  assert.equal(ok.value.user_id, undefined, 'the form can never set the owner');
  assert.equal(E.validateDeposit({ title: 'x', occurred_on: '2026-10-01', category: 'moment', proves: ' I follow through ' }).value.proves, 'I follow through', 'what it proves is kept');
  assert.equal(E.validateDeposit({ title: 'x', occurred_on: '2026-10-01', category: 'moment', proves: 'y'.repeat(501) }).ok, false, 'proves is capped at 500');
  assert.equal(ok.value.proves, null, 'proves is optional');
}

/* ---- withdraw: search finds the person\'s own entries ---- */
{
  const hard = mk({ title: 'Gave the difficult talk with my manager', tags: ['courage'] });
  const doubt = mk({ title: 'Spoke up in the meeting', description: 'I was scared and did it anyway', category: 'growth' });
  const consist = mk({ title: '30 mornings in a row', tags: ['consistency', 'routine'] });
  const other = mk({ title: 'Bought groceries' });
  const all = [hard, doubt, consist, other];
  assert.deepEqual(E.searchEvidence(all, { query: 'Show me evidence that I can do hard things' }).map(e => e.id), [hard.id], 'hard -> difficult');
  assert.ok(E.searchEvidence(all, { query: 'Remind me of a time I overcame self-doubt' }).some(e => e.id === doubt.id), 'self-doubt finds the scared entry');
  assert.equal(E.searchEvidence(all, { query: 'Show me evidence that I can be consistent' })[0].id, consist.id);
  assert.ok(E.searchEvidence(all, { query: "Remind me of how far I've come" }).some(e => e.category === 'growth'), 'how far -> growth entries');
  assert.deepEqual(E.searchEvidence(all, { query: 'zzzz nothing' }), [], 'no match is an empty list, never a made-up one');
  assert.equal(E.searchEvidence(all, { query: '' }).length, 4, 'empty query lists everything');
  assert.deepEqual(E.searchEvidence(all, { category: 'growth' }).map(e => e.id), [doubt.id]);
  assert.deepEqual(E.searchEvidence(all, { tag: 'Courage' }).map(e => e.id), [hard.id]);
  const before = JSON.stringify(all); E.searchEvidence(all, { query: 'hard' });
  assert.equal(JSON.stringify(all), before, 'searching never mutates the bank');
  /* Everything returned is an entry that was passed in: nothing is fabricated. */
  for (const q of ['hard', 'doubt', 'goals', 'xyz']) for (const r of E.searchEvidence(all, { query: q })) assert.ok(all.includes(r));
}

/* ---- random ---- */
{
  const a = mk({}), b = mk({});
  assert.equal(E.pickRandom([], {}), null);
  assert.equal(E.pickRandom([a], { avoidId: a.id }).id, a.id, 'with one entry it still shows it');
  for (let i = 0; i < 20; i++) assert.equal(E.pickRandom([a, b], { avoidId: a.id, rng: Math.random }).id, b.id, 'avoids the one just shown');
}

/* ---- withdrawing never deletes ---- */
{
  const patch = E.withdrawalPatch(mk({ withdraw_count: 2 }), '2026-10-02T00:00:00Z');
  assert.deepEqual(Object.keys(patch).sort(), ['last_withdrawn_at', 'withdraw_count']);
  assert.equal(patch.withdraw_count, 3);
  assert.ok(!('deleted' in patch) && !('deleted_at' in patch));
}

/* ---- Ritual-only ---- */
{
  assert.deepEqual(E.evidenceAccess('none'), { canRead: true, canDelete: true, canCreate: false, canEdit: false, canUsePhotos: false });
  assert.equal(E.evidenceAccess('ritual').canCreate, true);
  assert.equal(E.evidenceAccess('none').canDelete, true, 'a lapsed plan can still delete its own data');
}

/* ---- photos ---- */
{
  assert.equal(E.checkPhoto({ type: 'application/pdf', size: 10 }).ok, false);
  assert.equal(E.checkPhoto({ type: 'image/png', size: 9 * 1024 * 1024 }).ok, false);
  assert.equal(E.checkPhoto({ type: 'image/png', size: 100 }).ok, true);
  assert.equal(E.checkPhoto(null).ok, true);
  assert.equal(E.photoPath('u1', 'abc', 'image/webp'), 'u1/abc.webp');
  assert.ok(E.photoPath('u1', 'abc', 'text/html').startsWith('u1/'), 'always in the person\'s own folder');
  assert.ok(!E.photoPath('u1', 'abc', 'text/html').endsWith('.html'));
}
console.log('evidence-bank: all checks passed');
