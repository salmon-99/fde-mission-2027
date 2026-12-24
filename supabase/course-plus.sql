begin;
create table public.lms_optin(
 student uuid primary key default auth.uid() references auth.users on delete cascade,
 nickname text not null check(nickname=trim(nickname) and length(nickname) between 2 and 32)
);
create unique index lms_unique_alias on public.lms_optin(lower(nickname));
alter table public.lms_optin enable row level security;
revoke all on public.lms_optin from public,anon,authenticated;
grant select,insert,update,delete on public.lms_optin to authenticated;
create policy my_alias on public.lms_optin to authenticated
 using(student=(select auth.uid()) and (select public.fde_session_ready()))
 with check(student=(select auth.uid()) and (select public.fde_session_ready()));
create function public.lms_board() returns table(place bigint,nickname text,completed bigint)
language sql stable security definer set search_path=pg_catalog as $$
 select dense_rank() over(order by count(*) desc),o.nickname,count(*)
 from public.lms_optin o join public.lms_enrollments e on e.student=o.student
 where e.passed is not null and public.fde_session_ready()
 group by o.student,o.nickname order by 1,2 limit 100
$$;
create table public.lms_attempts(
 id uuid primary key default gen_random_uuid(),student uuid not null,course text not null,
 deadline timestamptz not null,prompts jsonb not null,answers jsonb not null,
 draft jsonb not null default '{}',score int,graded timestamptz,
 foreign key(student,course) references public.lms_enrollments on delete cascade
);
create unique index lms_one_live on public.lms_attempts(student,course) where graded is null;
create index lms_due on public.lms_attempts(deadline) where graded is null;
alter table public.lms_attempts enable row level security;
revoke all on public.lms_attempts from public,anon,authenticated;
create function public.lms_close(p_id uuid) returns integer
language plpgsql security definer set search_path=pg_catalog as $$
declare a public.lms_attempts;points int;
begin
 select * into strict a from public.lms_attempts where id=p_id for update;
 if a.graded is not null then return a.score; end if;
 select count(*)*20 into points from jsonb_each_text(a.answers) s where a.draft->>s.key=s.value;
 update public.lms_attempts set score=points,graded=clock_timestamp() where id=a.id;
 update public.lms_enrollments set best=greatest(best,points),latest=points,attempts=attempts+1,
 passed=case when points>=80 then coalesce(passed,now()) else passed end
 where student=a.student and course=a.course;
 return points;
end;$$;
create function public.lms_expire() returns void language plpgsql security definer set search_path=pg_catalog as $$
declare k uuid;
begin
 for k in select id from public.lms_attempts where deadline<=now() and graded is null order by deadline limit 100 for update skip locked loop
  perform public.lms_close(k);
 end loop;
end;$$;
create function public.lms_timed(p_course text,p_start boolean default false) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare u uuid:=auth.uid();a public.lms_attempts;items jsonb;paper jsonb;keyset jsonb;questions jsonb;
begin
 if public.fde_session_ready() is not true or u is null then raise exception 'Sign in first'; end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text||p_course,1));
 select * into a from public.lms_attempts where course=p_course and student=u and graded is null for update;
 if a.id is not null and a.deadline<=clock_timestamp() then
  return jsonb_build_object('score',public.lms_close(a.id));
 end if;
 if a.id is null then
  if p_start is not true then return null; end if;
  select c.info->'lessons',f.questions into items,paper from public.lms_enrollments e
  join public.lms_courses c on c.id=e.course join public.lms_finals f on f.course=c.id
  where e.student=u and e.course=p_course and cardinality(e.chapters)=5 and c.active;
  if not found then raise exception 'Pass all five chapter quizzes first';end if;
  select jsonb_object_agg(q,term),jsonb_agg(q order by random()) into keyset,questions from (
   select items->i->>'term' term,case when random()<0.5 then paper->>i else 'Identify the concept. '||(items->i->>'why') end q from generate_series(0,4) i
  ) bank;
  if (select count(*) from jsonb_object_keys(keyset))<>5 then raise exception 'Duplicate questions. Contact admin.';end if;
  insert into public.lms_attempts(student,course,prompts,answers,deadline)
   values(u,p_course,questions,keyset,clock_timestamp()+interval '10 minutes') returning * into a;
 end if;
 return jsonb_build_object('id',a.id,'questions',a.prompts,'choices',(select jsonb_agg(value order by random()) from jsonb_each_text(a.answers)),
 'draft',a.draft,'ms',greatest(0,extract(epoch from (a.deadline-clock_timestamp()))*1000));
end;$$;
create function public.lms_answer(p_id uuid,p_answers jsonb,p_finish boolean default false) returns int
language plpgsql security definer set search_path=pg_catalog as $$
declare a public.lms_attempts;
begin
 if public.fde_session_ready() is not true then raise exception 'Sign in first';end if;
 select * into a from public.lms_attempts where id=p_id and student=auth.uid() for update;
 if not found then raise exception 'Attempt unavailable';end if;
 if a.graded is not null then return a.score; end if;
 if clock_timestamp()>=a.deadline then return public.lms_close(p_id);end if;
 if jsonb_typeof(p_answers) is distinct from 'object' or pg_column_size(p_answers)>50000 then raise exception 'Invalid submission'; end if;
 update public.lms_attempts set draft=p_answers where id=p_id;
 if p_finish is true then return public.lms_close(p_id);end if;
 return null;
end;$$;
-- Only chapter grading remains accessible through the earlier interface.
alter function public.lms_grade(text,int,jsonb) rename to lms_grade_internal;
revoke all on function public.lms_grade_internal(text,int,jsonb), public.lms_paper(text),public.lms_close(uuid),public.lms_expire() from public,anon,authenticated;
create function public.lms_grade(p_course text,p_unit integer,p_answers jsonb) returns integer
language plpgsql security definer set search_path=pg_catalog as $$
begin
 if p_unit is null or p_unit<1 then raise exception 'Start a timed attempt'; end if;
 return public.lms_grade_internal(p_course,p_unit,p_answers);
end;$$;
revoke all on function public.lms_grade(text,int,jsonb),public.lms_board(),public.lms_timed(text,boolean),public.lms_answer(uuid,jsonb,boolean) from public,anon;
grant execute on function public.lms_grade(text,int,jsonb),public.lms_board(),public.lms_timed(text,boolean),public.lms_answer(uuid,jsonb,boolean) to authenticated;
select cron.schedule('fde-close-exams','* * * * *','select public.lms_expire()');

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('fde-approved-awards','fde-approved-awards',false,3145728,array['application/pdf']);
create policy lms_issue_award on storage.objects for insert to authenticated with check(
 bucket_id='fde-approved-awards' and (select public.is_fde_admin()) and (select public.fde_session_ready()) and
 exists(select from public.lms_certificates c where c.status='Approved' and name=c.id::text||'.pdf'));
create policy lms_read_award on storage.objects for select to authenticated using(
 bucket_id='fde-approved-awards' and (select public.fde_session_ready()) and
 exists(select from public.lms_certificates c where c.status='Approved' and name=c.id::text||'.pdf'
 and (c.student=(select auth.uid()) or (select public.is_fde_admin()))));
notify pgrst,'reload schema';
commit;
