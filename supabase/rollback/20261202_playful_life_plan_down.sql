-- Rolls back 20261202_playful_life_plan.sql. Routine tasks that were linked to a
-- Mandala step stay in the routine as ordinary habits (only the link goes);
-- "what this proves" text and favourites on evidence entries are discarded.
drop trigger if exists habit_checkins_sync_once on public.habit_checkins;
drop trigger if exists habits_mandala_link_check on public.habits;
drop function if exists public.sync_once_link();
drop function if exists public.habits_check_mandala_link();
drop function if exists public.swap_mandala_steps(uuid, uuid);
drop index if exists public.habits_mandala_node_unique;
alter table public.habits drop column if exists mandala_node_id;
alter table public.habits drop column if exists once_on;
alter table public.evidence_entries drop column if exists proves;
alter table public.evidence_entries drop column if exists is_favorite;
alter table public.mandala_nodes drop constraint if exists mandala_nodes_step_position_key;
alter table public.mandala_nodes add constraint mandala_nodes_plan_id_parent_id_position_key unique (plan_id, parent_id, position);
