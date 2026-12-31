import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg=window.FDE_SUPABASE||{},db=cfg.url&&cfg.publishableKey?createClient(cfg.url,cfg.publishableKey):null;
const host=document.getElementById("admin-bulk-attendance"),parent=document.getElementById("admin-content");
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const button=(text,fn)=>{const b=el("button",text);b.type="button";b.onclick=fn;return b};
const today=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Kolkata"}).format(new Date());
if(host&&parent&&db){
 let rows=[],draft=new Map(),date=today(),ready=false,busy=false,seq=0;
 const heading=el("h3","Mark attendance for all students"),intro=el("p","Choose a date, mark everyone or adjust individual students, then save.");
 const controls=el("div",null,"bulk-att-controls"),dateLabel=el("label","Attendance date"),dateInput=el("input");
 dateInput.type="date";dateInput.value=date;dateInput.max=date;dateLabel.append(dateInput);
 const searchLabel=el("label","Find student"),search=el("input");search.type="search";search.placeholder="Search email";searchLabel.append(search);
 controls.append(dateLabel,searchLabel);
 const actions=el("div",null,"bulk-att-actions"),notice=el("p"),counts=el("p"),list=el("div",null,"bulk-att-list");
 notice.setAttribute("role","status");
 const present=button("Mark all Present",()=>markAll("Present")),absent=button("Mark all Absent",()=>markAll("Absent"));
 const save=button("Save attendance",async()=>{
  if(busy||!draft.size)return;
  if(!confirm("Save "+draft.size+" attendance changes for "+date+"?"))return;
  busy=true;syncButtons();notice.textContent="Saving attendance…";
  try{
   const entries=[...draft].map(([user_id,status])=>({user_id,status}));
   const result=await db.rpc("admin_save_attendance_roster",{p_date:date,p_entries:entries});
   if(result.error)throw result.error;
   draft.clear();await load();notice.textContent=result.data+" attendance records saved.";
  }catch(e){notice.textContent=e.message||"Could not save attendance."}
  finally{busy=false;syncButtons()}
 });
 const reset=button("Discard changes",()=>{draft.clear();draw();notice.textContent="Changes discarded."});
 actions.append(present,absent,save,reset);
 host.append(heading,intro,controls,actions,notice,counts,list);
 const help=el("details",null,"bulk-att-help");help.append(el("summary","Help & support"));
 const tips=el("ul");
 for(const text of [
  "Choose a date up to today. Students who had not registered on that date cannot be marked.",
  "Mark all Present or Absent creates a draft for every eligible student, including students outside the search filter.",
  "Change any individual status in the table before saving. Save attendance publishes the corrections to students' calendars.",
  "Discard changes restores the loaded values. Use the individual calendar to restore automatic status or remove a date from the summary.",
  "If saving fails, check your connection and admin sign-in, then retry. Original sign-in logs are preserved."
 ])tips.append(el("li",text));
 help.append(tips);host.append(help);
 function syncButtons(){
  for(const b of [present,absent])b.disabled=busy||!rows.some(r=>r.status!=="Not enrolled");
  save.disabled=reset.disabled=busy||!draft.size;dateInput.disabled=busy;
 }
 function markAll(status){
  if(busy)return;
  for(const r of rows)if(r.status!=="Not enrolled"){
   if(r.status===status)draft.delete(r.user_id);else draft.set(r.user_id,status)
  }
  draw();notice.textContent="Draft updated. Review the roster and save when ready.";
 }
 function draw(){
  list.replaceChildren();const q=search.value.trim().toLowerCase();
  const shown=rows.filter(r=>r.user_email.toLowerCase().includes(q));
  counts.textContent=rows.length+" students · "+draft.size+" unsaved changes";
  for(const r of shown){
   const row=el("label",null,"bulk-att-row"),select=el("select");
   row.append(el("strong",r.user_email),el("small",r.status+(r.corrected?" · Corrected":"")));
   const options=["Present","Absent","Excused","No record"];
   if(!options.includes(r.status))select.add(new Option(r.status,r.status));
   for(const s of options)select.add(new Option(s,s));
   select.value=draft.get(r.user_id)||r.status;select.disabled=busy||r.status==="Not enrolled";
   select.setAttribute("aria-label","Attendance for "+r.user_email);
   select.onchange=()=>{if(select.value===r.status)draft.delete(r.user_id);else draft.set(r.user_id,select.value);counts.textContent=rows.length+" students · "+draft.size+" unsaved changes";syncButtons()};
   row.append(select);list.append(row)
  }
  if(!shown.length)list.append(el("p","No matching students."));
  syncButtons()
 }
 async function load(){
  const id=++seq;rows=[];list.replaceChildren();counts.textContent="";notice.textContent="Loading roster…";busy=true;syncButtons();
  try{
   const all=[];
   for(let offset=0;;offset+=500){
    const {data,error}=await db.rpc("admin_attendance_roster",{p_date:date}).range(offset,offset+499);
    if(error)throw error;all.push(...(data||[]));if(!data||data.length<500)break
   }
   if(id!==seq||parent.hidden)return;
   rows=all;notice.textContent="";draw();
  }catch(e){if(id===seq)notice.textContent=e.message||"Could not load attendance roster."}
  finally{if(id===seq){busy=false;syncButtons()}}
 }
 async function init(){
  if(parent.hidden||ready)return;
  const a=await db.rpc("get_my_account_access"),access=Array.isArray(a.data)?a.data[0]:a.data;
  if(a.error||!access?.is_admin||!access.is_enabled){notice.textContent="Admin access required.";return}
  ready=true;await load()
 }
 dateInput.onchange=()=>{
  if(!dateInput.value||dateInput.value>today()){dateInput.value=date;return}
  if(draft.size&&!confirm("Discard unsaved changes and change date?")){dateInput.value=date;return}
  draft.clear();date=dateInput.value;load()
 };
 search.oninput=draw;
 new MutationObserver(()=>{if(parent.hidden){ready=false;seq++;draft.clear();rows=[];list.replaceChildren()}else init()}).observe(parent,{attributes:true,attributeFilter:["hidden"]});
 db.auth.onAuthStateChange(event=>{if(event==="SIGNED_OUT"){ready=false;seq++;draft.clear();rows=[];list.replaceChildren()}else setTimeout(init,0)});
 init()
}
