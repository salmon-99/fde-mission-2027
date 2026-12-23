-- Add personal study sessions and weekly targets. Earlier local timer history is preserved in the browser.
begin;
create table if not exists public.study_focus_log (
 student uuid not null default auth.uid() references auth.users on delete cascade,
 session_id uuid not null,
 study_date date not null,
 finished_at timestamptz not null,
 topic text not null check (length(trim(topic)) between 1 and 100),
 minutes int not null check (minutes between 1 and 180),
 primary key(student,session_id)
);
create index if not exists study_focus_by_day on public.study_focus_log(student,study_date);
create table if not exists public.study_week_goals (
 student uuid not null default auth.uid() references auth.users on delete cascade,
 monday date not null check(extract(isodow from monday)=1),
 minutes int not null check(minutes between 1 and 10080),
 sessions int not null check(sessions between 1 and 1000),
 days int not null check(days between 1 and 7),
 primary key(student,monday)
);
alter table public.study_focus_log enable row level security;
alter table public.study_week_goals enable row level security;
revoke all on public.study_focus_log,public.study_week_goals from public,anon,authenticated;
grant select,insert on public.study_focus_log to authenticated;
grant select,insert,update on public.study_week_goals to authenticated;
drop policy if exists personal_focus on public.study_focus_log;
create policy personal_focus on public.study_focus_log to authenticated
 using((select auth.uid())=student and (select public.fde_session_ready()))
 with check((select auth.uid())=student and (select public.fde_session_ready()));
drop policy if exists personal_goals on public.study_week_goals;
create policy personal_goals on public.study_week_goals to authenticated
 using((select auth.uid())=student and (select public.fde_session_ready()))
 with check((select auth.uid())=student and (select public.fde_session_ready()));
notify pgrst,'reload schema';
commit;
