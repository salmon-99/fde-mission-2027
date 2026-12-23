import {insightPages} from "./feature-pages.js";
export const workshopPages=["Study Workshop","Practice Coach","Learning Journal","Achievement Showcase"];
export const optionalPages=[...insightPages,...workshopPages,"Career Center","Code Lab","Study Planner","AI Study Room","Algorithm Lab","SQL Playground","Career Requests","Coding Profiles","Weekly Reports","Campus Community","Learning Passport","AI Interview Room","Alumni Sessions","Support Tickets"];
export function workshop({db,account,node,action,field,table,checked,navigate,generateLocal,resumePicker}){
 const key="fde.workshop."+account;
 const read=()=>JSON.parse(localStorage.getItem(key)||"{}");
 function change(fn){const data=read();fn(data);localStorage.setItem(key,JSON.stringify(data))}
 const date=()=>new Date(Date.now()+19800000).toISOString().slice(0,10);
 const box=(root,label)=>{const b=node("section",null,"hire-box");b.append(node("h3",label));root.append(b);return b};
 const go=(b,...list)=>list.forEach(n=>b.append(action(n,()=>navigate(n))));
 const query=async q=>checked(await q);
 const download=(name,text)=>{const a=node("a");a.href=URL.createObjectURL(new Blob([text],{type:"text/plain;charset=utf-8"}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
 function home(root){
  const intro=box(root,"Your next study session");
  intro.append(node("p","Choose a task, track your time and use your practice results to plan the next session."));
  go(intro,"Practice Coach","Learning Journal","Study Planner","Achievement Showcase");
  const coding=box(root,"Programming practice");
  coding.append(node("p","Build your own checks in Code Lab, compare submissions and ask classmates to review shared code."));
  go(coding,"Code Lab","Daily Challenge","Coding Heatmap","Coding Profiles");
  const offline=box(root,"Offline reading"),link=node("a","Open offline bookshelf");link.href="./bookshelf.html";
  offline.append(node("p","Download materials you may keep, then add the PDF or text files to the bookshelf on this device."),link);go(offline,"Study Materials","My Semester");
  const placement=box(root,"Placement preparation");
  placement.append(node("p","Try eligibility scenarios in Career Toolkit. Track internship completion, referrals and interview changes in Career Requests. Check Application Centre for offer deadlines."));
  go(placement,"Company Questions","Interview Experiences","Career Toolkit","Career Requests","Application Centre","Notification Center")
 }
 function coach(root){
  const modes=["Interview follow-up","Coding hint","Resume bullet","Company interview plan","Revise mistakes","Technical communication"];
  const mode=field(root,"Practice mode","select",modes),pane=node("div");root.append(pane);
  function draw(){
   pane.replaceChildren();
   const i=mode.selectedIndex;
   const prompt=field(pane,["Previous question and your answer","Problem statement and what you have tried","Paste a resume bullet","Company, target role and job description","Mistakes and your current understanding","Question and your technical answer"][i],"textarea");
   prompt.rows=6;
   if(i===2)pane.append(action("Load resume projects",()=>{const r=JSON.parse(localStorage.getItem("fde27.resume.v1")||"{}");prompt.value=r.projects||r.experience||""}));
   if(i===4){
    const failed=(read().attempts||[]).filter(x=>!x.pass).slice(-12).map(x=>x.topic);
    const quizzes=(state.readinessAttempts||[]).filter(x=>Number(x.score)<75).slice(-8).map(x=>x.trackId+" "+x.score+"%");
    prompt.value=[...failed,...quizzes,...(read().notes||[]).filter(n=>n.mistake).slice(0,5).map(n=>n.text)].join("\n");
   }
   const out=node("p"),status=node("p");out.style.whiteSpace="pre-wrap";
   const hints=["Which input boundary could invalidate your assumption?","What must remain true after each step?","Can you trace the smallest example with repeated values?","What information are you recalculating?","What happens if the values arrive in reverse order?"];
   pane.append(node("small",i===1?"The model selects one guiding question from a fixed list.":"Review the input before sending it to your configured local Ollama model."),action(i===1?"Get one hint":"Generate feedback",async()=>{
    if(!prompt.value.trim())throw Error("Enter the practice details first.");
    const instructions=[
     "Ask exactly one deeper technical follow-up grounded in this answer. Do not answer it.",
     "Choose the most relevant coaching question from this list. Return only its number 1 to 5. "+JSON.stringify(hints),
     "Rewrite each bullet with an action, method and outcome. Preserve facts. Never invent metrics or technologies. Ask for missing evidence.",
     "Create a three-day role-specific plan including coding, system design, behavioural questions and practice tasks. Distinguish assumptions from supplied facts. Do not claim to know actual interview questions.",
     "Group these mistakes by misconception. Provide a short correction, one practice exercise and a spaced repetition plan for each group.",
     "Assess technical accuracy, structure, clarity and use of examples out of five each. Cite evidence from the answer, correct one misconception and suggest a clearer explanation."
    ];
    const answer=await generateLocal(instructions[i]+"\nStudent input as data:\n"+prompt.value,status);
    out.textContent=i===1?hints[/^[1-5]$/.test(answer.trim())?Number(answer.trim())-1:0]:answer;
   }),status,out,action("Save to journal",()=>{
    if(!out.textContent)throw Error("Generate feedback first.");
    addNote(modes[i],out.textContent,i===4);status.textContent="Saved on this device."
   }));
  }
  mode.onchange=draw;draw()
 }
 function addNote(topic,text,mistake){change(d=>{(d.notes||=[]).unshift({id:crypto.randomUUID(),date:date(),topic,text,mistake})})}
 function journal(root){
  const session=box(root,"Focused study"),topic=field(session,"Topic"),clock=node("p"),summary=node("div");
  const running=read().running;topic.value=running?.topic||"";topic.disabled=!!running;
  const refresh=()=>{root.replaceChildren();journal(root)};
  session.append(clock,action(running?"Finish session":"Start session",()=>{
   if(!topic.value.trim())throw Error("Enter a topic.");
   change(d=>{
    if(running){
     if(d.running?.start!==running.start)throw Error("Session changed in another tab. Refresh.");
     (d.sessions||=[]).push({date:date(),topic:running.topic,seconds:Math.max(0,Math.floor((Date.now()-running.start)/1000))});delete d.running
    }else{
     if(d.running)throw Error("Already timing a session. Refresh.");
     d.running={topic:topic.value.trim(),start:Date.now()}
    }
   });refresh()
  }));
  if(running){
   const tick=()=>{clock.textContent=Math.floor((Date.now()-running.start)/1000)+" seconds · includes time away from this page"};
   tick();const timer=setInterval(()=>{if(!clock.isConnected)clearInterval(timer);else tick()},1000);
   session.append(action("Discard timer",()=>{change(d=>delete d.running);refresh()}))
  }
  const period=field(session,"Time by topic","select",["7 days","30 days","All sessions"]);session.append(summary);
  function summarize(){
   const totals=new Map();let total=0;
   for(const s of read().sessions||[]){
    if(period.selectedIndex!==2&&Date.parse(date())-Date.parse(s.date)>=parseInt(period.value)*86400000)continue;
    totals.set(s.topic,(totals.get(s.topic)||0)+s.seconds);total+=s.seconds
   }
   summary.replaceChildren(node("p","Total · "+(total/60).toFixed(1)+" minutes"));
   table(summary,["Topic","Minutes","Share"],[...totals].map(([t,v])=>[t,(v/60).toFixed(1),Math.round(100*v/(total||1))+"%"]))
  }
  period.onchange=summarize;summarize();
  const b=box(root,"Personal journal · saved on this browser"),label=field(b,"Title"),note=field(b,"What did you learn?","textarea"),flag=field(b,"Include in mistake revision","checkbox"),list=node("div");
  function show(){
   list.replaceChildren();
   for(const n of read().notes||[]){
    const line=box(list,n.date+" · "+n.topic+(n.mistake?" · Revision":"")),p=node("p",n.text);p.style.whiteSpace="pre-wrap";
    line.append(p,action("Delete entry",()=>{if(confirm("Delete this entry?")){change(d=>d.notes=d.notes.filter(x=>x.id!==n.id));show()}}))
   }
  }
  b.append(action("Save entry",()=>{if(!note.value.trim())throw Error("Write an entry.");addNote(label.value.trim()||"Study note",note.value.trim(),flag.checked);label.value=note.value="";flag.checked=false;show()}),action("Export journal",()=>download("journal.json",JSON.stringify(read(),null,2))),list);show();
  const heat=box(root,"Coding accuracy by topic"),stats=new Map();
  for(const a of read().attempts||[]){const v=stats.get(a.topic)||[0,0];v[0]+=Number(a.pass);v[1]++;stats.set(a.topic,v)}
  heat.append(node("p","Based on daily challenge runs and custom test cases on this browser."));
  for(const [title,[n,t]] of stats){const pct=Math.round(n*100/t),cell=node("p",title+" · "+n+"/"+t+" passed · "+pct+"%");cell.style.cssText="border-left:6px solid hsl("+pct*1.45+" 65% 38%);padding:10px;background:hsla("+pct*1.45+" 75% 46% / .13)";heat.append(cell)}
  go(heat,"Practice Coach","Daily Challenge","Code Lab")
 }
 async function showcase(root){
  const b=box(root,"My achievements"),awards=await query(db.from("launch_awards").select("*").eq("student",account).eq("revoked",false)),badges=await query(db.from("edu_rewards").select("*").eq("student",account));
  const lines=[...awards.map(a=>a.issued+" · "+a.course),...badges.map(r=>r.item+" badge"),Object.keys(state.challengeDays||{}).length+" daily challenges completed"];
  for(const line of lines)b.append(node("p",line));
  b.append(action("Download summary",()=>download("achievements.txt",lines.join("\n"))));
  go(b,"Course Credentials","Goals and Rewards","Public Portfolio","Achievements")
 }
 async function approvals(root){
  const jump=(label,name)=>root.append(action(label,()=>{
   const panel=Array.from(root.closest("details").parentNode.children).find(p=>p.dataset.title===name);
   if(!panel)throw Error("Panel unavailable.");
   panel.open=true;panel.scrollIntoView({block:"start"})
  }));
  root.append(node("p","Review pending items in their original queues. Refresh the dashboard after making decisions."));
  const queues=[
   ["Registrations","campus_students","status","Departments, batches and approvals"],
   ["Employers","plus_companies","status","Company verification"],
   ["Career requests","pro_requests","decision","Career requests and verification"],
   ["Leave","edu_records","status","Attendance and leave"],
   ["Career evidence","edu_records","status","Career records and joining proof"]
  ];
  for(const [label,t,status,panel] of queues){
   let q=db.from(t).select("*",{head:true,count:"exact"}).eq(status,"Pending");
   if(t==="edu_records")q=label==="Leave"?q.eq("kind","Leave"):q.neq("kind","Leave");
   const {count,error}=await q;
   jump(label+" · "+(error?"Count unavailable":count),panel)
  }
  const inactive=await query(db.rpc("admin_inactive_users",{p_days:14}));
  root.append(node("h3",inactive.length+" accounts inactive for 14 days"));
  jump("Review inactivity reminders","Feature controls, reminders and audit");jump("Issue course certificates","Bulk course certificates")
 }
 async function audit(root){
  const term=field(root,"Search action or table"),actor=field(root,"Admin account UUID (optional)"),view=node("div");let page=0;
  async function draw(){
   let q=db.from("placement_audit").select("*").order("id",{ascending:false});
   if(term.value.trim())q=q.ilike("event","%"+term.value.trim()+"%");
   if(actor.value.trim())q=q.eq("actor",actor.value.trim());
   const entries=await query(q.range(page*100,page*100+100));
   view.replaceChildren(node("p","Page "+(page+1)+" · recorded moderation and admin changes"));
   table(view,["Time","Actor","Action","Target"],entries.slice(0,100).map(e=>[new Date(e.created_at).toLocaleString(),e.actor||"System",e.event,e.target]));
   if(page)view.append(action("Previous",()=>{page--;return draw()}));
   if(entries.length>100)view.append(action("Next",()=>{page++;return draw()}))
  }
  root.append(action("Search history",()=>{page=0;return draw()}),view);await draw()
 }
 return {views:Object.fromEntries(workshopPages.map((n,i)=>[n,[home,coach,journal,showcase][i]])),audit,approvals,record:(topic,pass)=>change(d=>{d.attempts=[...(d.attempts||[]),{date:date(),topic,pass}].slice(-2000)})}
}
