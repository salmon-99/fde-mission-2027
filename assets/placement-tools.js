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
    try{feedback.textContent=await generate("Act as an interviewer. Review accuracy, structure and clarity. Give one strength and one concrete improvement. Question: "+question.textContent+" Answer: "+answer.value);}
    finally{start.disabled=false;}
  });
  root.append(start,action("Local AI setup",()=>navigate("Local AI Assistant")),status,question,response);
  response.append(review,feedback);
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
const views={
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
    const panel=node("section");root.append(panel);
    controls(panel).catch(error=>panel.append(node("p",error.message)));
  }
  Promise.resolve(view(root)).catch(error=>root.append(node("p",error.message)));
}
window.placementTools={mount,generate:generateLocal};
mount();
if(db)db.auth.onAuthStateChange((_event,session)=>{
  const id=session?.user?.id||null;
  if(account!==id){account=id;setTimeout(mount,0);}
});
