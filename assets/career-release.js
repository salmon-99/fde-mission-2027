import {shortcuts} from "./compilers.js";
const metrics=r=>[r.cpu_ms!=null?r.cpu_ms+" ms CPU":"",r.peak_kb!=null?r.peak_kb+" KB peak":""].filter(Boolean).join(" · ");
export function careerRelease({db,account,admin,node,field,action,table,checked,generateLocal,resumePicker,navigate,persist,record}){
 const read=async q=>checked(await q),from=t=>db.from("pro_"+t);
 const list=t=>read(from(t).select("*"));
 const rpc=(n,a)=>read(db.rpc("pro_"+n,a));
 const stamp=d=>new Date(d).toLocaleString("en-IN");
 const clean=x=>String(x??"").trim();
 const box=(root,title)=>{const b=node("section",null,"hire-box");b.append(node("h3",title));root.append(b);return b};
 function pick(root,label,items){
  const sel=field(root,label,"select");items.forEach(([k,v])=>sel.append(new Option(v,k)));return sel;
 }
 function save(root,label,fn){
  const status=node("p");status.setAttribute("role","status");
  root.append(action(label,async()=>{status.textContent="";status.textContent=await fn()||"Saved. Refresh to see the latest changes."}),status);
 }
 function number(root,label,min=0,max=100000000){
  const input=field(root,label,"number");input.min=min;input.max=max;input.step="any";return input;
 }
 function value(n){if(!n.value||!n.checkValidity())throw Error("Complete the numeric fields within their limits.");return Number(n.value)}
 function pdf(title,text,theme="Classic"){
  const frame=document.createElement("iframe");frame.style.cssText="position:fixed;left:-10000px;width:800px;height:1000px";document.body.append(frame);
  const doc=frame.contentDocument;doc.title=title;
  const style=doc.createElement("style");style.textContent="@page{margin:20mm}body{font:12pt/1.55 "+(theme==="Classic"?"Georgia":"Arial")+";color:#152840}h1{border-bottom:3px solid "+(theme==="Modern"?"#008577":"#23477d")+";padding:12px 0}article{white-space:pre-wrap;overflow-wrap:anywhere}";
  doc.head.append(style);doc.body.append(node("h1",title),node("article",text));
  frame.contentWindow.onafterprint=()=>frame.remove();frame.contentWindow.focus();frame.contentWindow.print();
 }
 function studio(root){
  const choice=field(root,"Tool","select",["Resume and job match","Interview report","Company mock test","Weak topics","Resume builder","English coach"]);
  const pane=node("div");root.append(pane);
  function draw(){
   pane.replaceChildren();const mode=choice.selectedIndex;
   pane.append(node("p","Local AI suggestions may contain mistakes. Check generated scores, questions and feedback before using them."));
   const data=mode===0||mode===4?resumePicker(pane).text:null;
   const theme=mode===4?field(pane,"Template","select",["Classic","Modern"]):null;
   const prompt=field(pane,["Job description","Interview questions and your answers","Company and role","Target role","Target role and extra experience","Your English introduction or interview answer"][mode],"textarea");prompt.rows=5;
   if(mode===5){
    pane.append(node("p","Your browser may send dictated audio to its speech service. You can type instead."));
    const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(Speech){const mic=new Speech();mic.lang="en-IN";mic.onresult=e=>{prompt.value+=" "+e.results[0][0].transcript};mic.onerror=e=>{status.textContent=e.error};pane.append(action("Dictate answer",()=>mic.start()),action("Stop",()=>mic.stop()))}
   }
   const status=node("p"),output=field(pane,"Editable report or draft","textarea");output.rows=14;
   const quiz=node("div");
   pane.append(action("Generate with local AI",async()=>{
    if(!prompt.value.trim()||data&&!data.value.trim())throw Error("Complete the input fields first.");
    const attempts=(state.readinessAttempts||[]).slice(-20).map(a=>[a.trackId,a.score]);
    if(mode===3&&!attempts.length)throw Error("Take a placement readiness quiz first.");
    const instruction=[
     "Give a 0–100% job match estimate with evidence for each requirement, gaps and edits. Do not use personal characteristics.",
     "Write an interview report with per-answer scores out of ten, evidence, specific corrections and a practice plan.",
     'Return ONLY a JSON array of five original practice questions for this role. Each item must have prompt, choices (four strings), correct (zero-based integer) and explanation. Do not claim these are real employer questions.',
     "Analyze recent track IDs and scores, rank weaknesses and give daily exercises. Results: "+JSON.stringify(attempts),
     "Draft an ATS-friendly "+theme?.value+" resume. Use only supplied facts. Avoid invented metrics and Markdown.",
     "As an English coach, correct grammar and vocabulary, explain each edit, give a clearer spoken version and a follow-up question."
    ][mode];
    const answer=await generateLocal(instruction+"\nInput: "+prompt.value+"\n"+(data?.value||""),status);
    if(mode!==2){output.value=answer;return}
    const qs=JSON.parse(answer.slice(answer.indexOf("["),answer.lastIndexOf("]")+1));
    if(!Array.isArray(qs)||qs.length!==5||qs.some(q=>!q.prompt||!Array.isArray(q.choices)||q.choices.length!==4||![0,1,2,3].includes(q.correct)))throw Error("AI quiz format was invalid. Generate again.");
    quiz.replaceChildren();output.value="";
    const answers=qs.map(q=>field(quiz,q.prompt,"select",["Choose…",...q.choices]));
    quiz.append(action("Grade practice test",()=>{
     if(answers.some(a=>!a.selectedIndex))throw Error("Answer every question.");
     const score=answers.filter((a,i)=>a.selectedIndex-1===qs[i].correct).length;
     output.value=score+"/5\n"+qs.map((q,i)=>[i+1,q.prompt,q.choices[q.correct],q.explanation].join(" · ")).join("\n");
    }));
   }),status,quiz,action("Print / Save PDF",()=>{if(!output.value)throw Error("Generate or enter your draft.");pdf(mode===4?"Resume":choice.value,output.value,theme?.value)}));
   if(mode===5)pane.append(action("Listen to feedback",()=>{speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(output.value))}));
  }choice.onchange=draw;draw();
 }
 async function profile(root){
  const github=box(root,"GitHub and portfolio"),handle=field(github,"Public GitHub username"),preview=node("div");
  github.append(action("Preview public profile",async()=>{
   if(!/^[a-z0-9-]{1,39}$/i.test(handle.value.trim()))throw Error("Enter a GitHub username");
   const url="https://api.github.com/users/"+handle.value.trim();
   const [a,b]=await Promise.all([fetch(url),fetch(url+"/repos?sort=updated&per_page=6")]);
   if(!a.ok||!b.ok)throw Error("Profile unavailable or GitHub request limit reached");
   const u=await a.json(),repos=await b.json();preview.replaceChildren(node("p",u.login+" · "+u.public_repos+" repositories"));
   const projects=field(preview,"Selected projects for your portfolio","textarea");projects.value=repos.filter(r=>!r.fork).map(r=>r.name+" — "+(r.description||"")+" "+r.html_url).join("\n");
   save(preview,"Save GitHub and projects to portfolio draft",async()=>{
    state.githubDraft={account,github:u.html_url,projects:projects.value};saveDraft();return "Draft ready. Open Public Portfolio to review and publish.";
   });
  }),preview,action("Open Public Portfolio",()=>navigate("Public Portfolio")));
  function saveDraft(){persist()}
  const study=box(root,"Semester CGPA"),sem=[];
  for(let i=1;i<=8;i++){const row=node("div",null,"tool-row");study.append(row);sem.push([number(row,"Semester "+i+" SGPA",0,10),number(row,"Credits",1,100)])}
  const cg=number(study,"CGPA out of 10",0,10);
  study.append(action("Calculate weighted CGPA",()=>{
   let credits=0,total=0;for(const [a,b] of sem)if(a.value||b.value){total+=value(a)*value(b);credits+=value(b)}
   if(!credits)throw Error("Enter at least one semester.");cg.value=(total/credits).toFixed(2);
  }));
  const branch=field(study,"Branch code"),year=number(study,"Graduation year",2000,2100),backlogs=number(study,"Backlogs",0,100);backlogs.value=0;
  const results=node("div");
  study.append(action("Check placement drives",async()=>{
   const g=value(cg),y=value(year),n=value(backlogs),b=branch.value.trim().toLowerCase();if(!b)throw Error("Enter your branch.");
   results.replaceChildren();
   const drives=await read(db.from("placement_drives").select("*").eq("published",true));
   for(const d of drives){
    const reasons=[];
    if(d.minimum_cgpa!=null&&g<d.minimum_cgpa)reasons.push("CGPA");
    if(d.graduation_year&&y!==d.graduation_year)reasons.push("year");
    if(d.max_backlogs!=null&&n>d.max_backlogs)reasons.push("backlogs");
    if(d.branches&&!d.branches.toLowerCase().split(/[,;|]/).map(s=>s.trim()).some(s=>[b,"any","all","all branches"].includes(s)))reasons.push("branch");
    const left=Math.ceil((Date.parse(d.deadline+"T23:59:59+05:30")-Date.now())/86400000);
    const card=box(results,d.company+" · "+d.role);
    card.append(node("p",left<=0?"Closed":(reasons.length?"Check "+reasons.join(", "):"Structured criteria met")+" · "+left+" days left"),node("p","Confirm other requirements · "+d.eligibility));
    if(left>0)card.append(action("Set my placement countdown",()=>{state.placementGoal={account,title:d.company+" · "+d.role,date:d.deadline};saveDraft();card.append(node("p","Pinned on dashboard."))}));
   }if(!drives.length)results.append(node("p","No published drives."));
  }),results);
  const offers=box(root,"Compare annual offers in INR"),rows=[];
  for(const label of ["A","B"]){const panel=box(offers,"Offer "+label);rows.push(["Fixed pay","Expected variable pay","Monthly living costs","Annual deductions"].map(k=>{const n=number(panel,k);n.value=0;return n}))}
  const out=node("p");offers.append(action("Compare",()=>{const result=rows.map(([a,b,c,d])=>value(a)+value(b)-12*value(c)-value(d));out.textContent="Estimated annual surplus · A ₹"+result[0].toLocaleString("en-IN")+" · B ₹"+result[1].toLocaleString("en-IN")+" · Difference ₹"+Math.abs(result[0]-result[1]).toLocaleString("en-IN")}),out);
 }

 async function requests(root){
  const [apps,slots,drives,records]=await Promise.all([
   read(db.from("campus_applications").select("*").eq("student",account)),read(db.from("hiring_rounds").select("*").eq("booked",true).eq("outcome","Pending")),
   read(db.from("placement_drives").select("*")),read(from("requests").select("*").order("created",{ascending:false}))]);
  const kind=field(root,"Request type","select",["Document","Resume","Reschedule","Internship","Referral"]),pane=node("div");root.append(pane);
  const name=a=>{const d=drives.find(d=>d.id===a.drive);return d?d.company+" · "+d.role:a.id};
  function draw(){
   pane.replaceChildren();const k=kind.value;
   const app=k==="Resume"?pick(pane,"Drive application",apps.map(a=>[a.id,name(a)])):null;
   const options=slots.filter(s=>apps.some(a=>a.id===s.application)&&Date.parse(s.starts)>Date.now());
   const slot=k==="Reschedule"?pick(pane,"Booked interview",options.map(s=>[s.id,s.label+" · "+stamp(s.starts)])):null;
   const file=k==="Document"?field(pane,"Private PDF, maximum 5 MB","file"):null;if(file)file.accept="application/pdf";
   const details=k==="Resume"?resumePicker(pane,true).text:field(pane,({Document:"Document name and purpose",Reschedule:"Reason and preferred dates with time zone",Internship:"Full name, employer, position and verified completion dates",Referral:"Alumni referral · company, opportunity and public application link. Approved text is visible to members."})[k],"textarea");
   save(pane,"Submit "+k.toLowerCase(),async()=>{
    const id=crypto.randomUUID(),data={id,kind:k,details:details.value.trim()};
    if(!data.details||data.details.length>16000)throw Error("Enter 1–16,000 characters.");
    if(app){if(!app.value)throw Error("Register for a drive first.");data.application=app.value}
    if(slot){if(!slot.value)throw Error("No upcoming booking.");data.slot=slot.value;data.application=options.find(s=>s.id===slot.value).application}
    if(file){const f=file.files[0];if(!f||f.size>5242880||f.type!=="application/pdf"||await f.slice(0,5).text()!=="%PDF-")throw Error("Choose a PDF up to 5 MB.");
     await read(db.storage.from("fde-verification").upload(account+"/"+id+".pdf",f))}
    await read(from("requests").insert(data));return "Submitted for review. Refresh for status.";
   });
  }kind.onchange=draw;draw();
  for(const r of records.filter(r=>r.owner===account)){
   const panel=box(root,r.kind+" · "+r.decision);
   panel.append(node("p",r.details),node("p",r.feedback||""));
   if(r.kind==="Internship"&&r.decision==="Approved")panel.append(action("Print completion certificate",()=>pdf("Internship completion","FDE Mission 2027 · Placement office record\n\n"+r.details+"\n\nApproved "+stamp(r.reviewed)+"\nRecord "+r.id)));
  }
  const board=box(root,"Alumni referrals");for(const r of records.filter(x=>x.kind==="Referral"&&x.decision==="Approved"))board.append(node("p",r.details));
 }
 async function reviews(root){
  const records=await read(from("requests").select("*").order("created",{ascending:false}));
  const pending=records.filter(r=>r.decision==="Pending"&&r.owner!==account&&(admin||["Resume","Reschedule"].includes(r.kind)));
  if(!pending.length)root.append(node("p","No pending reviews."));
  for(const r of pending){
   const panel=box(root,r.kind+" · "+stamp(r.created));
   panel.append(node("small",r.application?"Application "+r.application:"Account "+r.owner),node("p",r.details));
   if(r.kind==="Document")panel.append(action("Download for verification",async()=>{
    const blob=await read(db.storage.from("fde-verification").download(r.owner+"/"+r.id+".pdf"));
    const a=node("a");a.href=URL.createObjectURL(blob);a.download="verification.pdf";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   }));
   const result=field(panel,"Decision","select",r.kind==="Resume"?["Shortlisted","Rejected"]:["Approved","Rejected"]);
   const note=field(panel,"Feedback to applicant","textarea");
   const date=r.kind==="Reschedule"?field(panel,"Replacement time (local)","datetime-local"):null;
   panel.append(action("Publish decision",async()=>{
    if(!confirm("Publish "+result.value+" for this request?"))return;
    await rpc("review",{req:r.id,result:result.value,note:note.value,replacement:date?.value?new Date(date.value).toISOString():null});
    panel.replaceChildren(node("p","Decision published."));
   }));
  }
 }
 async function compiler(root){
  const problems=await rpc("contests"),practice=pick(root,"Mode",[["","Practice"],...problems.map(p=>[p.id,p.title])]),statement=node("p");root.append(statement);
  practice.onchange=()=>{const p=problems.find(p=>p.id===practice.value);statement.textContent=p?p.prompt+" · Closes "+stamp(p.ends):""};
  const lang=field(root,"Language","select",["Python","Java","C","C++"]),source=field(root,"Source code · Java class must be Main","textarea"),stdin=field(root,"Standard input for practice","textarea");source.rows=14;
  shortcuts(root,lang.value,lang);
  const output=node("pre");root.append(node("p","Code and input go to the configured Judge0 runner. Your source and verdict are stored in your account. Remove secrets before submitting."),action("Run or submit",async()=>{
   if(!source.value.trim()||source.value.length>30000)throw Error("Enter up to 30,000 characters of source.");
   output.textContent="Running…";
   try{
    const r=await read(db.functions.invoke("code-judge",{body:{lang:lang.value,source:source.value,stdin:practice.value?"":stdin.value,problem:practice.value||null}}));
    output.textContent=r.error||[r.verdict,metrics(r),r.total?r.passed+"/"+r.total+" hidden tests":"",r.output].join("\n");await history();
   }catch(e){output.textContent="Runner unavailable. Check code-judge deployment.";throw e}
  }),output);
  const submit=output.previousElementSibling;
  import("./workbench.js").then(({workbench})=>{if(root.isConnected)workbench({root,lang,source,stdin,output,submit,node,action,account})}).catch(()=>{});
  const builder=box(root,"Custom practice tests"),topic=field(builder,"Topic"),cases=node("div"),results=node("div"),tests=[];
  builder.append(node("p","Practice only · up to five cases. Each execution uses one of six available runs per minute. Source and inputs go to the configured runner."),cases);
  function add(){
   if(tests.length>=5)throw Error("Maximum five tests.");
   const row=box(cases,"Test"),input=field(row,"Standard input","textarea"),expected=field(row,"Expected standard output","textarea"),t={input,expected};
   tests.push(t);row.append(action("Remove test",()=>{tests.splice(tests.indexOf(t),1);row.remove()}))
  }
  add();
  builder.append(action("Add test",add),action("Run custom tests",async()=>{
   if(practice.value)throw Error("Select Practice before running custom tests.");
   const code=source.value,language=lang.value,label=topic.value.trim()||language;
   const batch=tests.map(t=>[t.input.value,t.expected.value.trim()]);
   if(!code.trim()||code.length>30000||!batch.length||batch.some(([i,o])=>i.length>5000||o.length>12000))throw Error("Check source, test count and input sizes.");
   results.replaceChildren();
   try{
    for(const [i,[input,expected]] of batch.entries()){
     const result=await read(db.functions.invoke("code-judge",{body:{lang:language,source:code,stdin:input,problem:null}}));
     if(result.error)throw Error(result.error);
     if(result.verdict!=="Completed")throw Error(result.output||result.verdict);
     if(typeof result.stdout!=="string")throw Error("Update the code-judge function to grade custom cases.");
     const passed=!result.truncated&&result.stdout.trim()===expected;
     record(label,passed);
     results.append(node("h4","Case "+(i+1)+" · "+(passed?"Passed":"Retry")),node("pre","Expected: "+expected+"\nReceived: "+result.stdout+(result.truncated?" (truncated)":"")));
    }
   }finally{await history()}
  }),results);
  const log=node("div");root.append(log);
  async function history(){
   const [mine,shared]=await Promise.all([read(from("runs").select("*").eq("owner",account).order("created",{ascending:false}).limit(100)),read(from("runs").select("*").eq("shared",true).neq("owner",account).order("created",{ascending:false}).limit(50))]);
   log.replaceChildren();
   if(mine.length>=2){
    const compare=box(log,"Compare two submissions"),choices=mine.map((r,i)=>[String(i),r.lang+" · "+stamp(r.created)+" · "+r.id.slice(0,6)]);
    const before=pick(compare,"Earlier version",choices),after=pick(compare,"Later version",choices),diff=node("div");before.selectedIndex=1;
    compare.append(action("Compare by line",()=>{
     const a=mine[+before.value].source.split("\n"),b=mine[+after.value].source.split("\n"),changes=[];
     for(let i=0;i<Math.max(a.length,b.length);i++)if(a[i]!==b[i])changes.push([i+1,a[i]??"—",b[i]??"—"]);
     diff.replaceChildren(node("p",changes.length+" different line positions"));
     if(changes.length)table(diff,["Line","Before","After"],changes);
     diff.style.whiteSpace="pre-wrap";
    }),diff)
   }
   for(const [title,rows] of [["My latest submissions",mine],["Peer review",shared]]){
    const group=box(log,title);
    for(const r of rows){
     const panel=node("details");group.append(panel);
     panel.append(node("summary",r.lang+" · "+r.verdict+" · "+stamp(r.created)+" "+metrics(r)),node("pre",r.source));
     if(r.owner===account)panel.append(action("Load source",()=>{source.value=r.source;lang.value=r.lang;practice.value=r.problem||"";practice.onchange();source.focus()}),action(r.shared?"Stop sharing":"Share for peer review",async()=>{
      if(!r.shared&&!confirm("Show this source to all signed-in members?"))return;
      await rpc("share",{run_id:r.id,show_code:!r.shared});await history();
     }));
     const thread=node("div");panel.append(thread);
     async function comments(){
      const notes=await read(from("comments").select("*").eq("run",r.id).order("created"));
      thread.replaceChildren();for(const c of notes)thread.append(node("p",stamp(c.created)+" · "+c.body));
      if(r.shared){const note=field(thread,"Constructive feedback","textarea");thread.append(action("Post feedback",async()=>{await read(from("comments").insert({run:r.id,body:note.value}));await comments()}))}
     }
     panel.ontoggle=()=>{if(panel.open)comments().catch(e=>thread.textContent=e.message)};
    }
   }
  }await history();
 }
 async function problems(root){
  const title=field(root,"Challenge name"),prompt=field(root,"Problem, input and output format","textarea"),starts=field(root,"Start","datetime-local"),ends=field(root,"End","datetime-local"),tests=field(root,"Hidden cases · 1 to 5 JSON objects","textarea");
  tests.value=JSON.stringify([{input:"2 3",output:"5"}]);
  const contestKind=field(root,"Contest type","select",["General","Debugging","Company-specific"]),companyName=field(root,"Company for practice contest");
  contestKind.onchange=()=>{
    if(contestKind.value==="Debugging"&&!prompt.value){
      title.value="Fix the sum";prompt.value="Read two integers and print their sum. Diagnose this bug: read a,b; print(a-b). Submit corrected code.";
      tests.value=JSON.stringify([{input:"2 3",output:"5"},{input:"7 -1",output:"6"}])
    }
  };
  const repeat=field(root,"Contest schedule","select",["Once","Daily","Weekly"]),times=field(root,"Number of rounds using these tests","number");times.value=1;
  save(root,"Schedule coding contest",async()=>{
   if(contestKind.value==="Company-specific"&&!companyName.value.trim())throw Error("Enter a company name.");
   const prefix=contestKind.value==="General"?"":contestKind.value==="Debugging"?"Debugging · ":companyName.value.trim()+" practice · ";
   const cases=JSON.parse(tests.value);
   if(!Array.isArray(cases)||!cases.length||cases.length>5||cases.some(c=>typeof c.input!=="string"||typeof c.output!=="string"||c.input.length>5000||c.output.length>5000))throw Error("Use 1–5 input/output string pairs of at most 5,000 characters.");
   const date=new Date(starts.value),finish=new Date(ends.value);
   const gap=repeat.selectedIndex===1?86400000:604800000;
   const n=repeat.selectedIndex?Number(times.value):1;
   if(!Number.isInteger(n)||n<1||n>30||!(finish>date)||(n>1&&finish-date>gap))throw Error("Check duration and number of rounds (1–30).");
   await read(from("problems").insert(Array.from({length:n},(_,i)=>({title:prefix+title.value+(n>1?" · "+(i+1):""),prompt:prompt.value,starts:new Date(+date+gap*i).toISOString(),ends:new Date(+finish+gap*i).toISOString(),tests:cases}))));
  });
  for(const p of await list("problems")){
   const section=box(root,p.title+" · "+stamp(p.ends));
   const rows=await read(from("runs").select("owner,verdict,passed,total,created").eq("problem",p.id).order("passed",{ascending:false,nullsFirst:false}));
   table(section,["Student ID","Result","Tests","Submitted"],rows.map(r=>[r.owner,r.verdict,r.total?r.passed+"/"+r.total:"—",stamp(r.created)]));
  }
 }

 async function weeks(root){
  if(admin)save(root,"Rebuild previous week",async()=>{await rpc("refresh_reports")});
  const base=from("weeks").select("*");const rows=await read((admin?base:base.eq("student",account)).order("week",{ascending:false}).limit(500));
  table(root,["Week","Student","Activities","Code runs","Passed contests (runs)","Published exam avg %"],rows.map(r=>[r.week,r.student,r.activity,r.submissions,r.passed,r.exam_avg]));
  if(!rows.length)root.append(node("p","No reports generated yet. Reports cover approved students for the previous Monday through Sunday."));
 }
 async function live(root){
  const users=await read(db.rpc("admin_list_users"));
  const who=id=>users.find(u=>u.user_id===id)?.user_email||id;
  const view=box(root,"Recent activity · refreshes every 30 seconds");
  const log=box(root,"Account changes and exam signals");
  log.append(node("p","A hidden tab can indicate an interruption. Review with the student before drawing conclusions."));
  const rows=node("div");log.append(rows);
  async function refresh(){
   if(!view.isConnected||!view.closest("details")?.open)return;
   const [events,records]=await Promise.all([read(db.rpc("admin_recent_user_activity",{p_limit:40,p_offset:0})),read(from("history").select("*").order("created",{ascending:false}).limit(150))]);
   view.replaceChildren(node("h3","Live activity · "+stamp(Date.now())));
   table(view,["User","Page","Activity","At"],events.map(r=>[r.user_email,r.page_name,r.action_label||r.event_type,stamp(r.occurred_at)]));
   rows.replaceChildren();table(rows,["Account","Event","Actor","At"],records.map(r=>[who(r.subject),r.event,who(r.actor),stamp(r.created)]));
  }
  await refresh();const timer=setInterval(()=>{if(!root.isConnected)clearInterval(timer);else refresh().catch(e=>view.textContent=e.message)},30000);
 }
 async function targets(root){
  const [groups,students,offers,goals]=await Promise.all([read(db.from("campus_cohorts").select("*")),read(db.from("campus_students").select("*").eq("status","Approved")),read(db.from("campus_applications").select("student").eq("response","Accepted").eq("result","Selected")),list("targets")]);
  for(const g of groups){
   const group=students.filter(s=>s.cohort===g.id),count=group.filter(s=>offers.some(a=>a.student===s.student)).length;
   const section=box(root,g.department+" · "+g.batch);
   const goal=number(section,"Target percentage",1,100);goal.value=goals.find(x=>x.cohort===g.id)?.goal||80;goal.step=1;
   const notice=node("p");section.append(notice);
   goal.oninput=()=>{notice.textContent=count+"/"+group.length+" accepted · "+Math.max(0,Math.ceil(group.length*goal.value/100)-count)+" more students needed"};goal.oninput();
   save(section,"Save target",async()=>{await read(from("targets").upsert({cohort:g.id,goal:value(goal)}))});
  }
 }
 async function downtime(root){
  const current=(await list("downtime"))[0];
  root.append(node("p",current?stamp(current.starts)+" – "+stamp(current.ends)+" · "+current.message:"No scheduled maintenance."));
  const start=field(root,"Start (local)","datetime-local"),end=field(root,"End (local)","datetime-local"),message=field(root,"Student notice");
  root.append(node("p","This pauses the student and staff interfaces. Admin access remains available. Schedule outside assessment windows."));
  save(root,"Schedule maintenance",async()=>{
   if(!confirm("Replace the current maintenance schedule?"))return "Cancelled";
   await read(from("downtime").upsert({id:true,starts:new Date(start.value).toISOString(),ends:new Date(end.value).toISOString(),message:message.value}));
  });
  const when=field(root,"Advance announcement (local)","datetime-local");
  save(root,"Schedule maintenance announcement",async()=>{
   const at=new Date(when.value);
   if(!current||!(at>Date.now()&&at<Date.parse(current.starts)))throw Error("Save a future maintenance window, reopen this panel and choose an earlier announcement time.");
   if(!confirm("Schedule a notice for all students? Rescheduling downtime will not update this notice."))return "Cancelled";
   await read(db.from("edu_notices").insert({title:"Scheduled maintenance",body:stamp(current.starts)+" – "+stamp(current.ends)+" · "+current.message,scheduled:at.toISOString()}))
  });
  save(root,"Clear maintenance",async()=>{await read(from("downtime").delete().eq("id",true))});
 }
 return {views:{"AI Practice Studio":studio,"Career Toolkit":profile,"Career Requests":requests,"Code Lab":compiler,"Weekly Reports":weeks},
 panels:[["Career requests and verification",reviews],["Coding contests and results",problems],["Live activity and access history",live],["Automated weekly reports",weeks],["Department targets",targets],["Scheduled maintenance",downtime]],reviews};
}

export function maintenance(db,isAdmin){
 let timer,overlay,notice,stopped=false;
 async function check(){
  if(stopped||isAdmin)return;
  try{
   const {data,error}=await db.from("pro_downtime").select("*").maybeSingle();
   if(stopped||error)return;
   const now=Date.now();
   if(data&&Date.parse(data.starts)>now&&Date.parse(data.starts)-now<=86400000){
    if(!notice){notice=document.createElement("div");notice.setAttribute("role","status");notice.style.cssText="padding:14px;background:#fff1c4;color:#543702";(document.querySelector("main")||document.body).prepend(notice)}
    notice.textContent="Maintenance · "+new Date(data.starts).toLocaleString()+" – "+new Date(data.ends).toLocaleString()+" · "+data.message
   }else{notice?.remove();notice=null}
   if(data&&Date.parse(data.starts)<=now&&Date.parse(data.ends)>now){
    if(!overlay){
     overlay=document.createElement("dialog");overlay.oncancel=e=>e.preventDefault();
     overlay.style.cssText="max-width:min(420px,85vw);padding:32px;border:0;border-radius:16px;line-height:1.6";
     document.body.append(overlay);overlay.showModal();
    }
    overlay.textContent=data.message+" · Expected return "+new Date(data.ends).toLocaleString();
   }else overlay?.close();
   if(overlay&&!overlay.open){overlay.remove();overlay=null}
  }finally{if(!stopped)timer=setTimeout(check,30000)}
 }
 check();return ()=>{stopped=true;clearTimeout(timer);notice?.remove();overlay?.remove()};
}
