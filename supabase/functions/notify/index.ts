import {createClient} from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
const env=(key:string)=>Deno.env.get(key)||"";
const headers={"Access-Control-Allow-Origin":"https://salmon-99.github.io","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{headers,status});
const key=env("VAPID_PUBLIC_KEY"),privateKey=env("VAPID_PRIVATE_KEY"),subject=env("VAPID_SUBJECT");
const mail=env("RESEND_API_KEY"),from=env("CAMPUS_FROM_EMAIL"),site="https://salmon-99.github.io/fde-mission-2027/#notifications";
const dispatchReady=env("DELIVERY_SECRET").length>=32;
const mailReady=dispatchReady&&!!(mail&&from);
let pushReady=false;
if(dispatchReady&&key&&privateKey&&subject){
 try{webpush.setVapidDetails(subject,key,privateKey);pushReady=true}catch{console.warn("Invalid VAPID configuration")}
}
type Job={ticket:string,attempt:number,address:string|null,endpoint:string|null,p256dh:string,auth_key:string};
function validEndpoint(value:string){
 const url=new URL(value);
 return url.protocol==="https:"&&!url.port&&!url.username&&!url.password&&
 /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/.test(url.hostname)
}
async function send(job:Job,digest?:string|null){
 if(job.address){
  const response=await fetch("https://api.resend.com/emails",{method:"POST",redirect:"error",signal:AbortSignal.timeout(9000),
   headers:{Authorization:"Bearer "+mail,"Content-Type":"application/json","Idempotency-Key":job.ticket},
   body:JSON.stringify({from,to:[job.address],subject:digest?"FDE Mission · Your weekly progress":"FDE Mission · New placement update",text:(digest?digest+"\n\n":"")+"A new update is available in your placement inbox. Sign in to read it.\n"+site+"\n\nChange email preferences in Account and Alerts."})});
  await response.body?.cancel();
  return response.ok?"sent":response.status===429||response.status>=500?"retry":"failed"
 }
 if(!job.endpoint||!validEndpoint(job.endpoint))return "failed";
 const details=webpush.generateRequestDetails({endpoint:job.endpoint,keys:{p256dh:job.p256dh,auth:job.auth_key}},JSON.stringify({id:job.ticket}),{TTL:3600,vapidDetails:{subject,publicKey:key,privateKey}});
 const h=new Headers(details.headers as Record<string,string>);h.delete("content-length");h.delete("host");
 const response=await fetch(job.endpoint,{method:"POST",redirect:"error",headers:h,body:new Uint8Array(details.body!),signal:AbortSignal.timeout(9000)});
 await response.body?.cancel();
 return response.ok?"sent":[404,410].includes(response.status)?"expired":response.status===429||response.status>=500?"retry":"failed";
}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{headers});
 if(req.method!=="POST")return reply({},405);
 if(!req.headers.has("x-delivery-secret"))return reply({mailReady,pushReady,publicKey:pushReady?key:null});
 const secret=env("DELIVERY_SECRET");
 if(secret.length<32||req.headers.get("x-delivery-secret")!==secret)return reply({},403);
 const db=createClient(env("SUPABASE_URL"),env("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await db.rpc("delivery_claim",{mail_ready:mailReady,push_ready:pushReady});
 if(error)return reply({error:"Queue unavailable"},503);
 const work=await Promise.all((data as Job[]).map(async job=>{
  const digest=job.address?await db.rpc("pulse_digest",{ticket:job.ticket}):null;
  const outcome=await send(job,typeof digest?.data==="string"?digest.data:null).catch(()=>"retry");
  const result=await db.rpc("delivery_finish",{ticket:job.ticket,attempt:job.attempt,outcome});
  return !result.error
 }));
 const heartbeat=await db.rpc("fde_dispatch_tick",{p_claimed:work.length,p_finalized:work.filter(Boolean).length});
 if(heartbeat.error)console.warn("Install production-checks.sql to record notification worker activity");
 return reply({processed:work.length},work.every(Boolean)?200:503)
});
