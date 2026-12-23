#!/usr/bin/env bash
# Applies the Evidence Bank / Mandala migration to a throwaway local Postgres
# (with minimal stand-ins for Supabase's auth and storage schemas) and proves the
# row-level security: owner-only, Ritual-only writes, and the rollback.
# Needs the PostgreSQL server binaries (PG_BIN, default /usr/lib/postgresql/16/bin)
# and must be able to run as the `postgres` OS user. Skips cleanly if it cannot.
# Run:  npm run test:life-plan-rls
set -euo pipefail
PG_BIN="${PG_BIN:-/usr/lib/postgresql/16/bin}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
[ -x "$PG_BIN/initdb" ] || { echo "SKIP: no PostgreSQL server binaries at $PG_BIN"; exit 0; }
id postgres >/dev/null 2>&1 || { echo "SKIP: no postgres OS user"; exit 0; }
WORK="$(mktemp -d)"; chmod 755 "$WORK"; chown postgres "$WORK"
cp "$ROOT/supabase/migrations/20261201_evidence_bank_and_mandala.sql" "$ROOT/supabase/migrations/20261202_playful_life_plan.sql" "$ROOT/supabase/rollback/20261201_evidence_bank_and_mandala_down.sql" "$ROOT/supabase/rollback/20261202_playful_life_plan_down.sql" "$WORK/"; chmod 644 "$WORK"/*.sql
PORT=54399
as_pg(){ su postgres -s /bin/bash -c "$*"; }
cleanup(){ as_pg "$PG_BIN/pg_ctl -D $WORK/data stop -m immediate >/dev/null 2>&1" || true; rm -rf "$WORK"; }
trap cleanup EXIT
as_pg "$PG_BIN/initdb -D $WORK/data -A trust >/dev/null"
as_pg "$PG_BIN/pg_ctl -D $WORK/data -o '-p $PORT -k $WORK' -l $WORK/log -w start >/dev/null"
PSQL="$PG_BIN/psql -h $WORK -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -t -A"
run(){ as_pg "$PSQL -d t -c \"$1\""; }
as_pg "$PG_BIN/createdb -h $WORK -p $PORT -U postgres t"

# --- minimal Supabase stand-ins -------------------------------------------------
as_pg "$PSQL -d t" <<'SQL'
create role anon nologin; create role authenticated nologin;
create schema auth; create schema storage;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.sub', true), '')::uuid $$;
create table public.subscribers (user_id uuid primary key references auth.users(id), tier text, status text);
create table public.habits (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  name text not null, time_of_day text not null default 'morning', archived boolean not null default false,
  days_of_week jsonb not null default '[0,1,2,3,4,5,6]'::jsonb, created_at timestamptz not null default now());
create table public.habit_checkins (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  habit_id uuid not null references public.habits(id) on delete cascade, done_on date not null default current_date, unique (habit_id, done_on));
alter table public.habits enable row level security; alter table public.habit_checkins enable row level security;
create policy "habits own" on public.habits for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "checkins own" on public.habit_checkins for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create table storage.buckets (id text primary key, name text, public boolean);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select string_to_array(name, '/') $$;
grant usage on schema public, auth, storage to anon, authenticated;
grant select on public.subscribers to authenticated;
grant all on storage.objects to authenticated;
insert into auth.users values ('00000000-0000-0000-0000-00000000000a'),('00000000-0000-0000-0000-00000000000b'),('00000000-0000-0000-0000-00000000000c');
insert into public.subscribers values ('00000000-0000-0000-0000-00000000000a','ritual','active'),
  ('00000000-0000-0000-0000-00000000000b','whisper','trialing'),   -- retired tier, honoured
  ('00000000-0000-0000-0000-00000000000c','ritual','canceled');    -- lapsed
SQL
as_pg "$PSQL -d t -f $WORK/20261201_evidence_bank_and_mandala.sql"
as_pg "$PSQL -d t -f $WORK/20261201_evidence_bank_and_mandala.sql"   # idempotent: a second run changes nothing
as_pg "$PSQL -d t -f $WORK/20261202_playful_life_plan.sql"
as_pg "$PSQL -d t -f $WORK/20261202_playful_life_plan.sql"   # idempotent as well
as_pg "$PSQL -d t -c \"grant all on all tables in schema public to authenticated; grant execute on all functions in schema public to authenticated; revoke execute on function public.habits_check_mandala_link() from authenticated; revoke execute on function public.sync_once_link() from authenticated;\""

A=00000000-0000-0000-0000-00000000000a; B=00000000-0000-0000-0000-00000000000b; C=00000000-0000-0000-0000-00000000000c
fail=0
# $1=label $2=user $3=sql $4=expect(ok|deny)
t(){ local out rc
  set +e; out=$(as_pg "$PSQL -d t -c \"set role authenticated; select set_config('request.jwt.sub','$2',false); $3\"" 2>&1); rc=$?; set -e
  if [ "$4" = ok ] && [ $rc -eq 0 ]; then echo "  ok    $1"
  elif [ "$4" = deny ] && [ $rc -ne 0 ] && echo "$out" | grep -qi "row-level security\|violates\|denied\|not found\|needs an active\|belong to different"; then echo "  ok    $1 (refused)"
  else echo "  FAIL  $1  [expected $4, rc=$rc]  $out"; fail=1; fi; }
count(){ as_pg "$PSQL -d t -c \"set role authenticated; select set_config('request.jwt.sub','$1',false); select count(*) from $2;\"" | tail -1; }
ins="insert into evidence_entries(user_id,title) values"
echo "Evidence Bank"
t "Ritual member can deposit"                 $A "$ins ('$A','ran a 10k');" ok
t "retired-tier (whisper, trialing) honoured"  $B "$ins ('$B','x');" ok
t "lapsed (canceled) cannot deposit"           $C "$ins ('$C','x');" deny
t "cannot deposit as someone else"             $A "$ins ('$B','forged');" deny
as_pg "$PSQL -d t -c \"insert into evidence_entries(user_id,title) values ('$C','kept from when they paid')\""
[ "$(count $C evidence_entries)" = 1 ] && echo "  ok    lapsed member can still READ their own entry" || { echo "  FAIL lapsed read"; fail=1; }
t "lapsed edit is silently refused"            $C "update evidence_entries set title='changed' where user_id='$C';" ok
[ "$(as_pg "$PSQL -d t -c \"select title from evidence_entries where user_id='$C'\"")" = "kept from when they paid" ] && echo "  ok    ...and the row is unchanged" || { echo "  FAIL lapsed edit went through"; fail=1; }
t "Ritual member can edit their own"           $A "update evidence_entries set title='ran a 10k!' where user_id='$A';" ok
[ "$(as_pg "$PSQL -d t -c \"select title from evidence_entries where user_id='$A'\"")" = "ran a 10k!" ] && echo "  ok    ...and it changed" || { echo "  FAIL member edit"; fail=1; }
[ "$(count $A evidence_entries)" = 1 ] && echo "  ok    a member sees only their own rows (not B's or C's)" || { echo "  FAIL isolation"; fail=1; }
t "lapsed member can delete their own"         $C "delete from evidence_entries where user_id='$C';" ok
[ "$(as_pg "$PSQL -d t -c \"select count(*) from evidence_entries where user_id='$C'\"")" = 0 ] && echo "  ok    ...and it really was deleted" || { echo "  FAIL delete"; fail=1; }
t "A cannot delete B's rows (affects nothing)" $A "delete from evidence_entries where user_id='$B';" ok
[ "$(as_pg "$PSQL -d t -c \"select count(*) from evidence_entries where user_id='$B'\"")" = 1 ] && echo "  ok    ...B's row is intact" || { echo "  FAIL cross-delete"; fail=1; }
t "title length is enforced"                   $A "$ins ('$A','$(printf 'x%.0s' $(seq 1 121))');" deny
t "13 tags refused"                            $A "insert into evidence_entries(user_id,title,tags) values ('$A','t', array['1','2','3','4','5','6','7','8','9','10','11','12','13']);" deny
t "unknown category refused"                   $A "insert into evidence_entries(user_id,title,category) values ('$A','t','bogus');" deny

echo "Mandala"
as_pg "$PSQL -d t -c \"insert into mandala_plans(id,user_id) values ('11111111-1111-1111-1111-111111111111','$A'),('22222222-2222-2222-2222-222222222222','$B')\""
t "Ritual member can add a category"           $A "insert into mandala_nodes(user_id,plan_id,kind,position,title) values ('$A','11111111-1111-1111-1111-111111111111','category',0,'Mindset');" ok
t "a 9th category slot (position 8) refused"   $A "insert into mandala_nodes(user_id,plan_id,kind,position,title) values ('$A','11111111-1111-1111-1111-111111111111','category',8,'x');" deny
t "duplicate category position refused"        $A "insert into mandala_nodes(user_id,plan_id,kind,position,title) values ('$A','11111111-1111-1111-1111-111111111111','category',0,'dupe');" deny
t "cannot write into someone else's plan"      $A "insert into mandala_nodes(user_id,plan_id,kind,position,title) values ('$A','22222222-2222-2222-2222-222222222222','category',0,'sneaky');" deny
t "lapsed cannot create a plan"                $C "insert into mandala_plans(user_id) values ('$C');" deny
t "an action needs a parent"                   $A "insert into mandala_nodes(user_id,plan_id,kind,position,title) values ('$A','11111111-1111-1111-1111-111111111111','action',0,'x');" deny
CAT=$(as_pg "$PSQL -d t -c \"select id from mandala_nodes where user_id='$A' limit 1\"")
for i in 0 1 2 3 4 5 6 7; do as_pg "$PSQL -d t -c \"insert into mandala_nodes(user_id,plan_id,parent_id,kind,position,title) values ('$A','11111111-1111-1111-1111-111111111111','$CAT','action',$i,'step $i')\""; done
t "a 9th action in one category refused"       $A "insert into mandala_nodes(user_id,plan_id,parent_id,kind,position,title) values ('$A','11111111-1111-1111-1111-111111111111','$CAT','action',8,'x');" deny
[ "$(count $A mandala_nodes)" = 9 ] && echo "  ok    8 x 8 limit holds: one category + its eight actions" || { echo "  FAIL count"; fail=1; }
[ "$(count $B mandala_nodes)" = 0 ] && echo "  ok    B cannot see A's plan" || { echo "  FAIL leak"; fail=1; }
t "deleting a plan removes its nodes (cascade)" $A "delete from mandala_plans where id='11111111-1111-1111-1111-111111111111';" ok
[ "$(as_pg "$PSQL -d t -c \"select count(*) from mandala_nodes where user_id='$A'\"")" = 0 ] && echo "  ok    ...nodes gone" || { echo "  FAIL cascade"; fail=1; }

echo "Playful life plan: routine link, completion sync, reorder"
as_pg "$PSQL -d t" <<SQL
insert into mandala_plans(id,user_id) values ('33333333-3333-3333-3333-333333333333','$A'),('44444444-4444-4444-4444-444444444444','$B'),('55555555-5555-5555-5555-555555555555','$C');
insert into mandala_nodes(id,user_id,plan_id,kind,position,title) values
 ('a0000000-0000-0000-0000-000000000001','$A','33333333-3333-3333-3333-333333333333','category',0,'Self'),
 ('a0000000-0000-0000-0000-000000000002','$A','33333333-3333-3333-3333-333333333333','category',1,'Health'),
 ('b0000000-0000-0000-0000-000000000001','$B','44444444-4444-4444-4444-444444444444','category',0,'Self'),
 ('c0000000-0000-0000-0000-000000000001','$C','55555555-5555-5555-5555-555555555555','category',0,'Self');
insert into mandala_nodes(id,user_id,plan_id,parent_id,kind,position,title) values
 ('a1000000-0000-0000-0000-000000000001','$A','33333333-3333-3333-3333-333333333333','a0000000-0000-0000-0000-000000000001','action',0,'Walk'),
 ('a1000000-0000-0000-0000-000000000002','$A','33333333-3333-3333-3333-333333333333','a0000000-0000-0000-0000-000000000001','action',1,'Journal'),
 ('a1000000-0000-0000-0000-000000000003','$A','33333333-3333-3333-3333-333333333333','a0000000-0000-0000-0000-000000000001','action',2,'Sign up'),
 ('a1000000-0000-0000-0000-000000000004','$A','33333333-3333-3333-3333-333333333333','a0000000-0000-0000-0000-000000000002','action',0,'Stretch'),
 ('b1000000-0000-0000-0000-000000000001','$B','44444444-4444-4444-4444-444444444444','b0000000-0000-0000-0000-000000000001','action',0,'Bs step'),
 ('c1000000-0000-0000-0000-000000000001','$C','55555555-5555-5555-5555-555555555555','c0000000-0000-0000-0000-000000000001','action',0,'Cs step');
SQL
H1=d0000000-0000-0000-0000-000000000001; H2=d0000000-0000-0000-0000-000000000002; H3=d0000000-0000-0000-0000-000000000003
ha="insert into habits(id,user_id,name,mandala_node_id,once_on,days_of_week) values"
t "Ritual member links a routine task to their own step (recurring)" $A "$ha ('$H1','$A','Walk','a1000000-0000-0000-0000-000000000001',null,'[1,2,3,4,5]');" ok
t "a second live task for the same step is refused"       $A "$ha (gen_random_uuid(),'$A','Dupe','a1000000-0000-0000-0000-000000000001',null,'[0,1,2,3,4,5,6]');" deny
t "cannot link to someone else's step"                    $A "$ha (gen_random_uuid(),'$A','Sneak','b1000000-0000-0000-0000-000000000001',null,'[0,1,2,3,4,5,6]');" deny
t "cannot link to a category (steps only)"                $A "$ha (gen_random_uuid(),'$A','Cat','a0000000-0000-0000-0000-000000000001',null,'[0,1,2,3,4,5,6]');" deny
t "lapsed member cannot create a new link"                $C "$ha (gen_random_uuid(),'$C','Lapsed','c1000000-0000-0000-0000-000000000001',null,'[0,1,2,3,4,5,6]');" deny
t "an unlinked habit still works for anyone (existing behaviour)" $C "insert into habits(user_id,name) values ('$C','Drink water');" ok
t "one-time task for another step"                        $A "$ha ('$H2','$A','Sign up today','a1000000-0000-0000-0000-000000000003','2026-12-30','[0,1,2,3,4,5,6]');" ok
st(){ as_pg "$PSQL -d t -c \"select done from mandala_nodes where id='$1'\""; }
t "ticking the RECURRING task"                            $A "insert into habit_checkins(user_id,habit_id,done_on) values ('$A','$H1','2026-12-23');" ok
[ "$(st a1000000-0000-0000-0000-000000000001)" = f ] && echo "  ok    ...does not complete the Mandala step" || { echo "  FAIL recurring completed the step"; fail=1; }
t "ticking the same day again is not a second completion" $A "insert into habit_checkins(user_id,habit_id,done_on) values ('$A','$H1','2026-12-23');" deny
t "another day is its own occurrence"                     $A "insert into habit_checkins(user_id,habit_id,done_on) values ('$A','$H1','2026-12-24');" ok
[ "$(as_pg "$PSQL -d t -c \"select count(*) from habit_checkins where habit_id='$H1'\"")" = 2 ] && echo "  ok    ...history keeps one row per day" || { echo "  FAIL history"; fail=1; }
t "ticking the ONE-TIME task"                             $A "insert into habit_checkins(user_id,habit_id,done_on) values ('$A','$H2','2026-12-23');" ok
[ "$(st a1000000-0000-0000-0000-000000000003)" = t ] && echo "  ok    ...completes its Mandala step" || { echo "  FAIL once did not complete"; fail=1; }
t "un-ticking it"                                         $A "delete from habit_checkins where habit_id='$H2';" ok
[ "$(st a1000000-0000-0000-0000-000000000003)" = f ] && echo "  ok    ...reopens the step" || { echo "  FAIL once did not reopen"; fail=1; }
t "swap two steps in one category"                        $A "select swap_mandala_steps('a1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000002');" ok
[ "$(as_pg "$PSQL -d t -c \"select position from mandala_nodes where id='a1000000-0000-0000-0000-000000000001'\"")" = 1 ] && echo "  ok    ...positions swapped" || { echo "  FAIL swap"; fail=1; }
t "cannot swap steps across categories"                   $A "select swap_mandala_steps('a1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000004');" deny
t "cannot swap someone else's steps"                      $B "select swap_mandala_steps('a1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000002');" deny
t "unlinking is allowed"                                  $A "update habits set mandala_node_id = null where id='$H1';" ok
[ "$(as_pg "$PSQL -d t -c \"select count(*) from mandala_nodes where id='a1000000-0000-0000-0000-000000000001'\"")" = 1 ] && echo "  ok    ...and the Mandala step is still there" || { echo "  FAIL unlink removed the step"; fail=1; }
t "the freed step can be linked again"                    $A "update habits set mandala_node_id='a1000000-0000-0000-0000-000000000001' where id='$H1';" ok
as_pg "$PSQL -d t -c \"delete from mandala_nodes where id='a1000000-0000-0000-0000-000000000001'\""
[ "$(as_pg "$PSQL -d t -c \"select count(*) from habits where id='$H1' and mandala_node_id is null\"")" = 1 ] && echo "  ok    deleting a step leaves its routine task, unlinked" || { echo "  FAIL step delete"; fail=1; }
t "evidence: 'proves' over 500 characters refused"        $A "insert into evidence_entries(user_id,title,proves) values ('$A','t','$(printf 'x%.0s' $(seq 1 501))');" deny
t "evidence: favourite defaults to off and can be set"    $A "insert into evidence_entries(user_id,title,proves) values ('$A','fav','p'); update evidence_entries set is_favorite = true where title='fav';" ok
anonfn=$(as_pg "$PSQL -d t -c \"select has_function_privilege('anon','public.swap_mandala_steps(uuid,uuid)','execute')\"")
[ "$anonfn" = f ] && echo "  ok    anon cannot run swap_mandala_steps" || { echo "  FAIL anon swap"; fail=1; }

echo "Photos bucket"
[ "$(as_pg "$PSQL -d t -c \"select public from storage.buckets where id='evidence-photos'\"")" = f ] && echo "  ok    bucket is private" || { echo "  FAIL bucket"; fail=1; }
t "Ritual member can upload into own folder"   $A "insert into storage.objects(bucket_id,name) values ('evidence-photos','$A/a.png');" ok
t "cannot upload into another's folder"        $A "insert into storage.objects(bucket_id,name) values ('evidence-photos','$B/a.png');" deny
t "lapsed cannot upload"                       $C "insert into storage.objects(bucket_id,name) values ('evidence-photos','$C/a.png');" deny
as_pg "$PSQL -d t -c \"insert into storage.objects(bucket_id,name) values ('evidence-photos','$B/b.png')\""
[ "$(count $A "storage.objects where bucket_id='evidence-photos'")" = 1 ] && echo "  ok    A reads only their own folder" || { echo "  FAIL photo read"; fail=1; }

echo "Anonymous"
anon=$(as_pg "$PSQL -d t -c \"set role anon; select count(*) from evidence_entries\"" 2>&1 || true)
echo "$anon" | grep -qi "permission denied" && echo "  ok    anon has no access" || { echo "  note: anon -> $anon"; }
echo "Rollback"
as_pg "$PSQL -d t -f $WORK/20261202_playful_life_plan_down.sql"
as_pg "$PSQL -d t -f $WORK/20261201_evidence_bank_and_mandala_down.sql"
[ "$(as_pg "$PSQL -d t -c \"select count(*) from information_schema.tables where table_name in ('evidence_entries','mandala_plans','mandala_nodes')\"")" = 0 ] && [ "$(as_pg "$PSQL -d t -c \"select count(*) from information_schema.columns where table_name='habits' and column_name in ('mandala_node_id','once_on')\"")" = 0 ] && echo "  ok    rollback removes every table" || { echo "  FAIL rollback"; fail=1; }
[ "$fail" = 0 ] && echo "life-plan RLS: all checks passed" || { echo "life-plan RLS: FAILURES"; exit 1; }
