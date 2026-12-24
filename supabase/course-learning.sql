begin;
create table public.lms_courses(
 id text primary key check(id ~ '^[a-z0-9-]{1,60}$'),
 title text not null check(length(trim(title)) between 1 and 120),
 info jsonb not null check(jsonb_typeof(info)='object' and jsonb_array_length(info->'units')=5 and info ? 'units'),
 active boolean not null default true, updated timestamptz not null default now()
);
create table public.lms_finals(
 course text primary key, questions jsonb not null check(jsonb_array_length(questions)=5)
);
alter table public.lms_finals enable row level security;
revoke all on public.lms_finals from public,anon,authenticated;
grant select on public.lms_finals to authenticated;
create policy lms_answer_admin on public.lms_finals for select to authenticated using((select public.is_fde_admin()) and (select public.fde_session_ready()));
create function public.lms_save_paper() returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
 if new.info ? 'paper' then
  insert into public.lms_finals(course,questions) values(new.id,new.info->'paper') on conflict(course) do update set questions=excluded.questions;
  new.info:=new.info-'paper';
 end if;
 return new;
end;$$;
revoke all on function public.lms_save_paper() from public,anon,authenticated;
create trigger lms_split before insert or update on public.lms_courses for each row execute function public.lms_save_paper();
create table public.lms_enrollments(
 student uuid default auth.uid() references auth.users on delete cascade,
 course text references public.lms_courses,
 joined timestamptz not null default now(), chapters integer[] not null default '{}',
 attempts int not null default 0,best int,latest int,passed timestamptz,
 primary key(student,course)
);
create table public.lms_reviews(
 student uuid default auth.uid(),course text,stars smallint not null check(stars between 1 and 5),
 body text not null check(length(trim(body)) between 1 and 800),
 created timestamptz not null default now(),
 primary key(student,course),foreign key(student,course) references public.lms_enrollments on delete cascade
);
create table public.lms_certificates(
 id uuid primary key default gen_random_uuid(),student uuid,course text,
 recipient text not null check(length(trim(recipient)) between 1 and 100),title text not null,
 status text not null default 'Pending' check(status in ('Pending','Approved','Rejected','Revoked')),
 issued_at timestamptz,reviewer uuid,unique(student,course),
 foreign key(student,course) references public.lms_enrollments on delete cascade
);
create table public.lms_playback(
 student uuid default auth.uid() references auth.users on delete cascade,
 course text references public.lms_courses,media text check(length(media) between 1 and 300),
 seconds integer not null check(seconds between 0 and 604800),
 primary key(student,course,media)
);
create index lms_by_course on public.lms_enrollments(course);
create index lms_review_course on public.lms_reviews(course);
do $roles$
declare t text;
begin
 foreach t in array array['lms_courses','lms_enrollments','lms_reviews','lms_certificates','lms_playback'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
  execute format('grant select on public.%I to authenticated',t);
 end loop;
end;$roles$;
grant insert,update on public.lms_courses to authenticated;
grant insert(course) on public.lms_enrollments to authenticated;
grant insert,update,delete on public.lms_reviews to authenticated;
grant insert,update on public.lms_playback to authenticated;
create policy lms_admin on public.lms_courses to authenticated
 using((select public.is_fde_admin()) and (select public.fde_session_ready()))
 with check((select public.is_fde_admin()) and (select public.fde_session_ready()));
create policy lms_published on public.lms_courses for select to authenticated using(active and (select public.fde_session_ready()));
create policy lms_progress on public.lms_enrollments for select to authenticated
 using((select public.fde_session_ready()) and (student=(select auth.uid()) or (select public.is_fde_admin())));
create policy lms_join on public.lms_enrollments for insert to authenticated
 with check(student=(select auth.uid()) and (select public.fde_session_ready()) and exists(select from public.lms_courses c where c.id=course and c.active));
create policy lms_review on public.lms_reviews to authenticated
 using((select public.fde_session_ready()) and student=(select auth.uid()))
 with check((select public.fde_session_ready()) and student=(select auth.uid()));
create policy lms_cert_read on public.lms_certificates for select to authenticated
 using((select public.fde_session_ready()) and (student=(select auth.uid()) or (select public.is_fde_admin())));
create policy lms_position on public.lms_playback to authenticated
 using((select public.fde_session_ready()) and student=(select auth.uid()))
 with check((select public.fde_session_ready()) and student=(select auth.uid()));

create function public.lms_feedback(p_course text) returns table(stars smallint,body text,created timestamptz)
language sql stable security definer set search_path=pg_catalog as $$
 select r.stars,r.body,r.created from public.lms_reviews r join public.lms_courses c on c.id=r.course
 where r.course=p_course and c.active and public.fde_session_ready() order by r.created desc limit 100
$$;
create function public.lms_paper(p_course text) returns table(prompt text)
language sql stable security definer set search_path=pg_catalog as $$
 select q from public.lms_finals f cross join lateral jsonb_array_elements_text(f.questions) q
 join public.lms_enrollments e on e.course=p_course and e.student=auth.uid() and cardinality(e.chapters)=5
 where f.course=p_course and public.fde_session_ready() order by q
$$;
revoke all on function public.lms_paper(text) from public,anon;
grant execute on function public.lms_paper(text) to authenticated;
create function public.lms_grade(p_course text,p_unit int,p_answers jsonb) returns int
language plpgsql security definer set search_path=pg_catalog as $$
declare u uuid:=auth.uid();data jsonb;pts int:=0;i int;paper jsonb;row_data public.lms_enrollments;
begin
 if u is null or public.fde_session_ready() is not true then raise exception 'Sign in to continue'; end if;
 select info into data from public.lms_courses where id=p_course and active;
 if data is null or p_unit is null or p_unit not between 0 and 5 then raise exception 'Course unavailable';end if;
 select * into row_data from public.lms_enrollments where student=u and course=p_course for update;
 if not found then raise exception 'Enroll first';end if;
 if p_unit>0 then
  if (p_answers->>0)=(data->'lessons'->(p_unit-1)->>'term') then
   update public.lms_enrollments set chapters=array_append(chapters,p_unit)
    where student=u and course=p_course and not (p_unit=any(chapters));
   return 100;
  end if;
  return 0;
 end if;
 if cardinality(row_data.chapters)<>5 then raise exception 'Pass all five chapter quizzes first'; end if;
 select questions into paper from public.lms_finals where course=p_course;
 if paper is null then raise exception 'Final exam unavailable';end if;
 for i in 0..4 loop
  if (p_answers->>(paper->>i))=(data->'lessons'->i->>'term') then pts:=pts+20;end if;
 end loop;
 update public.lms_enrollments set attempts=attempts+1,latest=pts,best=greatest(best,pts),
 passed=case when pts>=80 then coalesce(passed,now()) else passed end where student=u and course=p_course;
 return pts;
end;$$;
create function public.lms_request(p_course text,p_name text) returns void
language plpgsql security definer set search_path=pg_catalog as $$
begin
 if public.fde_session_ready() is not true then raise exception 'Sign in to continue';end if;
 insert into public.lms_certificates(student,course,recipient,title)
 select e.student,e.course,trim(p_name),c.title from public.lms_enrollments e join public.lms_courses c on c.id=e.course
 where c.active and e.student=auth.uid() and e.course=p_course and e.passed is not null
 on conflict(student,course) do update set recipient=excluded.recipient,status='Pending',reviewer=null
 where lms_certificates.status='Rejected';
 if not found then raise exception 'Pass the exam first or check existing request';end if;
end;$$;
create function public.lms_decide(p_id uuid,p_status text) returns void
language plpgsql security definer set search_path=pg_catalog as $$
begin
 if public.is_fde_admin() is not true or public.fde_session_ready() is not true then raise exception 'Admin required';end if;
 update public.lms_certificates set reviewer=auth.uid(),status=p_status,issued_at=case when p_status='Approved' then now() else null end
 where id=p_id and ((status='Pending' and p_status in ('Approved','Rejected')) or (status='Approved' and p_status='Revoked'));
 if not found then raise exception 'Request has changed. Refresh and retry.';end if;
end;$$;
create function public.lms_verify(p_id uuid) returns table(recipient text,title text,issued_at timestamptz)
language sql stable security definer set search_path=pg_catalog as $$
 select c.recipient,c.title,c.issued_at from public.lms_certificates c where c.id=p_id and c.status='Approved'
$$;
revoke all on function public.lms_verify(uuid),public.lms_decide(uuid,text),public.lms_request(text,text),public.lms_grade(text,int,jsonb),public.lms_feedback(text) from public,anon;
grant execute on function public.lms_verify(uuid) to anon,authenticated;
grant execute on function public.lms_verify(uuid),public.lms_decide(uuid,text),public.lms_request(text,text),public.lms_grade(text,int,jsonb),public.lms_feedback(text) to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('fde-course-media','fde-course-media',false,52428800,array['video/mp4','video/webm','application/pdf']);
create policy lms_media_insert on storage.objects for insert to authenticated
 with check(bucket_id='fde-course-media' and (select public.is_fde_admin()) and (select public.fde_session_ready()));
create policy lms_media_read on storage.objects for select to authenticated
 using(bucket_id='fde-course-media' and (select public.fde_session_ready()) and
 ((select public.is_fde_admin()) or exists(select from public.lms_courses c where c.active and c.id=split_part(name,'/',1) and
 exists(select from jsonb_array_elements(c.info->'lessons') l where l->>'pdf'=name or l->>'file'=name))));
notify pgrst,'reload schema';
commit;
