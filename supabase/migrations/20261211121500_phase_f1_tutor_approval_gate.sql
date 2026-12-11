-- Phase F1b: Gate tutor self-signup approval & assignment authoring RPCs
-- Preserves existing approved tutors while ensuring new self-signup tutors start 'pending'.

create or replace function private.current_user_is_approved_tutor()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    (select private.current_user_is_admin())
    or (
      private.current_user_has_role('tutor'::public.app_role)
      and exists (
        select 1
        from public.tutor_profiles tp
        where tp.user_id = (select auth.uid())
          and tp.approval_status = 'approved'::public.tutor_approval_status
      )
    );
$$;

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
    -- New self-signup tutors enter as 'pending'; existing approved tutors keep their approval_status.
    insert into public.tutor_profiles (user_id, approval_status)
    values (v_user_id, 'pending'::public.tutor_approval_status)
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

  if not (select private.current_user_is_approved_tutor()) then
    raise exception 'Tutor approval required before attaching assignment assets';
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

revoke all on function public.sync_current_user_membership() from public, anon;
grant execute on function public.sync_current_user_membership() to authenticated, service_role;

revoke all on function public.attach_assignment_asset(uuid, text, text) from public, anon;
grant execute on function public.attach_assignment_asset(uuid, text, text) to authenticated, service_role;

create or replace function public.create_tutor_assignment(
  assignment_title text,
  subject_name text,
  grade_level_code text,
  assignment_instructions text default null,
  due_at timestamptz default null,
  points_possible numeric default 100
)
returns table (
  assignment_id uuid,
  class_id uuid,
  enrolled_students integer
)
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_subject_id uuid;
  v_grade_level_id uuid;
  v_grade_band_id uuid;
  v_grade_display_name text;
  v_subject_display_name text;
  v_class_id uuid;
  v_enrolled_count integer := 0;
  v_slug text;
  v_assignment_id uuid;
  v_assignment_title text := trim(coalesce(create_tutor_assignment.assignment_title, ''));
  v_subject_name text := trim(coalesce(create_tutor_assignment.subject_name, ''));
  v_grade_level_code text := trim(coalesce(create_tutor_assignment.grade_level_code, ''));
  v_assignment_instructions text := nullif(trim(coalesce(create_tutor_assignment.assignment_instructions, '')), '');
  v_due_at timestamptz := create_tutor_assignment.due_at;
  v_points_possible numeric := coalesce(create_tutor_assignment.points_possible, 100);
begin
  perform public.sync_current_user_membership();

  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if not (select private.current_user_is_approved_tutor()) then
    raise exception 'Tutor approval required before creating assignments';
  end if;

  if v_assignment_title = '' then
    raise exception 'Assignment title is required';
  end if;

  if v_subject_name = '' then
    raise exception 'Subject is required';
  end if;

  if v_grade_level_code = '' then
    raise exception 'Grade level code is required';
  end if;

  select gl.id, gl.band_id, gl.display_name
  into v_grade_level_id, v_grade_band_id, v_grade_display_name
  from public.grade_levels gl
  where gl.code = v_grade_level_code
  limit 1;

  if v_grade_level_id is null then
    raise exception 'Unknown grade level code: %', v_grade_level_code;
  end if;

  select s.id, s.name
  into v_subject_id, v_subject_display_name
  from public.subjects s
  where lower(s.name) = lower(v_subject_name)
  limit 1;

  if v_subject_id is null then
    v_slug := regexp_replace(lower(v_subject_name), '[^a-z0-9]+', '-', 'g');
    insert into public.subjects (slug, name, is_core, is_active)
    values (v_slug, v_subject_name, true, true)
    returning id, name into v_subject_id, v_subject_display_name;
  end if;

  select c.id
  into v_class_id
  from public.classes c
  where c.primary_tutor_user_id = v_user_id
    and c.subject_id = v_subject_id
    and c.grade_level_id = v_grade_level_id
    and c.status in ('draft', 'active')
  order by case when c.status = 'active' then 0 else 1 end, c.created_at desc
  limit 1;

  if v_class_id is null then
    insert into public.classes (
      subject_id,
      grade_band_id,
      grade_level_id,
      title,
      description,
      status,
      primary_tutor_user_id,
      created_by_user_id,
      starts_on
    )
    values (
      v_subject_id,
      v_grade_band_id,
      v_grade_level_id,
      v_grade_display_name || ' ' || v_subject_display_name,
      'Auto-generated live class for ' || v_grade_display_name || ' ' || v_subject_display_name,
      'active',
      v_user_id,
      v_user_id,
      current_date
    )
    returning id into v_class_id;
  else
    update public.classes
    set status = 'active', updated_at = timezone('utc', now())
    where classes.id = v_class_id;
  end if;

  insert into public.class_enrollments (class_id, student_user_id, status)
  select v_class_id, sp.user_id, 'active'
  from public.student_profiles sp
  where sp.grade_level_id = v_grade_level_id
  on conflict on constraint class_enrollments_class_id_student_user_id_key do update
  set status = 'active', updated_at = timezone('utc', now());

  get diagnostics v_enrolled_count = row_count;

  insert into public.assignments (
    class_id,
    title,
    instructions,
    status,
    due_at,
    points_possible,
    created_by_user_id
  )
  values (
    v_class_id,
    v_assignment_title,
    v_assignment_instructions,
    'published',
    v_due_at,
    v_points_possible,
    v_user_id
  )
  returning assignments.id into v_assignment_id;

  insert into public.assignment_submissions (assignment_id, student_user_id, status)
  select v_assignment_id, ce.student_user_id, 'draft'
  from public.class_enrollments ce
  where ce.class_id = v_class_id
    and ce.status = 'active'
  on conflict on constraint assignment_submissions_assignment_id_student_user_id_key do nothing;

  return query
  select
    v_assignment_id as assignment_id,
    v_class_id as class_id,
    (
      select count(*)
      from public.class_enrollments ce
      where ce.class_id = v_class_id
        and ce.status = 'active'
    )::integer as enrolled_students;
end;
$$;

revoke all on function public.create_tutor_assignment(text, text, text, text, timestamptz, numeric) from public, anon;
grant execute on function public.create_tutor_assignment(text, text, text, text, timestamptz, numeric) to authenticated, service_role;
