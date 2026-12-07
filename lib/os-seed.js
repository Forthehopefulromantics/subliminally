// Becoming Her OS — the starting plan.
//
// This lives on the server on purpose. The site is static and public; anything in
// /os/*.js is readable by anyone. Kyla's goals, housing situation and routines are
// handed out only to a signed-in caller by /api/os?action=seed, then written into her
// own rows (row-level secured) — and every item here is editable once it is there.
//
// Nothing in this file is a fabricated result: no transactions, prospects, sales,
// partnerships or balances. Targets are the ones she set; weekly action targets are
// sensible defaults and are labelled as such in the app.
//
// Rows are complete (every not-null column present) because the SQL function
// os_seed() inserts them with jsonb_populate_recordset, which does not apply defaults.

import { randomUUID } from 'node:crypto';

const FOUNDATION = { start: '2027-01-04', end: '2027-03-28', reviewEnd: '2027-03-31' };

export const AFFIRMATIONS = [
  'I do not need my circumstances to be consistent in order for my commitments to myself to be consistent.',
  'My consistency creates stability.',
  'I am becoming her, one kept promise at a time.',
  'Rest is part of the plan, not a break from it.',
  'I choose what is lasting over what is loud.',
  'I am safe to build slowly and well.',
  'Small actions, done on purpose, add up to a life.',
];

export const REFLECTION_QUESTIONS = [
  'What am I avoiding right now?',
  'What would someone observing my behavior conclude my priorities are?',
  'Am I moving toward the life I want?',
  'What did I do today out of fear or impulse?',
  'What did I enjoy today?',
];

const ANCHORS = {
  wake: 'When I wake up',
  before_work: 'Before I start work',
  lunch: 'When I eat lunch',
  work_done: 'When work is done',
  bed: 'Before bed',
  anytime: 'Anytime today',
};

// [anchor, title, area, key, core]
const SURVIVAL = [
  ['wake', 'Basic hygiene', 'hygiene', 'hygiene', true],
  ['wake', 'Water and something to eat', 'nutrition', 'meal', true],
  ['wake', 'Where am I sleeping tonight? Settle immediate safety and housing', 'housing', 'safety', true],
  ['before_work', 'One solar follow-up', 'solar', 'solar_touch', true],
  ['before_work', 'Five qualified brand pitches or follow-ups', 'brand', 'brand_touch', true],
  ['anytime', 'Gentle movement, if my body is up for it', 'fitness', 'movement', false],
  ['work_done', 'Essential money check (cash, what is due)', 'money', 'money_check', true],
  ['bed', 'Rest', 'rest', 'rest', true],
];

const STANDARD = [
  ['wake', 'Morning personal care', 'hygiene', 'hygiene', true],
  ['wake', 'Morning journaling', 'growth', 'journal_am', false],
  ['before_work', 'Solar work: four hours', 'solar', 'work_solar', true],
  ['lunch', 'Eat lunch', 'nutrition', 'meal', true],
  ['before_work', 'Personal brand work: two hours', 'brand', 'work_brand', true],
  ['before_work', 'Business development: one hour', 'business', 'work_biz', true],
  ['work_done', 'Workout or recovery', 'fitness', 'movement', true],
  ['bed', 'Evening hygiene and skincare', 'hygiene', 'hygiene', true],
  ['bed', 'Evening reflection', 'growth', 'journal_pm', false],
];

const EXPANSION_EXTRA = [
  ['work_done', 'Content batching session', 'brand', 'batch', false],
  ['work_done', 'Product development block', 'business', 'product_dev', false],
  ['work_done', 'Strategic networking: reach out to one person', 'business', 'networking', false],
  ['anytime', 'Creative career: practice, class or self-tape', 'creative', 'creative', false],
];

const WORKOUTS = [
  { name: 'Gym: lower body', kind: 'gym', portable: false, exercises: [
    { name: 'Squat', sets: 4, reps: 8, weight: null }, { name: 'Romanian deadlift', sets: 3, reps: 10, weight: null },
    { name: 'Walking lunge', sets: 3, reps: 12, weight: null }, { name: 'Hip thrust', sets: 3, reps: 10, weight: null },
    { name: 'Calf raise', sets: 3, reps: 15, weight: null } ] },
  { name: 'Gym: upper body', kind: 'gym', portable: false, exercises: [
    { name: 'Bench or push-up', sets: 4, reps: 8, weight: null }, { name: 'Row', sets: 4, reps: 10, weight: null },
    { name: 'Overhead press', sets: 3, reps: 8, weight: null }, { name: 'Lat pulldown', sets: 3, reps: 10, weight: null },
    { name: 'Plank', sets: 3, reps: 45, weight: null } ] },
  { name: 'Gym: full body and jump', kind: 'gym', portable: false, exercises: [
    { name: 'Deadlift', sets: 3, reps: 5, weight: null }, { name: 'Box jump', sets: 4, reps: 5, weight: null },
    { name: 'Dumbbell press', sets: 3, reps: 10, weight: null }, { name: 'Pull-up or assisted', sets: 3, reps: 6, weight: null },
    { name: 'Med-ball slam', sets: 3, reps: 10, weight: null } ] },
  { name: 'No equipment: 25-minute circuit', kind: 'no-equipment', portable: true, exercises: [
    { name: 'Bodyweight squat', sets: 3, reps: 15, weight: null }, { name: 'Push-up', sets: 3, reps: 10, weight: null },
    { name: 'Reverse lunge', sets: 3, reps: 10, weight: null }, { name: 'Glute bridge', sets: 3, reps: 15, weight: null },
    { name: 'Mountain climber', sets: 3, reps: 30, weight: null } ] },
  { name: 'Portable: room, hotel or couch-surf', kind: 'portable', portable: true, exercises: [
    { name: 'Split squat', sets: 3, reps: 10, weight: null }, { name: 'Incline push-up (on a bed or desk)', sets: 3, reps: 12, weight: null },
    { name: 'Towel row or doorframe row', sets: 3, reps: 12, weight: null }, { name: 'Single-leg glute bridge', sets: 3, reps: 10, weight: null },
    { name: 'Dead bug', sets: 3, reps: 10, weight: null } ] },
  { name: 'Recovery: mobility and stretch', kind: 'recovery', portable: true, exercises: [
    { name: 'Hip flexor stretch', sets: 2, reps: 60, weight: null }, { name: 'Thoracic rotation', sets: 2, reps: 10, weight: null },
    { name: 'Hamstring stretch', sets: 2, reps: 60, weight: null }, { name: 'Shoulder circles and wall slides', sets: 2, reps: 12, weight: null } ] },
];

export function buildSeed({ timezone } = {}) {
  const cycleId = randomUUID();
  const now = new Date().toISOString();

  const settings = {
    id: randomUUID(),
    data: {
      name: 'Kyla',
      timezone: timezone || 'America/Los_Angeles',
      mode: 'standard',
      theme: 'auto',
      reduce_motion: 'auto',
      weekly_execution_goal: 85,
      week_starts: 'monday',
      // hours per week by area (editable); the calendar warns before these are exceeded
      capacity: { solar: 20, brand: 10, fthr: 5 },
      weekly_work_hours: 35,
      savings_milestones: [1000, 5000, 10000, 20000],
      bill_alert_days: 7,
      anchors: ANCHORS,
      affirmations: AFFIRMATIONS,
      reflection_questions: REFLECTION_QUESTIONS,
      // Housing readiness inputs. Blank on purpose: only Kyla knows her target rent.
      housing: {
        target_rent: 0, deposit_months: 1, first_month: true, last_month: false,
        application_fees: 0, moving_costs: 0, essentials: 0, reserve_months: 1,
        verified_monthly_income: 0, monthly_expenses: 0, rent_income_ratio: 3, monthly_saving: 0,
      },
      cost_limits: { monthly_software_budget: 0 },
      tools_in_use: [],
      seeded_version: 1,
    },
  };

  const cycle = {
    id: cycleId,
    title: 'Q1 2027: The Foundation Era',
    start_date: FOUNDATION.start,
    end_date: FOUNDATION.end,
    review_end_date: FOUNDATION.reviewEnd,
    status: 'active',
    archived_at: null,
    data: {
      theme: 'The Foundation Era',
      weekly_target: 85,
      vision:
        'A year where my commitments to myself are consistent no matter where I am sleeping: stable housing, income I can count on, a body I train, a brand that pays me, and two products out in the world.',
      anti_vision:
        'Another quarter of reacting instead of choosing: impulse spending, putting things off, a calendar that depends on my circumstances, and no place that is mine.',
      identity: [
        'I am a woman whose consistency creates stability.',
        'I keep promises to myself, including on the hard days.',
        'I run my life like a business and care for it like a home.',
        'I choose discernment, trust and independence.',
      ],
      constraints: [
        'No permanent housing or car yet: every plan must work from anywhere.',
        'About 35 professional hours a week. Not more.',
        'Rest and safety come first and are never counted against me.',
        'Deaf-first communication: text and visual reminders, never sound alone.',
        'Non-negotiables: therapy, training, hygiene, three meals when possible.',
      ],
      // Editable. Signed, earned, projected and received are tracked separately in Money.
      income_targets: [
        { month: '2027-01', minimum: 10000, target: 20000, stretch: 80000 },
        { month: '2027-02', minimum: 10000, target: 20000, stretch: 80000 },
        { month: '2027-03', minimum: 10000, target: 20000, stretch: 80000 },
      ],
    },
  };

  let gi = 0;
  const goal = (title, area, kind, source, target, unit, extra = {}) => ({
    id: randomUUID(), cycle_id: cycleId, title, area, kind, source,
    target, stretch: extra.stretch ?? null, current: 0, unit: unit ?? null,
    weight: extra.weight ?? 1, sort: gi++, data: extra.data || {}, archived_at: null,
  });
  const goals = [
    goal('Generate $100,000 in solar commissions', 'solar', 'lag', 'deals_earned_solar', 100000, 'USD', { weight: 3 }),
    goal('Sign at least $50,000 in paid brand partnerships', 'brand', 'lag', 'deals_signed_brand', 50000, 'USD', { weight: 3 }),
    goal('Establish secure and sustainable housing', 'housing', 'lag', 'housing_savings', null, 'USD', { weight: 3, data: { note: 'Target comes from the Housing readiness calculator in Money.' } }),
    goal('Complete 36–48 workouts', 'fitness', 'lag', 'workouts', 36, 'workouts', { stretch: 48 }),
    goal('Keep daily hygiene and beauty routines', 'hygiene', 'lead', 'routine:hygiene', 84, 'days'),
    goal('Eat three nourishing meals a day when possible', 'nutrition', 'lead', 'meals', 60, 'days', { data: { note: 'A "when possible" goal: 60 of 84 days is a strong quarter.' } }),
    goal('Establish care with an accessible therapist', 'wellness', 'lag', 'binary', 1, null),
    goal('Launch The Dating Game journal', 'product', 'lag', 'binary', 1, null, { weight: 2 }),
    goal('Prepare Subliminally for reliable paid subscriptions', 'product', 'lag', 'binary', 1, null, { weight: 2 }),
    goal('Hold a sustainable 35-hour professional workweek', 'business', 'lead', 'manual', 12, 'weeks', { data: { note: 'Counts weeks that land between 30 and 40 hours.' } }),
  ];
  const G = (i) => goals[i].id;

  let ti = 0;
  const tactic = (title, area, source, unit, weekly_target, goalIdx, weight = 1) => ({
    id: randomUUID(), cycle_id: cycleId, goal_id: goalIdx == null ? null : G(goalIdx),
    title, area, source, unit, weekly_target, weight, sort: ti++, data: { default_target: true }, archived_at: null,
  });
  const tactics = [
    tactic('Solar work hours', 'solar', 'manual', 'hours', 20, 0, 3),
    tactic('Solar prospecting and follow-up touches', 'solar', 'manual', 'touches', 25, 0, 2),
    tactic('Brand and content hours', 'brand', 'manual', 'hours', 10, 1, 2),
    tactic('Qualified brand pitches and follow-ups', 'brand', 'manual', 'pitches', 25, 1, 2),
    tactic('Content pieces published', 'brand', 'manual', 'posts', 3, 1, 1),
    tactic('FTHR and Subliminally hours', 'product', 'manual', 'hours', 5, 7, 1),
    tactic('Workouts', 'fitness', 'workouts', 'workouts', 3, 3, 2),
    tactic('Hygiene routine days', 'hygiene', 'routine:hygiene', 'days', 7, 4, 1),
    tactic('Days with three meals', 'nutrition', 'meals', 'days', 5, 5, 1),
    tactic('Money check-in days', 'money', 'routine:money_check', 'days', 5, 2, 1),
    tactic('Therapy: outreach, intake or session', 'wellness', 'manual', 'steps', 1, 6, 1),
  ];

  // Weekly milestones that are true no matter what: they are prompts to edit, not claims.
  const ms = (level, period, title, goalIdx) => ({
    id: randomUUID(), cycle_id: cycleId, goal_id: goalIdx == null ? null : G(goalIdx),
    level, period, title, done: false, done_at: null, data: {},
  });
  const milestones = [
    ms('monthly', 1, 'Housing: set target rent and see the real move-in number', 2),
    ms('monthly', 1, 'Therapy: contact three accessible providers', 6),
    ms('monthly', 1, 'The Dating Game: finish the journal content', 7),
    ms('monthly', 2, 'The Dating Game: checkout live and tested', 7),
    ms('monthly', 2, 'Subliminally: authentication, onboarding and audio playback solid', 8),
    ms('monthly', 3, 'The Dating Game: launch with promotional content', 7),
    ms('monthly', 3, 'Subliminally: subscription flow tested end to end', 8),
    ms('weekly', 1, 'Run the first Sunday CEO review and set weekly targets', null),
    ms('weekly', 4, 'Month 1 review: adjust targets from actual numbers', null),
    ms('weekly', 8, 'Month 2 review: adjust targets from actual numbers', null),
    ms('weekly', 12, 'Quarter close: finish strong, then quarterly review Mar 29–31', null),
  ];

  let ri = 0;
  const routineItems = [];
  const add = (mode, rows) => rows.forEach(([anchor, title, area, key, core]) =>
    routineItems.push({ id: randomUUID(), mode, anchor, title, area, key, is_core: core, sort: ri++, enabled: true, data: {} }));
  add('survival', SURVIVAL);
  add('standard', STANDARD);
  add('expansion', [...STANDARD, ...EXPANSION_EXTRA]);

  const workoutTemplates = WORKOUTS.map((w) => ({ id: randomUUID(), ...w, notes: null, archived_at: null }));

  return {
    os_settings: [settings],
    os_cycles: [cycle],
    os_goals: goals,
    os_tactics: tactics,
    os_milestones: milestones,
    os_routine_items: routineItems,
    os_workout_templates: workoutTemplates,
    _generated_at: now,
  };
}
