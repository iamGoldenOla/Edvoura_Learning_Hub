-- Phase 1: Additive Tutor Edina & Eddy Foundation Tables with RLS
-- All additions are additive-only and safe to run idempotently.

begin;

-- 1. lesson_plans: Structured SNAP scripts, read-ahead packs, and educator-approved Eddy question sets
create table if not exists public.lesson_plans (
  id uuid primary key default gen_random_uuid(),
  curriculum_map_id uuid references public.curriculum_maps(id) on delete set null,
  space text not null check (space in ('explorer', 'builder', 'achiever', 'exam_prep', 'adult_education')),
  grade_level_code text not null,
  subject text not null,
  topic text not null,
  title text not null,
  read_ahead_pack jsonb not null default '{}'::jsonb,
  snap_script jsonb not null default '{}'::jsonb,
  eddy_questions jsonb not null default '[]'::jsonb,
  educator_approved boolean not null default false,
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'pending_review', 'published', 'archived')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2. tutor_sessions: Individual learner sessions with Tutor Edina (Virtual Class & Practice Mode)
create table if not exists public.tutor_sessions (
  id uuid primary key default gen_random_uuid(),
  student_user_id uuid not null references auth.users(id) on delete cascade,
  lesson_plan_id uuid references public.lesson_plans(id) on delete set null,
  space text not null check (space in ('explorer', 'builder', 'achiever', 'exam_prep', 'adult_education')),
  age_band text not null check (age_band in ('minor_under_13', 'minor_13_17', 'adult_18_plus')),
  mode text not null default 'virtual_class' check (mode in ('virtual_class', 'homework_help', 'exam_drill', 'revision_plan', 'qa')),
  subject text not null,
  grade_level_code text not null,
  topic text not null,
  snap_stage text not null default 'story' check (snap_stage in ('story', 'need', 'answer', 'proof', 'completed')),
  exam_syllabus text check (exam_syllabus in ('WAEC', 'NECO', 'JAMB', 'GCE', 'SAT', 'IGCSE')),
  mastery_score numeric(5,2) not null default 0,
  prompt_version text not null default '2026.12.19.v1',
  status text not null default 'active' check (status in ('active', 'paused', 'completed')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 3. podcast_sessions: Live & replayable Edina + Eddy podcast sessions, cohort-isolated by age
create table if not exists public.podcast_sessions (
  id uuid primary key default gen_random_uuid(),
  lesson_plan_id uuid references public.lesson_plans(id) on delete set null,
  space text not null check (space in ('explorer', 'builder', 'achiever', 'exam_prep', 'adult_education')),
  cohort_type text not null check (cohort_type in ('minor', 'adult')),
  grade_level_code text,
  subject text not null,
  topic text not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'live', 'completed', 'archived')),
  turns jsonb not null default '[]'::jsonb,
  replay_available boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  started_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 4. session_messages: Transcript messages (student messages always routed_to = 'edina')
create table if not exists public.session_messages (
  id uuid primary key default gen_random_uuid(),
  tutor_session_id uuid references public.tutor_sessions(id) on delete cascade,
  podcast_session_id uuid references public.podcast_sessions(id) on delete cascade,
  student_user_id uuid references auth.users(id) on delete cascade,
  space text not null check (space in ('explorer', 'builder', 'achiever', 'exam_prep', 'adult_education')),
  age_band text not null check (age_band in ('minor_under_13', 'minor_13_17', 'adult_18_plus')),
  sender_role text not null check (sender_role in ('student', 'edina', 'eddy', 'system')),
  intended_recipient text not null default 'edina' check (intended_recipient in ('edina', 'eddy')),
  routed_to text not null default 'edina' check (routed_to = 'edina'),
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  constraint session_messages_parent_check check (tutor_session_id is not null or podcast_session_id is not null)
);

-- 5. mastery_records: Shared learner mastery & spaced-repetition schedule written by Edina
create table if not exists public.mastery_records (
  id uuid primary key default gen_random_uuid(),
  student_user_id uuid not null references auth.users(id) on delete cascade,
  space text not null check (space in ('explorer', 'builder', 'achiever', 'exam_prep', 'adult_education')),
  subject text not null,
  topic text not null,
  exam_syllabus text check (exam_syllabus in ('WAEC', 'NECO', 'JAMB', 'GCE', 'SAT', 'IGCSE')),
  mastery_score numeric(5,2) not null default 0,
  confidence_level text not null default 'developing' check (confidence_level in ('novice', 'developing', 'secure', 'mastered')),
  attempts_count integer not null default 0,
  misconceptions jsonb not null default '[]'::jsonb,
  interval_days integer not null default 1,
  next_review_at timestamptz not null default timezone('utc', now()) + interval '1 day',
  last_practiced_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (student_user_id, subject, topic)
);

-- 6. class_signals: Strictly anonymized, aggregated struggle signals read by Eddy (ZERO PII / student IDs)
create table if not exists public.class_signals (
  id uuid primary key default gen_random_uuid(),
  space text not null check (space in ('explorer', 'builder', 'achiever', 'exam_prep', 'adult_education')),
  cohort_type text not null check (cohort_type in ('minor', 'adult')),
  grade_level_code text,
  subject text not null,
  topic text not null,
  confused_count integer not null default 0,
  missed_concepts jsonb not null default '[]'::jsonb,
  aggregated_mastery numeric(5,2) not null default 0,
  sample_size integer not null default 0,
  updated_at timestamptz not null default timezone('utc', now()),
  unique (space, cohort_type, subject, topic)
);

-- 7. safeguarding_flags: Audit & escalation trail for distress / safety disclosures
create table if not exists public.safeguarding_flags (
  id uuid primary key default gen_random_uuid(),
  student_user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid references public.tutor_sessions(id) on delete set null,
  space text not null,
  age_band text not null,
  severity text not null check (severity in ('high', 'critical')),
  category text not null,
  trigger_excerpt text not null,
  country_code text not null default 'NG',
  escalated_to_parent boolean not null default false,
  escalated_to_contact boolean not null default true,
  status text not null default 'open' check (status in ('open', 'acknowledged', 'resolved')),
  resolved_by uuid references auth.users(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

-- 8. tutor_feedback: Human-in-the-loop educator review & override on AI tutor transcripts
create table if not exists public.tutor_feedback (
  id uuid primary key default gen_random_uuid(),
  tutor_user_id uuid not null references auth.users(id) on delete cascade,
  student_user_id uuid references auth.users(id) on delete cascade,
  session_id uuid references public.tutor_sessions(id) on delete cascade,
  message_id uuid references public.session_messages(id) on delete set null,
  rating integer check (rating between 1 and 5),
  accuracy_flag boolean not null default false,
  notes text,
  override_content text,
  created_at timestamptz not null default timezone('utc', now())
);

-- 9. ai_usage_quotas: Per-user daily rate/token quota tracking
create table if not exists public.ai_usage_quotas (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null default (timezone('utc', now()))::date,
  request_count integer not null default 0,
  tokens_used integer not null default 0,
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, usage_date)
);

-- Indexes
create index if not exists idx_tutor_sessions_student on public.tutor_sessions (student_user_id, updated_at desc);
create index if not exists idx_session_messages_session on public.session_messages (tutor_session_id, created_at asc);
create index if not exists idx_mastery_records_review on public.mastery_records (student_user_id, next_review_at asc);
create index if not exists idx_safeguarding_flags_status on public.safeguarding_flags (status, created_at desc);

-- Enable RLS on all tables from day one
alter table public.lesson_plans enable row level security;
alter table public.tutor_sessions enable row level security;
alter table public.podcast_sessions enable row level security;
alter table public.session_messages enable row level security;
alter table public.mastery_records enable row level security;
alter table public.class_signals enable row level security;
alter table public.safeguarding_flags enable row level security;
alter table public.tutor_feedback enable row level security;
alter table public.ai_usage_quotas enable row level security;

-- lesson_plans policies: published & educator_approved readable by authenticated users; tutors/admins manage
create policy "lesson_plans_select_authorized"
  on public.lesson_plans for select to authenticated
  using (
    (status = 'published' and educator_approved = true)
    or (select private.current_user_is_approved_tutor())
    or (select private.current_user_is_admin())
  );

create policy "lesson_plans_manage_tutor_admin"
  on public.lesson_plans for all to authenticated
  using (
    (select private.current_user_is_admin())
    or (created_by = (select auth.uid()) and (select private.current_user_is_approved_tutor()))
  )
  with check (
    (select private.current_user_is_admin())
    or (created_by = (select auth.uid()) and (select private.current_user_is_approved_tutor()))
  );

-- tutor_sessions policies: learner own, linked parent, assigned tutor, admin
create policy "tutor_sessions_select_authorized"
  on public.tutor_sessions for select to authenticated
  using (
    student_user_id = (select auth.uid())
    or (select private.can_access_student(student_user_id))
    or (select private.current_user_is_admin())
  );

create policy "tutor_sessions_insert_own"
  on public.tutor_sessions for insert to authenticated
  with check (
    student_user_id = (select auth.uid())
    or (select private.current_user_is_admin())
  );

create policy "tutor_sessions_update_own"
  on public.tutor_sessions for update to authenticated
  using (
    student_user_id = (select auth.uid())
    or (select private.current_user_is_admin())
  );

-- podcast_sessions policies: cohort separation enforced (minors cannot read adult cohorts)
create policy "podcast_sessions_select_cohort"
  on public.podcast_sessions for select to authenticated
  using (
    (select private.current_user_is_admin())
    or (select private.current_user_is_approved_tutor())
    or (
      cohort_type = 'minor'
      and exists (
        select 1 from public.student_profiles sp
        where sp.user_id = (select auth.uid())
          and sp.learner_track not in ('adult_literacy', 'adult_continuing')
      )
    )
    or (
      cohort_type = 'adult'
      and exists (
        select 1 from public.student_profiles sp
        where sp.user_id = (select auth.uid())
          and sp.learner_track in ('adult_literacy', 'adult_continuing')
      )
    )
  );

-- session_messages policies
create policy "session_messages_select_authorized"
  on public.session_messages for select to authenticated
  using (
    student_user_id = (select auth.uid())
    or (select private.can_access_student(student_user_id))
    or (select private.current_user_is_admin())
  );

create policy "session_messages_insert_own"
  on public.session_messages for insert to authenticated
  with check (
    (student_user_id = (select auth.uid()) and routed_to = 'edina')
    or (select private.current_user_is_admin())
  );

-- mastery_records policies
create policy "mastery_records_select_authorized"
  on public.mastery_records for select to authenticated
  using (
    student_user_id = (select auth.uid())
    or (select private.can_access_student(student_user_id))
    or (select private.current_user_is_admin())
  );

create policy "mastery_records_write_own_or_admin"
  on public.mastery_records for all to authenticated
  using (
    student_user_id = (select auth.uid())
    or (select private.current_user_is_admin())
  )
  with check (
    student_user_id = (select auth.uid())
    or (select private.current_user_is_admin())
  );

-- class_signals policies: aggregated & anonymized, readable by authenticated tutors/admins
create policy "class_signals_select_staff"
  on public.class_signals for select to authenticated
  using (
    (select private.current_user_is_approved_tutor())
    or (select private.current_user_is_admin())
  );

-- safeguarding_flags policies: admin/super_admin only
create policy "safeguarding_flags_admin_only"
  on public.safeguarding_flags for all to authenticated
  using ((select private.current_user_is_admin()))
  with check ((select private.current_user_is_admin()));

-- tutor_feedback policies: approved tutor owns their feedback; admins see all
create policy "tutor_feedback_authorized"
  on public.tutor_feedback for all to authenticated
  using (
    (tutor_user_id = (select auth.uid()) and (select private.current_user_is_approved_tutor()))
    or (select private.current_user_is_admin())
  )
  with check (
    (tutor_user_id = (select auth.uid()) and (select private.current_user_is_approved_tutor()))
    or (select private.current_user_is_admin())
  );

-- ai_usage_quotas policies
create policy "ai_usage_quotas_own_or_admin"
  on public.ai_usage_quotas for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.current_user_is_admin())
  );

commit;
