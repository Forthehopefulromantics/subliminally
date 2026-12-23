# Evidence Bank and Mandala Life Plan

Two **Ritual-only** features. Free accounts see each page, a plain explanation of what it is, and the upgrade path — nothing is writable and there is no free allowance.

## What is where
| Piece | File |
|---|---|
| Evidence rules (validation, search, withdraw, access) | `js/evidence-logic.js` |
| Evidence page | `js/evidence.js`, section `#evidence` in `index.html` |
| Mandala rules (grid, progress, export, access) | `js/mandala-logic.js` |
| Mandala page | `js/mandala.js`, section `#mandala` in `index.html` |
| Plan gate (single table) | `FEATURES.evidence_bank`, `FEATURES.mandala_plan` in `js/entitlements.js` |
| Database + RLS + private bucket | `supabase/migrations/20261201_evidence_bank_and_mandala.sql` |
| Account deletion | `api/delete-account.js` (new tables + `evidence-photos` bucket) |

## Permissions
- **Read / export / delete own data:** every signed-in owner, on any plan. A lapsed plan never hides or deletes anything.
- **Create / edit (entries, photos, plans, steps):** active or trialing Ritual (including retired Whisper/Reverie rows, honoured as Ritual like everywhere else). Enforced **in Postgres** by `public.is_ritual_member()` inside the RLS policies, not only in the UI.
- Withdrawing evidence only increments `withdraw_count` / `last_withdrawn_at`. There is no code path from Withdraw to delete.
- Retrieval is a **local keyword/tag search over the person's own entries**. Nothing is sent to an AI provider, so no AI consent is needed for this release. (Tests assert the new code contains no AI/network calls.)

## Configuration (nothing new to set)
No new environment variables, dependencies or Vercel settings. Prices are untouched ($14.99 / $99.99).

### Apply (needs your approval, not done)
1. Supabase → SQL Editor → run `supabase/migrations/20261201_evidence_bank_and_mandala.sql` (idempotent; safe to run twice).
2. Deploy the site. Until step 1 is done the new pages show "couldn't load" for Ritual members; nothing else is affected.

### Roll back
1. Revert/redeploy the previous site build (the pages disappear; nothing else changes).
2. Only if you also want the data gone: export first, empty the `evidence-photos` bucket in Storage, then run `supabase/rollback/20261201_evidence_bank_and_mandala_down.sql`. **This destroys every entry and plan.**

## Tests
| Command | What it proves |
|---|---|
| `npm run test:evidence`, `test:mandala` | validation, search, withdraw never deletes, 8x8 grid, progress, export |
| `npm run test:life-plan-security` | RLS present on every table, every write policy is Ritual-gated, private bucket, deletion lists, pricing unchanged, no AI calls |
| `npm run test:life-plan-rls` | runs the migration on a real throwaway Postgres: owner isolation, free/lapsed/legacy-tier behaviour, 8x8 constraints, bucket policies, idempotency, rollback |
| `npm run test:delete-account` | account deletion still completes with or without the new objects |
| `npm run test:life-plan-e2e` | Playwright, phone + desktop: locked for free, full flows for Ritual, lapse behaviour (serve with `python3 -m http.server 8123`) |

## Not yet built / needs a decision
- Minors: there is still no age data in the app. These features collect only what the person types and share nothing, but age assurance, a minors policy and guardian questions remain open before any wider launch.
- Encryption at rest is Supabase's platform encryption. Column-level or end-to-end encryption is a later option.
- AI-assisted retrieval, the 30-day journey, the unified dashboard and the homepage rewrite are not part of this change.

---

## Playful redesign + Morning Routine link (migration `20261202_playful_life_plan.sql`)

**Apply:** run after `20261201_*`, once, in Supabase SQL Editor. Additive and idempotent; no data is changed.
**Rollback:** `supabase/rollback/20261202_playful_life_plan_down.sql` (routine tasks stay; only the link, "what this proves" text and favorites are dropped).

What changed in the database
- `evidence_entries.proves` (≤500 chars), `evidence_entries.is_favorite`.
- `habits.mandala_node_id` (nullable reference to a Mandala *step*) and `habits.once_on` (date, for one-time tasks). Schedules reuse the existing `habits.days_of_week`; completions reuse `habit_checkins` (one row per task per day, so ticking twice is a no-op).
- One live task per step (partial unique index). A trigger checks that a link points to the caller's own step and needs an active Ritual plan; removing a link is always allowed.
- A trigger completes the step when a **one-time** linked task is ticked (and reopens it if un-ticked). A **recurring** task never completes its step.
- `swap_mandala_steps(a, b)` (security invoker, authenticated only) reorders steps.

Behaviour notes
- Defaults for a *new* plan are now Self, Health, Love, Money, Career, Creativity, Home, Spirit. Existing plans keep their names.
- No reminder-time field: the app has no habit reminder system yet (`habits.reminder_at` exists but nothing sends it), so offering one would be misleading.
- No sound effects exist. Haptics are off until switched on; "Reduce motion" is offered in addition to the OS setting. Shake-to-withdraw is optional and the button always works.
- Marking a one-time step done directly in the Mandala does not tick its routine task.
- Un-archiving a removed routine task (undo) fails with a clear message if that step has been linked to a different task meanwhile.
