import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const ADMIN_EMAIL="salmonpamidi57@gmail.com";
const cfg=window.FDE_SUPABASE||{};
const $=id=>document.getElementById(id);
const state=$("admin-state"),contentEl=$("admin-content");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const client=cfg.url&&cfg.publishableKey?createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,storage:window.localStorage}}):null;
function showError(message){state.hidden=false;state.className="admin-state error";state.textContent=message;contentEl.hidden=true}
function localDate(value){const d=new Date(value);return Number.isNaN(d.valueOf())?"—":new Intl.DateTimeFormat(undefined,{dateStyle:"medium",timeStyle:"short"}).format(d)}
async function loadDashboard(){
  $("refresh-activity").disabled=true;
  $("refresh-activity").textContent="Loading…";
  $("activity-error").hidden=true;
  try{
    const [countResult,activityResult]=await Promise.all([
      client.rpc("admin_user_count"),
      client.rpc("admin_recent_auth_activity",{p_limit:100})
    ]);
    if(countResult.error)throw countResult.error;
    if(activityResult.error)throw activityResult.error;
    const rows=activityResult.data||[];
    $("user-total").textContent=Number(countResult.data||0).toLocaleString();
    $("login-total").textContent=rows.filter(x=>x.event_type==="login").length.toLocaleString();
    $("logout-total").textContent=rows.filter(x=>x.event_type==="logout").length.toLocaleString();
    $("activity-rows").innerHTML=rows.map(row=>`<tr><td class="activity-user">${esc(row.user_email||"Unknown account")}</td><td><span class="event-pill ${row.event_type==="login"?"login":"logout"}">${row.event_type==="login"?"● Signed in":"↪ Signed out"}</span></td><td>${esc(localDate(row.occurred_at))}</td></tr>`).join("");
    $("activity-empty").hidden=rows.length>0;
    state.hidden=true;contentEl.hidden=false;
  }catch(error){
    const message=String(error?.message||"Could not load dashboard data.");
    $("activity-error").textContent=/function .* does not exist|schema cache/i.test(message)
      ?"Admin setup is not applied yet. Run supabase/admin-dashboard.sql in Supabase SQL Editor, then refresh this page."
      :"Could not load admin data: "+message;
    $("activity-error").hidden=false;
    state.hidden=true;contentEl.hidden=false;
    $("user-total").textContent="—";$("login-total").textContent="—";$("logout-total").textContent="—";
  }finally{$("refresh-activity").disabled=false;$("refresh-activity").textContent="↻ Refresh"}
}
async function start(){
  if(!client){showError("Supabase configuration is missing. Return to the website and check assets/supabase-config.js.");return}
  try{
    const {data,error}=await client.auth.getSession();
    if(error)throw error;
    const user=data.session?.user;
    if(!user){location.replace("./");return}
    if(String(user.email||"").toLowerCase()!==ADMIN_EMAIL){showError("Admin access is restricted to the configured administrator account.");return}
    $("admin-identity").textContent=user.email;
    $("admin-content").hidden=false;
    await loadDashboard();
  }catch(error){showError("Could not verify your session: "+String(error?.message||error))}
}
$("refresh-activity").addEventListener("click",loadDashboard);
$("admin-signout").addEventListener("click",async()=>{
  const button=$("admin-signout");button.disabled=true;
  try{await client.rpc("log_my_auth_activity",{event_type:"logout"});await client.auth.signOut();location.replace("./")}
  catch(error){button.disabled=false;window.alert("Could not sign out: "+String(error?.message||error))}
});
start();
