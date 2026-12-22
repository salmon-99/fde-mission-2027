import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import {startUserActivityTracking} from "./activity-tracker.js";
const cfg=window.FDE_SUPABASE||{},$=id=>document.getElementById(id);
const client=cfg.url&&cfg.publishableKey?createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,storage:window.localStorage}}):null;
const state=$("admin-state"),contentEl=$("admin-content");
let users=[],activity=[],trends=[],growth=[];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dateFmt=(value,options={dateStyle:"medium"})=>{const d=new Date(value);return Number.isNaN(d.valueOf())?"—":new Intl.DateTimeFormat(undefined,options).format(d)};
function showError(message){state.hidden=false;state.className="admin-state error";state.textContent=message;contentEl.hidden=true}
function errorText(error){const m=String(error?.message||"Could not load admin data.");return /function .* does not exist|schema cache/i.test(m)?"Admin setup is not applied yet. Run supabase/admin-dashboard.sql in Supabase SQL Editor, then refresh this page.":m}
function renderUsers(){
 const query=$("user-search").value.trim().toLowerCase(),role=$("user-role-filter").value,status=$("user-status-filter").value;
 const rows=users.filter(u=>(!query||String(u.user_email).toLowerCase().includes(query))&&(role==="all"||u.app_role===role)&&(status==="all"||(status==="enabled"&&u.is_enabled)||(status==="disabled"&&!u.is_enabled)));
 $("user-count-label").textContent=rows.length+" of "+users.length+" accounts";
 $("user-rows").innerHTML=rows.map(u=>{
  const primary=String(u.user_email).toLowerCase()==="salmonpamidi57@gmail.com";
  return '<tr><td class="activity-user">'+esc(u.user_email||"Unknown account")+(primary?' <span class="role-pill admin">Primary admin</span>':"")+'</td><td>'+esc(dateFmt(u.created_at))+'</td><td>'+esc(u.last_sign_in_at?dateFmt(u.last_sign_in_at,{dateStyle:"medium",timeStyle:"short"}):"Never")+'</td><td><span class="role-pill '+(u.app_role==="admin"?"admin":"student")+'">'+(u.app_role==="admin"?"Admin":"Student")+'</span></td><td><span class="access-pill '+(u.is_enabled?"enabled":"disabled")+'">'+(u.is_enabled?"Enabled":"Disabled")+'</span></td><td><div class="user-controls"><select aria-label="Account role" data-role-for="'+esc(u.user_id)+'" '+(primary?"disabled":"")+'><option value="student" '+(u.app_role==="student"?"selected":"")+'>Student</option><option value="admin" '+(u.app_role==="admin"?"selected":"")+'>Admin</option></select><label title="Enable website access"><input class="user-enabled" type="checkbox" data-enabled-for="'+esc(u.user_id)+'" '+(u.is_enabled?"checked":"")+' '+(primary?"disabled":"")+'> Access</label><button class="save-user" data-save-user="'+esc(u.user_id)+'" '+(primary?"disabled":"")+'>Save</button></div></td></tr>';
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
function filteredActivity(){
 const type=$("activity-type").value,range=$("activity-range").value,query=$("activity-user-search").value.trim().toLowerCase(),cutoff=range==="all"?0:Date.now()-Number(range)*86400000;
 return activity.filter(row=>(type==="all"||row.event_type===type)&&(!query||String(row.user_email||"").toLowerCase().includes(query))&&new Date(row.occurred_at).getTime()>=cutoff);
}
function renderActivity(){
 const rows=filteredActivity();
 const names={login:"● Signed in",logout:"↪ Signed out",page_view:"Page viewed",click:"Clicked",form_submit:"Submitted",toggle:"Changed setting",selection:"Changed selection"};
 $("activity-rows").innerHTML=rows.map(row=>'<tr><td class="activity-user">'+esc(row.user_email||"Unknown account")+'</td><td><span class="event-pill '+(row.event_type==="login"?"login":row.event_type==="logout"?"logout":"other")+'">'+esc(names[row.event_type]||row.event_type)+'</span></td><td>'+esc(row.page_name||"—")+'</td><td>'+esc(row.action_label||"—")+'</td><td>'+esc(dateFmt(row.occurred_at,{dateStyle:"medium",timeStyle:"short"}))+'</td></tr>').join("");
 $("activity-empty").hidden=rows.length>0;
}
function renderChart(targetId,series,primaryKey,secondaryKey){
 const el=$(targetId),values=series.flatMap(x=>[Number(x[primaryKey]||0),...(secondaryKey?[Number(x[secondaryKey]||0)]:[])]),max=Math.max(1,...values);
 el.innerHTML=series.map(day=>{
  const a=Number(day[primaryKey]||0),b=secondaryKey?Number(day[secondaryKey]||0):0;
  const h1=Math.max(a?3:1,Math.round(a/max*100)),h2=Math.max(b?3:1,Math.round(b/max*100));
  const label=dateFmt(day.day,{month:"short",day:"numeric"});
  const tip=label+": "+a+" "+primaryKey+(secondaryKey?", "+b+" "+secondaryKey:"");
  return '<div class="bar-day" title="'+esc(tip)+'"><div class="bar-stack"><span class="bar '+(secondaryKey?"":"growth")+'" style="height:'+h1+'%"></span>'+(secondaryKey?'<span class="bar out" style="height:'+h2+'%"></span>':"")+'</div><em>'+esc(label)+'</em></div>';
 }).join("");
}
function exportCsv(){
 const rows=filteredActivity(),lines=[["Email","Activity","Page","Action","Timestamp (local)"],...rows.map(r=>[r.user_email,r.event_type,r.page_name,r.action_label,dateFmt(r.occurred_at,{dateStyle:"short",timeStyle:"medium"})])];
 const csv=lines.map(row=>row.map(value=>'"'+String(value??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");
 const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"});
 const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="fde-user-activity.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function loadDashboard(){
 $("refresh-activity").disabled=true;$("refresh-activity").textContent="Loading…";$("activity-error").hidden=true;
 try{
  const [countR,usersR,activityR,trendsR,growthR]=await Promise.all([
   client.rpc("admin_user_count"),client.rpc("admin_list_users"),client.rpc("admin_recent_user_activity",{p_limit:1000}),
   client.rpc("admin_auth_activity_trends",{p_days:30}),client.rpc("admin_user_growth",{p_days:30})
  ]);
  for(const r of [countR,usersR,activityR,trendsR,growthR])if(r.error)throw r.error;
  users=usersR.data||[];activity=activityR.data||[];trends=trendsR.data||[];growth=growthR.data||[];
  $("user-total").textContent=Number(countR.data||0).toLocaleString();
  const sevenAgo=Date.now()-7*86400000;
  $("active-total").textContent=users.filter(u=>u.last_sign_in_at&&new Date(u.last_sign_in_at).getTime()>=sevenAgo).length.toLocaleString();
  $("weekly-logins").textContent=trends.slice(-7).reduce((sum,x)=>sum+Number(x.logins||0),0).toLocaleString();
  renderUsers();renderActivity();renderChart("activity-chart",trends,"logins","logouts");renderChart("growth-chart",growth,"new_users",null);
  state.hidden=true;contentEl.hidden=false;
 }catch(error){
  $("activity-error").textContent=errorText(error);$("activity-error").hidden=false;
  state.hidden=true;contentEl.hidden=false;
  for(const id of ["user-total","active-total","weekly-logins"])$(id).textContent="—";
 }finally{$("refresh-activity").disabled=false;$("refresh-activity").textContent="↻ Refresh"}
}
async function start(){
 if(!client){showError("Supabase configuration is missing. Return to the website and check assets/supabase-config.js.");return}
 try{
  const {data,error}=await client.auth.getSession();if(error)throw error;
  const user=data.session?.user;if(!user){location.replace("./");return}
  const access=await client.rpc("get_my_account_access");if(access.error)throw access.error;
  const info=Array.isArray(access.data)?access.data[0]:access.data;
  if(!info?.is_admin){showError("Admin access is restricted to accounts assigned the Admin role.");return}
  $("admin-identity").textContent=user.email||"Administrator";
  startUserActivityTracking(client);
  contentEl.hidden=false;await loadDashboard();
 }catch(error){showError(errorText(error))}
}
$("user-search").addEventListener("input",renderUsers);
$("user-role-filter").addEventListener("change",renderUsers);
$("user-status-filter").addEventListener("change",renderUsers);
$("activity-type").addEventListener("change",renderActivity);
$("activity-user-search").addEventListener("input",renderActivity);
$("activity-range").addEventListener("change",renderActivity);
$("export-activity").addEventListener("click",exportCsv);
$("refresh-activity").addEventListener("click",loadDashboard);
$("admin-signout").addEventListener("click",async()=>{
 const button=$("admin-signout");button.disabled=true;
 try{await client.rpc("log_my_auth_activity",{p_event_type:"logout"});await client.auth.signOut();location.replace("./")}
 catch(error){button.disabled=false;window.alert("Could not sign out: "+String(error?.message||error))}
});
start();
