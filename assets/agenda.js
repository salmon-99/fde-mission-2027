// Date-only deadlines belong to the student's local calendar. Timed events are stored in UTC.
const pad=n=>String(n).padStart(2,"0");
const local=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join("-");
function advance(date,days){
 const d=new Date(date+"T12:00:00");d.setDate(d.getDate()+days);return local(d)
}
const utc=t=>new Date(t).toISOString().replace(/[-:]/g,"").replace(/\.\d+Z$/,"Z");
const escape=value=>String(value).replaceAll("\\","\\\\").replace(/\r\n?|\n/g,"\\n").replace(/[,;]/g,x=>"\\"+x);
function fold(s){
 const enc=new TextEncoder();let str="",size=0;
 for(const c of s){const n=enc.encode(c).length;if(size+n>75){str+="\r\n ";size=1}str+=c;size+=n}
 return str
}
export function calendar(rows,now=Date.now()){
 const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//FDE Mission//My Agenda//EN","CALSCALE:GREGORIAN"];
 for(const x of rows){
  lines.push("BEGIN:VEVENT","UID:"+x.uid+"@fde-mission","DTSTAMP:"+utc(now),"SUMMARY:"+escape(x.kind+" · "+x.title),"CLASS:PRIVATE");
  if(x.timed)lines.push("DTSTART:"+utc(x.start),"DTEND:"+utc(x.end));
  else lines.push("DTSTART;VALUE=DATE:"+x.date.replaceAll("-",""),"DTEND;VALUE=DATE:"+advance(x.date,1).replaceAll("-",""));
  if(x.place)lines.push("LOCATION:"+escape(x.place));
  lines.push("END:VEVENT")
 }
 return [...lines,"END:VCALENDAR",""].map(fold).join("\r\n")
}
export function buildAgenda(data,now=Date.now()){
 const today=local(new Date(now)),rows=[],apps=new Map(data.applications.map(a=>[a.id,a])),drives=new Map(data.drives.map(d=>[d.id,d]));
 const company=a=>drives.get(a.drive)?.company||"Campus drive";
 const add=(kind,title,when,id,page,minutes=0,place="")=>{
  const timed=minutes>0,start=Date.parse(timed?when:when+"T00:00:00");
  if(!Number.isFinite(start))return;
  const date=timed?local(new Date(start)):when;
  const end=start+minutes*60000;
  if(timed&&end<=now)return;
  rows.push({kind,title,date,start,end,timed,id,page,place,uid:kind+"-"+encodeURIComponent(id),live:timed&&start<=now,overdue:date<today&&(!timed||end<=now)})
 };
 for(const t of data.goals)if(!t.done)add("Goal",t.title,t.due,t.id,"Goals and Rewards");
 for(const t of data.reviews)add("Revision",t.topic,t.due,t.topic,"Daily Coding");
 for(const e of data.exams)if(!e.submitted&&e.score==null)add("Exam",e.title,e.starts_at,e.id,"Campus Exams",e.minutes,e.venue);
 for(const r of data.rounds){
  const app=apps.get(r.application);
  if(app&&r.booked&&r.outcome==="Pending")add("Interview",company(app)+" · "+r.label,r.starts,r.id,"Hiring Desk",30,r.location)
 }
 for(const d of data.decisions){
  const a=apps.get(d.application);
  if(a&&a.result==="Selected"&&!a.response&&d.deadline&&Date.parse(d.deadline)>now)add("Offer",company(a)+" · Respond by this time",d.deadline,a.id,"Campus Registration",1)
 }
 const registered=new Set(data.applications.map(a=>a.drive));
 for(const m of data.matches){
  const d=drives.get(m.drive);
  if(d?.published&&d.deadline>=today&&!registered.has(d.id))add("Drive",d.company+" · "+d.role,d.deadline,d.id,"Campus Registration")
 }
 const meetings=rows.filter(x=>["Interview","Exam"].includes(x.kind));
 for(const a of meetings)a.clash=meetings.some(b=>a!==b&&a.start<b.end&&b.start<a.end);
 return rows.sort((a,b)=>Number(b.live)-Number(a.live)||a.start-b.start||a.title.localeCompare(b.title))
}
export async function agendaData({db,account,checked}){
 const read=async q=>checked(await q),mine=(name,col,fields)=>db.from(name).select(fields).eq(col,account);
  const queries={goals:mine("edu_tasks","student","id,title,due,done").eq("done",false),reviews:mine("career_reviews","student","topic,due"),exams:db.rpc("campus_my_exams"),applications:mine("campus_applications","student","id,drive,response,result"),matches:mine("career_matches","student","drive"),drives:db.from("placement_drives").select("id,company,role,deadline,published")};
  const next={},failed=[];
  async function take([k,q]){try{next[k]=await read(q)||[]}catch{next[k]=[];failed.push(k)}}
  await Promise.all(Object.entries(queries).map(take));
  const ids=next.applications.map(x=>x.id);
  next.rounds=[];next.decisions=[];
  if(ids.length)await Promise.all([take(["rounds",db.from("hiring_rounds").select("id,application,label,location,starts,outcome,booked").in("application",ids)]),take(["decisions",db.from("launch_decisions").select("application,deadline").in("application",ids)])]);
 return {next,failed}
}
export async function agenda(root,{db,account,node,action,field,checked,navigate}){
 const read=async q=>checked(await q);
 const card=node("section",null,"pulse-box agenda"),summary=node("div",null,"agenda-summary"),controls=node("div",null,"agenda-controls"),status=node("p"),list=node("div");
 status.setAttribute("role","status");
 const period=field(controls,"When","select",["All upcoming","Today","Next 7 days","Overdue"]);
 const kind=field(controls,"Category","select",["All categories","Goal","Revision","Exam","Interview","Offer","Drive"]);
 const search=field(controls,"Search agenda","search");
 const add=node("details");add.append(node("summary","Add a study goal"));
 const task=field(add,"Goal"),due=field(add,"Due date","date");due.value=local(new Date());task.maxLength=300;
 add.append(action("Save goal",async()=>{
  if(!task.value.trim()||!due.value)throw Error("Enter a goal and due date.");
  await read(db.from("edu_tasks").insert({title:task.value.trim(),due:due.value}));
  task.value="";add.open=false;reset();await load()
 }));
 const hint=node("p","Times appear in your device time zone. Interviews reserve 30 minutes for planning. Confirm the duration with your recruiter.");
 const download=action("Export visible events",()=>{
  const a=node("a");a.download="FDE-agenda-"+local(new Date())+".ics";a.href=URL.createObjectURL(new Blob([calendar(visible)],{type:"text/calendar;charset=utf-8"}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 });
 card.append(summary,controls,add,status,download,action("Clear filters",reset),hint,list);root.append(card);
 let data={},visible=[],missing=[],last=0;
 function reset(){period.selectedIndex=kind.selectedIndex=0;search.value="";if(last)draw()}
 function draw(){
  const today=local(new Date()),all=buildAgenda(data);
  summary.replaceChildren();
  for(const [title,n,idx] of [["Today",all.filter(x=>x.date===today||x.live).length,1],["Overdue",all.filter(x=>x.overdue).length,3],["Next 7 days",all.filter(x=>x.date>=today&&x.date<advance(today,7)).length,2]]){
   const btn=action(title,()=>{period.selectedIndex=idx;kind.selectedIndex=0;search.value="";draw()});btn.prepend(node("strong",n+" "));summary.append(btn)
  }
  const word=search.value.trim().toLowerCase();
  visible=all.filter(x=>[true,x.date===today||x.live,x.date>=today&&x.date<advance(today,7),x.overdue][period.selectedIndex]&&(!kind.selectedIndex||kind.value===x.kind)&&[x.title,x.place,x.kind].join(" ").toLowerCase().includes(word));
  status.textContent=visible.length+" shown · Updated "+new Date(last).toLocaleTimeString()+(missing.length?" · Unavailable sources: "+missing.join(", ")+". Refresh to retry.":"");
  download.disabled=!visible.length;list.replaceChildren();
  if(!visible.length)list.append(node("p",missing.length?"No matches in the available records.":"Nothing scheduled for this view."));
  let previous;
  for(const x of visible){
   if(previous!==x.date){list.append(node("h3",x.date===today?"Today":new Date(x.date+"T12:00:00").toLocaleDateString(undefined,{weekday:"short",month:"long",day:"numeric",year:"numeric"})));previous=x.date}
   const row=node("article",null,"agenda-row"),labels=node("div"),buttons=node("div");
   labels.append(node("small",[x.kind,x.timed?new Date(x.start).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"All day",x.live?"In progress":x.overdue?"Overdue":"",x.clash?"Possible time conflict":""].filter(Boolean).join(" · ")),node("strong",x.title));
   if(x.place)labels.append(node("span",x.place));
   if(x.clash||x.overdue)row.classList.add("agenda-warning");
   if(x.kind==="Goal")buttons.append(action("Complete",async()=>{
    const saved=await read(db.from("edu_tasks").update({done:true}).eq("student",account).eq("id",x.id).select("id").maybeSingle());
    if(!saved)throw Error("Goal changed on another device. Refresh the agenda.");
    await load()
   }));
   buttons.append(action(x.page,()=>navigate(x.page)));row.append(labels,buttons);list.append(row)
  }
 }
 period.onchange=kind.onchange=search.oninput=()=>{if(last)draw()};
 let round=0;
 async function load(){
  const request=++round;
  const {next,failed}=await agendaData({db,account,checked});
  if(request!==round||!card.isConnected)return;
  data=next;missing=failed;last=Date.now();draw()
 }
 await load();
 const timer=setInterval(()=>{if(!card.isConnected)clearInterval(timer);else if(!document.hidden&&!card.contains(document.activeElement))load().catch(()=>status.textContent="Refresh to retry.")},60000)
}
