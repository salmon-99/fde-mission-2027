-- Run after admin-dashboard.sql and study-material-approval.sql.
begin;

create table if not exists public.study_material_reports (
  id uuid primary key default gen_random_uuid(),
  material_id uuid not null references public.study_materials(id) on delete cascade,
  reporter_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  reason text not null check (reason in ('outdated', 'broken', 'duplicate')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create unique index if not exists study_material_reports_one_open_per_user
on public.study_material_reports (material_id, reporter_id) where resolved_at is null;

alter table public.study_material_reports enable row level security;
revoke all on public.study_material_reports from public, anon, authenticated;
grant select on public.study_material_reports to authenticated;
grant insert (material_id, reason) on public.study_material_reports to authenticated;

drop policy if exists "Students report approved materials" on public.study_material_reports;
create policy "Students report approved materials" on public.study_material_reports
for insert to authenticated with check (
  reporter_id = (select auth.uid()) and resolved_at is null
  and exists (
    select 1 from public.study_materials m
    where m.id = material_id and m.approved_at is not null
  )
);

drop policy if exists "Admins read material reports" on public.study_material_reports;
create policy "Admins read material reports" on public.study_material_reports
for select to authenticated using ((select public.is_fde_admin()));

create or replace function public.resolve_study_material_report(p_id uuid)
returns void language plpgsql security definer set search_path = pg_catalog
as $$
begin
  if not public.is_fde_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  update public.study_material_reports set resolved_at = coalesce(resolved_at, now())
  where id = p_id;
end;
$$;

revoke all on function public.resolve_study_material_report(uuid) from public, anon;
grant execute on function public.resolve_study_material_report(uuid) to authenticated;
commit;
