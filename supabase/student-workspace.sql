-- Apply after admin-dashboard.sql and mentor-tools.sql.
begin;

-- One sign-in day per account in India, including previously logged events.
create or replace function public.placement_attendance()
returns table(student text,attendance_day date)
language sql stable security definer set search_path=pg_catalog as $$
 select distinct u.email::text,(a.occurred_at at time zone 'Asia/Kolkata')::date
 from public.admin_auth_activity a join auth.users u on u.id=a.user_id
 where a.event_type='login' and (a.user_id=auth.uid() or public.is_fde_admin())
 order by 2 desc,1;
$$;

create table if not exists public.mentor_notes (
 id uuid primary key default gen_random_uuid(),
 mentor_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 student_id uuid not null references auth.users(id) on delete cascade,
 feedback text not null check(length(trim(feedback)) between 1 and 2000),
 task text not null check(length(trim(task)) between 1 and 500),
 due_on date not null,
 done boolean not null default false
);
alter table public.mentor_notes enable row level security;
revoke all on public.mentor_notes from public,anon,authenticated;
grant select,insert(student_id,feedback,task,due_on),update(done) on public.mentor_notes to authenticated;
create or replace function public.assigned_students()
returns table(id uuid,label text) language sql stable security definer set search_path=pg_catalog as $$
 select a.student_id,coalesce(s.name,u.email::text)
 from public.mentor_assignments a join auth.users u on u.id=a.student_id
 left join public.student_profiles s on s.user_id=a.student_id
 where a.mentor_id=auth.uid() and not exists(select 1 from public.app_user_controls c where c.user_id=auth.uid() and not c.is_enabled);
$$;
drop policy if exists read_notes on public.mentor_notes;
create policy read_notes on public.mentor_notes for select to authenticated using
 (student_id=auth.uid() or (mentor_id=auth.uid() and student_id in (select id from public.assigned_students())));
drop policy if exists write_notes on public.mentor_notes;
create policy write_notes on public.mentor_notes for insert to authenticated with check
 (mentor_id=auth.uid() and student_id in (select id from public.assigned_students()));
drop policy if exists finish_notes on public.mentor_notes;
create policy finish_notes on public.mentor_notes for update to authenticated
 using(student_id=auth.uid()) with check(student_id=auth.uid());

create table if not exists public.study_circles (
 id uuid primary key default gen_random_uuid(),
 name text unique not null check(length(trim(name)) between 2 and 80)
);
create table if not exists public.circle_members (
 circle_id uuid references public.study_circles on delete cascade,
 user_id uuid default auth.uid() references auth.users on delete cascade,
 primary key(circle_id,user_id)
);
create table if not exists public.circle_links (
 id uuid primary key default gen_random_uuid(),
 circle_id uuid not null references public.study_circles on delete cascade,
 title text not null check(length(trim(title)) between 1 and 120),
 url text not null check(length(url)<=2000 and url ~ '^https://[^[:space:]]+$')
);
alter table public.study_circles enable row level security;
alter table public.circle_members enable row level security;
alter table public.circle_links enable row level security;
revoke all on public.study_circles,public.circle_members,public.circle_links from public,anon,authenticated;
grant select,insert(name) on public.study_circles to authenticated;
grant select,insert(circle_id),delete on public.circle_members to authenticated;
grant select,insert(circle_id,title,url) on public.circle_links to authenticated;
drop policy if exists open_circles on public.study_circles;
create policy open_circles on public.study_circles to authenticated using(true) with check(true);
drop policy if exists own_membership on public.circle_members;
create policy own_membership on public.circle_members to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
drop policy if exists shared_resources on public.circle_links;
create policy shared_resources on public.circle_links to authenticated
 using(circle_id in (select m.circle_id from public.circle_members m where m.user_id=auth.uid()))
 with check(circle_id in (select m.circle_id from public.circle_members m where m.user_id=auth.uid()));

create table if not exists public.live_challenges (
 id uuid primary key default gen_random_uuid(),
 title text not null check(length(trim(title)) between 1 and 100),
 exercise integer not null check(exercise between 0 and 2),
 starts_at timestamptz not null, ends_at timestamptz not null check(ends_at>starts_at)
);
create table if not exists public.challenge_entries (
 challenge_id uuid references public.live_challenges on delete cascade,
 student_id uuid references auth.users on delete cascade,
 nickname text not null check(length(trim(nickname)) between 2 and 32),
 score integer not null, submitted_at timestamptz not null default now(),
 primary key(challenge_id,student_id)
);
alter table public.live_challenges enable row level security;
alter table public.challenge_entries enable row level security;
revoke all on public.live_challenges,public.challenge_entries from public,anon,authenticated;
grant select,insert on public.live_challenges to authenticated;
grant select(challenge_id,nickname,score,submitted_at) on public.challenge_entries to authenticated;
drop policy if exists read_challenges on public.live_challenges;
create policy read_challenges on public.live_challenges for select to authenticated using(true);
drop policy if exists schedule_challenges on public.live_challenges;
create policy schedule_challenges on public.live_challenges for insert to authenticated with check(public.is_fde_admin() and ends_at>now());
drop policy if exists contest_rankings on public.challenge_entries;
create policy contest_rankings on public.challenge_entries for select to authenticated using(true);

create or replace function public.submit_live_challenge(p_id uuid,p_name text,p_results jsonb)
returns integer language plpgsql security definer set search_path=pg_catalog as $$
declare kind integer; expected jsonb; points integer;
begin
 select exercise into kind from public.live_challenges where id=p_id and now()>=starts_at and now()<ends_at;
 if kind is null or auth.uid() is null then raise exception 'Contest is not open'; end if;
 expected:=case kind when 0 then '[6,0,-2]'::jsonb when 1 then '["olleh","","ba"]'::jsonb else '[2,2,0]'::jsonb end;
 select count(*)::int into points from generate_series(0,2) as idx(n) where (p_results->idx.n)=(expected->idx.n);
 insert into public.challenge_entries(challenge_id,student_id,nickname,score)
 values(p_id,auth.uid(),trim(p_name),points);
 return points;
exception when unique_violation then raise exception 'Your entry has already been recorded';
end;
$$;
revoke all on function public.placement_attendance(),public.assigned_students(),public.submit_live_challenge(uuid,text,jsonb) from public,anon;
grant execute on function public.placement_attendance(),public.assigned_students(),public.submit_live_challenge(uuid,text,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
