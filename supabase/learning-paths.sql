begin;
create table public.lms_rules(
 course text primary key references public.lms_courses, prerequisite text references public.lms_courses,
 approval boolean not null default false, weekly_limit int not null default 0 check(weekly_limit between 0 and 50),
 check(course<>prerequisite)
);
create table public.lms_requests(
 student uuid references auth.users on delete cascade,course text references public.lms_courses,
 requested timestamptz not null default now(),decision text not null default 'Pending' check(decision in ('Pending','Approved','Rejected')),
 reviewer uuid,primary key(student,course)
);
create table public.lms_days(
 student uuid references auth.users on delete cascade,course text references public.lms_courses,day date,
 events integer not null default 1,primary key(student,course,day)
);
create index lms_heat_day on public.lms_days(day);
create table public.lms_reports(
 student uuid references auth.users on delete cascade,week date,active_days int,passed int,exams int,average_score numeric,primary key(student,week)
);
create table public.lms_versions(
 id bigint generated always as identity primary key, course text references public.lms_courses,
 title text not null, saved timestamptz default now(), by_admin uuid, payload jsonb not null
);
do $roles$
declare t text;
begin
 foreach t in array array['lms_rules','lms_requests','lms_days','lms_reports','lms_versions'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
  execute format('grant select on public.%I to authenticated',t);
 end loop;
end;$roles$;
create policy rules_visible on public.lms_rules for select to authenticated using((select public.fde_session_ready()));
create policy requests_visible on public.lms_requests for select to authenticated using((select public.fde_session_ready()) and (student=(select auth.uid()) or (select public.is_fde_admin())));
create policy days_visible on public.lms_days for select to authenticated using((select public.fde_session_ready()) and (student=(select auth.uid()) or (select public.is_fde_admin())));
create policy reports_visible on public.lms_reports for select to authenticated using((select public.fde_session_ready()) and (student=(select auth.uid()) or (select public.is_fde_admin())));
create policy versions_visible on public.lms_versions for select to authenticated using((select public.fde_session_ready()) and (select public.is_fde_admin()));
create function public.lms_configure(p_course text,p_before text,p_approval boolean,p_limit int) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare k text:=p_before;
begin
 if public.is_fde_admin() is not true or public.fde_session_ready() is not true then raise exception 'Admin required';end if;
 perform pg_advisory_xact_lock(720164);
 while k is not null loop
  if k=p_course then raise exception 'Courses cannot unlock each other in a cycle';end if;
  if not exists(select from public.lms_courses where id=k and active) then raise exception 'Prerequisite must be active';end if;
  select prerequisite into k from public.lms_rules where course=k;
 end loop;
 insert into public.lms_rules values(p_course,p_before,p_approval,p_limit)
 on conflict(course) do update set prerequisite=p_before,approval=p_approval,weekly_limit=p_limit;
end;$$;
-- Preserve existing enrollments. All new ones pass through the same gate.
revoke insert(course) on public.lms_enrollments from authenticated;
drop policy if exists lms_join on public.lms_enrollments;
create function public.lms_join_course(p_course text) returns text
language plpgsql security definer set search_path=pg_catalog as $$
declare u uuid:=auth.uid();r public.lms_rules;
begin
 if public.fde_session_ready() is not true or u is null or not exists(select from public.lms_courses where id=p_course and active) then raise exception 'Course unavailable';end if;
 select * into r from public.lms_rules where course=p_course for share;
 if exists(select from public.lms_enrollments where student=u and course=p_course) then return 'Enrolled';end if;
 if r.prerequisite is not null and not exists(select from public.lms_enrollments where student=u and course=r.prerequisite and passed is not null) then raise exception 'Pass the prerequisite course first';end if;
 if r.approval then
  insert into public.lms_requests(student,course) values(u,p_course)
  on conflict(student,course) do update set decision='Pending',requested=now(),reviewer=null where lms_requests.decision='Rejected';
  return 'Pending';
 end if;
 insert into public.lms_enrollments(student,course) values(u,p_course) on conflict do nothing;
 update public.lms_requests set decision='Approved' where student=u and course=p_course;
 return 'Enrolled';
end;$$;
create function public.lms_review_join(p_course text,p_student uuid,p_allow boolean) returns void
language plpgsql security definer set search_path=pg_catalog as $$
begin
 if public.is_fde_admin() is not true or public.fde_session_ready() is not true then raise exception 'Admin required';end if;
 update public.lms_requests set decision=case when p_allow then 'Approved' else 'Rejected' end,reviewer=auth.uid()
 where course=p_course and student=p_student and decision='Pending';
 if not found then raise exception 'Refresh the pending list';end if;
 if p_allow then
  if not exists(select from public.lms_courses where id=p_course and active) or exists(
   select from public.lms_rules r where r.course=p_course and r.prerequisite is not null and not exists(
    select from public.lms_enrollments e where e.student=p_student and e.course=r.prerequisite and e.passed is not null))
   then raise exception 'Check prerequisite or course availability';end if;
  insert into public.lms_enrollments(student,course) values(p_student,p_course) on conflict do nothing;
 end if;
end;$$;
create function public.lms_limit_attempt() returns trigger language plpgsql security definer set search_path=pg_catalog as $$
declare cap int;start_at timestamptz:=date_trunc('week',now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata';
begin
 select weekly_limit into cap from public.lms_rules where course=new.course;
 if cap>0 and (select count(*) from public.lms_attempts where course=new.course and student=new.student and deadline-interval '10 minutes'>=start_at)>=cap then
  raise exception 'Weekly attempt limit reached. Try again Monday (IST).';end if;
 return new;
end;$$;
create trigger lms_limit before insert on public.lms_attempts for each row execute function public.lms_limit_attempt();
create function public.lms_track() returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
 insert into public.lms_days(student,course,day) values(new.student,new.course,(now() at time zone 'Asia/Kolkata')::date)
 on conflict(student,course,day) do update set events=lms_days.events+1;
 return new;
end;$$;
create trigger lms_track_enroll after insert or update of chapters,attempts on public.lms_enrollments for each row execute function public.lms_track();
create trigger lms_track_play after insert or update on public.lms_playback for each row execute function public.lms_track();
create function public.lms_weekly_report() returns void language sql security definer set search_path=pg_catalog as $$
 with bounds as (select date_trunc('week',now() at time zone 'Asia/Kolkata')::date-7 w),
 people as (select distinct student from public.lms_enrollments,bounds where joined<(w+7)::timestamp at time zone 'Asia/Kolkata')
 insert into public.lms_reports(student,week,active_days,passed,exams,average_score)
 select p.student,b.w,
 (select count(distinct d.day) from public.lms_days d where d.student=p.student and d.day between b.w and b.w+6),
 (select count(*) from public.lms_enrollments e where e.student=p.student and (e.passed at time zone 'Asia/Kolkata')::date between b.w and b.w+6),
 count(a.id),round(avg(a.score),1)
 from people p cross join bounds b left join public.lms_attempts a on a.student=p.student and (a.graded at time zone 'Asia/Kolkata')::date between b.w and b.w+6
 group by p.student,b.w on conflict(student,week) do update set active_days=excluded.active_days,passed=excluded.passed,exams=excluded.exams,average_score=excluded.average_score
$$;
select cron.schedule('fde-learning-weekly','35 0 * * 1','select public.lms_weekly_report()');
create function public.lms_snapshot(p_course text) returns bigint language plpgsql security definer set search_path=pg_catalog as $$
declare k bigint;
begin
 if public.is_fde_admin() is not true or public.fde_session_ready() is not true then raise exception 'Admin required';end if;
 insert into public.lms_versions(course,title,by_admin,payload)
 select c.id,c.title,auth.uid(),c.info||jsonb_build_object('paper',f.questions) from public.lms_courses c join public.lms_finals f on f.course=c.id
 where c.id=p_course returning id into strict k;return k;
end;$$;
create function public.lms_restore(p_version bigint,p_updated timestamptz) returns void language plpgsql security definer set search_path=pg_catalog as $$
declare v public.lms_versions;
begin
 if public.is_fde_admin() is not true or public.fde_session_ready() is not true then raise exception 'Admin required';end if;
 select * into strict v from public.lms_versions where id=p_version;
 perform 1 from public.lms_courses where id=v.course and updated=p_updated for update;
 if not found then raise exception 'Course changed. Refresh before restoring.';end if;
 perform public.lms_snapshot(v.course);
 update public.lms_courses set title=v.title,info=v.payload,updated=clock_timestamp() where id=v.course;
end;$$;
insert into public.lms_versions(course,title,payload)
 select c.id,c.title,c.info||jsonb_build_object('paper',f.questions) from public.lms_courses c join public.lms_finals f on f.course=c.id;
revoke all on function public.lms_weekly_report(),public.lms_limit_attempt(),public.lms_track() from public,anon,authenticated;
revoke all on function public.lms_configure(text,text,boolean,int),public.lms_join_course(text),public.lms_review_join(text,uuid,boolean),public.lms_snapshot(text),public.lms_restore(bigint,timestamptz) from public,anon;
grant execute on function public.lms_configure(text,text,boolean,int),public.lms_join_course(text),public.lms_review_join(text,uuid,boolean),public.lms_snapshot(text),public.lms_restore(bigint,timestamptz) to authenticated;
notify pgrst,'reload schema';
commit;
