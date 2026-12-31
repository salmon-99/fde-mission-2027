create or replace function public.admin_attendance_roster(p_date date)
returns table(user_id uuid,user_email text,status text,corrected boolean)
language plpgsql stable security definer set search_path=pg_catalog,public,auth as $$
declare today_ist date := (now() at time zone 'Asia/Kolkata')::date;
begin
 if not public.is_fde_admin() then raise exception 'Admin access required'; end if;
 if p_date is null or p_date>today_ist then raise exception 'Choose today or an earlier date'; end if;
 return query
 select u.id,coalesce(u.email,'')::text,
  (case when (u.created_at at time zone 'Asia/Kolkata')::date>p_date then 'Not enrolled'
   when o.status is not null then o.status when a.user_id is not null then 'Present'
   when p_date=today_ist then 'Pending' else 'Absent' end)::text,
  o.user_id is not null
 from auth.users u left join public.app_user_controls c on c.user_id=u.id
 left join public.fde_attendance_overrides o on o.user_id=u.id and o.attendance_date=p_date
 left join public.fde_daily_attendance a on a.user_id=u.id and a.attendance_date=p_date
 where coalesce(c.app_role,'student')='student' and lower(coalesce(u.email,''))<>'salmonpamidi57@gmail.com'
 order by u.email;
end;
$$;
create or replace function public.admin_save_attendance_roster(p_date date,p_entries jsonb)
returns integer language plpgsql security definer set search_path=pg_catalog,public,auth as $$
declare item jsonb; uid uuid; n integer:=0;
begin
 if not public.is_fde_admin() then raise exception 'Admin access required'; end if;
 if p_entries is null or jsonb_typeof(p_entries)<>'array' or jsonb_array_length(p_entries)>1000 then
  raise exception 'Invalid attendance list';
 end if;
 for item in select value from jsonb_array_elements(p_entries) loop
  uid:=(item->>'user_id')::uuid;
  if not exists(select 1 from auth.users u left join public.app_user_controls c on c.user_id=u.id
   where u.id=uid and coalesce(c.app_role,'student')='student' and lower(coalesce(u.email,''))<>'salmonpamidi57@gmail.com')
   then raise exception 'Student not found'; end if;
  if item->>'status' not in ('Present','Absent','Excused','No record') or item->>'status' is null then raise exception 'Invalid status'; end if;
  perform public.admin_set_attendance_day(uid,p_date,item->>'status');n:=n+1;
 end loop;
 return n;
end;
$$;
revoke all on function public.admin_attendance_roster(date) from public,anon;
revoke all on function public.admin_save_attendance_roster(date,jsonb) from public,anon;
grant execute on function public.admin_attendance_roster(date) to authenticated;
grant execute on function public.admin_save_attendance_roster(date,jsonb) to authenticated;