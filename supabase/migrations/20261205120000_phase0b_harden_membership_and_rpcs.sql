-- Phase 0b: Harden sync_current_user_membership(), attach_assignment_asset(),
-- and revoke unnecessary anon/PUBLIC EXECUTE privileges on public RPCs.

-- 1. sync_current_user_membership()
--    - Assigns a role ONLY when the caller has NO existing row in public.user_roles.
--    - Self-signup / initial sync may only grant 'student', 'parent', or 'tutor'
--      (never 'admin' or 'super_admin'; anything else coerces to 'student').
--    - Once a role exists in public.user_roles, user_roles is the sole source of
--      truth and user_metadata can never change or add a role.
create or replace function public.sync_current_user_membership()
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text := nullif(trim(coalesce(auth.jwt() ->> 'email', '')), '');
  v_metadata jsonb := coalesce(auth.jwt() -> 'user_metadata', '{}'::jsonb);
  v_existing_role public.app_role;
  v_role_text text;
  v_role public.app_role;
  v_full_name text := nullif(trim(v_metadata ->> 'full_name'), '');
  v_grade_level_code text := coalesce(
    nullif(trim(v_metadata ->> 'grade_level_code'), ''),
    case
      when coalesce(v_metadata ->> 'selected_grade', '') ~ '^[0-9]+$' then 'grade_' || (v_metadata ->> 'selected_grade')
      else null
    end
  );
  v_school_name text := nullif(trim(v_metadata ->> 'school_name'), '');
  v_academic_goal_notes text := nullif(trim(v_metadata ->> 'academic_goal_notes'), '');
  v_grade_level_id uuid;
  v_band_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  insert into public.profiles (id, email, full_name)
  values (v_user_id, coalesce(v_email, v_user_id::text || '@placeholder.local'), v_full_name)
  on conflict (id) do update
  set
    email = coalesce(excluded.email, public.profiles.email),
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    updated_at = timezone('utc', now());

  select ur.role
  into v_existing_role
  from public.user_roles ur
  where ur.user_id = v_user_id
    and ur.revoked_at is null
  order by
    case ur.role
      when 'super_admin' then 1
      when 'admin' then 2
      when 'tutor' then 3
      when 'parent' then 4
      when 'student' then 5
      else 6
    end,
    ur.granted_at asc
  limit 1;

  if v_existing_role is not null then
    v_role := v_existing_role;
  elsif exists (select 1 from public.user_roles ur where ur.user_id = v_user_id) then
    raise exception 'Account access removed';
  else
    v_role_text := lower(coalesce(nullif(trim(v_metadata ->> 'role'), ''), 'student'));
    v_role := case
      when v_role_text in ('student', 'parent', 'tutor') then v_role_text::public.app_role
      else 'student'::public.app_role
    end;

    insert into public.user_roles (user_id, role)
    values (v_user_id, v_role)
    on conflict (user_id, role) do nothing;
  end if;

  if v_role = 'student' then
    select gl.id, gl.band_id
    into v_grade_level_id, v_band_id
    from public.grade_levels gl
    where gl.code = coalesce(v_grade_level_code, 'grade_7')
    limit 1;

    if v_grade_level_id is not null then
      insert into public.student_profiles (
        user_id,
        grade_level_id,
        learner_band_id,
        school_name,
        academic_goal_notes
      )
      values (
        v_user_id,
        v_grade_level_id,
        v_band_id,
        v_school_name,
        v_academic_goal_notes
      )
      on conflict (user_id) do update
      set
        grade_level_id = excluded.grade_level_id,
        learner_band_id = excluded.learner_band_id,
        school_name = coalesce(excluded.school_name, public.student_profiles.school_name),
        academic_goal_notes = coalesce(excluded.academic_goal_notes, public.student_profiles.academic_goal_notes),
        updated_at = timezone('utc', now());

      insert into public.class_enrollments (class_id, student_user_id, status)
      select c.id, v_user_id, 'active'
      from public.classes c
      where c.status = 'active'
        and c.grade_level_id = v_grade_level_id
      on conflict (class_id, student_user_id) do update
      set
        status = 'active',
        updated_at = timezone('utc', now());
    end if;
  elsif v_role = 'parent' then
    insert into public.parent_profiles (user_id)
    values (v_user_id)
    on conflict (user_id) do update
    set updated_at = timezone('utc', now());
  elsif v_role = 'tutor' then
    insert into public.tutor_profiles (user_id, approval_status)
    values (v_user_id, 'approved')
    on conflict (user_id) do update
    set updated_at = timezone('utc', now());
  elsif v_role in ('admin', 'super_admin') then
    insert into public.admin_profiles (user_id)
    values (v_user_id)
    on conflict (user_id) do update
    set updated_at = timezone('utc', now());
  end if;

  return jsonb_build_object(
    'user_id', v_user_id,
    'role', v_role,
    'grade_level_code', v_grade_level_code
  );
end;
$$;

-- 2. attach_assignment_asset()
--    - Require authenticated caller who holds tutor/admin role and assignment access.
create or replace function public.attach_assignment_asset(
  target_assignment_id uuid,
  object_path text,
  bucket_id text default 'assignment-assets'::text
)
returns void
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_object_path text := nullif(trim(coalesce(attach_assignment_asset.object_path, '')), '');
  v_bucket_id text := coalesce(nullif(trim(coalesce(attach_assignment_asset.bucket_id, '')), ''), 'assignment-assets');
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if not (private.current_user_has_role('tutor'::public.app_role) or private.current_user_is_admin()) then
    raise exception 'Only tutors or admins can attach assignment assets';
  end if;

  if target_assignment_id is null or v_object_path is null then
    raise exception 'Assignment ID and object path are required';
  end if;

  if not private.can_access_assignment(target_assignment_id) then
    raise exception 'You do not have access to this assignment';
  end if;

  insert into public.assignment_files (
    assignment_id,
    bucket_id,
    object_path,
    uploaded_by_user_id
  )
  values (
    target_assignment_id,
    v_bucket_id,
    v_object_path,
    v_user_id
  );
end;
$$;

-- 3. Revoke anon and PUBLIC EXECUTE on public RPCs never called before login.
revoke all on function public.attach_assignment_asset(uuid, text, text) from public, anon;
grant execute on function public.attach_assignment_asset(uuid, text, text) to authenticated, service_role;

revoke all on function public.attach_submission_file(uuid, text, text) from public, anon;
grant execute on function public.attach_submission_file(uuid, text, text) to authenticated, service_role;

revoke all on function public.create_tutor_assignment(text, text, text, text, timestamptz, numeric) from public, anon;
grant execute on function public.create_tutor_assignment(text, text, text, text, timestamptz, numeric) to authenticated, service_role;

revoke all on function public.create_tutor_live_slot(uuid, text, timestamptz, timestamptz, text, text, public.live_class_provider) from public, anon;
grant execute on function public.create_tutor_live_slot(uuid, text, timestamptz, timestamptz, text, text, public.live_class_provider) to authenticated, service_role;

revoke all on function public.grade_student_submission(uuid, numeric, text, jsonb) from public, anon;
grant execute on function public.grade_student_submission(uuid, numeric, text, jsonb) to authenticated, service_role;

revoke all on function public.list_student_live_lessons() from public, anon;
grant execute on function public.list_student_live_lessons() to authenticated, service_role;

revoke all on function public.list_tutor_live_schedule() from public, anon;
grant execute on function public.list_tutor_live_schedule() to authenticated, service_role;

revoke all on function public.start_tutor_lesson(uuid) from public, anon;
grant execute on function public.start_tutor_lesson(uuid) to authenticated, service_role;

revoke all on function public.submit_student_assignment(uuid, text, jsonb) from public, anon;
grant execute on function public.submit_student_assignment(uuid, text, jsonb) to authenticated, service_role;

revoke all on function public.sync_current_user_membership() from public, anon;
grant execute on function public.sync_current_user_membership() to authenticated, service_role;

-- Trigger-only function on auth.users; no client role should call it as an RPC.
revoke all on function public.handle_new_auth_user() from public, anon, authenticated;
grant execute on function public.handle_new_auth_user() to service_role;
