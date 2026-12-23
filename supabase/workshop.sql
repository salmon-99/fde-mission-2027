-- Run after career-center.sql. Extend existing moderation audit coverage.
begin;
create or replace function public.workshop_audit_write()
returns trigger language plpgsql security definer set search_path=pg_catalog as $fn$
declare item jsonb;
begin
 if auth.uid() is null or public.is_fde_admin() is not true then return null; end if;
 if tg_op='DELETE' then item:=to_jsonb(old); else item:=to_jsonb(new); end if;
 insert into public.placement_audit(actor,event,target)
 values(auth.uid(),tg_table_name||' '||lower(tg_op),
 coalesce(item->>'id',item->>'application',item->>'student',item->>'user_id',item->>'member',item->>'owner',item->>'drive',item->>'week_start'));
 return null;
end;$fn$;
revoke all on function public.workshop_audit_write() from public,anon,authenticated;
do $setup$
declare rel record; operations text;
begin
 for rel in select c.oid,c.relname from pg_class c join pg_namespace n on c.relnamespace=n.oid
 where n.nspname='public' and c.relkind='r' and not c.relispartition
 and c.relname<>'placement_audit'
 and (c.relname ~ '^(campus|placement|hiring|launch|plus|pro|cc|edu|admin|study|app|student|mentor|practice|interview|mock|circle|forum|coding|course|drive|material|portfolio|group|user|challenge|readiness|learning|duel|mission|career)_'
      or c.relname in ('profiles','announcements','certificates','duels'))
 and not exists(select from pg_depend d where d.classid='pg_class'::regclass and d.objid=c.oid and d.deptype='e')
 loop
  execute format('drop trigger if exists workshop_admin_history on public.%I',rel.relname);
  select string_agg(op,' or ') into operations from (values ('insert',4),('update',16),('delete',8)) v(op,flag)
  where not exists(select from pg_trigger t where t.tgrelid=rel.oid and not t.tgisinternal
    and t.tgfoid='public.log_placement_moderation()'::regprocedure and t.tgenabled in ('O','A')
    and (t.tgtype::int & flag)<>0 and t.tgqual is null and t.tgattr::text='');
  if operations is not null then
   execute format('create trigger workshop_admin_history after %s on public.%I for each row execute function public.workshop_audit_write()',operations,rel.relname);
  end if;
 end loop;
end;$setup$;
notify pgrst,'reload schema';
commit;
