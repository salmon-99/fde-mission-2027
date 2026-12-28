-- Private placement roadmaps for student and admin accounts.
begin;
create table if not exists public.placement_roadmaps (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 client_key text not null check (char_length(client_key) between 1 and 100),
 title text not null check (char_length(trim(title)) between 1 and 90),
 description text not null default '' check (char_length(description) <= 400),
 stages jsonb not null check (jsonb_typeof(stages)='array' and jsonb_array_length(stages) between 1 and 20),
 checks jsonb not null default '[]'::jsonb check (jsonb_typeof(checks)='array' and jsonb_array_length(checks)<=20),
 updated_at timestamptz not null default now(),
 unique(owner_id,client_key)
);
alter table public.placement_roadmaps enable row level security;
revoke all on public.placement_roadmaps from anon;
grant select,insert,update,delete on public.placement_roadmaps to authenticated;
drop policy if exists own_placement_roadmaps on public.placement_roadmaps;
create policy own_placement_roadmaps on public.placement_roadmaps
 for all to authenticated
 using (owner_id=(select auth.uid()) and (select public.fde_session_ready()))
 with check (owner_id=(select auth.uid()) and (select public.fde_session_ready()));
commit;
