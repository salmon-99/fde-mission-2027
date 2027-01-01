create table public.fde_timetable_classes (
 id uuid primary key default gen_random_uuid(),
 class_date date not null,
 start_time time not null,
 end_time time not null check(end_time > start_time),
 subject text not null check(char_length(trim(subject)) between 1 and 120),
 content text not null default '' check(char_length(content)<=1000),
 room text not null default '' check(char_length(room)<=80),
 instructor text not null default '' check(char_length(instructor)<=100),
 active boolean not null default true,
 updated_at timestamptz not null default now()
);
create table public.fde_timetable_personal (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 shared_id uuid references public.fde_timetable_classes(id),
 class_date date not null,
 start_time time not null,
 end_time time not null check(end_time > start_time),
 subject text not null check(char_length(trim(subject)) between 1 and 120),
 content text not null default '' check(char_length(content)<=1000),
 room text not null default '' check(char_length(room)<=80),
 instructor text not null default '' check(char_length(instructor)<=100),
 updated_at timestamptz not null default now(),
 unique(owner_id,shared_id)
);
create index fde_timetable_class_date_idx on public.fde_timetable_classes(class_date,start_time);
create index fde_timetable_personal_owner_date_idx on public.fde_timetable_personal(owner_id,class_date);
alter table public.fde_timetable_classes enable row level security;
alter table public.fde_timetable_personal enable row level security;
revoke all on public.fde_timetable_classes,public.fde_timetable_personal from public,anon,authenticated;
grant select,insert,update on public.fde_timetable_classes to authenticated;
grant select,insert,update,delete on public.fde_timetable_personal to authenticated;
create policy timetable_read on public.fde_timetable_classes for select to authenticated
 using ((select public.fde_session_ready()) and (active or (select public.is_fde_admin())));
create policy timetable_admin_insert on public.fde_timetable_classes for insert to authenticated
 with check ((select public.fde_session_ready()) and (select public.is_fde_admin()));
create policy timetable_admin_update on public.fde_timetable_classes for update to authenticated
 using ((select public.fde_session_ready()) and (select public.is_fde_admin()))
 with check ((select public.fde_session_ready()) and (select public.is_fde_admin()));
create policy timetable_personal_owner on public.fde_timetable_personal for all to authenticated
 using ((select public.fde_session_ready()) and owner_id=(select auth.uid()))
 with check ((select public.fde_session_ready()) and owner_id=(select auth.uid()));
