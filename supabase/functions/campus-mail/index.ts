import { createClient } from "npm:@supabase/supabase-js@2";

const headers = {
  "Access-Control-Allow-Origin": "https://salmon-99.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
function reply(value: unknown, status=200) {
  return new Response(JSON.stringify(value), {status,headers});
}
Deno.serve(async req=>{
  if(req.method==="OPTIONS")return new Response(null,{headers});
  if(req.method!=="POST")return reply({error:"POST required"},405);
  const url=Deno.env.get("SUPABASE_URL")!;
  const authorization=req.headers.get("Authorization")||"";
  const caller=createClient(url,Deno.env.get("SUPABASE_ANON_KEY")!,{
    global:{headers:{Authorization:authorization}},auth:{persistSession:false}
  });
  const {data:ready}=await caller.rpc("fde_session_ready");
  const {data:access}=await caller.rpc("get_my_account_access");
  const info=Array.isArray(access)?access[0]:access;
  if(ready!==true||info?.is_enabled!==true||info?.is_admin!==true)return reply({error:"Administrator required"},403);
  const input=await req.json().catch(()=>null);
  if(!input?.application)return reply({error:"Application required"},400);
  const {data:app}=await caller.from("campus_applications").select("*").eq("id",input.application).single();
  if(!app)return reply({error:"Unknown application"},404);
  const {data:drive}=await caller.from("placement_drives").select("*").eq("id",app.drive).single();
  if(!drive)return reply({error:"Unknown drive"},404);
  const service=createClient(url,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false}});
  const {data}=await service.auth.admin.getUserById(app.student);
  const recipient=data.user?.email;
  if(!recipient||!data.user?.email_confirmed_at)return reply({error:"Verified student email required"},400);
  let text="";
  if(input.kind==="Drive update"){
    text="Application deadline: "+drive.deadline+"\nEligibility: "+drive.eligibility+"\n"+drive.application_url;
  }else if(input.kind==="Selection result"&&app.published_at){
    text="Your published status: "+app.result;
  }else if(input.kind==="Exam reminder"&&app.result!=="Not selected"){
    const {data:exam}=await caller.from("campus_exams").select("title,starts_at,venue").eq("drive",app.drive)
      .eq("published",true).gt("starts_at",new Date().toISOString()).order("starts_at").limit(1).maybeSingle();
    if(exam)text=exam.title+" · "+new Date(exam.starts_at).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})+" IST\n"+exam.venue;
  }
  if(!text)return reply({error:"No corresponding published result or upcoming exam"},400);
  const subject=(input.kind+" · "+drive.company+" · "+drive.role).replace(/[\r\n]/g," ");
  const draft={recipient,subject,text};
  if(!input.confirm)return reply(draft);
  if(input.confirm.recipient!==recipient||input.confirm.subject!==subject||input.confirm.text!==text)
    return reply({error:"Preview changed"},409);
  const key=Deno.env.get("RESEND_API_KEY"),from=Deno.env.get("CAMPUS_FROM_EMAIL");
  if(!key||!from)return reply({error:"Configure sender and Resend"},503);
  const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(draft)));
  const idempotency=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,"0")).join("");
  const response=await fetch("https://api.resend.com/emails",{
    method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":idempotency},
    body:JSON.stringify({from,to:[recipient],subject,text})
  });
  if(!response.ok)return reply({error:"Provider rejected delivery"},502);
  await service.from("placement_audit").insert({actor:(await caller.auth.getUser()).data.user?.id,event:"Campus email "+input.kind,target:app.id});
  return reply({sent:true});
});
