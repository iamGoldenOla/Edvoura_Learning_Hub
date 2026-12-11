-- Phase F1c: Harden lead_captures table & RLS (service_role insert, admin-only read/update)

create table if not exists public.lead_captures (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone text,
  country text,
  subject_topic text default 'General Inquiry',
  message_body text,
  status text default 'new',
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.lead_captures enable row level security;

drop policy if exists "Public can insert lead captures" on public.lead_captures;
drop policy if exists "Admins can view lead captures" on public.lead_captures;
drop policy if exists "Admins can update lead captures" on public.lead_captures;

create policy "Admins can view lead captures"
  on public.lead_captures
  for select
  to authenticated
  using ((select private.current_user_is_admin()));

create policy "Admins can update lead captures"
  on public.lead_captures
  for update
  to authenticated
  using ((select private.current_user_is_admin()))
  with check ((select private.current_user_is_admin()));

create index if not exists idx_lead_captures_created_at on public.lead_captures (created_at desc);
create index if not exists idx_lead_captures_email on public.lead_captures (email);
