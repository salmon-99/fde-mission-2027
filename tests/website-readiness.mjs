import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sharedClientFactory} from '../assets/supabase-client-cache.js';
import {PGlite} from '@electric-sql/pglite';

let creations=0;
const getClient=sharedClientFactory((url,key,options)=>({url,key,options,id:++creations}));
const a=getClient('https://project.supabase.co/','public',{auth:{persistSession:true}});
assert.equal(a,getClient('https://project.supabase.co','public'));
assert.equal(a.options.auth.detectSessionInUrl,true);
assert.notEqual(a,getClient('https://other.supabase.co','public'));
assert.equal(creations,2);
for (const name of ['auth-gate','supabase-library']){
 const content=readFileSync(new URL('../assets/'+name+'.js',import.meta.url),'utf8');
 assert.doesNotMatch(content,/\.auth\.signUp\(/,name);
}

const db=new PGlite();
try {
 await db.exec(`
 create role authenticated; create role anon;
 create schema auth; create schema storage;
 grant usage on schema auth, storage to authenticated;
 create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
 create function public.is_fde_admin() returns boolean language sql as $$select current_setting('test.admin')='yes'$$;
 create function public.fde_session_ready() returns boolean language sql as $$select true$$;
 create function storage.foldername(v text) returns text[] language sql as $$select string_to_array(v,'/')$$;
 create table public.study_materials(id uuid primary key,owner_id uuid not null,approved_at timestamptz,storage_path text not null,owner_shared boolean not null default false);
 create table storage.objects(name text primary key,bucket_id text not null);
 alter table public.study_materials enable row level security;
 alter table storage.objects enable row level security;
 grant select,insert,delete on public.study_materials to authenticated;
 grant select,delete on storage.objects to authenticated;
 create policy shared_files on public.study_materials for select to authenticated using(owner_shared and public.fde_session_ready());
 create policy ready_file_share on public.study_materials as restrictive for insert to authenticated with check(not owner_shared or public.fde_session_ready());
 create policy shared_file_bytes on storage.objects for select to authenticated using(bucket_id='fde-study-materials' and exists(select 1 from public.study_materials m where m.storage_path=objects.name and m.owner_shared));
 insert into public.study_materials values
 ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','11111111-1111-1111-1111-111111111111',null,'11111111-1111-1111-1111-111111111111/private',false),
 ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','11111111-1111-1111-1111-111111111111',now(),'11111111-1111-1111-1111-111111111111/approved',false),
 ('cccccccc-cccc-cccc-cccc-cccccccccccc','11111111-1111-1111-1111-111111111111',null,'11111111-1111-1111-1111-111111111111/shared',true);
 insert into storage.objects select storage_path,'fde-study-materials' from study_materials;
 insert into storage.objects values('outside','other-bucket');
 set test.uid='22222222-2222-2222-2222-222222222222';set test.admin='no';
 `);
 const sql=readFileSync(new URL('../supabase/admin-study-materials.sql',import.meta.url),'utf8');
 await db.exec(sql);await db.exec(sql);
 await db.exec("set role authenticated");
 const read=async q=>(await db.query(q)).rows;
 assert.equal((await read("select * from study_materials")).length,2,'student sees approved/shared only');
 assert.equal((await read("select * from storage.objects")).length,2,'student sees approved/shared objects only');
 await assert.rejects(db.exec("insert into study_materials values(gen_random_uuid(),auth.uid(),now(),'mine',false)"),/row-level security/);
 await assert.rejects(db.exec("insert into study_materials values(gen_random_uuid(),'11111111-1111-1111-1111-111111111111',null,'foreign',false)"),/row-level security/);
 assert.equal((await read("delete from study_materials returning id")).length,0);
 await db.exec("set test.admin='yes'");
 assert.equal((await read("select * from study_materials")).length,3);
 assert.equal((await read("select * from storage.objects")).length,3,'admin sees study-material bucket only');
 assert.equal((await read("delete from storage.objects where name like '%private' returning name")).length,1);
 assert.equal((await read("delete from study_materials where approved_at is null and not owner_shared returning id")).length,1);
 await db.exec("reset role;create table public.course_resource_links(id serial primary key,category text not null constraint course_resource_links_category_check check(category in ('Channels','Notebooks','PDFs','Videos','Links','Instagram')));insert into course_resource_links(category) values ('Videos'),('Instagram');");
 const roadmap=readFileSync(new URL('../supabase/roadmap-course-resources.sql',import.meta.url),'utf8');
 await db.exec(roadmap);await db.exec(roadmap);
 await db.exec("insert into course_resource_links(category) values ('Roadmap');");
 assert.equal((await read("select * from course_resource_links")).length,3);
 await assert.rejects(db.exec("insert into course_resource_links(category) values ('NotAResource')"),/check constraint/);
} finally {await db.close()}
console.log('Shared auth client, invitation-only UI, and study-material RLS regression tests passed.');
