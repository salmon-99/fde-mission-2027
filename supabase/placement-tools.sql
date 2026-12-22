-- Prerequisites: admin-dashboard.sql, placement-drives.sql, interview-experiences.sql.
begin;
create table if not exists public.placement_offers (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users on delete cascade,
 company text not null check(length(trim(company)) between 1 and 120),
 job_title text not null check(length(trim(job_title)) between 1 and 120),
 annual_inr numeric(14,2) not null check(annual_inr>=0),
 joining_date date not null,
 decision text not null default 'Pending' check(decision in ('Accepted','Pending','Declined'))
);
alter table public.placement_offers enable row level security;
revoke all on public.placement_offers from public,anon,authenticated;
grant select,insert,update,delete on public.placement_offers to authenticated;
drop policy if exists own_offers on public.placement_offers;
create policy own_offers on public.placement_offers to authenticated
 using(owner_id=auth.uid()) with check(owner_id=auth.uid());

create table if not exists public.practice_aliases (
 user_id uuid primary key default auth.uid() references auth.users on delete cascade,
 nickname text not null unique check(length(trim(nickname)) between 2 and 32)
);
alter table public.practice_aliases enable row level security;
revoke all on public.practice_aliases from public,anon,authenticated;
grant select,insert,update,delete on public.practice_aliases to authenticated;
drop policy if exists own_alias on public.practice_aliases;
create policy own_alias on public.practice_aliases to authenticated
 using(user_id=auth.uid()) with check(user_id=auth.uid());

create or replace function public.practice_rankings()
returns table(nickname text, solved bigint, quiz_average integer, points bigint)
language sql stable security definer set search_path=pg_catalog as $$
 with stats as (
  select a.nickname,
   (select count(*) from jsonb_each(case when jsonb_typeof(p.payload->'codingPractice')='object'
      then p.payload->'codingPractice' else '{}'::jsonb end) item
      where item.value='true'::jsonb and item.key ~ '^(LeetCode:[0-7]|GeeksforGeeks:[0-5])$') as solved,
   coalesce((select round(avg(case when q->>'score' ~ '^([0-9]{1,2}|100)$' then (q->>'score')::int end))::int
    from jsonb_array_elements(case when jsonb_typeof(p.payload->'readinessAttempts')='array'
     then p.payload->'readinessAttempts' else '[]'::jsonb end) as attempts(q)),0) as quiz_average
  from public.practice_aliases a left join public.user_progress p on p.user_id=a.user_id
  where auth.uid() is not null
 )
 select s.nickname,s.solved,s.quiz_average,s.solved*10+s.quiz_average from stats s
 order by 4 desc,1;
$$;
revoke all on function public.practice_rankings() from public,anon;
grant execute on function public.practice_rankings() to authenticated;

create table if not exists public.placement_forum (
 id uuid primary key default gen_random_uuid(),
 author_id uuid not null default auth.uid() references auth.users on delete cascade,
 parent_id uuid references public.placement_forum(id) on delete cascade,
 body text not null check(length(trim(body)) between 1 and 2000),
 created_at timestamptz not null default now()
);
create index if not exists placement_forum_parent on public.placement_forum(parent_id,created_at);
alter table public.placement_forum enable row level security;
revoke all on public.placement_forum from public,anon,authenticated;
grant select(id,parent_id,body,created_at), insert(parent_id,body) on public.placement_forum to authenticated;
drop policy if exists forum_read on public.placement_forum;
create policy forum_read on public.placement_forum for select to authenticated using(true);
drop policy if exists forum_post on public.placement_forum;
create policy forum_post on public.placement_forum for insert to authenticated with check(
 author_id=auth.uid() and (parent_id is null or exists (
 select 1 from public.placement_forum parent where parent.id=placement_forum.parent_id and parent.parent_id is null)));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('fde-certificates','fde-certificates',false,10485760,array['application/pdf','image/jpeg','image/png'])
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists private_certificates on storage.objects;
create policy private_certificates on storage.objects for all to authenticated
using(bucket_id='fde-certificates' and (storage.foldername(name))[1]=auth.uid()::text)
with check(bucket_id='fde-certificates' and (storage.foldername(name))[1]=auth.uid()::text);
notify pgrst,'reload schema';
commit;