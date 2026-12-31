#!/usr/bin/env bash
# Applies the AI usage migration to a throwaway local Postgres and checks the
# limits, including requests arriving at once. Run: npm run test:ai-usage-db
set -euo pipefail
PG_BIN="${PG_BIN:-/usr/lib/postgresql/16/bin}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
[ -x "$PG_BIN/initdb" ] || { echo "SKIP: no PostgreSQL server binaries at $PG_BIN"; exit 0; }
WORK="$(mktemp -d)"; chmod 755 "$WORK"; chown postgres "$WORK"
cp "$ROOT/supabase/migrations/20261231_ai_usage.sql" "$WORK/m.sql"; chmod 644 "$WORK/m.sql"
as_pg(){ su postgres -s /bin/bash -c "$*"; }
trap 'as_pg "$PG_BIN/pg_ctl -D $WORK/data stop -m immediate >/dev/null 2>&1" || true; rm -rf "$WORK"' EXIT
as_pg "$PG_BIN/initdb -D $WORK/data -A trust >/dev/null"
as_pg "$PG_BIN/pg_ctl -D $WORK/data -o '-p 54398 -k $WORK' -l $WORK/log -w start >/dev/null"
P="$PG_BIN/psql -h $WORK -p 54398 -U postgres -d postgres -v ON_ERROR_STOP=1 -q -t -A"
q(){ echo "$1" | as_pg "$P"; }
q "create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users(id uuid primary key);"
as_pg "$P -f $WORK/m.sql"
U=00000000-0000-0000-0000-000000000001
q "insert into auth.users values ('$U')"
res(){ q "select coalesce(reserve_ai_usage('$U','$1','$2',$3,$4,'m',0)->>'error','ok')"; }
check(){ [ "$2" = "$3" ] || { echo "FAIL $1: got $2, wanted $3"; exit 1; }; echo "PASS $1"; }
for i in 1 2 3 4 5 6 7 8; do res serenity k$i 5 100 > "$WORK/r$i" & done; wait
check "8 at once, only 5 get through" "$(cat $WORK/r? | grep -c '^ok')" 5
K=$(q "select generation_key from ai_usage limit 1")
check "a retry of the same list is free of a new generation" "$(res serenity $K 5 100)" ok
check "clone has its own 5" "$(res clone c1 5 100)" ok
for i in 1 2 3 4; do res story s$i 1 9000 >/dev/null; done
check "fifth story refused" "$(res story s5 1 100)" allowance_story
check "character limit" "$(res clone c2 5 20000)" allowance_characters
q "update ai_usage set characters = 0, status = 'failed' where generation_key = 's4'"
check "a released reservation frees the story" "$(res story s6 1 100)" ok
