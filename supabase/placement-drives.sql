-- Run after supabase/admin-dashboard.sql.
begin;
create table if not exists public.placement_drives (
  id uuid primary key default gen_random_uuid(),
  company text not null check (char_length(trim(company)) between 1 and 100),
  role text not null check (char_length(trim(role)) between 1 and 120),
  eligibility text not null check (char_length(trim(eligibility)) between 1 and 500),
  deadline date not null,
  application_url text not null check (char_length(application_url) <= 1500 and application_url ~* '^https://[^[:space:]]+$'),
  published boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.placement_drives enable row level security;
revoke all on public.placement_drives from public, anon, authenticated;
grant select, insert on public.placement_drives to authenticated;
grant update (published) on public.placement_drives to authenticated;
grant execute on function public.is_fde_admin() to authenticated;

drop policy if exists "Read visible placement drives" on public.placement_drives;
create policy "Read visible placement drives" on public.placement_drives
for select to authenticated using (published or (select public.is_fde_admin()));

drop policy if exists "Admins post placement drives" on public.placement_drives;
create policy "Admins post placement drives" on public.placement_drives
for insert to authenticated with check ((select public.is_fde_admin()));

drop policy if exists "Admins change drive visibility" on public.placement_drives;
create policy "Admins change drive visibility" on public.placement_drives
for update to authenticated using ((select public.is_fde_admin()))
with check ((select public.is_fde_admin()));

commit;
