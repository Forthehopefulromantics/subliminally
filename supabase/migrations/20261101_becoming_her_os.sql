-- Becoming Her OS — Phase 1 schema.
-- Run once in Supabase -> SQL Editor. Safe to re-run (everything is "if not exists").
--
-- Every table is owned by one person (user_id = auth.uid()), has row-level
-- security so nobody can read or write anyone else's rows, keeps an updated_at
-- stamp, and writes a content-free audit entry (table, row id, operation, time)
-- on every change. Journal text and finance details never go into the audit log.
--
-- Money is numeric(12,2) dollars. Dates are plain `date`s in the person's own
-- timezone; instants (calendar events) are timestamptz.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- tables

create table if not exists public.os_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- A 12 Week Year plan. start_date..end_date is the 12 weeks; review_end_date is
-- the quarterly-review tail (e.g. Mar 29-31).
create table if not exists public.os_cycles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  start_date date not null,
  end_date date not null,
  review_end_date date,
  status text not null default 'active' check (status in ('draft','active','archived')),
  data jsonb not null default '{}'::jsonb,   -- vision, anti_vision, identity[], constraints[], weekly_target, income_targets
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.os_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  cycle_id uuid not null references public.os_cycles(id) on delete cascade,
  title text not null,
  area text not null default 'life',
  kind text not null default 'lag' check (kind in ('lag','lead')),
  source text not null default 'manual',     -- manual | binary | deals_earned_solar | deals_signed_brand | housing_savings | workouts
  target numeric,
  stretch numeric,
  current numeric not null default 0,
  unit text,
  weight numeric not null default 1,
  sort int not null default 0,
  data jsonb not null default '{}'::jsonb,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Weekly lead actions. Weekly execution is scored from these.
create table if not exists public.os_tactics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  cycle_id uuid not null references public.os_cycles(id) on delete cascade,
  goal_id uuid references public.os_goals(id) on delete set null,
  title text not null,
  area text not null default 'life',
  source text not null default 'manual',     -- manual | workouts | routine:<key> | meals
  unit text,
  weekly_target numeric not null default 1,
  weight numeric not null default 1,
  sort int not null default 0,
  data jsonb not null default '{}'::jsonb,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.os_tactic_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tactic_id uuid not null references public.os_tactics(id) on delete cascade,
  log_date date not null,
  amount numeric not null default 1,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.os_milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  cycle_id uuid not null references public.os_cycles(id) on delete cascade,
  goal_id uuid references public.os_goals(id) on delete set null,
  level text not null check (level in ('monthly','weekly')),
  period int not null,                        -- month 1..3 of the cycle, or week 1..12
  title text not null,
  done boolean not null default false,
  done_at timestamptz,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.os_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  notes text,
  status text not null default 'todo' check (status in ('todo','doing','done','dropped')),
  priority smallint not null default 0,       -- 0 normal, 1 = one of today's top three
  due_date date,
  scheduled_date date,
  est_minutes int,
  area text not null default 'life',
  goal_id uuid references public.os_goals(id) on delete set null,
  repeat text,                                -- null | daily | weekdays | weekly | monthly
  completed_at timestamptz,
  sort int not null default 0,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists os_tasks_user_status on public.os_tasks (user_id, status, scheduled_date);

create table if not exists public.os_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  all_day boolean not null default false,
  kind text not null default 'block',         -- appointment | block | deadline | routine | therapy | class
  area text not null default 'life',
  location text,
  notes text,
  status text not null default 'planned' check (status in ('planned','done','skipped')),
  external_id text,                           -- reserved for Google Calendar sync (Phase 3)
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists os_events_user_start on public.os_events (user_id, start_at);

create table if not exists public.os_day_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  log_date date not null,
  mode text,                                  -- survival | standard | expansion
  protected text check (protected in ('rest','safety','health')),  -- a protected day is never scored against her
  note text,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, log_date)
);

create table if not exists public.os_routine_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  mode text not null check (mode in ('survival','standard','expansion')),
  anchor text not null default 'anytime',     -- wake | before_work | lunch | work_done | bed | anytime
  title text not null,
  area text not null default 'life',
  key text,
  is_core boolean not null default false,
  sort int not null default 0,
  enabled boolean not null default true,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- item_id is deliberately not a foreign key: deleting or editing a routine item
-- must never erase the history of having done it, so the title is snapshotted.
create table if not exists public.os_routine_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  log_date date not null,
  item_id uuid not null,
  item_title text not null,
  mode text,
  area text,
  key text,
  done_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, log_date, item_id)
);

create table if not exists public.os_workout_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  kind text not null default 'gym',           -- gym | no-equipment | portable | volleyball | recovery
  portable boolean not null default false,
  exercises jsonb not null default '[]'::jsonb,  -- [{name, sets, reps, weight}]
  notes text,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.os_workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  log_date date not null,
  kind text not null default 'gym',
  title text not null,
  template_id uuid,
  duration_min int,
  exercises jsonb not null default '[]'::jsonb,  -- [{name, sets:[{reps, weight}]}]
  notes text,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists os_workouts_user_date on public.os_workouts (user_id, log_date);

create table if not exists public.os_wellness_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  log_date date not null,
  sleep_hours numeric,
  water_count int not null default 0,
  meals jsonb not null default '[]'::jsonb,   -- three slots: [{slot, text, done}]
  mood smallint,
  energy smallint,
  notes text,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, log_date)
);

create table if not exists public.os_care_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  category text not null default 'skincare',
  status text not null default 'ok' check (status in ('ok','low','out')),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.os_fin_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  kind text not null check (kind in ('checking','savings','credit','cash','emergency','housing','tax','debt')),
  balance numeric(12,2) not null default 0,   -- credit/debt: the amount owed, as a positive number
  credit_limit numeric(12,2),
  institution text,
  source text not null default 'manual',      -- manual | csv | provider (provider = Phase 3)
  data jsonb not null default '{}'::jsonb,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.os_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  account_id uuid references public.os_fin_accounts(id) on delete set null,
  txn_date date not null,
  amount numeric(12,2) not null,              -- negative = money out, positive = money in
  description text not null,
  category text not null default 'uncategorized',
  is_business boolean not null default false,
  is_discretionary boolean not null default false,
  source text not null default 'manual',
  dedupe_hash text,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists os_transactions_dedupe on public.os_transactions (user_id, dedupe_hash) where dedupe_hash is not null;
create index if not exists os_transactions_user_date on public.os_transactions (user_id, txn_date);

create table if not exists public.os_recurring (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  kind text not null check (kind in ('bill','subscription','debt','income')),
  amount numeric(12,2) not null default 0,
  cadence text not null default 'monthly' check (cadence in ('weekly','biweekly','monthly','quarterly','yearly')),
  next_due date,
  account_id uuid references public.os_fin_accounts(id) on delete set null,
  autopay boolean not null default false,
  status text not null default 'active' check (status in ('active','paused','cancelled')),
  category text,
  is_business boolean not null default false,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per deal. projected / signed / earned / received are four separate
-- columns that are never added together, so one deal can never be counted twice.
create table if not exists public.os_deals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  stream text not null check (stream in ('solar','brand','product','other')),
  title text not null,
  counterparty text,
  stage text not null default 'projected' check (stage in ('projected','signed','earned','received','lost')),
  projected numeric(12,2) not null default 0,
  signed numeric(12,2) not null default 0,
  earned numeric(12,2) not null default 0,
  received numeric(12,2) not null default 0,
  signed_date date,
  earned_date date,
  received_date date,
  notes text,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.os_wishlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  item text not null,
  price numeric(12,2) not null default 0,
  reason text,
  cool_off_until timestamptz not null,
  status text not null default 'waiting' check (status in ('waiting','bought','passed')),
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.os_captures (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('task','expense','idea','note','contact','opportunity')),
  body text not null,
  status text not null default 'inbox' check (status in ('inbox','processed','dismissed')),
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Private. Never sent to an outside service, never included in a report.
create table if not exists public.os_journal (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  log_date date not null,
  kind text not null default 'reflection',    -- morning | evening | gratitude | reflection | therapy_prep | friendship | boundaries
  body text,
  answers jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.os_audit_log (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  table_name text not null,
  row_id uuid,
  op text not null,
  at timestamptz not null default now()
);
create index if not exists os_audit_user_at on public.os_audit_log (user_id, at desc);

-- ------------------------------------------------- security, stamps, audit

create or replace function public.os_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Content-free: records that a row changed, never what was in it.
create or replace function public.os_audit_trg() returns trigger
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  r := case when tg_op = 'DELETE' then old else new end;
  insert into public.os_audit_log (user_id, table_name, row_id, op)
  values (r.user_id, tg_table_name, r.id, tg_op);
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array[
    'os_settings','os_cycles','os_goals','os_tactics','os_tactic_logs','os_milestones','os_tasks',
    'os_events','os_day_logs','os_routine_items','os_routine_checks','os_workout_templates',
    'os_workouts','os_wellness_logs','os_care_items','os_fin_accounts','os_transactions',
    'os_recurring','os_deals','os_wishlist','os_captures','os_journal'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_owner', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())',
      t || '_owner', t);
    execute format('drop trigger if exists %I on public.%I', t || '_touch', t);
    execute format('create trigger %I before insert or update on public.%I for each row execute function public.os_touch()', t || '_touch', t);
    execute format('drop trigger if exists %I on public.%I', t || '_audit', t);
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.os_audit_trg()', t || '_audit', t);
  end loop;
end $$;

-- The audit log is read-only to its owner. Only the trigger writes to it.
alter table public.os_audit_log enable row level security;
drop policy if exists os_audit_log_read on public.os_audit_log;
create policy os_audit_log_read on public.os_audit_log for select to authenticated using (user_id = auth.uid());

-- ------------------------------------------------------- seed and erase

-- Seeds a brand-new account in one transaction. The payload comes from
-- /api/os?action=seed (server-side, never from public JS): { "os_cycles": [...], ... }
-- Rows carry their own ids so goals can point at their cycle. Runs once: if the
-- person already has settings it does nothing and returns false.
create or replace function public.os_seed(payload jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  t text;
  rows jsonb;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if exists (select 1 from public.os_settings where user_id = uid) then return false; end if;
  foreach t in array array[
    'os_settings','os_cycles','os_goals','os_tactics','os_milestones','os_routine_items',
    'os_workout_templates'
  ] loop
    if payload ? t then
      select coalesce(jsonb_agg(r || jsonb_build_object('user_id', uid, 'created_at', now(), 'updated_at', now())), '[]'::jsonb)
        into rows from jsonb_array_elements(payload -> t) r;
      execute format('insert into public.%I select * from jsonb_populate_recordset(null::public.%I, $1)', t, t) using rows;
    end if;
  end loop;
  return true;
end $$;
revoke all on function public.os_seed(jsonb) from public;
grant execute on function public.os_seed(jsonb) to authenticated;

-- Deletes every Becoming Her OS row the caller owns (not the account itself).
create or replace function public.os_erase_my_data() returns void
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  t text;
begin
  if uid is null then raise exception 'not signed in'; end if;
  foreach t in array array[
    'os_journal','os_captures','os_wishlist','os_deals','os_recurring','os_transactions',
    'os_fin_accounts','os_care_items','os_wellness_logs','os_workouts','os_workout_templates',
    'os_routine_checks','os_routine_items','os_day_logs','os_events','os_tasks','os_milestones',
    'os_tactic_logs','os_tactics','os_goals','os_cycles','os_settings'
  ] loop
    execute format('delete from public.%I where user_id = $1', t) using uid;
  end loop;
  delete from public.os_audit_log where user_id = uid;
end $$;
revoke all on function public.os_erase_my_data() from public;
grant execute on function public.os_erase_my_data() to authenticated;
