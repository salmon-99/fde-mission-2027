export function campusTools({db,node,field,action,checked,table,account,admin,generateLocal,navigate,toast}){
 const from=name=>db.from("campus_"+name);
 const read=async(name,columns="*")=>checked(await from(name).select(columns));
 const card=(root,title)=>{
   const section=node("article");section.append(node("h3",title));root.append(section);return section;
 };
 const pick=(root,label,rows,format,key="id")=>{
   const input=field(root,label,"select");
   for(const row of rows)input.append(new Option(format(row),row[key]));
   return input;
 };
 const driveName=d=>d.company+" · "+d.role;
 const fetchDrives=async()=>checked(await db.from("placement_drives").select("id,company,role,deadline,published").order("deadline",{ascending:false}));
 const reload=async(root,draw)=>{
   root.replaceChildren();
   try{await draw(root);}catch(error){root.append(node("p",error.message));}
 };
 const saveButton=(root,label,operation,draw)=>action(label,async()=>{
   checked(await operation());toast("Saved");await reload(root,draw);
 });
 async function coach(root){
   const question=field(root,"Interview question","textarea"),answer=field(root,"Your answer","textarea");
   const status=node("p"),review=node("p");
   root.append(action("Coach my answer",async()=>{
     if(!question.value.trim()||!answer.value.trim())throw Error("Enter the question and your answer.");
     review.textContent=await generateLocal("Coach the candidate. List strengths, factual gaps, two specific edits, a better sample answer using only their stated experience, and a follow-up question. Question: "+question.value+" Answer: "+answer.value,status);
   }),status,review);
 }
 async function checkedApps(){return checked(await from("applications").select("*").eq("student",account));}
 async function registration(root){
   const student=checked(await from("students").select("*").eq("student",account).maybeSingle());
   if(!student||student.status!=="Approved"){
     root.append(node("p",student?"Campus registration · "+student.status:"Submit your college details for approval."));
     if(student?.status==="Pending")return;
     const name=field(root,"Full name"),roll=field(root,"Roll number");
     const cohort=pick(root,"Department and batch",await read("cohorts"),r=>r.department+" · "+r.batch);
     if(!cohort.value){root.append(node("p","Ask your placement office to create your batch."));return;}
     root.append(saveButton(root,"Request approval",()=>{
       const data={full_name:name.value.trim(),roll_no:roll.value.trim(),cohort:cohort.value,status:"Pending"};
       return student?from("students").update(data).eq("student",account):from("students").insert(data);
     },registration));
     return;
   }
   root.append(node("h3","Welcome, "+student.full_name));
   const [apps,drives,companies]=await Promise.all([checkedApps(),fetchDrives(),read("companies")]);
   for(const drive of drives.filter(d=>d.published)){
     const section=card(root,driveName(drive));
     const company=companies.find(c=>c.company.toLowerCase()===drive.company.toLowerCase());
     if(company)section.append(node("p",company.profile+" · ₹"+company.package_inr+" per year · "+company.vacancies+" vacancies · "+company.eligibility));
     const app=apps.find(a=>a.drive===drive.id);
     section.append(node("p","Deadline "+drive.deadline));
     if(!app){
       const button=saveButton(root,"Register for drive",()=>from("applications").insert({drive:drive.id}),registration);
       if(Date.now()>=Date.parse(drive.deadline+"T23:59:59.999+05:30")){button.disabled=true;button.textContent="Registration closed";}
       section.append(button);
     }else{
       section.append(node("strong",app.result));
       if(app.result==="Selected"){
         section.append(node("p","Annual offer ₹"+app.offer_inr+" · "+(app.response||"Awaiting your response")));
         if(!app.response)for(const reply of ["Accepted","Declined"])section.append(action(reply==="Accepted"?"Accept offer":"Decline offer",async()=>{
           if(!confirm("Record your final response as "+reply+"?"))return;
           checked(await db.rpc("campus_offer_reply",{p_id:app.id,p_reply:reply}));await reload(root,registration);
         }));
       }
     }
   }
   root.append(action("Exams and hall tickets",()=>navigate("Campus Exams")));
 }
 async function grievances(root){
   if(!admin){
     const body=field(root,"Describe your concern","textarea");
     root.append(saveButton(root,"Submit grievance",()=>from("grievances").insert({body:body.value.trim()}),grievances));
   }
   const rows=checked(await from("grievances").select("*").order("created_at",{ascending:false}));
   for(const row of rows){
     const section=card(root,row.status+" · "+new Date(row.created_at).toLocaleDateString());
     section.append(node("p",row.body));
     if(admin){
       section.append(node("small","Account "+row.student));
       const status=field(section,"Status","select",["Open","In review","Resolved"]),reply=field(section,"Response","textarea");
       status.value=row.status;reply.value=row.reply||"";
       section.append(saveButton(root,"Update grievance",()=>from("grievances").update({status:status.value,reply:reply.value}).eq("id",row.id),grievances));
     }else section.append(node("p",row.reply||"Awaiting placement office response."));
   }
 }
 async function exams(root){
   root.append(action("Refresh exam list",()=>reload(root,exams)));
   const student=checked(await from("students").select("*").eq("student",account).maybeSingle());
   const items=checked(await db.rpc("campus_my_exams"));
   if(!items.length)root.append(node("p","No scheduled exams for your registered drives."),action("View registrations",()=>navigate("Campus Registration")));
   for(const exam of items){
     const section=card(root,exam.title);
     const start=Date.parse(exam.starts_at),now=Date.parse(exam.server_time);
     section.append(node("p",new Date(start).toLocaleString()+" · "+exam.minutes+" minutes · "+exam.venue));
     section.append(action("Print hall ticket / Save PDF",async()=>{
       const qr=(await import("https://cdn.jsdelivr.net/npm/qrcode@1.5.4/+esm")).default;
       const paper=node("article",null,"fde-resume-paper");paper.id="fde-resume-print";
       const image=node("img");image.src=await qr.toDataURL(JSON.stringify({exam:exam.id,registration:exam.ticket}),{width:190});
       await image.decode();
       paper.append(node("h2","FDE Mission 2027 · Examination hall ticket"),node("h3",exam.title),node("p",student.full_name+" · "+student.roll_no),node("p",new Date(start).toLocaleString()+" · "+exam.minutes+" min"),node("p",exam.venue),node("p","Registration "+exam.ticket),image);
       document.body.append(paper);window.addEventListener("afterprint",()=>paper.remove(),{once:true});window.print();
     }));
     if(exam.score!=null){
       const review=node("div");
       section.append(node("strong","Published result · "+exam.score+" / "+exam.total),action("Review answers",async()=>{
         const answers=checked(await db.rpc("edu_review",{exam_id:exam.id}));review.replaceChildren();
         for(const a of answers)review.append(node("h4",a.question),node("p","Your answer · "+(a.chosen||"Skipped")+" · Correct · "+a.correct),node("p",a.explanation));
       }),review);
     }
     else if(exam.submitted||now>=start+exam.minutes*60000)section.append(node("p","Exam closed or submitted. Results pending."));
     else if(now>=start)section.append(action("Start / resume exam",()=>take(root,exam)));
     else section.append(node("p","Refresh when the exam starts."));
   }
 }
 async function take(root,exam){
   if(!confirm("During this exam the placement office records when the exam tab becomes hidden. A recorded event is only a review signal. Continue?"))return;
   const data=checked(await db.rpc("campus_take_exam",{p_exam:exam.id}));
   const end=Date.now()+data.remaining*1000;
   const clock=node("strong"),status=node("p"),paper=node("section");
   root.replaceChildren(node("h3",exam.title),clock,status,node("p","Correct +1 · Wrong −"+(data.penalty||0)+" · Skipped 0"),paper);
   let pending=Promise.resolve(),closed=false;
   const save=finish=>{
     const answers={...data.answers};
     status.textContent="Saving…";
     pending=pending.catch(()=>{}).then(async()=>{
       checked(await db.rpc("campus_take_exam",{p_exam:exam.id,p_answers:answers,p_finish:finish}));
       if(!closed)status.textContent="Answers saved";
     });
     pending.catch(error=>{status.textContent="Save failed · "+error.message;});
     return pending;
   };
   const palette=node("div");root.insertBefore(palette,paper);
   data.questions.forEach((item,i)=>{
     const key=item.key??i+1;
     const section=card(paper,(i+1)+". "+item.prompt);
     const link=action(String(i+1),()=>section.scrollIntoView({block:"center"}));palette.append(link);
     function highlight(){link.textContent=(i+1)+(data.answers[key]?" ✓":"")}highlight();
     item.choices.forEach((choice,j)=>{
       const label=node("label");const radio=node("input");
       radio.type="radio";radio.name="q"+i;radio.checked=Number(data.answers[key])===j+1;
       radio.onchange=()=>{data.answers[key]=j+1;highlight();save(false);};
       label.append(radio,document.createTextNode(choice));section.append(label);
     });
     section.append(action("Clear answer",()=>{
       if(closed)return;
       delete data.answers[key];section.querySelectorAll("input").forEach(r=>r.checked=false);highlight();save(false);
     }));
   });
   paper.append(action("Submit final answers",async()=>{
     if(!confirm("Submit now? You cannot change answers after submission."))return;
     const radios=paper.querySelectorAll("input");radios.forEach(r=>r.disabled=true);
     try{await save(true);closed=true;await reload(root,exams);}
     catch(error){radios.forEach(r=>r.disabled=false);throw error;}
   }));
   function signal(){if(document.hidden&&paper.isConnected&&!closed)db.rpc("pro_exam_signal",{exam_id:exam.id}).then(()=>{})}
   document.addEventListener("visibilitychange",signal);
   const timer=setInterval(()=>{
     if(!clock.isConnected||closed){document.removeEventListener("visibilitychange",signal);clearInterval(timer);return;}
     const seconds=Math.max(0,Math.ceil((end-Date.now())/1000));
     clock.textContent=Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0")+" remaining";
     if(!seconds){document.removeEventListener("visibilitychange",signal);closed=true;clearInterval(timer);paper.replaceChildren(node("p","Time is up. The last saved answers count."));palette.remove();db.rpc("edu_timeout",{p_exam:exam.id}).then(r=>{status.textContent=r.error?r.error.message:"Exam closed."});}
   },500);
 }

 async function spreadsheet(input){
   if(!input.files.length)throw Error("Choose a spreadsheet.");
   const XLSX=await import("https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs");
   const workbook=XLSX.read(await input.files[0].arrayBuffer(),{type:"array"});
   const rows=XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]],{raw:false,defval:""});
   if(!rows.length||rows.length>500)throw Error("Use 1–500 rows per import.");
   return rows.map(row=>Object.fromEntries(Object.entries(row).map(([key,value])=>[key.trim().toLowerCase(),String(value).trim()])));
 }
 async function students(root){
   const cohorts=await read("cohorts");
   const department=field(root,"Department"),batch=field(root,"Batch");
   root.append(saveButton(root,"Add department and batch",()=>{
     if(!department.value.trim()||!batch.value.trim())throw Error("Enter both fields.");
     return from("cohorts").insert({department:department.value.trim(),batch:batch.value.trim()});
   },students));
   for(const c of cohorts){
     const row=card(root,c.department+" · "+c.batch);
     const name=field(row,"Department"),year=field(row,"Batch");name.value=c.department;year.value=c.batch;
     row.append(saveButton(root,"Rename",()=>from("cohorts").update({department:name.value.trim(),batch:year.value.trim()}).eq("id",c.id),students));
   }
   root.append(node("p","Import existing Supabase accounts. First sheet headers: email, name, roll, department, batch. Format roll numbers as text."));
   const file=field(root,"Excel or CSV","file");file.accept=".xlsx,.csv";
   const rows=await read("students"),report=node("div"),rolls=new Set();
   let valid=null;
   file.onchange=()=>{valid=null;report.replaceChildren()};
   for(const s of rows){
     const key=s.cohort+"/"+s.roll_no.toLowerCase();
     if(rolls.has(key))root.append(node("p","Duplicate registration · "+s.roll_no+" · "+s.full_name));
     rolls.add(key);
   }
   root.append(action("Validate spreadsheet",async()=>{
     valid=null;report.replaceChildren();
     const source=file.files[0],sheet=await spreadsheet(file),accounts=checked(await db.rpc("admin_list_users"));
     const seen=new Set(),used=new Set(rolls),errors=[];
     sheet.forEach((r,i)=>{
       const email=r.email?.toLowerCase(),account=accounts.find(a=>a.user_email?.toLowerCase()===email);
       const c=cohorts.find(c=>c.department===r.department&&c.batch===r.batch),key=c?.id+"/"+r.roll?.toLowerCase();
       const error=message=>errors.push([i+2,message]);
       if(!email||!account)error("Unknown email");
       if(seen.has(email)||rows.some(s=>s.student===account?.user_id))error("Duplicate account");
       if(!c)error("Unknown department or batch");
       if(!r.name||r.name.length>120)error("Invalid name");
       if(!r.roll||r.roll.length>60)error("Invalid roll");
       if(used.has(key))error("Duplicate roll in cohort");
       seen.add(email);used.add(key);
     });
     if(source!==file.files[0])return;
     if(!errors.length){valid=sheet;report.append(node("p",sheet.length+" rows ready."));return}
     for(const [i,message] of errors)report.append(node("p","Row "+i+" · "+message));
     report.append(action("Download errors",()=>{
       const a=node("a");a.href=URL.createObjectURL(new Blob([["Row,Error",...errors].join("\n")],{type:"text/csv"}));a.download="registration-errors.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
     }));
   }),report,saveButton(root,"Import pending registrations",()=>{
     if(!valid)throw Error("Validate the spreadsheet and resolve any errors first.");
     return db.rpc("campus_import",{p_rows:valid})
   },students));
   for(const s of rows){
     const cohort=cohorts.find(c=>c.id===s.cohort);
     const section=card(root,s.full_name+" · "+s.roll_no+" · "+s.status);
     section.append(node("p",cohort.department+" · "+cohort.batch));
     for(const status of ["Approved","Rejected"])if(status!==s.status)section.append(saveButton(root,status==="Approved"?"Approve":"Reject",()=>from("students").update({status}).eq("student",s.student),students));
   }
 }
 async function companies(root){
   for(const row of [{},...await read("companies")]){
     const section=card(root,row.company||"Add recruiter"),fields={};
     for(const [key,label] of Object.entries({company:"Company (match the drive name)",profile:"Company profile",package_inr:"Annual package in INR",vacancies:"Vacancies",eligibility:"Eligibility"})){
       const input=field(section,label,["package_inr","vacancies"].includes(key)?"number":"text");input.value=row[key]??"";fields[key]=input;
     }
     section.append(saveButton(root,"Save company",()=>{
       const values=Object.fromEntries(Object.entries(fields).map(([key,input])=>[key,input.value.trim()]));
       if(Object.values(values).includes(""))throw Error("Complete the company profile.");
       return row.id?from("companies").update(values).eq("id",row.id):from("companies").insert(values);
     },companies));
   }
 }
 async function applicants(root){
   const [drives,students,apps]=await Promise.all([fetchDrives(),read("students"),read("applications")]);
   if(!apps.length)root.append(node("p","No campus drive registrations yet."));
   for(const app of apps){
     const s=students.find(s=>s.student===app.student),drive=drives.find(d=>d.id===app.drive);
     const section=card(root,driveName(drive)+" · "+s.full_name+" · "+s.roll_no);
     section.append(node("p",app.result+" · "+(app.response||"No offer response")+" · Ticket "+app.id));
     if(app.response)continue;
     const stage=field(section,"Publish selection result","select",["Shortlisted","Selected","Not selected"]);
     stage.value=app.result==="Registered"?"Shortlisted":app.result;
     const salary=field(section,"Annual offer INR if selected","number");salary.value=app.offer_inr??"";
     section.append(saveButton(root,"Publish to student",()=>{
       if(stage.value==="Selected"&&(!salary.value||Number(salary.value)<0))throw Error("Enter the annual offer.");
       return from("applications").update({result:stage.value,offer_inr:stage.value==="Selected"?Number(salary.value):null,published_at:new Date().toISOString()}).eq("id",app.id).is("response",null).select("id").single();
     },applicants));
   }
 }
 async function questions(root){
   root.append(node("p","CSV headers: prompt, a, b, c, d, correct, explanation. Use 1–4 for the correct answer."));
   const file=field(root,"Question CSV","file");file.accept=".csv";
   root.append(saveButton(root,"Import question bank",async()=>{
     const records=(await spreadsheet(file)).map(r=>({prompt:r.prompt,choices:[r.a,r.b,r.c,r.d],correct:Number(r.correct),explanation:r.explanation||""}));
     if(records.some(r=>!r.prompt||r.choices.some(c=>!c)||![1,2,3,4].includes(r.correct)))throw Error("Check the question headers, options and answer numbers.");
     return from("questions").insert(records);
   },questions));
   for(const item of [{},...await read("questions")]){
     const panel=node("details");panel.append(node("summary",item.prompt||"New question"));root.append(panel);
     const prompt=field(panel,"Prompt");prompt.value=item.prompt||"";
     const choices=[1,2,3,4].map(i=>{const input=field(panel,"Option "+i);input.value=item.choices?.[i-1]||"";return input;});
     const explanation=field(panel,"Explanation after publication");explanation.value=item.explanation||"";
     const answer=field(panel,"Correct option","select",["1","2","3","4"]);answer.value=item.correct||1;
     panel.append(saveButton(root,"Save question",()=>{
       const values={prompt:prompt.value.trim(),choices:choices.map(c=>c.value.trim()),correct:Number(answer.value),explanation:explanation.value.trim()};
       if(!values.prompt||values.choices.includes(""))throw Error("Complete the question and all choices.");
       return item.id?from("questions").update(values).eq("id",item.id):from("questions").insert(values);
     },questions));
   }
 }
 async function examAdmin(root){
   const drives=await fetchDrives(),questions=await read("questions");
   const drive=pick(root,"Placement drive",drives,driveName);
   const title=field(root,"Exam title"),start=field(root,"Start time (local)","datetime-local"),minutes=field(root,"Duration in minutes","number"),venue=field(root,"Venue");
   minutes.value=30;venue.value="Online · Campus Exams";
   const shuffle=field(root,"Shuffle question order for each student","checkbox"),penalty=field(root,"Marks deducted for a wrong answer (correct +1, skipped 0)","select",["0","1"]);
   const checks=questions.map(q=>field(root,q.prompt,"checkbox"));
   root.append(saveButton(root,"Schedule exam",()=>{
     const paper=questions.filter((q,i)=>checks[i].checked);
     if(!paper.length||!drive.value||!title.value.trim()||!(Date.parse(start.value)>Date.now())||!venue.value.trim())throw Error("Choose a drive, future time, title, venue and questions.");
     return from("exams").insert({drive:drive.value,title:title.value,starts_at:new Date(start.value).toISOString(),minutes:Number(minutes.value),venue:venue.value,shuffle:shuffle.checked,penalty:Number(penalty.value),paper});
   },examAdmin));
   const [exams,attempts,students]=await Promise.all([read("exams"),read("attempts"),read("students")]);
   for(const item of exams){
     const row=card(root,item.title+" · "+new Date(item.starts_at).toLocaleString());
     table(row,["Student","Score","Submitted"],attempts.filter(a=>a.exam===item.id).map(a=>[students.find(s=>s.student===a.student)?.full_name,a.score+"/"+item.paper.length,a.submitted_at?"Yes":"Saved answers"]));
     if(item.published)row.append(node("p","Results published"));
     else row.append(saveButton(root,"Publish results after closing",()=>db.rpc("campus_publish",{p_exam:item.id}),examAdmin));
   }
 }
 async function analytics(root){
   const [cohorts,students,drives,apps]=await Promise.all([read("cohorts"),read("students"),fetchDrives(),read("applications")]);
   const offers=apps.filter(a=>a.result==="Selected"&&a.response==="Accepted");
   root.append(node("p","Placement rate counts unique approved students who accepted an offer. Salary figures use annual INR grouped by offer publication month."));
   table(root,["Department","Batch","Approved","Placed","Placement rate"],cohorts.map(c=>{
     const group=students.filter(s=>s.cohort===c.id&&s.status==="Approved");
     const placed=group.filter(s=>offers.some(a=>a.student===s.student)).length;
     return [c.department,c.batch,group.length,placed,group.length?Math.round(100*placed/group.length)+"%":"—"];
   }));
   table(root,["Recruiter","Applications","Selected","Accepted"],[...new Set(drives.map(d=>d.company))].map(name=>{
     const rows=apps.filter(a=>drives.some(d=>d.company===name&&d.id===a.drive));
     return [name,rows.length,rows.filter(a=>a.result==="Selected").length,rows.filter(a=>a.response==="Accepted").length];
   }));
   const months=[...new Set(offers.map(a=>a.published_at.slice(0,7)))].sort();
   table(root,["Month","Accepted offers","Average annual pay","Highest"],months.map(month=>{
     const salaries=offers.filter(a=>a.published_at.startsWith(month)).map(a=>Number(a.offer_inr));
     return [month,salaries.length,Math.round(salaries.reduce((a,b)=>a+b,0)/salaries.length),Math.max(...salaries)];
   }));
 }

 async function mail(root){
   const apps=await read("applications"),students=await read("students"),drives=await fetchDrives();
   const app=pick(root,"Recipient and drive",apps,a=>students.find(s=>s.student===a.student)?.full_name+" · "+driveName(drives.find(d=>d.id===a.drive)));
   const kind=field(root,"Message type","select",["Drive update","Exam reminder","Selection result"]);
   const preview=node("p"),status=node("p");
   let draft;
   const send=action("Send reviewed email",async()=>{
     if(!draft||!confirm("Send this notification to "+draft.recipient+"?"))return;
     const result=checked(await db.functions.invoke("campus-mail",{body:{application:app.value,kind:kind.value,confirm:draft}}));
     status.textContent=result.sent?"Email accepted for delivery.":"Check delivery status.";reset();
   });
   function reset(){draft=null;preview.textContent="";send.hidden=true;}
   app.onchange=kind.onchange=reset;reset();
   root.append(action("Preview email",async()=>{
     if(!app.value)throw Error("Choose an application.");
     const result=checked(await db.functions.invoke("campus-mail",{body:{application:app.value,kind:kind.value}}));
     draft=result;preview.textContent=[result.recipient,result.subject,result.text].join("\n");send.hidden=false;
   }),preview,send,status);
 }
 async function dashboard(root){
   const result=await db.rpc("campus_my_exams");
   if(!root.isConnected||result.error)return;
   const upcoming=(result.data||[]).filter(e=>!e.submitted&&Date.parse(e.starts_at)+e.minutes*60000>Date.now());
   const section=card(root,"My campus placements");
   if(upcoming.length)section.append(node("p","Next exam · "+upcoming[0].title+" · "+new Date(upcoming[0].starts_at).toLocaleString()));
   section.append(action("Register for drives",()=>navigate("Campus Registration")),action("Exams and results",()=>navigate("Campus Exams")),action("My grievances",()=>navigate("Grievances")));
 }
 return {dashboard,views:{"Campus Registration":registration,"Campus Exams":exams,"Grievances":grievances,"AI Interview Coach":coach},
 panels:[["Departments, batches and approvals",students],["Company management",companies],["Drive applicants and shortlisting",applicants],["Question bank",questions],["Exam scheduling and results",examAdmin],["Grievances",grievances],["Placement email",mail],["Campus placement analytics",analytics]]};
}

