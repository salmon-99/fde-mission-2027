import {strength} from "./launch.js";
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

async function recordActivity(eventType){if(!auth)return;try{await auth.rpc("log_my_auth_activity",{p_event_type:eventType});}catch(error){console.warn("Auth activity logging is unavailable until admin-dashboard.sql is applied.",error);}}
let mfaFactor=null,recordLogin=false;
let mode="signin",message="",isError=false,pending=false,identity=null,sequence=0;
const escapeText=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const notice=(m,bad=false)=>{message=m;isError=bad;paint();};
async function loadUserAnnouncements(){
  const owner=identity?.id;
  if(!auth)return;
  try{
    const {data,error}=await auth.rpc("get_active_announcements");
    if(error||!data?.length||!owner||owner!==identity?.id)return;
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
  document.getElementById("fde-announcements")?.remove();
  const navButton=document.getElementById("fde-global-signout");if(navButton)navButton.remove();
  const adminLink=document.getElementById("fde-admin-dashboard-link");if(adminLink)adminLink.remove();
  const identityEl=document.getElementById("fde-auth-identity");if(identityEl)identityEl.remove();
  paint();
}
function allow(user,isAdmin=false){
  if(!user){block();return;}
  if(identity?.id!==user.id)document.getElementById("fde-announcements")?.remove();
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
    if(isAdmin){
      if(!document.getElementById("fde-admin-dashboard-link")){
        const link=document.createElement("a");link.id="fde-admin-dashboard-link";link.className="fde-logout fde-admin-link";link.href="admin.html";link.textContent="Admin dashboard";link.title="View registered users and recent sign-in activity";bar.appendChild(link);
      }
    }else{const adminLink=document.getElementById("fde-admin-dashboard-link");if(adminLink)adminLink.remove();}
  }
}
function paint(){
  if(!gate||document.documentElement.classList.contains("fde-authenticated"))return;
  if(mfaFactor){
    gate.innerHTML='<section class="fde-auth-card"><h1>Verify your sign-in</h1><p>Enter the six-digit code from your authenticator app.</p><form><label>Authentication code<input inputmode="numeric" name="code" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label><button class="fde-auth-submit">Verify</button></form><p role="alert"></p><button type="button" class="fde-auth-switch">Return to sign in</button></section>';
    const form=gate.querySelector("form");
    form.onsubmit=async event=>{
      event.preventDefault();
      const button=form.querySelector("button");button.disabled=true;
      try{
        const {error}=await auth.auth.mfa.challengeAndVerify({factorId:mfaFactor,code:form.elements.code.value});
        if(error)throw error;
        mfaFactor=null;await verify();
      }catch(e){form.nextElementSibling.textContent=e.message;}
      finally{button.disabled=false;}
    };
    gate.querySelector(".fde-auth-switch").onclick=async()=>{mfaFactor=null;recordLogin=false;mode="signin";await auth.auth.signOut({scope:"local"});block();};
    return;
  }
  const missing=!auth;
  gate.innerHTML=`<section class="fde-auth-card" aria-label="FDE website login">
    <span class="fde-auth-mark" aria-hidden="true">F</span><strong class="mission-kicker">FDE MISSION · 2027</strong>
    <h1>${mode==="reset"?"Reset your password":mode==="update"?"Choose a new password":mode==="register"?"Create your account":"Welcome back"}</h1>
    <p>${mode==="signin"?"Sign in to continue your placement preparation.":"Your learning workspace is protected by Supabase Authentication."}</p>
    ${message?`<div role="alert" class="fde-auth-notice ${isError?"error":""}">${escapeText(message)}</div>`:""}
    ${missing?`<div class="fde-auth-notice error">Supabase browser configuration is missing. Check the public project URL and publishable key in assets/supabase-config.js.</div>`:
      `<form id="fde-auth-form">
        ${mode==="update"?`<label>New password<span class="fde-password-field"><input id="fde-password-input" name="password" type="password" autocomplete="new-password" minlength="8" required placeholder="New password"><button type="button" class="fde-password-toggle" aria-label="Show password" aria-pressed="false" title="Show password">Show</button></span></label><label>Confirm new password<input name="confirmPassword" type="password" autocomplete="new-password" required minlength="8"></label>`:
        `<label>Email address<input name="email" type="email" autocomplete="email" required placeholder="you@example.com"></label>
        ${mode==="signin"||mode==="register"?`<label>Password<span class="fde-password-field"><input id="fde-password-input" name="password" type="password" autocomplete="${mode==="register"?"new-password":"current-password"}" required placeholder="Your password"><button type="button" class="fde-password-toggle" aria-label="Show password" aria-pressed="false" title="Show password">Show</button></span></label>`:""}`}
        <button id="fde-auth-submit" type="submit" class="fde-auth-submit" ${pending?"disabled":""}>${pending?"Working…":mode==="reset"?"Send password reset email":mode==="update"?"Set new password":mode==="register"?"Create account":"Sign in"}</button>
       </form>
       ${mode==="signin"?`<button type="button" id="fde-register" class="fde-auth-switch">Create account</button>`:""}<button id="fde-auth-switch" type="button" class="fde-auth-switch">${mode==="signin"?"Forgot password?":"← Back to sign in"}</button>`}
    <div class="fde-auth-badge">🔒 Private workspace · Supabase Authentication</div>
  </section>`;
  gate.querySelector("#fde-register")?.addEventListener("click",()=>{mode="register";message="";paint();});
  gate.querySelector("#fde-auth-form")?.addEventListener("submit",submit);
  const newPassword=gate.querySelector('input[autocomplete="new-password"]');if(newPassword)strength(newPassword);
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
  gate.querySelector("#fde-auth-switch")?.addEventListener("click",async()=>{if(mode==="update")await auth.auth.signOut({scope:"local"});mode=mode==="signin"?"reset":"signin";message="";isError=false;paint()});
}
async function submit(e){
  e.preventDefault();if(!auth||pending)return;
  const f=e.currentTarget;
  const email=f.elements.email?.value?.trim()||"";
  const password=f.elements.password?.value||"";
  if(mode==="update"&&(!f.elements.confirmPassword||password!==f.elements.confirmPassword.value)){notice("The passwords must match.",true);return}
  pending=true;message="";paint();
  try{
    if(mode==="register"){
      const {data,error}=await auth.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname}});
      if(error)throw error;
      mode="signin";
      if(data.session){recordLogin=true;await verify();}
      else notice("Check your inbox for the confirmation link, then sign in.");
    }else if(mode==="reset"){
      const {error}=await auth.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
      if(error)throw error;
      mode="signin";notice("If the email is registered, a password reset link will arrive in your inbox.");
    }else if(mode==="update"){
      const {error}=await auth.auth.updateUser({password});
      if(error)throw error;
      const ended=await auth.auth.signOut({scope:"global"});
      mode="signin";block();notice(ended.error?"Password updated. Sign out of other sessions in Account Security.":"Password updated. Sign in with your new password.",!!ended.error);
    }else{
      const {data,error}=await auth.auth.signInWithPassword({email,password});
      if(error)throw error;
      if(!data?.user)throw new Error("The account could not be verified.");
      recordLogin=true;
      // Validate user with Auth server instead of trusting client-side cached session.
      await verify();
    }
  }catch(ex){notice(feedback(ex),true);}
  finally{pending=false;if(!gate.querySelector("[data-retry-session], [data-setup-mfa]"))paint();}
}
async function verify(){
  const id=++sequence;
  try{
    // Restore the cached session locally so a temporary network failure cannot
    // make a valid signed-in browser look logged out during reload.
    const {data,error}=await auth.auth.getSession();
    if(id!==sequence)return;
    if(error)throw error;
    const user=data?.session?.user;
    if(!user){mfaFactor=null;block();return;}
    const assurance=await auth.auth.mfa.getAuthenticatorAssuranceLevel();
    if(id!==sequence)return;
    if(assurance.error)throw assurance.error;
    if(assurance.data.nextLevel==="aal2"&&assurance.data.currentLevel!=="aal2"){
      const factors=await auth.auth.mfa.listFactors();
      if(id!==sequence)return;
      if(factors.error)throw factors.error;
      mfaFactor=factors.data.totp[0]?.id;
      if(!mfaFactor)throw Error("No verified authenticator available.");
      block();return;
    }
    mfaFactor=null;
    if(mode==="update"){block();return;}
    if(assurance.data.currentLevel!=="aal2"){
      const required=await auth.rpc("launch_need_mfa");
      if(id!==sequence)return;
      if(required.error||typeof required.data!=="boolean")throw required.error||Error("Unable to verify the sign-in policy.");
      if(required.data===true){
        block();
        gate.innerHTML='<section class="fde-auth-card"><h1>Set up two-step verification</h1><p>Your placement office requires an authenticator app.</p><button class="fde-auth-submit">Create setup QR</button><div></div><p role="alert"></p><button class="fde-auth-switch">Sign out</button></section>';
        const begin=gate.querySelector(".fde-auth-submit"),panel=gate.querySelector("div"),notice=gate.querySelector("[role=alert]");
        gate.querySelector(".fde-auth-switch").onclick=()=>auth.auth.signOut({scope:"local"});
        begin.dataset.setupMfa="true";
        begin.onclick=async()=>{
          begin.disabled=true;
          try{
            const list=await auth.auth.mfa.listFactors();if(list.error)throw list.error;
            for(const f of list.data.all.filter(f=>f.status==="unverified"&&f.friendly_name==="Placement login"))await auth.auth.mfa.unenroll({factorId:f.id});
            const setup=await auth.auth.mfa.enroll({factorType:"totp",friendlyName:"Placement login",issuer:"FDE Mission 2027"});if(setup.error)throw setup.error;
            const img=document.createElement("img"),code=document.createElement("input"),finish=document.createElement("button");
            img.src=setup.data.totp.qr_code;img.alt="Scan this code in your authenticator";img.width=190;
            code.setAttribute("aria-label","Six-digit authenticator code");code.autocomplete="one-time-code";code.placeholder="Six-digit code";code.inputMode="numeric";code.maxLength=6;finish.textContent="Verify and sign in";finish.className="fde-auth-submit";
            panel.replaceChildren(img,code,finish);begin.hidden=true;
            finish.onclick=async()=>{
              finish.disabled=true;
              try{const done=await auth.auth.mfa.challengeAndVerify({factorId:setup.data.id,code:code.value.trim()});if(done.error)throw done.error;location.reload()}
              catch(e){notice.textContent=e.message;finish.disabled=false}
            };
          }catch(e){notice.textContent=e.message;begin.disabled=false}
        };
        return;
      }
    }
    if(recordLogin){recordLogin=false;await recordActivity("login");}
    // Check website role and enabled status through a restricted Supabase RPC.
    let isAdmin=false;
    try{
      const {data:accessData,error:accessError}=await auth.rpc("get_my_account_access");
      if(id!==sequence)return;
      if(accessError)throw accessError;
      const access=Array.isArray(accessData)?accessData[0]:accessData;
      if(!access)throw Error("Account access could not be verified.");
      if(access){
        if(!access.is_enabled){
          sequence++;await auth.auth.signOut();block();message="Website access for this account is disabled. Contact the administrator.";isError=true;paint();return;
        }
        isAdmin=access.is_admin===true;
      }
    }catch(accessError){throw accessError}
    const ready=await auth.rpc("fde_session_ready");
    if(ready.error||ready.data!==true)throw ready.error||Error("Verify your sign-in to continue.");
    if(id!==sequence)return;
    allow(user,isAdmin);
    startUserActivityTracking(auth);
    loadUserAnnouncements();
  }catch(ex){
    if(id!==sequence)return;
    block();notice(feedback(ex),true);
    const retry=document.createElement("button");retry.dataset.retrySession="true";retry.type="button";retry.textContent="Retry session check";retry.className="fde-auth-switch";
    retry.onclick=()=>{retry.disabled=true;verify()};gate.querySelector("section")?.append(retry);
  }
}
window.addEventListener("online",()=>{if(auth&&!identity&&!pending&&mode==="signin")verify()});
paint();
if(auth){
  auth.auth.onAuthStateChange((event)=>{
    if(event==="SIGNED_OUT"){sequence++;mfaFactor=null;recordLogin=false;block();}
    else if(event==="PASSWORD_RECOVERY"){mode="update";sequence++;message="Enter a new password for your Supabase account.";block();setTimeout(verify,0);}
    else if((event==="SIGNED_IN"||event==="TOKEN_REFRESHED")&&mode!=="update")setTimeout(verify,0);
  });
  verify();
}else notice("Your Supabase project settings are missing.",true);
