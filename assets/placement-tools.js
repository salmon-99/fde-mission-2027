import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const config=window.FDE_SUPABASE;
const db=config?.url && config.publishableKey ? createClient(config.url,config.publishableKey) : null;
const admin=document.getElementById("placement-analytics");
let account=null;

function node(tag,text,cls){
  const item=document.createElement(tag);
  if(text!=null)item.textContent=String(text);
  if(cls)item.className=cls;
  return item;
}
function day(date=new Date()){
  return [date.getFullYear(),date.getMonth()+1,date.getDate()].map(n=>String(n).padStart(2,"0")).join("-");
}
function checked(result){
  if(result.error)throw result.error;
  return result.data;
}
function action(label,run){
  const button=node("button",label);
  button.type="button";
  const error=node("span");
  error.setAttribute("role","status");
  button.onclick=async()=>{
    button.disabled=true;error.textContent="";
    try{await run(button);}
    catch(e){error.textContent=e.message;button.after(error);}
    finally{button.disabled=false;}
  };
  return button;
}
function field(parent,title,type="text",options=[]){
  const label=node("label",title);
  const input=node(type==="textarea"||type==="select"?type:"input");
  if(input.tagName==="INPUT")input.type=type;
  for(const option of options)input.append(node("option",option));
  label.append(input);parent.append(label);
  return input;
}
function table(root,headers,rows){
  const wrap=node("div",null,"tool-table");
  const grid=node("table");
  for(const [index,values] of [headers,...rows].entries()){
    const tr=node("tr");
    for(const value of values)tr.append(node(index?"td":"th",value));
    grid.append(tr);
  }
  wrap.append(grid);root.append(wrap);
}
function navigate(name){go(pages.indexOf(name));}

async function simulator(root){
  const topic=field(root,"Round","select",["Technical","HR","System design"]);
  const role=field(root,"Target role");
  role.value="Forward Deployed Engineer";
  const question=node("p");
  const response=node("section");
  const answer=field(response,"Your answer","textarea");
  const feedback=node("p");
  response.hidden=true;
  const status=node("p");
  const generate=prompt=>generateLocal(prompt,status);
  const start=action("Generate question",async()=>{
    response.hidden=true;
    question.textContent=await generate("Ask one "+topic.value+" interview question for a "+role.value+" candidate. Give the question only. Vary the scenario. Attempt "+Date.now());
    answer.value="";feedback.textContent="";response.hidden=false;
  });
  const review=action("Get feedback",async()=>{
    if(!answer.value.trim())throw Error("Enter your answer first.");
    start.disabled=true;
    try{
      const report=await generate("Act as an interviewer. Give a practice score out of 100, then explain accuracy, structure, clarity, strengths, and two specific improvements. Question: "+question.textContent+" Answer: "+answer.value);
      if(!root.isConnected)return;
      feedback.textContent=report;
      const history=state.interviewReports ||= [];
      history.unshift({date:day(),round:topic.value,question:question.textContent,feedback:report});
      state.interviewReports=history.slice(0,30);
      save();
    }
    finally{start.disabled=false;}
  });
  root.append(start,action("Local AI setup",()=>navigate("Local AI Assistant")),status,question,response);
  response.append(review,feedback,action("Interview reports",()=>navigate("Interview Reports")));
}
function heatmap(root){
  const grid=node("div",null,"activity-grid");
  const summary=node("p");
  const history=state.codingActivity||{};
  let active=0;
  for(let offset=181;offset>=0;offset--){
    const date=new Date();date.setDate(date.getDate()-offset);
    const key=day(date);
    const count=Array.isArray(history[key])?history[key].length:0;
    if(count)active++;
    const label=key+" · "+count+" distinct problems practiced";
    const cell=action("",()=>{summary.textContent=label;});
    cell.title=label;cell.setAttribute("aria-label",label);
    cell.style.backgroundColor=["#dce6ee","#95e4cd","#38b99d","#107c6f"][Math.min(3,count)];
    grid.append(cell);
  }
  root.append(node("p",active+" active days over 26 weeks. Darker cells mean more problems. Tracking starts with this update."),grid,summary,
    action("LeetCode",()=>navigate("LeetCode")),action("GeeksforGeeks",()=>navigate("GeeksforGeeks")));
}
async function leaderboard(root){
  const alias=checked(await db.from("practice_aliases").select("nickname").maybeSingle());
  root.append(node("p","Joining shares your nickname, solved count and average readiness quiz score with signed-in students. Each solved problem adds 10 points to your quiz average."));
  const input=field(root,"Public nickname");input.value=alias?.nickname||"";input.maxLength=32;
  root.append(action(alias?"Update nickname":"Join leaderboard",async()=>{
    if(input.value.trim().length<2)throw Error("Use at least two characters.");
    checked(await db.from("practice_aliases").upsert({user_id:account,nickname:input.value.trim()}));mount();
  }));
  if(alias)root.append(action("Leave leaderboard",async()=>{checked(await db.from("practice_aliases").delete().eq("user_id",account));mount();}));
  const rows=checked(await db.rpc("practice_rankings"));
  table(root,["Rank","Nickname","Solved","Quiz average","Points"],rows.map((r,i)=>[i+1,r.nickname,r.solved,r.quiz_average+"%",r.points]));
}
async function offers(root){
  const form=node("div",null,"tool-row");
  const company=field(form,"Company"),role=field(form,"Role"),salary=field(form,"Annual salary (INR)","number"),date=field(form,"Joining date","date");
  salary.min=0;salary.step="0.01";
  form.append(action("Add offer",async()=>{
    if(!company.value.trim()||!role.value.trim()||!salary.value||!salary.checkValidity()||!date.value)throw Error("Fill in all offer details.");
    checked(await db.from("placement_offers").insert({company:company.value.trim(),job_title:role.value.trim(),annual_inr:Number(salary.value),joining_date:date.value}));mount();
  }));
  root.append(form);
  const rows=checked(await db.from("placement_offers").select("*").order("joining_date"));
  for(const item of rows){
    const row=node("article");
    row.append(node("h3",item.company+" · "+item.job_title),node("p","₹"+Number(item.annual_inr).toLocaleString("en-IN")+" per year · Joining "+item.joining_date));
    const next=field(row,"Decision","select",["Pending","Accepted","Declined"]);next.value=item.decision;
    row.append(action("Save decision",async()=>{checked(await db.from("placement_offers").update({decision:next.value}).eq("id",item.id));mount();}),
      action("Remove offer",async()=>{if(confirm("Remove this offer?")){checked(await db.from("placement_offers").delete().eq("id",item.id));mount();}}));
    root.append(row);
  }
}
async function certificates(root){
  const bucket=db.storage.from("fde-certificates");
  const owner=account;
  const file=field(root,"PDF, JPG or PNG · 10 MB maximum","file");
  file.accept=".pdf,.jpg,.jpeg,.png";
  const title=field(root,"Certificate name or category");title.maxLength=80;
  root.append(action("Upload certificate",async()=>{
    const src=file.files[0];
    if(!src||src.size>10485760||!title.value.trim())throw Error("Choose a file up to 10 MB and enter a name.");
    const ext={"image/png":"png","image/jpeg":"jpg","application/pdf":"pdf"}[src.type];
    if(!ext)throw Error("Choose a PDF, JPG or PNG.");
    const name=title.value.trim().replace(/[^a-zA-Z0-9 _-]/g,"_");
    checked(await bucket.upload(owner+"/"+crypto.randomUUID()+"_"+name+"."+ext,src));mount();
  }));
  const filter=field(root,"Find by name or category","search");
  const list=node("div");root.append(list);
  const files=checked(await bucket.list(owner,{limit:1000}));
  function draw(){
    list.replaceChildren();
    for(const item of files){
      const title=item.name.slice(37);
      if(!title.toLowerCase().includes(filter.value.toLowerCase()))continue;
      const path=owner+"/"+item.name;
      const row=node("article");
      row.append(node("strong",title),action("Download",async()=>{
        const blob=checked(await bucket.download(path));
        const a=node("a");a.download=title;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      }),action("Delete",async()=>{if(confirm("Delete "+title+"?")){checked(await bucket.remove([path]));mount();}}));
      list.append(row);
    }
  }
  filter.oninput=draw;draw();
}
async function forum(root){
  function composer(parentId){
    const form=node("div",null,"tool-row");
    const text=field(form,parentId?"Your reply":"Ask a question or share a solution","textarea");
    text.maxLength=2000;
    form.append(action(parentId?"Reply":"Post",async()=>{
      if(!text.value.trim())throw Error("Write a message first.");
      checked(await db.from("placement_forum").insert({parent_id:parentId,body:text.value.trim()}));mount();
    }));
    return form;
  }
  root.append(node("p","Posts and replies are visible to signed-in students."),composer(null));
  const threads=checked(await db.from("placement_forum").select("id,created_at,body").is("parent_id",null).order("created_at",{ascending:false}).limit(100));
  if(!threads.length){root.append(node("p","Start the first discussion."));return;}
  const replies=checked(await db.from("placement_forum").select("parent_id,created_at,body").in("parent_id",threads.map(t=>t.id)).order("created_at"));
  for(const thread of threads){
    const article=node("article");
    article.append(node("small",new Date(thread.created_at).toLocaleString()),node("p",thread.body));
    for(const reply of replies.filter(r=>r.parent_id===thread.id))article.append(node("p",reply.body,"reply"));
    article.append(composer(thread.id));root.append(article);
  }
}
async function planner(root,roadmap){
  if(!roadmap)await inbox(root);
  const [drives,announcements,mocks]=await Promise.all([
    db.from("placement_drives").select("id,company,role,deadline").eq("published",true),
    roadmap?Promise.resolve({data:[]}):db.rpc("get_active_announcements"),
    db.rpc("list_mock_interviews")
  ]);
  const upcoming=[];
  for(const drive of drives.data||[]){
    const round=state.driveRounds?.[drive.id];
    if(round?.date>=day())upcoming.push({date:round.date,text:"Prepare for "+drive.company+" · "+round.type,page:"Placement Drives"});
    if(drive.deadline>=day()&&state.driveApplications?.[drive.id]==="Saved")upcoming.push({date:drive.deadline,text:"Apply to "+drive.company+" · "+drive.role,page:"Placement Drives"});
  }
  for(const mock of mocks.data||[]){
    if(mock.mine&&Date.parse(mock.starts_at)>Date.now())upcoming.push({date:day(new Date(mock.starts_at)),text:"Mock · "+mock.topic+" · "+new Date(mock.starts_at).toLocaleTimeString(),page:"Mock Interview Booking"});
  }
  upcoming.sort((a,b)=>a.date.localeCompare(b.date));
  function task(text,page){
    const article=node("article");article.append(node("p",text),action(page,()=>navigate(page)));root.append(article);
  }
  if(roadmap){
    root.append(node("h3","Today’s plan · "+day()));
    if(upcoming.length)task(upcoming[0].date+" · "+upcoming[0].text,upcoming[0].page);
    const mistakes=Object.values(state.readinessMistakes||{});
    if(mistakes.length)task("Retry this question: "+mistakes[0].question,"Personal Revision");
    const scores={};
    for(const attempt of state.readinessAttempts||[])scores[attempt.trackId]=Number(attempt.score);
    const weakest=Object.keys(scores).sort((a,b)=>scores[a]-scores[b])[0];
    if(weakest)task("Review "+weakest+" and retry its mock. Latest score "+scores[weakest]+"%.","Placement Readiness");
    else task("Take a readiness quiz to identify your weakest topic.","Placement Readiness");
    task("Complete today's coding queue.","Daily Practice");
    if(upcoming.length)task("Review your company checklist before the next round.","Company Prep");
  }else{
    root.append(node("h3","Upcoming deadlines and interviews"));
    for(const item of upcoming)task(item.date+" · "+item.text,item.page);
    if(!upcoming.length)root.append(node("p","No upcoming events found."));
    for(const entry of Object.values(state.personalRevision||{}))if(entry.date<=day())task("Revision due · "+entry.title,"Personal Revision");
    root.append(node("h3","Announcements"));
    if(!announcements.data?.length)root.append(node("p","No announcements found."));
    for(const item of announcements.data||[]){
      const article=node("article");
      article.append(node("strong",item.title),node("p",item.body));
      if(!item.is_read)article.append(action("Mark read",async()=>{
        checked(await db.rpc("mark_announcement_read",{p_announcement_id:item.id}));mount();
      }));
      else article.append(node("small","Read"));
      root.append(article);
    }
  }
  for(const result of [drives,announcements,mocks])if(result.error)root.append(node("p",result.error.message));
}
async function analytics(root){
  const [results,progress]=await Promise.all([db.rpc("admin_placement_outcomes"),db.rpc("admin_user_progress_overview")]);
  const csv=[];
  if(results.error)root.append(node("p",results.error.message));
  else {
    const counts={};
    for(const row of results.data)counts[row.stage]=(counts[row.stage]||0)+Number(row.students);
    const total=Object.entries(counts).reduce((sum,[stage,count])=>stage==="Saved"?sum:sum+count,0);
    const rate=total?((counts.Offer||0)*100/total).toFixed(1)+"%":"No applications";
    root.append(node("h3","Current offer rate · "+rate),node("p","Offers divided by synced applications across all drives, excluding saved drives. Closed applications count in the total."));
    const rows=Object.entries(counts);
    table(root,["Stage","Applications"],rows);
    csv.push(["Offer rate",rate],["Stage","Applications"],...rows);
  }
  if(progress.error)root.append(node("p",progress.error.message));
  else {
    const rows=progress.data.map(r=>[r.user_email,r.completed_items,r.total_items,r.progress_percent+"%"]);
    const labels=["Student","Completed","Tracked","Progress"];
    root.append(node("h3","Student performance · "+rows.length+" accounts"));
    table(root,labels,rows);csv.push([],labels,...rows);
  }
  if(csv.length)root.append(action("Download analytics CSV",()=>{
    const quote=value=>{
      let text=String(value);
      if(/^\s*[=+@-]/.test(text))text="'"+text;
      return '"'+text.replaceAll('"','""')+'"';
    };
    const data=csv.map(row=>row.map(quote).join(",")).join("\r\n");
    const link=node("a");link.download="placement-analytics.csv";
    link.href=URL.createObjectURL(new Blob([data],{type:"text/csv;charset=utf-8"}));link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }));
}
async function generateLocal(prompt,status){
    status.textContent="Waiting for local Ollama…";
    try{
      const base="http://127.0.0.1:11434/api/";
      const tags=await fetch(base+"tags",{signal:AbortSignal.timeout(8000)});
      const models=(await tags.json()).models;
      const preferred=JSON.parse(localStorage.getItem("fde27_local_ai_prefs")||"{}").model;
      const model=models.find(m=>m.name===preferred)?.name||models[0]?.name;
      if(!model)throw Error("Install an Ollama model first.");
      const result=await fetch(base+"chat",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({model,stream:false,messages:[{role:"user",content:prompt}]}),signal:AbortSignal.timeout(120000)});
      const data=await result.json();
      if(!data.message?.content)throw Error(data.error||"Empty response");
      return data.message.content;
    }catch(e){throw Error("Check the Local AI Assistant setup and start Ollama. "+e.message);}
    finally{status.textContent="";}
  }
const exercises=[
  ["Sum the numbers in an array",[[[1,2,3],6],[[],0],[[-3,1],-2]]],
  ["Reverse a string",[["hello","olleh"],["",""],["ab","ba"]]],
  ["Count even numbers",[[[2,3,4],2],[[0,-2],2],[[],0]]],
  ["Return the largest number in a nonempty array",[[[-9,-4],-4],[[3,2,5],5],[[0],0]]],
  ["Check whether a string is a palindrome",[["level",true],["java",false],["",true]]],
  ["Remove duplicate numbers, preserving order",[[[1,1,3],[1,3]],[[4,2,4],[4,2]],[[],[]]]],
  ["Count vowels including uppercase letters",[["Apple",2],["sky",0],["AEIOU",5]]]
];

function streak(){
  const date=new Date();
  const days=state.challengeDays||{};
  if(!days[day(date)])date.setDate(date.getDate()-1);
  let count=0;
  while(days[day(date)]){count++;date.setDate(date.getDate()-1);}
  return count;
}

function playground(root,daily=false){
  const key=day();
  const index=Math.floor(Date.parse(key)/86400000)%exercises.length;
  const select=field(root,"JavaScript exercise","select",exercises.map(item=>item[0]));
  if(daily){select.selectedIndex=index;select.disabled=true;}
  const points=node("p");
  function refresh(){
    const days=state.challengeDays||{};
    points.textContent=streak()+" day streak · "+Object.keys(days).length*10+" challenge points"+(days[key]?" · Today completed":"");
  }
  if(daily){refresh();root.append(points);}
  const example=node("p");
  root.append(example);
  const editor=field(root,"Implement solve(input)","textarea");
  editor.rows=10;editor.spellcheck=false;editor.style.fontFamily="monospace";
  const output=node("p");output.setAttribute("role","status");
  function reset(){
    const [value,expected]=exercises[select.selectedIndex][1][0];
    example.textContent="Example: "+JSON.stringify(value)+" → "+JSON.stringify(expected);
    editor.value="function solve(input) {\n  // Write your solution here\n  return input;\n}";
    output.textContent="";
  }
  select.onchange=reset;reset();
  root.append(action("Run checks",async()=>{
    const tests=exercises[select.selectedIndex][1];
    output.textContent="Running…";
    select.disabled=true;
    try{
      const values=await runExercise(editor.value,tests.map(([value])=>value));
      let correct=0;
      output.textContent=tests.map(([input,expected],i)=>{
        const pass=JSON.stringify(values[i])===JSON.stringify(expected);
        if(pass)correct++;
        return (pass?"Passed":"Retry")+" · "+JSON.stringify(input)+" → "+JSON.stringify(values[i])+" (expected "+JSON.stringify(expected)+")";
      }).join("\n");
      if(daily&&correct===tests.length&&day()===key){
        state.challengeDays||={};
        state.challengeDays[key]=true;save();refresh();
      }
    }finally{select.disabled=daily;}
  }),action("Reset editor",reset),output);
}

// The sandbox has an opaque origin. Student JavaScript runs in a short-lived worker.
function runExercise(code,inputs){
  return new Promise((resolve,reject)=>{
    const frame=node("iframe");
    frame.hidden=true;frame.setAttribute("sandbox","allow-scripts");
    const channel=new MessageChannel();
    const timeout=setTimeout(()=>finish("Time limit exceeded."),4000);
    function finish(error,values){
      clearTimeout(timeout);channel.port1.close();frame.remove();
      if(error)reject(Error(error));else resolve(values);
    }
    channel.port1.onmessage=event=>{
      const data=event.data;
      if(!Array.isArray(data.values))finish(data.error||"Unable to run this solution.");
      else finish(null,data.values);
    };
    frame.onload=()=>frame.contentWindow.postMessage({code,inputs},"*",[channel.port2]);
    frame.srcdoc=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:; connect-src 'none'">
      <script>
      onmessage=event=>{
        const port=event.ports[0];
        const source=event.data.code+"\\n;self.onmessage=e=>{const values=e.data.map(x=>solve(x));postMessage(JSON.stringify(values));};";
        const url=URL.createObjectURL(new Blob([source],{type:"text/javascript"}));
        const worker=new Worker(url);
        function finish(data){worker.terminate();URL.revokeObjectURL(url);port.postMessage(data);}
        worker.onmessage=e=>{
          try{
            if(typeof e.data!=="string"||e.data.length>12000)throw Error();
            finish({values:JSON.parse(e.data)});
          }catch{finish({error:"Return small JSON-compatible values."});}
        };
        worker.onerror=e=>finish({error:e.message||"Invalid JavaScript"});
        worker.postMessage(event.data.inputs);
        setTimeout(()=>worker.terminate(),2500);
      };
      <\/script>`;
    document.body.append(frame);
  });
}
function achievements(root){
  const count=Object.values(state.codingPractice||{}).filter(v=>v===true).length;
  const badges=[
    ["First solution",count,1],["Problem solver",count,10],
    ["Mock regular",state.readinessAttempts?.length||0,5],
    ["Daily challenger",Object.keys(state.challengeDays||{}).length,1],
    ["Seven-day streak",streak(),7],
    ["Interview prep",Object.values(state.companyPrep||{}).filter(Boolean).length,5]
  ];
  for(const [label,n,goal] of badges){
    const card=node("article");
    const meter=node("progress");meter.max=goal;meter.value=n;
    card.append(node("h3",(n>=goal?"✓ ":"")+label),meter,node("p",n>=goal?"Unlocked":n+" / "+goal));
    root.append(card);
  }
}
async function profile(root){
  const stored=checked(await db.from("student_profiles").select("*").eq("user_id",account).maybeSingle())||{};
  const form=node("form");
  const inputs={};
  for(const [key,label] of Object.entries({name:"Full name",education:"Education",skills:"Skills",portfolio:"Portfolio",github:"GitHub URL",linkedin:"LinkedIn URL"})){
    const url=["portfolio","github","linkedin"].includes(key);
    const input=field(form,label,url?"url":"text");
    input.maxLength=key==="name"?100:500;
    input.value=stored[key]||"";
    inputs[key]=input;
  }
  form.onsubmit=e=>e.preventDefault();
  const status=node("p");
  form.append(action("Save profile",async()=>{
    status.textContent="";
    if(!form.reportValidity()||!inputs.name.value.trim())throw Error("Enter a name and valid links.");
    const data=Object.fromEntries(Object.entries(inputs).map(([key,input])=>[key,input.value.trim()]));
    checked(await db.from("student_profiles").upsert({...data,user_id:account}));
    status.textContent="Profile saved.";
  }));
  root.append(node("p","Your assigned mentor can see your name, skills and practice summary."),form,status);
}
async function mentors(root){
  root.append(action("Review submitted resumes",()=>navigate("Resume Review")));
  await mentorTasks(root);
  const rows=checked(await db.rpc("mentor_student_summary"));
  if(!rows.length)root.append(node("p","No students assigned. Administrators can assign students in the admin dashboard."));
  else table(root,["Student","Skills","Problems solved","Quizzes","Last progress update"],rows.map(r=>[r.student,r.skills,r.completed,r.attempts,r.updated_at?new Date(r.updated_at).toLocaleString():"—"]));
}
async function controls(root){
  root.append(node("h2","Mentor assignments and moderation history"));
  const [users,assignments,history]=await Promise.all([
    db.rpc("admin_list_users"),db.from("mentor_assignments").select("*"),
    db.from("placement_audit").select("*").order("id",{ascending:false}).limit(100)
  ]).then(results=>results.map(checked));
  const emails=new Map(users.map(u=>[u.user_id,u.user_email]));
  const form=node("div",null,"tool-row");
  const student=field(form,"Student","select"),mentor=field(form,"Mentor","select");
  for(const person of users.filter(u=>u.is_enabled)){
    for(const select of [student,mentor])select.append(new Option(person.user_email,person.user_id));
  }
  form.append(action("Assign or replace mentor",async()=>{
    if(!student.value||student.value===mentor.value)throw Error("Choose two different accounts.");
    checked(await db.from("mentor_assignments").upsert({student_id:student.value,mentor_id:mentor.value}));
    mount();
  }));
  root.append(form);
  for(const row of assignments){
    const card=node("article");
    card.append(node("p",emails.get(row.student_id)+" · Mentor "+emails.get(row.mentor_id)),
      action("Unassign",async()=>{checked(await db.from("mentor_assignments").delete().eq("student_id",row.student_id));mount();}));
    root.append(card);
  }
  const moderation=node("details");
  moderation.append(node("summary","Moderate forum posts and replies"));
  root.append(moderation);
  moderation.ontoggle=async()=>{
    if(!moderation.open||moderation.children.length>1)return;
    const posts=await db.from("placement_forum").select("id,parent_id,body,created_at").order("created_at",{ascending:false}).limit(100);
    if(posts.error){moderation.append(node("p",posts.error.message));return;}
    if(!posts.data.length)moderation.append(node("p","No posts yet."));
    for(const post of posts.data){
      const article=node("article");
      article.append(node("p",post.body),action(post.parent_id?"Remove reply":"Remove thread",async()=>{
        if(!confirm(post.parent_id?"Remove this reply?":"Remove this thread and all its replies?"))return;
        checked(await db.rpc("admin_remove_forum_post",{p_id:post.id}));mount();
      }));
      moderation.append(article);
    }
  };
  root.append(node("h3","Latest 100 moderation actions"));
  table(root,["When","Admin","Action","Target"],history.map(item=>[new Date(item.created_at).toLocaleString(),emails.get(item.actor)||"System",item.event,emails.get(item.target)||item.target]));
}
async function studyPlan(root){
  const goal=field(root,"Target role or upcoming topic");
  const minutes=field(root,"Minutes per day","number");minutes.value=60;minutes.min=15;minutes.max=480;
  const status=node("p");
  const output=node("p",state.weeklyAIPlan||"");
  root.append(action("Generate a seven-day plan",async()=>{
    if(!minutes.value||!minutes.reportValidity())throw Error("Choose 15 to 480 minutes per day.");
    const scores=(state.readinessAttempts||[]).slice(-12).map(a=>[a.trackId,a.score]);
    const rounds=Object.values(state.driveRounds||{}).filter(r=>r.date>=day()).map(r=>[r.type,r.date]);
    const prompt="Create a seven-day study plan beginning "+day()+" for "+(goal.value||"placement interviews")+
      ". Use "+minutes.value+" minutes per day. Include specific daily tasks, time blocks, revision and a mock. Prioritize low scores and upcoming dates. Scores: "+
      JSON.stringify(scores)+". Scheduled rounds: "+JSON.stringify(rounds)+". Missed questions: "+JSON.stringify(Object.values(state.readinessMistakes||{}).slice(0,5).map(m=>m.question));
    const plan=await generateLocal(prompt,status);
    if(!root.isConnected)return;
    state.weeklyAIPlan=plan;save();output.textContent=plan;
  }),action("Ollama setup",()=>navigate("Local AI Assistant")),status,output);
}
function questions(root){
  const frame=node("iframe");frame.src="questions.html";frame.title="Company question bank";
  frame.style.cssText="width:100%;height:72vh;border:0";
  root.append(frame);
}
function install(root){
  const note=node("p");
  const button=action("Install FDE Mission",async()=>{
    if(!window.missionInstall)return;
    const prompt=window.missionInstall;window.missionInstall=null;
    await prompt.prompt();const choice=await prompt.userChoice;
    note.textContent=choice.outcome==="accepted"?"Installation requested.":"Use your browser menu to install later.";
    button.hidden=true;
  });
  const update=()=>{
    button.hidden=!window.missionInstall;
    note.textContent=matchMedia("(display-mode: standalone)").matches?"Running as an installed app.":"Use the install button if available, or choose Install app / Add to Home Screen in your browser menu.";
  };
  update();
  window.addEventListener("mission-install-ready",update,{once:true});
  const offline=node("p","Checking offline resources…");
  const bank=node("a","Open offline question bank");bank.href="./questions.html";
  root.append(note,button,offline,bank);
  if("caches" in window&&"serviceWorker" in navigator){
    navigator.serviceWorker.ready.then(()=>caches.match("./questions.html")).then(hit=>{
      offline.textContent=hit?"Question bank saved for offline study. Account features require a connection.":"Reopen this page online to save offline resources.";
    });
  }else offline.textContent="This browser does not support offline storage.";
}
async function attendance(root){
  const records=checked(await db.rpc("placement_attendance"));
  const days=new Set(records.map(row=>row.attendance_day));
  root.append(node("h3","Sign-in attendance · "+days.size+" days"),node("p","One entry per student per day, based on site sign-ins in India time."));
  const search=field(root,"Filter by date or student","search");
  const results=node("section");
  function draw(){
    results.replaceChildren();
    const rows=records.filter(r=>(r.student+" "+r.attendance_day).toLowerCase().includes(search.value.toLowerCase()));
    table(results,["Student","Date"],rows.map(row=>[row.student,row.attendance_day]));
  }
  search.oninput=draw;root.append(results);draw();
}
async function mentorTasks(root){
  const students=checked(await db.rpc("assigned_students"));
  const notes=checked(await db.from("mentor_notes").select("*").order("due_on"));
  root.append(node("h3","Feedback and assigned tasks"));
  if(students.length){
    const student=field(root,"Assigned student","select");
    students.forEach(row=>student.append(new Option(row.label,row.id)));
    const feedback=field(root,"Feedback","textarea"),task=field(root,"Next task"),due=field(root,"Due date","date");
    due.min=day();
    root.append(action("Send feedback and assign task",async()=>{
      if(!task.value.trim()||!feedback.value.trim()||!due.value||!due.checkValidity())throw Error("Add feedback, a task and a valid due date.");
      checked(await db.from("mentor_notes").insert({student_id:student.value,feedback:feedback.value.trim(),task:task.value.trim(),due_on:due.value}));
      mount();
    }));
  }
  if(!notes.length)root.append(node("p","No feedback yet."));
  for(const note of notes){
    const card=node("article");
    const mine=note.student_id===account;
    const label=mine?"My task":students.find(s=>s.id===note.student_id)?.label;
    card.append(node("strong",label+" · "+note.due_on+" · "+(note.done?"Completed":"Pending")),node("p",note.feedback),node("p",note.task));
    if(mine)card.append(action(note.done?"Reopen task":"Mark done",async()=>{
      checked(await db.from("mentor_notes").update({done:!note.done}).eq("id",note.id));mount();
    }));
    root.append(card);
  }
}
async function groups(root){
  root.append(action("Start a study room",()=>navigate("Study Rooms")));
  root.append(action("Open group chat",()=>navigate("Group Chat")));
  const groups=checked(await db.from("study_circles").select("*").order("name"));
  const joined=checked(await db.from("circle_members").select("circle_id"));
  const links=checked(await db.from("circle_links").select("*"));
  const name=field(root,"New study group");
  root.append(node("p","Any signed-in student can join. Members can share HTTPS resource links."),action("Create and join",async()=>{
    const group=checked(await db.from("study_circles").insert({name:name.value.trim()}).select("id").single());
    checked(await db.from("circle_members").insert({circle_id:group.id}));mount();
  }));
  for(const group of groups){
    const card=node("article");
    const member=joined.some(m=>m.circle_id===group.id);
    card.append(node("h3",group.name),action(member?"Leave":"Join",async()=>{
      const memberships=db.from("circle_members");
      checked(await (member?memberships.delete().eq("circle_id",group.id):memberships.insert({circle_id:group.id})));mount();
    }));
    if(member){
      for(const item of links.filter(l=>l.circle_id===group.id)){
        const link=node("a",item.title);link.href=item.url;
        if(link.protocol!=="https:")continue;
        link.target="_blank";link.rel="noopener noreferrer";
        card.append(node("br"),link);
      }
      const title=field(card,"Resource title"),url=field(card,"HTTPS link","url");
      card.append(action("Share resource",async()=>{
        const address=new URL(url.value);
        if(address.protocol!=="https:"||!title.value.trim())throw Error("Enter a title and an HTTPS address.");
        checked(await db.from("circle_links").insert({circle_id:group.id,title:title.value.trim(),url:address.href}));mount();
      }));
    }
    root.append(card);
  }
}

async function contests(root){
  root.append(node("h3","Live coding contests"));
  if(admin){
    const title=field(root,"Contest title"),problem=field(root,"Exercise","select",exercises.slice(0,3).map(item=>item[0]));
    const start=field(root,"Start in local time","datetime-local"),duration=field(root,"Duration in minutes","number");
    duration.value=30;duration.min=1;duration.max=240;
    root.append(action("Schedule contest",async()=>{
      const time=Date.parse(start.value);
      if(!title.value.trim()||!Number.isFinite(time)||!duration.value||!duration.checkValidity())throw Error("Check title, start and duration.");
      checked(await db.from("live_challenges").insert({title:title.value.trim(),exercise:problem.selectedIndex,starts_at:new Date(time).toISOString(),ends_at:new Date(time+60000*Number(duration.value)).toISOString()}));mount();
    }));
  }
  const rows=checked(await db.from("live_challenges").select("*").order("starts_at",{ascending:false}).limit(30));
  if(!rows.length)root.append(node("p","No contests scheduled yet."));
  for(const contest of rows){
    const card=node("article"),clock=node("p"),panel=node("section"),board=node("section");
    const start=Date.parse(contest.starts_at),end=Date.parse(contest.ends_at);
    const [prompt,tests]=exercises[contest.exercise];
    card.append(node("h3",contest.title),node("p",new Date(start).toLocaleString()+" · "+prompt),clock,panel,board);
    root.append(card);
    async function rankings(){
      const result=await db.from("challenge_entries").select("nickname,score,submitted_at").eq("challenge_id",contest.id).order("score",{ascending:false}).order("submitted_at");
      board.replaceChildren();
      if(result.error){board.textContent=result.error.message;return;}
      table(board,["Rank","Nickname","Checks passed"],result.data.map((row,i)=>[i+1,row.nickname,row.score+"/3"]));
    }
    let started=false;
    function tick(){
      const now=Date.now();
      if(now>=end){panel.hidden=true;clock.textContent="Contest ended";return false;}
      clock.textContent=(now<start?"Starts in ":"Remaining ")+Math.ceil(((now<start?start:end)-now)/1000)+" seconds";
      if(now>=start&&!started&&!admin){
        started=true;
        panel.append(node("p","One submission. Rankings use returned values, then submission time. Your nickname and score are visible to participants."));
        const alias=field(panel,"Nickname"),editor=field(panel,"JavaScript","textarea");
        alias.maxLength=32;editor.value="function solve(input) {\n  return input;\n}";
        panel.append(action("Submit solution",async()=>{
          if(alias.value.trim().length<2)throw Error("Use at least two characters.");
          const outputs=await runExercise(editor.value,tests.map(test=>test[0]));
          const points=checked(await db.rpc("submit_live_challenge",{p_id:contest.id,p_name:alias.value,p_results:outputs}));
          panel.replaceChildren(node("p","Submitted · "+points+"/3 checks passed"));await rankings();
        }));
      }
      return true;
    }
    rankings();
    if(tick()){
      let last=Date.now();
      const timer=setInterval(()=>{
        if(!card.isConnected){clearInterval(timer);return;}
        const active=tick();
        if(!active||Date.now()-last>=15000){last=Date.now();rankings();}
        if(!active)clearInterval(timer);
      },1000);
    }
  }
}
function pipeline(root){
  const stages=["Saved","Applied","Assessment","Interview","Offer","Rejected"];
  const board=node("div",null,"job-board");
  root.append(action("Add or edit applications",()=>navigate("Application Tracker")),board);
  const jobs=state.jobs||[];
  function move(index,status){
    if(!Number.isInteger(index)||!jobs[index])return;
    jobs[index].status=status;save();mount();
  }
  for(const stage of [...new Set([...stages,...jobs.map(j=>j.status||"Saved")])]){
    const column=node("section");
    const cards=jobs.map((job,index)=>({job,index})).filter(({job})=>(job.status||"Saved")===stage);
    column.append(node("h3",stage+" · "+cards.length));
    column.ondragover=event=>event.preventDefault();
    column.ondrop=event=>{
      event.preventDefault();
      const id=event.dataTransfer.getData("application/x-fde-job");
      if(id)move(Number(id),stage);
    };
    for(const {job,index} of cards){
      const card=node("article");
      card.draggable=true;card.ondragstart=e=>e.dataTransfer.setData("application/x-fde-job",String(index));
      card.append(node("strong",job.company),node("p",job.role));
      const select=field(card,"Move to","select",[...new Set([stage,...stages])]);
      select.onchange=()=>move(index,select.value);
      column.append(card);
    }
    board.append(column);
  }
}
function performanceView(root){
  root.append(action("Monthly comparison",()=>navigate("Monthly Comparison")));
  const recent=new Set(),prior=new Set();
  for(let i=0;i<14;i++){
    const date=new Date();date.setDate(date.getDate()-i);(i<7?recent:prior).add(day(date));
  }
  const activity=state.codingActivity||{};
  const metrics=[
    ["Problems practiced across days",days=>[...days].reduce((n,key)=>n+(activity[key]?.length||0),0)],
    ["Daily challenges",days=>[...days].filter(key=>state.challengeDays?.[key]).length],
    ["Timed mocks",days=>(state.codingMock?.history||[]).filter(item=>days.has(day(new Date(item.finishedAt)))).length],
    ["AI interview reports",days=>(state.interviewReports||[]).filter(item=>days.has(item.date)).length]
  ];
  root.append(node("p","Last seven days including today compared with the preceding seven. Counts use saved practice history."));
  for(const [title,count] of metrics){
    const current=count(recent),previous=count(prior);
    const card=node("article");card.append(node("strong",title));
    for(const [label,value] of [["Current",current],["Previous",previous]]){
      const meter=node("progress");meter.max=Math.max(1,current,previous);meter.value=value;
      meter.setAttribute("aria-label",label+" "+title);
      card.append(node("p",label+" · "+value),meter);
    }
    root.append(card);
  }
  root.append(action("Weekly printable report",()=>navigate("Weekly Progress")));
}
function reports(root){
  const history=state.interviewReports||[];
  root.append(action("Start AI interview",()=>navigate("AI Interview Simulator")));
  if(!history.length)root.append(node("p","Request feedback in the AI Interview Simulator to save your first report."));
  for(const item of history){
    const card=node("article");
    card.append(node("h3",item.date+" · "+item.round),node("p",item.question),node("p",item.feedback));
    root.append(card);
  }
}
async function advancedSearch(root){
  const input=field(root,"Search courses, materials, companies and questions","search");
  const results=node("div");root.append(results);
  const records=[...courseData,...(state.customCourses||[])].map(c=>["Course",c.name,c.note||"","Courses"]);
  for(const name of ["TCS","Amazon","Microsoft","Infosys"])records.push(["Company",name,"","Company Prep"]);
  function draw(){
    results.replaceChildren();
    const query=input.value.trim().toLowerCase();
    if(!query)return;
    const matches=records.filter(row=>row.join(" ").toLowerCase().includes(query));
    results.append(node("p",matches.length+" results"));
    for(const [kind,title,description,target] of matches.slice(0,80)){
      const card=node("article");
      card.append(node("strong",kind+" · "+title),node("p",description),action("Open "+target,()=>navigate(target)));
      results.append(card);
    }
  }
  input.oninput=draw;
  const sources=await Promise.allSettled([
    db.from("study_materials").select("title,subject"),
    db.from("placement_drives").select("company,role").eq("published",true),
    fetch("questions.html").then(response=>response.text())
  ]);
  for(const [index,result] of sources.entries()){
    if(result.status==="rejected"||result.value.error){root.append(node("p",["Materials","Drives","Questions"][index]+" unavailable."));continue;}
    if(index===0)for(const row of result.value.data)records.push(["Material",row.title,row.subject,"Study Materials"]);
    if(index===1)for(const row of result.value.data)records.push(["Company",row.company,row.role,"Placement Drives"]);
    if(index===2){
      const doc=new DOMParser().parseFromString(result.value,"text/html");
      for(const item of doc.querySelectorAll("details"))records.push(["Question",item.closest("section").querySelector("h2").textContent,item.querySelector("summary").textContent,"Company Questions"]);
    }
  }
  draw();
}
function appearance(root){
  const palette=field(root,"Theme","select",["Light","Dark","Ocean","Plum"]);
  const font=field(root,"Font","select",["System","Arial","Georgia","Verdana"]);
  const size=field(root,"Text size","select",["Standard","Large","Extra large"]);
  palette.value=state.theme==="dark"?(state.palette||"Dark"):"Light";
  font.value=state.displayFont||"System";size.value=state.displaySize||"Standard";
  root.append(action("Apply appearance",()=>{
    state.theme=palette.value==="Light"?"light":"dark";
    state.palette=palette.value;state.displayFont=font.value;state.displaySize=size.value;
    applyTheme();save();
  }));
}

async function careerAdvisor(root){
  const profile=checked(await db.from("student_profiles").select("skills,education").maybeSingle());
  const skills=field(root,"Your skills","textarea");skills.value=profile?.skills||"";
  const interests=field(root,"What do you enjoy building or solving?","textarea");
  const status=node("p"),result=node("p");
  root.append(action("Explore career paths",async()=>{
    if(!skills.value.trim()||!interests.value.trim())throw Error("Enter your skills and interests.");
    result.textContent=await generateLocal("Act as a career counselor. Suggest three suitable early-career paths. For each give reasons, missing skills, one portfolio project and a first-week plan. Skills: "+skills.value+" Interests: "+interests.value+" Education: "+(profile?.education||""),status);
  }),action("Ollama setup",()=>navigate("Local AI Assistant")),status,result);
}
async function skillGap(root){
  const profile=checked(await db.from("student_profiles").select("skills").maybeSingle());
  const targets={
    "Java backend":"Java, Spring Boot, SQL, REST, Git, Docker",
    "MERN developer":"MongoDB, Express, React, Node.js, JavaScript, Git",
    "AI engineer":"Python, SQL, Machine Learning, PyTorch, Git, Docker",
    "Forward deployed engineer":"Python, SQL, REST, System design, Docker, Communication",
    "Custom role":""
  };
  const role=field(root,"Target role","select",Object.keys(targets));
  const have=field(root,"Current skills, comma separated","textarea");
  have.value=profile?.skills||"";
  const need=field(root,"Required skills, comma separated","textarea");
  const result=node("section");
  const split=text=>text.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean);
  const normalize=text=>text.toLowerCase().replace(/[.\s-]/g,"");
  function compare(){
    const known=new Set(split(have.value).map(normalize));
    const required=[...new Map(split(need.value).map(s=>[normalize(s),s])).values()];
    const gaps=required.filter(term=>!known.has(normalize(term)));
    result.replaceChildren(node("h3",(required.length-gaps.length)+" / "+required.length+" skills matched"));
    if(gaps.length)result.append(node("p","Practice next · "+gaps.join(", ")),action("Open study planner",()=>navigate("AI Study Planner")));
    else if(required.length)result.append(node("p","All listed skills matched. Add evidence to your resume."));
  }
  role.onchange=()=>{need.value=targets[role.value];compare();};
  have.oninput=need.oninput=compare;root.append(result);role.onchange();
}
function focusTimer(root){
  const owner=account,key="fde.focus."+owner;
  let data=JSON.parse(localStorage.getItem(key)||"null")||{mode:"Focus",seconds:1500,days:{}};
  const clock=node("h2"),summary=node("p"),notice=node("p");
  function store(){localStorage.setItem(key,JSON.stringify(data));}
  function tick(){
    if(data.end){
      data.seconds=Math.max(0,Math.ceil((data.end-Date.now())/1000));
      if(!data.seconds){
        if(data.mode==="Focus"){
          const date=day(new Date(data.end));
          data.days[date]=(data.days[date]||0)+25;
          data.mode="Break";data.seconds=300;
        }else{data.mode="Focus";data.seconds=1500;}
        delete data.end;store();notice.textContent="Session complete. Start your "+data.mode.toLowerCase()+" when ready.";
      }
    }
    clock.textContent=data.mode+" · "+Math.floor(data.seconds/60)+":"+String(data.seconds%60).padStart(2,"0");
    toggle.textContent=data.end?"Pause":"Start";
    const minutes=data.days[day()]||0;
    summary.textContent="Today · "+Math.floor(minutes/60)+" h "+minutes%60+" min of completed focus time on this device.";
  }
  const toggle=action("Start",()=>{
    tick();
    if(data.end)delete data.end;else data.end=Date.now()+1000*data.seconds;
    notice.textContent="";store();tick();
  });
  root.append(node("p","25 minutes of focus followed by a 5-minute break."),clock,toggle,action("Reset current session",()=>{
    delete data.end;data.seconds=data.mode==="Focus"?1500:300;store();tick();
  }),notice,summary);
  tick();
  const timer=setInterval(()=>{
    if(!root.isConnected||account!==owner){clearInterval(timer);return;}
    data=JSON.parse(localStorage.getItem(key)||"null")||data;tick();
  },500);
}
function readinessEstimate(root){
  const scores=(state.readinessAttempts||[]).slice(-5).map(a=>Number(a.score)).filter(n=>n>=0&&n<=100);
  const solved=Math.min(14,Object.values(state.codingPractice||{}).filter(v=>v===true).length);
  const drills=(state.codingMock?.history||[]).slice(-5);
  const average=values=>values.reduce((a,b)=>a+b,0)/values.length;
  const factors=[
    ["Readiness quizzes",scores.length?average(scores):null,40,"Placement Readiness"],
    ["Coding library",100*solved/14,30,"Daily Practice"],
    ["Timed mock completion",drills.length?average(drills.map(d=>100*d.solved/3)):null,30,"Timed Coding Mock"]
  ];
  const total=factors.reduce((sum,[,score,weight])=>sum+(score||0)*weight/100,0);
  const ready=scores.length&&drills.length;
  root.append(node("h3",ready?"Practice readiness · "+Math.round(total)+"/100":"Complete a readiness quiz and a timed coding mock to unlock your estimate."),
    node("p","This practice score uses your latest five attempts per assessment type and the 14-problem library. It does not predict the probability of a job offer."));
  for(const [label,score,weight,pageName] of factors){
    const card=node("article");
    card.append(node("strong",label+" · "+weight+"% weight"),node("p",score===null?"Waiting for an attempt":Math.round(score)+"%"),action(pageName,()=>navigate(pageName)));
    root.append(card);
  }
}
async function compareCompanies(root){
  const drives=checked(await db.from("placement_drives").select("*").eq("published",true).order("company"));
  if(!drives.length){root.append(node("p","No published drives yet."));return;}
  const picks=node("div",null,"tool-row"),output=node("section");
  const choices=drives.map((drive,i)=>{
    const input=field(picks,drive.company+" · "+drive.role,"checkbox");
    input.checked=i<2;input.onchange=draw;return input;
  });
  function draw(){
    output.replaceChildren();
    const selected=drives.filter((_,i)=>choices[i].checked);
    table(output,["Company","Role","Salary","Eligibility","Selection rounds","Deadline"],selected.map(d=>[
      d.company,d.role,d.salary_range||"Unlisted",[d.eligibility,d.branches,d.graduation_year,d.minimum_cgpa!=null?"CGPA ≥ "+d.minimum_cgpa:""].filter(Boolean).join(" · "),d.selection_rounds||"Unlisted",d.deadline
    ]));
  }
  root.append(picks,output);draw();
}
async function notebook(root){
  const items=checked(await db.from("study_notebook").select("*").order("pinned",{ascending:false}).order("updated_at",{ascending:false}));
  const subject=field(root,"Subject"),body=field(root,"Note","textarea");
  let editing=null;
  const submit=action("Save note",async()=>{
    if(!body.value.trim()||!subject.value.trim())throw Error("Enter a subject and note.");
    const values={subject:subject.value.trim(),body:body.value.trim(),updated_at:new Date().toISOString()};
    const query=db.from("study_notebook");
    checked(await (editing?query.update(values).eq("id",editing):query.insert(values)));mount();
  });
  root.append(submit,action("Clear editor",()=>{editing=null;subject.value=body.value="";submit.textContent="Save note";}));
  const search=field(root,"Search subject or text","search"),list=node("section");root.append(list);
  function draw(){
    list.replaceChildren();
    for(const item of items.filter(n=>(n.subject+" "+n.body).toLowerCase().includes(search.value.toLowerCase()))){
      const row=node("article");
      row.append(node("h3",item.subject),node("p",item.body),action("Edit",()=>{
        editing=item.id;subject.value=item.subject;body.value=item.body;submit.textContent="Update note";subject.focus();
      }),action(item.pinned?"Unpin":"Pin",async()=>{
        checked(await db.from("study_notebook").update({pinned:!item.pinned}).eq("id",item.id));item.pinned=!item.pinned;
        items.sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.updated_at.localeCompare(a.updated_at));draw();
      }),action("Delete",async()=>{
        if(confirm("Delete this note?")){checked(await db.from("study_notebook").delete().eq("id",item.id));mount();}
      }));
      list.append(row);
    }
  }
  search.oninput=draw;draw();
}
async function chat(root){
  const joined=checked(await db.from("circle_members").select("circle_id"));
  const groups=checked(await db.from("study_circles").select("*")).filter(g=>joined.some(m=>m.circle_id===g.id));
  if(!groups.length){root.append(action("Join a study group",()=>navigate("Study Groups")));return;}
  const choose=field(root,"Study group","select");
  groups.forEach(g=>choose.append(new Option(g.name,g.id)));
  const list=node("section"),status=node("p");
  list.style.cssText="max-height:380px;overflow:auto";
  root.append(status,list);
  const nick=field(root,"Chat nickname"),message=field(root,"Message","textarea");
  nick.maxLength=40;message.maxLength=1500;
  let channel,serial=0;
  async function refresh(){
    const current=++serial;
    const result=await db.from("circle_chat").select("nickname,body,sent_at").eq("circle_id",choose.value).order("sent_at",{ascending:false}).limit(80);
    if(current!==serial||!root.isConnected)return;
    if(result.error){status.textContent=result.error.message;return;}
    const bottom=list.scrollTop+list.clientHeight>=list.scrollHeight-20;
    list.replaceChildren();
    for(const row of result.data.reverse()){
      const entry=node("article");
      entry.append(node("strong",row.nickname+" · "+new Date(row.sent_at).toLocaleString()),node("p",row.body));list.append(entry);
    }
    if(bottom)list.scrollTop=list.scrollHeight;
  }
  function subscribe(){
    if(channel)db.removeChannel(channel);
    list.replaceChildren();status.textContent="Connecting…";
    const id=choose.value;
    channel=db.channel("study-"+id+"-"+crypto.randomUUID()).on("postgres_changes",
      {event:"INSERT",schema:"public",table:"circle_chat",filter:"circle_id=eq."+id},refresh)
      .subscribe(value=>{
        if(choose.value!==id)return;
        status.textContent=value==="SUBSCRIBED"?"Connected · Latest 80 messages":"Refreshing periodically";
        if(value==="SUBSCRIBED")refresh();
      });
    refresh();
  }
  choose.onchange=subscribe;subscribe();
  root.append(action("Send",async()=>{
    if(!nick.value.trim()||!message.value.trim())throw Error("Enter a nickname and message.");
    checked(await db.from("circle_chat").insert({circle_id:choose.value,nickname:nick.value.trim(),body:message.value.trim()}));
    message.value="";await refresh();list.scrollTop=list.scrollHeight;
  }));
  const timer=setInterval(()=>{
    if(!root.isConnected){clearInterval(timer);db.removeChannel(channel);}
    else refresh();
  },12000);
}
function shareLink(root,kind,id){
  const url=new URL("share.html",location.href);
  url.searchParams.set(kind,id);
  const link=node("a",kind==="certificate"?"View / print certificate":"View published portfolio");
  link.href=url.href;link.target="_blank";link.rel="noopener";
  root.append(link,action("Copy link",async button=>{
    await navigator.clipboard.writeText(url.href);button.textContent="Copied";
  }));
}
async function digitalCertificates(root){
  root.append(node("p","Pass all three checks in a live practice contest to earn a completion certificate. Anyone with the verification link can view the recipient, contest and issue date."));
  checked(await db.rpc("claim_practice_certificates"));
  const records=checked(await db.from("practice_certificates").select("*").order("issued_at",{ascending:false}));
  for(const record of records){
    const card=node("article");
    card.append(node("h3",record.title),node("p",record.recipient+" · "+record.id));
    shareLink(card,"certificate",record.id);root.append(card);
  }
  root.append(action("Open contests",()=>navigate("Live Contests")));
  const id=field(root,"Verify a certificate ID");
  root.append(action("Verify",()=>{
    if(!/^[0-9a-f-]{36}$/i.test(id.value.trim()))throw Error("Enter a certificate ID.");
    location.href="share.html?certificate="+encodeURIComponent(id.value.trim());
  }));
}
async function portfolio(root){
  const profile=checked(await db.from("student_profiles").select("*").maybeSingle())||{};
  const published=checked(await db.from("portfolio_pages").select("*").maybeSingle());
  root.append(node("p","Review the fields below. Publishing makes these details visible to anyone with your link."));
  if(published)shareLink(root,"portfolio",published.share_id);
  const fields={};
  for(const key of ["display_name","education","skills","projects","github","linkedin"]){
    const input=field(root,key.replace("_"," "),key==="projects"?"textarea":"text");
    input.value=published?.[key]??(key==="display_name"?profile.name:profile[key])??"";
    fields[key]=input;
  }
  root.append(action("Use saved resume projects",()=>{
    const version=JSON.parse(localStorage.getItem("fde27.resume.v1")||"{}");
    if(!version.projects)throw Error("Add projects to the General resume first.");
    fields.projects.value=version.projects;
  }),action(published?"Update public page":"Publish portfolio",async()=>{
    const values=Object.fromEntries(Object.entries(fields).map(([key,input])=>[key,input.value.trim()]));
    if(!values.display_name)throw Error("Add a display name.");
    for(const url of [values.github,values.linkedin])if(url&&new URL(url).protocol!=="https:")throw Error("Use HTTPS profile links.");
    checked(await db.from("portfolio_pages").upsert({...values,owner_id:account}));mount();
  }));
  if(published)root.append(action("Unpublish",async()=>{
    checked(await db.from("portfolio_pages").delete().eq("owner_id",account));mount();
  }));
}
function reportCenter(root){
  for(const [title,rpc] of [["Attendance","placement_attendance"],["Student performance","admin_user_progress_overview"],["Placement outcomes","admin_placement_outcomes"]]){
    root.append(action("Export "+title+" CSV",async()=>{
      const rows=checked(await db.rpc(rpc));
      if(!rows.length)throw Error("No records yet.");
      const columns=Object.keys(rows[0]);
      const quote=value=>{
        let text=String(value??"");
        if(/^\s*[=+@-]/.test(text))text="'"+text;
        return '"'+text.replaceAll('"','""')+'"';
      };
      const csv=[columns,...rows.map(row=>columns.map(key=>row[key]))].map(row=>row.map(quote).join(",")).join("\r\n");
      const a=node("a");a.href=URL.createObjectURL(new Blob(["\ufeff",csv],{type:"text/csv;charset=utf-8"}));
      a.download=rpc+"-"+day()+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }));
  }
}

function resumePicker(root,privateFields=false){
  const version=field(root,"Saved resume","select",["General","Java","MERN","AI"]);
  const text=field(root,"Review or edit the text used for this request","textarea");
  text.rows=9;
  function fill(){
    const key="fde27.resume.v1"+(version.value==="General"?"":"."+version.value);
    const draft=JSON.parse(localStorage.getItem(key)||"{}");
    const keys=["headline","summary","skills","projects","experience","education","certifications"];
    if(privateFields)keys.unshift("name","email","phone","location","links");
    text.value=keys.filter(key=>draft[key]).map(key=>key+" — "+draft[key]).join("\n");
  }
  version.onchange=fill;fill();
  return {version,text};
}
function writingAssistant(root,mode){
  const doubt=mode==="doubt";
  const resume=doubt?null:resumePicker(root);
  const company=doubt?null:field(root,"Target company");
  const topic=doubt?field(root,"Topic","select",["Coding","Aptitude","Computer science","System design"]):null;
  const query=field(root,doubt?"Your question or code":"Job description or target role","textarea");
  const status=node("p");
  const output=field(root,"Result","textarea");output.rows=12;
  const copy=action("Copy result",async button=>{
    await navigator.clipboard.writeText(output.value);
    button.textContent="Copied";
  });
  copy.hidden=true;
  root.append(action(doubt?"Explain":mode==="letter"?"Draft cover letter":"Generate interview questions",async()=>{
    if(!query.value.trim()||(!doubt&&(!resume.text.value.trim()||!company.value.trim())))throw Error(doubt?"Enter your question.":"Enter a company, role and resume text.");
    const instruction=mode==="letter"?"Draft a concise, tailored cover letter under 300 words. Use only facts in the resume. Never invent metrics or experience. Leave a placeholder for a missing name.":
      "Generate eight practice interview questions for the given role and company. Include technical, project and behavioral questions grounded in this resume, each with a short answer outline. Do not claim these are actual company questions.";
    const prompt=doubt?"Teach this "+topic.value+" question step by step. Explain assumptions, show a worked example and finish with a practice question.\n"+query.value:
      instruction+"\nCompany: "+company.value+"\nRole: "+query.value+"\nResume: "+resume.text.value;
    output.value=await generateLocal(prompt,status);copy.hidden=false;copy.textContent="Copy result";
  }),copy,action("Ollama setup",()=>navigate("Local AI Assistant")),status);
}
async function focusRoom(root){
  const memberships=checked(await db.from("circle_members").select("circle_id"));
  const groups=checked(await db.from("study_circles").select("*")).filter(group=>memberships.some(m=>m.circle_id===group.id));
  if(!groups.length){root.append(action("Join a study group",()=>navigate("Study Groups")));return;}
  const room=field(root,"Study room","select");
  groups.forEach(group=>room.append(new Option(group.name,group.id)));
  const goal=field(root,"Shared session goal"),duration=field(root,"Minutes (5–120)","number");
  goal.maxLength=200;duration.value=25;duration.min=5;duration.max=120;
  const info=node("h3"),clock=node("p");
  let current=null,request=0;
  const start=action("Start shared session",async()=>{
    if(!goal.value.trim()||!duration.value||!duration.checkValidity())throw Error("Enter a goal and a duration from 5 to 120 minutes.");
    checked(await db.rpc("begin_group_focus",{p_circle:room.value,p_goal:goal.value,p_minutes:Number(duration.value)}));
    await refresh();
  });
  root.append(start,info,clock,action("Group chat",()=>navigate("Group Chat")));
  function tick(){
    const seconds=current?Math.max(0,Math.ceil((Date.parse(current.started_at)+60000*current.minutes-Date.now())/1000)):0;
    start.disabled=seconds>0;
    info.textContent=current?current.goal:"No active session";
    clock.textContent=seconds?Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0")+" remaining":current?"Session complete":"";
  }
  async function refresh(){
    const serial=++request;
    const result=await db.from("group_focus_sessions").select("*").eq("circle_id",room.value).order("started_at",{ascending:false}).limit(1);
    if(serial!==request)return;
    if(result.error){current=null;info.textContent=result.error.message;clock.textContent="";return;}
    current=result.data[0];tick();
  }
  room.onchange=()=>{current=null;tick();refresh();};
  await refresh();
  let count=0;
  const timer=setInterval(()=>{
    if(!root.isConnected){clearInterval(timer);return;}
    if(current)tick();
    if(++count%5===0)refresh();
  },1000);
}
async function challengeRanks(root){
  root.append(node("p","10 points per completed challenge day. Rankings use synced progress for students who joined the leaderboard. Weeks begin Monday. Periods use India time."));
  const period=field(root,"Period","select",["This week","This month"]);
  const results=node("section");
  root.append(results,action("Manage nickname",()=>navigate("Student Leaderboard")),action("Daily challenge",()=>navigate("Daily Challenge")));
  async function draw(){
    const selected=period.selectedIndex;
    const result=await db.rpc("challenge_period_rankings",{p_period:selected?"month":"week"});
    if(selected!==period.selectedIndex)return;
    results.replaceChildren();
    if(result.error){results.textContent=result.error.message;return;}
    if(!result.data.length){results.textContent="No recorded challenge days in this period.";return;}
    let rank=0;
    table(results,["Rank","Nickname","Days","Points"],result.data.map((r,i)=>{
      if(i===0||result.data[i-1].points!==r.points)rank=i+1;
      return [rank,r.nickname,r.days_completed,r.points];
    }));
  }
  period.onchange=draw;await draw();
}
async function resumeReviews(root){
  const {version,text}=resumePicker(root,true);
  root.append(node("p","Submitting sends the text shown above, including any contact details, to your assigned mentor. You can remove details before submitting."));
  const result=node("p");
  root.append(action("Submit for review",async()=>{
    if(!text.value.trim())throw Error("Enter or select a resume first.");
    checked(await db.rpc("request_resume_review",{p_version:version.value,p_text:text.value.trim()}));
    result.textContent="Submitted for review.";await draw();
  }),result);
  const list=node("section");root.append(list);
  async function draw(){
    const rows=checked(await db.from("resume_submissions").select("*").order("submitted_at",{ascending:false}));
    list.replaceChildren(node("h3","Review history"));
    if(!rows.length)list.append(node("p","No submissions yet."));
    for(const row of rows){
      const mine=row.student_id===account;
      const entry=node("details");
      entry.append(node("summary",(mine?"Your submission":"Mentor review")+" · "+row.version_name+" · "+new Date(row.submitted_at).toLocaleString()+" · "+row.decision),node("p",row.resume_text));
      if(mine)entry.append(node("p",row.feedback||"Awaiting feedback"));
      else{
        const comment=field(entry,"Mentor feedback","textarea");comment.value=row.feedback||"";
        for(const decision of ["Approved","Changes requested"]){
          entry.append(action(decision==="Approved"?"Approve":"Request changes",async()=>{
            if(!comment.value.trim())throw Error("Enter feedback for the student.");
            checked(await db.from("resume_submissions").update({decision,feedback:comment.value.trim()}).eq("id",row.id).select("id").single());
            await draw();
          }));
        }
      }
      list.append(entry);
    }
  }
  await draw();
}
function monthlyPerformance(root){
  const now=new Date();
  const months=[0,1].map(offset=>new Date(now.getFullYear(),now.getMonth()-offset,1));
  const labels=months.map(date=>date.toLocaleDateString(undefined,{month:"long",year:"numeric"}));
  function summarize(month){
    const prefix=day(month).slice(0,7);
    const matches=date=>String(date).startsWith(prefix);
    const activity=Object.entries(state.codingActivity||{}).filter(([key])=>matches(key));
    const mocks=(state.codingMock?.history||[]).filter(item=>matches(day(new Date(item.finishedAt))));
    return [activity.length,activity.reduce((sum,[,values])=>sum+values.length,0),Object.keys(state.challengeDays||{}).filter(matches).length,mocks.length,mocks.reduce((sum,item)=>sum+Number(item.solved),0),(state.interviewReports||[]).filter(item=>matches(item.date)).length];
  }
  const [current,previous]=months.map(summarize);
  root.append(node("p","Current month to date compared with the previous calendar month. Mock and interview counts use retained history (20 mocks and 30 reports)."));
  table(root,["Activity",...labels,"Change"],["Coding days","Problems practiced across days","Daily challenges","Timed mocks","Mock problems solved","AI reports"].map((name,i)=>{
    const delta=current[i]-previous[i];
    return [name,current[i],previous[i],(delta>0?"+":"")+delta];
  }));
}
async function broadcastPanel(root){
  const users=checked(await db.rpc("admin_list_users"));
  const groups=checked(await db.from("study_circles").select("*"));
  const recipients=field(root,"Active students","select"),circles=field(root,"Study groups","select");
  recipients.multiple=circles.multiple=true;
  for(const user of users.filter(user=>user.is_enabled&&user.app_role==="student"))recipients.append(new Option(user.user_email,user.user_id));
  for(const group of groups)circles.append(new Option(group.name,group.id));
  const title=field(root,"Title"),message=field(root,"Message","textarea");
  title.maxLength=120;message.maxLength=2000;
  const status=node("p");
  const values=select=>Array.from(select.selectedOptions,option=>option.value);
  const names=select=>Array.from(select.selectedOptions,option=>option.textContent).join(", ");
  root.append(node("p","Use Ctrl or Command to select several recipients. Group members receive one copy even if selected twice."),action("Send in-app announcement",async()=>{
    const people=values(recipients),groups=values(circles);
    if(!people.length&&!groups.length)throw Error("Select at least one student or group.");
    if(!title.value.trim()||!message.value.trim())throw Error("Add a title and message.");
    if(!confirm("Send to "+[names(recipients),names(circles)].filter(Boolean).join(", ")+"?\n\n"+title.value+"\n"+message.value))return;
    const count=checked(await db.rpc("broadcast_to_students",{p_users:people,p_groups:groups,p_title:title.value.trim(),p_message:message.value.trim()}));
    status.textContent="Delivered to "+count+" accounts.";
    title.value=message.value="";recipients.selectedIndex=circles.selectedIndex=-1;
  }),status);
}
async function inbox(root){
  const panel=node("section");root.append(panel);
  const result=await db.from("student_broadcasts").select("*").order("created_at",{ascending:false}).limit(100);
  if(result.error){panel.textContent=result.error.message;return;}
  if(!result.data.length)return;
  panel.append(node("h3","Messages for you"));
  for(const item of result.data){
    const card=node("article");
    card.append(node("strong",item.title),node("p",item.message),node("small",new Date(item.created_at).toLocaleString()));
    if(!item.is_read)card.append(action("Mark read",async button=>{
      checked(await db.from("student_broadcasts").update({is_read:true}).eq("id",item.id));
      button.replaceWith(node("span"," Read"));
    }));
    panel.append(card);
  }
}
const widgetNames=["Overview","Progress totals","Drive deadlines","Mock interviews","Study plan","Roadmap","Recommended next"];
function dashboardLayout(){
  const view=document.getElementById("view");
  if(!view||page!=="Dashboard"||view.querySelector("#quick-access"))return;
  const widgets=Array.from(view.children).slice(0,widgetNames.length);
  const config=state.dashboardLayout||{};
  const order=[...new Set([...(config.order||[]),...widgetNames])].filter(name=>widgetNames.includes(name));
  const hidden=new Set(config.hidden||[]);
  const links=new Set((config.links||["Daily Practice","Placement Calendar","Notification Center"]).filter(name=>pages.includes(name)));
  const bar=node("section",null,"card placement-tools");bar.id="quick-access";
  const buttons=node("div",null,"tool-row");
  const edit=node("details");edit.append(node("summary","Customize dashboard"));
  const controls=node("div");
  const shortcut=field(edit,"Add quick link","select",pages.filter(name=>name!=="Dashboard"));
  function persist(){
    state.dashboardLayout={order,hidden:[...hidden],links:[...links]};save();
  }
  function draw(){
    controls.replaceChildren();buttons.replaceChildren();
    for(const name of links)buttons.append(action(name,()=>navigate(name)));
    for(const [i,name] of order.entries()){
      const widget=widgets[widgetNames.indexOf(name)];
      if(!widget)continue;
      widget.hidden=hidden.has(name);widget.style.display=widget.hidden?"none":"";
      view.append(widget);
      const row=node("div",null,"tool-row");
      const check=field(row,name,"checkbox");check.checked=!hidden.has(name);
      check.onchange=()=>{if(check.checked)hidden.delete(name);else hidden.add(name);persist();draw();};
      for(const offset of [-1,1]){
        const target=i+offset;
        const move=action(offset<0?"Move up":"Move down",()=>{
          [order[target],order[i]]=[order[i],order[target]];persist();draw();
        });
        move.disabled=target<0||target>=order.length;row.append(move);
      }
      controls.append(row);
    }
    for(const name of links)controls.append(action("Remove "+name,()=>{links.delete(name);persist();draw();}));
  }
  edit.append(action("Add shortcut",()=>{links.add(shortcut.value);persist();draw();}),controls,action("Restore defaults",()=>{state.dashboardLayout={};save();render();}));
  bar.append(buttons,edit);view.prepend(bar);draw();
}

const views={
  "AI Cover Letter":root=>writingAssistant(root,'letter'),
  "AI Doubt Solver":root=>writingAssistant(root,'doubt'),
  "Interview Questions":root=>writingAssistant(root,'questions'),
  "Study Rooms":focusRoom,
  "Challenge Rankings":challengeRanks,
  "Resume Review":resumeReviews,
  "Monthly Comparison":monthlyPerformance,
  "AI Career Counselor":careerAdvisor,
  "Skill Gap Analyzer":skillGap,
  "Pomodoro Timer":focusTimer,
  "Digital Certificates":digitalCertificates,
  "Group Chat":chat,
  "Placement Readiness Estimate":readinessEstimate,
  "Company Comparison":compareCompanies,
  "Personal Notes":notebook,
  "Public Portfolio":portfolio,
  "Interview Reports":reports,
  "Live Contests":contests,
  "Attendance":attendance,
  "My Performance":performanceView,
  "Application Pipeline":pipeline,
  "Study Groups":groups,
  "Advanced Search":advancedSearch,
  "Appearance":appearance,
  "Coding Playground":root=>playground(root),
  "Daily Challenge":root=>playground(root,true),
  "Company Questions":questions,
  "Achievements":achievements,
  "Student Profile":profile,
  "Mentor Dashboard":mentors,
  "AI Study Planner":studyPlan,
  "Install App":install,
  "AI Interview Simulator":simulator,
  "Student Leaderboard":leaderboard,
  "Coding Heatmap":heatmap,
  "Offer Tracker":offers,
  "Certificates":certificates,
  "Notification Center":root=>planner(root,false),
  "Discussion Forum":forum,
  "Learning Roadmap":root=>planner(root,true)
};
function mount(){
  if(!admin)dashboardLayout();
  const host=admin||document.getElementById("placement-tools");
  if(!host)return;
  const root=node("div");
  host.replaceChildren(root);
  const view=admin?analytics:views[page];
  root.append(node("h2",admin?"Placement analytics":page));
  if(view!==heatmap&&view!==simulator&&!account){
    root.append(node("p","Sign in to access this page."));return;
  }
  if(view!==simulator)root.append(action("Refresh",mount));
  if(admin){
    for(const [title,renderPanel] of [["Targeted announcements",broadcastPanel],["Admin Report Center",reportCenter],["Manage contests",contests],["Attendance records",attendance],["Mentors and moderation",controls]]){
      const panel=node("details");
      panel.append(node("summary",title));
      root.append(panel);
      panel.ontoggle=()=>{
        if(!panel.open||panel.dataset.loaded)return;
        panel.dataset.loaded="true";
        Promise.resolve(renderPanel(panel)).catch(error=>panel.append(node("p",error.message)));
      };
    }
  }
  Promise.resolve(view(root)).catch(error=>root.append(node("p",error.message)));
}
window.placementTools={mount,generate:generateLocal};
mount();
if(db)db.auth.onAuthStateChange((_event,session)=>{
  const id=session?.user?.id||null;
  if(account!==id){account=id;setTimeout(mount,0);}
});
