import {shortcuts} from "./compilers.js";
export function studio({db,account,node,field,action,table,checked,navigate,generateLocal,resumePicker,state,day,tr}){
 const read=async q=>checked(await q),get=(t,cols="*")=>db.from(t).select(cols),rpc=(name,args)=>read(db.rpc(name,args));
 const key="fde.studio."+account,go=(page,label=page)=>action(label,()=>navigate(page));
 const note=(r,text)=>r.append(node("p",text));
 async function pages(query){
  const all=[];
  for(let start=0;;start+=500){
   const rows=await read(query().range(start,start+499));all.push(...rows);
   if(rows.length<500)return all
  }
 }
 function box(r,title,hint){
  const b=node("section",null,"pulse-box studio");b.append(node("h3",tr(title)));if(hint)note(b,hint);r.append(b);return b
 }
 function pick(r,title,items){
  const f=field(r,title,"select");for(const [v,s] of items)f.add(new Option(s,v));return f
 }
 function save(name,content,type="text/plain"){
  const a=node("a");a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 function tabs(root,items){
  const head=node("div",null,"studio-tabs"),pane=node("div");root.append(head,pane);
  for(const [label,show] of items){
   const btn=action(tr(label),async()=>{
    for(const b of head.querySelectorAll("button"))b.setAttribute("aria-pressed",String(btn===b));
    const host=node("div");pane.replaceChildren(host);
    try{await show(host)}catch(e){note(host,e.message)}
   });head.append(btn)
  }head.firstChild.click()
 }
 function coach(root){
  const modes=[
   ["Group discussion","Simulate a moderated group discussion. Voice two named peers with different views. Respond to the learner's last point and invite a short response."],
   ["English speaking","Be an English conversation tutor. Give a realistic workplace speaking prompt. After each answer correct grammar, explain one improvement and ask a follow-up. Never judge pronunciation from text."],
   ["Salary negotiation","Role-play a hiring manager in a salary negotiation. Use the supplied currency and salary range. Make a plausible counteroffer and ask one question. Label assumptions."],
   ["Compare careers","Compare the two career paths against the supplied skills and preferences. Cover tradeoffs, skill gaps and a 30-day experiment for each."],
   ["Job skill gaps","Compare the job requirements with the resume. Map each to evidence or a gap. Do not invent experience. Suggest three measurable practice tasks."],
   ["Debug code","Analyze the code and failure. Explain probable causes, a minimal patch and regression tests. Do not claim execution."]
  ];
  const b=box(root,"Practice Studio","Use your configured Ollama model. Remove secrets and private details. Speech recognition may send audio to your browser provider.");
  const mode=pick(b,"Practice",modes.map(([m],i)=>[i,tr(m)])),prompt=field(b,"Topic and context","textarea"),extra=node("div");b.append(extra);
  const resume=resumePicker(extra).text,log=node("div"),status=node("p");status.setAttribute("role","status");b.append(log);
  const answer=field(b,"Your response","textarea"),speech=window.SpeechRecognition||window.webkitSpeechRecognition;
  let history=[],token=0,mic;
  function reset(){
   token++;send.hidden=false;mic?.abort();window.speechSynthesis?.cancel();log.replaceChildren();history=[];answer.value=status.textContent="";
   extra.hidden=mode.value!=="4";answer.parentElement.hidden=true;listen.hidden=play.hidden=end.hidden=true;send.textContent="Start";
   prompt.placeholder=["Discussion topic and your opinion","Scenario or speaking goal","Role, current offer, currency and target","Two paths, interests and experience","Paste job description","Paste code, expected output and error"][+mode.value]
  }
  async function run(final){
   const id=++token,i=+mode.value,interactive=i<3;
   if(!prompt.value.trim()||i===4&&!resume.value.trim())throw Error("Enter the requested context.");
   if(history.length&&interactive&&!answer.value.trim()&&!final)throw Error("Answer before continuing.");
   const input=answer.value.trim(),result=await generateLocal(modes[i][1]+"\nContext: "+prompt.value+(i===4?"\nResume: "+resume.value:"")+"\nConversation: "+JSON.stringify(history.slice(-6))+"\nResponse: "+input+(final?"\nEnd the session. Provide specific feedback, examples and next steps. No further questions.":""),status);
   if(id!==token||!b.isConnected)return;
   if(input)note(log,"You · "+input);log.append(node("pre",result));history.push({input,result});answer.value="";
   const active=interactive&&!final;answer.parentElement.hidden=end.hidden=!active;listen.hidden=!active||!speech;play.hidden=!window.speechSynthesis;
   send.textContent=active?"Respond":"Generate again";if(final){send.hidden=true}
  }
  const send=action("Start",()=>run(false)),end=action("Finish and review",()=>run(true)),play=action("Read aloud",()=>{
   speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(history.at(-1).result);u.lang="en-IN";speechSynthesis.speak(u)
  }),listen=action("Dictate response",()=>{
   mic?.abort();mic=new speech();mic.lang="en-IN";mic.onresult=e=>answer.value+=(answer.value?" ":"")+e.results[0][0].transcript;mic.onerror=()=>status.textContent="Microphone unavailable. Type your response.";mic.start()
  });
  b.append(send,listen,play,end,action("Reset",reset),go("AI Settings"),status);
  mode.onchange=()=>{prompt.value="";reset()};prompt.oninput=resume.oninput=reset;reset();
  extra.addEventListener("change",reset);
 }
 async function circle(root,show){
  root.append(go("Study Groups","Manage study groups"));
  const ids=(await read(get("circle_members","circle_id").eq("user_id",account))).map(x=>x.circle_id);
  if(!ids.length){note(root,"Join a study group to start.");return}
  const groups=await read(get("study_circles","id,name").in("id",ids));
  const select=pick(root,"Shared with your entire group",groups.map(x=>[x.id,x.name])),area=node("div");root.append(area);
  async function draw(){const b=node("div");area.replaceChildren(b);try{await show(b,select.value)}catch(e){note(b,e.message)}}
  select.onchange=draw;await draw()
 }
 function pair(root){return circle(root,async(r,id)=>{
  const b=box(r,"Shared editor","All group members can read and edit. Changes sync after typing stops. Never paste keys or credentials.");
  const input=field(b,"Shared source code","textarea"),status=node("p"),conflict=node("div");input.className="studio-code";input.spellcheck=false;input.disabled=true;
  status.setAttribute("role","status");b.append(status,conflict);
  let rev=0,base="",busy=false,remote,timeout,loading=false;
  const draftKey=key+".draft."+id;
  function accept(row){
   base=row.source;rev=row.rev;remote=null;conflict.replaceChildren();status.textContent="Synced · version "+rev
  }
  function receive(row){
   if(!row||row.rev<=rev||busy)return;
   if(input.value===base||input.value===row.source){input.value=row.source;accept(row);return}
   remote=row;status.textContent="Another member saved changes. Compare before continuing.";
   conflict.replaceChildren(node("pre",row.source),action("Use their version",()=>{input.value=remote.source;accept(remote);sessionStorage.removeItem(draftKey)}),action("Keep my edited version",()=>{accept(remote);return flush()}))
  }
  async function sync(){
   if(loading||busy)return;loading=true;
   try{const rows=await read(get("studio_code").eq("circle",id));receive(rows[0])}finally{loading=false}
  }
  async function flush(){
   if(busy||remote||input.value===base||!r.isConnected)return;
   busy=true;const body=input.value;status.textContent="Saving…";let retry=false;
   try{
    const n=await rpc("studio_save",{grp:id,version_no:rev,body});
    if(!n){busy=false;await sync();return}
    accept({source:body,rev:n});retry=input.value!==base;if(!retry)sessionStorage.removeItem(draftKey)
   }catch(e){status.textContent=e.message+" · Draft retained in this tab."}finally{busy=false;if(retry)debounce()}
  }
  function debounce(){clearTimeout(timeout);timeout=setTimeout(flush,650)}
  input.oninput=()=>{sessionStorage.setItem(draftKey,input.value);debounce()};
  b.append(action("Save now",flush),action("Copy code",()=>navigator.clipboard.writeText(input.value)),go("Code Lab"));
  await sync();input.disabled=false;
  const draft=sessionStorage.getItem(draftKey);
  if(draft!=null&&draft!==base)b.append(action("Recover unsaved draft",()=>{input.value=draft;status.textContent="Review your draft and save when ready."}));
  const channel=db.channel("studio-"+id+"-"+Date.now()).on("postgres_changes",{event:"*",schema:"public",table:"studio_code",filter:"circle=eq."+id},e=>receive(e.new)).subscribe();
  const poll=setInterval(()=>{if(!r.isConnected){clearInterval(poll);db.removeChannel?.(channel)}else if(!document.hidden)sync().catch(e=>status.textContent=e.message)},5000)
 })}
 function git(root){
  const b=box(root,"Git playground","Local simulation with one file. Create a branch, commit an edit, push, then open and merge a pull request. No GitHub account changes.");
  const branch=field(b,"New branch name"),file=field(b,"README.md","textarea"),msg=field(b,"Commit message"),view=node("div");
  let branches={},current="main",pushed="",pr="",mainAtFork="";
  function draw(){
   const history=branches[current];file.value=history.at(-1).text;
   view.replaceChildren(node("pre","git branch · "+Object.keys(branches).join(" / ")+"\nHEAD → "+current+"\n"+history.map((x,i)=>i+"  "+x.message).reverse().join("\n")+"\n"+(pushed?"Published "+pushed:"Local only")+(pr?" · PR open → main":"")))
  }
  branches.main=[{message:"Initialize README",text:"# My portfolio"}];
  b.append(action("Create branch",()=>{const n=branch.value.trim();if(current!=="main"||!/^\w[\w-]{0,30}$/.test(n)||n in branches)throw Error("Choose a new branch name on main.");branches[n]=branches.main.slice();mainAtFork=branches.main.at(-1);current=n;draw()}),
   action("Commit",()=>{if(!msg.value.trim()||file.value===branches[current].at(-1).text)throw Error("Change the file and add a commit message.");branches[current].push({message:msg.value,text:file.value});pushed=pr=msg.value="";draw()}),
   action("Push",()=>{pushed=current;draw()}),action("Open pull request",()=>{if(pushed!==current||current==="main"||branches[current].at(-1)===mainAtFork)throw Error("Commit and push a feature branch first.");pr=current;draw()}),
   action("Merge into main",()=>{if(!pr)throw Error("Open a pull request first.");branches.main=branches[pr].slice();current="main";pr=pushed="";draw()}),view);draw()
 }
 function simulator(root){
  const b=box(root,"Company mock test","Original practice questions inspired by common assessment formats. No employer affiliation. Code goes to your configured judge and is saved in Code Lab.");
  const problems=[
   ["TCS","Read a nonnegative integer and print its digit sum.",[["123","6"],["0","0"],["9081","18"]]],
   ["Infosys","Read space-separated integers. Print the second largest distinct value or NONE.",[["4 3 4 1","3"],["7 7","NONE"],["-5 -8 -4","-5"]]],
   ["Amazon","Read one string and print the length of its longest substring without repeating characters.",[["abcabcbb","3"],["aaaa","1"],["abba","2"]]],
   ["Microsoft","Read space-separated daily prices. Print the maximum profit from buying once and selling later, or 0.",[["7 1 5 3 6 4","5"],["3 2 1","0"],["2 4 1 8","7"]]]
  ];
  const choice=pick(b,"Practice track",problems.map(([n],i)=>[i,n])),lang=field(b,"Language","select",["Python","Java","C++","C"]),pane=node("div");shortcuts(b,lang.value,lang);b.append(action("Start 20 minutes",()=>{
   const [name,task,tests]=problems[+choice.value],end=Date.now()+1200000;
   const clock=node("strong");pane.replaceChildren(clock,node("p",name+" · "+task),node("pre","Input  "+tests[0][0]+"\nOutput "+tests[0][1]));
   const src=field(pane,"Program using standard input and output","textarea"),out=node("pre");src.className="studio-code";
   const submit=action("Evaluate",async()=>{
    if(!src.value.trim()||Date.now()>=end)throw Error("Start a timed test and enter code.");
    const source=src.value,language=lang.value;let passed=0;out.textContent="Evaluating…";
    for(const [input,expected] of tests){
     const result=await read(db.functions.invoke("code-judge",{body:{source,lang:language,stdin:input+"\n",problem:null}}));
     if(result.error||result.verdict!=="Completed")throw Error(result.error||result.output||"Runner unavailable");
     if(result.stdout?.trim()===expected)passed++
    }
    out.textContent=name+" · "+passed+" / "+tests.length+" tests passed";
    localStorage.setItem(key+".test",out.textContent+" · "+day())
   });
   pane.append(submit,out);
   function tick(){if(!clock.isConnected)return;const left=Math.ceil((end-Date.now())/1000);clock.textContent=left>0?Math.floor(left/60)+":"+String(left%60).padStart(2,"0"):"Time up";if(left>0)setTimeout(tick,500);else{submit.hidden=true;src.readOnly=true}}
   tick()
  }),pane)
 }
 function goals(root){return circle(root,async(r,id)=>{
  const b=box(r,"Accountability board","Share one commitment per group. Agree with a partner to review it together. Group members can see the alias, commitment and deadline.");
  const list=node("div"),alias=field(b,"Alias"),goal=field(b,"Weekly commitment"),due=field(b,"Deadline","date");due.value=day();
  let mine;
  async function draw(){
   const rows=await read(get("studio_goals").eq("circle",id).order("due"));list.replaceChildren();mine=rows.find(x=>x.owner===account);
   if(mine){alias.value=mine.alias;goal.value=mine.goal;due.value=mine.due}
   for(const x of rows){
    const line=box(list,x.alias+" · "+x.due,x.goal+" · "+(x.done?"Complete":"In progress"));
    if(x===mine)line.append(action(x.done?"Reopen":"Complete",async()=>{await read(db.from("studio_goals").update({done:!x.done}).eq("circle",id).eq("owner",account));await draw()}))
   }
  }
  b.append(action("Share commitment",async()=>{
   const data={alias:alias.value,goal:goal.value,due:due.value};
   await read(mine?db.from("studio_goals").update({...data,done:false}).eq("circle",id).eq("owner",account):db.from("studio_goals").insert({...data,circle:id}));await draw()
  }),action("Refresh board",draw),go("Career Center","Find study partners"),list);await draw()
 })}
 function revision(root){
  const b=box(root,"Smart revision","Schedule spaced reviews based on your current recall. Your existing goal reminders handle delivery.");
  const topic=field(b,"Topic or mistake"),level=field(b,"Recall","select",["Forgot","Partial","Confident"]),msg=node("p");
  b.append(action("Schedule three reviews",async()=>{
   if(!topic.value.trim())throw Error("Enter a topic.");
   const dates=[[1,3,7],[2,7,14],[7,14,30]][level.selectedIndex].map(n=>{const d=new Date();d.setDate(d.getDate()+n);return day(d)});
   await read(db.from("edu_tasks").insert(dates.map((due,i)=>({due,title:"Review "+(i+1)+" · "+topic.value.trim()}))));msg.textContent=dates.join("  ·  ");topic.value=""
  }),go("Goals and Rewards"),msg)
 }
 async function feedback(root){
  const b=box(root,"Interview improvements","Record feedback you received and the specific change to practice next.");
  const name=field(b,"Company and round"),comment=field(b,"Feedback","textarea"),plan=field(b,"Next action"),list=node("div");
  async function draw(){
   const rows=await read(get("studio_feedback").order("created",{ascending:false}));list.replaceChildren();
   for(const x of rows){
    const line=box(list,x.round_name,x.feedback);note(line,x.plan);
    line.append(action(x.done?"Completed · reopen":"Mark practiced",async()=>{await read(db.from("studio_feedback").update({done:!x.done}).eq("id",x.id));await draw()}))
   }
  }
  b.append(action("Save improvement",async()=>{await read(db.from("studio_feedback").insert({round_name:name.value,feedback:comment.value,plan:plan.value}));name.value=comment.value=plan.value="";await draw()}),list);await draw()
 }
 async function summary(root){
  const b=box(root,"Preparation report",day());
  b.append(go("Goals and Rewards"),go("Campus Exams"),go("Application Centre"),go("Hiring Desk","Offer PDFs"),go("Campus Registration","Offer decisions"),go("Career Center","Verify letters"),go("Install App"));
  const [points,tasks,runs,weeks]=await Promise.all([rpc("edu_points"),read(get("edu_tasks","done,due").eq("student",account)),read(get("pro_runs","problem,verdict").eq("owner",account).order("created",{ascending:false}).limit(500)),read(get("pro_weeks").eq("student",account).order("week",{ascending:false}).limit(12))]);
  const rows=[["Reward balance",points],["Completed goals",tasks.filter(t=>t.done).length+" / "+tasks.length],["Overdue goals",tasks.filter(t=>!t.done&&t.due<day()).length],["Distinct challenges passed in latest 500 runs",new Set(runs.filter(x=>x.verdict==="Passed").map(x=>x.problem)).size],["Practice problems marked complete",Object.values(state.codingPractice||{}).filter(x=>x===true).length],["Last mock on this device",localStorage.getItem(key+".test")||"—"]];
  table(b,["Metric","Result"],rows);const headers=["Week","Activities","Submissions","Passed","Exam average %"],data=weeks.map(w=>[w.week,w.activity,w.submissions,w.passed,w.exam_avg??"—"]);
  if(data.length)table(b,headers,data);
  b.append(action("Download report",()=>save("FDE-preparation-"+day()+".csv",[["FDE Mission 2027",day()],...rows,[],headers,...data].map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(",")).join("\r\n"),"text/csv")))
 }
 async function monitor(root){
  const b=box(root,"Live examination monitor","Refreshes every 10 seconds. Tab changes may have legitimate causes. Use them only as review signals.");
  const exams=await read(get("campus_exams","id,title,starts_at,minutes").order("starts_at",{ascending:false}));
  if(!exams.length){note(b,"Schedule a campus exam to begin.");return}
  const choice=pick(b,"Exam",exams.map(x=>[x.id,x.title+" · "+new Date(x.starts_at).toLocaleString()])),pane=node("div");b.append(pane);
  const roster=new Map((await pages(()=>get("campus_students","student,full_name,roll_no").order("student"))).map(s=>[s.student,s.full_name+" · "+s.roll_no]));
  async function draw(){
   const x=exams[choice.selectedIndex],end=Date.parse(x.starts_at)+60000*x.minutes;
   const [rows,events]=await Promise.all([pages(()=>get("campus_attempts","student,started_at,submitted_at,answers").eq("exam",x.id).order("student")),pages(()=>get("pro_history","subject").eq("event","Exam tab hidden · "+x.id).order("id"))]);
   if(x.id!==choice.value)return;
   pane.replaceChildren(node("p",rows.length+" started · "+rows.filter(t=>t.submitted_at).length+" submitted · Updated "+new Date().toLocaleTimeString()));
   table(pane,["Student","Status","Answered","Tab changes"],rows.map(t=>[roster.get(t.student),t.submitted_at?"Submitted":Date.now()>=end?"Ended":"In progress",Object.keys(t.answers||{}).length,events.filter(e=>e.subject===t.student).length]))
  }
  choice.onchange=()=>draw().catch(e=>note(pane,e.message));await draw();
  const timer=setInterval(()=>{if(!b.isConnected)clearInterval(timer);else if(!document.hidden&&b.getClientRects().length)choice.onchange()},10000)
 }
 function tokens(s){
  const words=s.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g," ").match(/[a-zA-Z_]\w*|\d+|[^\s]/g)||[];
  const chunks=new Set();for(let i=0;i+6<=words.length;i++)chunks.add(words.slice(i,i+6).join(" "));return chunks
 }
 async function similarity(root){
  const b=box(root,"Code similarity review","Compares the latest submission per student in the last 300 runs. Scores are shared six-token sequences (Jaccard). Common templates can match. Review manually before drawing conclusions.");
  const ps=await read(get("pro_problems","id,title")),choice=pick(b,"Challenge",ps.map(x=>[x.id,x.title])),out=node("div");
  b.append(action("Compare submissions",async()=>{
   if(!choice.value)throw Error("Choose a challenge.");
   const runs=await read(get("pro_runs","owner,lang,source").eq("problem",choice.value).order("created",{ascending:false}).limit(300));
   const seen=new Set(),groups=[];
   for(const r of runs)if(!seen.has(r.owner)){seen.add(r.owner);groups.push({...r,set:tokens(r.source)})}
   const matches=[];
   for(const [i,x] of groups.entries()){
    if(i%8===0)await new Promise(f=>setTimeout(f,0));
    for(const y of groups.slice(i+1)){
     if(x.lang!==y.lang||!x.set.size||Math.min(x.set.size,y.set.size)<.65*Math.max(x.set.size,y.set.size))continue;
     let same=0;for(const k of x.set)if(y.set.has(k))same++;
     const score=same/(x.set.size+y.set.size-same);if(score>=.65)matches.push({x,y,score})
    }
   }
   out.replaceChildren(node("p",matches.length+" pairs at or above 65% · showing up to 50"));
   for(const {x,y,score} of matches.sort((a,b)=>b.score-a.score).slice(0,50)){
    const d=node("details");d.append(node("summary",Math.round(100*score)+"% · "+x.lang+" · "+x.owner+" / "+y.owner));d.ontoggle=()=>{if(d.open&&d.childElementCount===1)d.append(node("pre",x.source),node("pre",y.source))};out.append(d)
   }
  }),out)
 }
 async function duplicates(root){
  const b=box(root,"Duplicate account review","Review possible matches before editing accounts. Shared names and email aliases are not proof of a duplicate. No accounts are merged or disabled.");
  const [users,students]=await Promise.all([pages(()=>db.rpc("admin_list_users").order("user_id")),pages(()=>get("campus_students","student,full_name,roll_no,cohort").order("student"))]),keys=new Map();
  function add(k,id){if(!keys.has(k))keys.set(k,new Set());keys.get(k).add(id)}
  for(const x of users){
   const [local,domain]=String(x.user_email||"").trim().toLowerCase().split("@");
   if(domain)add("Email alias · "+(domain==="gmail.com"?local.split("+")[0].replaceAll(".",""):local)+"@"+domain,x.user_id)
  }
  for(const x of students){
   add("Roll · "+x.roll_no.toLowerCase().replace(/[\s-]/g,""),x.student);
   add("Name and cohort · "+x.full_name.toLowerCase().trim().replace(/\s+/g," ")+" · "+x.cohort,x.student)
  }
  const rows=[...keys].filter(([,ids])=>ids.size>1).map(([label,ids])=>[label,[...ids].map(id=>users.find(u=>u.user_id===id)?.user_email||id).join(" / ")]);
  note(b,rows.length+" possible matches");table(b,["Reason","Review accounts"],rows)
 }
 async function promote(root){
  const b=box(root,"Schedule semester promotion","Moves approved students in the chosen cohort and semester up one semester within the same academic year. Runs hourly after midnight IST. Archived years are skipped.");
  const [years,cohorts,plans]=await Promise.all([read(get("edu_years")),read(get("campus_cohorts")),read(get("studio_promotions").order("due",{ascending:false}))]);
  const yr=pick(b,"Academic year",years.filter(y=>!y.archived).map(y=>[y.id,y.title])),group=pick(b,"Cohort",cohorts.map(c=>[c.id,c.department+" · "+c.batch])),term=field(b,"From semester","select",Array.from({length:11},(_,i)=>i+1)),due=field(b,"Effective date (IST)","date");
  async function reload(){root.replaceChildren();await promote(root)}
  b.append(action("Schedule promotion",async()=>{
   if(!yr.value||!group.value||!due.value)throw Error("Select an active year, cohort and date.");
   if(!confirm("Schedule promotion from semester "+term.value+" to "+(+term.value+1)+" on "+due.value+"?"))return;
   await read(db.from("studio_promotions").insert({yr:yr.value,cohort:group.value,semester:+term.value,due:due.value}));await reload()
  }));
  for(const p of plans){
   const c=cohorts.find(x=>x.id===p.cohort);
   const line=box(b,p.due+" · "+years.find(y=>y.id===p.yr)?.title+" · "+c?.department+" "+c?.batch+" · Semester "+p.semester,p.processed?p.total+" promoted":"Pending");
   if(!p.processed)line.append(action("Cancel schedule",async()=>{await read(db.from("studio_promotions").delete().eq("id",p.id));await reload()}))
  }
 }
 async function shortlist(root){
  const b=box(root,"Eligibility shortlist","Automatically selects registered applicants who meet the drive rules. Verify self-reported details before publishing. Only checked eligible applicants are notified. Others remain unchanged.");
  const rows=await pages(()=>db.rpc("launch_screen").order("app")),jobs=[...new Map(rows.map(x=>[x.job,x.company+" · "+x.role]))];
  if(!jobs.length){note(b,"No approved applicants yet.");return}
  const job=pick(b,"Drive",jobs),out=node("div");b.append(out);
  function draw(){
   out.replaceChildren();const selected=rows.filter(x=>x.job===job.value&&x.status==="Registered").map(x=>{
    const c=field(out,x.candidate+" · "+x.app.slice(0,8)+" · "+(x.checks||"Eligible"),"checkbox");c.checked=x.eligible;c.disabled=!x.eligible;return [x,c]
   });
   out.append(action("Publish shortlist",async()=>{
    const ids=selected.filter(([x,c])=>x.eligible&&c.checked).map(([x])=>x.app);
    if(!ids.length)throw Error("No eligible applicants selected.");
    if(!confirm("Shortlist and notify "+ids.length+" applicants?"))return;
    const count=await rpc("studio_shortlist",{job_id:job.value,approved_ids:ids});out.replaceChildren(node("p",count+" candidates shortlisted. Refresh to recheck eligibility."))
   }))
  }job.onchange=draw;draw()
 }
 async function analytics(root){
  const b=box(root,"Placement outcomes","Current application status by drive. Counts are applications, not unique students.");
  const [drives,apps]=await Promise.all([pages(()=>get("placement_drives","id,company,role").order("id")),pages(()=>get("campus_applications","drive,result").order("id"))]);
  const choice=pick(b,"Drive",[["","All drives"],...drives.map(x=>[x.id,x.company+" · "+x.role])]),c=node("canvas");
  c.width=1000;c.height=480;c.style.width="100%";const text=node("p");
  function draw(){
   const rows=apps.filter(x=>!choice.value||x.drive===choice.value),ctx=c.getContext("2d");
   ctx.fillStyle="#f4f8ff";ctx.fillRect(0,0,c.width,c.height);ctx.font="bold 28px Arial";ctx.fillStyle="#112d48";ctx.fillText(choice.selectedOptions[0].text+" · "+rows.length+" applications",38,55,920);
   const labels=["Registered","Shortlisted","Selected","Not selected"],values=labels.map(s=>rows.filter(x=>x.result===s).length);
   labels.forEach((l,i)=>{
    const y=95+i*90;ctx.fillStyle="#193653";ctx.fillText(l,38,y+35);ctx.fillStyle="#deebf4";ctx.fillRect(255,y,585,48);
    ctx.fillStyle=["#2877d7","#7542cb","#08846e","#aa5067"][i];ctx.fillRect(255,y,585*values[i]/Math.max(1,rows.length),48);ctx.fillText(values[i],862,y+34)
   });text.textContent=labels.map((l,i)=>l+" "+values[i]).join(" · ")
  }
  choice.onchange=draw;b.append(c,text,action("Download PNG",()=>{const a=node("a");a.href=c.toDataURL();a.download="placements-"+day()+".png";a.click()}));draw()
 }
 return {views:{"Practice Studio":coach,"Coding Studio":r=>tabs(r,[["Shared editor",pair],["Git playground",git],["Company mock test",simulator]]),"Growth Plan":r=>tabs(r,[["Preparation report",summary],["Accountability board",goals],["Smart revision",revision],["Interview improvements",feedback]])},
 panels:[["Live examination monitor",monitor],["Eligibility shortlist",shortlist],["Code similarity review",similarity],["Duplicate account review",duplicates],["Schedule semester promotion",promote],["Placement outcomes",analytics]]}
}
