create or replace function public.admin_student_learning_progress()
returns table(user_id uuid, user_email text, is_enabled boolean, updated_at timestamptz, courses jsonb, roadmaps jsonb, enrollments jsonb)
language plpgsql stable security definer
set search_path = pg_catalog, public, auth
as $$
begin
 if not public.is_fde_admin() then raise exception 'Admin access required'; end if;
 return query
 select u.id, coalesce(u.email,'')::text, coalesce(c.is_enabled,true), p.updated_at,
   coalesce(cp.items,'[]'::jsonb), coalesce(rp.items,'[]'::jsonb), coalesce(ep.items,'[]'::jsonb)
 from auth.users u
 left join public.app_user_controls c on c.user_id=u.id
 left join public.user_progress p on p.user_id=u.id
 left join lateral (
  select jsonb_agg(jsonb_build_object('id',x.course_id,'done',x.done,'total',7) order by x.course_id) items
  from (
   select (regexp_match(k.key,'^learn-(.+)-([0-6])$'))[1] course_id, count(*) done
   from jsonb_each(case when jsonb_typeof(p.payload->'checks')='object' then p.payload->'checks' else '{}'::jsonb end) k
   where k.value='true'::jsonb and k.key ~ '^learn-(.+)-[0-6]$'
   group by 1
  ) x
 ) cp on true
 left join lateral (
  select jsonb_agg(jsonb_build_object('title',r.title,'done',(
   select count(*) from jsonb_array_elements(case when jsonb_typeof(r.checks)='array' then r.checks else '[]'::jsonb end) v
   where v='true'::jsonb
  ),'total',jsonb_array_length(r.stages)) order by r.title) items
  from public.placement_roadmaps r where r.owner_id=u.id
 ) rp on true
 left join lateral (
  select jsonb_agg(jsonb_build_object('id',e.course,'title',lc.title,'chapters',cardinality(e.chapters),'total',coalesce(jsonb_array_length(case when jsonb_typeof(lc.info->'units')='array' then lc.info->'units' else '[]'::jsonb end),0),'passed',e.passed is not null) order by lc.title) items
  from public.lms_enrollments e join public.lms_courses lc on lc.id=e.course where e.student=u.id
 ) ep on true
 where coalesce(c.app_role,'student')='student' and lower(coalesce(u.email,''))<>'salmonpamidi57@gmail.com'
 order by u.email;
end;
$$;
revoke all on function public.admin_student_learning_progress() from public, anon;
grant execute on function public.admin_student_learning_progress() to authenticated;