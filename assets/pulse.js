export function pulse({db,account,node,field,action,table,checked,navigate,generateLocal,resumePicker,groups,mobile,loadCenter,state,admin}){
 const read=async q=>checked(await q),from=t=>db.from("pulse_"+t),rpc=(n,args)=>read(db.rpc("pulse_"+n,args));
 const key="fde.pulse."+account,stamp=d=>new Date(d).toLocaleString(),go=(name,title=name)=>action(title,()=>navigate(name));
 function box(parent,title,hint){
  const b=node("section",null,"pulse-box");b.append(node("h3",title));if(hint)b.append(node("p",hint));parent.append(b);return b
 }
 function pick(root,label,items){
  const f=field(root,label,"select");for(const [value,text] of items)f.add(new Option(text,value));return f
 }
 function part(root,title,render,hint){
  const d=node("details",null,"pulse-box"),b=node("div");d.append(node("summary",title),b);root.append(d);
  d.ontoggle=async()=>{if(!d.open||b.childNodes.length)return;d.ontoggle=null;if(hint)b.append(node("p",hint));try{await render(b)}catch(e){b.append(node("p",e.message))}}
 }
 function live(root,draw){
  let busy=false;
  async function refresh(){
   if(busy)return;busy=true;
   try{await draw()}catch(e){root.replaceChildren(node("p",e.message))}finally{busy=false}
  }
  const tick=async()=>{if(!root.isConnected)return;if(!document.hidden&&root.getClientRects().length&&!root.contains(document.activeElement))await refresh();setTimeout(tick,10000)};
  tick();return refresh
 }
 function panel(root){
  const b=box(root,"AI interview studio","Use AI Settings to connect your local model. Remove sensitive information before generating.");
  const mode=field(b,"Practice mode","select",["Interview panel","Coding assignment","Placement roadmap","Project viva","Tailor resume"]);
  const level=field(b,"Skill level","select",["Beginner","Intermediate","Advanced"]);
  const context=field(b,"Target role, job description, skills, daily study time or project details","textarea");
  const area=node("div");b.append(area);const resume=resumePicker(area).text;
  area.append(action("Use a campus application",async btn=>{
   const apps=await read(db.from("campus_applications").select("drive").eq("student",account));
   if(!apps.length)throw Error("No applications yet. Paste a job description above.");
   const jobs=await read(db.from("placement_drives").select("id,company,role,eligibility").in("id",apps.map(a=>a.drive)));
   const choice=pick(area,"Application",[["","Select one"],...jobs.map(j=>[j.id,j.company+" · "+j.role])]);
   choice.onchange=()=>{const j=jobs.find(j=>j.id===choice.value);if(j){context.value=j.company+" · "+j.role+" · "+j.eligibility;reset()}};
   btn.remove()
  }));
  const history=node("div"),status=node("p");status.setAttribute("role","status");b.append(history);
  const answer=field(b,"Your answer","textarea"),roles=["Recruiter","Software engineer","Hiring manager"];
  let turns=[],revision=0;
  function reset(){revision++;history.replaceChildren();turns=[];status.textContent=answer.value="";area.hidden=mode.selectedIndex!==4;answer.parentNode.hidden=true;start.textContent="Start session"}
  const start=action("Start session",async()=>{
   const m=mode.selectedIndex,interactive=m===0||m===3,version=revision;
   if(!context.value.trim()||m===4&&!resume.value.trim())throw Error("Fill in the context and any required resume.");
   if(turns.length&&!answer.value.trim())throw Error("Enter your answer first.");
   const i=turns.length,role=m===0?roles[i]:"Viva examiner";
   const task=interactive?(i===3?"Score each response with evidence. Give three specific improvements. End the interview.":"As "+role+", "+(i?"give brief feedback on the previous response and ":"")+"ask ONE new "+(m===3?"project viva":"interview")+" question. Wait for an answer."):
   ["","Create a coding assignment with constraints, sample input/output and a grading rubric. No solution.","Build a personalized 4-week roadmap with daily tasks, weekly checkpoints and revision. Completed coding problems: "+Object.values(state.codingPractice||{}).filter(x=>x===true).length,"","Tailor this resume to the supplied job. Preserve facts, flag gaps, never invent qualifications. Resume: "+resume.value][m];
   const reply=answer.value.trim(),out=await generateLocal(task+"\nLevel: "+level.value+"\nContext: "+context.value+"\nHistory: "+JSON.stringify(turns)+"\nLatest answer: "+reply,status);
   if(version!==revision)return;
   if(reply)history.append(node("p","You · "+reply));
   history.append(node("h4",interactive?(i===3?"Feedback":role):mode.value),node("pre",out));
   turns.push({reply,out});answer.value="";answer.parentNode.hidden=!interactive||i===3;
   if(interactive&&i<3){start.textContent="Submit answer";answer.focus()}else{turns=[];start.textContent="Generate again"}
  });
  b.append(start,action("Reset",reset),go("AI Settings"),status);mode.onchange=level.onchange=context.oninput=reset;reset()
 }
 function visual(root){
  const mode=field(root,"Structure","select",["Stack","Queue","Binary search tree"]),v=field(root,"Number","number"),out=node("div");
  let items=[];
  function draw(){
   out.replaceChildren();
   if(mode.selectedIndex===2){
    function branch(values){
     const el=node("div",null,"pulse-tree");if(!values.length)return el;
     const [x,...rest]=values;el.append(node("strong",x),branch(rest.filter(n=>n<x)),branch(rest.filter(n=>n>=x)));return el
    }
    out.append(branch(items))
   }else items.forEach((x,i)=>out.append(node("strong",x+(i===(mode.selectedIndex?0:items.length-1)?" ↑":""))));
  }
  mode.onchange=draw;out.className="pulse-viz";
  root.append(action("Insert",()=>{if(!v.value||items.length>=12)throw Error("Enter a number. Limit 12 nodes.");items.push(+v.value);draw()}),action("Remove next / tree root",()=>{mode.selectedIndex?items.shift():items.pop();draw()}),action("Clear",()=>{items=[];draw()}),out);
  items=[8,3,10,6];draw()
 }
 async function arena(root){
  const b=box(root,"Daily coding target","Count distinct challenges passed today. Your target is saved on this device.");
  const goal=field(b,"Problems per day","number"),count=node("p");goal.value=localStorage.getItem(key+".goal")||2;
  const today=new Date();today.setHours(0,0,0,0);
  b.append(action("Save target",()=>{if(!Number.isInteger(+goal.value)||goal.value<1||goal.value>100)throw Error("Choose 1–100");localStorage.setItem(key+".goal",goal.value);draw()}),count,go("Code Lab","Code Lab · run, share and discuss solutions"));
  const viz=box(root,"Data structure explorer","↑ marks the next removal. Tree removal rebuilds from the remaining insertion order.");visual(viz);
  const runs=await read(db.from("pro_runs").select("problem").eq("owner",account).eq("verdict","Passed").gte("created",today.toISOString()));
  function draw(){count.textContent=new Set(runs.map(x=>x.problem).filter(Boolean)).size+" / "+goal.value+" solved today"}draw();
  const a=box(root,"Multiplayer tournaments","Join before submitting in Code Lab. Ranking uses unique solves, then fewer attempts and earlier finish. Updates every 10 seconds.");
  const leagues=await read(from("leagues").select("*").order("starts",{ascending:false}));if(!leagues.length){a.append(node("p","No tournaments scheduled."));return}
  const choice=pick(a,"Tournament",leagues.map(l=>[l.id,l.title])),body=node("div");a.append(body);
  function select(){
   const l=leagues[choice.selectedIndex];body.replaceChildren(node("p",stamp(l.starts)+" – "+stamp(l.ends)));
   if(Date.parse(l.ends)>Date.now()){
    const name=field(body,"Public player name");body.append(action("Join tournament",async btn=>{await read(from("players").insert({league:l.id,alias:name.value.trim()}));btn.textContent="Joined";await refresh()}))
   }
   const results=node("div");body.append(results);
   const refresh=live(results,async()=>{
    const [rows,ps]=await Promise.all([rpc("board",{tournament:l.id}),read(db.rpc("pro_contests"))]);
    results.replaceChildren(node("p","Open in Code Lab · "+(ps.filter(p=>l.problems.includes(p.id)&&Date.parse(p.ends)>Date.now()).map(p=>p.title).join(", ")||"No active challenges")));
    table(results,["Player","Solved","Attempts"],rows.map(x=>[x.player,x.solved,x.attempts]))
   })
  }choice.onchange=select;select()
 }
 async function builder(root){
  const b=box(root,"Create a tournament","Create challenges in Coding contests and results first. Select challenges that span the entire tournament.");
  const title=field(b,"Tournament name"),start=field(b,"Starts","datetime-local"),end=field(b,"Ends","datetime-local");
  const tests=(await read(db.from("pro_problems").select("id,title,starts,ends").gt("ends",new Date().toISOString()))).map(p=>[p,field(b,p.title+" · "+stamp(p.starts)+" – "+stamp(p.ends),"checkbox")]);
  b.append(action("Publish tournament",async()=>{
   const chosen=tests.filter(([,c])=>c.checked).map(([p])=>p);
   if(!chosen.length||!start.value||!end.value||chosen.some(p=>Date.parse(p.starts)>Date.parse(start.value)||Date.parse(p.ends)<Date.parse(end.value)))throw Error("Select challenges and dates within their windows.");
   await read(from("leagues").insert({title:title.value,starts:new Date(start.value),ends:new Date(end.value),problems:chosen.map(p=>p.id)}));b.replaceChildren(node("p","Published · "+title.value))
  }))
 }
 async function notes(root){
  const title=field(root,"Title"),body=field(root,"Learning notes","textarea"),list=node("div"),msg=node("p");let current;
  function edit(x){current=x;title.value=x?.title||"";body.value=x?.body||"";msg.textContent=x?"Editing version from "+stamp(x.changed):"New note"}
  async function draw(){
   const rows=await read(from("notes").select("*").order("changed",{ascending:false}));
   list.replaceChildren(...rows.map(x=>action(x.title+" · "+stamp(x.changed),()=>edit(x))))
  }
  root.append(action("Save to account",async()=>{
   const data={title:title.value.trim(),body:body.value.trim()};
   const q=current?from("notes").update(data).eq("id",current.id).eq("changed",current.changed):from("notes").insert(data);
   const row=await read(q.select("*").maybeSingle());
   if(!row)throw Error("Edited elsewhere. Copy your draft and reload the latest note.");
   edit(row);await draw()
  }),action("New",()=>edit()),action("Refresh list",draw),msg,list);await draw()
 }
 async function room(root,type,id){
  const body=field(root,"Discussion or meeting details","textarea"),meet=field(root,"Optional Meet, Zoom, Teams or Jitsi link","url"),list=node("div");
  async function draw(){
   const rows=await read(from("rooms").select("*").eq(type,id).order("created",{ascending:false}).limit(50));list.replaceChildren();
   for(const x of rows){
    const p=box(list,(x.owner===account?"You":"Member "+x.owner.slice(0,6))+" · "+stamp(x.created),x.body);
    if(x.meeting&&x.meeting.startsWith("https://")){const a=node("a","Join video meeting ↗");a.href=x.meeting;a.target="_blank";a.rel="noopener noreferrer";p.append(a)}
    if(x.owner===account||admin)p.append(action("Remove post",async()=>{await read(from("rooms").delete().eq("id",x.id));await draw()}))
   }
  }
  root.append(action("Create Jitsi link",()=>{meet.value="https://meet.jit.si/fde-"+crypto.randomUUID()}),action("Post to room",async()=>{
   await read(from("rooms").insert({[type]:id,body:body.value,meeting:meet.value.trim()||null}));body.value=meet.value="";await draw()
  }),action("Refresh discussion",draw),list);await draw()
 }
 async function mentors(root){
  const people=await read(from("mentors").select("*")),mine=people.find(p=>p.owner===account);
  const name=field(root,"Public mentor name"),skills=field(root,"Topics you can teach");name.value=mine?.nickname||"";skills.value=mine?.skills||"";
  function redraw(){root.replaceChildren();return mentors(root)}
  root.append(action("List me as a mentor",async()=>{await read(from("mentors").upsert({owner:account,nickname:name.value,skills:skills.value}));await redraw()}));
  if(mine)root.append(action("Stop mentoring",async()=>{if(confirm("Delete your listing and associated requests?")){await read(from("mentors").delete().eq("owner",account));await redraw()}}));
  const pairs=await read(from("pairs").select("*"));
  for(const x of pairs){
   const b=box(root,(x.student===account?people.find(p=>p.owner===x.mentor)?.nickname:"Student "+x.student.slice(0,6))+" · "+x.status,x.request);
   if(x.mentor===account){
    const reply=field(b,"Private reply / meeting details","textarea");reply.value=x.reply||"";
    for(const status of ["Accepted","Declined","Completed"])b.append(action(status,async()=>{await read(from("pairs").update({status,reply:reply.value}).eq("id",x.id));await redraw()}))
   }else b.append(node("p",x.reply),action("Withdraw",async()=>{await read(from("pairs").delete().eq("id",x.id));await redraw()}))
  }
  for(const m of people.filter(p=>p.owner!==account&&!pairs.some(x=>x.mentor===p.owner&&x.student===account))){
   const b=box(root,m.nickname,m.skills),request=field(b,"What would you like help with?");
   b.append(action("Request mentoring",async()=>{await read(from("pairs").insert({mentor:m.owner,request:request.value}));await redraw()}))
  }
 }
 function network(root){
  part(root,"Synced notes",notes,"Save to sync across devices. Refresh the list and open a note to load changes.");
  part(root,"Peer mentoring",mentors);
  part(root,"Study group meetings",async b=>{
   b.append(go("Study Groups","Join or create a group"));
   const ids=(await read(db.from("circle_members").select("circle_id").eq("user_id",account))).map(x=>x.circle_id);
   if(ids.length)for(const x of await read(db.from("study_circles").select("id,name").in("id",ids)))part(b,x.name,r=>room(r,"circle",x.id))
  });
  part(root,"Weekly performance email",async b=>{
   const sub=await read(from("subscriptions").select("*").eq("owner",account).maybeSingle());
   b.append(go("Account and Alerts"),action(sub?"Unsubscribe":"Subscribe",async btn=>{
    await read(sub?from("subscriptions").delete().eq("owner",account):from("subscriptions").insert({owner:account}));btn.replaceWith(node("p",sub?"Unsubscribed":"Subscribed · Check email preferences"))
   }))
  },"Approved campus students can receive weekly activity, coding and exam results. Enable email in Account and Alerts too.");
  part(root,"Achievement timeline",async b=>{
   const awards=await read(db.from("launch_awards").select("*").eq("student",account).eq("revoked",false));
   const runs=await read(db.from("pro_runs").select("created,problem,lang").eq("owner",account).eq("verdict","Passed").order("created"));
   const all=[...awards.map(x=>[x.issued,x.course+" certificate"]),...runs.filter((x,i)=>runs.findIndex(y=>y.problem===x.problem)===i).map(x=>[x.created,"Challenge passed · "+x.lang])];
   if(!all.length)b.append(node("p","Earn a certificate or pass a coding challenge to begin."));
   for(const [date,label] of all.sort((a,b)=>Date.parse(b[0])-Date.parse(a[0])))b.append(node("p",stamp(date)+" · "+label))
  })
 }
 async function drives(root,staff=false){
  let jobs=await read(db.from("placement_drives").select("id,company,role,published").order("deadline",{ascending:false}));
  if(!staff)jobs=jobs.filter(j=>j.published);
  else if(!admin){const ids=(await read(db.from("hiring_access").select("drive").eq("member",account))).map(x=>x.drive);jobs=jobs.filter(j=>ids.includes(j.id))}
  if(!jobs.length){root.append(node("p","No available drives."));return}
  const choice=pick(root,"Placement drive",jobs.map(j=>[j.id,j.company+" · "+j.role])),area=node("div");root.append(area);
  function select(){
   const job=choice.value;area.replaceChildren();
   const b=box(area,staff?"Live drive monitor":"Interview waiting room","Queue updates every 10 seconds."),list=node("div"),pass=node("div");
   if(staff){
    const code=field(b,"Student pass code"),file=field(b,"Or scan a QR image","file");file.accept="image/*";file.setAttribute("capture","environment");
    b.append(action("Read QR",async()=>{
     if(!window.BarcodeDetector||!file.files[0])throw Error("Select a photo in a supported browser or enter the pass code.");
     const img=await createImageBitmap(file.files[0]);try{const [qr]=await new BarcodeDetector({formats:["qr_code"]}).detect(img);if(!qr)throw Error("No QR found");code.value=qr.rawValue}finally{img.close()}
    }),action("Check in",async()=>{pass.textContent=await rpc("checkin",{code:code.value.trim(),job});code.value=file.value="";await refresh()}))
   }else{
    part(area,"Company preparation room",r=>room(r,"drive",job),"Posts and meeting links are visible to signed-in students.");
    b.append(go("Campus Registration"))
   }
   b.append(pass,list);
   let last;
   const refresh=live(list,async()=>{
    const rows=await rpc("line",{job});if(JSON.stringify(rows)===last)return;last=JSON.stringify(rows);list.replaceChildren();
    if(!rows.length)list.append(node("p","No registrations found."));
    if(staff)list.append(node("p",rows.length+" applications · "+rows.filter(x=>x.arrived).length+" checked in · "+rows.filter(x=>x.stage==="Waiting").length+" waiting · "+rows.filter(x=>x.stage==="Done").length+" done"));
    for(const x of rows){
     const row=box(list,x.candidate+" · "+x.roll,x.stage+(x.place?" · Position "+x.place:"")+(x.arrived?" · "+stamp(x.arrived):""));
     if(!staff&&!x.arrived)row.append(action("Generate 5-minute QR pass",async()=>{
      const token=await rpc("pass",{app:x.app});pass.replaceChildren(node("p",token+" · Single use. Show only to staff."));
      try{const QR=await import("https://cdn.jsdelivr.net/npm/qrcode@1.5.4/+esm"),img=node("img");img.alt="Drive check-in pass";img.src=await QR.default.toDataURL(token);pass.append(img)}catch{pass.append(node("p","QR unavailable. Use the code above."))}
      setTimeout(()=>{if(pass.textContent.includes(token))pass.textContent="Pass expired."},300000)
     }));
     if(!staff&&x.arrived)pass.replaceChildren();
     if(staff&&x.arrived){
      const next=field(row,"Move to","select",["Waiting","Called","Interviewing","Done","Absent"].filter(v=>v!==x.stage));
      row.append(action("Update queue",async()=>{await rpc("advance",{app:x.app,expected:x.stage,next_stage:next.value});await refresh()}))
     }
    }
   })
  }choice.onchange=select;select()
 }
 async function rooms(root){
  part(root,"Compare placement offers",async b=>(await loadCenter()).salary(b));
  part(root,"Alumni referrals",async b=>{
   b.append(go("Career Requests","Request referral"));
   const refs=await read(db.from("pro_requests").select("*").eq("owner",account).eq("kind","Referral").order("created",{ascending:false}));
   for(const r of refs)box(b,r.decision+" · "+stamp(r.created),r.details+" "+(r.reviewed?stamp(r.reviewed)+" · "+(r.feedback||""):""))
  });
  await drives(root)
 }
 async function workspace(root){
  const b=box(root,"Navigation","Customize this device. Your first sidebar section opens on the dashboard.");
  const first=field(b,"First sidebar section","select",groups);first.value=localStorage.getItem(key+".first")||"Placement Live";
  const saved=JSON.parse(localStorage.getItem(key+".mobile")||"null")||["Placement Coach","Study Planner","Application Centre","Notification Center"];
  const choices=saved.map((name,i)=>{const f=field(b,"Mobile shortcut "+(i+1),"select",Object.keys(mobile));f.value=name;return f});
  b.append(action("Apply navigation",()=>{
   const names=choices.map(f=>f.value);if(new Set(names).size!==4)throw Error("Choose four different shortcuts.");
   localStorage.setItem(key+".first",first.value);localStorage.setItem(key+".mobile",JSON.stringify(names));window.dispatchEvent(new Event("fde-nav"));navigate("My Workspace")
  }),action("Take guided tour",tour));
  const chart=box(root,"Last seven days","Select a bar for your daily results."),bars=node("div",null,"pulse-bars"),info=node("p");
  chart.append(bars,info);info.setAttribute("aria-live","polite");
  const days=Array.from({length:7},(_,i)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+i-6);return d});
  const runs=await read(db.from("pro_runs").select("created,verdict").eq("owner",account).gte("created",days[0].toISOString()));
  const data=days.map(d=>runs.filter(r=>new Date(r.created).toDateString()===d.toDateString()));
  days.forEach((d,i)=>{
   const rows=data[i],label=d.toLocaleDateString(undefined,{weekday:"short"}),desc=label+" · "+rows.length+" runs · "+rows.filter(r=>r.verdict==="Passed").length+" passed";
   const btn=action(label,()=>{info.textContent=desc});btn.setAttribute("aria-label",desc);btn.style.height=38+100*rows.length/Math.max(1,...data.map(a=>a.length))+"px";bars.append(btn);
   if(i===6)info.textContent=desc
  })
 }
 function tour(){
  const steps=[["Interview Panel","Practice three rounds with a recruiter, engineer and hiring manager. Configure your model in AI Settings first."],["Tournament Arena","Set a target, join a tournament and submit solutions in Code Lab."],["Learning Network","Save notes to your account, find mentors and arrange group calls."],["Drive Rooms","Choose your company, get a check-in pass and follow your interview queue."],["My Workspace","Choose mobile shortcuts and explore daily coding results."]];
  const dialog=node("dialog",null,"pulse-box");document.body.append(dialog);
  let i=0;
  function draw(){
   const [name,text]=steps[i];navigate(name);
   dialog.replaceChildren(node("small","FDE MISSION · "+(i+1)+" / "+steps.length),node("h2",name),node("p",text),action("Exit tour",()=>dialog.close()),action(i===steps.length-1?"Finish":"Next",()=>{if(++i===steps.length)dialog.close();else draw()}))
  }
  dialog.onclose=()=>{localStorage.setItem(key+".tour","1");dialog.remove()};draw();dialog.showModal()
 }
 async function reports(root){
  const rows=await read(from("snapshots").select("*").order("week",{ascending:false}).limit(12));
  if(!rows.length)root.append(node("p","No reports yet. Check the weekly Cron job in Supabase."));
  for(const r of rows)part(root,"Week of "+r.week,b=>{
   const data=r.attendance;
   b.append(node("p","Database size · "+(r.db_bytes/1048576).toFixed(2)+" MiB · Failed deliveries in previous 7 days · "+r.failed+" · Captured "+stamp(r.created)),node("p","Attendance uses weekday logins in IST, excluding approved leave. Exam averages include graded students only."));
   const sum=(a,k)=>a.reduce((s,x)=>s+Number(x[k]||0),0);
   table(b,["Department","Students","Attendance","Passed runs","Mean exam"],[...new Set(data.map(x=>x.department))].map(d=>{
    const a=data.filter(x=>x.department===d),graded=a.filter(x=>x.exam_avg!=null),days=5*a.length-sum(a,"excused");
    return [d,a.length,days?Math.round(100*sum(a,"present")/days)+"%":"—",sum(a,"passed"),graded.length?(sum(graded,"exam_avg")/graded.length).toFixed(1)+"%":"—"]
   }));
   table(b,["Roll","Student","Department","Present","Excused"],data.map(x=>[x.roll_no,x.full_name,x.department,x.present,x.excused]))
  })
 }
 const monitor=root=>drives(root,true);
 return {tour,monitor,views:{"Interview Panel":panel,"Tournament Arena":arena,"Learning Network":network,"Drive Rooms":rooms,"My Workspace":workspace},
 panels:[["Drive check-in and live queue",monitor],["Multiplayer tournaments",builder],["Weekly attendance, departments and database health",reports]]}
}
