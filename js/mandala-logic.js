/* mandala-logic.js — the rules of the Mandala Life Plan, with no page in them

   Part of Subliminally. Plain script, loaded before mandala.js; Node tests it
   directly (scripts/mandala-test.cjs).

   Shape: one vision in the middle, eight life categories around it, and up to
   eight actions inside each category — 8 x 8 = 64. Categories are rows with
   position 0-7 and no parent; actions are rows with position 0-7 whose parent is
   their category. A 3x3 grid has nine cells and the middle one is the centre, so
   position p sits at grid cell GRID_CELL[p]. */
(function(root){
  'use strict';

  const DEFAULT_CATEGORIES = ['Mindset','Personal Growth','Finances','Relationships','Health & Wellness','Career & Purpose','Spirituality','Lifestyle'];
  /* Clockwise from the top-left; cell 4 (the middle) is the centre. */
  const GRID_CELL = [0, 1, 2, 3, 5, 6, 7, 8];
  const CENTER_CELL = 4;
  const SLOTS = 8;

  function cleanText(s, max){ return String(s == null ? '' : s).trim().slice(0, max); }
  function validDate(s){ return !s || (/^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s))); }

  /* The eight category rows a new plan starts with. */
  function newCategoryRows(planId, userId, names){
    return DEFAULT_CATEGORIES.map((def, i) => ({
      plan_id: planId, user_id: userId, parent_id: null, kind: 'category', position: i,
      title: cleanText((names && names[i]) || def, 120),
    }));
  }

  function validateAction(a){
    const errors = [];
    const title = cleanText(a && a.title, 120);
    const note = cleanText(a && a.note, 1000);
    if (!validDate(a && a.due_on)) errors.push('Choose a valid deadline.');
    if (!title && (note || (a && a.due_on))) errors.push('Give the step a title.');
    return { ok: errors.length === 0, errors,
      value: { title: title || null, note: note || null, due_on: (a && a.due_on) || null, done: !!(a && a.done) } };
  }

  /* An action "counts" once it has a title. Progress is done / counted. */
  function categoryProgress(actions){
    const real = (actions || []).filter(a => a && a.title);
    const done = real.filter(a => a.done).length;
    return { total: real.length, done, pct: real.length ? Math.round(done / real.length * 100) : 0 };
  }
  function planProgress(nodes){
    const cats = (nodes || []).filter(n => n.kind === 'category');
    const acts = (nodes || []).filter(n => n.kind === 'action' && n.title);
    const done = acts.filter(a => a.done).length;
    return { categories: cats.length, actions: acts.length, done, pct: acts.length ? Math.round(done / acts.length * 100) : 0 };
  }
  function actionsOf(nodes, categoryId){
    const out = Array(SLOTS).fill(null);
    for (const n of nodes || []) if (n.kind === 'action' && n.parent_id === categoryId) out[n.position] = n;
    return out;
  }
  function categories(nodes){
    const out = Array(SLOTS).fill(null);
    for (const n of nodes || []) if (n.kind === 'category') out[n.position] = n;
    return out;
  }
  function overdue(action, today){ return !!(action && action.title && !action.done && action.due_on && action.due_on < today); }

  /* Everything in a plan, in a shape a person can keep: used by the JSON export. */
  function exportPlan(plan, nodes, evidenceCounts){
    const cats = categories(nodes).filter(Boolean);
    return {
      app: 'Subliminally', kind: 'mandala-life-plan', version: 1,
      exported_at: new Date().toISOString(),
      title: plan.title, vision: plan.vision || '',
      progress: planProgress(nodes),
      categories: cats.map(c => ({
        title: c.title, progress: categoryProgress(actionsOf(nodes, c.id)),
        actions: actionsOf(nodes, c.id).filter(a => a && a.title).map(a => ({
          title: a.title, note: a.note || '', due_on: a.due_on || null, done: !!a.done,
          evidence_linked: (evidenceCounts && evidenceCounts[a.id]) || 0,
        })),
      })),
    };
  }

  /* Only Ritual may create or edit. Reading, exporting and deleting stay with the
     owner whatever their plan, because the plan is theirs. */
  function mandalaAccess(tier){
    const paid = tier === 'ritual';
    return { canRead: true, canExport: true, canDelete: true, canCreate: paid, canEdit: paid };
  }

  const api = { DEFAULT_CATEGORIES, GRID_CELL, CENTER_CELL, SLOTS, newCategoryRows, validateAction, categoryProgress,
    planProgress, actionsOf, categories, overdue, exportPlan, mandalaAccess };
  root.MandalaLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
