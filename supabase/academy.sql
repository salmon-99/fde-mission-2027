-- Requires launch.sql, student-workspace.sql, career-release.sql and earlier migrations.
begin;
create table if not exists public.edu_roles(id uuid primary key default gen_random_uuid(),name text not null unique check(length(trim(name))>0),rights text[] not null check(rights <@ array['courses','attendance','careers','reports','announcements']::text[]));
create table if not exists public.edu_staff(member uuid primary key references auth.users on delete cascade,role_id uuid not null references public.edu_roles on delete cascade);
create or replace function public.edu_can(cap text) returns boolean language sql security definer stable set search_path=pg_catalog as $fn$
select public.fde_session_ready() and (public.is_fde_admin() or exists(select from public.edu_staff s join public.edu_roles r on r.id=s.role_id where s.member=auth.uid() and cap=any(r.rights)));
$fn$;
create table if not exists public.edu_years(id uuid primary key default gen_random_uuid(),title text unique not null,starts date not null,ends date not null check(ends>=starts and ends-starts<500),archived boolean not null default false);
create table if not exists public.edu_terms(student uuid references public.campus_students on delete cascade,yr uuid references public.edu_years,semester int not null check(semester between 1 and 12),primary key(student,yr));
create table if not exists public.edu_courses(id uuid primary key default gen_random_uuid(),yr uuid not null references public.edu_years,semester int not null check(semester between 0 and 12),title text not null check(length(trim(title))>0),faculty uuid references auth.users on delete set null,hours int not null check(hours between 1 and 1000),video text check(video is null or video ~ '^https://[^[:space:]]+$'),notes text check(notes is null or notes ~ '^https://[^[:space:]]+$'),unique(yr,semester,title));
create table if not exists public.edu_enroll(student uuid default auth.uid() references public.campus_students on delete cascade,course uuid references public.edu_courses on delete cascade,seconds int default 0 not null check(seconds>=0),progress int default 0 not null check(progress between 0 and 100),primary key(student,course));
create table if not exists public.edu_pages(id uuid primary key default gen_random_uuid(),circle uuid not null references public.study_circles on delete cascade,writer uuid default auth.uid() references auth.users on delete set null,body text not null check(length(trim(body)) between 1 and 16000),created timestamptz not null default now());
create table if not exists public.edu_records(id uuid primary key default gen_random_uuid(),student uuid not null default auth.uid() references auth.users on delete cascade,kind text not null check(kind in ('Leave','Joining proof','Internship conversion','Alumni job','Recruiter rating')),details text not null check(length(trim(details)) between 1 and 2500),day date not null,drive uuid references public.placement_drives,rating int check(rating between 1 and 5),status text not null default 'Pending' check(status in ('Pending','Approved','Rejected')),reply text check(length(reply)<=2000),created timestamptz default now(),check(kind<>'Recruiter rating' or (rating is not null and drive is not null)));
create unique index if not exists edu_rating_unique on public.edu_records(student,drive) where kind='Recruiter rating';
create unique index if not exists edu_leave_unique on public.edu_records(student,day) where kind='Leave' and status<>'Rejected';
create table if not exists public.edu_notices(id uuid primary key default gen_random_uuid(),title text not null check(length(trim(title)) between 1 and 120),body text not null check(length(trim(body)) between 1 and 2000),scheduled timestamptz not null,delivered timestamptz);
create table if not exists public.edu_limits(drive uuid primary key references public.placement_drives,capacity int not null check(capacity>0));
create table if not exists public.edu_policy(id boolean primary key default true check(id),max_accepted int check(max_accepted between 1 and 100));
insert into public.edu_policy(id) values(true) on conflict do nothing;
create table if not exists public.edu_rewards(student uuid references auth.users on delete cascade,item text check(item in ('Bronze','Silver','Gold')),shared boolean default false not null,alias text check(length(trim(alias)) between 2 and 36),primary key(student,item),check(not shared or alias is not null));
create table if not exists public.edu_tasks(id uuid primary key default gen_random_uuid(),student uuid default auth.uid() not null references auth.users on delete cascade,title text not null check(length(trim(title)) between 1 and 300),due date not null,done boolean not null default false,notified boolean not null default false);
create table if not exists public.edu_calendar(student uuid primary key default auth.uid() references auth.users on delete cascade,token uuid not null default gen_random_uuid() unique);
do $init$
declare t text;cap text;
begin
 foreach t in array array['edu_roles','edu_staff','edu_years','edu_terms','edu_courses','edu_enroll','edu_pages','edu_records','edu_notices','edu_limits','edu_policy','edu_rewards','edu_tasks','edu_calendar'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('drop policy if exists edu_manage on public.%I',t);
 execute format('drop policy if exists edu_read on public.%I',t);
 execute format('drop policy if exists edu_add on public.%I',t);
 if t in ('edu_roles','edu_staff','edu_years','edu_terms','edu_courses','edu_notices','edu_limits','edu_policy') then
 cap:=case when t in ('edu_terms','edu_courses') then 'courses' when t='edu_notices' then 'announcements' else 'admin' end;
 execute format('grant insert,update,delete on public.%I to authenticated',t);
 execute format('create policy edu_manage on public.%I to authenticated using(public.edu_can(%L)) with check(public.edu_can(%L))',t,cap,cap);
 execute format('drop trigger if exists edu_log on public.%I',t);
 execute format('create trigger edu_log after insert or update or delete on public.%I for each row execute function public.log_placement_moderation()',t);
 end if;
 if t in ('edu_years','edu_courses','edu_limits','edu_policy') then
 execute format('create policy edu_read on public.%I for select to authenticated using(public.fde_session_ready())',t);
 end if;
 end loop;
end;$init$;
revoke delete on public.edu_policy,public.edu_years,public.edu_terms,public.edu_courses from authenticated;
create policy edu_read on public.edu_terms for select to authenticated using(public.fde_session_ready() and student=auth.uid());
grant insert(course),update(progress,seconds) on public.edu_enroll to authenticated;
create policy edu_read on public.edu_enroll for select to authenticated using(public.fde_session_ready() and (student=auth.uid() or public.edu_can('courses') or exists(select from public.edu_courses c where c.id=course and c.faculty=auth.uid())));
create policy edu_add on public.edu_enroll for insert to authenticated with check(student=auth.uid() and public.fde_session_ready() and exists(
 select from public.edu_courses c join public.edu_years y on c.yr=y.id join public.campus_students s on s.student=auth.uid()
 left join public.edu_terms t on t.yr=y.id and t.student=auth.uid()
 where c.id=course and not y.archived and s.status='Approved' and (c.semester=0 or c.semester=t.semester)));
create policy edu_manage on public.edu_enroll for update to authenticated using(student=auth.uid() and public.fde_session_ready());
grant insert(circle,body) on public.edu_pages to authenticated;
create policy edu_read on public.edu_pages for select to authenticated using(public.fde_session_ready() and exists(select from public.circle_members m where m.circle_id=circle and m.user_id=auth.uid()));
create policy edu_add on public.edu_pages for insert to authenticated with check(public.fde_session_ready() and writer=auth.uid() and exists(select from public.circle_members m where m.circle_id=circle and m.user_id=auth.uid()));
grant insert(id,kind,details,day,drive,rating),update(status,reply) on public.edu_records to authenticated;
create policy edu_read on public.edu_records for select to authenticated using(public.fde_session_ready() and (student=auth.uid() or public.edu_can(case when kind='Leave' then 'attendance' when kind='Joining proof' then 'admin' else 'careers' end)));
create policy edu_manage on public.edu_records for update to authenticated using(student<>auth.uid() and public.edu_can(case when kind='Leave' then 'attendance' when kind='Joining proof' then 'admin' else 'careers' end));
create policy edu_add on public.edu_records for insert to authenticated with check(student=auth.uid() and public.fde_session_ready() and (kind<>'Recruiter rating' or exists(select from public.campus_applications a where a.drive=edu_records.drive and a.student=auth.uid())));
grant update(shared,alias) on public.edu_rewards to authenticated;
grant insert(title,due),update(done),delete on public.edu_tasks to authenticated;
grant insert(student),delete on public.edu_calendar to authenticated;
create policy edu_manage on public.edu_rewards to authenticated using(student=auth.uid() and public.fde_session_ready()) with check(student=auth.uid() and public.fde_session_ready());
create policy edu_manage on public.edu_tasks to authenticated using(student=auth.uid() and public.fde_session_ready()) with check(student=auth.uid() and public.fde_session_ready());
create policy edu_manage on public.edu_calendar to authenticated using(student=auth.uid() and public.fde_session_ready()) with check(student=auth.uid() and public.fde_session_ready());
alter table public.campus_questions add column if not exists explanation text;
alter table public.campus_exams add column if not exists penalty int not null default 0 check(penalty between 0 and 1),add column if not exists shuffle boolean not null default false;
create or replace function public.campus_take_exam(p_exam uuid,p_answers jsonb default null,p_finish boolean default false)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $exam$
declare e public.campus_exams; attempt public.campus_attempts; questions jsonb; marks int;
begin
 if not exists(select 1 from public.campus_my_exams() x where x.id=p_exam) then raise exception 'Registration required'; end if;
 select * into strict e from public.campus_exams where id=p_exam;
 if now()<e.starts_at or now()>=e.starts_at+make_interval(mins=>e.minutes) then raise exception 'Exam is closed'; end if;
 insert into public.campus_attempts(exam,student) values(p_exam,auth.uid()) on conflict do nothing;
 select * into strict attempt from public.campus_attempts where exam=p_exam and student=auth.uid() for update;
 if attempt.submitted_at is not null then raise exception 'Already submitted'; end if;
 if p_answers is not null then
   if jsonb_typeof(p_answers)<>'object' or pg_column_size(p_answers)>100000 then raise exception 'Invalid answers'; end if;
   if exists(select from jsonb_each_text(p_answers) where value is null or value not in ('1','2','3','4')) then raise exception 'Invalid choice';end if;
   select coalesce(sum(case when not (p_answers ? q.n::text) then 0 when p_answers->>(q.n::text)=q.item->>'correct' then 1 else -e.penalty end),0)::int into marks from jsonb_array_elements(e.paper) with ordinality q(item,n)
;
   update public.campus_attempts set answers=p_answers,score=marks,submitted_at=case when p_finish then now() end
    where exam=p_exam and student=auth.uid() returning * into attempt;
 end if;
 select jsonb_agg(jsonb_build_object('prompt',q.item->'prompt','choices',q.item->'choices','key',q.n) order by case when e.shuffle then md5(e.id::text||auth.uid()::text||q.n::text) end,q.n)
 into questions from jsonb_array_elements(e.paper) with ordinality q(item,n);
 return jsonb_build_object('questions',questions,'penalty',e.penalty,'answers',attempt.answers,'remaining',extract(epoch from e.starts_at+make_interval(mins=>e.minutes)-now()));
end;
$exam$;

create or replace function public.edu_review(exam_id uuid)
returns table(question text,chosen text,correct text,explanation text)
language sql stable security definer set search_path=pg_catalog as $fn$
 select q.x->>'prompt',q.x->'choices'->>(case when (t.answers->>q.n::text) in ('1','2','3','4') then (t.answers->>q.n::text)::int-1 end),q.x->'choices'->>((q.x->>'correct')::int-1),q.x->>'explanation'
 from public.campus_attempts t join public.campus_exams e on e.id=t.exam cross join lateral jsonb_array_elements(e.paper) with ordinality q(x,n)
 where t.exam=exam_id and t.student=auth.uid() and public.fde_session_ready() and e.published and now()>=e.starts_at+make_interval(mins=>e.minutes) order by q.n;
$fn$;
create or replace function public.edu_tick()
returns void language plpgsql security definer set search_path=pg_catalog as $fn$
begin
 update public.campus_attempts t set submitted_at=e.starts_at+make_interval(mins=>e.minutes) from public.campus_exams e
 where t.exam=e.id and t.submitted_at is null and now()>=e.starts_at+make_interval(mins=>e.minutes);
 with due as (update public.edu_notices set delivered=now() where delivered is null and scheduled<=now() returning title,body)
 insert into public.student_broadcasts(recipient,title,message) select s.student,d.title,d.body from due d cross join public.campus_students s where s.status='Approved';
 with due as (update public.edu_tasks set notified=true where not done and not notified and due<=(now() at time zone 'Asia/Kolkata')::date returning student,title)
 insert into public.student_broadcasts(recipient,title,message) select student,'Study reminder',title from due;
end;$fn$;
create or replace function public.edu_timeout(p_exam uuid)
returns void language sql security definer set search_path=pg_catalog as $fn$
 update public.campus_attempts t set submitted_at=e.starts_at+make_interval(mins=>e.minutes) from public.campus_exams e
 where t.exam=p_exam and t.exam=e.id and t.student=auth.uid() and public.fde_session_ready() and t.submitted_at is null and now()>=e.starts_at+make_interval(mins=>e.minutes);
$fn$;
create or replace function public.edu_enforce()
returns trigger language plpgsql security definer set search_path=pg_catalog as $fn$
declare lim int;
begin
 if tg_op='INSERT' then
 perform pg_advisory_xact_lock(hashtext(new.drive::text));
 select capacity into lim from public.edu_limits where drive=new.drive;
 if lim is not null and (select count(*) from public.campus_applications where drive=new.drive)>=lim then raise exception 'Registration limit reached';end if;
 elsif new.response='Accepted' and old.response is distinct from 'Accepted' then
 perform pg_advisory_xact_lock(hashtext(new.student::text));
 select max_accepted into lim from public.edu_policy where id;
 if lim is not null and (select count(*) from public.campus_applications where student=new.student and response='Accepted')>=lim then raise exception 'Accepted offer limit reached';end if;
 end if;return new;
end;$fn$;
drop trigger if exists edu_limits_check on public.campus_applications;
create trigger edu_limits_check before insert or update of response on public.campus_applications for each row execute function public.edu_enforce();
create or replace function public.edu_allocate(job_id uuid,round_in text,venue text,first_slot timestamptz,gap int)
returns int language plpgsql security definer set search_path=pg_catalog as $fn$
declare a record;moment timestamptz:=first_slot;n int:=0;
begin
 if public.hiring_staff(job_id) is not true or first_slot<=now() or gap is null or gap not between 5 and 240 then raise exception 'Check assignment and date';end if;
 perform pg_advisory_xact_lock(hashtext(job_id::text));
 for a in select s.app,c.student from public.launch_screen() s join public.campus_applications c on c.id=s.app where s.job=job_id and s.eligible and s.status in ('Registered','Shortlisted')
 and not exists(select from public.hiring_rounds r where r.application=c.id and r.label=round_in and r.outcome<>'Cancelled') order by c.student loop
  perform pg_advisory_xact_lock(hashtext(a.student::text));
  while exists(select from public.hiring_rounds r join public.campus_applications c on c.id=r.application where
  (r.application=a.app and r.starts=moment) or (r.outcome='Pending' and (r.location=venue or (c.student=a.student and r.booked)) and abs(extract(epoch from r.starts-moment))<gap*60)) loop
   moment:=moment+make_interval(mins=>gap);
  end loop;
  insert into public.hiring_rounds(application,label,starts,location,booked) values(a.app,round_in,moment,venue,true);
  n:=n+1;moment:=moment+make_interval(mins=>gap);
 end loop;
 return n;
end;$fn$;
create or replace function public.edu_funnel()
returns table(company text,drive_role text,deadline date,registered bigint,interviewed bigint,selected bigint,accepted bigint)
language sql stable security definer set search_path=pg_catalog as $fn$
 select d.company,d.role,d.deadline,count(a.id),count(a.id) filter(where exists(select from public.hiring_rounds r where r.application=a.id and r.outcome in ('Passed','Failed','Retry'))),
 count(a.id) filter(where a.result='Selected'),count(a.id) filter(where a.response='Accepted')
 from public.placement_drives d left join public.campus_applications a on a.drive=d.id where public.edu_can('reports') or (public.fde_session_ready() and d.published)
 group by d.id order by d.deadline desc;
$fn$;
create or replace function public.edu_archive_guard()
returns trigger language plpgsql security definer set search_path=pg_catalog as $fn$
begin
 if exists(select from public.edu_years where id=new.yr and archived) then raise exception 'Year is archived';end if;
 if tg_op='UPDATE' and old.yr<>new.yr then raise exception 'Cannot transfer academic year';end if;
 return new;
end;$fn$;
drop trigger if exists archive_guard on public.edu_terms;
create trigger archive_guard before insert or update on public.edu_terms for each row execute function public.edu_archive_guard();
drop trigger if exists archive_guard on public.edu_courses;
create trigger archive_guard before insert or update on public.edu_courses for each row execute function public.edu_archive_guard();
create or replace function public.edu_roster()
returns table(student uuid,full_name text,roll_no text,department text,batch text) language sql security definer stable set search_path=pg_catalog as $fn$
 select s.student,s.full_name,s.roll_no,c.department,c.batch from public.campus_students s join public.campus_cohorts c on c.id=s.cohort where s.status='Approved' and public.edu_can('courses') order by c.department,c.batch,s.roll_no;
$fn$;
create or replace function public.edu_attendance(period_start date,period_end date)
returns table(student_name text,roll text,working bigint,present bigint,excused bigint,percent numeric)
language sql stable security definer set search_path=pg_catalog as $fn$
 with days as (select period_start+i as d from generate_series(0,least(period_end,(now() at time zone 'Asia/Kolkata')::date)-period_start) i where extract(isodow from period_start+i)<=5 and period_end-period_start between 0 and 366),
 logins as (select distinct user_id,(occurred_at at time zone 'Asia/Kolkata')::date as d from public.admin_auth_activity where event_type='login' and occurred_at>=period_start::timestamp at time zone 'Asia/Kolkata'),
 rows as (select s.student,s.full_name,s.roll_no,count(*) as w,count(l.user_id) as p,count(r.id) filter(where l.user_id is null) as e from public.campus_students s cross join days
 left join logins l on l.user_id=s.student and l.d=days.d left join public.edu_records r on r.student=s.student and r.kind='Leave' and r.status='Approved' and r.day=days.d
 where s.status='Approved' and public.fde_session_ready() and (s.student=auth.uid() or public.edu_can('attendance') or public.edu_can('reports')) group by s.student,s.full_name,s.roll_no)
 select full_name,roll_no,w,p,e,round(100.0*p/nullif(w-e,0),1) from rows;
$fn$;
create or replace function public.edu_points()
returns int language sql stable security definer set search_path=pg_catalog as $fn$
 select case when public.fde_session_ready() then
 (select count(*)::int*50 from public.launch_awards where student=auth.uid() and not revoked)
 +(select count(distinct problem)::int*10 from public.pro_runs where owner=auth.uid() and verdict='Passed')
 +(select count(*)::int*10 from public.campus_attempts where student=auth.uid() and submitted_at is not null)
 -(select coalesce(sum(case item when 'Bronze' then 10 when 'Silver' then 30 else 50 end),0)::int from public.edu_rewards where student=auth.uid()) else 0 end;
$fn$;
create or replace function public.edu_buy(product text)
returns void language plpgsql security definer set search_path=pg_catalog as $fn$
begin
 perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
 if public.fde_session_ready() is not true or public.edu_points()<(case product when 'Bronze' then 10 when 'Silver' then 30 else 50 end) then raise exception 'Insufficient points';end if;
 insert into public.edu_rewards(student,item) values(auth.uid(),product);
end;$fn$;
create or replace function public.edu_badges()
returns table(nickname text,badge text) language sql stable security definer set search_path=pg_catalog as $fn$
 select alias,item from public.edu_rewards where shared order by alias,item;
$fn$;
create or replace function public.edu_feed(secret uuid)
returns jsonb language sql security definer stable set search_path=pg_catalog as $fn$
 with calendar as (
 select t.student from public.edu_calendar t where t.token=secret and not exists(select from public.app_user_controls c where c.user_id=t.student and not c.is_enabled)
 ), events as (
 select r.id,'Placement interview' as label,r.starts,30 as minutes from public.hiring_rounds r join public.campus_applications a on a.id=r.application join calendar c on c.student=a.student where r.booked and r.outcome<>'Cancelled'
 union all select e.id,'Placement exam',e.starts_at,e.minutes from public.campus_exams e join public.campus_applications a on e.drive=a.drive join calendar c on c.student=a.student where a.result<>'Not selected'
 union all select t.id,'Study goal due',(t.due+time '09:00') at time zone 'Asia/Kolkata',15 from public.edu_tasks t join calendar c on c.student=t.student where not t.done
 union all select s.id,'Alumni session',s.starts,30 from public.plus_alumni s join public.plus_bookings b on b.slot=s.id join calendar c on c.student=b.student)
 select case when exists(select from calendar) then coalesce((select jsonb_agg(to_jsonb(events)) from events where starts>=now()-interval '30 days'),'[]'::jsonb) end;
$fn$;
revoke all on function public.edu_feed(uuid),public.edu_enforce(),public.edu_archive_guard(),public.edu_tick() from public,anon,authenticated;
grant execute on function public.edu_feed(uuid) to service_role;
revoke all on function public.edu_badges() from public;
grant execute on function public.edu_badges() to anon,authenticated;
do $permissions$
declare f regprocedure;
begin
 foreach f in array array['public.edu_can(text)'::regprocedure,'public.edu_roster()'::regprocedure,'public.edu_attendance(date,date)'::regprocedure,'public.edu_points()'::regprocedure,'public.edu_buy(text)'::regprocedure,'public.edu_review(uuid)'::regprocedure,'public.edu_timeout(uuid)'::regprocedure,'public.edu_allocate(uuid,text,text,timestamptz,int)'::regprocedure,'public.edu_funnel()'::regprocedure] loop
 execute format('revoke all on function %s from public,anon',f);
 execute format('grant execute on function %s to authenticated',f);
 end loop;
 if exists(select from pg_extension where extname='pg_cron') then perform cron.schedule('fde-academy-minute','* * * * *','select public.edu_tick()');end if;
end;$permissions$;
notify pgrst,'reload schema';
commit;
