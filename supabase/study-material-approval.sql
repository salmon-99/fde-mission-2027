-- Run after supabase/setup.sql and supabase/admin-dashboard.sql.
-- Existing private uploads stay pending until an admin approves them.
begin;

alter table public.study_materials add column if not exists approved_at timestamptz;
revoke all on public.study_materials from public, anon, authenticated;
grant select, insert, delete on public.study_materials to authenticated;

-- Only the approval RPC writes approved_at.
drop policy if exists "Users insert their own material rows" on public.study_materials;
create policy "Users insert their own material rows"
on public.study_materials for insert to authenticated
with check (owner_id = (select auth.uid()) and approved_at is null);

drop policy if exists "Signed-in users can read study materials" on public.study_materials;
drop policy if exists "Users can read study materials" on public.study_materials;
drop policy if exists "Admin manages study materials" on public.study_materials;
drop policy if exists "Users read their own material rows" on public.study_materials;
create policy "Users read their own material rows"
on public.study_materials for select to authenticated
using (owner_id = (select auth.uid()) or approved_at is not null or (select public.is_fde_admin()));

drop policy if exists "Users delete their own material rows" on public.study_materials;
drop policy if exists "Admin deletes material rows" on public.study_materials;
create policy "Admin deletes material rows"
on public.study_materials for delete to authenticated
using ((select public.is_fde_admin()));

drop policy if exists "Users read own study files" on storage.objects;
create policy "Users read own study files"
on storage.objects for select to authenticated
using (
  bucket_id = 'fde-study-materials' and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or (select public.is_fde_admin())
    or exists (select 1 from public.study_materials m
               where m.storage_path = storage.objects.name and m.approved_at is not null)
  )
);

drop policy if exists "Users delete own study files" on storage.objects;
drop policy if exists "Admin deletes study files" on storage.objects;
create policy "Admin deletes study files"
on storage.objects for delete to authenticated
using (bucket_id = 'fde-study-materials' and (select public.is_fde_admin()));

-- Let an uploader clean up a file if metadata creation failed.
drop policy if exists "Uploaders clean up unregistered study files" on storage.objects;
create policy "Uploaders clean up unregistered study files"
on storage.objects for delete to authenticated
using (
  bucket_id = 'fde-study-materials'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and not exists (select 1 from public.study_materials m where m.storage_path = storage.objects.name)
);

create or replace function public.approve_study_material(p_id uuid)
returns void language plpgsql security definer set search_path = pg_catalog
as $$
begin
  if not public.is_fde_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  update public.study_materials
     set approved_at = coalesce(approved_at, now())
   where id = p_id;
  if not found then
    raise exception 'Study material not found';
  end if;
end;
$$;

revoke all on function public.approve_study_material(uuid) from public, anon;
grant execute on function public.approve_study_material(uuid) to authenticated;
grant execute on function public.is_fde_admin() to authenticated;
commit;
