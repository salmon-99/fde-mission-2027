import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg=window.FDE_SUPABASE||{};
const db=cfg.url&&cfg.publishableKey?createClient(cfg.url,cfg.publishableKey):null;
const host=document.getElementById("admin-attendance-calendar"),parent=document.getElementById("admin-content");
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const btn=(text,fn)=>{const b=el("button",text);b.type="button";b.onclick=fn;return b};
const today=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Kolkata"}).format(new Date());
const utc=s=>new Date(s+"T12:00:00Z");
const iso=d=>d.toISOString().slice(0,10);
const label=s=>new Intl.DateTimeFormat("en-IN",{timeZone:"UTC",dateStyle:"full"}).format(utc(s));
const time=s=>s?new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",hour:"numeric",minute:"2-digit"}).format(new Date(s)):"No sign-in";
if(host&&parent&&db){
 let users=[],user="",month=today().slice(0,7),day=today(),records=new Map(),overrides=new Map(),seq=0,initialized=false,busy=false;
 const heading=el("div",null,"aac-heading"),copy=el("div"),student=el("select"),studentLabel=el("label","Student"),notice=el("p"),layout=el("div",null,"aac-layout");
 copy.append(el("h3","Attendance calendar"),el("p","Select a student and date to review or correct daily attendance."));
 studentLabel.append(student);heading.append(copy,studentLabel);notice.setAttribute("role","status");
 host.append(heading,notice,layout);
 function shift(n){
  const d=utc(month+"-01");d.setUTCMonth(d.getUTCMonth()+n);
  const m=iso(d).slice(0,7);if(m>today().slice(0,7))return;
  month=m;day=m===today().slice(0,7)?today():m+"-01";load();
 }
 async function init(){
  if(parent.hidden||initialized)return;
  initialized=true;notice.textContent="Loading students…";
  try{
   const access=await db.rpc("get_my_account_access"),a=Array.isArray(access.data)?access.data[0]:access.data;
   if(access.error||!a?.is_admin||!a.is_enabled)throw Error("Admin access required.");
   const result=await db.rpc("admin_list_users");if(result.error)throw result.error;
   users=(result.data||[]).filter(u=>u.app_role==="student");
   student.replaceChildren(new Option("Choose student",""));
   for(const u of users)student.add(new Option(u.user_email,u.user_id));
   user=users[0]?.user_id||"";student.value=user;
   student.onchange=()=>{user=student.value;load()};
   await load();
  }catch(e){notice.textContent=e.message||"Could not load students.";initialized=false}
 }
 async function load(){
  const token=++seq;records=new Map();overrides=new Map();layout.replaceChildren();
  if(!user){notice.textContent="No student accounts available.";return}
  busy=true;notice.textContent="Loading attendance…";
  const first=month+"-01",end=utc(first);end.setUTCMonth(end.getUTCMonth()+1);end.setUTCDate(0);
  try{
   const [r,o]=await Promise.all([
    db.rpc("fde_attendance_month",{p_month:first,p_user_id:user}),
    db.from("fde_attendance_overrides").select("attendance_date,status").eq("user_id",user).gte("attendance_date",first).lte("attendance_date",iso(end))
   ]);
   if(r.error)throw r.error;if(o.error)throw o.error;
   if(token!==seq||parent.hidden)return;
   records=new Map((r.data||[]).map(x=>[x.attendance_date,x]));
   overrides=new Map((o.data||[]).map(x=>[x.attendance_date,x.status]));
   notice.textContent="";draw();
  }catch(e){if(token===seq)notice.textContent=e.message||"Could not load attendance."}
  finally{if(token===seq)busy=false}
 }
 function draw(){
  layout.replaceChildren();
  const calendar=el("section",null,"aac-calendar"),detail=el("section",null,"aac-detail"),nav=el("div",null,"aac-nav");
  const first=utc(month+"-01"),monthLabel=new Intl.DateTimeFormat("en-IN",{timeZone:"UTC",month:"long",year:"numeric"}).format(first);
  const prev=btn("‹",()=>shift(-1)),next=btn("›",()=>shift(1));prev.setAttribute("aria-label","Previous month");next.setAttribute("aria-label","Next month");next.disabled=month>=today().slice(0,7);
  nav.append(prev,el("strong",monthLabel),next);calendar.append(nav);
  const grid=el("div",null,"aac-grid");
  for(const name of ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"])grid.append(el("small",name));
  for(let i=0;i<first.getUTCDay();i++)grid.append(el("span"));
  const last=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
  for(let i=1;i<=last;i++){
   const date=month+"-"+String(i).padStart(2,"0"),record=records.get(date),status=record?.status||"No record";
   const b=btn("",()=>{day=date;draw()});b.className="aac-day";b.setAttribute("aria-pressed",String(date===day));b.disabled=date>today()||date<(users.find(u=>u.user_id===user)?.created_at||"").slice(0,10);
   b.append(el("strong",String(i)),el("span",status,"aac-status "+status.toLowerCase().replaceAll(" ","-")));grid.append(b)
  }
  calendar.append(grid);
  const count=s=>[...records.values()].filter(r=>r.status===s).length;
  const stats=el("div",null,"aac-stats");
  for(const status of ["Present","Absent","Excused"]){const x=el("div");x.append(el("strong",String(count(status))),el("small",status));stats.append(x)}
  calendar.append(stats);layout.append(calendar,detail);
  const record=records.get(day),status=record?.status||"No record",overridden=overrides.has(day);
  detail.append(el("h3",label(day)),el("p",status+(overridden?" · Admin correction":" · Automatic attendance"),"aac-current"));
  detail.append(el("p","First sign-in · "+time(record?.first_sign_in)+" · Last sign-in · "+time(record?.last_sign_in)));
  const quick=el("div",null,"aac-quick-status");
  for(const value of ["Present","Absent"]){
   const mark=btn("Mark "+value,()=>write(value));
   mark.className="aac-mark-"+value.toLowerCase();
   mark.disabled=status===value;
   quick.append(mark);
  }
  detail.append(quick);
  const form=el("form"),l=el("label","Attendance status"),select=el("select");
  for(const s of ["Present","Absent","Excused"])select.add(new Option(s,s));
  select.value=["Present","Absent","Excused"].includes(status)?status:"Present";
  l.append(select);const save=el("button",status==="No record"?"Add attendance":"Save correction");save.type="submit";
  form.append(l,save);form.onsubmit=e=>{e.preventDefault();write(select.value)};
  const valid=!!record||overridden;
  const remove=btn("Remove record",()=>{if(confirm("Remove this date from the student's attendance summary? Original sign-in logs will remain."))write("No record")});
  remove.disabled=!valid||status==="No record";
  const restore=btn("Restore automatic status",()=>write(null));restore.disabled=!overridden;
  const actions=el("div",null,"aac-actions");actions.append(remove,restore);detail.append(form,actions);
  for(const b of [...form.querySelectorAll("button,select"),...quick.querySelectorAll("button"),remove,restore])if(day>today()||day<(users.find(u=>u.user_id===user)?.created_at||"").slice(0,10))b.disabled=true;
  async function write(value){
   if(busy||!user)return;
   busy=true;detail.querySelectorAll("button,select").forEach(b=>b.disabled=true);notice.textContent="Saving…";
   try{
    const result=await db.rpc("admin_set_attendance_day",{p_user_id:user,p_date:day,p_status:value});
    if(result.error)throw result.error;
    await load();notice.textContent=value===null?"Automatic status restored.":"Attendance updated for the student.";
   }catch(e){notice.textContent=e.message||"Could not save attendance.";draw()}
   finally{busy=false}
  }
 }
 new MutationObserver(()=>{if(parent.hidden){initialized=false;seq++;layout.replaceChildren()}else init()}).observe(parent,{attributes:true,attributeFilter:["hidden"]});
 db.auth.onAuthStateChange(event=>{if(event==="SIGNED_OUT"){initialized=false;seq++;layout.replaceChildren()}else setTimeout(init,0)});
 init();
}
