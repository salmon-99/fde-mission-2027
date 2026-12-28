create table public.class_attendance (
 student uuid not null references auth.users(id) on delete cascade,
 class_day date not null,
 starts time not null,
 ends time not null check(ends>starts),
 subject text not null check(length(trim(subject)) between 1 and 160),
 staff text not null check(length(trim(staff)) between 1 and 120),
 lesson text not null default '' check(length(lesson)<=2000),
 status text not null check(status in ('Present','Absent','Excused')),
 primary key(student,class_day,starts)
);
alter table public.class_attendance enable row level security;
revoke all on public.class_attendance from public,anon,authenticated;
grant select,insert,update on public.class_attendance to authenticated;
create policy own_attendance on public.class_attendance for select to authenticated
 using(student=(select auth.uid()) and (select public.fde_session_ready()));
create policy admin_register on public.class_attendance to authenticated
 using((select public.is_fde_admin())) with check((select public.is_fde_admin()));
notify pgrst,'reload schema';
