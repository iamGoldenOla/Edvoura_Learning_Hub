-- Harden permissive RLS policies from question-bank, compliance, classroom, and pod migrations
-- Idempotent and additive-safe.

begin;

-- 1. Fix pod_members self-referencing RLS recursion via SECURITY DEFINER helper
create or replace function private.current_user_in_pod(p_pod_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.pod_members pm
    where pm.pod_id = p_pod_id
      and pm.student_user_id = (select auth.uid())
  );
$$;

revoke all on function private.current_user_in_pod(uuid) from public, anon;
grant execute on function private.current_user_in_pod(uuid) to authenticated;

do $$
begin
  if to_regclass('public.pod_members') is not null then
    drop policy if exists "Authenticated read pod members" on public.pod_members;
    create policy "Authenticated read pod members"
      on public.pod_members
      for select
      to authenticated
      using (
        (select private.current_user_is_admin())
        or student_user_id = (select auth.uid())
        or private.current_user_in_pod(pod_id)
      );
  end if;
end $$;

-- 2. Harden student_question_history (no USING (true))
do $$
begin
  if to_regclass('public.student_question_history') is not null then
    drop policy if exists "Allow student question history select" on public.student_question_history;
    drop policy if exists "Allow student question history insert" on public.student_question_history;
    create policy "student_question_history_select_authorized"
      on public.student_question_history
      for select
      to authenticated
      using (
        student_id = (select auth.uid())
        or (select private.can_access_student(student_id))
        or (select private.current_user_is_admin())
      );
    create policy "student_question_history_insert_own"
      on public.student_question_history
      for insert
      to authenticated
      with check (
        student_id = (select auth.uid())
        or (select private.current_user_is_admin())
      );
  end if;
end $$;

-- 3. Harden consent_records, data_processing_log, and question_flags
do $$
begin
  if to_regclass('public.consent_records') is not null then
    drop policy if exists "Allow public insert consent_records" on public.consent_records;
    drop policy if exists "Allow public select consent_records" on public.consent_records;
    create policy "consent_records_select_authorized"
      on public.consent_records
      for select
      to authenticated
      using (
        student_id = (select auth.uid())
        or (select private.can_access_student(student_id))
        or (select private.current_user_is_admin())
      );
    create policy "consent_records_insert_authorized"
      on public.consent_records
      for insert
      to authenticated
      with check (
        student_id = (select auth.uid())
        or (select private.can_access_student(student_id))
        or (select private.current_user_is_admin())
      );
  end if;

  if to_regclass('public.data_processing_log') is not null then
    drop policy if exists "Allow public insert data_processing_log" on public.data_processing_log;
    drop policy if exists "Allow public select data_processing_log" on public.data_processing_log;
    create policy "data_processing_log_select_authorized"
      on public.data_processing_log
      for select
      to authenticated
      using (
        user_id = (select auth.uid())
        or (select private.current_user_is_admin())
      );
    create policy "data_processing_log_insert_own"
      on public.data_processing_log
      for insert
      to authenticated
      with check (
        user_id = (select auth.uid())
        or (select private.current_user_is_admin())
      );
  end if;

  if to_regclass('public.question_flags') is not null then
    drop policy if exists "Allow public insert question_flags" on public.question_flags;
    drop policy if exists "Allow public select question_flags" on public.question_flags;
    create policy "question_flags_select_authorized"
      on public.question_flags
      for select
      to authenticated
      using (
        flagged_by = (select auth.uid())
        or (select private.current_user_is_approved_tutor())
        or (select private.current_user_is_admin())
      );
    create policy "question_flags_insert_authenticated"
      on public.question_flags
      for insert
      to authenticated
      with check (
        flagged_by is null
        or flagged_by = (select auth.uid())
      );
  end if;
end $$;

-- 4. Harden legacy classrooms, classroom_enrollments, guardian_links
do $$
begin
  if to_regclass('public.classrooms') is not null then
    drop policy if exists "Allow teacher select classrooms" on public.classrooms;
    drop policy if exists "Allow teacher insert classrooms" on public.classrooms;
    create policy "classrooms_select_authorized"
      on public.classrooms
      for select
      to authenticated
      using (
        teacher_id = (select auth.uid())
        or (select private.current_user_is_admin())
        or exists (
          select 1 from public.classroom_enrollments ce
          where ce.classroom_id = classrooms.id
            and ce.student_id = (select auth.uid())
        )
      );
    create policy "classrooms_insert_teacher_or_admin"
      on public.classrooms
      for insert
      to authenticated
      with check (
        (teacher_id = (select auth.uid()) and (select private.current_user_is_approved_tutor()))
        or (select private.current_user_is_admin())
      );
  end if;

  if to_regclass('public.classroom_enrollments') is not null then
    drop policy if exists "Allow classroom enrollments select" on public.classroom_enrollments;
    drop policy if exists "Allow classroom enrollments insert" on public.classroom_enrollments;
    create policy "classroom_enrollments_select_authorized"
      on public.classroom_enrollments
      for select
      to authenticated
      using (
        student_id = (select auth.uid())
        or (select private.current_user_is_admin())
        or exists (
          select 1 from public.classrooms c
          where c.id = classroom_enrollments.classroom_id
            and c.teacher_id = (select auth.uid())
        )
      );
    create policy "classroom_enrollments_insert_teacher_or_admin"
      on public.classroom_enrollments
      for insert
      to authenticated
      with check (
        (select private.current_user_is_admin())
        or exists (
          select 1 from public.classrooms c
          where c.id = classroom_enrollments.classroom_id
            and c.teacher_id = (select auth.uid())
        )
      );
  end if;

  if to_regclass('public.guardian_links') is not null then
    drop policy if exists "Allow guardian links select" on public.guardian_links;
    drop policy if exists "Allow guardian links insert" on public.guardian_links;
    create policy "guardian_links_select_authorized"
      on public.guardian_links
      for select
      to authenticated
      using (
        guardian_id = (select auth.uid())
        or student_id = (select auth.uid())
        or (select private.current_user_is_admin())
      );
    create policy "guardian_links_insert_authorized"
      on public.guardian_links
      for insert
      to authenticated
      with check (
        guardian_id = (select auth.uid())
        or (select private.current_user_is_admin())
      );
  end if;
end $$;

commit;
