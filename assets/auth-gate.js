/* FDE Mission 2027: full-site Supabase Auth visibility gate.
   The browser UI requires a verified Supabase account before any page is shown.
   This is NOT a substitute for Supabase Storage/Postgres RLS policies.
*/
import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import {startUserActivityTracking} from "./activity-tracker.js";
const cfg=window.FDE_SUPABASE||{};
const valid=/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(cfg.url||"") &&
  typeof cfg.publishableKey==="string" && cfg.publishableKey.length>10 && !cfg.publishableKey.includes("REPLACE_WITH");
const auth=valid?createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storage:window.localStorage}}):null;
const gate=document.getElementById("fde-auth-gate");
const ADMIN_EMAIL="salmonpamidi57@gmail.com";
async function recordActivity(eventType){if(!auth)return;try{await auth.rpc("log_my_auth_activity",{p_event_type:eventType});}catch(error){console.warn("Auth activity logging is unavailable until admin-dashboard.sql is applied.",error);}}
let mode="signin",message="",isError=false,pending=false,identity=null,sequence=0;
const escapeText=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const notice=(m,bad=false)=>{message=m;isError=bad;paint();};
async function loadUserAnnouncements(){
  if(!auth)return;
  try{
    const {data,error}=await auth.rpc("get_active_announcements");
    if(error||!data?.length)return;
    let wrap=document.getElementById("fde-announcements");
    if(!wrap){wrap=document.createElement("section");wrap.id="fde-announcements";wrap.className="fde-announcements";wrap.setAttribute("aria-label","Site announcements");document.body.prepend(wrap);}
    wrap.replaceChildren();
    data.forEach(item=>{
      const article=document.createElement("article");article.className="fde-announcement";
      const content=document.createElement("div");
      const heading=document.createElement("strong");heading.textContent=item.title||"Announcement";
      const body=document.createElement("p");body.textContent=item.body||"";
      content.append(heading,body);
      const button=document.createElement("button");
      button.type="button";button.className="fde-announcement-read";
      button.textContent=item.is_read?"Read":"Mark as read";
      button.disabled=Boolean(item.is_read);
      button.addEventListener("click",async()=>{
        button.disabled=true;button.textContent="Saving…";
        const {error:markError}=await auth.rpc("mark_announcement_read",{p_announcement_id:item.id});
        if(markError){button.disabled=false;button.textContent="Mark as read";return;}
        button.textContent="Read";article.classList.add("is-read");
      });
      article.append(content,button);wrap.append(article);
    });
  }catch(error){console.info("Announcements are unavailable until admin-dashboard.sql is applied.");}
}
const feedback=e=>{const t=String(e?.message||"Authentication request failed");if(/invalid login credentials/i.test(t))return "Incorrect email or password.";if(/email not confirmed/i.test(t))return "Confirm your email address before signing in.";if(/failed to fetch|network/i.test(t))return "Cannot connect to Supabase. Check your internet connection.";return t.slice(0,280);};
function block(){
  document.documentElement.classList.remove("fde-authenticated");
  identity=null;
  const navButton=document.getElementById("fde-global-signout");if(navButton)navButton.remove();
  const adminLink=document.getElementById("fde-admin-dashboard-link");if(adminLink)adminLink.remove();
  const identityEl=document.getElementById("fde-auth-identity");if(identityEl)identityEl.remove();
  paint();
}
function allow(user,isAdmin=false){
  if(!user){block();return;}
  identity=user;
  document.documentElement.classList.add("fde-authenticated");
  if(gate)gate.textContent="";
  const bar=document.querySelector(".header-actions")||document.querySelector("main header");
  if(bar){
    if(!document.getElementById("fde-auth-identity")){
      const label=document.createElement("span");
      label.className="fde-auth-identity";label.id="fde-auth-identity";label.title="Signed-in account";label.textContent=user.email||"Signed in";bar.appendChild(label);
    }else document.getElementById("fde-auth-identity").textContent=user.email||"Signed in";
    if(!document.getElementById("fde-global-signout")){
      const btn=document.createElement("button");btn.id="fde-global-signout";btn.className="fde-logout";
      btn.type="button";btn.textContent="↪ Sign out";btn.title="Sign out of the entire website";
      btn.addEventListener("click",async()=>{
        btn.disabled=true;
        try{await recordActivity("logout");const {error}=await auth.auth.signOut();if(error)throw error;sequence++;block();message="You have signed out.";paint();}
        catch(e){btn.disabled=false;window.alert("Could not sign out: "+feedback(e));}
      });
      bar.appendChild(btn);
    }
    if(isAdmin || String(user.email||"").toLowerCase()===ADMIN_EMAIL){
      if(!document.getElementById("fde-admin-dashboard-link")){
        const link=document.createElement("a");link.id="fde-admin-dashboard-link";link.className="fde-logout fde-admin-link";link.href="admin.html";link.textContent="Admin dashboard";link.title="View registered users and recent sign-in activity";bar.appendChild(link);
      }
    }else{const adminLink=document.getElementById("fde-admin-dashboard-link");if(adminLink)adminLink.remove();}
  }
}
function paint(){
  if(!gate||document.documentElement.classList.contains("fde-authenticated"))return;
  const missing=!auth;
  gate.innerHTML=`<section class="fde-auth-card" aria-label="FDE website login">
    <span class="fde-auth-mark" aria-hidden="true">F</span>
    <h1>${mode==="reset"?"Reset your password":mode==="update"?"Choose a new password":"FDE Mission 2027"}</h1>
    <p>${mode==="signin"?"Sign in with your Supabase account to access your dashboard, roadmap, DSA tracker, courses, materials and Local AI.":"Your learning workspace is protected by Supabase Authentication."}</p>
    ${message?`<div role="alert" class="fde-auth-notice ${isError?"error":""}">${escapeText(message)}</div>`:""}
    ${missing?`<div class="fde-auth-notice error">Supabase browser configuration is missing. Check the public project URL and publishable key in assets/supabase-config.js.</div>`:
      `<form id="fde-auth-form">
        ${mode==="update"?`<label>New password<span class="fde-password-field"><input id="fde-password-input" name="password" type="password" autocomplete="new-password" minlength="6" required placeholder="New password"><button type="button" class="fde-password-toggle" aria-label="Show password" aria-pressed="false" title="Show password">Show</button></span></label>`:
        `<label>Email address<input name="email" type="email" autocomplete="email" required placeholder="you@example.com"></label>
        ${mode==="signin"?`<label>Password<span class="fde-password-field"><input id="fde-password-input" name="password" type="password" autocomplete="current-password" required placeholder="Your password"><button type="button" class="fde-password-toggle" aria-label="Show password" aria-pressed="false" title="Show password">Show</button></span></label>`:""}`}
        <button id="fde-auth-submit" type="submit" class="fde-auth-submit" ${pending?"disabled":""}>${pending?"Working…":mode==="reset"?"Send password reset email":mode==="update"?"Set new password":"Sign in to my website"}</button>
       </form>
       <button id="fde-auth-switch" type="button" class="fde-auth-switch">${mode==="signin"?"Forgot password?":"← Back to sign in"}</button>`}
    <div class="fde-auth-badge">🔒 Private workspace · Supabase Authentication</div>
  </section>`;
  gate.querySelector("#fde-auth-form")?.addEventListener("submit",submit);
  gate.querySelector(".fde-password-toggle")?.addEventListener("click",e=>{
    const input=gate.querySelector("#fde-password-input");
    if(!input)return;
    const showing=input.type==="password";
    input.type=showing?"text":"password";
    e.currentTarget.textContent=showing?"Hide":"Show";
    e.currentTarget.setAttribute("aria-label",showing?"Hide password":"Show password");
    e.currentTarget.setAttribute("aria-pressed",String(showing));
    e.currentTarget.title=showing?"Hide password":"Show password";
    input.focus();
  });
  gate.querySelector("#fde-auth-switch")?.addEventListener("click",()=>{mode=mode==="signin"?"reset":"signin";message="";isError=false;paint()});
}
async function submit(e){
  e.preventDefault();if(!auth||pending)return;
  const f=e.currentTarget;
  const email=f.elements.email?.value?.trim()||"";
  const password=f.elements.password?.value||"";
  pending=true;message="";paint();
  try{
    if(mode==="reset"){
      const {error}=await auth.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
      if(error)throw error;
      mode="signin";notice("If the email is registered, a password reset link will arrive in your inbox.");
    }else if(mode==="update"){
      const {error}=await auth.auth.updateUser({password});
      if(error)throw error;
      mode="signin";notice("Password updated. You can now sign in.");
      await auth.auth.signOut();
    }else{
      const {data,error}=await auth.auth.signInWithPassword({email,password});
      if(error)throw error;
      if(!data?.user)throw new Error("The account could not be verified.");
      await recordActivity("login");
      // Validate user with Auth server instead of trusting client-side cached session.
      await verify();
    }
  }catch(ex){notice(feedback(ex),true);}
  finally{pending=false;paint();}
}
async function verify(){
  const id=++sequence;
  try{
    // Restore the cached session locally so a temporary network failure cannot
    // make a valid signed-in browser look logged out during reload.
    const {data,error}=await auth.auth.getSession();
    if(id!==sequence||mode==="update")return;
    if(error)throw error;
    const user=data?.session?.user;
    if(!user){block();return;}
    // Check website role and enabled status through a restricted Supabase RPC.
    let isAdmin=String(user.email||"").toLowerCase()===ADMIN_EMAIL;
    try{
      const {data:accessData,error:accessError}=await auth.rpc("get_my_account_access");
      if(accessError)throw accessError;
      const access=Array.isArray(accessData)?accessData[0]:accessData;
      if(access){
        if(!access.is_enabled){
          sequence++;await auth.auth.signOut();block();message="Website access for this account is disabled. Contact the administrator.";isError=true;paint();return;
        }
        isAdmin=Boolean(access.is_admin);
      }
    }catch(accessError){
      // Keep existing sign-in usable before the optional admin-dashboard SQL has been applied.
      console.warn("Admin access controls are unavailable; using the standard signed-in view.",accessError);
    }
    if(id!==sequence)return;
    allow(user,isAdmin);
    startUserActivityTracking(auth);
    loadUserAnnouncements();
  }catch(ex){
    if(id!==sequence)return;
    block();notice(feedback(ex),true);
  }
}
paint();
if(auth){
  auth.auth.onAuthStateChange((event)=>{
    if(event==="SIGNED_OUT"){sequence++;block();}
    else if(event==="PASSWORD_RECOVERY"){mode="update";sequence++;block();message="Enter a new password for your Supabase account.";paint();}
    else if((event==="SIGNED_IN"||event==="TOKEN_REFRESHED")&&mode!=="update")setTimeout(verify,0);
  });
  verify();
}else notice("Your Supabase project settings are missing.",true);
