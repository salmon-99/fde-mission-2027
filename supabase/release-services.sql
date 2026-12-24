-- Service-only operations used by approved Edge Functions.
create function public.fde_finish_invitation(p_user uuid,p_role text,p_actor uuid)
returns void language plpgsql security definer set search_path=pg_catalog as $$
begin
 if p_role not in ('student','admin') or p_role is null or not exists(
   select from auth.users where id=p_user and invited_at is not null
   and created_at>now()-interval '5 minutes' and p_actor<>p_user
 ) then raise exception 'Expected a new invitation'; end if;
 insert into public.app_user_controls(user_id,app_role,is_enabled,updated_at)
 values(p_user,p_role,true,now())
 on conflict(user_id) do update set app_role=p_role, updated_at=now()
 where app_user_controls.is_enabled and app_user_controls.app_role='student';
 if not found then raise exception 'Review existing role';end if;
 insert into public.placement_audit(actor,event,target) values(p_actor,'Invited '||p_role,p_user::text);
end;$$;
revoke all on function public.fde_finish_invitation(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.fde_finish_invitation(uuid,text,uuid) to service_role;
grant insert(actor,event,target) on public.placement_audit to service_role;
notify pgrst,'reload schema';
