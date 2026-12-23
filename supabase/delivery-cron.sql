-- Enable Cron, pg_net and Vault. Store fde_delivery_secret in Vault and install worker-vault.sql first.
do $schedule$
begin
 if not exists(select from vault.decrypted_secrets where name='fde_delivery_secret' and length(decrypted_secret)>=32)
 then raise exception 'Create the fde_delivery_secret Vault entry first'; end if;
 perform cron.schedule('fde-alerts','* * * * *',$job$
 select net.http_post(url:='https://sxppqyjqdypxecnllqlb.supabase.co/functions/v1/notify',
 headers:=jsonb_build_object('Content-Type','application/json','x-delivery-secret',(select decrypted_secret from vault.decrypted_secrets where name='fde_delivery_secret')),
 body:='{}'::jsonb,timeout_milliseconds:=30000);
 $job$);
end;$schedule$;
