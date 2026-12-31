-- AI narration allowances. One row per paid generation request.
--   Serenity affirmations: 5 generations a week (weeks start Monday, UTC)
--   Cloned-voice affirmations: 5 generations a week
--   Stories: 4 a month, shared across voices
--   All AI narration: 50,000 characters a month
-- Periods are calendar periods, so cancelling and resubscribing grants nothing,
-- and an annual plan refreshes monthly like a monthly one.

create table if not exists public.ai_usage (
  id             bigint generated always as identity primary key,
  user_id        uuid not null references auth.users(id) on delete cascade,
  kind           text not null check (kind in ('serenity','clone','story','preview')),
  generation_key text not null,
  lines          int  not null default 1,
  characters     int  not null,           -- reserved, then what was actually made
  model_id       text not null,
  status         text not null default 'reserved' check (status in ('reserved','done','failed')),
  est_cost_usd   numeric(10,4) not null default 0,
  actual_cost_usd numeric(10,4),
  created_at     timestamptz not null default now()
);
create index if not exists ai_usage_user_time on public.ai_usage (user_id, created_at);

-- No policies: only the server (service role) reads or writes this.
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;

create or replace function public.ai_usage_summary(p_user uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  with b as (
    select date_trunc('month', now() at time zone 'utc') at time zone 'utc' as month_start,
           date_trunc('week',  now() at time zone 'utc') at time zone 'utc' as week_start
  ), u as (
    -- A reservation nobody settled (the function died) stops counting after 10 minutes.
    select a.* from ai_usage a, b
    where a.user_id = p_user and a.created_at >= least(b.month_start, b.week_start)
      and a.characters > 0
      and (a.status <> 'reserved' or a.created_at > now() - interval '10 minutes')
  )
  select jsonb_build_object(
    'serenity_left',   greatest(0, 5 - (select count(distinct generation_key) from u, b where kind = 'serenity' and created_at >= b.week_start)),
    'clone_left',      greatest(0, 5 - (select count(distinct generation_key) from u, b where kind = 'clone' and created_at >= b.week_start)),
    'story_left',      greatest(0, 4 - (select count(distinct generation_key) from u, b where kind = 'story' and created_at >= b.month_start)),
    'characters_left', greatest(0, 50000 - (select coalesce(sum(characters), 0) from u, b where created_at >= b.month_start)),
    'week_resets_at',  (select (week_start + interval '7 days') from b),
    'month_resets_at', (select ((month_start at time zone 'utc') + interval '1 month') at time zone 'utc' from b)
  );
$$;

-- Checks every limit and takes the allowance in one locked step, so requests
-- arriving together cannot all see the same remaining balance.
create or replace function public.reserve_ai_usage(
  p_user uuid, p_kind text, p_key text, p_lines int, p_characters int, p_model text, p_cost numeric
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  s jsonb;
  used_lines int;
  new_id bigint;
  since timestamptz;
begin
  perform pg_advisory_xact_lock(hashtext('ai_usage:' || p_user::text));
  s := ai_usage_summary(p_user);
  if p_characters > (s->>'characters_left')::int then
    return jsonb_build_object('error', 'allowance_characters', 'usage', s);
  end if;
  if p_kind <> 'preview' then
    since := date_trunc(case when p_kind = 'story' then 'month' else 'week' end, now() at time zone 'utc') at time zone 'utc';
    -- The same generation again (a later batch, or a retry) is not a new one.
    select sum(lines) into used_lines from ai_usage
      where user_id = p_user and kind = p_kind and generation_key = p_key and created_at >= since
        and characters > 0
        and (status <> 'reserved' or created_at > now() - interval '10 minutes');
    if used_lines is null then
      if (s->>(p_kind || '_left'))::int < 1 then
        return jsonb_build_object('error', 'allowance_' || p_kind, 'usage', s);
      end if;
    elsif p_kind <> 'story' and used_lines + p_lines > 25 then
      -- One generation is one affirmation list, not an open ticket.
      return jsonb_build_object('error', 'allowance_' || p_kind, 'usage', s);
    end if;
  end if;
  insert into ai_usage (user_id, kind, generation_key, lines, characters, model_id, est_cost_usd)
    values (p_user, p_kind, p_key, p_lines, p_characters, p_model, p_cost)
    returning id into new_id;
  return jsonb_build_object('id', new_id);
end $$;

revoke all on function public.ai_usage_summary(uuid) from public, anon, authenticated;
revoke all on function public.reserve_ai_usage(uuid,text,text,int,int,text,numeric) from public, anon, authenticated;
grant execute on function public.ai_usage_summary(uuid) to service_role;
grant execute on function public.reserve_ai_usage(uuid,text,text,int,int,text,numeric) to service_role;
