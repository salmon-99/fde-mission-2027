-- Run after supabase/admin-dashboard.sql.
begin;
create table if not exists public.mock_interview_slots (
  id uuid primary key default gen_random_uuid(),
  topic text not null check (char_length(trim(topic)) between 1 and 120),
  starts_at timestamptz not null unique,
  duration_minutes integer not null check (duration_minutes between 15 and 90)
);
create table if not exists public.mock_interview_bookings (
  slot_id uuid primary key references public.mock_interview_slots(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  communication text, problem_solving text, technical_accuracy text, improvement_goal text
);
alter table public.mock_interview_slots enable row level security;
alter table public.mock_interview_bookings enable row level security;
revoke all on public.mock_interview_slots, public.mock_interview_bookings from public, anon, authenticated;
grant select, insert on public.mock_interview_slots to authenticated;
grant execute on function public.is_fde_admin() to authenticated;
drop policy if exists "Read interview schedule" on public.mock_interview_slots;
create policy "Read interview schedule" on public.mock_interview_slots
for select to authenticated using (auth.uid() is not null);
drop policy if exists "Admins create future interview slots" on public.mock_interview_slots;
create policy "Admins create future interview slots" on public.mock_interview_slots
for insert to authenticated with check ((select public.is_fde_admin()) and starts_at > now());

create or replace function public.list_mock_interviews()
returns table(slot_id uuid, topic text, starts_at timestamptz, duration_minutes integer,
              booked boolean, mine boolean, student_email text, communication text,
              problem_solving text, technical_accuracy text, improvement_goal text)
language sql stable security definer set search_path = pg_catalog
as $$
  select s.id,s.topic,s.starts_at,s.duration_minutes,b.slot_id is not null,
    coalesce(b.student_id=auth.uid(),false),
    case when viewer.admin then u.email::text end,
    case when viewer.admin or b.student_id=auth.uid() then b.communication end,
    case when viewer.admin or b.student_id=auth.uid() then b.problem_solving end,
    case when viewer.admin or b.student_id=auth.uid() then b.technical_accuracy end,
    case when viewer.admin or b.student_id=auth.uid() then b.improvement_goal end
  from public.mock_interview_slots s
  left join public.mock_interview_bookings b on b.slot_id=s.id
  left join auth.users u on u.id=b.student_id
  cross join (select public.is_fde_admin() as admin) viewer
  where auth.uid() is not null and (viewer.admin or s.starts_at>now() or b.student_id=auth.uid())
  order by s.starts_at;
$$;

create or replace function public.book_mock_interview(p_slot uuid)
returns void language plpgsql security definer set search_path=pg_catalog as $$
begin
  if auth.uid() is null then raise exception 'Sign-in required'; end if;
  insert into public.mock_interview_bookings(slot_id,student_id)
    select id,auth.uid() from public.mock_interview_slots where id=p_slot and starts_at>now()
    on conflict (slot_id) do nothing;
  if not found then raise exception 'This slot is no longer available'; end if;
end;
$$;

create or replace function public.cancel_mock_interview(p_slot uuid)
returns void language sql security definer set search_path=pg_catalog as $$
  delete from public.mock_interview_bookings b using public.mock_interview_slots s
  where b.slot_id=p_slot and s.id=b.slot_id and b.student_id=auth.uid() and s.starts_at>now();
$$;

create or replace function public.save_mock_interview_feedback(p_slot uuid,p_communication text,p_problem_solving text,p_technical_accuracy text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
begin
  if not public.is_fde_admin() then raise exception 'Admin access required' using errcode='42501'; end if;
  if least(length(trim(coalesce(p_communication,''))),length(trim(coalesce(p_problem_solving,''))),length(trim(coalesce(p_technical_accuracy,''))))=0 then
    raise exception 'Complete all feedback fields';
  end if;
  update public.mock_interview_bookings b set communication=left(trim(p_communication),1000),
    problem_solving=left(trim(p_problem_solving),1000),technical_accuracy=left(trim(p_technical_accuracy),1000)
  from public.mock_interview_slots s where b.slot_id=p_slot and s.id=b.slot_id and s.starts_at<=now();
  if not found then raise exception 'Feedback can be added after the interview starts'; end if;
end;
$$;

create or replace function public.save_mock_interview_goal(p_slot uuid,p_goal text)
returns void language sql security definer set search_path=pg_catalog as $$
  update public.mock_interview_bookings set improvement_goal=nullif(left(trim(p_goal),300),'')
  where slot_id=p_slot and student_id=auth.uid() and communication is not null;
$$;

revoke all on function public.list_mock_interviews(), public.book_mock_interview(uuid), public.cancel_mock_interview(uuid),
  public.save_mock_interview_feedback(uuid,text,text,text), public.save_mock_interview_goal(uuid,text) from public, anon;
grant execute on function public.list_mock_interviews(), public.book_mock_interview(uuid), public.cancel_mock_interview(uuid),
  public.save_mock_interview_feedback(uuid,text,text,text), public.save_mock_interview_goal(uuid,text) to authenticated;
commit;
