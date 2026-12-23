import {optionalPages} from "./workshop.js";
export const modules=["AI Interview Room","Learning Passport","Campus Community","Alumni Sessions","Support Tickets","Session Manager"];
export function suite(db,uid,helpers={}){
 const {generateLocal,resumePicker,navigate,admin}=helpers;
 function el(tag,text){const n=document.createElement(tag);if(text!=null)n.textContent=String(text);return n}
 function box(root,title){const s=el("section");s.className="hire-box";s.append(el("h3",title));root.append(s);return s}
 function input(root,name,type="text",val=""){
  const label=el("label",name),n=el(type==="textarea"||type==="select"?type:"input");
  if(n.tagName==="INPUT")n.type=type;
  if(type!=="file")n.value=val;if(type==="textarea")n.rows=5;
  label.append(n);root.append(label);return n;
 }
 function pick(root,title,options){
  const n=input(root,title,"select");for(const o of options)n.append(Array.isArray(o)?new Option(o[1],o[0]):new Option(o,o));return n;
 }
 function btn(root,title,fn){
  const b=el("button",title),out=el("small");out.setAttribute("role","status");b.type="button";
  b.onclick=async()=>{b.disabled=true;out.textContent="Working…";try{const result=await fn();out.textContent=typeof result==="string"?result:""}catch(e){out.textContent=e.message||String(e)}finally{b.disabled=false}};
  root.append(b,out);return b;
 }
 function grid(root,rows){
  const wrap=el("div"),table=el("table");wrap.style.overflowX="auto";
  rows.forEach((row,i)=>{const tr=el("tr");for(const v of row)tr.append(el(i?"td":"th",v??"—"));table.append(tr)});wrap.append(table);root.append(wrap);
 }
 const ok=async q=>{const r=await q;if(r.error)throw r.error;return r.data};
 const from=name=>db.from("plus_"+name);
 const read=name=>ok(from(name).select("*"));
 const rpc=(name,args)=>ok(db.rpc("plus_"+name,args));
 const date=x=>new Date(x).toLocaleString("en-IN");
 function download(blob,name){const a=el("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
 function print(title,content){
  const frame=el("iframe");frame.style.cssText="position:fixed;left:-10000px;top:0;width:900px;height:1000px";document.body.append(frame);
  const d=frame.contentDocument;d.title=title;
  d.head.append(el("style","body{font:11pt/1.55 Arial;color:#142943}article{break-after:page;white-space:pre-wrap}article:last-child{break-after:auto}h1{border-bottom:3px solid #067973;padding-bottom:12px}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #bbb;padding:5px;text-align:left}tr{break-inside:avoid}"));
  d.body.append(content.cloneNode(true));frame.contentWindow.onafterprint=()=>frame.remove();frame.contentWindow.focus();frame.contentWindow.print();
 }
 async function record(kind,title,note="",score=null,done=false){
  await ok(from("records").insert({kind,title,note,score,done}));return "Saved in Learning Passport.";
 }
 function studio(root){
  const coach=box(root,"Interview practice"),role=input(coach,"Target role","text","Software engineer"),mode=pick(coach,"Round",["HR","Technical","Behavioural"]);
  const status=el("p");coach.append(status);
  const ask=prompt=>generateLocal(prompt,status);
  const q=input(coach,"Question","textarea"),answer=input(coach,"Answer transcript · edit before review","textarea");
  btn(coach,"Ask next question",async()=>{q.value=await ask("Ask one realistic "+mode.value+" interview question for "+role.value+". No answer.");answer.value=""});
  const video=el("video");video.playsInline=true;video.controls=true;video.style.cssText="display:block;width:100%;max-width:520px;margin:14px auto;background:#102441;border-radius:12px";video.hidden=true;
  const notice=el("p","Recordings stay in this tab. Optional browser dictation may send audio to your browser’s speech provider. You can type instead.");
  coach.append(notice,video);const dictate=input(coach,"Use speech recognition","checkbox");
  let stream,rec,mic,clip,started,duration=0,watch;
  function stop(){
   if(rec?.state==="recording"){duration=(Date.now()-started)/1000;rec.stop()}
   stream?.getTracks().forEach(t=>t.stop());mic?.stop();clearInterval(watch);
  }
  btn(coach,"Record answer",async()=>{
   if(!navigator.mediaDevices||!window.MediaRecorder)throw Error("Camera recording unavailable. Type a response.");
   if(rec?.state==="recording")return "Already recording";
   stream=await navigator.mediaDevices.getUserMedia({audio:true,video:true});
   if(!coach.isConnected){stop();return}
   try{
    const chunks=[];rec=new MediaRecorder(stream);video.hidden=false;video.muted=true;video.srcObject=stream;await video.play();
    rec.ondataavailable=e=>chunks.push(e.data);
    rec.onstop=()=>{
     if(clip)URL.revokeObjectURL(clip);if(!coach.isConnected)return;
     clip=URL.createObjectURL(new Blob(chunks,{type:chunks[0]?.type||"video/webm"}));video.srcObject=null;video.src=clip;video.muted=false;
     notice.textContent="Recorded "+Math.round(duration)+" seconds. Review the transcript before analysis.";
    };
    rec.start();started=Date.now();watch=setInterval(()=>{if(!coach.isConnected||Date.now()-started>300000)stop()},500);
    const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(dictate.checked&&Speech){
     mic=new Speech();mic.continuous=true;mic.lang="en-IN";mic.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)answer.value+=" "+e.results[i][0].transcript};
     mic.onerror=()=>notice.textContent="Dictation unavailable. Enter the transcript manually.";mic.start();
    }else notice.textContent="Recording for up to five minutes. Enter the transcript manually.";
   }catch(e){stop();throw e}
  });
  btn(coach,"Stop recording",stop);
  const feedback=el("p");coach.append(feedback);
  btn(coach,"Review spoken answer",async()=>{
   if(!answer.value.trim()||!q.value.trim())throw Error("Enter the question and transcript.");
   const pace=duration?Math.round(answer.value.trim().split(/\s+/).length*60/duration)+" estimated words per minute. ":"";
   feedback.textContent=pace+await ask("Review this "+mode.value+" answer for clarity, evidence, filler words and structure. Give one revised example and a follow-up. Question: "+q.value+" Answer: "+answer.value);
  });
  const prep=box(root,"Personalized practice"),data=(state.readinessAttempts||[]).slice(-15).map(x=>[x.trackId,x.score]),result=input(prep,"Review generated practice","textarea");
  const context=()=>role.value+" · recent readiness tracks and scores "+JSON.stringify(data)+" · solved "+Object.values(state.codingPractice||{}).filter(v=>v===true).length;
  btn(prep,"Generate five questions",async()=>{result.value=await ask("Write five numbered practice questions prioritizing weak areas for "+context())});
  btn(prep,"Save question set",()=>{if(!result.value.trim())throw Error("Generate a set first.");return record("Question",role.value,result.value)});
  btn(prep,"Today’s recommendations",async()=>{result.value=await ask("Plan today's 60 minutes with time boxes and a measurable goal for "+context())});
  const resume=box(root,"Resume comparison"),before=resumePicker(resume).text,after=input(resume,"Suggested revision","textarea");before.rows=after.rows=12;
  btn(resume,"Improve draft",async()=>{if(!before.value.trim())throw Error("Enter your draft.");after.value=await ask("Rewrite this resume for "+role.value+" without adding claims. Return only the revised resume. "+before.value)});
 }
 async function passport(root){
  const [records,student,apps,joining,certs]=await Promise.all([ok(from("records").select("*").order("created",{ascending:false})),ok(db.from("campus_students").select("*").eq("student",uid).maybeSingle()),ok(db.from("campus_applications").select("*").eq("student",uid)),read("joining"),ok(db.from("practice_certificates").select("*").eq("student_id",uid))]);
  const page=box(root,"Digital placement passport");
  page.append(el("p",student?student.full_name+" · "+student.roll_no+" · "+student.status:"Complete Campus Registration to add college details."),el("p",apps.length+" applications · "+apps.filter(a=>a.result==="Selected").length+" offers · "+certs.length+" practice certificates"));
  const timeline=certs.map(c=>[c.issued_at,"Certificate",c.title]);
  for(const a of apps){
   if(a.published_at)timeline.push([a.published_at,"Application",a.result]);
   const j=joining.find(x=>x.application===a.id);if(j)page.append(el("p","Joining "+j.joining+" · "+j.stage+" · "+j.instructions));
  }
  page.append(el("h4","Competencies · self-assessment"));
  for(const r of records.filter(r=>r.kind==="Skill")){
   const bar=el("progress");bar.max=100;bar.value=r.score;page.append(el("p",r.title+" · "+r.score+"%"),bar);
  }
  for(const r of records.filter(r=>r.done))timeline.push([r.created,r.kind,r.title]);
  grid(page,[["Achievement date","Type","Record"],...timeline.sort((a,b)=>Date.parse(b[0])-Date.parse(a[0])).map(([d,t,n])=>[date(d),t,n])]);
  btn(root,"Download passport PDF",async()=>{
   const {careerDoc}=await import("./career-doc.js");
   const extra=await ok(db.from("career_awards").select("title,issued").eq("student",uid));
   const details=[apps.length+" applications · "+apps.filter(a=>a.result==="Selected").length+" offers","", "SKILLS (SELF-ASSESSED)",...records.filter(r=>r.kind==="Skill").map(x=>x.title+" · "+x.score+"%"),"","PLACEMENT TIMELINE",...timeline.map(([d,t,n])=>date(d)+" · "+t+" · "+n),"","CODING CERTIFICATES",...extra.map(x=>x.issued.slice(0,10)+" · "+x.title)];
   careerDoc("Placement-passport",student?.full_name||"Placement passport","FDE Mission 2027 · "+(student?.roll_no||"Student"),details.join("\n"))
  });
  btn(root,"Print passport / Save PDF",()=>print("Placement passport",page));
  const heat=box(root,"Preparation activity · last 13 weeks");
  const counts=new Map((await rpc("heatmap")).map(r=>[r.day_key,Number(r.actions)]));
  const chart=el("div"),info=el("p","Select a date for the number of recorded portal actions. Darker cells show more activity.");
  chart.style.cssText="display:grid;grid-template-rows:repeat(7,16px);grid-template-columns:repeat(13,minmax(0,22px));grid-auto-flow:column;gap:3px";
  for(let i=90;i>=0;i--){
   const key=new Date(Date.now()+19800000-i*86400000).toISOString().slice(0,10),n=counts.get(key)||0,cell=el("button");
   cell.type="button";cell.title=key+" · "+n+" recorded actions";cell.setAttribute("aria-label",cell.title);
   cell.style.cssText="min-width:0;width:100%;height:16px;min-height:0;padding:0;border:0;margin:0;border-radius:3px;background:"+["#dae5eb","#98e0cd","#44b79f","#086b60"][n>=25?3:n>=8?2:n?1:0];
   cell.onclick=()=>info.textContent=cell.title;chart.append(cell);
  }
  heat.append(chart,info);
  btn(root,"Coding heatmap",()=>navigate("Coding Heatmap"));btn(root,"Edit dashboard widgets",()=>navigate("Dashboard"));
  const form=box(root,"Learning record"),kind=pick(form,"Type",["Milestone","Skill","Marksheet"]),title=input(form,"Goal, skill or semester"),notes=input(form,"Notes","textarea"),score=input(form,"Skill level or marks (%)","number"),file=input(form,"Marksheet PDF · maximum 5 MB","file");file.accept="application/pdf";
  btn(form,"Save record",async()=>{
   if(!title.value.trim())throw Error("Add a title.");
   if(kind.value==="Milestone")return record(kind.value,title.value,notes.value);
   if(!score.value||!Number.isInteger(+score.value)||+score.value<0||+score.value>100)throw Error("Enter 0–100.");
   if(kind.value==="Skill")return record(kind.value,title.value,notes.value,+score.value);
   const f=file.files[0];if(!f||f.size>5242880||f.type!=="application/pdf"||await f.slice(0,5).text()!=="%PDF-")throw Error("Choose a PDF up to 5 MB.");
   const id=crypto.randomUUID(),key=uid+"/"+id+".pdf",bucket=db.storage.from("fde-marks");
   await ok(bucket.upload(key,f));try{await ok(from("records").insert({id,kind:"Marksheet",title:title.value,note:notes.value,score:+score.value}))}catch(e){await bucket.remove([key]);throw e}
   return "Saved privately. Refresh to view.";
  });
  for(const r of records){
   const line=box(root,r.kind+" · "+r.title+(r.score!=null?" · "+r.score+"%":""));line.append(el("p",r.note));
   if(r.kind==="Milestone")btn(line,r.done?"Reopen":"Mark complete",async()=>{await ok(from("records").update({done:!r.done}).eq("id",r.id));await redraw(root,passport)});
   const key=uid+"/"+r.id+".pdf";
   if(r.kind==="Marksheet")btn(line,"Download PDF",async()=>download(await ok(db.storage.from("fde-marks").download(key)),"marksheet.pdf"));
   btn(line,"Delete record",async()=>{if(!confirm("Permanently delete this learning record and any attached file?"))return;if(r.kind==="Marksheet")await ok(db.storage.from("fde-marks").remove([key]));await ok(from("records").delete().eq("id",r.id));line.remove()});
  }
 }
 async function redraw(root,render){const temp=el("div");await render(temp);root.replaceChildren(temp)}

 async function community(root){
  const news=box(root,"Placement news and company updates");
  for(const n of await ok(from("news").select("*").order("created",{ascending:false}).limit(40))){
   const line=box(news,n.title);line.append(el("p",n.body),el("small",date(n.created)));
   if(admin)btn(line,"Remove update",async()=>{if(confirm("Remove this update?")){await ok(from("news").delete().eq("id",n.id));line.remove()}});
  }
  if(admin){
   const title=input(news,"Title"),body=input(news,"Message","textarea");
   btn(news,"Publish to members",async()=>{await ok(from("news").insert({title:title.value,body:body.value}));await redraw(root,community)});
  }else for(const page of ["Study Groups","Group Chat","Discussion Forum","Interview Experiences"])btn(news,page,()=>navigate(page));
  const [stories,votes,mine,comments]=await Promise.all([ok(db.from("interview_experiences").select("id,company,role,round_type,topics,tips").eq("published",true).order("created_at",{ascending:false}).limit(60)),rpc("counts"),ok(from("votes").select("experience").eq("owner",uid)),ok(from("comments").select("*").order("created"))]);
  for(const s of stories){
   const line=box(root,s.company+" · "+s.role+" · "+s.round_type);line.append(el("p",s.topics),el("p",s.tips));
   const voted=mine.some(v=>v.experience===s.id),count=votes.find(v=>v.experience===s.id)?.votes||0;
   btn(line,(voted?"Undo helpful vote":"Helpful")+" · "+count,async()=>{
    await ok(voted?from("votes").delete().eq("experience",s.id).eq("owner",uid):from("votes").insert({experience:s.id}));await redraw(root,community);
   });
   for(const c of comments.filter(c=>c.experience===s.id)){
    const p=el("p",date(c.created)+" · "+c.body);line.append(p);
    if(admin||c.owner===uid)btn(p,"Remove",async()=>{await ok(from("comments").delete().eq("id",c.id));p.remove()});
   }
   const body=input(line,"Comment");btn(line,"Post comment",async()=>{await ok(from("comments").insert({experience:s.id,body:body.value}));await redraw(root,community)});
  }
 }
 async function alumni(root){
  if(admin){
   const users=await ok(db.rpc("admin_list_users"));
   const host=pick(root,"Verified alumni host",users.filter(u=>u.is_enabled).map(u=>[u.user_id,u.user_email])),topic=input(root,"Mentor display name and topic"),starts=input(root,"Start (local time)","datetime-local");
   btn(root,"Publish appointment",async()=>{if(!(Date.parse(starts.value)>Date.now()))throw Error("Choose a future time.");await ok(from("alumni").insert({mentor:host.value,starts:new Date(starts.value).toISOString(),topic:topic.value}));await redraw(root,alumni)});
  }
  const [slots,bookings]=await Promise.all([rpc("slots"),read("bookings")]);
  if(!slots.length)root.append(el("p","No upcoming appointments."));
  for(const s of slots){
   const row=box(root,s.topic+" · "+date(s.starts)),b=bookings.find(x=>x.slot===s.id);
   if(s.hosting||admin){
    if(b){row.append(el("p","Booked by account "+b.student));const note=input(row,"Private meeting details","text",b.meeting);
    btn(row,"Share with attendee",async()=>{await ok(from("bookings").update({meeting:note.value}).eq("slot",s.id).eq("student",b.student).select("slot").single());return "Saved."})}
    else row.append(el("p","Open for bookings"));
   }else if(!s.taken||s.mine){
    if(b)row.append(el("p",b.meeting||"Meeting details pending"));
    btn(row,s.mine?"Cancel appointment":"Book appointment",async()=>{await rpc("reserve",{wanted:s.id,reserve:!s.mine});await redraw(root,alumni)});
   }else row.append(el("p","Fully booked"));
  }
 }
 async function tickets(root){
  if(!admin){
   const subject=input(root,"Subject"),body=input(root,"Describe the issue. Omit passwords and keys.","textarea");
   btn(root,"Open ticket",async()=>{await ok(from("tickets").insert({subject:subject.value,body:body.value}));await redraw(root,tickets)});
  }
  const q=from("tickets").select("*").order("created",{ascending:false});
  const tickets=await ok(admin?q:q.eq("owner",uid));if(!tickets.length)root.append(el("p","No support tickets yet."));
  for(const t of tickets){
   const row=box(root,t.subject+" · "+t.status);row.append(el("small",date(t.created)+(admin?" · "+t.owner:"")),el("p",t.body));
   if(admin){
    const status=pick(row,"Status",["Open","In progress","Resolved"]),reply=input(row,"Reply","textarea",t.reply||"");status.value=t.status;
    btn(row,"Update ticket",async()=>{await ok(from("tickets").update({status:status.value,reply:reply.value}).eq("id",t.id));await redraw(root,tickets)});
   }else row.append(el("p",t.reply||"Waiting for a reply."));
  }
 }
 async function sessions(root){
  root.append(el("p","Supabase sessions may remain listed until cleanup. Signing out other sessions stops refresh. Existing access tokens can last until expiry."));
  const sessions=await rpc("sessions");
  if(admin){
   const signals=await ok(db.from("launch_logins").select("seen,device,risk").eq("owner",uid).order("seen",{ascending:false}).limit(30));
   root.append(el("h3","Recent sign-ins for this administrator"));
   grid(root,[["Time","Browser","Review"],...signals.map(s=>[date(s.seen),s.device,s.risk?"Review session":"—"])]);
  }
  grid(root,[["Browser","Created","Last refresh","Device"],...sessions.map(s=>[s.browser,date(s.started),date(s.last_seen),s.current_device?"Current":"Other"])]);
  btn(root,"Sign out all other sessions",async()=>{if(!confirm("Sign out other sessions?"))return;await ok(db.auth.signOut({scope:"others"}));return "Other refresh sessions revoked."});
  if(!admin)btn(root,"Password and MFA",()=>navigate("Account Security"));
  const devices=await read("devices");grid(root,[["Recognized browser","Last visit"],...devices.map(d=>[d.label,date(d.seen)])]);
 }
 async function company(root){
  const companies=await ok(from("companies").select("*").eq("owner",uid));
  const form=box(root,"Register a company"),name=input(form,"Company name"),website=input(form,"Company website (HTTPS)"),evidence=input(form,"Business contact and verification details","textarea");
  btn(form,"Request verification",async()=>{await ok(from("companies").insert({name:name.value,website:website.value,evidence:evidence.value}));await redraw(root,company)});
  const approved=companies.filter(c=>c.status==="Verified");
  for(const c of companies)form.append(el("p",c.name+" · "+c.status));
  if(!approved.length)return;
  const post=box(root,"Publish a placement drive"),org=pick(post,"Company",approved.map(c=>[c.id,c.name])),job=input(post,"Position"),criteria=input(post,"Eligibility","textarea"),link=input(post,"HTTPS application URL"),closing=input(post,"Deadline","date");
  btn(post,"Publish job",async()=>{if(!confirm("Publish this drive to students?"))return;await rpc("post",{org:org.value,job:job.value,criteria:criteria.value,link:link.value,closing:closing.value});return "Published. Refresh the staff portal to manage it."});
  for(const d of await rpc("job_list")){
   const p=el("p",d.title);post.append(p);btn(p,d.visible?"Unpublish":"Republish",async()=>{await rpc("visibility",{job_id:d.id,visible:!d.visible});await redraw(root,company)});
  }
 }
 async function verify(root){
  const users=await ok(db.rpc("admin_list_users"));
  const all=await read("companies");if(!all.length)root.append(el("p","No company registrations yet."));
  for(const c of all){
   const line=box(root,c.name+" · "+c.status);line.append(el("p",c.website+" · "+(users.find(u=>u.user_id===c.owner)?.user_email||c.owner)),el("p",c.evidence));
   for(const status of ["Verified","Rejected"])if(c.status!==status)btn(line,status==="Verified"?"Verify company":"Reject and close posted drives",async()=>{
    if(!confirm("Set "+c.name+" to "+status+"?"))return;await ok(from("companies").update({status}).eq("id",c.id));await redraw(root,verify);
   });
  }
 }
 async function candidates(root){
  const [roster,scores,joining]=await Promise.all([rpc("roster"),read("scores"),read("joining")]);
  if(!roster.length){root.append(el("p","No approved applicants yet."));return}
  const drive=pick(root,"Compare within drive",[...new Map(roster.map(a=>[a.drive,a.company+" · "+a.role_name+" · "+a.deadline]))]),pane=el("div");root.append(pane);
  function draw(){
   pane.replaceChildren();const rows=roster.filter(a=>a.drive===drive.value);
   const scoresFor=a=>scores.filter(s=>s.application===a.application);
   const average=(a,k)=>{const list=scoresFor(a);return list.length?(list.reduce((v,s)=>v+s[k],0)/list.length).toFixed(1):"—"};
   grid(pane,[["Candidate","Roll","Technical","Communication","Problem solving","Stage"],...rows.map(a=>[a.candidate,a.roll,...["technical","communication","problem_solving"].map(k=>average(a,k)),a.stage])]);
   const offers=rows.filter(a=>a.stage==="Selected"&&a.reply!=="Declined");
   if(offers.length){
    const letters=box(pane,"Offer letter drafts"),terms=input(letters,"Terms for this drive","textarea"),signer=input(letters,"Authorized signatory");
    const checks=offers.map(a=>[a,input(letters,a.candidate+" · "+a.roll+" · ₹"+a.pay,"checkbox")]);
    btn(letters,"Prepare selected letters / Save PDF",()=>{
     const chosen=checks.filter(([,c])=>c.checked);if(!chosen.length||!terms.value.trim()||!signer.value.trim())throw Error("Select recipients and enter terms and signatory.");
     const pages=el("div");for(const [a] of chosen){
      const page=el("article");page.append(el("h1",a.company+" · Offer letter"),el("p","Dear "+a.candidate+",\n\nWe are pleased to offer you the position of "+a.role_name+" with annual compensation of INR "+Number(a.pay).toLocaleString("en-IN")+".\n\n"+terms.value+"\n\n"+signer.value+"\nReference "+a.application));pages.append(page);
     }print("Offer letters",pages);
    });
   }
   for(const a of rows){
    const line=box(pane,a.candidate+" · "+a.roll);for(const s of scoresFor(a))line.append(el("p",s.round_name+" · "+s.feedback));
    const round=input(line,"Round name"),levels=["1","2","3","4","5"],tech=pick(line,"Technical",levels),comm=pick(line,"Communication",levels),solve=pick(line,"Problem solving",levels),feedback=input(line,"Evidence and feedback for reviewers","textarea");
    btn(line,"Save scorecard",async()=>{
     await ok(from("scores").insert({application:a.application,round_name:round.value,technical:+tech.value,communication:+comm.value,problem_solving:+solve.value,feedback:feedback.value}));return "Saved. Refresh to compare.";
    });
    if(a.reply==="Accepted"){
     const j=joining.find(x=>x.application===a.application),start=input(line,"Joining date","date",j?.joining||""),stage=pick(line,"Onboarding",["Scheduled","Documents ready","Joined","Deferred"]),instructions=input(line,"Instructions for student","textarea",j?.instructions||"");stage.value=j?.stage||"Scheduled";
     btn(line,"Save onboarding",async()=>{await ok(from("joining").upsert({application:a.application,joining:start.value,stage:stage.value,instructions:instructions.value}));return "Saved to student passport."});
    }
   }
  }drive.onchange=draw;draw();
 }

 async function reports(root){
  const year=input(root,"Calendar year of drive deadline","number",new Date().getFullYear()),result=el("div");
  root.append(el("p","Updates every 30 seconds. Pay figures use accepted annual offers in INR. Placed counts distinct students within each row."),result);
  let rows=[],version=0,reportYear;
  async function draw(){
   const v=++version,y=Number(year.value);if(!Number.isInteger(y)||y<2000||y>2100)throw Error("Select 2000–2100");
   const data=await rpc("report",{report_year:y});if(v!==version)return;
   reportYear=y;
   rows=[["Segment","Name","Applications","Selections","Accepted","Placed","Average INR","Highest INR"],...data.map(r=>[r.segment,r.category,r.applications,r.selections,r.accepted,r.placed,r.average_pay,r.highest_pay])];
   result.replaceChildren(el("h1","Annual placement report · "+y),el("p","Drive deadline year · accepted annual pay in INR · "+date(Date.now())));
   const all=data.find(r=>r.segment==="Overall");
   if(all)result.append(el("h3",all.placed+" students placed · "+all.accepted+" accepted offers · "+all.applications+" applications"));
   else result.append(el("p","No applications for this year."));
   grid(result,rows);
  }
  btn(root,"Refresh statistics",draw);
  btn(root,"Print / Save PDF",()=>print("Annual report "+reportYear,result));
  btn(root,"Download Excel",async()=>{
   const XLSX=await import("https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs");
   const wb=XLSX.utils.book_new();const sheet=XLSX.utils.aoa_to_sheet(rows);sheet["!cols"]=rows[0].map(()=>({wch:21}));
   XLSX.utils.book_append_sheet(wb,sheet,"Placement "+reportYear);XLSX.writeFile(wb,"placements-"+reportYear+".xlsx");
  });
  await draw();
  const refresh=()=>{if(root.isConnected&&!document.hidden&&root.closest("details")?.open)draw().catch(e=>result.textContent=e.message)};
  const channel=db.channel?.("placement-report-"+crypto.randomUUID()).on("postgres_changes",{event:"UPDATE",schema:"public",table:"plus_refresh"},refresh).subscribe();
  const timer=setInterval(()=>{if(!root.isConnected){clearInterval(timer);if(channel)db.removeChannel(channel)}else refresh()},30000);
 }
 async function controls(root){
  const settings=(await read("config"))[0];
  root.append(el("p","Control which optional student pages are available in the website. These settings do not replace database permissions."));
  const checks=optionalPages.filter(x=>x!=="Session Manager").map(x=>{const c=input(root,x,"checkbox");c.checked=!settings.hidden.includes(x);return [x,c]});
  const idle=input(root,"Idle sign-out after minutes (5–480)","number",settings.idle_minutes);
  btn(root,"Save controls",async()=>{
   await ok(from("config").update({hidden:[...settings.hidden.filter(x=>!optionalPages.includes(x)),...checks.filter(([,c])=>!c.checked).map(([name])=>name)],idle_minutes:Number(idle.value)}).eq("id",true).select("id").single());return "Updated. Changes apply on refresh or next sign-in.";
  });
  const reminders=box(root,"Student inactivity");
  const count=await rpc("inactive",{send_now:false});
  reminders.append(el("p",count+" approved students with no login or recorded activity for 14 days. At most one reminder every seven days."));
  btn(reminders,"Send in-app reminders",async()=>{
   if(!confirm("Send a practice reminder to all currently eligible inactive students?"))return;
   return (await rpc("inactive",{send_now:true}))+" reminders added to inboxes.";
  });
  const audit=box(root,"Recent audit history"),events=await ok(db.from("placement_audit").select("*").order("id",{ascending:false}).limit(150));
  grid(audit,[["Time","Actor","Action","Record"],...events.map(r=>[date(r.created_at),r.actor,r.event,r.target])]);
 }
 async function health(root){
  const result=el("div");root.append(result);
  async function check(){
   const probes=[["Session",()=>db.auth.getUser()],["Database",()=>from("config").select("id").limit(1)],["Storage",()=>db.storage.from("fde-marks").list(uid,{limit:1})],["Reporting",()=>db.rpc("plus_report",{report_year:new Date().getFullYear()})]];
   const rows=await Promise.all(probes.map(async ([name,fn])=>{const start=performance.now();try{await ok(fn());return [name,"Responding",Math.round(performance.now()-start)+" ms"]}catch(e){return [name,e.message,"—"]}}));
   result.replaceChildren(el("p","Last checked "+date(Date.now())));grid(result,[["Service","Status","Latency"],...rows]);
  }
  await check();btn(root,"Check now",check);
  const t=setInterval(()=>{if(!root.isConnected)clearInterval(t);else if(!document.hidden&&root.closest("details")?.open)check()},60000);
 }
 return {views:Object.fromEntries(modules.map((name,i)=>[name,[studio,passport,community,alumni,tickets,sessions][i]])),
 panels:[["Company verification",verify],["Candidate comparison and offers",candidates],["Placement statistics and annual reports",reports],["Feature controls, reminders and audit",controls],["System health monitoring",health],["Placement news and comments",community],["Alumni appointments",alumni],["Student support",tickets],["Admin login devices and sessions",sessions]],company,candidates,sessions};
}

export function guard(db,uid,onConfig){
 let ended=false,interval,minutes=60,last=Date.now(),warned=false;
 const key="fde.lastActivity."+uid;
 const events=["pointerdown","keydown","touchstart","wheel"];
 function active(){if(Date.now()-last<1500)return;last=Date.now();localStorage.setItem(key,String(last))}
 async function init(){
  const {data,error}=await db.from("plus_config").select("*").maybeSingle();
  if(ended||error||!data)return;
  minutes=data.idle_minutes;
  last=Number(localStorage.getItem(key))||Date.now();
  if(last>Date.now())last=Date.now();
  const {data:session}=await db.auth.getSession();
  if(ended||session.session?.user.id!==uid)return;
  if(Date.parse(session.session.user.last_sign_in_at)>last)last=Date.now();
  localStorage.setItem(key,String(last));
  for(const e of events)window.addEventListener(e,active,{passive:true});
  async function tick(){
   if(ended)return;
   const shared=Number(localStorage.getItem(key))||0;if(shared>last&&shared<=Date.now())last=shared;
   const left=minutes*60000-(Date.now()-last);
   if(left<=0){
    clearInterval(interval);localStorage.removeItem(key);
    const {error}=await db.auth.signOut({scope:"local"});
    if(error&&!ended){interval=setInterval(tick,15000);return}
    if(!ended)location.reload();
   }else if(left<60000&&!warned){
    warned=true;const n=document.createElement("button");n.textContent="Inactive session · click to stay signed in";n.type="button";
    n.style.cssText="position:fixed;right:12px;bottom:16px;z-index:99999;padding:14px;background:#153e68;color:white;border-radius:10px";
    n.onclick=()=>{active();n.remove()};document.body.append(n);setTimeout(()=>n.remove(),60000);
   }else if(left>60000)warned=false;
  }
  interval=setInterval(tick,15000);await tick();if(ended)return;
  onConfig?.(data);
  let device=localStorage.getItem("fde.device");
  if(!device){device=crypto.randomUUID();localStorage.setItem("fde.device",device)}
  await db.rpc("plus_device",{browser_id:device,description:navigator.userAgent.slice(0,150)});
 }
 init().catch(e=>console.warn("Session monitoring unavailable",e.message));
 return ()=>{ended=true;clearInterval(interval);for(const e of events)window.removeEventListener(e,active)};
}
