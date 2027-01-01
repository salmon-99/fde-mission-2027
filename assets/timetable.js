const FIELDS="id,class_date,start_time,end_time,subject,content,room,instructor,updated_at";
const slots=[["08:00","08:55"],["08:55","09:50"],["09:50","10:45"],["10:45","11:40"],["11:40","12:35"],["12:35","13:30"],["13:30","14:25"],["14:25","15:20"]];
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const btn=(text,fn)=>{const b=el("button",text);b.type="button";b.onclick=fn;return b};
const iso=d=>new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(d).reduce((a,p)=>(a[p.type]=p.value,a),{});
const today=()=>{const p=iso(new Date());return p.year+"-"+p.month+"-"+p.day};
const add=(date,n)=>{const d=new Date(date+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const monday=date=>add(date,-((new Date(date+"T12:00:00Z").getUTCDay()+6)%7));
const short=t=>String(t||"").slice(0,5);
const formatTime=t=>{const [h,m]=short(t).split(":").map(Number);return (h%12||12)+":"+String(m).padStart(2,"0")+(h>=12?" PM":" AM")};
const dayLabel=d=>new Date(d+"T12:00:00Z").toLocaleDateString("en-IN",{timeZone:"UTC",weekday:"long",day:"numeric",month:"short"});
async function read(q){const {data,error}=await q;if(error)throw error;return data}
function mount(host,{db,account,admin}){
 if(host.dataset.mounted)return;host.dataset.mounted="1";host.classList.add("tt-workspace");
 let selected=(!admin&&document.getElementById("day")?.value)||today(),week=selected,request=0,shared=[],personal=[];
 const head=el("header",null,"tt-header"),brand=el("div",null,"tt-brand"),title=el("div",null,"tt-title"),controls=el("div",null,"tt-controls"),date=el("input"),status=el("p",null,"tt-status"),body=el("div",null,"tt-scroll");
 let daysShown=3;
 brand.append(el("small","FDE MISSION 2027"),el("strong","Study timetable"));
 title.append(el("h2",admin?"Class timetable":"Weekly study timetable"),el("p",admin?"Manage shared classes":"Student timetable · Personal edits stay private"));
 date.type="date";date.value=selected;date.setAttribute("aria-label","Choose first timetable date");
 const range=el("strong",null,"tt-range");title.append(range);
 const view=el("select");view.setAttribute("aria-label","Number of days shown");
 for(const n of [3,5,7]){const o=el("option",n+" days");o.value=n;view.append(o)}
 view.onchange=()=>{daysShown=Number(view.value);load()};
 controls.append(btn("‹ Previous",()=>move(-daysShown)),date,btn("Next ›",()=>move(daysShown)),view);
 const top=el("div",null,"tt-top"),legend=el("div",null,"tt-legend");
 legend.append(el("span","Scheduled","tt-key-scheduled"),el("span","Personal","tt-key-personal"),el("span","Future","tt-key-future"));
 top.append(brand,legend);head.append(top,title,controls);status.setAttribute("role","status");
 host.replaceChildren(head,status,body);
 const tools=el("div",null,"tt-tools");
 tools.append(btn(admin?"＋ Add class":"＋ Add personal block",()=>edit({class_date:selected,start_time:"08:00",end_time:"08:55",subject:"",content:"",room:"",instructor:""},null)));
 host.insertBefore(tools,status);

 function move(n){selected=add(selected,n);week=selected;date.value=selected;load()}
 date.onchange=()=>{if(!date.value)return;selected=date.value;week=selected;load()};
 if(!admin)document.addEventListener("change",e=>{
  if(!host.isConnected)return;
  if(e.target.id==="day"&&e.target.value){selected=e.target.value;date.value=selected;week=selected;load()}
 });
 async function load(){
  const rev=++request,end=add(week,daysShown-1);
  range.textContent=dayLabel(week)+" – "+dayLabel(end);
  status.textContent="Loading timetable…";
  try{
   const queries=[db.from("fde_timetable_classes").select(FIELDS+",active").eq("active",true).gte("class_date",week).lte("class_date",end).order("start_time")];
   if(!admin)queries.push(db.from("fde_timetable_personal").select(FIELDS+",shared_id").eq("owner_id",account).gte("class_date",week).lte("class_date",end));
   const result=await Promise.all(queries.map(read));
   if(rev!==request||!host.isConnected)return;
   shared=result[0];personal=result[1]||[];status.textContent=shared.length||personal.length?"":"No classes scheduled for these dates.";draw()
  }catch(e){if(rev===request){status.textContent="Could not load timetable. "+(e.message||"Try again.");body.replaceChildren(btn("Retry",load))}}
 }
 function isBlankDay(d){return d>="2027-01-01"&&d<="2027-05-31"&&[2,3,4].includes(new Date(d+"T12:00:00Z").getUTCDay())}
 function draw(){
  const days=Array.from({length:daysShown},(_,i)=>add(week,i));
  // A personal override replaces its shared class for this student only.
  const overrides=new Map(personal.filter(x=>x.shared_id).map(x=>[x.shared_id,x]));
  const entries=shared.map(x=>overrides.get(x.id)||x).concat(personal.filter(x=>!x.shared_id));
  const hasDaytimeBlank=days.some(d=>isBlankDay(d));
  const daytimeSlots=Array.from({length:7},(_,i)=>String(9+i).padStart(2,"0")+":00|"+String(10+i).padStart(2,"0")+":00");
  const times=[...new Set([...(entries.length?[]:slots.map(x=>x.join("|"))),...(hasDaytimeBlank?daytimeSlots:[]),...entries.map(x=>short(x.start_time)+"|"+short(x.end_time))])].sort();
  const table=el("table",null,"tt-table"),thead=el("thead"),tr=el("tr"),first=el("th","Time slot");
  first.scope="col";tr.append(first);
  for(const d of days){const h=el("th",null,d===selected?"tt-selected":"");h.scope="col";h.append(el("strong",new Date(d+"T12:00:00Z").toLocaleDateString("en-IN",{weekday:"long",timeZone:"UTC"})),el("small",d.split("-").reverse().join("-")));tr.append(h)}
  thead.append(tr);table.append(thead);
  const tbody=el("tbody");
  for(const slot of times){
   const [start,end]=slot.split("|"),row=el("tr"),h=el("th");h.scope="row";h.append(el("span",formatTime(start)),el("small","to"),el("span",formatTime(end)));row.append(h);
   for(const d of days){
    const cell=el("td"),items=entries.filter(x=>x.class_date===d&&short(x.start_time)===start&&short(x.end_time)===end);
    for(const item of items){
     const card=el("article",null,"tt-class"),isPersonal=!!item.shared_id||personal.some(p=>p.id===item.id);
     if(isPersonal)card.classList.add("tt-personal");else if(d>today())card.classList.add("tt-future");
     const source=isPersonal?{personal:item}:{shared:item};
     const open=btn(item.subject,()=>details(item,source,d));open.className="tt-class-link";open.setAttribute("aria-label","View "+item.subject+" details");
     card.append(open);
     if(item.instructor)card.append(el("small","{"+item.instructor+"}"));
     if(item.room)card.append(el("small","["+item.room+"]"));
     cell.append(card)
    }
    if(!items.length&&isBlankDay(d)&&start>="09:00"&&end<="16:00"){row.append(cell);continue}
    if(!items.length)cell.append(btn("＋",()=>edit({class_date:d,start_time:start,end_time:end,subject:"",content:"",room:"",instructor:""},null)));
    if(!items.length)cell.firstElementChild.setAttribute("aria-label","Add block on "+dayLabel(d)+" at "+formatTime(start));
    row.append(cell)
   }
   tbody.append(row)
  }
  table.append(tbody);body.replaceChildren(table)
 }
 function details(item,source,d){
  const dialog=el("dialog",null,"tt-dialog"),content=el("div",null,"tt-detail"),heading=el("h2",item.subject);
  heading.id="tt-detail-title";dialog.setAttribute("aria-labelledby",heading.id);
  content.append(heading,el("p",dayLabel(d)+" · "+formatTime(item.start_time)+" – "+formatTime(item.end_time)));
  if(item.content)content.append(el("p",item.content));
  if(item.instructor||item.room)content.append(el("p",[item.instructor,item.room].filter(Boolean).join(" · ")));
  const actions=el("div",null,"tt-tools");
  actions.append(btn("Edit",()=>{dialog.close();edit(item,source)}));
  if(!admin)actions.append(btn("Add to daily plan",()=>{
   if(typeof window.addTimetableToDailyPlan!=="function"){status.textContent="Daily planner is unavailable.";return}
   const added=window.addTimetableToDailyPlan(d,item);status.textContent=added?"Added to daily planner.":"Already in daily planner.";dialog.close()
  }));
  actions.append(btn("Close",()=>dialog.close()));content.append(actions);dialog.append(content);document.body.append(dialog);
  dialog.onclose=()=>dialog.remove();dialog.showModal()
 }
 function edit(item,source){
  const dialog=el("dialog",null,"tt-dialog"),form=el("form"),title=el("h2",source?"Edit timetable block":"Add timetable block"),status=el("p");
  status.setAttribute("role","status");title.id="tt-dialog-title";dialog.setAttribute("aria-labelledby",title.id);
  form.append(title,el("p",admin?"Changes will be visible to students.":"Changes are private to your account."));
  const fields={};
  for(const [key,label,type,max] of [["class_date","Date","date"],["start_time","Start time","time"],["end_time","End time","time"],["subject","Subject","text",120],["content","Study content","textarea",1000],["room","Room","text",80],["instructor","Instructor","text",100]]){
   const l=el("label",label),f=el(type==="textarea"?"textarea":"input");if(type!=="textarea")f.type=type;
   f.value=type==="time"?short(item[key]):item[key]||"";if(max)f.maxLength=max;
   f.required=["class_date","start_time","end_time","subject"].includes(key);l.append(f);form.append(l);fields[key]=f
  }
  const actions=el("div",null,"tt-tools"),save=el("button","Save changes");save.type="submit";
  actions.append(save,btn("Cancel",()=>dialog.close()));
  if(admin&&source?.shared)actions.append(btn("Archive class",async()=>{
   if(!confirm("Archive this shared class?"))return;
   try{await read(db.from("fde_timetable_classes").update({active:false,updated_at:new Date().toISOString()}).eq("id",source.shared.id).select("id").single());dialog.close();load()}catch(e){status.textContent=e.message}
  }));
  if(!admin&&source?.personal)actions.append(btn("Remove personal edit",async()=>{
   if(!confirm("Remove this personal block or override?"))return;
   try{await read(db.from("fde_timetable_personal").delete().eq("id",source.personal.id).eq("owner_id",account).select("id").single());dialog.close();load()}catch(e){status.textContent=e.message}
  }));
  form.append(status,actions);dialog.append(form);document.body.append(dialog);
  dialog.onclose=()=>dialog.remove();dialog.showModal();
  form.onsubmit=async e=>{
   e.preventDefault();const values=Object.fromEntries(Object.entries(fields).map(([k,f])=>[k,f.value.trim()]));
   if(values.end_time<=values.start_time){status.textContent="End time must be after start time.";return}
   values.updated_at=new Date().toISOString();save.disabled=true;
   try{
    if(admin){
     const q=db.from("fde_timetable_classes");
     await read((source?.shared?q.update(values).eq("id",source.shared.id):q.insert(values)).select("id").single())
    }else{
     const q=db.from("fde_timetable_personal"),sharedId=source?.shared?.id||source?.personal?.shared_id||null;
     if(source?.personal)await read(q.update(values).eq("id",source.personal.id).eq("owner_id",account).select("id").single());
     else await read(q.insert({...values,owner_id:account,shared_id:sharedId}).select("id").single())
    }
    selected=values.class_date;week=selected;date.value=selected;dialog.close();load()
   }catch(e){status.textContent=e.message||"Could not save."}finally{save.disabled=false}
  }
 }
 load()
}
let adminClient,adminAccount,adminAllowed=false;
async function adminContext(){
 const cfg=window.FDE_SUPABASE;if(!cfg?.url||!cfg.publishableKey)return null;
 if(!adminClient){const {createClient}=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");adminClient=createClient(cfg.url,cfg.publishableKey)}
 const {data,error}=await adminClient.auth.getUser();if(error||!data.user)return null;
 const access=await adminClient.rpc("is_fde_admin");if(access.error||access.data!==true)return null;
 return {db:adminClient,account:data.user.id,admin:true}
}
function scan(){
 const student=document.getElementById("student-timetable"),admin=document.getElementById("admin-timetable");
 const ctx=window.placementTools?.learning?.();
 if(student&&!student.dataset.mounted&&ctx?.db&&ctx.account)mount(student,{...ctx,admin:false});
 if(admin&&!admin.dataset.mounted&&!admin.dataset.loading){
  admin.dataset.loading="1";adminContext().then(c=>{if(c&&admin.isConnected)mount(admin,c)}).catch(()=>{}).finally(()=>delete admin.dataset.loading)
 }
}
new MutationObserver(scan).observe(document.documentElement,{childList:true,subtree:true});
window.addEventListener("fde-learning-session",scan);scan();
