-- Phase A: 4-Track Onboarding, Skill Points, Streaks, Adult PIN Auth, and Dynamic Pods (Additive Only)

-- 1. Extend public.profiles with optional contact/locale/canonical code fields
alter table public.profiles
  add column if not exists phone_number text,
  add column if not exists preferred_locale text not null default 'en',
  add column if not exists parent_unique_code text;

-- 2. Extend public.student_profiles for 4-Track onboarding, Skill Points (SP), Streaks, and 3D Avatars
alter table public.student_profiles
  add column if not exists learner_track text not null default 'k12_ward',
  add column if not exists skill_points integer not null default 0,
  add column if not exists daily_streak integer not null default 0,
  add column if not exists last_active_on date,
  add column if not exists avatar_config jsonb not null default '{}'::jsonb,
  add column if not exists audio_guidance_enabled boolean not null default false,
  add column if not exists preferred_pin_login boolean not null default false;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'student_profiles_learner_track_check'
  ) then
    alter table public.student_profiles
      add constraint student_profiles_learner_track_check
      check (learner_track in ('k12_ward', 'exam_pod', 'adult_literacy', 'adult_continuing'));
  end if;
end $$;

-- 3. Server-only credential table for Track C Adult Literacy Phone + 4-Digit PIN (rate-limited)
create table if not exists public.adult_literacy_credentials (
  user_id uuid primary key references auth.users(id) on delete cascade,
  phone_e164 text not null unique,
  pin_hash text not null,
  failed_attempts integer not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.adult_literacy_credentials enable row level security;

drop policy if exists "Admins manage adult literacy credentials" on public.adult_literacy_credentials;
create policy "Admins manage adult literacy credentials"
  on public.adult_literacy_credentials
  for select
  to authenticated
  using ((select private.current_user_is_admin()));

-- 4. Dynamic Group / Exam Pods (5-10 learners) & Membership
create table if not exists public.learning_pods (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  track_type text not null default 'exam_pod' check (track_type in ('k12_group', 'exam_pod', 'adult_literacy', 'adult_continuing')),
  key_stage text check (key_stage in ('KS1', 'KS2', 'KS3', 'KS4')),
  exam_track text,
  grade_level_id uuid references public.grade_levels(id) on delete set null,
  max_members integer not null default 10 check (max_members between 2 and 50),
  created_by_user_id uuid references auth.users(id) on delete set null,
  status text not null default 'open' check (status in ('open', 'full', 'archived')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.pod_members (
  id uuid primary key default gen_random_uuid(),
  pod_id uuid not null references public.learning_pods(id) on delete cascade,
  student_user_id uuid not null references auth.users(id) on delete cascade,
  team_label text,
  points_contributed integer not null default 0,
  joined_at timestamptz not null default timezone('utc', now()),
  constraint pod_members_unique_pod_student unique (pod_id, student_user_id)
);

alter table public.learning_pods enable row level security;
alter table public.pod_members enable row level security;

drop policy if exists "Authenticated view matching pods" on public.learning_pods;
drop policy if exists "Authenticated join own pods" on public.pod_members;
drop policy if exists "Authenticated read pod members" on public.pod_members;

create policy "Authenticated view matching pods"
  on public.learning_pods
  for select
  to authenticated
  using (
    (select private.current_user_is_admin())
    or status = 'open'
    and (
      key_stage is null
      or key_stage = (select private.current_user_key_stage())
    )
  );

create policy "Authenticated read pod members"
  on public.pod_members
  for select
  to authenticated
  using (
    (select private.current_user_is_admin())
    or student_user_id = (select auth.uid())
    or exists (
      select 1
      from public.pod_members pm
      where pm.pod_id = pod_members.pod_id
        and pm.student_user_id = (select auth.uid())
    )
  );

create policy "Authenticated join own pods"
  on public.pod_members
  for insert
  to authenticated
  with check (student_user_id = (select auth.uid()));

create index if not exists idx_learning_pods_track_stage
  on public.learning_pods (track_type, key_stage, status);

create index if not exists idx_pod_members_student
  on public.pod_members (student_user_id);
