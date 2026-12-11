-- Rollback for Phase F1a RLS helper optimization
drop index if exists public.idx_class_enrollments_active_student_class;
drop index if exists public.idx_user_roles_active_user_role;

create or replace function private.current_user_has_role(required_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
      and role = required_role
      and revoked_at is null
  );
$$;
