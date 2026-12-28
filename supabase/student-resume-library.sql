-- Private student resume library. Requires the existing FDE admin and session helpers.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('fde-student-resumes','fde-student-resumes',false,5242880,array['application/pdf'])
on conflict (id) do nothing;

create table if not exists public.student_resume_files (
  id uuid primary key,
  student_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  track text not null check (char_length(track) between 1 and 80),
  file_name text not null check (char_length(file_name) between 1 and 200),
  storage_path text not null unique,
  created_at timestamptz not null default now(),
  check (storage_path = student_id::text || '/' || id::text || '.pdf')
);
alter table public.student_resume_files enable row level security;
revoke all on public.student_resume_files from anon, authenticated;
grant select, insert on public.student_resume_files to authenticated;
create policy "Resume owners and admins read" on public.student_resume_files
for select to authenticated using (
  (select public.fde_session_ready()) and
  (student_id = (select auth.uid()) or (select public.is_fde_admin()))
);
create policy "Students register own resumes" on public.student_resume_files
for insert to authenticated with check (
  (select public.fde_session_ready()) and student_id = (select auth.uid())
);
create policy "Resume file upload own folder" on storage.objects
for insert to authenticated with check (
  bucket_id = 'fde-student-resumes' and (select public.fde_session_ready())
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.pdf$'
);
create policy "Resume file read owner or admin" on storage.objects
for select to authenticated using (
  bucket_id = 'fde-student-resumes' and (select public.fde_session_ready())
  and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_fde_admin()))
);
create policy "Resume upload cleanup" on storage.objects
for delete to authenticated using (
  bucket_id = 'fde-student-resumes' and (select public.fde_session_ready())
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and not exists (select 1 from public.student_resume_files r where r.storage_path = objects.name)
);
create or replace function public.admin_list_student_resumes()
returns table(id uuid, student_email text, title text, track text, file_name text, storage_path text, created_at timestamptz)
language plpgsql stable security definer set search_path = pg_catalog, public, auth
as $$
begin
  if not public.fde_session_ready() or not public.is_fde_admin() then
    raise exception 'Admin access required';
  end if;
  return query select r.id, coalesce(u.email,'Student')::text, r.title, r.track,
    r.file_name, r.storage_path, r.created_at
    from public.student_resume_files r join auth.users u on u.id=r.student_id
    order by r.created_at desc;
end;
$$;
revoke all on function public.admin_list_student_resumes() from public, anon;
grant execute on function public.admin_list_student_resumes() to authenticated;
