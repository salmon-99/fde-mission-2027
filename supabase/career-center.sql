-- Incremental upgrade after launch.sql and academy.sql
begin;
create table if not exists public.cc_partners(
 owner uuid primary key default auth.uid() references auth.users on delete cascade,
 nickname text not null check(length(trim(nickname)) between 2 and 40),
 topics text not null check(length(trim(topics)) between 1 and 200),
 availability text not null check(availability in ('Morning','Afternoon','Evening','Flexible')),
 meetup text not null check(length(trim(meetup)) between 1 and 80),
 updated timestamptz not null default now()
);
alter table public.cc_partners enable row level security;
revoke all on public.cc_partners from public,anon,authenticated;
grant select,insert,update,delete on public.cc_partners to authenticated;
drop policy if exists directory on public.cc_partners;
create policy directory on public.cc_partners for select to authenticated using(public.fde_session_ready());
drop policy if exists own on public.cc_partners;
create policy own on public.cc_partners to authenticated using(owner=auth.uid() and public.fde_session_ready()) with check(owner=auth.uid() and public.fde_session_ready());

create table if not exists public.cc_letters(
 application uuid primary key references public.campus_applications on delete cascade,
 fingerprint text not null check(fingerprint ~ '^[0-9a-f]{64}$'),
 recorded timestamptz not null default now()
);
alter table public.cc_letters enable row level security;
revoke all on public.cc_letters from public,anon,authenticated;
grant select,insert,update,delete on public.cc_letters to authenticated;
drop policy if exists register on public.cc_letters;
create policy register on public.cc_letters to authenticated using(public.is_fde_admin() and public.fde_session_ready()) with check(public.is_fde_admin() and public.fde_session_ready() and exists(select from public.campus_applications a where a.id=application and a.result='Selected'));
drop policy if exists recipient on public.cc_letters;
create policy recipient on public.cc_letters for select to authenticated using(public.fde_session_ready() and exists(select from public.campus_applications a where a.id=application and a.student=auth.uid() and a.result='Selected'));
drop trigger if exists cc_letter_log on public.cc_letters;
create trigger cc_letter_log after insert or update or delete on public.cc_letters for each row execute function public.log_placement_moderation();

create table if not exists public.cc_reports(
 week_start date primary key, document text not null, created timestamptz not null default now()
);
alter table public.cc_reports enable row level security;
revoke all on public.cc_reports from public,anon,authenticated;
grant select on public.cc_reports to authenticated;
drop policy if exists admin_reports on public.cc_reports;
create policy admin_reports on public.cc_reports for select to authenticated using(public.is_fde_admin() and public.fde_session_ready());

-- Build a single-page ASCII PDF. Only fixed labels, dates and database counts enter the stream.
create or replace function public.cc_weekly() returns void language plpgsql security definer set search_path=pg_catalog as $fn$
declare
 first_day date:=date_trunc('week',now() at time zone 'Asia/Kolkata')::date-7;
 lo timestamptz:=first_day::timestamp at time zone 'Asia/Kolkata';
 hi timestamptz:=(first_day+7)::timestamp at time zone 'Asia/Kolkata';
 stream text; doc text:=E'%PDF-1.4\n'; offsets text:=''; obj text; n int:=0; pos int;
begin
 if exists(select from public.cc_reports where week_start=first_day) then return;end if;
 stream:=format(E'BT /F1 22 Tf 48 770 Td (FDE Mission 2027) Tj 0 -38 Td /F1 16 Tf (Weekly placement report) Tj 0 -26 Td /F1 12 Tf (%s through %s IST) Tj 0 -58 Td (Students who logged in: %s) Tj 0 -32 Td (New drive applications: %s) Tj 0 -32 Td (Interviews marked passed or failed by scheduled date: %s) Tj 0 -32 Td (Exam submissions: %s) Tj 0 -32 Td (Course certificates issued and still valid: %s) Tj 0 -64 Td (Counts reflect the records available at generation time.) Tj ET\n',
 first_day,first_day+6,
 (select count(distinct user_id) from public.admin_auth_activity where event_type='login' and occurred_at>=lo and occurred_at<hi and user_id in (select student from public.campus_students)),
 (select count(*) from public.campus_applications where registered_at>=lo and registered_at<hi),
 (select count(*) from public.hiring_rounds where starts>=lo and starts<hi and outcome in ('Passed','Failed')),
 (select count(*) from public.campus_attempts where submitted_at>=lo and submitted_at<hi),
 (select count(*) from public.launch_awards where issued between first_day and first_day+6 and not revoked));
 foreach obj in array array[
 '<< /Type /Catalog /Pages 2 0 R >>',
 '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
 '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
 '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
 '<< /Length '||octet_length(stream)||E' >>\nstream\n'||stream||'endstream'] loop
 n:=n+1;
 offsets:=offsets||lpad(octet_length(doc)::text,10,'0')||E' 00000 n \n';
 doc:=doc||n||E' 0 obj\n'||obj||E'\nendobj\n';
 end loop;
 pos:=octet_length(doc);
 doc:=doc||E'xref\n0 6\n0000000000 65535 f \n'||offsets||E'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'||pos||E'\n%%EOF\n';
 insert into public.cc_reports(week_start,document) values(first_day,doc) on conflict do nothing;
end;
$fn$;
revoke all on function public.cc_weekly() from public,anon,authenticated;
select public.cc_weekly();
do $cron$
begin
 if exists(select from pg_extension where extname='pg_cron') then
 perform cron.schedule('fde-weekly-pdf','30 1 * * 1','select public.cc_weekly()');
 end if;
end;$cron$;
notify pgrst,'reload schema';
commit;
