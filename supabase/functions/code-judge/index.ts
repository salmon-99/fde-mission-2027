import {createClient} from "https://esm.sh/@supabase/supabase-js@2";
const headers={"Content-Type":"application/json","Access-Control-Allow-Origin":"https://salmon-99.github.io","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{headers});
 if(req.method!=="POST")return reply({error:"POST required"},405);
 const url=Deno.env.get("SUPABASE_URL")!;
 const caller=createClient(url,Deno.env.get("SUPABASE_ANON_KEY")!,{global:{headers:{Authorization:req.headers.get("Authorization")||""}},auth:{persistSession:false}});
 const {data:{user}}=await caller.auth.getUser();
 if(!user||(await caller.rpc("fde_session_ready")).data!==true)return reply({error:"Verified user required"},403);
 const endpoint=Deno.env.get("JUDGE_URL"),token=Deno.env.get("JUDGE_TOKEN");
 if(!endpoint?.startsWith("https://")||!token)return reply({error:"Configure the isolated Judge0 service first"});
 const payload=await req.json().catch(()=>null);
 const ids=new Map([["C",50],["C++",54],["Java",62],["Python",71]]);
 const language_id=ids.get(payload?.lang);
 if(!language_id||typeof payload.source!=="string"||!payload.source.trim()||payload.source.length>30000||typeof payload.stdin!=="string"||payload.stdin.length>5000)return reply({error:"Check language and input sizes"});
 const db=createClient(url,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false}});
 const {count,error}=await db.from("pro_runs").select("id",{head:true,count:"exact"}).eq("owner",user.id).gte("created",new Date(Date.now()-60000).toISOString());
 if(error||count===null||count>=6)return reply({error:"Try again in one minute"});
 let cases=[{input:payload.stdin,output:""}];
 if(payload.problem){
  const now=new Date().toISOString();
  const {data:p}=await db.from("pro_problems").select("tests").eq("id",payload.problem).lte("starts",now).gt("ends",now).maybeSingle();
  if(!p)return reply({error:"Contest unavailable or closed"});
  cases=p.tests;
 }
 const {data:run}=await db.from("pro_runs").insert({owner:user.id,problem:payload.problem||null,lang:payload.lang,source:payload.source}).select("id").single();
 if(!run)return reply({error:"Could not save submission"});
 const timings:number[]=[],memory:number[]=[];
 let passed=0,stdout:string|null=null,output="",verdict="Completed";
 try{
  for(const test of cases){
   const response=await fetch(endpoint.replace(/\/$/,"")+"/submissions?wait=true&base64_encoded=false",{
    method:"POST",headers:{"Content-Type":"application/json","X-Auth-Token":token},redirect:"error",signal:AbortSignal.timeout(12000),
    body:JSON.stringify({language_id,source_code:payload.source,stdin:test.input,cpu_time_limit:2,wall_time_limit:5,memory_limit:262144,enable_network:false,max_file_size:128})
   });
   if(!response.ok)throw Error();
   const r=await response.json();if(!r.status||r.status.id<3)throw Error();
   if(r.time!=null&&Number.isFinite(+r.time))timings.push(+r.time*1000);
   if(r.memory!=null&&Number.isFinite(+r.memory))memory.push(+r.memory);
   if(payload.problem){
    if(r.status.id===3&&String(r.stdout??"").trim()===String(test.output).trim())passed++;
   }else{
    if(r.status.id===3)stdout=String(r.stdout??"");
    output=String(r.compile_output||r.stderr||r.stdout||r.status.description).slice(0,12000);
    verdict=r.status.id===3?"Completed":"Execution error";
   }
  }
  if(payload.problem)verdict=passed===cases.length?"Passed":"Try again";
 }catch{verdict="Runner unavailable"}
 const score={verdict,passed:payload.problem?passed:null,total:payload.problem?cases.length:null};
 const metrics={cpu_ms:timings.length===cases.length?Math.round(timings.reduce((a,b)=>a+b,0)):null,peak_kb:memory.length===cases.length?Math.max(...memory):null};
 let saved=await db.from("pro_runs").update({...score,...metrics}).eq("id",run.id);
 if(saved.error?.code==="PGRST204")saved=await db.from("pro_runs").update(score).eq("id",run.id);
 if(saved.error)return reply({error:"Could not save the verdict"});
 return reply({...score,...metrics,output,stdout:stdout?.slice(0,12000),truncated:(stdout?.length||0)>12000});
});
