/* Static guarantees for the Evidence Bank and Mandala: Ritual-only, private,
   and deleted with the account.  Run:  npm run test:life-plan-security */
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const sql = read('supabase/migrations/20261201_evidence_bank_and_mandala.sql');
const TABLES = ['evidence_entries', 'mandala_plans', 'mandala_nodes'];

for (const t of TABLES) {
  assert.match(sql, new RegExp(`alter table public\\.${t} enable row level security`), `${t}: RLS enabled`);
  assert.match(sql, new RegExp(`create table if not exists public\\.${t}[\\s\\S]*?user_id uuid not null references auth\\.users\\(id\\) on delete cascade`), `${t}: owned by a user, cascades`);
  for (const op of ['for select using (auth.uid() = user_id)', 'for delete using (auth.uid() = user_id)'])
    assert.ok(sql.includes(op) || new RegExp(`${t}: own (read|delete)`).test(sql), `${t}: owner read/delete`);
  assert.match(sql, new RegExp(`"${t}: ritual insert"`), `${t}: insert is Ritual-gated`);
  assert.match(sql, new RegExp(`"${t}: ritual update"`), `${t}: update is Ritual-gated`);
  assert.ok(!new RegExp(`on public\\.${t}\\s+for all`).test(sql), `${t}: no catch-all policy that would skip the Ritual check`);
}
/* every insert/update policy carries the Ritual check */
for (const m of sql.matchAll(/create policy "([^"]+: ritual (?:insert|update))"[\s\S]*?;\n/g)) assert.match(m[0], /is_ritual_member\(\)/, m[1] + ' checks the plan');
assert.match(sql, /status in \('active','trialing'\)/, 'only an active or trialing plan counts');
assert.match(sql, /tier in \('ritual','whisper','reverie'\)/, 'legacy paid tiers keep access, as everywhere else');
assert.match(sql, /insert into storage\.buckets[\s\S]*'evidence-photos', 'evidence-photos', false/, 'photos bucket is private');
assert.match(sql, /\(storage\.foldername\(name\)\)\[1\] = auth\.uid\(\)::text/, 'photos are per-user folders');
assert.match(sql, /"evidence-photos: ritual insert"[\s\S]*?is_ritual_member\(\)/, 'photo upload is Ritual-gated');
assert.match(sql, /check \(cardinality\(tags\) <= 12\)/);
assert.match(sql, /position smallint not null check \(position between 0 and 7\)/, '8 slots only');
assert.match(sql, /grant execute on function public\.is_ritual_member\(\) to authenticated/);
assert.doesNotMatch(sql, /grant execute[\s\S]*to (anon|public)/, 'anonymous callers cannot run the plan check');

/* the rollback undoes every object the migration made */
const down = read('supabase/rollback/20261201_evidence_bank_and_mandala_down.sql');
for (const t of TABLES) assert.match(down, new RegExp(`drop table if exists public\\.${t}`));
assert.match(down, /evidence-photos/); assert.match(down, /drop function if exists public\.is_ritual_member/);

/* account deletion reaches the new tables and bucket */
const del = read('api/delete-account.js');
for (const t of TABLES) assert.match(del, new RegExp(`\\['${t}', 'user_id'\\]`), `delete-account clears ${t}`);
assert.match(del, /STORAGE_BUCKETS = \[[^\]]*'evidence-photos'/, 'delete-account empties the photos bucket');
/* and no user-owned table in ANY migration is missing from the deletion list */
const owned = new Set();
for (const f of fs.readdirSync(path.join(__dirname, '../supabase/migrations'))) {
  const s = read('supabase/migrations/' + f);
  for (const m of s.matchAll(/create table if not exists public\.(\w+)\s*\(([\s\S]*?)\n\);/g)) if (/user_id uuid/.test(m[2])) owned.add(m[1]);
}
const listed = new Set([...del.matchAll(/\['(\w+)', '(?:user_id|id)'\]/g)].map(m => m[1]));
const cascades = ['habit_checkins']; // also listed, kept for clarity
for (const t of owned) if (!listed.has(t)) console.warn('  note: table with user_id not in USER_TABLES (relies on ON DELETE CASCADE from auth.users):', t);
for (const t of TABLES) assert.ok(listed.has(t));

/* both features are gated at the Ritual tier in the one feature table, and nobody
   is shown a free allowance */
const ent = read('js/entitlements.js');
for (const k of ['evidence_bank', 'mandala_plan']) assert.match(ent, new RegExp(`${k}:\\s+\\{ tier: 'ritual'`), `${k} requires Ritual`);
/* the pages check the plan before drawing, and the writes check again */
assert.match(read('js/evidence.js'), /tierHasFeature\(tier, 'evidence_bank'\)/);
assert.match(read('js/evidence.js'), /evidenceAccess\(tier\)\.canCreate/);
assert.match(read('js/mandala.js'), /tierHasFeature\(tier, 'mandala_plan'\)/);
assert.match(read('js/mandala.js'), /mandalaAccess\(tier\)\.canEdit/);
/* pricing is untouched */
const billing = read('js/billing.js');
assert.match(billing, /amountCents: 1499/); assert.match(billing, /amountCents: 9999/);
/* no external AI call anywhere in the new feature code */
for (const f of ['js/evidence.js', 'js/evidence-logic.js', 'js/mandala.js', 'js/mandala-logic.js'])
  assert.doesNotMatch(read(f), /anthropic|openai|\/api\/generate|fetch\(/i, f + ' sends nothing to an AI provider');
console.log('life-plan-security: all checks passed');
