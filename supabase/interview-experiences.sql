-- Run after admin-dashboard.sql and placement-drives.sql.
begin;

create table if not exists public.interview_experiences (
  id uuid primary key default gen_random_uuid(),
  author_id uuid default auth.uid() references auth.users(id) on delete set null,
  company text not null check (char_length(trim(company)) between 1 and 100),
  role text not null check (char_length(trim(role)) between 1 and 120),
  round_type text not null check (round_type in ('Assessment','Technical interview','HR interview','Final interview')),
  topics text not null check (char_length(trim(topics)) between 1 and 1000),
  tips text not null check (char_length(trim(tips)) between 1 and 1500),
  published boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.interview_experiences enable row level security;
revoke all on public.interview_experiences from public, anon, authenticated;
grant select (id, company, role, round_type, topics, tips, published, created_at)
  on public.interview_experiences to authenticated;
grant insert (company, role, round_type, topics, tips)
  on public.interview_experiences to authenticated;

drop policy if exists "Read published interview experiences" on public.interview_experiences;
create policy "Read published interview experiences" on public.interview_experiences
for select to authenticated using (published or (select public.is_fde_admin()));

drop policy if exists "Submit unpublished interview experiences" on public.interview_experiences;
create policy "Submit unpublished interview experiences" on public.interview_experiences
for insert to authenticated with check (author_id = (select auth.uid()) and not published);

create or replace function public.admin_moderate_interview_experience(p_id uuid, p_action text)
returns void language plpgsql security definer set search_path = pg_catalog
as $$
begin
  if not public.is_fde_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if p_action = 'remove' then
    delete from public.interview_experiences where id = p_id;
  elsif p_action in ('publish','hide') then
    update public.interview_experiences set published = (p_action = 'publish') where id = p_id;
  else
    raise exception 'Unsupported moderation action';
  end if;
  if not found then raise exception 'Interview experience not found'; end if;
end;
$$;

create or replace function public.admin_placement_outcomes()
returns table(company text, role text, stage text, students bigint)
language plpgsql stable security definer set search_path = pg_catalog
as $$
begin
  if not public.is_fde_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  return query
    select d.company, d.role, applications.value, count(*)
    from public.user_progress as p
    cross join lateral jsonb_each_text(
      case when jsonb_typeof(p.payload -> 'driveApplications') = 'object'
           then p.payload -> 'driveApplications' else '{}'::jsonb end
    ) as applications
    join public.placement_drives as d on d.id::text = applications.key
    where applications.value in ('Saved','Applied','Assessment','Interview','Offer','Closed')
    group by d.id, d.company, d.role, applications.value
    order by d.company, d.role, applications.value;
end;
$$;

revoke all on function public.admin_moderate_interview_experience(uuid,text) from public, anon;
revoke all on function public.admin_placement_outcomes() from public, anon;
grant execute on function public.admin_moderate_interview_experience(uuid,text) to authenticated;
grant execute on function public.admin_placement_outcomes() to authenticated;
commit;
