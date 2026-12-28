import {careerDoc} from "./career-doc.js";

export function matchSkills(skills,description){
 const text=" "+description.toLowerCase().replace(/[^a-z0-9+#.]+/g," ").replace(/\.(?= |$)/g,"")+" ";
 const terms=[...new Set(skills.toLowerCase().split(/[,;\n]/).map(x=>x.trim()).filter(Boolean))];
 const found=terms.filter(x=>text.includes(" "+x+" "));
 return {found,score:terms.length?Math.round(100*found.length/terms.length):null}
}
export function timeLeft(deadline,now=Date.now()){
 const left=Date.parse(deadline+"T23:59:59+05:30")-now;
 if(!Number.isFinite(left)||left<0)return "Closed";
 const m=Math.floor(left/60000);
 return Math.floor(m/1440)+"d "+Math.floor(m%1440/60)+"h "+m%60+"m"
}
export function ranks(rows){
 const groups=new Map();
 for(const x of rows){
  if(!groups.has(x.department))groups.set(x.department,[]);
  groups.get(x.department).push(x)
 }
 return [...groups].map(([name,items])=>{
  items.sort((a,b)=>b.passed-a.passed||(b.exam_avg??-1)-(a.exam_avg??-1));
  let rank=0;
  return [name,items.map((x,i)=>{
   if(!i||+x.passed!==+items[i-1].passed||String(x.exam_avg)!==String(items[i-1].exam_avg))rank=i+1;
   return [rank,x.full_name,x.roll_no,x.passed??0,x.exam_avg==null?"—":Number(x.exam_avg).toFixed(1)+"%"]
  })]
 })
}
export function pathways({node,field,action,db,account,state,checked,navigate,persist,table,generateLocal,resumePicker}){
 const read=async q=>checked(await q),jump=n=>action(n,()=>navigate(n));
 function box(host,title,desc){
  const b=node("section",null,"pulse-box pathway");
  b.append(node("h3",title));if(desc)b.append(node("p",desc));host.append(b);return b
 }
 function mark(parent,label,value,fn){
  const l=node("label"),c=node("input");c.type="checkbox";c.checked=!!value;c.onchange=()=>fn(c.checked);
  l.append(c," "+label);parent.append(l);return c
 }
 async function resume(root){
  const b=box(root,"Build a résumé","Enter your own details before generating a draft with local Ollama. Versions are private to your account.");
  const text=field(b,"Your résumé facts and contact details","textarea");text.rows=9;
  const title=field(b,"Version name"),role=field(b,"Target job"),template=field(b,"Template","select",["Executive","Classic","Coastal"]);
  const output=field(b,"Editable résumé","textarea"),status=node("p"),list=box(root,"Version history");
  title.maxLength=90;output.maxLength=25000;output.rows=15;
  const styles={Executive:"Lead with a professional summary, experience and impact.",Classic:"Use a single column with education first and reverse chronological experience.",Coastal:"Lead with technical skills, projects and links."};
  template.onchange=()=>status.textContent=styles[template.value];template.onchange();
  b.append(action("Use draft",()=>{output.value=text.value}),action("Generate résumé",async()=>{
   if(!text.value.trim()||!role.value.trim())throw Error("Enter a role and your résumé facts.");
   output.value=await generateLocal("Write a concise ATS-friendly résumé in plain text with uppercase headings. Use only the following facts, no invented qualifications or metrics. "+styles[template.value]+" Job: "+role.value+"\nFacts:\n"+text.value,status)
  }),action("Save version",async()=>{
   if(!title.value.trim()||!output.value.trim())throw Error("Name your version and enter the résumé.");
   await read(db.from("path_resumes").insert({title:title.value.trim(),template:template.value,body:output.value}));
   status.textContent="Saved as a new version.";await history()
  }),action("Download PDF",()=>careerDoc("Resume","Resume",role.value||"Professional profile",output.value,template.value)),jump("Document Vault"),status);
  async function history(){
   const rows=await read(db.from("path_resumes").select("*").eq("owner",account).order("created",{ascending:false}));
   list.replaceChildren(node("h3","Version history · "+rows.length));
   for(const x of rows){
    const r=box(list,x.title,x.template+" · "+new Date(x.created).toLocaleString());
    r.append(action("Load copy",()=>{
     if(output.value&&output.value!==x.body&&!confirm("Replace the editor contents with this saved copy?"))return;
     title.value=x.title;role.value="";template.value=x.template;output.value=x.body;template.onchange();output.focus()
    }),action("Delete version",async()=>{
     if(!confirm("Permanently delete this saved version?"))return;
     await read(db.from("path_resumes").delete().eq("id",x.id).eq("owner",account));await history()
    }))
   }
  }
  await history()
 }
 function roadmap(root){
  const b=box(root,"Your placement roadmap","Choose a roadmap or create your own. Progress is saved separately for each roadmap.");
  b.classList.add("roadmap-workspace");
  const defaultTrack={id:"default",title:"General placement preparation",description:"Your original placement checklist.",stages:[
   ["Assess your baseline","Placement Readiness"],["Build daily consistency","Daily Planner"],["Solve coding problems","Daily Practice"],["Prepare your résumé","AI Resume Studio"],["Practice HR answers","Voice Interview"],["Review company questions","Interview Questions"],["Apply to open roles","Opportunity Finder"],["Review progress","Performance Comparison"]
  ]};
  const javaTrack={id:"java-fullstack-12w",title:"Java Full Stack Placement · 12 weeks",description:"Prepare for Java full-stack roles with weekly practice and a portfolio project.",stages:[
   ["Weeks 1–2 · Java fundamentals and OOP","Courses"],
   ["Weeks 3–4 · DSA, arrays and strings","Daily Practice"],
   ["Weeks 5–6 · SQL, PostgreSQL and database design","Courses"],
   ["Weeks 7–8 · Spring Boot, REST APIs and JPA","Courses"],
   ["Weeks 9–10 · React and full-stack project integration","Courses"],
   ["Week 11 · Mock interviews and résumé review","Voice Interview"],
   ["Week 12 · Company preparation and applications","Opportunity Finder"]
  ]};
  const custom=state.pathRoadmaps??=[];
  const tracks=[defaultTrack,javaTrack,...custom];
  const chooser=node("label","Roadmap"),select=node("select");
  for(const t of tracks){const opt=node("option",t.title);opt.value=t.id;select.append(opt)}
  select.value=tracks.some(t=>t.id===state.pathSelectedRoadmap)?state.pathSelectedRoadmap:"default";
  chooser.append(select);b.append(chooser);
  const add=action("Add roadmap",()=>{editor.hidden=!editor.hidden;if(!editor.hidden)title.focus()});
  b.append(add);
  const editor=node("form",null,"roadmap-editor");editor.hidden=true;
  const title=field(editor,"Roadmap name");title.required=true;title.maxLength=90;
  const description=field(editor,"Description","textarea");description.maxLength=400;
  const milestones=field(editor,"Milestones (one per line)","textarea");milestones.required=true;milestones.maxLength=2400;milestones.rows=5;
  const submit=node("button","Save roadmap");submit.type="submit";
  const cancel=node("button","Cancel");cancel.type="button";cancel.onclick=()=>{editor.hidden=true};
  const feedback=node("p");feedback.setAttribute("role","status");
  editor.append(submit,cancel,feedback);b.append(editor);
  const detail=node("section",null,"roadmap-detail");b.append(detail);
  function draw(){
   const t=tracks.find(x=>x.id===select.value)||defaultTrack;
   const checks=state.pathRoadmapChecks??={};const done=t.id==="default"?(state.pathSteps??={}):(checks[t.id]??={});
   detail.replaceChildren(node("h3",t.title),node("p",t.description||""));
   const bar=node("progress"),count=node("p");bar.max=t.stages.length;bar.setAttribute("aria-label","Roadmap progress");detail.append(bar,count);
   const update=()=>{bar.value=t.stages.filter(([label,page])=>done[t.id==="default"?page:label]).length;count.textContent=bar.value+" of "+bar.max+" milestones complete"};
   t.stages.forEach(([label,page],i)=>{
    const key=t.id==="default"?page:label,row=node("article",null,"roadmap-step");
    mark(row,(i+1)+". "+label,done[key],v=>{done[key]=v;persist();update()});
    if(page)row.append(jump(page));detail.append(row)
   });update();
  }
  select.onchange=()=>{state.pathSelectedRoadmap=select.value;persist();draw()};
  editor.onsubmit=e=>{
   e.preventDefault();
   const names=[...new Set(milestones.value.split(String.fromCharCode(10)).map(x=>x.trim()).filter(Boolean))];
   if(!title.value.trim()||!names.length||names.length>20||names.some(x=>x.length>160)){
    feedback.textContent="Enter a name and 1–20 unique milestones, each up to 160 characters.";return
   }
   const id=globalThis.crypto?.randomUUID?.()||Date.now().toString(36);
   const t={id:"custom-"+id,title:title.value.trim(),description:description.value.trim(),stages:names.map(x=>[x])};
   custom.push(t);tracks.push(t);const opt=node("option",t.title);opt.value=t.id;select.append(opt);select.value=t.id;
   state.pathSelectedRoadmap=t.id;persist();editor.reset();editor.hidden=true;feedback.textContent="";draw()
  };
  draw();
 }
 async function teams(root){
  const b=box(root,"Weekly study challenge","Invite friends to join the same Study Group. Groups are open to students. Joining the challenge shares your nickname and weekly synced study minutes with group members until you leave. Target 150 minutes each Monday–Sunday.");
  b.append(jump("Study Groups"),jump("Pomodoro Timer"));
  const [groups,joined,mine]=await Promise.all([read(db.from("study_circles").select("*")),read(db.from("circle_members").select("circle_id").eq("user_id",account)),read(db.from("path_teams").select("team").eq("member",account))]);
  if(!joined.length)b.append(node("p","Join a group first."));
  for(const g of groups.filter(g=>joined.some(j=>j.circle_id===g.id))){
   const r=box(b,g.name),active=mine.some(x=>x.team===g.id);
   r.append(action("Copy invitation",async button=>{
    await navigator.clipboard.writeText("Join "+g.name+" in Study Groups on "+new URL("./",location.href).href+" then open Placement tools → Study Challenges. The weekly goal is 150 study minutes.");
    button.textContent="Invitation copied"
   }));
   const reload=()=>navigate("Study Challenges");
   if(active)r.append(action("Leave challenge",async()=>{await read(db.from("path_teams").delete().eq("team",g.id).eq("member",account));reload()}));
   else{
    const name=field(r,"Public group nickname");name.maxLength=40;
    r.append(action("Join challenge",async()=>{
     if(!name.value.trim())throw Error("Choose a nickname.");
     await read(db.from("path_teams").insert({team:g.id,nickname:name.value.trim()}));reload()
    }))
   }
   const data=await read(db.rpc("path_scores",{p_team:g.id}));
   table(r,["Nickname","Minutes","Goal"],data.map(x=>[x.nickname,x.minutes,x.minutes>=150?"Reached":(150-x.minutes)+" left"]))
  }
 }
 async function opportunities(root){
  const b=box(root,"Live jobs and internships","Published campus drives refresh every minute. Deadlines use the end of the listed date in India. Confirm the employer’s cutoff before applying.");
  const search=field(b,"Company, role or keyword","search"),type=field(b,"Show","select",["All roles","Internships","Other roles"]),skills=field(b,"My skills, comma separated");
  const list=node("div"),status=node("p"),external=node("div");
  const profile=await db.from("student_profiles").select("skills").eq("user_id",account).maybeSingle();
  skills.value=profile.data?.skills||"";
  let jobs=[],extra=[];
  function draw(){
   list.replaceChildren();let total=0;
   const rows=[...jobs,...extra].map(j=>({...j,...matchSkills(skills.value,j.role+" "+j.eligibility)})).sort((a,b)=>b.score-a.score);
   for(const j of rows){
    const left=j.deadline?timeLeft(j.deadline):null;
    if(left==="Closed"||!(j.role+" "+j.company+" "+j.eligibility).toLowerCase().includes(search.value.trim().toLowerCase()))continue;
    const internship=/\b(intern|interns|internships?|trainee)\b/i.test(j.role);
    if(type.selectedIndex&&(type.selectedIndex===1)!==internship)continue;
    total++;const r=box(list,j.company+" · "+j.role,j.eligibility);
    r.append(node("strong",j.score==null?"Add skills to calculate overlap":j.score+"% skill match · "+(j.found.join(", ")||"No matching terms")),node("p",left?j.deadline+" · "+left+" left":"Arbeitnow · Check employer deadline"));
    if(/^https:\/\//i.test(j.application_url)){
     const a=node("a","View opening ↗");a.href=j.application_url;a.rel="noopener noreferrer";a.target="_blank";r.append(a)
    }
    if(left)r.append(jump("Campus Registration"))
   }
   if(!total)list.append(node("p","No matching openings. Try a different search or load external openings."))
  }
  async function refresh(){
   const result=await db.from("placement_drives").select("id,company,role,eligibility,application_url,deadline").eq("published",true).order("deadline");
   if(result.error)status.textContent="Campus feed unavailable. Showing any previously loaded results.";
   else{jobs=result.data;status.textContent="Campus feed updated · "+new Date().toLocaleTimeString()}
   draw()
  }
  b.append(node("p","Match is the share of your listed skills mentioned in the role or requirements. It does not establish eligibility. Internship and trainee labels use the job title."),action("Refresh campus jobs",refresh),action("Load Arbeitnow jobs",async()=>{
   const r=await fetch("https://www.arbeitnow.com/api/job-board-api",{credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(12000)});
   if(!r.ok)throw Error("External feed unavailable.");
   extra=(await r.json()).data.map(x=>({company:x.company_name,role:x.title,eligibility:[x.location,...(x.tags||[])].join(" · "),application_url:x.url}));
   external.textContent="External openings loaded from Arbeitnow. Reopen the feed for newer listings.";draw()
  }),external,status,list);
  search.oninput=skills.oninput=type.onchange=draw;
  await refresh();
  const timer=setInterval(()=>{if(!b.isConnected)clearInterval(timer);else if(!document.hidden&&!list.contains(document.activeElement))refresh().catch(()=>status.textContent="Refresh to retry.")},60000);
  const library=box(root,"Interview experience library");
  const company=field(library,"Filter by company","search"),stories=node("div");library.append(jump("Interview Experiences"),stories);
  const data=await read(db.from("interview_experiences").select("company,role,round_type,topics,tips").eq("published",true).order("company"));
  company.oninput=()=>{
   stories.replaceChildren();
   for(const x of data.filter(x=>x.company.toLowerCase().includes(company.value.trim().toLowerCase())))box(stories,x.company+" · "+x.role+" · "+x.round_type,x.topics+" · "+x.tips);
   if(!stories.children.length)stories.append(node("p","No published experiences found."))
  };company.oninput()
 }
 async function rankings(root){
  const b=box(root,"Weekly practice rankings","Approved students grouped by department. Ordered by passed runs, then exam average. Equal results share a rank. Use these practice metrics for coaching only.");
  const rows=await read(db.from("pulse_snapshots").select("week,attendance").order("week",{ascending:false}).limit(12));
  if(!rows.length){b.append(node("p","Waiting for the first weekly snapshot."));return}
  const week=field(b,"Week starting","select",rows.map(x=>x.week)),out=node("div");b.append(out);
  week.onchange=()=>{
   out.replaceChildren();
   for(const [dept,data] of ranks(rows[week.selectedIndex].attendance)){
    out.append(node("h4",dept));table(out,["Rank","Student","Roll","Passed","Exam"],data)
   }
  };week.onchange()
 }
 async function alerts(root){
  const b=box(root,"Suspicious sign-ins","Risk flags from the login service in the past seven days. Review sessions before taking action. A flag alone does not prove misuse."),out=node("div");
  async function load(){
   const data=await read(db.from("launch_logins").select("owner,device,seen").eq("risk",true).gte("seen",new Date(Date.now()-604800000).toISOString()).order("seen",{ascending:false}).limit(100));
   out.replaceChildren(node("strong",data.length+" flagged sessions · latest 100 · "+new Date().toLocaleTimeString()));
   if(data.length)table(out,["Account ID","Device","Observed"],data.map(x=>[x.owner,x.device,new Date(x.seen).toLocaleString()]))
  }
  out.setAttribute("role","status");b.append(action("Check sign-ins",load),out);await load();
  const timer=setInterval(()=>{if(!b.isConnected)clearInterval(timer);else if(!document.hidden&&b.closest("details")?.open)load().catch(()=>out.textContent="Refresh to retry.")},60000)
 }
 async function monthly(root){
  const b=box(root,"Monthly placement reports","Captured at 07:00 IST on the first of each month. Counts reflect applications registered during the preceding month and their outcomes at capture time. Accepted counts distinct students.");
  const rows=await read(db.from("path_monthly").select("*").order("period",{ascending:false}));
  const labels=["Department","Applicants","Applications","Offers","Accepted"];
  for(const r of rows){
   const data=r.totals.map(x=>[x.department,x.applicants,x.applications,x.offers,x.accepted]);
   const name=r.period.slice(0,7);
   const block=box(b,name,"Captured "+new Date(r.generated).toLocaleString());
   if(data.length)table(block,labels,data);else block.append(node("p","No applications recorded."));
   block.append(action("Download monthly PDF",()=>careerDoc("Placements-"+name,"Placement report",name,data.length?[labels,...data].map(x=>x.join("  |  ")).join("\n"):"No applications recorded.")))
  }
 }
 async function approvals(root){
  const b=box(root,"Review pending registrations","Review names and roll numbers before approving or rejecting. Only pending campus registrations are affected."),status=node("p"),list=node("div");
  const cohorts=await read(db.from("campus_cohorts").select("*"));
  const select=field(b,"Department and batch","select",["All cohorts",...cohorts.map(x=>x.department+" · "+x.batch)]);
  const choices=new Set();let rows=[];
  function draw(){
   choices.clear();list.replaceChildren();
   const visible=rows.filter(x=>!select.selectedIndex||cohorts[select.selectedIndex-1].id===x.cohort);
   if(!visible.length)list.append(node("p","No pending registrations."));
   for(const x of visible)mark(list,x.full_name+" · "+x.roll_no+" · "+(cohorts.find(c=>c.id===x.cohort)?.department||""),yes=>yes?choices.add(x.student):choices.delete(x.student))
  }
  async function load(){rows=await read(db.from("campus_students").select("student,cohort,full_name,roll_no").eq("status","Pending").order("full_name"));draw()}
  select.onchange=draw;b.append(list);
  for(const decision of ["Approved","Rejected"])b.append(action(decision==="Approved"?"Approve selected":"Reject selected",async()=>{
   const ids=[...choices];
   if(!ids.length||ids.length>100)throw Error("Select 1–100 pending students.");
   if(!confirm("Set "+ids.length+" pending registration(s) to "+decision+"?"))return;
   const changed=await read(db.from("campus_students").update({status:decision}).in("student",ids).eq("status","Pending").select("student"));
   status.textContent=changed.length+" of "+ids.length+" updated.";await load()
  }));
  b.append(status);await load()
 }
 return {views:{"AI Resume Studio":resume,"Placement Roadmap":roadmap,"Study Challenges":teams,"Opportunity Finder":opportunities},rankings,alerts,monthly,approvals}
}
