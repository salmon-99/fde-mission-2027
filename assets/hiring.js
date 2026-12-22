export function hiring(db){
 const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
 const check=async request=>{const {data,error}=await request;if(error)throw error;return data};
 const read=(table)=>check(db.from(table).select("*"));
 const rpc=(name,args)=>check(db.rpc(name,args));
 const when=date=>new Date(date).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"});
 function button(root,title,fn){
  const b=el("button",title),status=el("small");b.type="button";status.setAttribute("role","status");
  b.onclick=async()=>{b.disabled=true;status.textContent="Working…";try{status.textContent=await fn()||"Saved"}catch(e){status.textContent=e.message||String(e)}finally{b.disabled=false}};
  root.append(b,status);
 }
 function block(root,title){
  const box=el("section");box.className="hire-box";box.append(el("h3",title));root.append(box);return box;
 }
 function input(root,label,type="text",value=""){
  const l=el("label",label),n=el(["select","textarea"].includes(type)?type:"input");
  if(n.tagName==="INPUT")n.type=type;
  if(type!=="file")n.value=value;l.append(n);root.append(l);return n;
 }
 function select(root,label,list){
  const n=input(root,label,"select");for(const [k,v] of list)n.append(new Option(v,k));return n;
 }
 function grid(root,columns,rows){
  const wrap=el("div"),table=el("table");wrap.style.overflowX="auto";
  [columns,...rows].forEach((row,i)=>{const tr=el("tr");for(const v of row)tr.append(el(i?"td":"th",v??"—"));table.append(tr)});
  wrap.append(table);root.append(wrap);
 }
 async function compare(root){
  const rows=await rpc("hiring_compare");const group=block(root,"Student performance");
  const filter=input(group,"Search department, batch, student or roll","search");
  const result=el("div");group.append(result);
  const draw=()=>{
   result.replaceChildren();
   const visible=rows.filter(r=>[r.department,r.batch,r.student_name,r.roll].join(" ").toLowerCase().includes(filter.value.trim().toLowerCase()));
   grid(result,["Department","Batch","Student","Roll","Practice solved","Published exam %","Selections"],visible.map(r=>[r.department,r.batch,r.student_name,r.roll,r.solved,r.exam_pct,r.offers]));
  };filter.oninput=draw;draw();
 }
 async function permissions(root){
  const [users,drives,cohorts,roles]=await Promise.all([rpc("admin_list_users"),read("placement_drives"),read("campus_cohorts"),read("hiring_access")]);
  const box=block(root,"Staff access");
  box.append(el("p","Access applies only to the selected drive or batch. Use Mentors and moderation for individual mentor assignments."));
  const person=select(box,"Existing account",users.filter(u=>u.is_enabled).map(u=>[u.user_id,u.user_email]));
  const scopes=[...drives.map(d=>["drive:"+d.id,"Recruiter · "+d.company+" / "+d.role+" / "+d.deadline]),...cohorts.map(c=>["cohort:"+c.id,"Faculty · "+c.department+" / "+c.batch])];
  const scope=select(box,"Permission",scopes);
  button(box,"Grant access",async()=>{
   if(!person.value||!scope.value)throw Error("Choose a user and scope");
   const [key,id]=scope.value.split(":");await check(db.from("hiring_access").insert({member:person.value,[key]:id}));
   root.replaceChildren();await permissions(root);
  });
  for(const role of roles){
   const line=el("p",(users.find(u=>u.user_id===role.member)?.user_email||role.member)+" · "+scopes.find(([k])=>k.endsWith(role.drive||role.cohort))?.[1]+" ");
   button(line,"Revoke",async()=>{await check(db.from("hiring_access").delete().eq("id",role.id));line.remove()});box.append(line);
  }
  const link=el("a","Open recruiter and faculty portal");link.href="./recruiter.html";box.append(link);
 }
 async function online(root){
  const box=block(root,"Active accounts"),view=el("div");box.append(el("p","Visible tabs send a heartbeat every minute. Accounts disappear after two minutes of inactivity."),view);
  const users=await rpc("admin_list_users");
  async function draw(){
   if(!view.isConnected)return;
   try{
    const active=await check(db.from("hiring_presence").select("*").gte("seen",new Date(Date.now()-120000).toISOString()).order("seen",{ascending:false}));
    view.replaceChildren(el("h4",active.length+" recently online"));
    grid(view,["Account","Last seen"],active.map(r=>[users.find(u=>u.user_id===r.member)?.user_email||r.member,when(r.seen)]));
   }catch(e){view.textContent=e.message}
   if(view.isConnected)setTimeout(draw,30000);
  }
  await draw();
 }
 function watch(id,notify){
  let last="",busy=false;
  const ping=async()=>{
   if(document.hidden||busy)return;
   busy=true;
   try{
    const {error}=await db.rpc("hiring_ping");if(error)return;
    const result=await db.from("student_broadcasts").select("id,title").eq("recipient",id).eq("is_read",false).order("created_at",{ascending:false}).limit(1);
    if(!result.error)report(result.data[0]);
   }finally{busy=false}
  };
  function report(row){const next=row?.id||"none";if(last&&row&&next!==last)notify(row.title);last=next}
  const channel=db.channel("inbox-"+id).on("postgres_changes",{event:"INSERT",schema:"public",table:"student_broadcasts",filter:"recipient=eq."+id},e=>report(e.new)).subscribe();
  const timer=setInterval(ping,60000);document.addEventListener("visibilitychange",ping);ping();
  return ()=>{document.removeEventListener("visibilitychange",ping);clearInterval(timer);db.removeChannel(channel)};
 }
 async function staff(root){
  const [access,admin]=await Promise.all([read("hiring_access"),rpc("is_fde_admin")]);
  if(!admin&&!access.length)throw Error("No staff assignment. Ask the placement office to assign a drive or cohort.");
  const reload=async()=>{root.replaceChildren();await staff(root)};
  if(admin||access.some(r=>r.cohort))await compare(root);
  if(!admin&&!access.some(r=>r.drive))return;
  const [apps,rounds,tasks,work]=await Promise.all([rpc("hiring_candidates"),read("hiring_rounds"),read("hiring_tasks"),read("hiring_work")]);
  const box=block(root,"Applications");
  if(!apps.length){box.append(el("p","No approved applicants in your assigned drives."));return}
  const drive=select(box,"Drive",[...new Map(apps.map(a=>[a.drive,a.company+" · "+a.position_name+" · "+a.drive.slice(0,6)]))]);
  const area=el("div");root.append(area);
  function draw(){
   area.replaceChildren();
   const roster=apps.filter(a=>a.drive===drive.value);
   const exam=block(area,"New JavaScript assessment");
   const prompt=input(exam,"Problem for solve(input)","textarea"),deadline=input(exam,"Deadline (local)","datetime-local");
   const samples=input(exam,"Public examples · JSON pairs of input and expected output","textarea","[[2,4],[3,6]]");
   button(exam,"Assign to eligible applicants",async()=>{
    const examples=JSON.parse(samples.value);
    if(!Array.isArray(examples)||!examples.length||examples.some(x=>!Array.isArray(x)||x.length!==2))throw Error("Provide input/output pairs");
    await check(db.from("hiring_tasks").insert({drive:drive.value,prompt:prompt.value,deadline:new Date(deadline.value).toISOString(),examples}));await reload();
   });
   for(const a of roster){
    const row=block(area,a.candidate+" · "+a.stage);
    row.append(el("small","Application "+a.application));
    if(a.stage==="Selected"){
     const file=input(row,"Offer letter · PDF up to 5 MB","file");file.accept="application/pdf";
     button(row,"Upload signed offer",async()=>{
      const f=file.files[0];if(!f||f.type!=="application/pdf"||f.size>5242880||(await f.slice(0,5).text())!=="%PDF-")throw Error("Choose a valid PDF up to 5 MB");
      if(!confirm("Attach this letter to "+a.candidate+"? Existing letters cannot be overwritten."))return "Cancelled";
      await check(db.storage.from("fde-offers").upload(a.application+".pdf",f,{upsert:false}));return "Letter uploaded";
     });
    }
    if(a.stage!=="Not selected"){
     const label=input(row,"Round name"),at=input(row,"Slot (local)","datetime-local"),place=input(row,"Venue or meeting link");
     button(row,"Offer interview slot",async()=>{
      await check(db.from("hiring_rounds").insert({application:a.application,label:label.value.trim(),starts:new Date(at.value).toISOString(),location:place.value}));await reload();
     });
    }
    for(const r of rounds.filter(r=>r.application===a.application)){
     const line=block(row,r.label+" · "+when(r.starts)+" · "+(r.booked?"Booked":"Unbooked"));
     line.append(el("p",r.location));
     const status=select(line,"Outcome",["Pending","Passed","Retry","Failed","Cancelled"].map(v=>[v,v]));status.value=r.outcome;
     button(line,"Update round",async()=>{await check(db.from("hiring_rounds").update({outcome:status.value}).eq("id",r.id).select("id").single());await reload()});
    }
    for(const w of work.filter(w=>w.application===a.application)){
     const line=block(row,tasks.find(t=>t.id===w.task)?.prompt||"Coding submission");
     line.append(el("pre",w.solution));
     const mark=input(line,"Reviewer score (0–100)","number",w.grade??""),note=input(line,"Feedback","textarea",w.feedback||"");
     button(line,"Publish score",async()=>{
      if(!mark.value)throw Error("Score required");
      await check(db.from("hiring_work").update({grade:Number(mark.value),feedback:note.value}).eq("task",w.task).eq("application",w.application).select("task").single());
     });
    }
   }
  }
  drive.onchange=draw;draw();
 }

 async function desk(root,id,run){
  const [apps,rounds,tasks,work,drives]=await Promise.all([check(db.from("campus_applications").select("*").eq("student",id)),read("hiring_rounds"),read("hiring_tasks"),read("hiring_work"),read("placement_drives")]);
  const link=el("a","Recruiter and faculty sign-in");link.href="./recruiter.html";root.append(link);
  if(!apps.length)root.append(el("p","Register for a drive under Campus Registration to receive interview slots and coding assessments."));
  for(const a of apps){
   const d=drives.find(x=>x.id===a.drive);
   const box=block(root,(d?d.company+" · "+d.role:"Drive "+a.drive)+" · "+a.result);
   if(a.result==="Selected")button(box,"Download offer PDF",async()=>{
    const result=await db.storage.from("fde-offers").download(a.id+".pdf");
    if(result.error)throw Error("Offer letter unavailable. Check with your placement office.");
    const file=el("a");file.href=URL.createObjectURL(result.data);file.download="offer-"+a.id+".pdf";file.click();setTimeout(()=>URL.revokeObjectURL(file.href),30000);return "Downloaded";
   });
   const slots=rounds.filter(r=>r.application===a.id).sort((x,y)=>Date.parse(x.starts)-Date.parse(y.starts));
   if(!slots.length)box.append(el("p","No interview rounds scheduled."));
   function renderSlot(slot){
    const line=block(box,slot.label+" · "+when(slot.starts));
    line.append(el("p",slot.location+" · "+(slot.outcome==="Pending"?slot.booked?"Booked":"Unbooked":slot.outcome)));
    if(slot.outcome==="Pending"&&a.result!=="Not selected"&&Date.parse(slot.starts)>Date.now()){
     button(line,slot.booked?"Cancel booking":"Book slot",async()=>{
      await rpc("hiring_book",{slot_id:slot.id,reserve:!slot.booked});slot.booked=!slot.booked;
      line.remove();renderSlot(slot);
     });
     if(slot.booked)button(line,"Save calendar reminder",()=>{
      const stamp=t=>new Date(t).toISOString().replace(/[-:]/g,"").replace(/\.\d+Z/,"Z");
      const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//FDE//Interview//EN","BEGIN:VEVENT","UID:"+slot.id+"@fde","DTSTAMP:"+stamp(Date.now()),"DTSTART:"+stamp(slot.starts),"SUMMARY:Placement interview - see Hiring Desk","BEGIN:VALARM","TRIGGER:-PT30M","ACTION:DISPLAY","DESCRIPTION:Interview in 30 minutes","END:VALARM","END:VEVENT","END:VCALENDAR"];
      const file=el("a");file.href=URL.createObjectURL(new Blob([lines.join("\r\n")+"\r\n"],{type:"text/calendar"}));file.download="interview.ics";file.click();setTimeout(()=>URL.revokeObjectURL(file.href),30000);return "Import the file into your calendar.";
     });
    }
   }
   slots.forEach(renderSlot);
   for(const task of tasks.filter(t=>t.drive===a.drive)){
    const item=block(box,"Coding assessment · due "+when(task.deadline));item.append(el("p",task.prompt));
    const saved=work.find(w=>w.application===a.id&&w.task===task.id);
    if(saved){item.append(el("pre",saved.solution),el("p",saved.grade==null?"Submitted for review":saved.grade+"/100 · "+(saved.feedback||"")));continue}
    if(Date.parse(task.deadline)<=Date.now()||a.result==="Not selected"){item.append(el("p","Closed"));continue}
    const code=input(item,"JavaScript · implement solve(input)","textarea","function solve(input) {\n  return input;\n}");code.rows=9;
    const view=el("div");item.append(view);
    function show(values=[]){view.replaceChildren();grid(view,["Input","Expected","Your output"],task.examples.map(([x,y],i)=>[JSON.stringify(x),JSON.stringify(y),JSON.stringify(values[i])]))}
    show();button(item,"Run examples",async()=>{
     const values=await run(code.value,task.examples.map(([x])=>x));show(values);
     return values.filter((v,i)=>JSON.stringify(v)===JSON.stringify(task.examples[i][1])).length+"/"+task.examples.length+" examples passed · reviewer assigns the score";
    });
    button(item,"Submit once",async()=>{
     if(!confirm("Send this solution for review? It cannot be changed."))return "Cancelled";
     await rpc("hiring_submit",{task_id:task.id,source_code:code.value});item.replaceChildren(el("p","Submitted for review."));
    });
   }
  }
 }
 return {permissions,online,compare,watch,staff,desk};
}
