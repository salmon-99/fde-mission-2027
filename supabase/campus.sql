-- Run after placement-plus.sql, mentor-tools.sql and placement-drives.sql.
begin;
create table if not exists public.campus_cohorts (
 id uuid primary key default gen_random_uuid(), department text not null, batch text not null, unique(department,batch)
);
create table if not exists public.campus_students (
 student uuid primary key default auth.uid() references auth.users on delete cascade,
 cohort uuid not null references public.campus_cohorts, full_name text not null check(length(trim(full_name)) between 1 and 120),
 roll_no text not null check(length(trim(roll_no)) between 1 and 60),
 status text not null default 'Pending' check(status in ('Pending','Approved','Rejected'))
);
create unique index if not exists approved_roll on public.campus_students(cohort,lower(roll_no)) where status='Approved';
create table if not exists public.campus_companies (
 id uuid primary key default gen_random_uuid(), company text not null unique, profile text not null,
 package_inr numeric(14,2) not null check(package_inr>=0), vacancies integer not null check(vacancies>=0), eligibility text not null
);
create table if not exists public.campus_applications (
 id uuid primary key default gen_random_uuid(), student uuid not null default auth.uid() references public.campus_students on delete cascade,
 drive uuid not null references public.placement_drives, unique(student,drive),
 result text not null default 'Registered' check(result in ('Registered','Shortlisted','Selected','Not selected')),
 offer_inr numeric(14,2) check(offer_inr>=0), response text check(response in ('Accepted','Declined')),
 published_at timestamptz, registered_at timestamptz not null default now()
);
create table if not exists public.campus_grievances (
 id uuid primary key default gen_random_uuid(), student uuid not null default auth.uid() references auth.users on delete cascade,
 body text not null check(length(trim(body)) between 1 and 3000), created_at timestamptz not null default now(),
 status text not null default 'Open' check(status in ('Open','In review','Resolved')), reply text
);
create table if not exists public.campus_questions (
 id uuid primary key default gen_random_uuid(), prompt text not null check(length(trim(prompt))>0),
 choices text[] not null check(cardinality(choices)=4), correct integer not null check(correct between 1 and 4)
);
create table if not exists public.campus_exams (
 id uuid primary key default gen_random_uuid(), drive uuid not null references public.placement_drives,
 title text not null, starts_at timestamptz not null, minutes integer not null check(minutes between 1 and 180),
 venue text not null, paper jsonb not null check(jsonb_typeof(paper)='array' and jsonb_array_length(paper)>0),
 published boolean not null default false
);
create table if not exists public.campus_attempts (
 exam uuid references public.campus_exams, student uuid default auth.uid() references public.campus_students,
 primary key(exam,student), started_at timestamptz not null default now(), answers jsonb not null default '{}',
 score integer not null default 0, submitted_at timestamptz
);
do $policies$
declare rel text;
begin
 foreach rel in array array['campus_cohorts','campus_students','campus_companies','campus_applications','campus_grievances','campus_questions','campus_exams','campus_attempts'] loop
   execute format('alter table public.%I enable row level security',rel);
   execute format('revoke all on public.%I from public,anon,authenticated',rel);
   execute format('grant select,insert,update,delete on public.%I to authenticated',rel);
   execute format('drop policy if exists campus_admin on public.%I',rel);
   execute format('create policy campus_admin on public.%I to authenticated using(public.is_fde_admin()) with check(public.is_fde_admin())',rel);
   execute format('drop trigger if exists campus_log on public.%I',rel);
   if rel<>'campus_attempts' then
     execute format('create trigger campus_log after insert or update or delete on public.%I for each row execute function public.log_placement_moderation()',rel);
   end if;
 end loop;
end;
$policies$;
drop policy if exists campus_cohorts_read on public.campus_cohorts;
create policy campus_cohorts_read on public.campus_cohorts for select to authenticated using(public.fde_session_ready());
drop policy if exists campus_companies_read on public.campus_companies;
create policy campus_companies_read on public.campus_companies for select to authenticated using(public.fde_session_ready());
drop policy if exists campus_own on public.campus_students;
create policy campus_own on public.campus_students for select to authenticated using(public.fde_session_ready() and student=auth.uid());
drop policy if exists campus_apply on public.campus_students;
create policy campus_apply on public.campus_students for insert to authenticated with check(public.fde_session_ready() and student=auth.uid() and status='Pending');
drop policy if exists campus_again on public.campus_students;
create policy campus_again on public.campus_students for update to authenticated using(public.fde_session_ready() and student=auth.uid() and status='Rejected') with check(student=auth.uid() and status='Pending');
drop policy if exists campus_app_read on public.campus_applications;
create policy campus_app_read on public.campus_applications for select to authenticated using(public.fde_session_ready() and student=auth.uid());
drop policy if exists campus_register on public.campus_applications;
create policy campus_register on public.campus_applications for insert to authenticated with check(
 public.fde_session_ready() and student=auth.uid() and result='Registered' and response is null and offer_inr is null and published_at is null
 and exists(select 1 from public.campus_students s where s.student=auth.uid() and s.status='Approved')
 and exists(select 1 from public.placement_drives d where d.id=drive and d.published and d.deadline>=(now() at time zone 'Asia/Kolkata')::date));
drop policy if exists campus_grievance_read on public.campus_grievances;
create policy campus_grievance_read on public.campus_grievances for select to authenticated using(public.fde_session_ready() and student=auth.uid());
drop policy if exists campus_grievance_send on public.campus_grievances;
create policy campus_grievance_send on public.campus_grievances for insert to authenticated with check(public.fde_session_ready() and student=auth.uid() and status='Open' and reply is null);

create or replace function public.campus_offer_reply(p_id uuid,p_reply text)
returns void language plpgsql security definer set search_path=pg_catalog as $offer$
begin
 if p_reply is null or p_reply not in ('Accepted','Declined') then raise exception 'Invalid offer response';end if;
 update public.campus_applications set response=p_reply where id=p_id and student=auth.uid()
 and result='Selected' and published_at is not null and public.fde_session_ready() and response is null;
 if not found then raise exception 'No pending offer'; end if;
end;
$offer$;

create or replace function public.campus_import(p_rows jsonb)
returns int language plpgsql security definer set search_path=pg_catalog as $import$
declare n integer;
begin
 if public.is_fde_admin() is not true then raise exception 'Admin only'; end if;
 if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) not between 1 and 500 then raise exception 'Use 1 to 500 rows';end if;
 insert into public.campus_students(student,cohort,full_name,roll_no)
 select u.id,c.id,r.name,r.roll from jsonb_to_recordset(p_rows) as r(email text,name text,roll text,department text,batch text)
 join auth.users u on lower(u.email)=lower(r.email)
 join public.campus_cohorts c on c.department=r.department and c.batch=r.batch;
 get diagnostics n=row_count;
 if n<>jsonb_array_length(p_rows) then raise exception 'Unknown account, department or batch. Import rolled back.'; end if;
 return n;
end;
$import$;

create or replace function public.campus_my_exams()
returns table(id uuid,title text,starts_at timestamptz,minutes int,venue text,ticket uuid,total int,score int,submitted boolean,server_time timestamptz)
language sql stable security definer set search_path=pg_catalog as $list$
 select e.id,e.title,e.starts_at,e.minutes,e.venue,a.id,jsonb_array_length(e.paper),
 case when e.published and (t.submitted_at is not null or now()>=e.starts_at+make_interval(mins=>e.minutes)) then t.score end,
 t.submitted_at is not null,now()
 from public.campus_applications a join public.campus_exams e on e.drive=a.drive
 join public.campus_students s on s.student=a.student
 left join public.campus_attempts t on t.exam=e.id and t.student=a.student
 where a.student=auth.uid() and public.fde_session_ready() and s.status='Approved' and a.result<>'Not selected'
 order by e.starts_at;
$list$;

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
   select count(*)::int into marks from jsonb_array_elements(e.paper) with ordinality q(item,n)
    where p_answers->>(q.n::text)=q.item->>'correct';
   update public.campus_attempts set answers=p_answers,score=marks,submitted_at=case when p_finish then now() end
    where exam=p_exam and student=auth.uid() returning * into attempt;
 end if;
 select jsonb_agg(jsonb_build_object('prompt',q.item->'prompt','choices',q.item->'choices') order by q.n)
 into questions from jsonb_array_elements(e.paper) with ordinality q(item,n);
 return jsonb_build_object('questions',questions,'answers',attempt.answers,'remaining',extract(epoch from e.starts_at+make_interval(mins=>e.minutes)-now()));
end;
$exam$;
create or replace function public.campus_publish(p_exam uuid)
returns void language plpgsql security definer set search_path=pg_catalog as $publish$
begin
 if public.is_fde_admin() is not true then raise exception 'Admin only';end if;
 update public.campus_exams set published=true where id=p_exam and now()>=starts_at+make_interval(mins=>minutes);
 if not found then raise exception 'Wait until the exam closes';end if;
end;
$publish$;
revoke update on public.campus_exams from authenticated;
revoke all on function public.campus_offer_reply(uuid,text),public.campus_import(jsonb),public.campus_my_exams(),public.campus_take_exam(uuid,jsonb,boolean),public.campus_publish(uuid) from public,anon;
grant execute on function public.campus_offer_reply(uuid,text),public.campus_import(jsonb),public.campus_my_exams(),public.campus_take_exam(uuid,jsonb,boolean),public.campus_publish(uuid) to authenticated;
notify pgrst,'reload schema';
commit;