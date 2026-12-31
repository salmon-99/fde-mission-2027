create table public.fde_attendance_overrides (
 user_id uuid not null references auth.users(id) on delete cascade,
 attendance_date date not null,
 status text not null check (status in ('Present','Absent','Excused','No record')),
 updated_by uuid references auth.users(id),
 updated_at timestamptz not null default now(),
 primary key(user_id,attendance_date)
);
alter table public.fde_attendance_overrides enable row level security;
revoke all on public.fde_attendance_overrides from anon, authenticated;
grant select on public.fde_attendance_overrides to authenticated;
create policy attendance_override_read on public.fde_attendance_overrides for select to authenticated
 using (user_id=auth.uid() or public.is_fde_admin());

create or replace function public.admin_set_attendance_day(p_user_id uuid,p_date date,p_status text)
returns void language plpgsql security definer set search_path=pg_catalog,public,auth as $$
declare start_day date; today_ist date := (now() at time zone 'Asia/Kolkata')::date;
begin
 if not public.is_fde_admin() then raise exception 'Admin access required'; end if;
 select (u.created_at at time zone 'Asia/Kolkata')::date into start_day from auth.users u where u.id=p_user_id;
 if start_day is null or p_date is null or p_date<start_day or p_date>today_ist then
  raise exception 'Choose a valid date within the account history';
 end if;
 if p_status is null then
  delete from public.fde_attendance_overrides where user_id=p_user_id and attendance_date=p_date;
 else
  if p_status not in ('Present','Absent','Excused','No record') then raise exception 'Invalid status'; end if;
  insert into public.fde_attendance_overrides(user_id,attendance_date,status,updated_by)
   values(p_user_id,p_date,p_status,auth.uid())
   on conflict(user_id,attendance_date) do update set status=excluded.status,updated_by=excluded.updated_by,updated_at=now();
 end if;
end;
$$;
revoke all on function public.admin_set_attendance_day(uuid,date,text) from public,anon;
grant execute on function public.admin_set_attendance_day(uuid,date,text) to authenticated;

create or replace function public.fde_attendance_month(p_month date,p_user_id uuid default null)
returns table(attendance_date date,status text,first_sign_in timestamptz,last_sign_in timestamptz)
language plpgsql stable security definer set search_path=pg_catalog,public,auth as $$
declare target_id uuid := coalesce(p_user_id,auth.uid());
 today_ist date := (now() at time zone 'Asia/Kolkata')::date;
 month_start date; account_start date;
begin
 if auth.uid() is null then raise exception 'Sign-in required'; end if;
 if target_id<>auth.uid() and not public.is_fde_admin() then raise exception 'Admin access required'; end if;
 if p_month is null then raise exception 'Month required'; end if;
 month_start:=date_trunc('month',p_month::timestamp)::date;
 select (u.created_at at time zone 'Asia/Kolkata')::date into account_start from auth.users u where u.id=target_id;
 if account_start is null then raise exception 'User not found'; end if;
 return query
 select d.day::date,coalesce(o.status,case when a.user_id is not null then 'Present'
   when d.day::date=today_ist then 'Pending' else 'Absent' end)::text,
   a.first_sign_in,a.last_sign_in
 from generate_series(greatest(month_start,account_start)::timestamp,
  least((month_start+interval '1 month - 1 day')::date,today_ist)::timestamp,interval '1 day') d(day)
 left join public.fde_daily_attendance a on a.user_id=target_id and a.attendance_date=d.day::date
 left join public.fde_attendance_overrides o on o.user_id=target_id and o.attendance_date=d.day::date
 order by d.day desc;
end;
$$;
revoke all on function public.fde_attendance_month(date,uuid) from public,anon;
grant execute on function public.fde_attendance_month(date,uuid) to authenticated;