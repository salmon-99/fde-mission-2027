import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg=window.FDE_SUPABASE||{};
const enabled=/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(cfg.url||"")&&!!cfg.publishableKey&&!String(cfg.publishableKey).includes("REPLACE_WITH");
const client=enabled?createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storage:window.localStorage}}):null;
let userId=null, timer=null, busy=false, queued=null, setupMissing=false;
function status(text,kind="local"){
  const el=document.getElementById("progress-sync-status");
  if(el){el.textContent=text;el.dataset.status=kind;el.title=text;}
}
function localState(){
  try{return JSON.parse(localStorage.getItem("fde27")||"{}")||{};}catch{return {};}
}
function writeLocal(payload){
  localStorage.setItem("fde27",JSON.stringify(payload));
  window.dispatchEvent(new CustomEvent("fde:progress-restored",{detail:payload}));
}
function isMissingTable(error){
  const text=String(error?.message||"")+" "+String(error?.code||"");
  return /user_progress|schema cache|relation .* does not exist|PGRST205/i.test(text);
}
async function syncNow(){
  if(!client||!userId||busy||setupMissing)return;
  busy=true;status("Syncing…","busy");
  try{
    const {data:remote,error}=await client.from("user_progress").select("payload,updated_at").eq("user_id",userId).maybeSingle();
    if(error){if(isMissingTable(error)){setupMissing=true;status("Run progress sync SQL","setup");return;}throw error;}
    const local=localState();
    const remotePayload=remote?.payload&&typeof remote.payload==="object"?remote.payload:null;
    const localTime=Number(local._updatedAt)||0;
    const remoteTime=Number(remotePayload?._updatedAt)||Date.parse(remote?.updated_at||"")||0;
    if(remotePayload&&remoteTime>localTime){
      writeLocal({...remotePayload,_updatedAt:remoteTime});
      status("Synced across devices","synced");
    }else{
      const payload={...local,_updatedAt:localTime||Date.now()};
      const {error:saveError}=await client.from("user_progress").upsert(
        {user_id:userId,payload,updated_at:new Date(payload._updatedAt).toISOString()},
        {onConflict:"user_id"}
      );
      if(saveError){if(isMissingTable(saveError)){setupMissing=true;status("Run progress sync SQL","setup");return;}throw saveError;}
      status("Synced across devices","synced");
    }
  }catch(error){
    status(isMissingTable(error)?"Run progress sync SQL":"Sync unavailable; saved on this device",isMissingTable(error)?"setup":"error");
  }finally{busy=false;if(queued){queued=null;syncNow();}}
}
function scheduleSync(payload){
  if(!userId||!client)return;
  queued=payload;
  clearTimeout(timer);
  timer=setTimeout(syncNow,900);
}
async function connectSession(){
  if(!client){status("Saved on this device","local");return;}
  try{
    const {data,error}=await client.auth.getSession();
    if(error)throw error;
    userId=data?.session?.user?.id||null;
    if(userId)await syncNow();else status("Saved on this device","local");
  }catch{status("Saved on this device","error");}
}
window.addEventListener("fde:progress-change",event=>scheduleSync(event.detail));
window.addEventListener("fde:progress-restored",()=>{if(userId)status("Synced across devices","synced");});
if(client){
  client.auth.onAuthStateChange((event,session)=>{
    if(event==="SIGNED_OUT"){userId=null;status("Saved on this device","local");}
    else if(session?.user?.id){userId=session.user.id;setTimeout(syncNow,0);}
  });
  connectSession();
}else status("Saved on this device","local");
