import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import {startUserActivityTracking} from "./activity-tracker.js";
const cfg=window.FDE_SUPABASE||{},$=id=>document.getElementById(id);
const client=cfg.url&&cfg.publishableKey?createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,storage:window.localStorage}}):null;
const state=$("admin-state"),contentEl=$("admin-content");
let users=[],activity=[],trends=[],growth=[],progressRows=[],securityAlerts=[],inactiveUsers=[],overdueTasks=[],announcements=[],announcementReadCounts={},activityHasMore=false;
const PAGE_SIZE=100;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dateFmt=(value,options={dateStyle:"medium"})=>{const d=new Date(value);return Number.isNaN(d.valueOf())?"—":new Intl.DateTimeFormat(undefined,options).format(d)};
function showError(message){state.hidden=false;state.className="admin-state error";state.textContent=message;contentEl.hidden=true}
function errorText(error){const m=String(error?.message||"Could not load admin data.");if(/admin-create-user|failed to send a request|404/i.test(m))return "User invitations need the admin-create-user Edge Function deployed. Follow the Edge Function steps in SUPABASE_SETUP.md.";return /function .* does not exist|schema cache/i.test(m)?"Admin setup is not applied yet. Run the latest supabase/admin-dashboard.sql in Supabase SQL Editor, then refresh this page.":m}
function renderUsers(){
 const query=$("user-search").value.trim().toLowerCase(),role=$("user-role-filter").value,status=$("user-status-filter").value,invite=$("user-invite-filter").value;
 const rows=users.filter(u=>(!query||String(u.user_email).toLowerCase().includes(query))&&(role==="all"||u.app_role===role)&&(status==="all"||(status==="enabled"&&u.is_enabled)||(status==="disabled"&&!u.is_enabled))&&(invite==="all"||u.invite_status===invite));
 $("user-count-label").textContent=rows.length+" of "+users.length+" accounts";
 $("user-rows").innerHTML=rows.map(u=>{
  const primary=String(u.user_email).toLowerCase()==="salmonpamidi57@gmail.com";
  const invite=String(u.invite_status||"Unconfirmed"),inviteClass=invite.toLowerCase();
  return '<tr><td class="activity-user">'+esc(u.user_email||"Unknown account")+(primary?' <span class="role-pill admin">Primary admin</span>':"")+'</td><td>'+esc(dateFmt(u.created_at))+'</td><td>'+esc(u.last_sign_in_at?dateFmt(u.last_sign_in_at,{dateStyle:"medium",timeStyle:"short"}):"Never")+'</td><td><span class="invite-pill '+inviteClass+'">'+esc(invite)+(invite==="Expired"?" (7+ days)":"")+'</span></td><td><span class="role-pill '+(u.app_role==="admin"?"admin":"student")+'">'+(u.app_role==="admin"?"Admin":"Student")+'</span></td><td><span class="access-pill '+(u.is_enabled?"enabled":"disabled")+'">'+(u.is_enabled?"Enabled":"Disabled")+'</span></td><td><div class="user-controls"><select aria-label="Account role" data-role-for="'+esc(u.user_id)+'" '+(primary?"disabled":"")+'><option value="student" '+(u.app_role==="student"?"selected":"")+'>Student</option><option value="admin" '+(u.app_role==="admin"?"selected":"")+'>Admin</option></select><label title="Enable website access"><input class="user-enabled" type="checkbox" data-enabled-for="'+esc(u.user_id)+'" '+(u.is_enabled?"checked":"")+' '+(primary?"disabled":"")+'> Access</label><button class="save-user" data-save-user="'+esc(u.user_id)+'" '+(primary?"disabled":"")+'>Save</button></div></td></tr>';
 }).join("");
 $("users-empty").hidden=rows.length>0;
 $("user-rows").querySelectorAll("[data-save-user]").forEach(button=>button.addEventListener("click",saveUser));
}

async function saveUser(event){
 const button=event.currentTarget,id=button.dataset.saveUser;
 const role=$("user-rows").querySelector('[data-role-for="'+CSS.escape(id)+'"]'),enabled=$("user-rows").querySelector('[data-enabled-for="'+CSS.escape(id)+'"]');
 button.disabled=true;button.textContent="Saving…";
 try{
  const {error}=await client.rpc("admin_set_user_controls",{p_user_id:id,p_app_role:role.value,p_is_enabled:enabled.checked});
  if(error)throw error;
  await loadDashboard();
 }catch(error){window.alert("Could not save account controls: "+errorText(error));button.disabled=false;button.textContent="Save"}
}
function renderProgress(){
 const q=$("progress-search").value.trim().toLowerCase();
 const rows=progressRows.filter(row=>!q||String(row.user_email||"").toLowerCase().includes(q));
 $("progress-rows").innerHTML=rows.map(row=>'<tr><td class="activity-user">'+esc(row.user_email||"Unknown account")+'</td><td>'+Number(row.completed_items||0).toLocaleString()+'</td><td>'+Number(row.total_items||0).toLocaleString()+'</td><td><div class="progress-bar" title="'+Number(row.progress_percent||0)+'%"><span style="width:'+Math.max(0,Math.min(100,Number(row.progress_percent||0)))+'%"></span></div><small>'+Number(row.progress_percent||0)+'%</small></td><td>'+esc(row.updated_at?dateFmt(row.updated_at,{dateStyle:"medium",timeStyle:"short"}):"No synced data")+'</td><td><button class="save-user" data-progress-trend="'+esc(row.user_email||"")+'">View trend</button></td></tr>').join("");
 $("progress-empty").hidden=rows.length>0;
 $("progress-rows").querySelectorAll("[data-progress-trend]").forEach(button=>button.addEventListener("click",loadProgressTrend));
}
async function loadProgressTrend(event){
 const email=event.currentTarget.dataset.progressTrend;
 $("progress-trend-title").textContent="Progress trend — "+email;
 $("progress-trend-panel").hidden=false;$("progress-trend-chart").textContent="Loading…";
 try{
  const {data,error}=await client.rpc("admin_user_progress_trend",{p_user_email:email,p_days:30});
  if(error)throw error;
  if(!data?.length){$("progress-trend-chart").textContent="No daily snapshots yet. The trend starts after progress sync runs.";return}
  renderChart("progress-trend-chart",data,"progress_percent",null);
 }catch(error){$("progress-trend-chart").textContent="Could not load trend: "+errorText(error)}
}

function exportProgress(){
 const lines=[["Email","Completed items","Total items","Progress percent","Last synced"],...progressRows.map(r=>[r.user_email,r.completed_items,r.total_items,r.progress_percent,r.updated_at?dateFmt(r.updated_at,{dateStyle:"short",timeStyle:"medium"}):""])];
 const csv=lines.map(row=>row.map(value=>'"'+String(value??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");
 const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download="fde-user-progress-report.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function renderSecurity(){
 $("security-count").textContent=securityAlerts.length+" flagged";
 $("security-rows").innerHTML=securityAlerts.map(row=>'<tr><td class="activity-user">'+esc(row.user_email||"Unknown account")+'</td><td><span class="alert-pill">'+esc(row.alert_type)+'</span></td><td>'+esc(row.details)+'</td><td>'+esc(dateFmt(row.occurred_at,{dateStyle:"medium",timeStyle:"short"}))+'</td></tr>').join("");
 $("security-empty").hidden=securityAlerts.length>0;
}
function renderInactive(){
 $("inactive-rows").innerHTML=inactiveUsers.map(row=>'<tr><td class="activity-user">'+esc(row.user_email||"Unknown account")+'</td><td>'+esc(row.last_sign_in_at?dateFmt(row.last_sign_in_at,{dateStyle:"medium",timeStyle:"short"}):"Never")+'</td><td>'+esc(row.progress_updated_at?dateFmt(row.progress_updated_at,{dateStyle:"medium",timeStyle:"short"}):"No synced progress")+'</td><td>'+Number(row.inactive_days||0)+'</td></tr>').join("");
 $("inactive-empty").hidden=inactiveUsers.length>0;
}
async function loadInactive(){
 $("inactive-error").hidden=true;
 try{const {data,error}=await client.rpc("admin_inactive_users",{p_days:Number($("inactive-days").value)});if(error)throw error;inactiveUsers=data||[];renderInactive()}
 catch(error){$("inactive-error").textContent="Could not load inactive users: "+errorText(error);$("inactive-error").hidden=false}
}
function filteredActivity(){
 const type=$("activity-type").value,range=$("activity-range").value,query=$("activity-user-search").value.trim().toLowerCase(),cutoff=range==="all"?0:Date.now()-Number(range)*86400000;
 return activity.filter(row=>(type==="all"||row.event_type===type)&&(!query||String(row.user_email||"").toLowerCase().includes(query))&&new Date(row.occurred_at).getTime()>=cutoff);
}
function renderActivity(){
 const rows=filteredActivity(),names={login:"● Signed in",logout:"↪ Signed out",page_view:"Page viewed",click:"Clicked",form_submit:"Submitted",toggle:"Changed setting",selection:"Changed selection"};
 $("activity-rows").innerHTML=rows.map(row=>'<tr><td class="activity-user">'+esc(row.user_email||"Unknown account")+'</td><td><span class="event-pill '+(row.event_type==="login"?"login":row.event_type==="logout"?"logout":"other")+'">'+esc(names[row.event_type]||row.event_type)+'</span></td><td>'+esc(row.page_name||"—")+'</td><td>'+esc(row.action_label||"—")+'</td><td>'+esc(dateFmt(row.occurred_at,{dateStyle:"medium",timeStyle:"short"}))+'</td></tr>').join("");
 $("activity-empty").hidden=rows.length>0;
 $("activity-loaded").textContent="Loaded "+activity.length+" events";
 $("load-older-activity").hidden=!activityHasMore;
 $("load-older-activity").disabled=false;
}
async function loadOlderActivity(){
 const button=$("load-older-activity");button.disabled=true;button.textContent="Loading…";
 try{
  const {data,error}=await client.rpc("admin_recent_user_activity",{p_limit:PAGE_SIZE,p_offset:activity.length});
  if(error)throw error;
  const older=data||[];activity=activity.concat(older);activityHasMore=older.length===PAGE_SIZE;renderActivity();
 }catch(error){window.alert("Could not load older activity: "+errorText(error));button.disabled=false}
 finally{button.textContent="Load older activity"}
}
function renderChart(targetId,series,primaryKey,secondaryKey){
 const el=$(targetId),values=series.flatMap(x=>[Number(x[primaryKey]||0),...(secondaryKey?[Number(x[secondaryKey]||0)]:[])]),max=Math.max(1,...values);
 el.innerHTML=series.map(day=>{
  const a=Number(day[primaryKey]||0),b=secondaryKey?Number(day[secondaryKey]||0):0;
  const h1=Math.max(a?3:1,Math.round(a/max*100)),h2=Math.max(b?3:1,Math.round(b/max*100));
  const label=dateFmt(day.day,{month:"short",day:"numeric"}),tip=label+": "+a+" "+primaryKey+(secondaryKey?", "+b+" "+secondaryKey:"");
  return '<div class="bar-day" title="'+esc(tip)+'"><div class="bar-stack"><span class="bar '+(secondaryKey?"":"growth")+'" style="height:'+h1+'%"></span>'+(secondaryKey?'<span class="bar out" style="height:'+h2+'%"></span>':"")+'</div><em>'+esc(label)+'</em></div>';
 }).join("");
}
function exportActivity(){
 const rows=filteredActivity(),lines=[["Email","Activity","Page","Action","Timestamp (local)"],...rows.map(r=>[r.user_email,r.event_type,r.page_name,r.action_label,dateFmt(r.occurred_at,{dateStyle:"short",timeStyle:"medium"})])];
 const csv=lines.map(row=>row.map(value=>'"'+String(value??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");
 const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download="fde-user-activity.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function renderOverdue(){
 $("overdue-rows").innerHTML=overdueTasks.map(row=>'<tr><td class="activity-user">'+esc(row.user_email||"Unknown account")+'</td><td>'+Number(row.overdue_items||0)+'</td><td>'+esc(row.oldest_due_date||"—")+'</td></tr>').join("");
 $("overdue-empty").hidden=overdueTasks.length>0;
}
async function loadOverdue(){
 $("overdue-error").hidden=true;
 try{const {data,error}=await client.rpc("admin_overdue_daily_tasks",{p_days:Number($("overdue-days").value)});if(error)throw error;overdueTasks=data||[];renderOverdue()}
 catch(error){$("overdue-error").textContent="Could not load overdue items: "+errorText(error);$("overdue-error").hidden=false}
}
function renderAnnouncements(){
 $("announcement-rows").innerHTML=announcements.map(a=>'<article class="announcement-item"><div><h3>'+esc(a.title)+' <span class="access-pill '+(a.is_active?"enabled":"disabled")+'">'+(a.is_active?"Published":"Draft")+'</span><span class="announcement-read-count">'+Number(announcementReadCounts[a.id]||0)+' readers</span></h3><p>'+esc(a.body)+'</p><small>'+esc(dateFmt(a.created_at,{dateStyle:"medium",timeStyle:"short"}))+'</small></div><div class="announcement-controls"><button data-edit-announcement="'+a.id+'">Edit</button><button data-toggle-announcement="'+a.id+'">'+(a.is_active?"Unpublish":"Publish")+'</button><button class="delete" data-delete-announcement="'+a.id+'">Delete</button></div></article>').join("");
 $("announcement-empty").hidden=announcements.length>0;
 $("announcement-rows").querySelectorAll("[data-edit-announcement]").forEach(b=>b.addEventListener("click",editAnnouncement));
 $("announcement-rows").querySelectorAll("[data-toggle-announcement]").forEach(b=>b.addEventListener("click",toggleAnnouncement));
 $("announcement-rows").querySelectorAll("[data-delete-announcement]").forEach(b=>b.addEventListener("click",deleteAnnouncement));
}

async function saveAnnouncement(id,title,body,isActive){
 const {error}=await client.rpc("admin_save_announcement",{p_id:id,p_title:title,p_body:body,p_is_active:isActive});
 if(error)throw error;
 const result=await client.rpc("admin_list_announcements");if(result.error)throw result.error;
 announcements=result.data||[];renderAnnouncements();
}
async function editAnnouncement(event){
 const id=Number(event.currentTarget.dataset.editAnnouncement),item=announcements.find(a=>Number(a.id)===id);if(!item)return;
 const title=window.prompt("Announcement title:",item.title);if(title===null)return;
 const body=window.prompt("Announcement message:",item.body);if(body===null)return;
 try{await saveAnnouncement(id,title,body,item.is_active)}catch(error){window.alert("Could not update announcement: "+errorText(error))}
}
async function toggleAnnouncement(event){
 const id=Number(event.currentTarget.dataset.toggleAnnouncement),item=announcements.find(a=>Number(a.id)===id);if(!item)return;
 try{await saveAnnouncement(id,item.title,item.body,!item.is_active)}catch(error){window.alert("Could not update announcement: "+errorText(error))}
}
async function deleteAnnouncement(event){
 const id=Number(event.currentTarget.dataset.deleteAnnouncement);
 if(!window.confirm("Delete this announcement?"))return;
 try{
  const {error}=await client.rpc("admin_delete_announcement",{p_id:id});if(error)throw error;
  announcements=announcements.filter(a=>Number(a.id)!==id);renderAnnouncements();
 }catch(error){window.alert("Could not delete announcement: "+errorText(error))}
}
async function loadDashboard(){
 $("refresh-activity").disabled=true;$("refresh-activity").textContent="Loading…";$("activity-error").hidden=true;
 try{
  const [countR,usersR,activityR,trendsR,growthR,progressR,securityR,announcementsR,readCountsR,inactiveR,overdueR]=await Promise.all([
   client.rpc("admin_user_count"),client.rpc("admin_list_users"),client.rpc("admin_recent_user_activity",{p_limit:PAGE_SIZE,p_offset:0}),
   client.rpc("admin_auth_activity_trends",{p_days:30}),client.rpc("admin_user_growth",{p_days:30}),
   client.rpc("admin_user_progress_overview"),client.rpc("admin_security_alerts",{p_days:7}),client.rpc("admin_list_announcements"),
   client.rpc("admin_announcement_read_counts"),client.rpc("admin_inactive_users",{p_days:Number($("inactive-days").value)}),client.rpc("admin_overdue_daily_tasks",{p_days:Number($("overdue-days").value)})
  ]);
  for(const r of [countR,usersR,activityR,trendsR,growthR,progressR,securityR,announcementsR,readCountsR,inactiveR,overdueR])if(r.error)throw r.error;
  users=usersR.data||[];activity=activityR.data||[];trends=trendsR.data||[];growth=growthR.data||[];
  progressRows=progressR.data||[];securityAlerts=securityR.data||[];announcements=announcementsR.data||[];inactiveUsers=inactiveR.data||[];overdueTasks=overdueR.data||[];
  announcementReadCounts=Object.fromEntries((readCountsR.data||[]).map(row=>[row.announcement_id,row.readers]));
  activityHasMore=activity.length===PAGE_SIZE;
  $("user-total").textContent=Number(countR.data||0).toLocaleString();
  const sevenAgo=Date.now()-7*86400000;
  $("active-total").textContent=users.filter(u=>u.last_sign_in_at&&new Date(u.last_sign_in_at).getTime()>=sevenAgo).length.toLocaleString();
  $("weekly-logins").textContent=trends.slice(-7).reduce((sum,x)=>sum+Number(x.logins||0),0).toLocaleString();
  renderUsers();renderActivity();renderProgress();renderSecurity();renderInactive();renderOverdue();renderAnnouncements();
  renderChart("activity-chart",trends,"logins","logouts");renderChart("growth-chart",growth,"new_users",null);
  state.hidden=true;contentEl.hidden=false;
 }catch(error){
  $("activity-error").textContent=errorText(error);$("activity-error").hidden=false;
  state.hidden=true;contentEl.hidden=false;
  for(const id of ["user-total","active-total","weekly-logins"])$(id).textContent="—";
 }finally{$("refresh-activity").disabled=false;$("refresh-activity").textContent="↻ Refresh"}
}
let adminId=null;
function leaveDashboard(){
 contentEl.hidden=true;
 $("admin-identity").textContent="";
 location.replace("./");
}
if(client)client.auth.onAuthStateChange((event,session)=>{
 if(event==="SIGNED_OUT" || (adminId && session?.user?.id!==adminId))leaveDashboard();
});
window.addEventListener("pageshow",e=>{if(e.persisted){contentEl.hidden=true;location.reload()}});
async function start(){
 if(!client){showError("Supabase configuration is missing. Return to the website and check assets/supabase-config.js.");return}
 try{
  const {data,error}=await client.auth.getSession();if(error)throw error;
  const user=data.session?.user;if(!user){location.replace("./");return}
  adminId=user.id;
  const assurance=await client.auth.mfa.getAuthenticatorAssuranceLevel();
  if(assurance.error||assurance.data.nextLevel==="aal2"&&assurance.data.currentLevel!=="aal2"){location.replace("./");return}
  const ready=await client.rpc("fde_session_ready");if(ready.error)throw ready.error;
  if(!ready.data){location.replace("./");return}
  const access=await client.rpc("get_my_account_access");if(access.error)throw access.error;
  const info=Array.isArray(access.data)?access.data[0]:access.data;
  if(info?.is_admin!==true||info.is_enabled!==true){showError("Admin access is restricted to accounts assigned the Admin role.");return}
  $("admin-identity").textContent=user.email||"Administrator";
  startUserActivityTracking(client);
  contentEl.hidden=false;await loadDashboard();
 }catch(error){showError(errorText(error))}
}
$("user-search").addEventListener("input",renderUsers);
$("user-role-filter").addEventListener("change",renderUsers);
$("user-status-filter").addEventListener("change",renderUsers);
$("user-invite-filter").addEventListener("change",renderUsers);
$("progress-search").addEventListener("input",renderProgress);
$("close-progress-trend").addEventListener("click",()=>{$("progress-trend-panel").hidden=true});
$("inactive-days").addEventListener("change",loadInactive);
$("overdue-days").addEventListener("change",loadOverdue);
$("activity-type").addEventListener("change",renderActivity);
$("activity-user-search").addEventListener("input",renderActivity);
$("activity-range").addEventListener("change",renderActivity);
$("export-activity").addEventListener("click",exportActivity);
$("export-progress").addEventListener("click",exportProgress);
$("print-report").addEventListener("click",()=>window.print());
$("refresh-activity").addEventListener("click",loadDashboard);
$("load-older-activity").addEventListener("click",loadOlderActivity);
$("announcement-form").addEventListener("submit",async event=>{
 event.preventDefault();
 const form=event.currentTarget,button=form.querySelector('button[type="submit"]');button.disabled=true;button.textContent="Posting…";
 try{
  await saveAnnouncement(null,$("announcement-title").value,$("announcement-body").value,$("announcement-active").checked);
  form.reset();$("announcement-active").checked=true;
 }catch(error){$("announcement-error").textContent="Could not save announcement: "+errorText(error);$("announcement-error").hidden=false}
 finally{button.disabled=false;button.textContent="Post announcement"}
});
$("add-user-form").addEventListener("submit",async event=>{
 event.preventDefault();
 const form=event.currentTarget,button=$("add-user-submit"),message=$("add-user-message");
 message.textContent="";message.className="empty-state";
 button.disabled=true;button.textContent="Sending invite…";
 try{
  const {data,error}=await client.functions.invoke("admin-create-user",{body:{
   name:$("new-user-name").value.trim(),
   email:$("new-user-email").value.trim(),
   role:$("new-user-role").value
  }});
  if(error)throw error;
  if(data?.error)throw new Error(data.error);
  message.textContent="Invitation sent to "+(data?.email||$("new-user-email").value.trim())+".";
  message.className="empty-state success";
  form.reset();$("new-user-role").value="student";
  await loadDashboard();
 }catch(error){
  message.textContent="Could not add user: "+String(error?.message||error);
  message.className="empty-state error";
 }finally{button.disabled=false;button.textContent="Send invite"}
});
$("admin-signout").addEventListener("click",async()=>{
 const button=$("admin-signout");button.disabled=true;
 try{await client.rpc("log_my_auth_activity",{p_event_type:"logout"});const {error}=await client.auth.signOut();if(error)throw error;leaveDashboard()}
 catch(error){button.disabled=false;window.alert("Could not sign out: "+String(error?.message||error))}
});
start();
