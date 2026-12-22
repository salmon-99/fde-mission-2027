-- Apply after hiring.sql, drive-eligibility.sql and placement-plus.sql.
begin;
create table if not exists public.pro_requests(
 id uuid primary key default gen_random_uuid(), owner uuid not null default auth.uid() references auth.users on delete cascade,
 kind text not null check(kind in ('Document','Resume','Reschedule','Internship','Referral')),
 application uuid references public.campus_applications on delete cascade, slot uuid references public.hiring_rounds on delete cascade,
 details text not null check(length(trim(details)) between 1 and 16000),
 decision text not null default 'Pending' check(decision in ('Pending','Approved','Rejected','Shortlisted')),
 feedback text check(length(feedback)<=3000), created timestamptz not null default now(),
 reviewed timestamptz, reviewer uuid
);
create table if not exists public.pro_problems(
 id uuid primary key default gen_random_uuid(), title text not null check(length(trim(title)) between 1 and 130),
 prompt text not null check(length(trim(prompt)) between 1 and 6000), starts timestamptz not null, ends timestamptz not null check(ends>starts),
 tests jsonb not null check(jsonb_typeof(tests)='array' and jsonb_array_length(tests) between 1 and 5)
);
create table if not exists public.pro_runs(
 id uuid primary key default gen_random_uuid(), owner uuid not null references auth.users on delete cascade,
 problem uuid references public.pro_problems, lang text not null, source text not null check(length(source) between 1 and 30000),
 created timestamptz not null default now(), verdict text default 'Running', passed int, total int, shared boolean not null default false
);
create table if not exists public.pro_comments(
 id uuid primary key default gen_random_uuid(), run uuid not null references public.pro_runs on delete cascade,
 owner uuid not null default auth.uid() references auth.users on delete cascade, body text not null check(length(trim(body)) between 1 and 1500),
 created timestamptz not null default now()
);
create table if not exists public.pro_targets(cohort uuid primary key references public.campus_cohorts on delete cascade,goal int not null check(goal between 1 and 100));
create table if not exists public.pro_downtime(id boolean primary key default true check(id),starts timestamptz not null,ends timestamptz not null check(ends>starts),message text not null check(length(trim(message)) between 1 and 300));
create table if not exists public.pro_history(id bigint generated always as identity primary key,subject uuid,actor uuid default auth.uid(),event text not null,created timestamptz not null default now());
create table if not exists public.pro_weeks(
 student uuid references auth.users on delete cascade,week date,activity bigint,submissions bigint,passed bigint,exam_avg numeric,primary key(student,week)
);
do $setup$
declare t text;
begin
 foreach t in array array['pro_requests','pro_problems','pro_runs','pro_comments','pro_targets','pro_downtime','pro_history','pro_weeks'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('drop policy if exists pro_admin on public.%I',t);
 execute format('create policy pro_admin on public.%I to authenticated using(public.is_fde_admin()) with check(public.is_fde_admin())',t);
 execute format('drop policy if exists pro_read on public.%I',t);
 end loop;
end;$setup$;
grant insert,update,delete on public.pro_targets,public.pro_downtime to authenticated;
grant insert on public.pro_problems to authenticated;
grant insert(id,kind,details,application,slot) on public.pro_requests to authenticated;
grant insert(run,body) on public.pro_comments to authenticated;
grant delete on public.pro_comments to authenticated;
grant select,insert,update on public.pro_runs to service_role;
grant select on public.pro_problems to service_role;
create policy pro_read on public.pro_requests for select to authenticated using(public.fde_session_ready() and
 (owner=auth.uid() or (kind in ('Resume','Reschedule') and public.hiring_app(application,true)) or (kind='Referral' and decision='Approved')));
drop policy if exists pro_send on public.pro_requests;
create policy pro_send on public.pro_requests for insert to authenticated with check(public.fde_session_ready() and owner=auth.uid() and
 ((kind in ('Document','Referral','Internship') and application is null and slot is null) or
 (exists(select from public.campus_applications a where a.id=application and a.student=auth.uid()) and
 ((kind='Resume' and slot is null) or (kind='Reschedule' and exists(select from public.hiring_rounds r where r.id=slot and r.application=pro_requests.application and r.booked and r.outcome='Pending' and r.starts>now()))))));
create policy pro_read on public.pro_runs for select to authenticated using(public.fde_session_ready() and (owner=auth.uid() or shared));
create policy pro_read on public.pro_comments for select to authenticated using(public.fde_session_ready() and exists(select from public.pro_runs r where r.id=run and (r.shared or r.owner=auth.uid())));
drop policy if exists pro_comment on public.pro_comments;
create policy pro_comment on public.pro_comments for insert to authenticated with check(public.fde_session_ready() and owner=auth.uid() and exists(select from public.pro_runs r where r.id=run and r.shared));
create policy pro_read on public.pro_downtime for select to authenticated using(public.fde_session_ready());
create policy pro_read on public.pro_weeks for select to authenticated using(public.fde_session_ready() and student=auth.uid());
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('fde-verification','fde-verification',false,5242880,array['application/pdf']) on conflict(id) do nothing;
do $bucket$ begin
 if exists(select from storage.buckets where id='fde-verification' and public) then raise exception 'Verification bucket must be private';end if;
end;$bucket$;
drop policy if exists pro_pdf_read on storage.objects;
create policy pro_pdf_read on storage.objects for select to authenticated using(bucket_id='fde-verification' and public.fde_session_ready() and (public.is_fde_admin() or (storage.foldername(name))[1]=auth.uid()::text));
drop policy if exists pro_pdf_write on storage.objects;
create policy pro_pdf_write on storage.objects for insert to authenticated with check(bucket_id='fde-verification' and public.fde_session_ready() and (storage.foldername(name))[1]=auth.uid()::text and name like '%.pdf');

create or replace function public.pro_review(req uuid,result text,note text,replacement timestamptz default null)
returns void language plpgsql security definer set search_path=pg_catalog as $review$
declare r public.pro_requests;
begin
 select * into strict r from public.pro_requests where id=req and decision='Pending' for update;
 if public.fde_session_ready() is not true or r.owner=auth.uid() or (public.is_fde_admin() or (r.kind in ('Resume','Reschedule') and public.hiring_app(r.application,true))) is not true then raise exception 'Independent reviewer required';end if;
 if result is null or result not in ('Approved','Rejected','Shortlisted') or (result='Shortlisted' and r.kind<>'Resume') then raise exception 'Invalid decision';end if;
 if result='Approved' and r.kind='Reschedule' then
  if replacement is null or replacement<=now() then raise exception 'Set a future slot';end if;
  perform pg_advisory_xact_lock(hashtext(r.owner::text));
  if exists(select from public.hiring_rounds h join public.campus_applications a on a.id=h.application where a.student=r.owner and h.booked and h.outcome='Pending' and h.starts=replacement) then raise exception 'Booking conflict';end if;
  update public.hiring_rounds set starts=replacement where id=r.slot and booked and outcome='Pending' and starts>now();
  if not found then raise exception 'Booking no longer active';end if;
 end if;
 if result='Shortlisted' then
  update public.campus_applications set result='Shortlisted',published_at=now() where id=r.application and campus_applications.result='Registered';
  if not found then raise exception 'Only registered applicants can be shortlisted';end if;
 end if;
 update public.pro_requests set decision=$2,feedback=note,reviewed=now(),reviewer=auth.uid() where id=req;
 insert into public.student_broadcasts(recipient,title,message) values(r.owner,r.kind||' review',result||' · See Career Requests for feedback.');
end;$review$;
create or replace function public.pro_contests()
returns table(id uuid,title text,prompt text,starts timestamptz,ends timestamptz)
language sql stable security definer set search_path=pg_catalog as $fn$
 select p.id,p.title,p.prompt,p.starts,p.ends from public.pro_problems p where public.fde_session_ready() and p.starts<=now() order by p.ends desc;
$fn$;
create or replace function public.pro_share(run_id uuid,show_code boolean)
returns void language plpgsql security definer set search_path=pg_catalog as $fn$
begin
 update public.pro_runs r set shared=show_code where r.id=run_id and r.owner=auth.uid() and public.fde_session_ready()
 and (not show_code or r.problem is null or exists(select from public.pro_problems p where p.id=r.problem and p.ends<=now()));
 if not found then raise exception 'Sharing is available after the contest closes';end if;
end;$fn$;

create or replace function public.pro_log()
returns trigger language plpgsql security definer set search_path=pg_catalog as $fn$
begin
 if tg_table_name='app_user_controls' then
 insert into public.pro_history(subject,event) values(new.user_id,case when new.is_enabled then 'Enabled' else 'Suspended' end||' · '||new.app_role);
 else
 insert into public.pro_history(subject,event) values(new.student,'Campus · '||new.status);
 end if;
 return null;
end;$fn$;
drop trigger if exists pro_accounts on public.app_user_controls;
create trigger pro_accounts after insert or update of is_enabled,app_role on public.app_user_controls for each row execute function public.pro_log();
drop trigger if exists pro_approvals on public.campus_students;
create trigger pro_approvals after insert or update of status on public.campus_students for each row execute function public.pro_log();
create or replace function public.pro_exam_signal(exam_id uuid)
returns void language plpgsql security definer set search_path=pg_catalog as $fn$
begin
 if public.fde_session_ready() and exists(select from public.campus_attempts t join public.campus_exams e on e.id=t.exam where t.student=auth.uid() and t.exam=exam_id and t.submitted_at is null and now()<e.starts_at+make_interval(mins=>e.minutes))
 and not exists(select from public.pro_history where subject=auth.uid() and event='Exam tab hidden · '||exam_id::text and created>now()-interval '15 seconds') then
 insert into public.pro_history(subject,event) values(auth.uid(),'Exam tab hidden · '||exam_id::text);
 end if;
end;$fn$;
create or replace function public.pro_weekly_job()
returns void language plpgsql security definer set search_path=pg_catalog as $fn$
declare stop_at timestamptz:=date_trunc('week',now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'; first_day timestamptz:=stop_at-interval '7 days';
begin
 insert into public.pro_weeks(student,week,activity,submissions,passed,exam_avg)
 select s.student,(first_day at time zone 'Asia/Kolkata')::date,
 (select count(*) from public.user_activity_events a where a.user_id=s.student and a.occurred_at>=first_day and a.occurred_at<stop_at),
 (select count(*) from public.pro_runs r where r.owner=s.student and r.created>=first_day and r.created<stop_at),
 (select count(*) from public.pro_runs r where r.owner=s.student and r.created>=first_day and r.created<stop_at and r.verdict='Passed'),
 (select round(avg(100.0*t.score/jsonb_array_length(e.paper)),1) from public.campus_attempts t join public.campus_exams e on e.id=t.exam where t.student=s.student and e.published and e.starts_at>=first_day and e.starts_at<stop_at)
 from public.campus_students s where s.status='Approved'
 on conflict(student,week) do update set activity=excluded.activity,submissions=excluded.submissions,passed=excluded.passed,exam_avg=excluded.exam_avg;
end;$fn$;
create or replace function public.pro_refresh_reports()
returns void language plpgsql security definer set search_path=pg_catalog as $fn$
begin
 if public.is_fde_admin() is not true then raise exception 'Admin only';end if;
 perform public.pro_weekly_job();
end;$fn$;
revoke all on function public.pro_log(),public.pro_weekly_job() from public,anon,authenticated;
revoke all on function public.pro_review(uuid,text,text,timestamptz),public.pro_contests(),public.pro_share(uuid,boolean),public.pro_exam_signal(uuid),public.pro_refresh_reports() from public,anon;
grant execute on function public.pro_review(uuid,text,text,timestamptz),public.pro_contests(),public.pro_share(uuid,boolean),public.pro_exam_signal(uuid),public.pro_refresh_reports() to authenticated;
create index if not exists pro_runs_owner_date on public.pro_runs(owner,created desc);
create index if not exists pro_requests_owner on public.pro_requests(owner);
create index if not exists pro_history_subject_date on public.pro_history(subject,created desc);
do $job$
begin
 if exists(select from pg_extension where extname='pg_cron') then
 perform cron.schedule('fde-weekly-performance','30 1 * * 1','select public.pro_weekly_job()');
 else raise notice 'Enable Supabase Cron then rerun this migration for automatic reports';end if;
end;$job$;
notify pgrst,'reload schema';
commit;
