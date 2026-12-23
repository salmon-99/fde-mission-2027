-- Requires Supabase Vault and production-checks.sql. Internal to the notification service.
begin;
create schema if not exists fde_private;
revoke all on schema fde_private from public,anon,authenticated;
grant usage on schema fde_private to service_role;
create or replace function fde_private.worker_config(proof text,init_pair jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $fn$
declare verified boolean:=false; pair jsonb;
begin
 if proof is not null then
  select exists(select from vault.decrypted_secrets where name='fde_delivery_secret' and length(decrypted_secret)>=32
   and encode(sha256(convert_to(decrypted_secret,'UTF8')),'hex')=proof) into verified;
  if not verified then return jsonb_build_object('authorized',false);end if;
 end if;
 if verified and init_pair is not null then
  perform pg_advisory_xact_lock(79260277);
  if (init_pair->>'publicKey') ~ '^[A-Za-z0-9_-]{87}$' and (init_pair->>'privateKey') ~ '^[A-Za-z0-9_-]{43}$'
   and not exists(select from vault.secrets where name='fde_push_pair') and not exists(select from public.delivery_devices)
  then perform vault.create_secret(init_pair::text,'fde_push_pair','FDE Web Push signing key. Keep private.');end if;
 end if;
 select decrypted_secret::jsonb into pair from vault.decrypted_secrets where name='fde_push_pair';
 return jsonb_build_object('authorized',verified,'publicKey',pair->>'publicKey','privateKey',case when verified then pair->>'privateKey' end);
end;$fn$;
create or replace function public.fde_worker_config(proof text,init_pair jsonb)
returns jsonb language sql security invoker set search_path=pg_catalog as $fn$
 select fde_private.worker_config(proof,init_pair);
$fn$;
revoke all on function fde_private.worker_config(text,jsonb),public.fde_worker_config(text,jsonb) from public,anon,authenticated;
grant execute on function fde_private.worker_config(text,jsonb),public.fde_worker_config(text,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
