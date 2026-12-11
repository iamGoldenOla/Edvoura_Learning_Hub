-- Rollback for Phase F1c lead_captures policy hardening
drop policy if exists "Admins can update lead captures" on public.lead_captures;
drop policy if exists "Admins can view lead captures" on public.lead_captures;
