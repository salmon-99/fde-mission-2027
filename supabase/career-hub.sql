-- Run after mentor-tools.sql, placement-drives.sql and student-workspace.sql.
begin;
alter table public.placement_drives add column if not exists salary_range text,
 add column if not exists selection_rounds text;

create table if not exists public.study_notebook(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 subject text not null check(length(trim(subject)) between 1 and 100),
 body text not null check(length(trim(body)) between 1 and 20000),
 pinned boolean not null default false,
 updated_at timestamptz not null default now()
);
create table if not exists public.circle_chat(
 id uuid primary key default gen_random_uuid(),
 circle_id uuid not null references public.study_circles(id) on delete cascade,
 sender uuid not null default auth.uid() references auth.users(id) on delete cascade,
 nickname text not null check(length(trim(nickname)) between 1 and 40),
 body text not null check(length(trim(body)) between 1 and 1500),
 sent_at timestamptz not null default now()
);
create index if not exists circle_chat_history on public.circle_chat(circle_id,sent_at desc);
create table if not exists public.portfolio_pages(
 owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 share_id uuid unique not null default gen_random_uuid(),
 display_name text not null check(length(trim(display_name)) between 1 and 100),
 education text, skills text, projects text, github text, linkedin text
);
create table if not exists public.practice_certificates(
 id uuid primary key default gen_random_uuid(),
 student_id uuid not null references auth.users(id) on delete cascade,
 challenge_id uuid not null references public.live_challenges(id),
 recipient text not null, title text not null, issued_at timestamptz not null default now(),
 unique(student_id,challenge_id)
);
alter table public.study_notebook enable row level security;
alter table public.circle_chat enable row level security;
alter table public.portfolio_pages enable row level security;
alter table public.practice_certificates enable row level security;
revoke all on public.study_notebook,public.circle_chat,public.portfolio_pages,public.practice_certificates from public,anon,authenticated;
grant select,insert,update,delete on public.study_notebook to authenticated;
grant select,insert(circle_id,nickname,body) on public.circle_chat to authenticated;
grant select,insert,update,delete on public.portfolio_pages to authenticated;
grant select on public.practice_certificates to authenticated;
drop policy if exists notebook_owner on public.study_notebook;
create policy notebook_owner on public.study_notebook to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
drop policy if exists portfolio_owner on public.portfolio_pages;
create policy portfolio_owner on public.portfolio_pages to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
drop policy if exists read_own_certificate on public.practice_certificates;
create policy read_own_certificate on public.practice_certificates for select to authenticated using(student_id=auth.uid());
drop policy if exists circle_chat_members on public.circle_chat;
create policy circle_chat_members on public.circle_chat to authenticated
 using(circle_id in (select m.circle_id from public.circle_members m where m.user_id=auth.uid()))
 with check(sender=auth.uid() and circle_id in (select m.circle_id from public.circle_members m where m.user_id=auth.uid()));
do $realtime$
begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime' and not puballtables)
 and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='circle_chat') then
  alter publication supabase_realtime add table public.circle_chat;
 end if;
end;
$realtime$;

create or replace function public.claim_practice_certificates()
returns void language sql security definer set search_path=pg_catalog as $claim$
 insert into public.practice_certificates(student_id,challenge_id,recipient,title)
 select e.student_id,e.challenge_id,coalesce(p.name,e.nickname),c.title
 from public.challenge_entries e join public.live_challenges c on c.id=e.challenge_id
 left join public.student_profiles p on p.user_id=e.student_id
 where e.student_id=auth.uid() and e.score=3
 on conflict(student_id,challenge_id) do nothing;
$claim$;
create or replace function public.verify_practice_certificate(p_id uuid)
returns table(recipient text,title text,issued_at timestamptz)
language sql stable security definer set search_path=pg_catalog as $verify$
 select c.recipient,c.title,c.issued_at from public.practice_certificates c where c.id=p_id;
$verify$;
create or replace function public.view_shared_portfolio(p_id uuid)
returns table(display_name text,education text,skills text,projects text,github text,linkedin text)
language sql stable security definer set search_path=pg_catalog as $portfolio$
 select p.display_name,p.education,p.skills,p.projects,p.github,p.linkedin from public.portfolio_pages p where p.share_id=p_id;
$portfolio$;
revoke all on function public.claim_practice_certificates(),public.verify_practice_certificate(uuid),public.view_shared_portfolio(uuid) from public,anon;
grant execute on function public.claim_practice_certificates() to authenticated;
grant execute on function public.verify_practice_certificate(uuid),public.view_shared_portfolio(uuid) to anon,authenticated;
notify pgrst,'reload schema';
commit;