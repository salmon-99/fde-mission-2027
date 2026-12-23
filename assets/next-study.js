import {agendaData,buildAgenda} from "./agenda.js";
import {offset} from "./focus.js";

export function practice(state){
 const quizzes=(state.readinessAttempts||[]).filter(a=>Number.isFinite(+a.score)&&+a.score>=0&&+a.score<=100).slice(-5);
 const tracks=new Map(quizzes.map(a=>[a.trackId,+a.score]));
 const weakest=[...tracks].sort((a,b)=>a[1]-b[1])[0];
 const mocks=(state.codingMock?.history||[]).map(x=>+x.solved).filter(x=>x>=0&&x<=3).slice(-5);
 return {quizzes:quizzes.map(x=>+x.score),mocks,weakest,solved:Math.min(14,Object.values(state.codingPractice||{}).filter(v=>v===true).length)}
}
export function planFor(stats,events,budget){
 const tasks=[];
 const urgent=events.find(x=>x.live||x.kind==="Exam"||x.kind==="Interview"||x.kind==="Offer")||events[0];
 if(urgent)tasks.push(["Prepare for "+urgent.kind.toLowerCase()+" · "+urgent.title,urgent.page]);
 if(stats.weakest)tasks.push(["Review "+(stats.weakest[0]||"your weakest track")+" · last score "+stats.weakest[1]+"%","Placement Readiness"]);
 else tasks.push(["Take a baseline quiz","Placement Readiness"]);
 if(!stats.mocks.length||stats.mocks.at(-1)<2)tasks.push(["Practice one timed coding problem","Timed Coding Mock"]);
 tasks.push([stats.solved<14?"Solve the next coding library problem":"Solve today's challenge","Daily Practice"],["Revisit missed questions","Personal Revision"]);
 const selected=tasks.slice(0,Math.max(2,Math.min(5,Math.floor(budget/12))));
 const base=Math.floor(budget/selected.length);
 return selected.map(([title,page],i)=>({title,page,minutes:base+Number(i<budget%selected.length),done:false}))
}
export function periodStats(state,start,end,entries,legacy,counts,day){
 let minutes=0,sessions=0,active=0,problems=0,challenges=0;
 const byDate=new Map();
 for(const row of new Map(entries.map(r=>[r.session_id,r])).values()){
  const a=byDate.get(row.study_date)||[0,0];a[0]+=row.minutes;a[1]++;byDate.set(row.study_date,a)
 }
 for(let d=start;d<=end;d=offset(d,1)){
  const [n,s]=byDate.get(d)||[0,0],local=legacy[d]||0;
  minutes+=local+n;sessions+=s+(counts?.[d]??Math.floor(local/25));active+=Number(local+n>0);
  problems+=state.codingActivity?.[d]?.length||0;challenges+=Number(!!state.challengeDays?.[d])
 }
 const inside=d=>d>=start&&d<=end;
 const mocks=(state.codingMock?.history||[]).filter(x=>inside(day(new Date(x.finishedAt))));
 return {"Focus minutes":minutes,"Completed sessions":sessions,"Study days":active,"Problems practiced":problems,"Daily challenges":challenges,"Timed mocks":mocks.length,"Interview reports":(state.interviewReports||[]).filter(x=>inside(x.date)).length}
}

export function extras(options){
 const {node,action,field,navigate,account,state,day,persist,db,checked,generateLocal,readinessEstimate}=options;
 const jump=name=>action(name,()=>navigate(name));
 function card(root,title){
  const b=node("section",null,"pulse-box next-study");b.append(node("h3",title));root.append(b);return b
 }
 async function events(b){
  const {next,failed}=await agendaData(options);
  if(failed.length)b.append(node("p","Incomplete agenda · "+failed.join(", ")+". Refresh to retry."));
  return buildAgenda(next)
 }
 function predict(root){
  const stats=practice(state),b=card(root,"Placement preparation forecast");
  const out=node("p"),status=node("p");out.style.whiteSpace="pre-wrap";status.setAttribute("role","status");
  if(stats.quizzes.length&&stats.mocks.length){
   b.append(node("p","Get a one-week practice forecast using your last five quiz and mock results and coding library progress. Only numeric results go to Ollama on this device."),
    action("Generate AI forecast",async()=>{
     out.textContent="";
     try{
      const input={quizPercent:stats.quizzes,problemsSolvedOutOfThree:stats.mocks,librarySolvedOutOf14:stats.solved};
      out.textContent=await generateLocal("Coach a student for the next seven days. Estimate likely practice readiness (building, developing or ready for a practice interview) assuming 30 minutes daily. Explain uncertainty with evidence, name the largest gap and give two measurable actions. Never predict hiring outcomes or job probabilities. Scores oldest first: "+JSON.stringify(input),status)
     }catch(e){out.textContent=e.message}
    }),jump("AI Settings"),status,out)
  }else b.append(node("p","Complete one readiness quiz and one timed coding mock to unlock AI coaching."));
  b.append(jump("Daily Planner"));readinessEstimate(root,true)
 }
 async function planner(root){
  const today=day(),b=card(root,"Today’s study plan · "+today);
  const budget=field(b,"Available minutes","select",["15","30","45","60","90","120"]);
  budget.value=String(state.dailyStudyPlan?.budget||30);
  const note=node("p"),list=node("div");
  note.setAttribute("role","status");
  const rows=await events(b);
  if(!root.isConnected)return;
  function generate(){
   const minutes=Number(budget.value);
   const tasks=planFor(practice(state),rows.filter(x=>x.date<=offset(today,2)),minutes);
   state.dailyStudyPlan={date:today,budget:minutes,tasks};persist();draw()
  }
  function draw(){
   const plan=state.dailyStudyPlan,done=plan.tasks.filter(x=>x.done);
   note.textContent=done.length+" of "+plan.tasks.length+" tasks complete · "+done.reduce((n,x)=>n+x.minutes,0)+" / "+plan.budget+" planned minutes";
   list.replaceChildren();
   for(const t of plan.tasks){
    const row=node("article"),label=node("label"),check=node("input");
    check.type="checkbox";check.checked=t.done;check.onchange=()=>{t.done=check.checked;persist();draw()};
    label.append(check," "+t.title+" · "+t.minutes+" min");row.append(label,jump(t.page));list.append(row)
   }
  }
  b.append(action("Rebuild today's plan",()=>{
   if(day()!==today)throw Error("Refresh for today's plan.");
   if(state.dailyStudyPlan.tasks.some(x=>x.done)&&!confirm("Replace today’s checklist and clear its check marks?"))return;
   generate()
  }),note,list,node("p","Generated from nearby deadlines and recent practice. Checking a task only updates this plan."),jump("Pomodoro Timer"),jump("My Agenda"));
  if(state.dailyStudyPlan?.date!==today)generate();else draw()
 }
 async function reminders(root){
  const b=card(root,"Priority reminders"),today=day(),rows=await events(b);
  const list=node("div"),cutoff=offset(today,6),items=rows.filter(x=>x.date<=cutoff);
  const plan=state.dailyStudyPlan;
  if(plan?.date===today&&plan.tasks.some(t=>!t.done))items.push({uid:"plan",date:today,title:plan.tasks.filter(t=>!t.done).length+" study tasks left",kind:"Study",page:"Daily Planner"});
  const key=x=>x.uid+"-"+x.date+"-"+(x.start||0);
  const summary=node("p");summary.setAttribute("role","status");
  function draw(){
   list.replaceChildren();
   const hidden=state.snoozedStudy?.date===today?state.snoozedStudy.ids:[];
   const active=items.filter(x=>!hidden.includes(key(x)));
   summary.textContent=active.length+(active.length===1?" reminder":" reminders")+" · overdue and next seven days · "+(items.length-active.length)+" hidden today";
   for(const x of active){
    const r=node("article");
    r.append(node("small",[x.live?"In progress":x.overdue?"Overdue":x.date===today?"Today":x.date,x.timed?new Date(x.start).toLocaleTimeString():"",x.kind,x.clash?"Time conflict":""].filter(Boolean).join(" · ")),node("strong",x.title),jump(x.page));
    if(!x.timed)r.append(action("Hide today",()=>{state.snoozedStudy={date:today,ids:[...hidden,key(x)]};persist();draw()}));
    list.append(r)
   }
   if(hidden.length)list.append(action("Restore reminders",()=>{delete state.snoozedStudy;persist();draw()}))
  }
  b.append(summary,list,jump("My Agenda"),jump("Daily Planner"));draw()
 }
 async function compare(root){
  const b=card(root,"Compare your progress"),today=day(),out=node("div");
  const local=JSON.parse(localStorage.getItem("fde.focus."+account)||"{}");
  let logs,legacy,counts;
  try{
   logs=checked(await db.from("study_focus_log").select("session_id,study_date,minutes").eq("student",account).gte("study_date",offset(today,-59)).lte("study_date",today));
   logs=[...logs,...(local.pending||[])];legacy=local.legacy||local.days||{}
  }catch{logs=[];legacy=local.days||{};counts=local.counts;b.append(node("p","Focus history unavailable. Showing this device’s focus totals only."))}
  function draw(n){
   out.replaceChildren();const periods=[0,1].map(i=>{
    const end=offset(today,-i*n),start=offset(end,1-n);
    return {label:start+" – "+end,values:periodStats(state,start,end,logs,legacy,counts,day)}
   });
   const [a,z]=periods;
   out.append(node("p","Current · "+a.label),node("p","Previous · "+z.label));
   for(const [name,v] of Object.entries(a.values)){
    const prev=z.values[name],delta=v-prev,r=node("article");
    r.append(node("strong",name+" · "+(delta>0?"+":"")+delta+" change"));
    for(const [label,value] of [["Current",v],["Previous",prev]]){
     const p=node("progress");p.max=Math.max(1,v,prev);p.value=value;
     p.setAttribute("aria-label",label+" "+name);r.append(node("span",label+" · "+value),p)
    }
    out.append(r)
   }
  }
  b.append(action("Weekly · 7 days",()=>draw(7)),action("Monthly · 30 days",()=>draw(30)),node("p","Rolling periods ending today. Earlier Pomodoro minutes come from this browser."),out,jump("Study Reports"),jump("Monthly Comparison"));draw(7)
 }
 return {views:{"AI Placement Prediction":predict,"Daily Planner":planner,"Performance Comparison":compare},reminders}
}

export async function health(root,{db,node,action,table,checked}){
 const panel=root.closest("details"),body=node("div"),status=node("p");
 status.setAttribute("role","status");
 let busy=false;
 async function check([title,request]){
  let timeout;
  const start=performance.now();
  try{
   const data=await Promise.race([request(),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error("Timeout")),12000)})]);
   return {title,data,label:"Available",ms:Math.round(performance.now()-start)}
  }catch(e){return {title,label:e.message==="Timeout"?"Timed out":"Check failed",ms:Math.round(performance.now()-start)}}
  finally{clearTimeout(timeout)}
 }
 async function refresh(){
  if(busy)return;
  busy=true;status.textContent="Checking services…";
  try{
   const results=await Promise.all([
    ["Database and storage",async()=>checked(await db.rpc("storage_health"))],
    ["Authentication API",async()=>{if(!checked(await db.auth.getUser())?.user)throw Error("Session");return true}],
    ["Announcements API",async()=>checked(await db.rpc("get_active_announcements"))],
    ["Error log API",async()=>checked(await db.from("site_errors").select("created_at,area,code").order("created_at",{ascending:false}).limit(100))]
   ].map(check));
   if(!root.isConnected)return;
   const failed=results.filter(x=>x.label!=="Available").length;
   status.textContent=(failed===1?"1 check needs attention":failed?failed+" checks need attention":"All four checks passed")+" · "+new Date().toLocaleString();
   body.replaceChildren();
   table(body,["Service","Status","Response time"],results.map(x=>[x.title,x.label,x.ms+" ms"]));
   const storage=results[0].data,errors=results[3].data;
   if(storage)table(body,["Storage bucket","Files","MB"],storage.map(r=>[r.bucket,r.files,(Number(r.bytes)/1048576).toFixed(2)]));
   if(errors){
    const recent=errors.filter(e=>Date.parse(e.created_at)>=Date.now()-86400000);
    const areas=new Map();
    for(const e of recent)areas.set(e.area,(areas.get(e.area)||0)+1);
    body.append(node("h3","Recent browser errors"),node("p",recent.length+" in the last 24 hours among the latest "+errors.length+" records."));
    if(areas.size)table(body,["Area","Errors in 24h"],[...areas].sort((a,b)=>b[1]-a[1]));
    if(errors.length)table(body,["Time","Page","Error"],errors.map(e=>[new Date(e.created_at).toLocaleString(),e.area,e.code]))
   }
  }finally{busy=false}
 }
 root.append(action("Run health checks",refresh),status,node("small","Checked from this browser every 60 seconds while this panel is visible."),body);
 const timer=setInterval(()=>{
  if(!root.isConnected)clearInterval(timer);
  else if(!document.hidden&&panel?.open)refresh().catch(()=>status.textContent="Could not refresh. Try again.")
 },60000);
 await refresh()
}
