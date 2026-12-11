-- Phase F1d: Database-backed School Assembly pledges & Key-Stage Peer Game Rooms

create table if not exists public.assembly_pledges (
  id uuid primary key default gen_random_uuid(),
  student_user_id uuid not null references auth.users(id) on delete cascade,
  topic_id text not null,
  week_key text not null,
  pledged_at timestamptz not null default timezone('utc', now()),
  constraint assembly_pledges_unique_student_topic_week unique (student_user_id, topic_id, week_key)
);

alter table public.assembly_pledges enable row level security;

drop policy if exists "Students manage own assembly pledges" on public.assembly_pledges;
drop policy if exists "Admins read assembly pledges" on public.assembly_pledges;

create policy "Students manage own assembly pledges"
  on public.assembly_pledges
  for all
  to authenticated
  using (student_user_id = (select auth.uid()))
  with check (student_user_id = (select auth.uid()));

create policy "Admins read assembly pledges"
  on public.assembly_pledges
  for select
  to authenticated
  using ((select private.current_user_is_admin()));

create index if not exists idx_assembly_pledges_student_week
  on public.assembly_pledges (student_user_id, week_key);

create table if not exists public.peer_game_rooms (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique,
  game_id text not null,
  key_stage text not null check (key_stage in ('KS1', 'KS2', 'KS3', 'KS4')),
  host_user_id uuid not null references auth.users(id) on delete cascade,
  host_name text not null,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default timezone('utc', now()),
  expires_at timestamptz not null default (timezone('utc', now()) + interval '24 hours')
);

alter table public.peer_game_rooms enable row level security;

create or replace function private.current_user_key_stage()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select
    case
      when coalesce((regexp_match(gl.code, '\d+'))[1]::int, 1) <= 3 then 'KS1'
      when coalesce((regexp_match(gl.code, '\d+'))[1]::int, 1) <= 6 then 'KS2'
      when coalesce((regexp_match(gl.code, '\d+'))[1]::int, 1) <= 9 then 'KS3'
      else 'KS4'
    end
  from public.student_profiles sp
  join public.grade_levels gl on gl.id = sp.grade_level_id
  where sp.user_id = (select auth.uid())
  limit 1;
$$;

drop policy if exists "Students view same-key-stage open peer rooms" on public.peer_game_rooms;
drop policy if exists "Students create peer rooms for own key stage" on public.peer_game_rooms;
drop policy if exists "Hosts update own peer rooms" on public.peer_game_rooms;

create policy "Students view same-key-stage open peer rooms"
  on public.peer_game_rooms
  for select
  to authenticated
  using (
    (select private.current_user_is_admin())
    or host_user_id = (select auth.uid())
    or (
      status = 'open'
      and expires_at > timezone('utc', now())
      and key_stage = (select private.current_user_key_stage())
    )
  );

create policy "Students create peer rooms for own key stage"
  on public.peer_game_rooms
  for insert
  to authenticated
  with check (
    host_user_id = (select auth.uid())
    and key_stage = (select private.current_user_key_stage())
  );

create policy "Hosts update own peer rooms"
  on public.peer_game_rooms
  for update
  to authenticated
  using (host_user_id = (select auth.uid()) or (select private.current_user_is_admin()))
  with check (host_user_id = (select auth.uid()) or (select private.current_user_is_admin()));

create index if not exists idx_peer_game_rooms_ks_open
  on public.peer_game_rooms (key_stage, status, created_at desc);
