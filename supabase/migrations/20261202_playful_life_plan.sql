-- Playful Evidence Bank + Mandala + Morning Routine link. Additive and idempotent.
-- Run once in Supabase -> SQL Editor, after 20261201_evidence_bank_and_mandala.sql.
-- Rollback: supabase/rollback/20261202_playful_life_plan_down.sql
-- Nothing is dropped or rewritten; existing habits and check-ins are untouched.

-- ---------- Evidence Bank: "what does this prove?" and favourites ----------
alter table public.evidence_entries add column if not exists proves text
  check (proves is null or char_length(proves) <= 500);
alter table public.evidence_entries add column if not exists is_favorite boolean not null default false;

-- ---------- Morning Routine: a persistent reference to the Mandala step ----------
-- Schedules already exist on habits (days_of_week, 0=Sunday..6=Saturday) and
-- completions are already one row per habit per day in habit_checkins (unique on
-- habit_id + done_on, so completing twice is a no-op). Only "once" is new.
alter table public.habits add column if not exists mandala_node_id uuid
  references public.mandala_nodes(id) on delete set null;
alter table public.habits add column if not exists once_on date;
-- A step can be linked to one live routine task at a time; unlinking or archiving
-- the task frees it.
create unique index if not exists habits_mandala_node_unique
  on public.habits (mandala_node_id) where mandala_node_id is not null and archived = false;

-- Only your own step, only a step (not a category), and only on Ritual, when a
-- link is created or changed. Removing a link is always allowed, and a lapsed
-- plan keeps the links it already has.
create or replace function public.habits_check_mandala_link()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.mandala_node_id is not null
     and (tg_op = 'INSERT' or new.mandala_node_id is distinct from old.mandala_node_id) then
    if not exists (select 1 from public.mandala_nodes n
                   where n.id = new.mandala_node_id and n.user_id = new.user_id and n.kind = 'action') then
      raise exception 'that Mandala step was not found' using errcode = '42501';
    end if;
    if not public.is_ritual_member() then
      raise exception 'linking a Mandala step needs an active Ritual plan' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists habits_mandala_link_check on public.habits;
create trigger habits_mandala_link_check
  before insert or update of mandala_node_id, user_id on public.habits
  for each row execute function public.habits_check_mandala_link();

-- A ONE-TIME linked task completes its Mandala step when it is ticked (and reopens
-- it if the tick is taken back). A RECURRING linked task never completes the step:
-- each day is its own check-in and the person marks the larger goal done themselves.
-- Idempotent: re-running changes nothing once the step is in the right state.
create or replace function public.sync_once_link()
returns trigger language plpgsql security definer set search_path = public as $$
declare h public.habits%rowtype; hid uuid;
begin
  hid := case when tg_op = 'DELETE' then old.habit_id else new.habit_id end;
  select * into h from public.habits where id = hid;
  if h.id is null or h.mandala_node_id is null or h.once_on is null then return null; end if;
  if tg_op = 'INSERT' then
    update public.mandala_nodes set done = true, done_at = coalesce(done_at, now()), updated_at = now()
      where id = h.mandala_node_id and user_id = h.user_id and done = false;
  else
    update public.mandala_nodes set done = false, done_at = null, updated_at = now()
      where id = h.mandala_node_id and user_id = h.user_id and done = true;
  end if;
  return null;
end $$;
drop trigger if exists habit_checkins_sync_once on public.habit_checkins;
create trigger habit_checkins_sync_once
  after insert or delete on public.habit_checkins
  for each row execute function public.sync_once_link();

-- ---------- Reordering steps ----------
-- The unique (plan, parent, position) key has to be deferrable so two steps can
-- swap places inside one statement.
alter table public.mandala_nodes drop constraint if exists mandala_nodes_plan_id_parent_id_position_key;
alter table public.mandala_nodes drop constraint if exists mandala_nodes_step_position_key;
alter table public.mandala_nodes add constraint mandala_nodes_step_position_key
  unique (plan_id, parent_id, position) deferrable initially immediate;

-- SECURITY INVOKER on purpose: row-level security (owner + Ritual) applies exactly
-- as it does to a direct update.
create or replace function public.swap_mandala_steps(a uuid, b uuid)
returns void language plpgsql as $$
declare pa smallint; pb smallint; ca uuid; cb uuid;
begin
  select position, parent_id into pa, ca from public.mandala_nodes where id = a and kind = 'action';
  select position, parent_id into pb, cb from public.mandala_nodes where id = b and kind = 'action';
  if pa is null or pb is null then raise exception 'step not found' using errcode = '42501'; end if;
  if ca is distinct from cb then raise exception 'steps belong to different categories' using errcode = '22023'; end if;
  set constraints public.mandala_nodes_step_position_key deferred;
  update public.mandala_nodes set position = case when id = a then pb else pa end, updated_at = now()
    where id in (a, b);
end $$;
revoke execute on function public.swap_mandala_steps(uuid, uuid) from public;
revoke execute on function public.swap_mandala_steps(uuid, uuid) from anon;
grant execute on function public.swap_mandala_steps(uuid, uuid) to authenticated;
revoke execute on function public.habits_check_mandala_link() from public, anon, authenticated;
revoke execute on function public.sync_once_link() from public, anon, authenticated;
