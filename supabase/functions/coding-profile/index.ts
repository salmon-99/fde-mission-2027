import {createClient} from "https://esm.sh/@supabase/supabase-js@2";
const headers={"Content-Type":"application/json","Access-Control-Allow-Origin":"https://salmon-99.github.io","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{headers});
 if(req.method!=="POST")return reply({error:"POST required"},405);
 const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_ANON_KEY")!,{global:{headers:{Authorization:req.headers.get("Authorization")||""}},auth:{persistSession:false}});
 if(!(await db.auth.getUser()).data.user||(await db.rpc("fde_session_ready")).data!==true)return reply({error:"Sign in required"},403);
 const data=await req.json().catch(()=>null);
 if(data?.site==="GitHub"&&typeof data.handle==="string"&&/^[a-z0-9-]{1,39}$/i.test(data.handle)){
  const github=Deno.env.get("GITHUB_PUBLIC_STATS_TOKEN");
  if(!github)return reply({error:"Contribution adapter unavailable"});
  try{
   const res=await fetch("https://api.github.com/graphql",{method:"POST",redirect:"error",signal:AbortSignal.timeout(8000),headers:{"Content-Type":"application/json",Authorization:"Bearer "+github,"User-Agent":"FDE-Placement-Calendar"},body:JSON.stringify({query:"query Profile($name:String!){user(login:$name){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}",variables:{name:data.handle}})});
   const calendar=(await res.json()).data?.user?.contributionsCollection?.contributionCalendar;
   if(!calendar||!res.ok)throw Error();
   return reply({calendar});
  }catch{return reply({error:"Calendar unavailable"})}
 }
 const prefix=data?.site==="LeetCode"?"LEETCODE":data?.site==="GeeksforGeeks"?"GFG":"";
 if(!prefix||typeof data.handle!=="string"||!/^[-a-z0-9_]{1,60}$/i.test(data.handle))return reply({error:"Invalid profile"},400);
 const base=Deno.env.get(prefix+"_PROFILE_URL"),token=Deno.env.get(prefix+"_PROFILE_TOKEN");
 if(!base?.startsWith("https://")||!base.includes("{username}"))return reply({error:"Profile adapter unavailable"});
 try{
  const res=await fetch(base.replace("{username}",encodeURIComponent(data.handle)),{redirect:"error",signal:AbortSignal.timeout(8000),headers:token?{Authorization:"Bearer "+token}:{}});
  if(!res.ok)throw Error();
  const p=await res.json();
  const raw=p.solved??p.totalSolved??p.solvedProblem??p.info?.totalProblemsSolved??p.info?.totalProblemsSolvedCount;
  if(!/^\d{1,8}$/.test(String(raw)))throw Error();
  return reply({solved:Number(raw)});
 }catch{return reply({error:"Unable to verify provider totals"})}
});