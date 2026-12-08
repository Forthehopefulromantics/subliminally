# Becoming Her OS — architecture, schema, navigation, checklist

Personal life operating system for Kyla, by FTHR. Lives at `/os/` on the Subliminally site.
This file is excluded from the deploy (`.vercelignore`) because it describes private planning.

## 1. Decisions

| Question | Decision | Why |
| --- | --- | --- |
| Stack | Static ES-module PWA in `os/`, one Vercel function `api/os.js`, Supabase Postgres + Auth | It is Subliminally's own stack (vanilla JS, no build step, Supabase, Vercel functions, Capacitor). One toolchain, one login, no new service to pay for. The brief prefers the existing stack "when practical". |
| Design | Tokens, fonts (Fraunces / Outfit), sky, cloud shape, glass cards, candle-gold night button and coral day button copied from `index.html` | "Do not invent a replacement brand identity." Day 6 AM–7 PM, night otherwise, like the site. |
| Auth | Same Supabase project and browser session as Subliminally | Signed in to one is signed in to the other. |
| Data | `os_*` tables, every row owned by `user_id = auth.uid()`, RLS on all of them | Privacy by construction, not by app code. |
| Seed | Server-side only (`lib/os-seed.js`, delivered by `/api/os?action=seed` to a signed-in caller, written by the `os_seed()` SQL function in one transaction) | The site is static and public. Kyla's goals and housing situation must not sit in public JS. |
| Demo vs real | `?local=1` on `localhost` only: browser storage, red banner. Never reachable on the live site | The brief forbids presenting simulated integrations as real. |
| AI / briefing | Phase 1 briefing and CEO review are rule-based from her own records | They cannot invent a number. AI drafting is Phase 2–3 and will read the same facts. |
| Scheduling | None in Phase 1. Phase 3 uses a real server scheduler (Supabase `pg_cron` + Edge Functions, free tier) | The brief forbids simulating automation with UI timers. The only timer in the UI is the display clock. |

## 2. Architecture

```
Browser (PWA, /os/)
  main.js  boot, sign-in, router, shell, search, sky
  core.js  app state, save/remove, derived numbers (cash, revenue, scores)
  store.js Supabase adapter  |  local test adapter
  plan.js finance.js calendar.js dates.js briefing.js   <- pure logic, unit tested
  views/*  today routine plan tasks calendar wellness money journal inbox settings
        |  supabase-js (RLS)                    |  fetch /api/os (Bearer token)
        v                                       v
Supabase Postgres + Auth                 api/os.js  -> lib/os-seed.js, health
  os_* tables, RLS, audit triggers       (service-role key stays server-side)
  os_seed(), os_erase_my_data()
```

Third-party integrations attach behind `api/os.js` actions and `store`-style adapters, so none of them can
break the core dashboard: a missing key just leaves that integration "not connected".

## 3. Rules the code enforces (tested)

- Weekly execution is the weighted % of planned actions done, each action **capped at 100%**. Default goal 85%.
- A **protected day** (rest, safety, health) has no score and shrinks that week's targets by 1/7. Rest is never a penalty.
- **Signed, earned, projected, received** are four columns on one deal row and are summed separately. A deal moving through stages is counted once per measure. Projected only counts deals not yet earned.
- **Cash on hand**, earmarked savings, available credit, expected commissions and outstanding invoices are separate numbers. Nothing adds one to another.
- Nothing pays, transfers, cancels, sends or signs. "Mark paid" and "Reviewed" are bookkeeping only.
- The 30-day cash forecast counts only bills and recurring income she has listed, never invoices or commissions.
- The calendar warns on conflicts and on exceeding the weekly work budget (20h solar / 10h brand / 5h FTHR) and requires approval to proceed.
- Journal entries are never searched, never in a report, never sent anywhere. The audit log records that a row changed, never its content.
- CSV re-imports add nothing (stable per-line hash). Imports do not move balances; typed-in transactions do.
- The seed contains no transactions, prospects, sales, deals, accounts, events or workouts.

## 4. Schema (migration `supabase/migrations/20261101_becoming_her_os.sql`)

Every table: `id uuid`, `user_id` (default `auth.uid()`), `created_at`, `updated_at` (trigger), RLS owner policy, content-free audit trigger.

| Table | Purpose |
| --- | --- |
| `os_settings` | one row: name, timezone, theme, mode, execution goal, capacity, housing calculator inputs, savings milestones, affirmations |
| `os_cycles` | 12 week plans: dates, status, vision, anti-vision, identity, constraints, monthly income targets, CEO reviews |
| `os_goals` | quarterly goals; `source` says what measures them (deals, housing, workouts, manual, binary…) |
| `os_tactics`, `os_tactic_logs` | weekly lead actions and what was logged against them |
| `os_milestones` | monthly projects and weekly milestones |
| `os_tasks` | tasks, top-three priority, due/planned dates, repeat |
| `os_events` | calendar (timestamptz; `external_id` reserved for Google sync) |
| `os_day_logs` | per-date mode, protected flag, note |
| `os_routine_items`, `os_routine_checks` | routines per mode anchored to events; check-ins snapshot the title so history survives edits |
| `os_workout_templates`, `os_workouts`, `os_wellness_logs`, `os_care_items` | wellness |
| `os_fin_accounts`, `os_transactions`, `os_recurring`, `os_deals`, `os_wishlist` | money |
| `os_captures` | quick-capture inbox and idea vault |
| `os_journal` | private entries |
| `os_audit_log` | read-only to its owner, written by trigger |

Functions: `os_seed(payload)` (once per account, atomic), `os_erase_my_data()`.
Account deletion reuses `/api/delete-account`; all `user_id` foreign keys cascade.

## 5. Navigation

Desktop: collapsible left sidebar. Mobile: bottom bar (Today, Routine, Tasks, Calendar, More). Global search (`/`), floating quick-add (+) on every screen.

Today · Routine · Plan · Tasks · Calendar · Wellness · Money (Overview, Accounts and transactions, Bills and subscriptions, Revenue, Housing, 72-hour wishlist, Weekly report) · Journal · Inbox · Settings.

Later phases add: Solar CRM, Brand Outreach, Content Studio, FTHR HQ, Creative Career, Priority Inbox, Second Brain, Automation Center.

## 6. Implementation checklist

### Phase 1 — Core operating system (built)
- [x] Sign-in (shared Supabase session), first-run seed of Q1 "The Foundation Era" and three routine modes
- [x] Command center: date/time in chosen timezone, greeting, quarter/week/days left, cash, housing, commissions, brand deals, bills 7/30 days, daily + weekly scores, top three, schedule, lead-indicator progress, milestones, affirmation, six-question briefing, quick capture
- [x] Adaptive routine: Survival / Standard / Expansion, event anchors, history-safe mode switching, protected days, editable items
- [x] 12 Week Year: vision, anti-vision, identity, constraints, goals, weekly actions, monthly projects and weekly milestones, monthly income targets (min/target/stretch), weekly performance chart, quarter comparison, Sunday CEO review with approval, create/edit/duplicate/archive
- [x] Tasks (deadline groups, repeat, reschedule, goal link) and Inbox / idea vault
- [x] Calendar: today, week (drag and drop, time-block tasks), month, quarter, year, day history sheet, conflict + capacity gates, free-time suggestions, search/filter, timezone-aware
- [x] Wellness: meals, sleep, water, mood, energy, hygiene link, workouts with sets/reps/weights, editable gym / no-equipment / portable templates, weekly + quarterly progress, care inventory, therapy scheduling
- [x] Money (manual + CSV): accounts, transactions, bills and subscriptions, revenue by stage, housing readiness calculator, savings milestones, 72-hour wishlist, watchdog alerts, weekly report, 30-day cash forecast
- [x] Journal with five reflection questions and relationship/boundary/therapy prompts; private
- [x] Settings: profile, timezone, theme, motion, execution goal, capacity, costs table, integration truth table, export, erase, account deletion, audit log
- [x] PWA manifest + service worker (shell only), noindex, text/visual notifications only

### Phase 2 — Revenue infrastructure (not started)
- [ ] Solar CRM (15 stages), commission calculator, daily queues, confirmation templates
- [ ] Brand CRM, discovery/compatibility scoring, pitch drafting, approval queue, approved sending, follow-ups at 3/7/14 days, reply categorisation, suppression and opt-out handling

### Phase 3 — Personal automation (not started)
- [ ] Google Calendar and Gmail via OAuth; bank data provider; AI briefing; scheduled workflows with history, retries and error logs; offline write queue

### Phase 4 — Expansion (not started)
- [ ] Content Radar and Studio, Second Brain, Creative Career, FTHR HQ, advanced analytics

## 7. Credentials and permissions needed, by phase

| Phase | Needed from Kyla | Cost note |
| --- | --- | --- |
| 1 | Run the migration once in Supabase SQL Editor. Nothing else. | $0 |
| 2 | Her solar compensation structure (rates, CAP/install rates, payment lag, clawbacks); employer's rules on which systems may be used for customer outreach; an email sending provider key and a verified sending domain; physical postal address and sender identity for the footer | Email provider has a free tier; sending domain may cost |
| 3 | Google OAuth client (Calendar, Gmail read); an AI provider key and a monthly spending cap; a bank data provider decision | AI is usage-based; bank providers charge per connection. Each needs explicit approval before activation. |
