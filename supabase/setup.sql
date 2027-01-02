-- FDE Mission 2027: run in Supabase Dashboard → SQL Editor.
-- Users can access their own material metadata and files. The designated admin can view all and delete any.
-- Do not disable RLS; do not use service_role credentials in the browser.

-- Bootstrap only: rerunning the legacy initial policies would overwrite the
-- approval model on an existing installation. Fail before touching any policy.
do $$
begin
  if exists (
     select 1 from information_schema.columns
     where table_schema='public' and table_name='study_materials' and column_name='approved_at'
  ) then
    raise exception 'Existing approval-enabled installation: use admin-study-materials.sql to refresh permissions.';
  end if;
end $$;

create extension if not exists pgcrypto;

create table if not exists public.study_materials (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null check (char_length(title) between 1 and 140),
  subject text not null check (char_length(subject) between 1 and 80),
  category text not null check (category in ('PDF','Image','Video')),
  content_type text not null check (content_type in (
    'application/pdf','image/jpeg','image/png','image/webp','video/mp4','video/webm'
  )),
  file_size bigint not null check (file_size between 1 and 52428800),
  storage_path text not null unique,
  created_at timestamptz not null default now(),
  constraint correct_owner_path check (storage_path like owner_id::text || '/%')
);
revoke all privileges on table public.study_materials from anon;
grant select, insert, delete on table public.study_materials to authenticated;

drop policy if exists "Signed-in users can read study materials" on public.study_materials;
drop policy if exists "Users can read study materials" on public.study_materials;
drop policy if exists "Admin manages study materials" on public.study_materials;

create index if not exists study_materials_owner_created_at_idx
  on public.study_materials (owner_id, created_at desc);

alter table public.study_materials enable row level security;

drop policy if exists "Users read their own material rows" on public.study_materials;
create policy "Users read their own material rows"
on public.study_materials for select to authenticated
using (
  owner_id = (select auth.uid())
  or lower(coalesce((select auth.jwt() ->> 'email'),'')) = 'salmonpamidi57@gmail.com'
);

drop policy if exists "Users insert their own material rows" on public.study_materials;
create policy "Users insert their own material rows"
on public.study_materials for insert to authenticated
with check (owner_id = (select auth.uid()));

drop policy if exists "Users delete their own material rows" on public.study_materials;
drop policy if exists "Admin deletes material rows" on public.study_materials;
create policy "Admin deletes material rows"
on public.study_materials for delete to authenticated
using (lower(coalesce((select auth.jwt() ->> 'email'),'')) = 'salmonpamidi57@gmail.com');

-- Private storage bucket: do not toggle public visibility.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'fde-study-materials','fde-study-materials',false,52428800,
  array['application/pdf','image/jpeg','image/png','image/webp','video/mp4','video/webm']
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- The first folder must match the authenticated user's UUID.
drop policy if exists "Users read own study files" on storage.objects;
create policy "Users read own study files"
on storage.objects for select to authenticated
using (
  bucket_id = 'fde-study-materials'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or lower(coalesce((select auth.jwt() ->> 'email'),'')) = 'salmonpamidi57@gmail.com'
  )
);

drop policy if exists "Users upload own study files" on storage.objects;
create policy "Users upload own study files"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'fde-study-materials'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Users delete own study files" on storage.objects;
drop policy if exists "Admin deletes study files" on storage.objects;
create policy "Admin deletes study files"
on storage.objects for delete to authenticated
using (
  bucket_id = 'fde-study-materials'
  and lower(coalesce((select auth.jwt() ->> 'email'),'')) = 'salmonpamidi57@gmail.com'
);

-- For a private one-person site: after creating your account and verifying
-- uploads, disable new signups in Authentication settings.
-- This prevents new self-registrations; per-user RLS protects existing files.


-- Cross-device progress sync (RLS allows each user to access only their own row).
create table if not exists public.user_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_progress enable row level security;

drop policy if exists "Users read their own progress" on public.user_progress;
create policy "Users read their own progress"
on public.user_progress for select to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users insert their own progress" on public.user_progress;
create policy "Users insert their own progress"
on public.user_progress for insert to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "Users update their own progress" on public.user_progress;
create policy "Users update their own progress"
on public.user_progress for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

grant select, insert, update on public.user_progress to authenticated;
