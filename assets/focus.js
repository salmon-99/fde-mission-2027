import {careerDoc} from "./career-doc.js";

const pad=n=>String(n).padStart(2,"0");
const dateKey=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
export function offset(key,n){
 const d=new Date(key+"T12:00:00");d.setDate(d.getDate()+n);return dateKey(d)
}
export function monday(key){return offset(key,-((new Date(key+"T12:00:00").getDay()+6)%7))}
const today=()=>dateKey(new Date());
const stamp=s=>pad(Math.floor(s/60))+":"+pad(s%60);
const initial={minutes:150,sessions:6,days:5};
const names={minutes:"Focus minutes",sessions:"Sessions",days:"Study days"};
const remaining=(d,now)=>d.end?Math.max(0,Math.ceil((d.end-now)/1000)):d.seconds;
const duration=d=>60*(d.mode==="Focus"?d.length:5);
const storageKey=id=>"fde.focus."+id;
function read(id){
 const d=JSON.parse(localStorage.getItem(storageKey(id))||"null")||{mode:"Focus",seconds:1500,days:{}};
 d.length??=25;d.topic??="General study";d.pending??=[];d.legacy??={...d.days};
 d.counts??=Object.fromEntries(Object.entries(d.days).map(([k,v])=>[k,Math.floor(v/25)]));
 if(d.mode==="Focus"&&!d.id&&(d.end||d.seconds<d.length*60)){d.id=crypto.randomUUID();store(id,d)}
 return d
}
function store(id,d){localStorage.setItem(storageKey(id),JSON.stringify(d))}
export function finish(d,now,uuid){
 if(!d.end||d.end>now)return false;
 if(d.mode==="Focus"){
  const date=dateKey(new Date(d.end));
  d.pending.push({session_id:d.id||uuid(),study_date:date,topic:d.topic,minutes:d.length,finished_at:new Date(d.end).toISOString()});
  d.days[date]=(d.days[date]||0)+d.length;d.counts[date]=(d.counts[date]||0)+1;
  d.mode="Break"
 }else d.mode="Focus";
 delete d.end;delete d.id;d.seconds=duration(d);return true
}
const syncing=new Map();
async function sync(db,id){
 if(syncing.has(id))return syncing.get(id);
 const job=(async()=>{
  const entries=read(id).pending;
  if(!entries.length)return;
  const {error}=await db.from("study_focus_log").upsert(entries.map(r=>({...r,student:id})),{onConflict:"student,session_id",ignoreDuplicates:true});
  if(error)throw error;
  const fresh=read(id),saved=new Set(entries.map(x=>x.session_id));fresh.pending=fresh.pending.filter(x=>!saved.has(x.session_id));store(id,fresh)
 })();
 syncing.set(id,job);try{await job}finally{syncing.delete(id)}
}
function settle(db,id){
 const d=read(id);
 if(finish(d,Date.now(),()=>crypto.randomUUID())){
  store(id,d);window.dispatchEvent(new CustomEvent("fde-focus-finish",{detail:id}));
  sync(db,id).catch(()=>{})
 }
 return d
}
export function watchFocus({db,account,node,navigate}){
 const chip=node("button",null,"study-chip");chip.hidden=true;chip.onclick=()=>navigate("Pomodoro Timer");
 document.body.append(chip);
 function draw(){
  const d=settle(db,account);
  chip.hidden=!d.end||!!document.querySelector(".study-clock")||!!document.querySelector("dialog[open]");
  if(!chip.hidden)chip.textContent=d.mode+" · "+stamp(remaining(d,Date.now()))
 }
 const retry=()=>sync(db,account).catch(()=>{});
 retry();draw();const timer=setInterval(draw,1000);window.addEventListener("online",retry);
 return ()=>{chip.remove();clearInterval(timer);window.removeEventListener("online",retry)}
}
export function summarize(start,entries,legacy={}){
 const days=Array.from({length:7},(_,i)=>({date:offset(start,i),minutes:0,sessions:0}));
 const topics=new Map(),seen=new Set();
 function add(date,topic,minutes,sessions){
  const d=days.find(x=>x.date===date);if(!d)return;
  d.minutes+=minutes;d.sessions+=sessions;topics.set(topic,(topics.get(topic)||0)+minutes)
 }
 for(const r of entries)if(!seen.has(r.session_id)){seen.add(r.session_id);add(r.study_date,r.topic,r.minutes,1)}
 for(const [date,value] of Object.entries(legacy))if(value)add(date,"Earlier Pomodoro sessions",value,Math.floor(value/25));
 const sum=k=>days.reduce((n,d)=>n+d[k],0);
 return {daily:days,minutes:sum("minutes"),sessions:sum("sessions"),days:days.filter(d=>d.minutes>0).length,topics:[...topics].sort((a,b)=>b[1]-a[1])}
}
export function focus({db,account,node,action,field,checked,navigate,table}){
 const readQuery=async q=>checked(await q);
 const jump=n=>action(n,()=>navigate(n));
 function panel(parent,title){
  const p=node("section",null,"pulse-box study-panel");p.append(node("h3",title));parent.append(p);return p
 }
 function timer(root){
  sync(db,account).catch(()=>{});
  const b=panel(root,"Focus session"),clock=node("div",null,"study-clock"),time=node("strong"),phase=node("small"),description=node("p"),controls=node("div",null,"study-controls"),msg=node("p");
  clock.setAttribute("role","timer");clock.append(phase,time);msg.setAttribute("role","status");
  const config=node("div",null,"study-config"),topic=field(config,"Study topic"),length=field(config,"Minutes","number");
  topic.maxLength=100;length.min=1;length.max=180;
  const preset=node("div",null,"study-presets");
  for(const n of [15,25,45,60])preset.append(action(n+" min",()=>{length.value=n;preview()}));
  let d=settle(db,account);topic.value=d.topic;length.value=d.length;
  const toggle=action("Start",()=>{
   const cur=settle(db,account);
   if(cur.mode!==d.mode){draw();return}
   if(cur.end){cur.seconds=remaining(cur,Date.now());delete cur.end}
   else{
    if(cur.mode==="Focus"&&!cur.id){
     const n=+length.value;if(!Number.isInteger(n)||n<1||n>180)throw Error("Choose 1 to 180 whole minutes.");
     cur.topic=topic.value.trim()||"General study";cur.length=n;cur.seconds=n*60;cur.id=crypto.randomUUID()
    }
    cur.end=Date.now()+cur.seconds*1000
   }
   store(account,cur);msg.textContent="";draw()
  });
  const reset=action("Reset",()=>{
   const cur=settle(db,account);
   if(cur.mode==="Focus"&&(cur.id||cur.end)&&!confirm("Discard the unfinished session? Completed minutes will stay saved."))return;
   delete cur.end;delete cur.id;cur.mode="Focus";cur.seconds=duration(cur);store(account,cur);length.value=cur.length;draw()
  });
  controls.append(toggle,reset);
  b.append(clock,description,config,preset,controls,msg,node("p","Only finished focus sessions count. Breaks last five minutes. This countdown stays on this device."),jump("Weekly Goals"),jump("Study Reports"));
  function preview(){if(!length.disabled&&length.checkValidity()&&+length.value>0)time.textContent=stamp(60*Number(length.value))}
  length.oninput=preview;
  function draw(){
   d=settle(db,account);
   const left=remaining(d,Date.now()),locked=!!d.end||!!d.id||d.mode==="Break";
   phase.textContent=d.mode;time.textContent=stamp(left);
   clock.style.setProperty("--elapsed",(100-100*left/duration(d))+"%");
   topic.disabled=length.disabled=locked;preset.hidden=locked;
   if(locked){length.value=d.length;topic.value=d.topic}else preview();
   toggle.textContent=d.end?"Pause":d.mode==="Break"?(left===300?"Start break":"Resume break"):d.id?"Resume":"Start";
   reset.textContent=d.mode==="Break"?"Skip break":"Reset";
   description.textContent=(d.days[today()]||0)+" min completed today on this device"+(d.pending.length?" · Saved locally, sync pending":"")
  }
  function completed(e){if(e.detail===account)msg.textContent=read(account).mode==="Break"?"Focus complete. Take a break when ready.":"Break complete."}
  window.addEventListener("fde-focus-finish",completed);draw();
  const ticker=setInterval(()=>{if(!b.isConnected){clearInterval(ticker);window.removeEventListener("fde-focus-finish",completed)}else draw()},500)
 }
 async function load(start){
  settle(db,account);
  await sync(db,account).catch(()=>{});
  const d=read(account);
  const [sessions,goals]=await Promise.allSettled([
   readQuery(db.from("study_focus_log").select("session_id,study_date,minutes,topic").eq("student",account).gte("study_date",offset(start,-7)).lte("study_date",offset(start,6))),
   readQuery(db.from("study_week_goals").select("*").eq("student",account).eq("monday",start).maybeSingle())
  ]);
  const available=sessions.status==="fulfilled",goal=goals.value?.monday?goals.value:null;
  const entries=available?[...sessions.value,...d.pending]:[];
  const stats=date=>{
   if(available)return summarize(date,entries,d.legacy);
   const local=summarize(date,[],d.days);
   local.daily.forEach(item=>item.sessions=d.counts[item.date]||0);local.sessions=local.daily.reduce((sum,x)=>sum+x.sessions,0);
   local.topics=local.minutes?[["This device",local.minutes]]:[];return local
  };
  return {goal,available,targetsLoaded:goals.status==="fulfilled",current:stats(start),previous:stats(offset(start,-7)),legacy:Object.keys(d.legacy).length>0}
 }
 function meters(b,x,targets){
  const row=node("div",null,"study-meters");b.append(row);
  for(const [key,title] of Object.entries(names)){
   const card=node("div"),p=node("progress");p.max=targets[key];p.value=Math.min(x[key],p.max);p.setAttribute("aria-label",title);
   card.append(node("small",title),node("strong",x[key]+" / "+p.max),p,node("span",x[key]>=p.max?"Goal reached":p.max-x[key]+" remaining"));row.append(card)
  }
 }
 async function weekly(root,report){
  let start=monday(today()),revision=0;
  const nav=node("div",null,"study-week"),range=node("strong"),body=node("div"),next=node("button","Next week");
  next.type="button";next.onclick=()=>draw(offset(start,7));
  nav.append(action("Previous week",()=>draw(offset(start,-7))),range,next,action("This week",()=>draw(monday(today()))));root.append(nav,body);
  async function draw(date){
   const ver=++revision;start=date;range.textContent=date+" to "+offset(date,6);
   next.disabled=date>=(report?monday(today()):offset(monday(today()),7));
   body.replaceChildren(node("p","Loading your study records…"));
   const data=await load(date);
   if(ver!==revision||!body.isConnected)return;
   const {goal,current:x,previous:prev}=data;
   body.replaceChildren();
   const b=panel(body,report?"Weekly progress":"Weekly targets");
   if(!data.available)b.append(node("p","Account history is unavailable. Showing only this device. Refresh to retry."));
   if(data.legacy)b.append(node("small","Earlier Pomodoro history is included on this device only."));
   const targets=goal||initial;
   if(!data.targetsLoaded)b.append(node("p","Targets unavailable. Showing suggested targets."));
   else if(!goal)b.append(node("p","Suggested targets · Save a plan in Weekly Goals to personalize this week."));
   meters(b,x,targets);
   if(!report){
    if(date>=monday(today())&&data.targetsLoaded){
     const inputs={},form=node("div",null,"study-config");
     for(const [k,label] of Object.entries(names)){
      const f=inputs[k]=field(form,label,"number");f.min=1;f.max={minutes:10080,sessions:1000,days:7}[k];f.required=true;f.value=targets[k]
     }
     b.append(form,action("Save weekly goals",async()=>{
      if(Object.values(inputs).some(f=>!f.checkValidity()))throw Error("Enter positive whole numbers, with 1–7 study days.");
      const values=Object.fromEntries(Object.entries(inputs).map(([k,f])=>[k,+f.value]));
      await readQuery(db.from("study_week_goals").upsert({student:account,monday:date,...values},{onConflict:"student,monday"}));
      if(ver===revision){await draw(date);body.prepend(node("p","Weekly goals saved to your account."))}
     }));
     const remaining=Math.max(0,targets.minutes-x.minutes),daysLeft=date>today()?7:7-((new Date().getDay()+6)%7);
     b.append(node("p",remaining?Math.ceil(remaining/daysLeft)+" min per day to reach your focus target.":"Your focus target is complete."))
    }
    b.append(jump("Pomodoro Timer"),jump("Study Reports"),jump("My Agenda"));return
   }
   const delta=x.minutes-prev.minutes,change=(delta>0?"+":"")+delta+" min compared with the previous week";
   const bar=node("div",null,"study-chart"),info=node("p","Select a day to see its details."),max=Math.max(1,...x.daily.map(d=>d.minutes));
   info.setAttribute("role","status");
   for(const item of x.daily){
    const label=new Date(item.date+"T12:00:00").toLocaleDateString(undefined,{weekday:"short"}),desc=item.date+" · "+item.minutes+" min · "+item.sessions+" sessions";
    const button=action(label,()=>info.textContent=desc);button.setAttribute("aria-label",desc);button.prepend(node("strong",item.minutes));
    button.style.height=52+Math.round(92*item.minutes/max)+"px";bar.append(button)
   }
   b.append(node("p",change),bar,info);
   if(x.topics.length)table(b,["Topic","Minutes"],x.topics);else b.append(node("p","No completed sessions this week."));
   b.append(action("Download weekly PDF",()=>{
    const lines=[data.available?"Completed study sessions":"Partial report - this device only",goal?"WEEKLY GOALS":"SUGGESTED TARGETS",...Object.keys(names).map(k=>names[k]+"   "+x[k]+" / "+targets[k]),change,"","DAILY TOTALS",...x.daily.map(d=>d.date+"   "+d.minutes+" minutes   "+d.sessions+" sessions"),"","TOPICS",...x.topics.map(([t,n])=>t+"   "+n+" min")];
    careerDoc("Study-"+date,"Weekly study report",date+" to "+offset(date,6),lines.join("\n"))
   }),jump("Weekly Goals"),jump("Pomodoro Timer"))
  }
  await draw(start)
 }
 return {views:{"Pomodoro Timer":timer,"Weekly Goals":r=>weekly(r,false),"Study Reports":r=>weekly(r,true)}}
}
