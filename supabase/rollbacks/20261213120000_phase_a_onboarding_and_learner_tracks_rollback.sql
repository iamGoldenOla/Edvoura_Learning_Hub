-- Rollback Phase A: 4-Track Onboarding, Skill Points, Adult PIN Auth, and Dynamic Pods

drop policy if exists "Authenticated join own pods" on public.pod_members;
drop policy if exists "Authenticated read pod members" on public.pod_members;
drop policy if exists "Authenticated view matching pods" on public.learning_pods;
drop policy if exists "Admins manage adult literacy credentials" on public.adult_literacy_credentials;

drop table if exists public.pod_members;
drop table if exists public.learning_pods;
drop table if exists public.adult_literacy_credentials;

alter table public.student_profiles
  drop constraint if exists student_profiles_learner_track_check,
  drop column if exists preferred_pin_login,
  drop column if exists audio_guidance_enabled,
  drop column if exists avatar_config,
  drop column if exists last_active_on,
  drop column if exists daily_streak,
  drop column if exists skill_points,
  drop column if exists learner_track;

alter table public.profiles
  drop column if exists preferred_locale,
  drop column if exists phone_number;
