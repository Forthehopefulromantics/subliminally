/* Mandala Life Plan rules.  Run:  npm run test:mandala */
const assert = require('node:assert/strict');
const M = require('../js/mandala-logic.js');

{
  const rows = M.newCategoryRows('p1', 'u1');
  assert.equal(rows.length, 8);
  assert.deepEqual(rows.map(r => r.title), ['Mindset','Personal Growth','Finances','Relationships','Health & Wellness','Career & Purpose','Spirituality','Lifestyle']);
  assert.deepEqual(rows.map(r => r.position), [0,1,2,3,4,5,6,7]);
  assert.ok(rows.every(r => r.kind === 'category' && r.parent_id === null && r.user_id === 'u1'));
  assert.equal(M.newCategoryRows('p', 'u', { 2: 'Money' })[2].title, 'Money', 'every category can be renamed');
  assert.equal(M.newCategoryRows('p', 'u', { 0: 'x'.repeat(500) })[0].title.length, 120);
}
{ /* 3x3: eight cells around a centre, no overlap */
  assert.equal(new Set(M.GRID_CELL).size, 8);
  assert.ok(!M.GRID_CELL.includes(M.CENTER_CELL));
  assert.equal(M.SLOTS * M.DEFAULT_CATEGORIES.length, 64, 'up to 64 supporting actions');
}
{
  assert.equal(M.validateAction({ title: 'Save $500', due_on: '2026-12-31' }).ok, true);
  assert.equal(M.validateAction({ title: 'x', due_on: '31/12/2026' }).ok, false);
  assert.equal(M.validateAction({ title: '', note: 'orphan note' }).ok, false, 'a note without a title is refused');
  assert.equal(M.validateAction({ title: '' }).ok, true, 'a blank step is just empty');
  assert.equal(M.validateAction({ title: 'x'.repeat(300) }).value.title.length, 120);
}
{ /* progress */
  const cat = { id: 'c1', kind: 'category', position: 0, title: 'Mindset' };
  const nodes = [cat,
    { id: 'a1', kind: 'action', parent_id: 'c1', position: 0, title: 'one', done: true },
    { id: 'a2', kind: 'action', parent_id: 'c1', position: 1, title: 'two', done: false },
    { id: 'a3', kind: 'action', parent_id: 'c1', position: 2, title: '', done: true }];
  assert.deepEqual(M.categoryProgress(M.actionsOf(nodes, 'c1').filter(Boolean)), { total: 2, done: 1, pct: 50 }, 'untitled steps are not counted');
  assert.deepEqual(M.planProgress(nodes), { categories: 1, actions: 2, done: 1, pct: 50 });
  assert.deepEqual(M.categoryProgress([]), { total: 0, done: 0, pct: 0 }, 'no steps is 0%, not NaN');
  assert.equal(M.actionsOf(nodes, 'c1')[1].id, 'a2', 'actions sit in their own slot');
  assert.equal(M.overdue({ title: 't', due_on: '2026-01-01', done: false }, '2026-02-01'), true);
  assert.equal(M.overdue({ title: 't', due_on: '2026-01-01', done: true }, '2026-02-01'), false);
  const ex = M.exportPlan({ title: 'P', vision: 'V' }, nodes, { a1: 3 });
  assert.equal(ex.categories[0].actions.length, 2);
  assert.equal(ex.categories[0].actions[0].evidence_linked, 3);
  assert.doesNotThrow(() => JSON.stringify(ex));
  assert.ok(!JSON.stringify(ex).includes('user_id'), 'an export never carries account ids');
}
{
  assert.equal(M.mandalaAccess('none').canCreate, false);
  assert.equal(M.mandalaAccess('none').canEdit, false);
  assert.equal(M.mandalaAccess('none').canExport, true, 'a lapsed plan can still export and delete');
  assert.equal(M.mandalaAccess('ritual').canEdit, true);
}

/* ---- Add to Morning Routine: schedules, links, completion rule ---- */
{
  const f = (k, d, o) => M.scheduleToFields(k, d, o);
  assert.deepEqual(f('daily').days_of_week, [0,1,2,3,4,5,6]);
  assert.equal(f('daily').once_on, null, 'daily is the default');
  assert.deepEqual(f('weekdays').days_of_week, [1,2,3,4,5]);
  assert.deepEqual(f('custom', [5, 1, 1, '3', 9, -1]).days_of_week, [1,3,5], 'custom days are cleaned, de-duplicated and sorted');
  assert.equal(f('custom', []).ok, false, 'custom needs at least one day');
  assert.equal(f('once', [], '').ok, false, 'once needs a date');
  assert.equal(f('once', [], '2026-12-30').once_on, '2026-12-30');
  // the reverse, for editing a saved task
  assert.equal(M.fieldsToSchedule({ days_of_week: [0,1,2,3,4,5,6] }).kind, 'daily');
  assert.equal(M.fieldsToSchedule({ days_of_week: [1,2,3,4,5] }).kind, 'weekdays');
  assert.equal(M.fieldsToSchedule({ days_of_week: [2,4] }).kind, 'custom');
  assert.equal(M.fieldsToSchedule({ once_on: '2026-12-30', days_of_week: [0,1,2,3,4,5,6] }).kind, 'once');
  assert.equal(M.fieldsToSchedule({}).kind, 'daily', 'a task with no schedule is daily');
  assert.equal(M.scheduleLabel({ days_of_week: [2,4] }), 'Tue, Thu');
  // duplicate prevention looks only at live tasks
  const hs = [{ id: 'h1', mandala_node_id: 'n1', archived: true }, { id: 'h2', mandala_node_id: 'n2', archived: false }];
  assert.equal(M.linkedHabit(hs, 'n1'), null, 'an archived task frees the step');
  assert.equal(M.linkedHabit(hs, 'n2').id, 'h2');
  assert.equal(M.completionRule({ once_on: '2026-12-30' }), 'once');
  assert.equal(M.completionRule({ days_of_week: [1] }), 'recurring', 'one occurrence never completes a recurring goal');
  assert.equal(M.firstFreePosition([{}, null, {}]), 1);
  assert.equal(M.firstFreePosition(Array(8).fill({})), -1, 'eight steps is the limit');
}

console.log('mandala-logic: all checks passed');
