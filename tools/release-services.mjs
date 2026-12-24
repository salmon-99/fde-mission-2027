import fs from 'node:fs'
import assert from 'node:assert/strict'
import {stripTypeScriptTypes} from 'node:module'
for(const name of ['campus-mail','admin-create-user','coding-profile']){
 const src=fs.readFileSync('supabase/functions/'+name+'/index.ts','utf8').replace(/^import .*$/mg,'')
 let handler,ready=false,admin=false
 const db={
 auth:{getUser:async()=>({data:{user:{id:'actor'}}}),admin:{inviteUserByEmail:async()=>({data:{user:{id:'new'}}})}},
 rpc:async k=>({data:k==='fde_session_ready'?ready:k==='get_my_account_access'?[{is_enabled:true,is_admin:admin}]:null})
 }
 const run=new Function('Deno','createClient','fetch',stripTypeScriptTypes(src))
 run({serve:f=>handler=f,env:{get:()=>'fake'}},()=>db,()=>{throw Error('No external requests allowed')})
 const test=()=>handler(new Request('https://example.org',{method:'POST',headers:{Authorization:'Bearer fake'},body:JSON.stringify({name:'Student',email:'fixture@example.test',role:'student'})}))
 assert.equal((await test()).status,403)
 ready=true
 if(name!=='coding-profile')assert.equal((await test()).status,403)
 admin=true
 if(name==='admin-create-user')assert.equal((await test()).status,200)
 if(name==='campus-mail')assert.equal((await test()).status,400)
 console.log(name,'passed')
}
