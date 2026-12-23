import {createClient} from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
const env=(key:string)=>Deno.env.get(key)||"";
const headers={"Access-Control-Allow-Origin":"https://salmon-99.github.io","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{headers,status});
const key=env("VAPID_PUBLIC_KEY"),privateKey=env("VAPID_PRIVATE_KEY"),subject=env("VAPID_SUBJECT");
const mail=env("RESEND_API_KEY"),from=env("CAMPUS_FROM_EMAIL"),site="https://salmon-99.github.io/fde-mission-2027/#notifications";
const mailReady=!!(mail&&from);
type Signing={subject:string,publicKey:string,privateKey:string};
const configured=!!(key||privateKey||subject);
const signing:Signing={subject,publicKey:key,privateKey};
function validSigning(pair:Signing){
 try{webpush.setVapidDetails(pair.subject,pair.publicKey,pair.privateKey);return true}catch{return false}
}
async function fingerprint(token:string){
 const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token));
 return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,"0")).join("")
}
type Job={ticket:string,attempt:number,address:string|null,endpoint:string|null,p256dh:string,auth_key:string};
function validEndpoint(value:string){
 const url=new URL(value);
 return url.protocol==="https:"&&!url.port&&!url.username&&!url.password&&
 /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/.test(url.hostname)
}
async function send(job:Job,pair:Signing,digest?:string|null){
 if(job.address){
  const response=await fetch("https://api.resend.com/emails",{method:"POST",redirect:"error",signal:AbortSignal.timeout(9000),
   headers:{Authorization:"Bearer "+mail,"Content-Type":"application/json","Idempotency-Key":job.ticket},
   body:JSON.stringify({from,to:[job.address],subject:digest?"FDE Mission · Your weekly progress":"FDE Mission · New placement update",text:(digest?digest+"\n\n":"")+"A new update is available in your placement inbox. Sign in to read it.\n"+site+"\n\nChange email preferences in Account and Alerts."})});
  await response.body?.cancel();
  return response.ok?"sent":response.status===429||response.status>=500?"retry":"failed"
 }
 if(!job.endpoint||!validEndpoint(job.endpoint))return "failed";
 const details=webpush.generateRequestDetails({endpoint:job.endpoint,keys:{p256dh:job.p256dh,auth:job.auth_key}},JSON.stringify({id:job.ticket}),{TTL:3600,vapidDetails:pair});
 const h=new Headers(details.headers as Record<string,string>);h.delete("content-length");h.delete("host");
 const response=await fetch(job.endpoint,{method:"POST",redirect:"error",headers:h,body:new Uint8Array(details.body!),signal:AbortSignal.timeout(9000)});
 await response.body?.cancel();
 return response.ok?"sent":[404,410].includes(response.status)?"expired":response.status===429||response.status>=500?"retry":"failed";
}
// Opt-in, static utility template. No placement or profile details go in message parameters.
const waToken=env("WHATSAPP_ACCESS_TOKEN"),sender=env("WHATSAPP_PHONE_NUMBER_ID"),template=env("WHATSAPP_TEMPLATE"),language=env("WHATSAPP_LANGUAGE")||"en_US",version=env("WHATSAPP_GRAPH_VERSION");
const whatsappReady=!!waToken&&/^\d+$/.test(sender)&&/^[a-z0-9_]+$/.test(template)&&/^v\d+\.\d+$/.test(version);
async function whatsapp(destination:string){
 if(!/^\d{7,15}$/.test(destination))return false;
 const res=await fetch("https://graph.facebook.com/"+version+"/"+sender+"/messages",{
  method:"POST",redirect:"error",signal:AbortSignal.timeout(8000),
  headers:{Authorization:"Bearer "+waToken,"Content-Type":"application/json"},
  body:JSON.stringify({messaging_product:"whatsapp",to:destination,type:"template",template:{name:template,language:{code:language}}})
 });
 const result=await res.json();return res.ok&&!!result.messages?.[0]?.id
}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{headers});
 if(req.method!=="POST")return reply({},405);
 const token=req.headers.get("x-delivery-secret");
 if(token!==null&&(token.length<32||token.length>1024))return reply({},403);
 const db=createClient(env("SUPABASE_URL"),env("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:false,autoRefreshToken:false}});
 const proof=token===null?null:await fingerprint(token);
 const check=await db.rpc("fde_worker_config",{proof,init_pair:null});
 if(check.error)return reply({error:"Worker configuration unavailable"},503);
 let cfg=check.data;
 if(token!==null&&cfg?.authorized!==true)return reply({},403);
 if(token!==null&&!configured&&!cfg.publicKey){
  const first=await db.rpc("fde_worker_config",{proof,init_pair:webpush.generateVAPIDKeys()});
  if(first.error||!first.data?.authorized)return reply({},503);
  cfg=first.data;
 }
 const pair:Signing=configured?signing:{subject:site.split("#")[0],publicKey:cfg?.publicKey,privateKey:cfg?.privateKey};
 const pushReady=token===null&&!configured?!!pair.publicKey:validSigning(pair);
 if(token===null)return reply({mailReady,pushReady,whatsappReady,publicKey:pushReady?pair.publicKey:null});
 const {data,error}=await db.rpc("delivery_claim",{mail_ready:mailReady,push_ready:pushReady});
 if(error)return reply({error:"Queue unavailable"},503);
 const work=await Promise.all((data as Job[]).map(async job=>{
  const digest=job.address?await db.rpc("pulse_digest",{ticket:job.ticket}):null;
  const outcome=await send(job,pair,typeof digest?.data==="string"?digest.data:null).catch(()=>"retry");
  const result=await db.rpc("delivery_finish",{ticket:job.ticket,attempt:job.attempt,outcome});
  return !result.error
 }));
 if(whatsappReady){
  const batch=await db.rpc("career_claim");
  if(batch.error)return reply({error:"WhatsApp queue unavailable"},503);
  const completed=await Promise.all((batch.data||[]).map(async(row:{ticket:string,destination:string})=>{
   const sent=await whatsapp(row.destination).catch(()=>false);
   const saved=await db.from("career_outbox").update({state:sent?"accepted":"failed"}).eq("broadcast",row.ticket);
   return !saved.error
  }));
  work.push(...completed)
 }
 const heartbeat=await db.rpc("fde_dispatch_tick",{p_claimed:work.length,p_finalized:work.filter(Boolean).length});
 if(heartbeat.error)console.warn("Install production-checks.sql to record notification worker activity");
 return reply({processed:work.length},work.every(Boolean)?200:503)
});
