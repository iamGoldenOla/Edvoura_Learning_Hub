-- Rollback for Phase 0b: restores exact prior live definitions and grants.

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
  v_role_text text := lower(coalesce(nullif(trim(v_metadata ->> 'role'), ''), 'student'));
  v_role public.app_role := case
    when v_role_text in ('student', 'parent', 'tutor', 'admin', 'super_admin') then v_role_text::public.app_role
    else 'student'::public.app_role
  end;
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

  insert into public.user_roles (user_id, role)
  values (v_user_id, v_role)
  on conflict (user_id, role) do update
  set revoked_at = null;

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

create or replace function public.attach_assignment_asset(
  target_assignment_id uuid,
  object_path text,
  bucket_id text default 'assignment-assets'::text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.assignment_files (
    assignment_id,
    bucket_id,
    object_path,
    uploaded_by_user_id
  )
  values (
    target_assignment_id,
    bucket_id,
    object_path,
    auth.uid()
  );
end;
$$;

grant execute on function public.attach_assignment_asset(uuid, text, text) to public, anon, authenticated, service_role;
grant execute on function public.attach_submission_file(uuid, text, text) to public, anon, authenticated, service_role;
grant execute on function public.create_tutor_assignment(text, text, text, text, timestamptz, numeric) to public, anon, authenticated, service_role;
grant execute on function public.create_tutor_live_slot(uuid, text, timestamptz, timestamptz, text, text, public.live_class_provider) to public, anon, authenticated, service_role;
grant execute on function public.grade_student_submission(uuid, numeric, text, jsonb) to public, anon, authenticated, service_role;
grant execute on function public.list_student_live_lessons() to public, anon, authenticated, service_role;
grant execute on function public.list_tutor_live_schedule() to public, anon, authenticated, service_role;
grant execute on function public.start_tutor_lesson(uuid) to public, anon, authenticated, service_role;
grant execute on function public.submit_student_assignment(uuid, text, jsonb) to public, anon, authenticated, service_role;
grant execute on function public.sync_current_user_membership() to public, anon, authenticated, service_role;
grant execute on function public.handle_new_auth_user() to public, anon, authenticated, service_role;
