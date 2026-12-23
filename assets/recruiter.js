import {academy} from "./academy.js";
import {launch,launchShell} from "./launch.js";
import {suite,guard} from "./placement-suite.js";
let stopGuard;
import {careerRelease,maintenance} from "./career-release.js";
let stopMaintenance;
function node(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
function field(root,label,type="text",choices=[]){
 const l=node("label",label),n=node(["select","textarea"].includes(type)?type:"input");
 if(n.tagName==="INPUT")n.type=type;for(const c of choices)n.append(new Option(c,c));l.append(n);root.append(l);return n;
}
function action(label,fn){const b=node("button",label);b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){message.textContent=e.message}finally{b.disabled=false}};return b}
function checked(r){if(r.error)throw r.error;return r.data}
import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import {hiring} from "./hiring.js";
const cfg=window.FDE_SUPABASE;
const db=createClient(cfg.url,cfg.publishableKey);
const app=hiring(db),form=document.querySelector("form"),root=document.querySelector("#staff"),message=document.querySelector("[role=status]"),controls=document.querySelector("#controls");
let stop,current;
async function display(){
 const {data:{session}}=await db.auth.getSession();
 stop?.();stopMaintenance?.();stopGuard?.();root.replaceChildren();current=session?.user.id;form.hidden=!!session;controls.hidden=!session;message.textContent="";
 if(!session)return;
 try{
  const {data,error}=await db.auth.mfa.getAuthenticatorAssuranceLevel();if(error)throw error;
  if(data.nextLevel==="aal2"&&data.currentLevel!=="aal2"){
   const factors=await db.auth.mfa.listFactors();if(factors.error)throw factors.error;
   const code=prompt("Enter the 6-digit authenticator code");
   if(!code)throw Error("Refresh to verify your sign-in.");
   const verified=await db.auth.mfa.challengeAndVerify({factorId:factors.data.totp[0].id,code});
   if(verified.error)throw verified.error;
  }
  const ready=await db.rpc("fde_session_ready");if(ready.error)throw ready.error;if(!ready.data){location.replace("./");return}
  launchShell(db,current,true,x=>x,null).catch(()=>{});
  message.textContent=session.user.email;const panel=document.createElement("div");root.append(panel);
  const isAdmin=(await db.rpc("is_fde_admin")).data===true;
  stopMaintenance=maintenance(db,isAdmin);
  stopGuard=guard(db,current);
  const plus=suite(db,current);
  function section(label,draw){
   const d=node("details",null,"hire-box"),body=node("div");d.append(node("summary",label),body);root.append(d);
   d.ontoggle=async()=>{if(!d.open||d.dataset.loaded)return;d.dataset.loaded="1";try{await draw(body)}catch(e){body.textContent=e.message}};
  }
  const overview=node("section",null,"hire-box");
  overview.append(node("h2","Recruiter workspace"));root.append(overview);
  section("Company registration and job postings",plus.company);
  section("My sessions",plus.sessions);
  const allowed=await db.from("hiring_access").select("drive").eq("member",current);
  if(!isAdmin&&!allowed.error&&!allowed.data.length){overview.append(node("p","Register your company below to request placement access."));message.textContent=session.user.email+" · Register a company below or request a staff assignment.";return}
  if(isAdmin||allowed.data?.some(a=>a.drive)){
   const screen=await db.rpc("launch_screen");
   if(!screen.error){
    const rows=screen.data||[];
    overview.append(node("p",new Set(rows.map(x=>x.job)).size+" drives with applicants · "+rows.length+" applications · "+rows.filter(x=>x.eligible).length+" eligible · "+rows.filter(x=>x.status==="Shortlisted").length+" shortlisted"));
   }
  }
  if(isAdmin||allowed.data?.some(a=>a.drive))section("Compare candidates, score interviews and prepare offers",plus.candidates);
  if(isAdmin||allowed.data?.some(a=>a.drive))section("Eligibility, scheduling and feedback",launch(db,current).recruit);
  if(isAdmin||allowed.data?.some(a=>a.drive)){
   section("Automatic interview allocation",academy(db,current,{}).allocate);
   section("Drive check-in and live queue",async root=>(await import("./pulse.js")).pulse({db,account:current,node,field,action,checked,admin:isAdmin}).monitor(root));
  }
  root.append(panel);
  await app.staff(panel);
  if(panel.isConnected){
   stop=app.watch(current,()=>{});
   const assignments=checked(await db.from("hiring_access").select("drive").eq("member",current));
   if(!isAdmin&&!assignments.some(a=>a.drive))return;
   const queue=node("section",null,"hire-box");queue.append(node("h2","Resume and interview requests"));root.prepend(queue);
   await careerRelease({db,account:current,admin:false,node,field,action,checked}).reviews(queue);
  }
 }catch(e){message.textContent=e.message}
}
form.onsubmit=async e=>{
 e.preventDefault();form.querySelector("button").disabled=true;
 try{
  const {error}=await db.auth.signInWithPassword({email:form.elements[0].value.trim(),password:form.elements[1].value});
  if(error)throw error;form.reset();await display();
 }catch(e){message.textContent=e.message}finally{form.querySelector("button").disabled=false}
};
document.querySelector("#logout").onclick=async()=>{await db.auth.signOut({scope:"local"});await display()};
document.querySelector("#refresh").onclick=display;
db.auth.onAuthStateChange((event,session)=>{if(current&&current!==session?.user.id)location.reload()});
display();
