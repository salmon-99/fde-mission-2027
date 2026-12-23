import {createClient} from "https://esm.sh/@supabase/supabase-js@2";
const stamp=(v:number)=>new Date(v).toISOString().replace(/[-:]/g,"").slice(0,15)+"Z";
Deno.serve(async req=>{
 const secret=new URL(req.url).searchParams.get("key");
 if(req.method!=="GET"||!secret||!/^[a-f0-9-]{36}$/i.test(secret))return new Response(null,{status:404});
 const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false}});
 const {data,error}=await db.rpc("edu_feed",{secret});
 if(error||!Array.isArray(data))return new Response(null,{status:error?503:404});
 const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//FDE//Placement schedule//EN","X-WR-CALNAME:FDE Placement"];
 for(const e of data){
  const start=Date.parse(e.starts);
  lines.push("BEGIN:VEVENT","UID:"+e.id+"@fde-placement","DTSTAMP:"+stamp(Date.now()),"DTSTART:"+stamp(start),"DTEND:"+stamp(start+e.minutes*60000),"SUMMARY:"+e.label,"BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:Placement reminder","TRIGGER:-PT30M","END:VALARM","END:VEVENT");
 }
 lines.push("END:VCALENDAR");
 return new Response(lines.join("\r\n")+"\r\n",{headers:{"Content-Type":"text/calendar; charset=utf-8","Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"}});
});
