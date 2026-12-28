const paths={
 day:"M4 5h16v16H4zM4 10h16M8 3v4M16 3v4",
 chart:"M3 20h18M6 16v-5M12 16V4M18 16V8",
 person:"M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2z",
 screen:"M3 4h18v13H3zM12 17v4M8 21h8",
 in:"M11 4h9v16h-9M3 12h12m-4-4 4 4-4 4",
 out:"M13 4H4v16h9M9 12h12m-4-4 4 4-4 4",
 save:"M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
 check:"M5 12l5 5 9-10",cross:"M6 6l12 12M18 6 6 18",clock:"M12 3a9 9 0 1 0 .01 0M12 7v5l3 2"
};
function icon(key){
 const n=document.createElementNS("http://www.w3.org/2000/svg","svg"),p=document.createElementNS(n.namespaceURI,"path");
 n.setAttribute("viewBox","0 0 24 24");n.setAttribute("aria-hidden","true");n.classList.add("at-icon","ic-"+key);
 p.setAttribute("d",paths[key]);n.append(p);return n
}
function metrics(host,items){
 host.replaceChildren();
 for(const [key,value,label] of items){
  const card=el("div");card.append(icon(key),el("strong",value),el("small",label));host.append(card)
 }
}
function csv(name,data){
 const escape=v=>'"'+String(v).replace(/^(?=\s*[=+@-])/,"'").replaceAll('"','""')+'"';
 const url=URL.createObjectURL(new Blob(["\ufeff",data.map(r=>r.map(escape).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}));
 const a=el("a");a.href=url;a.download=name+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
function reports(host,db,account,openDay,addAbsence){
 let generation=0;
 return async function report(absences,first,last,self=false){
  const token=++generation;
  host.replaceChildren();
  if(!first)return;
  const top=el("div",null,"ar-top"),copy=el("div"),filters=el("form",null,"ar-filters"),stats=el("div",null,"ar-stats"),results=el("div",null,"at-results"),pager=el("div",null,"ar-pages"),heading=el("h3"),msg=el("p");
  copy.append(el("h2",absences?"Absences":"Attendance summary"),el("p",absences?"Official and self-reported absences are labelled separately.":(self?"Self-reported":"Official")+" records by subject. Excused classes are excluded from percentages."));
  const download=button("Export",()=>csv(absences?"absences":self?"personal-attendance":"official-attendance",output));download.prepend(icon("save"));download.disabled=true;
  top.append(copy,download);
  if(absences)top.append(button("+ Add absence",addAbsence));
  const from=input(filters,"From","date"),to=input(filters,"Through","date"),subject=input(filters,"Subject","select"),status=input(filters,"Status","select");
  from.value=first;to.value=last;
  for(const label of ["All statuses",...(absences?["Absent","Excused"]:["Present","Absent","Excused"])])status.add(new Option(label,label==="All statuses"?"":label));
  subject.setAttribute("aria-label","Subject");status.setAttribute("aria-label","Status");
  const apply=el("button","Apply");apply.type="submit";filters.append(button("Clear filters",()=>{from.value=first;to.value=last;status.value=subject.value="";query()}),apply);
  msg.setAttribute("role","status");host.append(top,filters,msg,stats,heading,results,pager);
  let output=[],page=0,all=[],request=0;
  function display(){
   const rows=all.filter(x=>(!subject.value||x.subject===subject.value)&&(!status.value||x.status===status.value));
   const count=value=>rows.filter(x=>x.status===value).length;
   const groups=new Map();
   for(const x of rows){
    if(!groups.has(x.subject))groups.set(x.subject,{Present:0,Absent:0,Excused:0});
    groups.get(x.subject)[x.status]++
   }
   const own=rows.filter(x=>x.personal).length;
   metrics(stats,absences?[["person",rows.length,"Entries"],["cross",count("Absent"),"Absent"],["check",count("Excused"),"Excused"],["clock",own,"Self-reported"]]:[["chart",rows.length,"Classes"],["check",count("Present"),"Present"],["cross",count("Absent"),"Absent"],["clock",count("Excused"),"Excused"]]);
   heading.textContent=absences?"Absence records":"Attendance by subject";
   const headers=absences?["Date","Time","Subject","Staff","Source","Status","Personal note"]:["Subject","Present","Absent","Excused","Attendance"];
   const data=absences?rows.map(x=>[format(x.class_day),range(x),x.subject,x.staff,x.personal?"Self-reported":"Official",x.status,x.personal&&x.lesson?x.lesson:"—"]):
    [...groups].map(([s,x])=>[s,x.Present,x.Absent,x.Excused,x.Present+x.Absent?Math.round(x.Present*100/(x.Present+x.Absent))+"%":"—"]);
   output=[headers,...data];download.disabled=!data.length;
   const start=page*8;
   const view=data.slice(start,start+8).map((row,i)=>{
    const cells=row.slice();
    if(absences){
     cells[0]=button(row[0],()=>openDay(rows[start+i].class_day,rows[start+i].personal));
     cells[5]=el("span",row[5],"at-status "+row[5])
    }else if(row[4]!=="—"){
     const rate=el("span",row[4],"ar-rate"),bar=el("progress");bar.max=100;bar.value=parseInt(row[4]);rate.append(bar);cells[4]=rate
    }
    return cells
   });
   renderTable(results,headers,view,"No matching records in this period.");
   pager.replaceChildren();
   if(data.length>8){
    const before=button("Previous",()=>{page--;display()}),after=button("Next",()=>{page++;display()});
    before.disabled=!page;after.disabled=start+8>=data.length;
    pager.append(el("span",(start+1)+"–"+Math.min(start+8,data.length)+" of "+data.length),before,after)
   }
  }
  async function query(){
   if(!from.value||!to.value||from.value>to.value){msg.textContent="Choose a valid date range.";return}
   const id=++request;
   download.disabled=apply.disabled=true;msg.textContent="Loading records…";
   async function get(table,personal){
    const rows=[];
    for(let offset=0;;offset+=500){
     const result=await read(db.from(table).select("*").eq("student",account).gte("class_day",from.value).lte("class_day",to.value).order("class_day",{ascending:false}).order("starts").range(offset,offset+499));
     rows.push(...result.map(x=>({...x,personal})));
     if(result.length<500||token!==generation||request!==id)return rows
    }
   }
   try{
    const [official,mine]=await Promise.all([self&&!absences?[]:get("class_attendance",false),absences||self?get("personal_attendance",true):[]]);
    if(token!==generation||id!==request)return;
    all=absences?[...official,...mine].filter(x=>x.status!=="Present").sort((a,b)=>b.class_day.localeCompare(a.class_day)||a.starts.localeCompare(b.starts)):self?mine:official;
    const prior=subject.value;subject.replaceChildren(new Option("All subjects",""));
    for(const name of [...new Set(all.map(x=>x.subject))].sort())subject.add(new Option(name,name));
    if(all.some(x=>x.subject===prior))subject.value=prior;
    page=0;msg.textContent="";display()
   }catch{msg.textContent="Could not load records. Press Apply to retry."}
   finally{apply.disabled=false}
  }
  filters.onsubmit=e=>{e.preventDefault();query()};
  await query()
 }
}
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
function daySyllabus(rows,personal){
 return rows.map(r=>({
  subject:r.subject,
  topic:personal&&r.status!=="Present"?"":(r.lesson||"").trim(),
  time:range(r)
 }))
}
function showSyllabus(box,items){
 box.replaceChildren();box.hidden=!items.length;
 if(!items.length)return;
 box.append(el("h4","Syllabus for this day"));
 for(const item of items){
  const entry=el("div");
  entry.append(el("strong",item.subject),el("small",item.time),el("p",item.topic||"No syllabus topic recorded."));
  box.append(entry)
 }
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
 lesson.parentElement.firstChild.textContent=personal?"Syllabus topic or private absence reason":"Syllabus topic / lesson plan";
 lesson.placeholder="Enter the topic covered on this date";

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
 student.onchange=load;
 date.onchange=()=>{
  const keepAbsent=personal&&!original&&status.value==="Absent";
  load();if(keepAbsent)status.value="Absent"
 };
 if(personal){root.addEventListener("personal-date",e=>{if(!save.disabled){date.value=e.detail;load();if(root.dataset.absence){status.value="Absent";delete root.dataset.absence}}})}
 form.onsubmit=async e=>{
  e.preventDefault();
  if(save.disabled||!student.reportValidity()||!date.reportValidity())return;
  if(start.valueAsNumber>=end.valueAsNumber||!subject.value.trim()||!staff.value.trim()){notice.textContent="Enter a subject, staff name and an end time after the start.";return}
  const row={student:student.value,class_day:date.value,starts:start.value,ends:end.value,subject:subject.value.trim(),staff:staff.value.trim(),lesson:lesson.value.trim(),status:status.value};
  const q=db.from(table);version++;
  student.disabled=date.disabled=true;for(const f of form.elements)f.disabled=true;
  try{
   await read((original?q.update(row).eq("student",row.student).eq("class_day",row.class_day).eq("starts",original):q.insert(row)).select("starts").single());
   await load();if(!notice.textContent)notice.textContent="Attendance saved.";
   if(personal)root.dispatchEvent(new CustomEvent("personal-saved",{detail:row.class_day}))
  }catch(err){notice.textContent=err.code==="23505"?"A class already starts at this time. Edit the existing row.":err.message}
  finally{student.disabled=date.disabled=false;for(const f of form.elements)f.disabled=false}
 }
}
function visitHistory(right,db){
 const box=el("section",null,"at-visits");right.append(box);
 const drafts=new Map(),saving=new Set();
 let version=0;
 const time=new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",hour:"numeric",minute:"2-digit",second:"2-digit",hour12:true});
 function stamp(value,date){
  const t=new Date(value);
  return (india(t)===date?"":format(india(t))+" · ")+time.format(t)
 }
 async function display(date){
  const token=++version;
  box.hidden=!date;
  if(!date)return;
  const heading=el("h3","Login sessions"),status=el("p","Loading sessions…");
  status.setAttribute("role","status");box.replaceChildren(heading,status);
  try{
   const rows=await read(db.rpc("my_attendance_visits",{p_day:date}));
   if(token!==version)return;
   status.textContent=rows.length?rows.length+" login"+(rows.length===1?"":"s")+" · India time · Private remarks":"No login sessions recorded for this date.";
   if(rows.length){
    const labels=el("div",null,"at-times at-labels");
    for(const [key,label] of [["in","Login"],["out","Logout"]]){
     const cell=el("span",label);cell.prepend(icon(key));labels.append(cell)
    }
    box.append(labels)
   }
   for(const visit of rows){
    const card=el("div",null,"at-visit"),list=el("div"),editor=el("div");
    const times=el("div",null,"at-times");
    for(const [key,value] of [["Login",stamp(visit.login_at,date)],["Logout",visit.is_current?"Current session":visit.logout_at?stamp(visit.logout_at,date):"Not recorded"]]){
     const pair=el("div");pair.append(el("small",key),el("strong",value));if(key==="Login")pair.prepend(icon("screen"));times.append(pair)
    }
    const toggle=button("+ Remark",()=>{
     editor.hidden=!editor.hidden;
     toggle.setAttribute("aria-expanded",String(!editor.hidden));
     toggle.textContent=editor.hidden?"+ Remark":"Close";
     if(!editor.hidden)editor.querySelector("textarea").focus()
    });
    editor.hidden=!drafts.has(visit.sid);
    toggle.setAttribute("aria-expanded",String(!editor.hidden));
    if(!editor.hidden)toggle.textContent="Close";
    times.append(toggle);
    if(visit.is_current)times.lastElementChild.previousElementSibling.className="at-current";
    card.append(times,list,editor);box.append(card);
    function edit(parent,item){
     const id=item?.id||visit.sid;
     const area=input(parent,item?"Edit remark":"Add remark","textarea");
     area.rows=2;area.maxLength=1000;area.placeholder="What did you work on?";
     area.value=drafts.get(id)??item?.remark??"";
     area.oninput=()=>drafts.set(id,area.value);
     const msg=el("span");msg.setAttribute("role","status");
     const save=button(item?"Save changes":"Save remark",async()=>{
      if(saving.has(id))return;
      const remark=area.value.trim();
      if(!remark){msg.textContent="Enter a remark first.";area.focus();return}
      saving.add(id);save.disabled=area.disabled=true;msg.textContent="Saving…";
      try{
       const q=db.from("attendance_remarks");
       const saved=await read((item?q.update({remark}).eq("id",item.id).eq("sid",visit.sid):q.insert({sid:visit.sid,remark})).select("id,remark,created_at").single());
       drafts.delete(id);
       if(token!==version){if(box.isConnected&&!box.hidden&&box.dataset.date===date)display(date);return}
       if(item){Object.assign(item,saved);renderItem(parent,item)}
       else{append(saved);area.value="";msg.textContent="";if(!editor.hidden)toggle.click();toggle.focus()}
      }catch(e){msg.textContent=e.message||"Could not save. Please retry."}
      finally{saving.delete(id);save.disabled=area.disabled=false}
     });
     parent.append(save,msg);
     if(item)parent.append(button("Cancel",()=>{if(!saving.has(id)){drafts.delete(id);renderItem(parent,item)}}))
    }
    function renderItem(row,item){
     row.replaceChildren(el("small",stamp(item.created_at,date)),el("p",item.remark),button("Edit",()=>{
      row.replaceChildren();edit(row,item);row.querySelector("textarea").focus()
     }))
    }
    function append(item){
     const row=el("div",null,"at-remark");list.append(row);renderItem(row,item)
    }
    for(const item of visit.remarks||[])append(item);
    edit(editor);
   }
  }catch(e){
   if(token!==version)return;
   status.textContent="Could not load sessions. ";status.append(button("Retry",()=>display(date)))
  }
 }
 return date=>{box.dataset.date=date||"";display(date)}
}
export async function calendar(root,db,account){
 const user=(await read(db.auth.getUser())).user;
 let today=india(new Date());
 const registered=user.created_at?india(new Date(user.created_at)):today;
 const logins=[];
 let active=new Set(),available=false;
 async function signIns(){
  const rows=[];
  for(let offset=0;;offset+=500){
   const rpc=db.rpc("placement_attendance");
   const batch=await read(rpc.range?rpc.range(offset,offset+499):rpc);
   rows.push(...batch.filter(x=>x.student===user.email));
   if(batch.length<500||!rpc.range)return rows
  }
 }
 function missedLogin(date){
  return available&&date>=registered&&date<today&&!active.has(date)
 }
 function signLabel(date){
  if(date<registered||date>today||!available)return "";
  return active.has(date)?"Signed in":missedLogin(date)?"Absent · No login":"Login pending"
 }
 let local={};try{local=JSON.parse(localStorage.getItem("fde.focus."+account)||"{}")||{}}catch{}
 const sync=await db.from("study_focus_log").select("study_date,minutes,session_id,topic").eq("student",account).order("study_date",{ascending:false}).limit(1000);
 const sessions=[...new Map([...(sync.data||[]),...(local.pending||[])].map(x=>[x.session_id,x])).values()];
 const minutes={...(sync.error?local.days:local.legacy||local.days)};
 if(!sync.error)for(const r of sessions)minutes[r.study_date]=(minutes[r.study_date]||0)+r.minutes;
 const personal=el("details",null,"at-personal");
 personal.append(el("summary","My attendance entries"));
 await register(personal,db,user.id);
 const layout=el("div",null,"at-layout"),left=el("div",null,"at-panel"),right=el("div",null,"at-panel"),nav=el("div",null,"at-nav"),grid=el("div",null,"at-grid"),summary=el("div",null,"at-stats"),tabs=el("div",null,"at-tabs"),title=el("h3"),detail=el("div",null,"at-results"),note=el("p"),message=el("p");
 title.setAttribute("aria-live","polite");message.setAttribute("role","status");
 const picker=el("input");picker.type="month";picker.setAttribute("aria-label","Month");picker.value=picker.max=today.slice(0,7);
 const prev=button("‹",()=>shift(-1)),next=button("›",()=>shift(1));
 prev.setAttribute("aria-label","Previous month");next.setAttribute("aria-label","Next month");
 nav.append(prev,picker,next);
 const legend=el("div",null,"at-legend");
 for(const [style,label] of [["Present","Present"],["Absent","Absent"],["Mixed","Mixed / excused"]])legend.append(el("span",label,style));
 const todayButton=button("Today",async()=>{
  picker.value=india(new Date()).slice(0,7);mode="Month View";await load()
 });
 nav.insertBefore(todayButton,next);
 const column=el("div",null,"at-column"),totals=el("section",null,"at-panel at-daily"),caption=el("h3"),dashboard=el("div",null,"ar-report");
 left.append(nav,grid,legend);totals.append(caption,summary);column.append(left,totals);
 const monthly=el("section",null,"at-monthly");monthly.setAttribute("aria-live","polite");
 const head=el("div",null,"at-heading");
 const syllabus=el("div",null,"at-syllabus");
 head.append(title,note,syllabus);right.append(tabs,head);
 const search=input(right,"Search classes","search");
 search.placeholder="Search subject, staff or lesson";
 search.parentElement.className="at-search";
 right.append(detail);
 const visits=visitHistory(right,db);
 right.append(personal);
 const source=el("div",null,"at-source"),sourceNote=el("small");
 const mine=button("My entries",()=>changeSource(true)),official=button("Official",()=>changeSource(false));
 source.append(mine,official,sourceNote);
 right.append(dashboard);layout.append(column,right);root.append(source,message,layout);
 let selected=today,mode="Month View",records=[],dates=[],version=0,failed=false;
 let selfView=null,personalRows=[],officialRows=[];
 function changeSource(value){
  selfView=value;updateCalendar()
 }
 personal.addEventListener("personal-saved",event=>{
  selfView=true;mode="Month View";picker.value=event.detail.slice(0,7);load(event.detail)
 });
 async function openDay(date,self=false,adding=false){
  selfView=self;
  if(picker.value===date.slice(0,7)){
   selected=date;mode="Month View";updateCalendar()
  }
  if(picker.value!==date.slice(0,7)){
   picker.value=date.slice(0,7);mode="Month View";await load()
  }
  select(date);
  if(self){
   if(adding)personal.dataset.absence="1";
   if(personal.open)syncPersonal();else personal.open=true;
   requestAnimationFrame(()=>personal.scrollIntoView({block:"start"}))
  }
 }
 const report=reports(dashboard,db,account,openDay,()=>openDay(selected>today?today:selected,true,true));
 function shift(n){
  const d=new Date(picker.value+"-01T00:00:00Z");d.setUTCMonth(d.getUTCMonth()+n);
  picker.value=d.toISOString().slice(0,7);load()
 }
 function show(name){
  mode=name;search.value="";visits(mode==="Month View"?selected:null);
  for(const b of tabs.children)b.setAttribute("aria-pressed",String(b.dataset.mode===name));
  const daily=mode==="Month View";
  layout.classList.toggle("at-reporting",!daily);
  personal.hidden=column.hidden=head.hidden=detail.hidden=!daily;
  dashboard.hidden=daily;
  monthly.querySelector("details")?.toggleAttribute("open",name==="Absent Days");
  if(daily)totals.append(monthly);else right.insertBefore(monthly,dashboard);
  source.hidden=name==="Absent Days";
  report(name==="Absent Days",daily?null:dates[0],dates.at(-1),selfView);
  if(!daily){search.parentElement.hidden=true;return}
  for(const b of grid.querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.day===selected&&name==="Month View"));
  draw()
 }
 for(const [name,label] of [["Month View","Day view"],["Attendance Summary","Summary"],["Absent Days","Absences"]]){
  const tab=button(label,()=>show(name));tab.dataset.mode=name;tab.prepend(icon(name==="Month View"?"day":name==="Attendance Summary"?"chart":"person"));tabs.append(tab)
 }
 function syncPersonal(){
  if(selected<=today)personal.dispatchEvent(new CustomEvent("personal-date",{detail:selected}))
 }
 personal.ontoggle=()=>{if(personal.open)syncPersonal()};
 function select(date){
  selected=date;show("Month View");if(personal.open)syncPersonal();
  if(right.getBoundingClientRect().top>window.innerHeight-340||right.getBoundingClientRect().top<0)right.scrollIntoView({block:"start"})
 }
 function draw(){
  const term=search.value.toLowerCase().trim();
  const filter=rows=>rows.filter(r=>r.some(s=>String(s).toLowerCase().includes(term)));
  const empty=failed?"Class attendance unavailable.":term?"No matches.":"No class records for this month.";
  note.textContent="";title.textContent=mode;
  search.parentElement.hidden=!records.some(r=>mode==="Month View"?r.class_day===selected:mode==="Absent Days"?r.status==="Absent":true);
  if(mode==="Month View"){
   title.textContent=new Date(selected+"T12:00:00Z").toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
   title.prepend(icon("day"));
   caption.replaceChildren("Attendance summary ",el("span",new Date(selected+"T12:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"})));
   const dayRows=records.filter(r=>r.class_day===selected);
   showSyllabus(syllabus,daySyllabus(dayRows,selfView));
   const attended=dayRows.filter(r=>r.status==="Present").length,missed=dayRows.filter(r=>r.status==="Absent").length;
   const rate=attended+missed?Math.round(attended*100/(attended+missed))+"%":"—";
   metrics(summary,[["person",rate,"Attendance"],["check",failed?"—":attended,"Present"],["cross",failed?"—":missed,"Absent"]]);
   if(!dayRows.length&&!failed&&(missedLogin(selected)||active.has(selected))){
    caption.firstChild.textContent="Sign-in attendance ";
    const absent=missedLogin(selected);
    metrics(summary,[["person",absent?"0%":"100%","Attendance"],["check",absent?0:1,"Present"],["cross",absent?1:0,"Absent"]]);
   }
   const sign=signLabel(selected);
   const topics=sessions.filter(r=>r.study_date===selected&&r.topic).map(r=>r.topic);
   note.textContent=[selected===today?"Today":"",sign,minutes[selected]?minutes[selected]+" study minutes":"",...new Set(topics)].filter(Boolean).join(" · ");
   const rows=filter(dayRows.map(r=>[range(r),r.subject,r.staff,r.lesson||"—",r.status]));
   const showReason=selfView&&dayRows.some(r=>r.status!=="Present"&&r.lesson);
   renderTable(detail,["Time","Subject","Staff",...(showReason?["Private note"]:[]),"Status"],
    rows.map(([time,subject,staff,lesson,status])=>[time,subject,staff,...(showReason?[status==="Present"?"—":lesson]:[]),el("span",status,"at-status "+status)]),
    failed||term?empty:"No classes recorded for this date.");
  }
 }
 async function load(savedDay){
  today=india(new Date());picker.max=today.slice(0,7);
  if(!picker.value||!picker.checkValidity()){picker.value=today.slice(0,7)}
  const token=++version,m=picker.value,first=new Date(m+"-01T00:00:00Z"),last=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
  next.disabled=m>=picker.max;
  selected=typeof savedDay==="string"?savedDay:m===picker.max?today:m+"-01";
  dates=Array.from({length:last},(_,i)=>m+"-"+String(i+1).padStart(2,"0"));
  visits(null);grid.replaceChildren();detail.replaceChildren();title.textContent="Loading…";summary.textContent=note.textContent=message.textContent="";records=[];failed=false;
  monthly.replaceChildren();syllabus.hidden=true;
  const history=signIns().catch(()=>null);
  try{
   const monthRows=table=>read(db.from(table).select("*").eq("student",account).gte("class_day",dates[0]).lte("class_day",dates.at(-1)).order("class_day").order("starts"));
   const [officialData,mineData]=await Promise.all([monthRows("class_attendance"),monthRows("personal_attendance")]);
   if(token!==version)return;
   officialRows=officialData;personalRows=mineData;
   if(selfView===null)selfView=mineData.length>0&&!officialData.length;
  }catch(e){
   if(token!==version)return;
   failed=true;personalRows=[];officialRows=[];message.textContent="Could not load attendance. ";message.append(button("Retry",()=>load(selected)))
  }
  const data=await history;
  if(token!==version)return;
  available=data!==null;
  logins.splice(0,logins.length,...(data||[]));
  active=new Set(logins.map(x=>x.attendance_day));
  root.dispatchEvent(new CustomEvent("attendance-refresh"));
  updateCalendar(typeof savedDay==="string")
 }
 function updateCalendar(afterSave=false){
  const first=new Date(dates[0]+"T00:00:00Z");
  grid.replaceChildren();
  records=selfView?personalRows:officialRows;
  mine.textContent="My entries ("+personalRows.length+")";
  official.textContent="Official ("+officialRows.length+")";
  mine.setAttribute("aria-pressed",String(!!selfView));official.setAttribute("aria-pressed",String(!selfView));
  sourceNote.textContent=selfView?"Self-reported · Private":"Staff-recorded classes";
  for(const name of ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"])grid.append(el("small",name));
  for(let i=0;i<first.getUTCDay();i++)grid.append(el("span"));
  let eligible=0,present=0,best=0,streak=0;
  for(const date of dates){
   const dayRows=records.filter(r=>r.class_day===date);
   const b=button(Number(date.slice(-2)),()=>select(date)),states=new Set(dayRows.map(r=>r.status));
   b.dataset.day=date;
   if(date===today)b.setAttribute("aria-current","date");
   const status=states.size>1?"Mixed":([...states][0]||"");
   if(status)b.className=status;
   if(available&&date>=registered&&(date<today||date===today&&active.has(date))){eligible++;if(active.has(date)){present++;best=Math.max(best,++streak)}else streak=0}
   b.setAttribute("aria-label",[format(date),status,signLabel(date),minutes[date]?minutes[date]+" minutes":""].filter(Boolean).join(", "));
   const items=daySyllabus(dayRows,selfView);
   if(items.length){
    const first=items.find(x=>x.topic)||items[0];
    const preview=el("span",first.topic||first.subject,"at-preview");
    b.append(preview);
    if(items.length>1)b.append(el("span","+"+(items.length-1),"at-more"));
    const text=items.map(x=>[x.subject,x.topic].filter(Boolean).join(" · ")).join("\n");
    b.title=text;b.setAttribute("aria-label",b.getAttribute("aria-label")+", "+text)
   }
   if(missedLogin(date)){
    if(!status)b.classList.add("Absent");
    b.append(el("small",items.length?"Login absent":"Absent","at-no-login"));
    b.title=[b.title,"Absent · No login recorded"].filter(Boolean).join("\n");
   }
   if(active.has(date))b.classList.add("at-login");
   grid.append(b)
  }
  const month=first.toLocaleDateString("en-GB",{month:"long",year:"numeric",timeZone:"UTC"});
  monthly.replaceChildren(el("strong",month+" · Sign-ins"));
  if(!available)monthly.append(el("p","Login history unavailable."),button("Retry",()=>load(selected)));
  else if(!eligible)monthly.append(el("p","No eligible days yet."));
  else{
   monthly.append(el("p",present+" / "+eligible+" days ("+Math.round(present*100/eligible)+"%) · "+(eligible-present)+" absent"),
    el("small","Best streak "+best+(best===1?" day":" days")+" · India time"));
  }
  const missedDates=dates.filter(missedLogin);
  if(missedDates.length){
   const list=el("details",null,"at-missed");
   list.append(el("summary","Absent dates · No login"));
   for(const date of missedDates)list.append(button(format(date),()=>select(date)));
   monthly.append(list)
  }
  if(sync.error)monthly.append(el("small","Local study minutes only"));
  show(mode);if(personal.open&&!afterSave)syncPersonal()
 }
 const rollover=setInterval(()=>{
  if(!layout.isConnected){clearInterval(rollover);return}
  if(today!==india(new Date())){
   const follow=selected===today;
   if(follow)picker.value=india(new Date()).slice(0,7);
   load(follow?undefined:selected)
  }
 },60000);
 picker.onchange=load;search.oninput=draw;await load();return logins
}
