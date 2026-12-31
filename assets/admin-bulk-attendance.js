import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg=window.FDE_SUPABASE||{},db=cfg.url&&cfg.publishableKey?createClient(cfg.url,cfg.publishableKey):null;
const host=document.getElementById("admin-bulk-attendance"),parent=document.getElementById("admin-content");
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const btn=(text,fn)=>{const b=el("button",text);b.type="button";b.onclick=fn;return b};
const today=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Kolkata"}).format(new Date());
const utc=s=>new Date(s+"T12:00:00Z"),iso=d=>d.toISOString().slice(0,10);
if(host&&parent&&db){
 let date=today(),month=date.slice(0,7),rows=[],present=new Map(),ready=false,busy=false,seq=0,dirty=false;
 const head=el("h3","Daily attendance checklist"),intro=el("p","Click a date. Tick Present for students who attended. Unticked students will be saved as Absent.");
 const layout=el("div",null,"check-att-layout"),calendar=el("section",null,"check-att-calendar"),roster=el("section",null,"check-att-roster");
 const searchLabel=el("label","Find student"),search=el("input");search.type="search";search.placeholder="Search email";searchLabel.append(search);
 const actions=el("div",null,"bulk-att-actions"),notice=el("p"),count=el("p"),list=el("div",null,"bulk-att-list");
 notice.setAttribute("role","status");
 const all=btn("Tick all",()=>setAll(true)),none=btn("Untick all",()=>setAll(false));
 const save=btn("Save attendance",async()=>{
  if(busy||!rows.length)return;
  const entries=rows.filter(r=>r.status!=="Not enrolled").map(r=>({user_id:r.user_id,status:present.get(r.user_id)?"Present":"Absent"}));
  const countPresent=entries.filter(r=>r.status==="Present").length;
  if(!entries.length||!confirm("Save "+countPresent+" Present and "+(entries.length-countPresent)+" Absent for "+date+"?"))return;
  busy=true;render();notice.textContent="Saving attendance…";
  try{
   const {data,error}=await db.rpc("admin_save_attendance_roster",{p_date:date,p_entries:entries});
   if(error)throw error;dirty=false;await load();notice.textContent=data+" attendance records saved.";
  }catch(e){notice.textContent=e.message||"Could not save attendance."}
  finally{busy=false;render()}
 });
 actions.append(all,none,save);
 roster.append(el("h4","Student checklist"),searchLabel,actions,count,list);
 layout.append(calendar,roster);host.replaceChildren(head,intro,notice,layout);
 function choose(d){
  if(busy||d>today()||d===date)return;
  if(dirty&&!confirm("Discard unsaved attendance changes and switch date?"))return;
  date=d;month=d.slice(0,7);dirty=false;load()
 }
 function shift(n){
  const d=utc(month+"-01");d.setUTCMonth(d.getUTCMonth()+n);
  const m=iso(d).slice(0,7);if(m>today().slice(0,7)||busy)return;
  choose(m===today().slice(0,7)?today():m+"-01")
 }
 function setAll(value){
  if(busy)return;
  for(const r of rows)if(r.status!=="Not enrolled")present.set(r.user_id,value);
  dirty=true;render();notice.textContent="Checklist changed. Save attendance to publish."
 }
 function render(){
  calendar.replaceChildren();
  const nav=el("div",null,"aac-nav"),prev=btn("‹",()=>shift(-1)),next=btn("›",()=>shift(1));
  prev.setAttribute("aria-label","Previous month");next.setAttribute("aria-label","Next month");next.disabled=busy||month>=today().slice(0,7);prev.disabled=busy;
  const first=utc(month+"-01"),label=new Intl.DateTimeFormat("en-IN",{timeZone:"UTC",month:"long",year:"numeric"}).format(first);
  nav.append(prev,el("strong",label),next);calendar.append(nav);
  const grid=el("div",null,"aac-grid");
  for(const w of ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"])grid.append(el("small",w));
  for(let i=0;i<first.getUTCDay();i++)grid.append(el("span"));
  const last=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
  for(let i=1;i<=last;i++){
   const d=month+"-"+String(i).padStart(2,"0"),b=btn(String(i),()=>choose(d));
   b.className="check-att-date";b.setAttribute("aria-pressed",String(d===date));b.disabled=busy||d>today();grid.append(b)
  }
  calendar.append(grid,el("p","Selected date · "+date));
  roster.querySelector("h4").textContent="Students · "+date;
  list.replaceChildren();const q=search.value.trim().toLowerCase();
  const eligible=rows.filter(r=>r.status!=="Not enrolled");
  const n=eligible.filter(r=>present.get(r.user_id)).length;
  count.textContent=n+" Present · "+(eligible.length-n)+" Absent on checklist · "+eligible.length+" eligible students";
  for(const r of rows.filter(r=>r.user_email.toLowerCase().includes(q))){
   const row=el("label",null,"check-att-row"),box=el("input");box.type="checkbox";box.checked=!!present.get(r.user_id);
   box.disabled=busy||r.status==="Not enrolled";box.setAttribute("aria-label","Mark "+r.user_email+" present");
   const info=el("span");info.append(el("strong",r.user_email),el("small",r.status==="Not enrolled"?"Not enrolled on this date":box.checked?"Present":"Absent"));
   box.onchange=()=>{present.set(r.user_id,box.checked);dirty=true;info.querySelector("small").textContent=box.checked?"Present":"Absent";const p=eligible.filter(x=>present.get(x.user_id)).length;count.textContent=p+" Present · "+(eligible.length-p)+" Absent on checklist · "+eligible.length+" eligible students";notice.textContent="Unsaved changes."};
   row.append(box,info);list.append(row)
  }
  if(!list.children.length)list.append(el("p","No matching students."));
  all.disabled=none.disabled=save.disabled=busy||!eligible.length;
 }
 async function load(){
  const id=++seq;busy=true;rows=[];present.clear();render();notice.textContent="Loading students…";
  try{
   const result=[];
   for(let offset=0;;offset+=500){
    const {data,error}=await db.rpc("admin_attendance_roster",{p_date:date}).range(offset,offset+499);
    if(error)throw error;result.push(...(data||[]));if(!data||data.length<500)break
   }
   if(id!==seq||parent.hidden)return;
   rows=result;present=new Map(rows.map(r=>[r.user_id,r.status==="Present"]));dirty=false;notice.textContent="Unticked students will be marked Absent when saved.";
  }catch(e){notice.textContent=e.message||"Could not load attendance."}
  finally{if(id===seq){busy=false;render()}}
 }
 async function init(){
  if(parent.hidden||ready)return;
  const a=await db.rpc("get_my_account_access"),access=Array.isArray(a.data)?a.data[0]:a.data;
  if(a.error||!access?.is_admin||!access.is_enabled){notice.textContent="Admin access required.";return}
  ready=true;await load()
 }
 search.oninput=render;
 new MutationObserver(()=>{if(parent.hidden){ready=false;seq++;rows=[];present.clear();list.replaceChildren()}else init()}).observe(parent,{attributes:true,attributeFilter:["hidden"]});
 db.auth.onAuthStateChange(e=>{if(e==="SIGNED_OUT"){ready=false;seq++;rows=[];present.clear();list.replaceChildren()}else setTimeout(init,0)});
 init()
}
