-- Run after mentor-tools.sql and student-workspace.sql
begin;
create table if not exists public.internship_tracker(
 id uuid primary key default gen_random_uuid(), owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 company text not null, position text not null, stipend numeric(12,2) check(stipend>=0), deadline date not null,
 stage text not null default 'Interested' check(stage in ('Interested','Applied','Interview','Selected','Declined'))
);
create table if not exists public.revision_cards(
 id uuid primary key default gen_random_uuid(), owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 front text not null, back text not null, due_on date not null default current_date, gap_days int not null default 0
);
create table if not exists public.guidance_slots(
 id uuid primary key default gen_random_uuid(), mentor_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 student_id uuid not null references auth.users(id) on delete cascade, starts_at timestamptz not null,
 confirmed boolean not null default false, unique(mentor_id,starts_at),unique(student_id,starts_at)
);
create table if not exists public.coding_duels(
 id uuid primary key default gen_random_uuid(), host uuid not null default auth.uid() references auth.users(id) on delete cascade,
 guest uuid references auth.users(id) on delete cascade, started timestamptz, exercise int not null default floor(random()*3)::int,
 host_score int, guest_score int, created_at timestamptz default now()
);
create table if not exists public.site_errors(
 id uuid primary key default gen_random_uuid(), area text not null check(length(area)<=100),
 code text not null check(length(code)<=40), created_at timestamptz not null default now()
);
alter table public.internship_tracker enable row level security;
alter table public.revision_cards enable row level security;
alter table public.guidance_slots enable row level security;
alter table public.coding_duels enable row level security;
alter table public.site_errors enable row level security;
revoke all on public.internship_tracker,public.revision_cards,public.guidance_slots,public.coding_duels,public.site_errors from public,anon,authenticated;
grant select,insert,update,delete on public.internship_tracker,public.revision_cards to authenticated;
grant select,insert(student_id,starts_at),delete on public.guidance_slots to authenticated;
grant select on public.coding_duels to authenticated;
grant insert(area,code),select on public.site_errors to authenticated;
drop policy if exists private_internships on public.internship_tracker;
create policy private_internships on public.internship_tracker to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
drop policy if exists private_cards on public.revision_cards;
create policy private_cards on public.revision_cards to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
drop policy if exists guidance_access on public.guidance_slots;
create policy guidance_access on public.guidance_slots for select to authenticated using(student_id=auth.uid() or (mentor_id=auth.uid() and student_id in(select id from public.assigned_students())));
drop policy if exists guidance_create on public.guidance_slots;
create policy guidance_create on public.guidance_slots for insert to authenticated with check(mentor_id=auth.uid() and student_id in(select id from public.assigned_students()) and starts_at>now());
drop policy if exists guidance_delete on public.guidance_slots;
create policy guidance_delete on public.guidance_slots for delete to authenticated using(mentor_id=auth.uid() and not confirmed);
drop policy if exists duel_players on public.coding_duels;
create policy duel_players on public.coding_duels for select to authenticated using(auth.uid() in (host,guest));
drop policy if exists record_errors on public.site_errors;
create policy record_errors on public.site_errors for insert to authenticated with check(auth.uid() is not null);
drop policy if exists monitor_errors on public.site_errors;
create policy monitor_errors on public.site_errors for select to authenticated using(public.is_fde_admin());

create or replace function public.confirm_guidance(p_slot uuid,p_confirm boolean)
returns void language plpgsql security definer set search_path=pg_catalog as $book$
begin
 update public.guidance_slots g set confirmed=p_confirm where g.id=p_slot and g.student_id=auth.uid() and g.starts_at>now()
 and exists(select 1 from public.mentor_assignments a where a.student_id=g.student_id and a.mentor_id=g.mentor_id);
 if not found then raise exception 'Appointment is no longer available'; end if;
end;
$book$;
create or replace function public.create_duel()
returns uuid language plpgsql security definer set search_path=pg_catalog as $duel$
declare code uuid;
begin
 insert into public.coding_duels(host) values(auth.uid()) returning id into code;
 return code;
end;
$duel$;
create or replace function public.join_duel(p_code uuid)
returns void language plpgsql security definer set search_path=pg_catalog as $join$
begin
 update public.coding_duels set guest=auth.uid(),started=now()
 where id=p_code and guest is null and host<>auth.uid() and created_at>now()-interval '1 day';
 if not found then raise exception 'Invite is unavailable or belongs to you'; end if;
end;
$join$;
create or replace function public.score_duel(p_code uuid,p_output jsonb)
returns void language plpgsql security definer set search_path=pg_catalog as $score$
declare d public.coding_duels; expected jsonb; points int;
begin
 select * into d from public.coding_duels where id=p_code and auth.uid() in(host,guest)
 and started is not null and now()<started+interval '5 minutes' for update;
 if not found then raise exception 'Battle is unavailable or over'; end if;
 expected:=case d.exercise when 0 then '[6,0,-2]'::jsonb when 1 then '["olleh","","ba"]'::jsonb else '[2,2,0]'::jsonb end;
 select count(*)::int into points from generate_series(0,2) as i(n) where (p_output->i.n)=(expected->i.n);
 if d.host=auth.uid() then
   update public.coding_duels set host_score=points where id=p_code and host_score is null;
 else
   update public.coding_duels set guest_score=points where id=p_code and guest_score is null;
 end if;
 if not found then raise exception 'Already submitted'; end if;
end;
$score$;
create or replace function public.storage_health()
returns table(bucket text,files bigint,bytes numeric) language plpgsql stable security definer set search_path=pg_catalog as $health$
begin
 if not public.is_fde_admin() then raise exception 'Admin access required'; end if;
 return query select b.id::text,count(o.id),coalesce(sum((o.metadata->>'size')::numeric),0)
 from storage.buckets b left join storage.objects o on b.id=o.bucket_id group by b.id;
end;
$health$;
revoke all on function public.confirm_guidance(uuid,boolean),public.create_duel(),public.join_duel(uuid),public.score_duel(uuid,jsonb),public.storage_health() from public,anon;
grant execute on function public.confirm_guidance(uuid,boolean),public.create_duel(),public.join_duel(uuid),public.score_duel(uuid,jsonb),public.storage_health() to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('fde-vault','fde-vault',false,10485760,array['application/pdf','image/jpeg','image/png'])
on conflict(id) do update set public=false;
drop policy if exists own_vault on storage.objects;
create policy own_vault on storage.objects for all to authenticated
using(bucket_id='fde-vault' and (storage.foldername(name))[1]=auth.uid()::text)
with check(bucket_id='fde-vault' and (storage.foldername(name))[1]=auth.uid()::text);
notify pgrst,'reload schema';
commit;