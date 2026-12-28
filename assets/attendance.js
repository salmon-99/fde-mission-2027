const india=date=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Kolkata"}).format(date);
const format=date=>date.split("-").reverse().join("-");
function el(tag,label,cls){
 const n=document.createElement(tag);if(label!=null)n.textContent=label;if(cls)n.className=cls;return n
}
function button(label,run){
 const b=el("button",label);b.type="button";b.onclick=run;return b
}
function input(root,label,type){
 const l=el("label",label),f=el(type==="select"||type==="textarea"?type:"input");
 if(f.tagName==="INPUT")f.type=type;l.append(f);root.append(l);return f
}
function clock(raw){
 const [h,m]=raw.split(":");return (+h%12||12)+":"+m+(+h<12?" AM":" PM")
}
const range=r=>clock(r.starts)+" – "+clock(r.ends);
async function read(query){const {data,error}=await query;if(error)throw error;return data}
function renderTable(root,heads,rows,empty){
 root.replaceChildren();
 if(!rows.length){root.append(el("p",empty));return}
 const grid=el("table"),head=grid.createTHead().insertRow(),body=grid.createTBody();
 for(const h of heads)head.append(el("th",h));
 for(const values of rows){
  const row=body.insertRow();
  for(const value of values){
   const cell=row.insertCell();cell.dataset.label=heads[cell.cellIndex];
   if(value instanceof Node)cell.append(value);else cell.textContent=value
  }
 }
 root.append(grid)
}
export async function register(root,db,owner=null){
 const personal=!!owner,table=personal?"personal_attendance":"class_attendance";
 const users=personal?[]:await read(db.rpc("admin_list_users"));
 const box=el("section",null,"at-register"),form=el("form"),result=el("div",null,"at-results"),notice=el("p");
 notice.setAttribute("role","status");
 const student=input(form,"Student","select"),date=input(form,"Class date","date");
 student.add(new Option("Choose student",""));
 for(const user of users)student.add(new Option(user.user_email,user.user_id));
 if(personal){
  student.add(new Option("My attendance",owner));student.value=owner;
  student.parentElement.remove()
 }
 date.value=date.max=india(new Date());
 const start=input(form,"Start","time"),end=input(form,"End","time"),subject=input(form,"Subject","text"),staff=input(form,"Staff","text"),lesson=input(form,"Lesson plan","textarea"),status=input(form,"Status","select");
 for(const s of ["Present","Absent","Excused"])status.add(new Option(s));
 for(const f of [student,date,start,end,subject,staff,status])f.required=true;
 subject.maxLength=160;staff.maxLength=120;lesson.maxLength=2000;
 const save=el("button","Add class");save.type="submit";
 let original=null,version=0;
 function reset(){
  original=null;save.textContent="Add class";start.value=end.value=subject.value=staff.value=lesson.value="";status.selectedIndex=0
 }
 form.append(save,button("Clear",reset));
 box.dataset.manage="register";
 const filter=el("div",null,"tool-row");
 if(!personal)filter.append(student.parentElement);filter.append(date.parentElement);
 box.append(el("h3",personal?"My attendance":"Class register"),el("p",personal?"Self-reported entries are private and do not change official class attendance. Choose a date to add or edit a class.":"Choose a student and date. Select Edit on an existing class or enter a new class below."),filter,notice,result,form);root.append(box);
 async function load(){
  const token=++version;reset();result.replaceChildren();notice.textContent="";
  if(!student.value||!date.value)return;
  try{
   const rows=await read(db.from(table).select("*").eq("student",student.value).eq("class_day",date.value).order("starts"));
   if(token!==version)return;
   renderTable(result,["Time","Subject","Staff","Lesson plan","Status","Edit"],rows.map(r=>[range(r),r.subject,r.staff,r.lesson||"—",r.status,button("Edit",()=>{
    original=r.starts;start.value=r.starts;end.value=r.ends;subject.value=r.subject;staff.value=r.staff;lesson.value=r.lesson;status.value=r.status;save.textContent="Save changes";start.focus()
   })]),"No classes recorded for this date.")
  }catch(e){if(token===version)notice.textContent=e.message}
 }
 student.onchange=date.onchange=load;
 if(personal){root.addEventListener("personal-date",e=>{if(!save.disabled){date.value=e.detail;load()}})}
 form.onsubmit=async e=>{
  e.preventDefault();
  if(save.disabled||!student.reportValidity()||!date.reportValidity())return;
  if(start.valueAsNumber>=end.valueAsNumber||!subject.value.trim()||!staff.value.trim()){notice.textContent="Enter a subject, staff name and an end time after the start.";return}
  const row={student:student.value,class_day:date.value,starts:start.value,ends:end.value,subject:subject.value.trim(),staff:staff.value.trim(),lesson:lesson.value.trim(),status:status.value};
  const q=db.from(table);version++;
  student.disabled=date.disabled=true;for(const f of form.elements)f.disabled=true;
  try{
   await read((original?q.update(row).eq("student",row.student).eq("class_day",row.class_day).eq("starts",original):q.insert(row)).select("starts").single());
   await load();if(!notice.textContent)notice.textContent="Attendance saved."
  }catch(err){notice.textContent=err.code==="23505"?"A class already starts at this time. Edit the existing row.":err.message}
  finally{student.disabled=date.disabled=false;for(const f of form.elements)f.disabled=false}
 }
}
export async function calendar(root,db,account){
 const user=(await read(db.auth.getUser())).user;
 const today=india(new Date()),registered=user.created_at?india(new Date(user.created_at)):today;
 const active=new Set((await read(db.rpc("placement_attendance"))).filter(x=>x.student===user.email).map(x=>x.attendance_day));
 let local={};try{local=JSON.parse(localStorage.getItem("fde.focus."+account)||"{}")||{}}catch{}
 const sync=await db.from("study_focus_log").select("study_date,minutes,session_id,topic").eq("student",account).order("study_date",{ascending:false}).limit(1000);
 const sessions=[...new Map([...(sync.data||[]),...(local.pending||[])].map(x=>[x.session_id,x])).values()];
 const minutes={...(sync.error?local.days:local.legacy||local.days)};
 if(!sync.error)for(const r of sessions)minutes[r.study_date]=(minutes[r.study_date]||0)+r.minutes;
 const personal=el("details",null,"at-personal");
 personal.append(el("summary","Add or edit my attendance"));root.append(personal);
 await register(personal,db,user.id);
 const layout=el("div",null,"at-layout"),left=el("div",null,"at-panel"),right=el("div",null,"at-panel"),nav=el("div",null,"at-nav"),grid=el("div",null,"at-grid"),summary=el("p"),tabs=el("div",null,"at-tabs"),title=el("h3"),detail=el("div",null,"at-results"),note=el("p"),message=el("p");
 title.setAttribute("aria-live","polite");message.setAttribute("role","status");
 const picker=el("input");picker.type="month";picker.setAttribute("aria-label","Month");picker.value=picker.max=today.slice(0,7);
 const prev=button("‹",()=>shift(-1)),next=button("›",()=>shift(1));
 prev.setAttribute("aria-label","Previous month");next.setAttribute("aria-label","Next month");
 nav.append(prev,picker,next);
 left.append(nav,grid,el("small","Green · Present   /   Red · Absent   /   Amber · Mixed or excused"),summary);
 right.append(tabs,title,note);const search=input(right,"Search","search");right.append(detail);
 layout.append(left,right);root.append(message,layout);
 let selected=today,mode="Month View",records=[],dates=[],version=0,failed=false;
 function shift(n){
  const d=new Date(picker.value+"-01T00:00:00Z");d.setUTCMonth(d.getUTCMonth()+n);
  picker.value=d.toISOString().slice(0,7);load()
 }
 function show(name){
  mode=name;search.value="";
  for(const b of tabs.children)b.setAttribute("aria-pressed",String(b.textContent===name));
  for(const b of grid.querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.day===selected&&name==="Month View"));
  draw()
 }
 for(const name of ["Attendance Summary","Absent Days","Month View"])tabs.append(button(name,()=>show(name)));
 function syncPersonal(){
  if(selected<=today)personal.dispatchEvent(new CustomEvent("personal-date",{detail:selected}))
 }
 personal.ontoggle=()=>{if(personal.open)syncPersonal()};
 function select(date){
  selected=date;show("Month View");if(personal.open)syncPersonal();
  if(right.getBoundingClientRect().top>window.innerHeight-340)right.scrollIntoView({block:"start"})
 }
 function draw(){
  const term=search.value.toLowerCase().trim();
  const filter=rows=>rows.filter(r=>r.some(s=>String(s).toLowerCase().includes(term)));
  const empty=failed?"Class attendance unavailable.":term?"No matches.":"No class records for this month.";
  note.textContent="";title.textContent=mode;
  if(mode==="Month View"){
   title.textContent="Official attendance · "+format(selected);
   const sign=active.has(selected)?"Signed in":selected>today||selected<registered?"":"No sign-in recorded";
   const topics=sessions.filter(r=>r.study_date===selected&&r.topic).map(r=>r.topic);
   note.textContent=[sign,minutes[selected]?minutes[selected]+" study minutes":"",...new Set(topics)].filter(Boolean).join(" · ");
   const rows=filter(records.filter(r=>r.class_day===selected).map(r=>[range(r),r.subject,r.staff,r.lesson||"—",r.status]));
   renderTable(detail,["Time","Subject","Staff","Lesson plan","Status"],rows.map(([time,subject,staff,lesson,status])=>[time,subject,staff,lesson,el("span",status,"at-status "+status)]),failed||term?empty:"No classes recorded for this date.")
  }else if(mode==="Absent Days"){
   const rows=filter(records.filter(r=>r.status==="Absent").map(r=>[format(r.class_day),range(r),r.subject,r.staff,r.class_day]));
   renderTable(detail,["Date","Time","Subject","Staff"],rows.map(([label,time,subject,staff,d])=>[button(label,()=>select(d)),time,subject,staff]),failed||term?empty:"No recorded absences this month.")
  }else{
   const totals=new Map();
   for(const r of records){
    if(!totals.has(r.subject))totals.set(r.subject,{Present:0,Absent:0,Excused:0});
    totals.get(r.subject)[r.status]++
   }
   note.textContent="Excused classes are excluded from the percentage.";
   renderTable(detail,["Subject","Present","Absent","Excused","Attendance"],filter([...totals].map(([s,x])=>[s,x.Present,x.Absent,x.Excused,x.Present+x.Absent?Math.round(x.Present*100/(x.Present+x.Absent))+"%":"—"])),empty)
  }
 }
 async function load(){
  if(!picker.value||!picker.checkValidity()){picker.value=today.slice(0,7)}
  const token=++version,m=picker.value,first=new Date(m+"-01T00:00:00Z"),last=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
  next.disabled=m>=picker.max;
  selected=m===picker.max?today:m+"-01";
  dates=Array.from({length:last},(_,i)=>m+"-"+String(i+1).padStart(2,"0"));
  grid.replaceChildren();detail.replaceChildren();title.textContent="Loading…";summary.textContent=note.textContent=message.textContent="";records=[];failed=false;
  try{
   const rows=await read(db.from("class_attendance").select("*").eq("student",account).gte("class_day",dates[0]).lte("class_day",dates.at(-1)).order("class_day").order("starts"));
   if(token!==version)return;
   records=rows;
  }catch(e){if(token!==version)return;failed=true;message.textContent="Could not load class records. ";message.append(button("Retry",load))}
  for(const name of ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"])grid.append(el("small",name));
  for(let i=0;i<first.getUTCDay();i++)grid.append(el("span"));
  let eligible=0,present=0,best=0,streak=0;
  for(const date of dates){
   const b=button(Number(date.slice(-2)),()=>select(date)),states=new Set(records.filter(r=>r.class_day===date).map(r=>r.status));
   b.dataset.day=date;
   const status=states.size>1?"Mixed":([...states][0]||"");
   if(status)b.className=status;
   if(date>=registered&&date<=today){eligible++;if(active.has(date)){present++;best=Math.max(best,++streak)}else streak=0}
   b.setAttribute("aria-label",[format(date),status,active.has(date)?"Signed in":"",minutes[date]?minutes[date]+" minutes":""].filter(Boolean).join(", "));
   if(active.has(date)||minutes[date])b.append(el("small",[active.has(date)?"✓":"",minutes[date]?minutes[date]+"m":""].join(" ")));
   grid.append(b)
  }
  summary.textContent="✓ Portal sign-ins · "+present+" / "+eligible+" days"+(eligible?" ("+Math.round(present*100/eligible)+"%)":"")+" · Best streak "+best+" days"+(sync.error?" · Local study minutes only":"");
  show(mode);if(personal.open)syncPersonal()
 }
 picker.onchange=load;search.oninput=draw;await load()
}
