import assert from "node:assert/strict"
import fs from "node:fs"
import {PGlite} from "@electric-sql/pglite"
const db=new PGlite(),sql=fs.readFileSync("supabase/study-focus.sql","utf8")
await db.exec(`create role authenticated;create role anon;create schema auth;grant usage on schema auth to authenticated;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
create function public.fde_session_ready() returns boolean language sql as $$select current_setting('test.ready')::boolean$$;
set test.uid='11111111-1111-1111-1111-111111111111';set test.ready='true';
insert into auth.users values(auth.uid()),('22222222-2222-2222-2222-222222222222');`)
await db.exec(`create schema storage;
create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(bucket_id text,name text);
create function public.is_fde_admin() returns boolean language sql as $$select current_setting('test.admin')='yes'$$;
set test.admin='no';`)
await db.exec(fs.readFileSync("supabase/course-learning.sql","utf8"))
const exec=q=>db.exec(q), get=async q=>(await db.query(q)).rows
await exec(`insert into lms_courses(id,title,info) values('a','Sample','{"units":[1,2,3,4,5],"lessons":[{"term":"a"},{"term":"b"},{"term":"c"},{"term":"d"},{"term":"e"}],"paper":["x","y","z","t","v"]}');
set role authenticated;insert into lms_enrollments(course) values ('a');`)
assert.equal((await get('select * from lms_finals')).length,0)
assert.equal((await get('select info from lms_courses'))[0].info.paper,undefined)
await assert.rejects(exec("update lms_enrollments set best=100"))
await assert.rejects(exec("select lms_grade('a',0,'{}')"))
await assert.rejects(exec("select lms_request('a','Jay')"))
for(const [i,a] of [...'abcde'].entries()) await exec(`select lms_grade('a',${i+1},'["${a}"]')`)
await exec(`reset role;create schema cron;create function cron.schedule(text,text,text) returns integer language sql as $$select 1$$;
update lms_courses set info=jsonb_set(info,'{lessons}','[{"term":"a","why":"x"},{"term":"b","why":"y"},{"term":"c","why":"z"},{"term":"d","why":"t"},{"term":"e","why":"v"}]')`)
await exec(fs.readFileSync('supabase/course-plus.sql','utf8'))
await exec("insert into lms_courses(id,title,info) select 'b','Copy',info||jsonb_build_object('paper',questions) from lms_courses join lms_finals on course=id where id='a'")
await exec(fs.readFileSync('supabase/learning-paths.sql','utf8'))
await exec("set role authenticated;set test.admin='yes';select lms_configure('b','a',true,1);select lms_configure('a',null,false,1)")
await assert.rejects(exec("select lms_configure('a','b',false,1)"))
await exec("set test.admin='no'")
await assert.rejects(exec("insert into lms_enrollments(course) values ('b')"))
await assert.rejects(exec("select lms_join_course('b')"))
await exec("select lms_timed('a',true);select lms_answer(id,'{}',true) from (select (lms_timed('a',true)->>'id')::uuid id) t")
await assert.rejects(exec("select lms_timed('a',true)"),/limit/)
await exec("reset role;update lms_enrollments set joined=now()-interval '10 days',passed=now();set role authenticated")
assert.equal((await get("select lms_join_course('b') a"))[0].a,"Pending")
await assert.rejects(exec("select lms_review_join('b',auth.uid(),true)"))
assert.equal((await get("select * from lms_versions")).length,0)
await exec("set test.admin='yes';select lms_review_join('b',auth.uid(),true);select lms_restore(id,(select updated from lms_courses where id='a')) from lms_versions where course='a';reset role;select lms_weekly_report()")
assert.equal((await get("select * from lms_reports")).length,1)
assert.equal((await get("select * from lms_days")).length,2)
console.log("PASS")
