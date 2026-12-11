-- Phase F1a: Optimize RLS helper functions & add targeted partial indexes
-- Addresses EXPLAIN ANALYZE findings (auth.uid() initPlan caching + partial indexes).

create index if not exists idx_user_roles_active_user_role
  on public.user_roles (user_id, role)
  where revoked_at is null;

create index if not exists idx_class_enrollments_active_student_class
  on public.class_enrollments (student_user_id, class_id)
  where status = 'active';

create or replace function private.current_user_has_role(required_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role = required_role
      and ur.revoked_at is null
  );
$$;

create or replace function private.current_user_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    private.current_user_has_role('admin'::public.app_role)
    or private.current_user_has_role('super_admin'::public.app_role);
$$;

create or replace function private.can_access_student(target_student_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  with caller as (
    select (select auth.uid()) as uid
  )
  select
    (select uid from caller) = target_student_user_id
    or (select private.current_user_is_admin())
    or exists (
      select 1
      from public.parent_student_links psl
      where psl.student_user_id = target_student_user_id
        and psl.parent_user_id = (select uid from caller)
        and psl.is_active = true
    )
    or exists (
      select 1
      from public.class_enrollments ce
      join public.classes c
        on c.id = ce.class_id
      where ce.student_user_id = target_student_user_id
        and c.primary_tutor_user_id = (select uid from caller)
        and ce.status = 'active'
    );
$$;

create or replace function private.can_access_class(target_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  with caller as (
    select (select auth.uid()) as uid
  )
  select
    (select private.current_user_is_admin())
    or exists (
      select 1
      from public.classes c
      where c.id = target_class_id
        and (
          c.primary_tutor_user_id = (select uid from caller)
          or c.created_by_user_id = (select uid from caller)
        )
    )
    or exists (
      select 1
      from public.class_enrollments ce
      left join public.parent_student_links psl
        on psl.student_user_id = ce.student_user_id
       and psl.parent_user_id = (select uid from caller)
       and psl.is_active = true
      where ce.class_id = target_class_id
        and ce.status = 'active'
        and (
          ce.student_user_id = (select uid from caller)
          or psl.id is not null
        )
    );
$$;
