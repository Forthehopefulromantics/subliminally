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

  /* Clockwise from the top of the flower. */
  const DEFAULT_CATEGORIES = ['Self','Health','Love','Money','Career','Creativity','Home','Spirit'];
  /* The old 3x3 grid layout: clockwise from the top-left; cell 4 is the centre. */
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


  /* ---- Add to Morning Routine ----
     Schedules reuse the routine's own model: habits.days_of_week (0=Sunday..6=Saturday)
     for recurring tasks, plus once_on (a date) for a one-time task. */
  const DAY_NAMES = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const SCHEDULE_KINDS = ['daily','weekdays','custom','once'];
  function scheduleToFields(kind, customDays, onceDate){
    if (kind === 'once'){
      if (!/^\d{4}-\d{2}-\d{2}$/.test(onceDate || '') || Number.isNaN(Date.parse(onceDate))) return { ok:false, error:'Choose the day for this one.' };
      return { ok:true, days_of_week:[0,1,2,3,4,5,6], once_on:onceDate };
    }
    if (kind === 'weekdays') return { ok:true, days_of_week:[1,2,3,4,5], once_on:null };
    if (kind === 'custom'){
      const days = [...new Set((customDays || []).map(Number).filter(d => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b);
      if (!days.length) return { ok:false, error:'Pick at least one day.' };
      return { ok:true, days_of_week:days, once_on:null };
    }
    return { ok:true, days_of_week:[0,1,2,3,4,5,6], once_on:null };   // daily is the default
  }
  /* The reverse, for showing and editing a saved routine task. */
  function fieldsToSchedule(h){
    if (h && h.once_on) return { kind:'once', days:[], once_on:h.once_on };
    const days = (h && Array.isArray(h.days_of_week) ? h.days_of_week : [0,1,2,3,4,5,6]).map(Number).sort((a, b) => a - b);
    if (days.length === 7 || !days.length) return { kind:'daily', days:[0,1,2,3,4,5,6], once_on:null };
    if (days.join() === '1,2,3,4,5') return { kind:'weekdays', days, once_on:null };
    return { kind:'custom', days, once_on:null };
  }
  function scheduleLabel(h){
    const s = fieldsToSchedule(h);
    if (s.kind === 'once') return 'Once · ' + s.once_on;
    if (s.kind === 'daily') return 'Daily';
    if (s.kind === 'weekdays') return 'Weekdays';
    return s.days.map(d => DAY_NAMES[d]).join(', ');
  }
  /* The live routine task linked to a step, if any. Archived tasks do not count, so
     removing a task from the routine frees the step to be linked again. */
  function linkedHabit(habits, nodeId){
    return (habits || []).find(h => h && h.mandala_node_id === nodeId && !h.archived) || null;
  }
  /* A step is not completed by one occurrence of a recurring task; only a one-time
     task completes its step (the database does that). Used to word the UI. */
  function completionRule(h){ return h && h.once_on ? 'once' : 'recurring'; }
  /* Next free slot in a category for "Add a step", or -1 when all eight are used. */
  function firstFreePosition(actions){
    const i = (actions || []).findIndex(a => !a);
    return i;
  }

  const api = { scheduleToFields, fieldsToSchedule, scheduleLabel, linkedHabit, completionRule, firstFreePosition, DAY_NAMES, SCHEDULE_KINDS, DEFAULT_CATEGORIES, GRID_CELL, CENTER_CELL, SLOTS, newCategoryRows, validateAction, categoryProgress,
    planProgress, actionsOf, categories, overdue, exportPlan, mandalaAccess };
  root.MandalaLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
