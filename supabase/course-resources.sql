create table public.course_resource_links (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 title text not null check(length(trim(title)) between 1 and 140),
 subject text not null check(length(trim(subject)) between 1 and 80),
 category text not null check(category in ('Channels','Notebooks','PDFs','Videos','Links','Instagram','Roadmap')),
 url text not null check(length(url)<=2048 and url ~ '^https://[^[:space:]/@]+(/[^[:space:]]*)?$'),
 approved boolean not null default false,
 created_at timestamptz not null default now()
);
alter table public.course_resource_links enable row level security;
create index course_resource_links_owner on public.course_resource_links(owner_id);
revoke all on public.course_resource_links from public,anon,authenticated;
grant select,insert(title,subject,category,url),update(approved),delete on public.course_resource_links to authenticated;
create policy visible_resources on public.course_resource_links for select to authenticated
 using(approved or owner_id=(select auth.uid()) or (select public.is_fde_admin()));
create policy submit_resource on public.course_resource_links for insert to authenticated
 with check(owner_id=(select auth.uid()) and not approved);
create policy moderate_resources on public.course_resource_links for update to authenticated
 using((select public.is_fde_admin())) with check((select public.is_fde_admin()));
create policy remove_resources on public.course_resource_links for delete to authenticated using((select public.is_fde_admin()));
notify pgrst,'reload schema';
