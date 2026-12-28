import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg=window.FDE_SUPABASE||{};
const enabled=/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(cfg.url||"")&&!!cfg.publishableKey&&!String(cfg.publishableKey).includes("REPLACE_WITH");
const client=enabled?createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storage:window.localStorage}}):null;
let userId=null, timer=null, busy=false, queued=null, setupMissing=false;
const SYNC_KEYS=["skillAnalyzer","pathSteps","pathSkills","pathRoadmaps","pathSelectedRoadmap","pathRoadmapChecks","checks","counts","notes","start","readinessChecks","readinessTrackDone","readinessAttempts","readinessTasks","readinessNotes","readinessDays","readinessTrackEdits","customReadinessTracks","courseNotes","courseRenames","customCourses","customCourseNotes","theme","readinessReminders","studyEvents","revisionSchedule","generatedQuiz","quizResult","aiQuizAttempts","readinessMistakes","codingPractice","codingBookmarks","dailyPractice","companyPrep","codingMock","projectDemoChecks","driveApplications","driveRounds","interviewReview","personalRevision","eligibilityProfile","mockGoalResults","materialCollections","codingActivity","challengeDays","weeklyAIPlan","interviewReports","palette","displayFont","displaySize","dashboardLayout","learningGoals","placementSimulation","favouritePages"];
function syncPayload(source){
  const payload={_updatedAt:Number(source?._updatedAt)||0};
  for(const key of SYNC_KEYS)if(Object.prototype.hasOwnProperty.call(source||{},key))payload[key]=source[key];
  return payload;
}
function status(text,kind="local"){
  const el=document.getElementById("progress-sync-status");
  if(el){el.textContent=text;el.dataset.status=kind;el.title=text;}
}
function localState(){
  try{return JSON.parse(localStorage.getItem("fde27")||"{}")||{};}catch{return {};}
}
function writeLocal(payload){
  const merged={...localState(),...syncPayload(payload)};
  localStorage.setItem("fde27",JSON.stringify(merged));
  window.dispatchEvent(new CustomEvent("fde:progress-restored",{detail:merged}));
}
function isMissingTable(error){
  const text=String(error?.message||"")+" "+String(error?.code||"");
  return /user_progress|schema cache|relation .* does not exist|PGRST205/i.test(text);
}
async function syncNow(){
  if(!client||!userId||busy||setupMissing)return;
  const accountId=userId;
  busy=true;status("Syncing…","busy");
  try{
    const {data:remote,error}=await client.from("user_progress").select("payload,updated_at").eq("user_id",accountId).maybeSingle();
    if(error){if(isMissingTable(error)){setupMissing=true;status("Run progress sync SQL","setup");return;}throw error;}
    if(userId!==accountId)return;
    const local=syncPayload(localState());
    const remotePayload=remote?.payload&&typeof remote.payload==="object"?remote.payload:null;
    const localTime=Number(local._updatedAt)||0;
    const remoteTime=Number(remotePayload?._updatedAt)||Date.parse(remote?.updated_at||"")||0;
    if(remotePayload&&remoteTime>localTime){
      writeLocal({...remotePayload,_updatedAt:remoteTime});
      status("Synced across devices","synced");
    }else{
      const payload={...local,_updatedAt:localTime||Date.now()};
      const {error:saveError}=await client.from("user_progress").upsert(
        {user_id:accountId,payload,updated_at:new Date(payload._updatedAt).toISOString()},
        {onConflict:"user_id"}
      );
      if(saveError){if(isMissingTable(saveError)){setupMissing=true;status("Run progress sync SQL","setup");return;}throw saveError;}
      status("Synced across devices","synced");
    }
    // Store one progress-count snapshot per user/day for the admin trend chart.
    try{await client.rpc("record_my_progress_snapshot");}catch{}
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
  window.addEventListener("focus",syncNow);
  connectSession();
}else status("Saved on this device","local");
