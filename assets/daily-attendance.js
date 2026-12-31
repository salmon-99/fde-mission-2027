import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg=window.FDE_SUPABASE||{};
const api=cfg.url&&cfg.publishableKey?createClient(cfg.url,cfg.publishableKey):null;
const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"});
function today(){const p=parts.formatToParts(new Date());const get=t=>p.find(x=>x.type===t).value;return get("year")+"-"+get("month")+"-"+get("day")}
const utc=s=>new Date(s+"T12:00:00Z");
const iso=d=>d.toISOString().slice(0,10);
const dateLabel=s=>new Intl.DateTimeFormat("en-IN",{timeZone:"UTC",weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(utc(s));
const clock=s=>s?new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",hour:"numeric",minute:"2-digit",second:"2-digit",hour12:true}).format(new Date(s)):"Not recorded";
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function button(text,fn,cls){const n=el("button",text,cls);n.type="button";n.onclick=fn;return n}
let root=null,month=today().slice(0,7),day=today(),tab="Month calendar",account="",me="",records=[],sessions=[],users=[],admin=false,seq=0,error="",busy=false;
function mount(){
 const title=document.getElementById("title")?.textContent,view=document.getElementById("view");
 if(!view||!document.documentElement.classList.contains("fde-authenticated")||!["Attendance","Attendance Calendar"].includes(title)){root=null;seq++;return}
 if(view.querySelector("#fde-attendance-panel"))return;
 root=el("section",undefined,"fde-attendance-panel");root.id="fde-attendance-panel";
 view.replaceChildren(root);month=today().slice(0,7);day=today();tab="Month calendar";account="";records=[];sessions=[];users=[];admin=false;
 fetchMonth();
}
async function fetchMonth(){
 const target=root,id=++seq;busy=true;error="";records=[];sessions=[];paint();
 if(!api){error="Supabase is not configured.";busy=false;paint();return}
 try{
  const access=await api.rpc("get_my_account_access");if(access.error)throw access.error;
  if(id!==seq||target!==root||!target?.isConnected)return;
  admin=(Array.isArray(access.data)?access.data[0]:access.data)?.is_admin===true;
  if(admin){const list=await api.rpc("admin_list_users");if(list.error)throw list.error;users=list.data||[]}
  const result=await api.rpc("fde_attendance_month",{p_month:month+"-01",p_user_id:account||null});if(result.error)throw result.error;
  if(id!==seq||target!==root||!target?.isConnected)return;
  records=result.data||[];busy=false;paint();
  if(tab==="Day view")await fetchDay();
 }catch(e){if(id===seq&&target===root){busy=false;error="Unable to load attendance. Check the attendance database setup and sign-in.";paint()}}
}
async function fetchDay(){
 const target=root,id=++seq;busy=true;error="";sessions=[];paint();
 const result=await api.rpc("fde_attendance_sessions",{p_date:day,p_user_id:account||null});
 if(id!==seq||target!==root||!target?.isConnected)return;
 busy=false;if(result.error)error="Unable to load login sessions. Check the attendance sessions migration.";else sessions=result.data||[];paint();
}
function changeMonth(delta){
 const d=utc(month+"-01");d.setUTCMonth(d.getUTCMonth()+delta);
 const next=iso(d).slice(0,7);if(next>today().slice(0,7))return;
 month=next;day=next===today().slice(0,7)?today():next+"-01";fetchMonth();
}
function pickDay(s){if(s>today())return;day=s;tab="Day view";fetchDay()}
function paint(){
 if(!root?.isConnected)return;
 root.replaceChildren();
 const actions=el("div",undefined,"fa-actions");
 actions.append(button("← Dashboard",()=>{location.href=location.pathname}),button("Print current page",()=>window.print()));
 if(admin){const label=el("label","Account ");const select=el("select");select.append(new Option("My attendance",""));users.forEach(u=>select.append(new Option(u.user_email,u.user_id)));select.value=account;select.onchange=()=>{account=select.value;fetchMonth()};label.append(select);actions.append(label)}
 root.append(actions);
 const layout=el("div",undefined,"fa-layout"),cal=el("section",undefined,"fa-card fa-calendar"),main=el("section",undefined,"fa-card fa-main");
 layout.append(cal,main);root.append(layout);
 const monthName=new Intl.DateTimeFormat("en-IN",{timeZone:"UTC",month:"long",year:"numeric"}).format(utc(month+"-01"));
 const nav=el("div",undefined,"fa-month-nav");
 const prev=button("‹",()=>changeMonth(-1));prev.setAttribute("aria-label","Previous month");
 const next=button("›",()=>changeMonth(1));next.setAttribute("aria-label","Next month");next.disabled=month>=today().slice(0,7);
 nav.append(prev,el("strong",monthName),button("Today",()=>{day=today();month=day.slice(0,7);tab="Day view";fetchMonth()}),next);cal.append(nav);
 const grid=el("div",undefined,"fa-grid");
 ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].forEach(x=>grid.append(el("span",x,"fa-weekday")));
 const first=utc(month+"-01"),offset=first.getUTCDay();for(let i=0;i<offset;i++)grid.append(el("span"));
 const last=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
 const map=new Map(records.map(r=>[r.attendance_date,r]));
 for(let i=1;i<=last;i++){
  const s=month+"-"+String(i).padStart(2,"0"),r=map.get(s);
  const b=button(String(i),()=>pickDay(s),"fa-day"+(day===s?" selected":""));
  b.disabled=s>today();b.setAttribute("aria-label",s+" "+(r?.status||"No record"));b.setAttribute("aria-pressed",String(day===s));
  if(r&&r.status!=="Pending")b.append(el("i",undefined,"fa-dot "+r.status.toLowerCase()));
  grid.append(b);
 }
 cal.append(grid);
 const legend=el("div",undefined,"fa-legend");["Present","Absent","Excused","Pending"].forEach(s=>{const x=el("span");x.append(el("i",undefined,"fa-dot "+s.toLowerCase()),document.createTextNode(s));legend.append(x)});cal.append(legend);
 const present=records.filter(r=>r.status==="Present").length,absent=records.filter(r=>r.status==="Absent").length,tracked=present+absent;
 const stats=el("div",undefined,"fa-stats");
 [[tracked?Math.round(present/tracked*100)+"%":"—","Attendance"],[present,"Present"],[absent,"Absent"]].forEach(([v,l])=>{const x=el("div");x.append(el("strong",String(v)),el("small",l));stats.append(x)});cal.append(stats);
 let streak=0,best=0;[...records].sort((a,b)=>a.attendance_date.localeCompare(b.attendance_date)).forEach(r=>{if(r.status==="Pending")return;streak=r.status==="Present"?streak+1:0;best=Math.max(best,streak)});
 cal.append(el("p","Sign-ins · "+present+" / "+tracked+" days"+(tracked?" ("+Math.round(present/tracked*100)+"%)":"")+" · Best streak "+best+" days","fa-foot"));
 const tabs=el("div",undefined,"fa-tabs");["Month calendar","Day view","Summary","Absences"].forEach(t=>{const b=button(t,()=>{tab=t;if(t==="Day view"&&api&&!error)fetchDay();else paint()},tab===t?"active":"");b.setAttribute("aria-pressed",String(tab===t));tabs.append(b)});main.append(tabs);
 if(error){main.append(el("p",error,"fa-message"),button("Retry",fetchMonth));return}
 if(busy){main.append(el("p","Loading attendance…","fa-message"));return}
 if(tab==="Month calendar"){
  main.append(el("h2",monthName),el("p","Select a date to open its attendance details. India time.","fa-muted"));
  const full=el("div",undefined,"fa-full-calendar");
  ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].forEach(w=>full.append(el("div",w,"fa-full-weekday")));
  for(let i=0;i<offset;i++)full.append(el("div",undefined,"fa-full-empty"));
  for(let i=1;i<=last;i++){
   const s=month+"-"+String(i).padStart(2,"0"),r=map.get(s);
   const b=button("",()=>pickDay(s),"fa-full-date"+(s===today()?" fa-today":""));
   b.disabled=s>today();
   b.setAttribute("aria-label",s+" "+(r?.status||(s>today()?"Future date":"No record")));
   b.append(el("strong",String(i)));
   if(r)b.append(el("span",r.status,"fa-date-status "+r.status.toLowerCase()));
   else b.append(el("span",s>today()?"Upcoming":"No record","fa-date-status unrecorded"));
   full.append(b);
  }
  main.append(full);
  return;
 }
 if(tab==="Summary"){
  main.append(el("h2","Monthly summary"),el("p",monthName+" · India time","fa-muted"));
  const sum=el("div",undefined,"fa-stats");[["Present",present],["Absent",absent],["Pending",records.filter(r=>r.status==="Pending").length]].forEach(([k,v])=>{const x=el("div");x.append(el("strong",String(v)),el("small",k));sum.append(x)});main.append(sum);return;
 }
 if(tab==="Absences"){
  main.append(el("h2","Absences"),el("p",absent+" absent days · "+monthName,"fa-muted"));
  const list=records.filter(r=>r.status==="Absent");if(!list.length)main.append(el("p","No absences recorded for this month.","fa-message"));
  list.forEach(r=>main.append(button(dateLabel(r.attendance_date),()=>pickDay(r.attendance_date),"fa-absence-link")));return;
 }
 const status=map.get(day)?.status||"No record";
 main.append(el("h2",dateLabel(day)),el("p",(day===today()?"Today · ":"")+status+" · India time","fa-muted"));
 main.append(el("p","No classes recorded for this date.","fa-message"));
 main.append(el("h3","Login sessions"),el("p",sessions.length+" logins · India time"+(account?"":" · Private remarks"),"fa-muted"));
 if(!sessions.length)main.append(el("p",status==="Absent"?"Absent — no sign-in recorded.":"No login sessions recorded for this date.","fa-message"));
 sessions.forEach(s=>{
  const row=el("div",undefined,"fa-session"),login=el("div"),logout=el("div");
  login.append(el("small","Login"),el("strong",clock(s.signed_in)));
  logout.append(el("small","Logout"),el("strong",clock(s.signed_out)));
  row.append(login,logout);
  if(!account){const edit=button(s.remark?"Edit remark":"+ Remark",()=>{if(row.querySelector("form"))return;
   const form=el("form",undefined,"fa-remark"),label=el("label","Private remark"),input=el("textarea");input.maxLength=1000;input.value=s.remark||"";label.append(input);
   const save=el("button","Save");save.type="submit";const cancel=button("Cancel",()=>form.remove());const msg=el("span");msg.setAttribute("role","status");
   form.append(label,save,cancel,msg);row.append(form);input.focus();
   form.onsubmit=async e=>{e.preventDefault();save.disabled=true;const res=await api.rpc("fde_save_attendance_remark",{p_login_event_id:s.login_event_id,p_remark:input.value.trim()});if(res.error){msg.textContent="Could not save. Try again.";save.disabled=false;return}await fetchDay()};
  });row.append(edit);if(s.remark)row.append(el("p",s.remark,"fa-saved-remark"))}
  main.append(row);
 });
}
const style=el("style");style.textContent=`
.fde-attendance-panel{color:#173143;--line:#dbe3e9;--teal:#126d6a;--muted:#596e7d}
.fde-attendance-panel button,.fde-attendance-panel select,.fde-attendance-panel textarea{font:inherit}
.fde-attendance-panel button{cursor:pointer;border:1px solid var(--line);border-radius:9px;background:#fff;color:#155e5b;padding:.55rem .8rem}
.fde-attendance-panel button:disabled{cursor:default;opacity:.55}
.fa-actions,.fa-month-nav{display:flex;align-items:center;gap:.55rem;flex-wrap:wrap}
.fa-actions{margin-bottom:1rem}.fa-layout{display:grid;grid-template-columns:minmax(280px, .85fr) minmax(340px,1.4fr);gap:1rem;align-items:start}
.fa-card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:1.15rem;min-width:0;box-shadow:0 4px 16px #193d5010}
.fa-month-nav strong{flex:1;text-align:center}.fa-month-nav button{padding:.4rem .65rem}
.fa-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:.22rem;margin:1rem 0}
.fa-weekday{text-align:center;font-size:.75rem;color:var(--muted);padding:.45rem 0}
.fde-attendance-panel .fa-day{position:relative;min-height:2.7rem;border:0;color:#173143;background:transparent;padding:.3rem}
.fde-attendance-panel .fa-day.selected{background:var(--teal);color:white;font-weight:700}
.fa-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#d29a24}
.fa-dot.present{background:#22a379}.fa-dot.absent{background:#e45563}
.fa-day .fa-dot{position:absolute;bottom:3px;left:calc(50% - 3px)}
.fa-legend{display:flex;justify-content:center;gap:.8rem;flex-wrap:wrap;font-size:.74rem;color:var(--muted)}
.fa-legend span{display:flex;align-items:center;gap:.3rem}
.fa-stats{display:grid;grid-template-columns:repeat(3,1fr);border-top:1px solid var(--line);margin-top:1rem;padding:1rem 0 .3rem;text-align:center}
.fa-stats div+div{border-left:1px solid var(--line)}.fa-stats strong,.fa-stats small{display:block}.fa-stats strong{font-size:1.45rem}.fa-stats small,.fa-foot,.fa-muted,.fa-session small{color:var(--muted);font-size:.82rem}
.fa-foot{text-align:center;margin-bottom:0}.fa-tabs{display:flex;gap:.25rem;background:#eef3f6;border-radius:10px;padding:.25rem;margin-bottom:1.3rem}
.fa-tabs button{flex:1;border:0;background:transparent;color:#36586a}.fa-tabs button.active{background:#fff;box-shadow:0 1px 4px #183b5020;color:var(--teal)}
.fa-main h2,.fa-main h3{color:#173143;margin:.65rem 0}.fa-muted{margin:.3rem 0 .8rem}
.fa-message{background:#f0f4f7;border-radius:9px;padding:.85rem;font-size:.9rem}
.fa-session{display:grid;grid-template-columns:1fr 1fr auto;gap:.7rem;align-items:center;border-top:1px solid var(--line);padding:.9rem 0}
.fa-session small,.fa-session strong{display:block}.fa-remark,.fa-saved-remark{grid-column:1/-1}.fa-remark textarea{display:block;width:100%;min-height:4rem;border:1px solid var(--line);border-radius:8px;padding:.5rem;margin:.4rem 0}.fa-remark button{margin-right:.4rem}.fa-saved-remark{white-space:pre-wrap;overflow-wrap:anywhere;color:var(--muted)}
.fa-absence-link{display:block;margin:.45rem 0}
@media(max-width:760px){.fa-layout{grid-template-columns:1fr}.fa-card{padding:.8rem}}
.fa-full-calendar{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:.4rem;margin:1rem 0}
.fa-full-weekday{text-align:center;font-size:.78rem;color:var(--muted);padding:.4rem 0;font-weight:600}
.fde-attendance-panel .fa-full-date{min-height:4.8rem;display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;gap:.3rem;padding:.55rem;text-align:left;background:#fff;color:#173143}
.fde-attendance-panel .fa-full-date.fa-today{border:2px solid var(--teal)}
.fa-date-status{font-size:.68rem;line-height:1.3;padding:.15rem .3rem;border-radius:5px;overflow-wrap:anywhere}
.fa-date-status.present{background:#dcfce7;color:#166534}
.fa-date-status.absent{background:#fee2e2;color:#991b1b}
.fa-date-status.pending{background:#fef3c7;color:#92400e}
.fa-date-status.unrecorded{color:var(--muted);background:#eef3f6}
@media(max-width:520px){.fa-full-calendar{gap:.2rem}.fde-attendance-panel .fa-full-date{padding:.25rem;min-height:3.8rem}.fa-date-status{font-size:.58rem;padding:.1rem}.fa-full-weekday{font-size:.65rem}.fa-tabs{flex-wrap:wrap}}
@media print{body *{visibility:hidden!important}#fde-attendance-panel,#fde-attendance-panel *{visibility:visible!important}#fde-attendance-panel{position:absolute;left:0;top:0;width:100%}.fa-actions,.fa-tabs,.fa-remark{display:none!important}.fa-layout{display:block}.fa-card{box-shadow:none;margin-bottom:1rem}}
`;document.head.append(style);
new MutationObserver(mount).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:["class"]});mount();
let observedDay=today();
setInterval(()=>{
 const current=today();if(current===observedDay)return;
 const previous=observedDay;observedDay=current;
 if(root?.isConnected){
  if(month===previous.slice(0,7)&&day===previous){month=current.slice(0,7);day=current}
  fetchMonth();
 }
},60000);

style.textContent += ".fa-dot.excused,.fa-date-status.excused{background:#ffe7aa;color:#805417}";
