-- Evidence Bank + Mandala Life Plan. Both are Ritual-only.
-- Run once in Supabase -> SQL Editor. Idempotent. Rollback:
-- supabase/rollback/20261201_evidence_bank_and_mandala_down.sql
-- Nothing existing is altered: only new tables, one new private bucket.

-- Is this person on a paid plan right now? Mirrors normalizedTierFromRow() in
-- js/billing.js and tierForUser() in lib/supabase-auth.js: any paid tier
-- (ritual, plus the retired whisper/reverie, honoured as Ritual) whose status is
-- active or trialing. security definer so it can read subscribers regardless of
-- that table's own policies; it only ever answers about auth.uid().
create or replace function public.is_ritual_member()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.subscribers s
    where s.user_id = auth.uid()
      and s.status in ('active','trialing')
      and s.tier in ('ritual','whisper','reverie')
  );
$$;
revoke all on function public.is_ritual_member() from public;
-- Supabase grants new functions to anon by default, which `from public` does not remove.
revoke execute on function public.is_ritual_member() from anon;
grant execute on function public.is_ritual_member() to authenticated;

-- ---------- Evidence Bank ----------
create table if not exists public.evidence_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text check (description is null or char_length(description) <= 4000),
  occurred_on date not null default current_date,
  category text not null default 'moment' check (category in
    ('capability','accomplishment','experience','growth','moment')),
  tags text[] not null default '{}' check (cardinality(tags) <= 12),
  photo_path text,
  mandala_node_id uuid,
  link_kind text check (link_kind in ('affirmation','habit')),
  link_label text check (link_label is null or char_length(link_label) <= 120),
  withdraw_count integer not null default 0,
  last_withdrawn_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists evidence_entries_user_idx on public.evidence_entries (user_id, occurred_on desc);
alter table public.evidence_entries enable row level security;
drop policy if exists "evidence_entries: own read" on public.evidence_entries;
create policy "evidence_entries: own read" on public.evidence_entries
  for select using (auth.uid() = user_id);
-- Reading and deleting stay open to the owner even after a plan lapses: the
-- data is theirs. Creating and editing need Ritual.
drop policy if exists "evidence_entries: ritual insert" on public.evidence_entries;
create policy "evidence_entries: ritual insert" on public.evidence_entries
  for insert with check (auth.uid() = user_id and public.is_ritual_member());
drop policy if exists "evidence_entries: ritual update" on public.evidence_entries;
create policy "evidence_entries: ritual update" on public.evidence_entries
  for update using (auth.uid() = user_id and public.is_ritual_member())
  with check (auth.uid() = user_id and public.is_ritual_member());
drop policy if exists "evidence_entries: own delete" on public.evidence_entries;
create policy "evidence_entries: own delete" on public.evidence_entries
  for delete using (auth.uid() = user_id);

insert into storage.buckets (id, name, public)
  values ('evidence-photos', 'evidence-photos', false)
  on conflict (id) do nothing;
drop policy if exists "evidence-photos: own folder read" on storage.objects;
create policy "evidence-photos: own folder read" on storage.objects
  for select using (bucket_id = 'evidence-photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "evidence-photos: ritual insert" on storage.objects;
create policy "evidence-photos: ritual insert" on storage.objects
  for insert with check (bucket_id = 'evidence-photos' and (storage.foldername(name))[1] = auth.uid()::text and public.is_ritual_member());
drop policy if exists "evidence-photos: own folder delete" on storage.objects;
create policy "evidence-photos: own folder delete" on storage.objects
  for delete using (bucket_id = 'evidence-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- Mandala Life Plan ----------
create table if not exists public.mandala_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'My Mandala Life Plan' check (char_length(title) between 1 and 80),
  vision text check (vision is null or char_length(vision) <= 280),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists mandala_plans_user_idx on public.mandala_plans (user_id, archived);

-- One row per category (kind='category', position 0-7) and per action
-- (kind='action', position 0-7, parent = its category). That is the 8 x 8 = 64.
create table if not exists public.mandala_nodes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id uuid not null references public.mandala_plans(id) on delete cascade,
  parent_id uuid references public.mandala_nodes(id) on delete cascade,
  kind text not null check (kind in ('category','action')),
  position smallint not null check (position between 0 and 7),
  title text check (title is null or char_length(title) <= 120),
  note text check (note is null or char_length(note) <= 1000),
  due_on date,
  done boolean not null default false,
  done_at timestamptz,
  updated_at timestamptz not null default now(),
  check ((kind = 'category' and parent_id is null) or (kind = 'action' and parent_id is not null)),
  unique (plan_id, parent_id, position)
);
-- unique() treats the null parent of categories as distinct, so pin it down.
create unique index if not exists mandala_nodes_category_pos on public.mandala_nodes (plan_id, position) where kind = 'category';
create index if not exists mandala_nodes_plan_idx on public.mandala_nodes (plan_id);

do $$ begin
  alter table public.evidence_entries
    add constraint evidence_entries_mandala_fk foreign key (mandala_node_id)
    references public.mandala_nodes(id) on delete set null;
exception when duplicate_object then null; end $$;

alter table public.mandala_plans enable row level security;
alter table public.mandala_nodes enable row level security;
drop policy if exists "mandala_plans: own read" on public.mandala_plans;
create policy "mandala_plans: own read" on public.mandala_plans for select using (auth.uid() = user_id);
drop policy if exists "mandala_plans: ritual insert" on public.mandala_plans;
create policy "mandala_plans: ritual insert" on public.mandala_plans
  for insert with check (auth.uid() = user_id and public.is_ritual_member());
drop policy if exists "mandala_plans: ritual update" on public.mandala_plans;
create policy "mandala_plans: ritual update" on public.mandala_plans
  for update using (auth.uid() = user_id and public.is_ritual_member())
  with check (auth.uid() = user_id and public.is_ritual_member());
drop policy if exists "mandala_plans: own delete" on public.mandala_plans;
create policy "mandala_plans: own delete" on public.mandala_plans for delete using (auth.uid() = user_id);

drop policy if exists "mandala_nodes: own read" on public.mandala_nodes;
create policy "mandala_nodes: own read" on public.mandala_nodes for select using (auth.uid() = user_id);
drop policy if exists "mandala_nodes: ritual insert" on public.mandala_nodes;
create policy "mandala_nodes: ritual insert" on public.mandala_nodes
  for insert with check (auth.uid() = user_id and public.is_ritual_member()
    and exists (select 1 from public.mandala_plans p where p.id = plan_id and p.user_id = auth.uid()));
drop policy if exists "mandala_nodes: ritual update" on public.mandala_nodes;
create policy "mandala_nodes: ritual update" on public.mandala_nodes
  for update using (auth.uid() = user_id and public.is_ritual_member())
  with check (auth.uid() = user_id and public.is_ritual_member());
drop policy if exists "mandala_nodes: own delete" on public.mandala_nodes;
create policy "mandala_nodes: own delete" on public.mandala_nodes for delete using (auth.uid() = user_id);
