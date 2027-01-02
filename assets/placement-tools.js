
import {interviewStudio} from "./interview-studio.js?v=portfolio1";
import {insightPages,academyPages} from "./feature-pages.js";
import {operations} from "./operations.js";
import {workshop,workshopPages,optionalPages} from "./workshop.js";


import {createClient} from "./supabase-client.js";

import {hiring} from "./hiring.js";
import {campusTools} from "./campus.js";
import {suite,guard,modules} from "./placement-suite.js";
import {mobile,launch,pages48,launchShell,strength} from "./launch.js?v=nav4";
let hiddenModules=[],stopGuard;
const config=window.FDE_SUPABASE;
const db=config?.url && config.publishableKey ? createClient(config.url,config.publishableKey) : null;
const admin=document.getElementById("placement-analytics");
import {careerRelease,maintenance} from "./career-release.js";
let account=null,stopWatch,stopMaintenance,stopFocus;
const hire=hiring(db);
const bands=["0–19","20–39","40–59","60–79","80–100"];
async function baselines(root){
 root.append(node("p","Use non-overlapping historical students scored before placement. Enter at least 20 per band. Saving replaces that band’s aggregate."));
 const band=field(root,"Readiness band","select",bands),period=field(root,"Graduating batches"),population=field(root,"Total students","number"),placed=field(root,"Students placed","number");
 const list=await db.from("hiring_history").select("*").order("band");
 table(root,["Readiness","Batches","Students","Placed"],checked(list).map(r=>[bands[r.band],r.period,r.population,r.placed]));
 root.append(action("Save historical figures",async()=>{
  if(!population.value||!placed.value||!period.value.trim())throw Error("Enter both counts and the period.");
  checked(await db.from("hiring_history").upsert({band:band.selectedIndex,period:period.value.trim(),population:Number(population.value),placed:Number(placed.value)}));
  root.replaceChildren();await baselines(root);
 }));
}
function roadmapForCompany(root){
 const company=field(root,"Company"),role=field(root,"Target role"),days=field(root,"Days","select",["7","14","30"]);
 const status=node("p"),output=node("pre");output.style.whiteSpace="pre-wrap";
 root.append(action("Build preparation roadmap",async()=>{
  if(!company.value.trim()||!role.value.trim())throw Error("Enter a company and role.");
  output.textContent=await generateLocal("Create a "+days.value+" day preparation roadmap for "+role.value+" at "+company.value+". Give a daily exercise, question and checkpoint. Identify assumptions. Do not claim knowledge of current hiring procedures. Practice completed: "+Object.values(state.codingPractice||{}).filter(x=>x===true).length+" problems.",status);
 }),status,output,action("Open company checklists",()=>navigate("Company Prep")));
}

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
  const button=node("button",tr(label));
  button.type="button";
  const error=node("span");
  error.setAttribute("role","alert");
  button.onclick=async()=>{
    button.disabled=true;button.setAttribute("aria-busy","true");error.textContent="";
    try{await run(button);}
    catch(e){reportError(e);error.textContent=e.message;button.after(error);}
    finally{button.disabled=false;button.removeAttribute("aria-busy");}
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
  const live=node("div"),stamp=node("small");root.append(stamp,live);
  async function refresh(){
    if(!root.isConnected)return;
    try{
      if(!document.hidden){
        const rows=checked(await db.rpc("practice_rankings"));
        live.replaceChildren();
        table(live,["Rank","Nickname","Solved","Quiz average","Points"],rows.map((r,i)=>[i+1,r.nickname,r.solved,r.quiz_average+"%",r.points]));
        stamp.textContent="Updated "+new Date().toLocaleTimeString()+" · refreshes every 30 seconds";
      }
    }catch(e){stamp.textContent="Standings unavailable. Retrying in 30 seconds. "+e.message}
    if(root.isConnected)setTimeout(refresh,30000)
  }
  await refresh();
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
async function certificates(root,vault=false){
  const bucket=db.storage.from(vault?"fde-vault":"fde-certificates");
  const owner=account;
  const file=field(root,"PDF, JPG or PNG · 10 MB maximum","file");
  file.accept=".pdf,.jpg,.jpeg,.png";
  const title=field(root,vault?"Document name (resume, marksheet or offer)":"Certificate name or category");title.maxLength=80;
  root.append(action(vault?"Upload document":"Upload certificate",async()=>{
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
      row.append(node("strong",title),action(tr("Download"),async()=>{
        const blob=checked(await bucket.download(path));
        const a=node("a");a.download=title;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      }),action(tr("Delete"),async()=>{if(confirm("Delete "+title+"?")){checked(await bucket.remove([path]));mount();}}));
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
  const booked=admin?{data:[]}:await db.from("hiring_rounds").select("starts,label,campus_applications!inner(student)").eq("campus_applications.student",account).eq("booked",true).eq("outcome","Pending").gte("starts",new Date().toISOString());
  for(const r of booked.data||[])upcoming.push({date:day(new Date(r.starts)),text:r.label+" · "+new Date(r.starts).toLocaleTimeString(),page:"Hiring Desk"});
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
    root.append(action("Daily Planner",()=>navigate("Daily Planner")));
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
        checked(await db.rpc("mark_announcement_read",{p_announcement_id:item.id}));updateShell();mount();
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
    let usedModel;
    const finish=window.fdeAI?.start(admin?"Admin":page);
    status.textContent="Waiting for local Ollama…";
    try{
      const base="http://127.0.0.1:11434/api/";
      const tags=await fetch(base+"tags",{signal:AbortSignal.timeout(8000)});
      if(!tags.ok)throw Error("Ollama model list returned HTTP "+tags.status);
      const models=(await tags.json()).models;
      const preferred=JSON.parse(localStorage.getItem("fde27_local_ai_prefs")||"{}").model;
      const model=preferred?models.find(m=>m.name===preferred)?.name:models[0]?.name;usedModel=model;
      if(preferred&&!model)throw Error("Saved model unavailable. Open AI Settings and select an installed model.");
      if(!model)throw Error("Install an Ollama model first.");
      const result=await fetch(base+"chat",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({model,stream:false,options:{temperature:window.fdeAI?.temperature()??0.5},messages:[{role:"user",content:prompt}]}),signal:AbortSignal.timeout(120000)});
      if(!result.ok)throw Error("Ollama generation returned HTTP "+result.status);
      const data=await result.json();
      if(!data.message?.content?.trim())throw Error(data.error||"Empty response");
      finish?.(data,model);return data.message.content;
    }catch(e){throw Error("Check the Local AI Assistant setup and start Ollama. "+e.message);}
    finally{finish?.(null,usedModel);status.textContent="";}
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
  const days={...state.recoveredDays,...state.challengeDays};
  if(!days[day(date)])date.setDate(date.getDate()-1);
  let count=0;
  while(days[day(date)]){count++;date.setDate(date.getDate()-1);}
  return count;
}

function playground(root,daily=false,recover=false){
  const today=day(),yesterday=new Date();yesterday.setDate(yesterday.getDate()-1);
  const key=recover?day(yesterday):today;
  const index=Math.floor(Date.parse(key)/86400000)%exercises.length;
  const select=field(root,"JavaScript exercise","select",exercises.map(item=>item[0]));
  if(daily){select.selectedIndex=index;select.disabled=true;}
  const points=node("p");
  function refresh(){
    const days=state.challengeDays||{};
    const reward=Object.keys(days).filter(key=>days[key]).reduce((sum,key)=>{
      const end=Date.parse(key);let n=0;
      while(Number.isFinite(end)&&days[new Date(end-n*86400000).toISOString().slice(0,10)])n++;
      return sum+(n&&n%7===0?50:0);
    },0);
    points.textContent=streak()+" day streak · "+(Object.keys(days).length*10+reward)+" challenge points · "+reward+" weekly bonus points"+(days[key]?" · Today completed":"");
  }
  if(daily){
    refresh();root.append(points);
    if(recover)root.append(node("p","Make up "+key+" · restores the streak without awarding points."),action("Back to today",mount));
    else if(state.challengeDays?.[today]&&!state.challengeDays?.[day(yesterday)]&&!state.recoveredDays?.[day(yesterday)]){
      root.append(action("Recover yesterday’s streak",()=>{root.replaceChildren();playground(root,true,true)}));
    }
  }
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
      if(daily&&day()===today){
        workshop({account}).record(exercises[select.selectedIndex][0],correct===tests.length);
        if(recover&&correct===tests.length&&state.challengeDays?.[today]){
          (state.recoveredDays||={})[key]=true;save();refresh();output.textContent+=" · Streak restored.";return
        }
      }
      if(daily&&!recover&&correct===tests.length&&day()===key){
        state.challengeDays||={};
        const first=!state.challengeDays[key];state.challengeDays[key]=true;save();refresh();
        if(first&&!state.challengeDays[day(yesterday)]&&!state.recoveredDays?.[day(yesterday)])root.append(action("Recover yesterday’s streak",()=>{root.replaceChildren();playground(root,true,true)}));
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
  root.append(action("Project evaluations",()=>navigate("Project Submissions")));
  root.append(action("Mentor appointments",()=>navigate("Mentor Appointments")));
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
// Keep both question tools mounted while switching tabs so drafts are retained.
function questionWorkspace(root,initial="Interview Questions"){
 const names=["Interview Questions","Company Questions"].filter(name=>!hiddenModules.includes(name));
 const tabs=node("div",null,"question-tabs");tabs.setAttribute("role","tablist");tabs.setAttribute("aria-label","Question tools");
 const panels=new Map(),buttons=new Map();
 function select(name,focus=false){
  for(const [key,panel] of panels){
   const active=key===name;panel.hidden=!active;
   const tab=buttons.get(key);tab.setAttribute("aria-selected",String(active));tab.tabIndex=active?0:-1;
   if(active&&!panel.dataset.loaded){
    panel.dataset.loaded="true";
    if(key==="Interview Questions")writingAssistant(panel,"questions");else questions(panel);
   }
  }
  if(focus)buttons.get(name)?.focus();
 }
 for(const name of names){
  const tab=node("button",tr(name));tab.type="button";tab.id="question-tab-"+names.indexOf(name);
  tab.setAttribute("role","tab");tab.setAttribute("aria-controls","question-panel-"+names.indexOf(name));
  const panel=node("section",null,"question-panel");panel.id="question-panel-"+names.indexOf(name);
  panel.setAttribute("role","tabpanel");panel.setAttribute("aria-labelledby",tab.id);
  tab.onclick=()=>select(name);
  tab.onkeydown=e=>{
   const i=names.indexOf(name);let next;
   if(e.key==="ArrowRight")next=(i+1)%names.length;
   else if(e.key==="ArrowLeft")next=(i+names.length-1)%names.length;
   else if(e.key==="Home")next=0;
   else if(e.key==="End")next=names.length-1;
   else return;
   e.preventDefault();select(names[next],true);
  };
  buttons.set(name,tab);panels.set(name,panel);tabs.append(tab);
 }
 root.append(tabs,...panels.values());
 if(names.length)select(names.includes(initial)?initial:names[0]);
}
function questions(root){
  const frame=node("iframe");frame.src="questions.html";frame.title="Company question bank";
  frame.style.cssText="width:100%;height:72vh;border:0";
  frame.addEventListener("load",()=>{
   const doc=frame.contentDocument;if(!doc?.body)return;
   const resize=()=>{if(frame.isConnected&&!frame.closest("[hidden]"))frame.style.height=Math.max(360,Math.ceil(doc.body.getBoundingClientRect().height)+2)+"px"};
   const observer=new ResizeObserver(resize);observer.observe(doc.body);resize();
  });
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
  const attendanceRoot=root;
  let records;
  if(admin)await (await import("./attendance.js?v=signin3")).register(root,db);
  else{
    records=await attendanceMonth(root);
    const history=node("details",null,"at-history");history.append(node("summary","Sign-in history"));root.append(history);
    const body=node("div");history.append(body);root=body;
  }
  if(admin)records=checked(await db.rpc("placement_attendance"));
  const count=node("h3");
  root.append(count,node("p","One entry per student per day, based on site sign-ins in India time."));
  const search=field(root,"Filter by date or student","search");
  const results=node("section");
  function draw(){
    results.replaceChildren();
    count.textContent="Sign-in attendance · "+new Set(records.map(row=>row.attendance_day)).size+" days";
    const rows=records.filter(r=>(r.student+" "+r.attendance_day).toLowerCase().includes(search.value.toLowerCase()));
    table(results,["Student","Date"],rows.map(row=>[row.student,row.attendance_day]));
  }
  if(!admin)attendanceRoot.addEventListener("attendance-refresh",draw);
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
  root.append(action("Study Challenges",()=>navigate("Study Challenges")));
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
  root.classList.add("performance-workspace");
  const header=node("header",null,"perf-header"),copy=node("div"),actions=node("div",null,"perf-actions");
  copy.append(node("span","LEARNING ANALYTICS","perf-kicker"),node("h2","Activity overview"),
    node("p","Compare your saved practice activity over the last seven days with the preceding seven."));
  actions.append(action("Performance Comparison",()=>navigate("Performance Comparison")),
    action("Monthly comparison",()=>navigate("Monthly Comparison")));
  header.append(copy,actions);root.append(header);
  const recent=new Set(),prior=new Set();
  for(let i=0;i<14;i++){
    const date=new Date();date.setDate(date.getDate()-i);(i<7?recent:prior).add(day(date));
  }
  const activity=state.codingActivity||{};
  const metrics=[
    ["Problems practiced",days=>[...days].reduce((n,key)=>n+(activity[key]?.length||0),0)],
    ["Daily challenges",days=>[...days].filter(key=>state.challengeDays?.[key]).length],
    ["Timed mocks",days=>(state.codingMock?.history||[]).filter(item=>days.has(day(new Date(item.finishedAt)))).length],
    ["AI interview reports",days=>(state.interviewReports||[]).filter(item=>days.has(item.date)).length]
  ];
  const legend=node("div",null,"perf-legend");
  legend.append(node("span","Last 7 days","perf-current-key"),node("span","Previous 7 days","perf-previous-key"));
  root.append(legend);
  const grid=node("div",null,"perf-grid");
  for(const [title,count] of metrics){
    const current=count(recent),previous=count(prior),change=current-previous,scale=Math.max(1,current,previous);
    const card=node("article",null,"perf-card"),top=node("div",null,"perf-card-top");
    top.append(node("h3",title),node("span",change>0?"+"+change:change===0?"No change":String(change),
      "perf-change "+(change>0?"up":change<0?"down":"flat")));
    const value=node("p",null,"perf-value");value.append(node("strong",current),node("span","in the last 7 days"));
    card.append(top,value);
    for(const [label,n,cls] of [["Last 7 days",current,"current"],["Previous 7 days",previous,"previous"]]){
      const row=node("div",null,"perf-bar-row"),caption=node("div",null,"perf-bar-label"),track=node("div",null,"perf-track");
      caption.append(node("span",label),node("strong",n));
      const bar=node("span",null,"perf-bar "+cls);bar.style.width=(100*n/scale)+"%";
      track.setAttribute("aria-hidden","true");track.append(bar);row.append(caption,track);card.append(row);
    }
    if(!current&&!previous)card.append(node("small","No saved activity in these periods.","perf-empty"));
    grid.append(card);
  }
  root.append(grid);
  const footer=node("div",null,"perf-footer");
  footer.append(node("p","Counts are based on saved practice history."),action("Weekly printable report",()=>navigate("Weekly Progress")));
  root.append(footer);
}
function reports(root){
  const history=state.interviewReports||[];
  if(history.length)root.append(action("Download interview reports",()=>{
    const blob=new Blob([history.map(r=>[r.date,r.round,r.question,r.feedback].join("\n")).join("\n\n")],{type:"text/plain;charset=utf-8"});
    const a=node("a");a.download="interview-reports.txt";a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }));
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
  import("./learning.js?v=portfolio1").then(async m=>{
    const courses=await m.catalogue({db});
    if(!root.isConnected)return;
    for(const c of courses)records.push(["Syllabus",c.title,c.units.join(" · "),"Courses",c.id]);
    draw()
  }).catch(reportError);
  for(const name of ["TCS","Amazon","Microsoft","Infosys"])records.push(["Company",name,"","Company Prep"]);
  function draw(){
    results.replaceChildren();
    const query=input.value.trim().toLowerCase();
    if(!query)return;
    const matches=records.filter(row=>row.join(" ").toLowerCase().includes(query));
    results.append(node("p",matches.length+" results"));
    for(const [kind,title,description,target,id] of matches.slice(0,80)){
      const card=node("article");
      card.append(node("strong",kind+" · "+title),node("p",description),action("Open "+target,()=>{if(id)window.fdeOpenCourse=id;navigate(target)}));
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
  const accent=field(root,"Dashboard accent","select",["Teal","Indigo","Forest","Copper"]);
  accent.value=state.dashboardAccent||"Teal";
  const font=field(root,"Font","select",["System","Arial","Georgia","Verdana"]);
  const size=field(root,"Text size","select",["Standard","Large","Extra large"]);
  palette.value=state.theme==="dark"?(state.palette||"Dark"):"Light";
  font.value=state.displayFont||"System";size.value=state.displaySize||"Standard";
  root.append(action("Apply appearance",()=>{
    state.theme=palette.value==="Light"?"light":"dark";
    document.documentElement.dataset.dashboardAccent=state.dashboardAccent=accent.value;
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
function readinessEstimate(root,withCoach=false){
  if(!withCoach)root.append(action("AI Placement Prediction",()=>navigate("AI Placement Prediction")));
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
  if(ready){
    const band=Math.min(4,Math.floor(Math.round(total)/20));
    const estimate=node("p","Checking historical outcomes…");root.append(estimate);
    db.from("hiring_history").select("*").eq("band",band).maybeSingle().then(({data:r,error})=>{
      estimate.textContent=error?"Historical outcomes unavailable.":r?"Historical placement estimate for readiness "+bands[band]+" · "+Math.round(100*r.placed/r.population)+"% ("+r.placed+" of "+r.population+" students, "+r.period+"). This group rate is not a personal forecast or a hiring criterion.":"No historical cohort yet for this readiness band.";
    });
  }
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
  if(state.githubDraft?.account===account)root.append(action("Load GitHub draft",()=>{
    fields.github.value=state.githubDraft.github;fields.projects.value=state.githubDraft.projects;
  }));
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
  const doubt=mode==="doubt",history=[];
  const transcript=node("div");transcript.setAttribute("role","log");
  if(doubt)root.append(transcript,action("Clear conversation",()=>{history.length=0;transcript.replaceChildren();output.value="";query.value="";copy.hidden=true}));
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
    const question=query.value;
    output.value=await generateLocal(doubt?"Earlier dialogue: "+JSON.stringify(history.slice(-4))+"\n"+prompt:prompt,status);
    if(doubt){
      history.push({question,answer:output.value});
      transcript.append(node("strong",question),node("p",output.value));query.value=""
    }
    copy.hidden=false;copy.textContent="Copy result";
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
async function inbox(root,old){
  const panel=node("section");panel.id="live-inbox";if(old)old.replaceWith(panel);else root.append(panel);
  const result=await db.from("student_broadcasts").select("*").order("created_at",{ascending:false}).limit(100);
  if(result.error){panel.textContent=result.error.message;return;}
  if(!result.data.length)return;
  panel.append(node("h3","Messages for you"));
  for(const item of result.data){
    const card=node("article");
    card.append(node("strong",item.title),node("p",item.message),node("small",new Date(item.created_at).toLocaleString()));
    if(!item.is_read)card.append(action("Mark read",async button=>{
      checked(await db.from("student_broadcasts").update({is_read:true}).eq("id",item.id));updateShell();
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
  const config=simple?(state.simpleDashboardLayout||{}):(state.dashboardLayout||{});
  const order=[...new Set([...(config.order||[]),...widgetNames])].filter(name=>widgetNames.includes(name));
  const hidden=new Set(config.hidden||[]);
  const links=new Set((config.links||(simple?["Courses","DSA tracker","Resume Builder","Placement Drives"]:["Learning Hub","Daily Practice","Placement Calendar","Notification Center"])).filter(name=>pages.includes(name)&&visiblePage(name)));
  const bar=node("section",null,"card placement-tools");bar.id="quick-access";
  const buttons=node("div",null,"tool-row");
  const edit=node("details");edit.append(node("summary",tr("Customize dashboard")));
  const controls=node("div");
  const shortcut=field(edit,"Add quick link","select",pages.filter(name=>name!=="Dashboard"&&visiblePage(name)));
  function persist(){
    state[simple?"simpleDashboardLayout":"dashboardLayout"]={order,hidden:[...hidden],links:[...links]};save();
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
      row.draggable=true;row.style.cursor="grab";
      row.ondragstart=e=>e.dataTransfer.setData("text/plain",name);
      row.ondragover=e=>e.preventDefault();
      row.ondrop=e=>{
        e.preventDefault();const src=order.indexOf(e.dataTransfer.getData("text/plain"));
        if(src>=0&&src!==i){order.splice(i,0,order.splice(src,1)[0]);persist();draw()}
      };
      controls.append(row);
    }
    for(const name of links)controls.append(action("Remove "+name,()=>{links.delete(name);persist();draw();}));
  }
  edit.append(action("Add shortcut",()=>{links.add(shortcut.value);persist();draw();}),controls,action("Restore defaults",()=>{state[simple?"simpleDashboardLayout":"dashboardLayout"]={};save();render();}));
  bar.append(buttons,edit);view.prepend(bar);draw();
  dashboardExtras(view);
}

async function careerPlan(root){
 const info=checked(await db.from("student_profiles").select("skills,education").maybeSingle());
 const target=field(root,"Target role"),skills=field(root,"Current skills","textarea");
 skills.value=info?.skills||"";
 const length=field(root,"Days","select",["30","60","90"]);
 const hours=field(root,"Hours per day","number");hours.min=1;hours.max=12;hours.value=2;
 const status=node("p"),result=node("p",state.careerPlan||"");
 root.append(action("Generate roadmap",async()=>{
   if(!target.value.trim()||!hours.checkValidity()||!hours.value)throw Error("Enter a target role and daily study time.");
   const plan=await generateLocal("Build a "+length.value+" day career roadmap in weekly blocks with milestones, projects and interview practice. Include the final partial week. Role: "+target.value+". Skills: "+skills.value+". Hours per day: "+hours.value,status);
   if(root.isConnected){state.careerPlan=plan;save();result.textContent=plan;}
 }),action("Ollama setup",()=>navigate("Local AI Assistant")),status,result);
}
function voiceInterview(root){
 const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
 const lang=field(root,"Interview language","select",["English","Hindi","Telugu","Gujarati"]);
 const round=field(root,"Interview round","select",["HR and behavioural","Technical"]);
 const role=field(root,"Role");role.value="Software engineer";
 const question=node("p"),status=node("p"),answer=field(root,"Answer transcript","textarea"),review=node("p");
 const locale=()=>["en-IN","hi-IN","te-IN","gu-IN"][lang.selectedIndex];
 const speak=text=>{
   if(!root.isConnected||!window.speechSynthesis)return;
   speechSynthesis.cancel();
   const speech=new SpeechSynthesisUtterance(text);speech.lang=locale();speechSynthesis.speak(speech);
 };
 const stop=()=>{window.speechSynthesis?.cancel();recognition?.abort();};
 const recognition=Recognition?new Recognition():null;
 if(recognition){
   recognition.onresult=e=>{answer.value+=" "+e.results[e.resultIndex][0].transcript;};
   recognition.onerror=e=>{status.textContent="Speech recognition: "+e.error;};
   recognition.onend=()=>{if(status.textContent==="Listening…")status.textContent="Check the transcript before submitting.";};
 }
 const observer=new MutationObserver(()=>{if(!root.isConnected){stop();observer.disconnect();}});
 observer.observe(document.getElementById("view"),{childList:true,subtree:true});
 root.append(action("Ask question",async()=>{
   stop();
   const prompt=await generateLocal("Ask one short "+round.value+" interview question in "+lang.value+" for "+role.value+". Give only the question.",status);
   question.textContent=prompt;review.textContent="";answer.value="";speak(prompt);
 }),question);
 if(recognition)root.append(action("Speak answer",()=>{
   window.speechSynthesis?.cancel();recognition.lang=locale();recognition.start();status.textContent="Listening…";
 }));
 else root.append(node("p","Speech recognition is unavailable. Type an answer or use a browser with speech recognition."));
 root.append(action("Stop audio",stop),action("Review answer",async()=>{
   if(!question.textContent||!answer.value.trim())throw Error("Generate a question and answer it first.");
   const result=await generateLocal("In "+lang.value+", score this practice answer out of 100 for accuracy, clarity and relevance. Give one strength and one concrete improvement. Question: "+question.textContent+" Answer: "+answer.value,status);
   if(!root.isConnected)return;
   review.textContent=result;speak(result);
   state.interviewReports=[{date:day(),round:"Voice · "+role.value,question:question.textContent,feedback:result},...(state.interviewReports||[])].slice(0,30);
   save();
 }),status,review,action("Open saved interview reports",()=>navigate("Interview Reports")));
}
async function digitalID(root){
 const profile=checked(await db.from("student_profiles").select("name,education").maybeSingle());
 if(!profile){root.append(action("Complete student profile",()=>navigate("Student Profile")));return;}
 const code="FDE-"+account.replaceAll("-","").slice(0,12).toUpperCase();
 const card=node("article",null,"mission-id");
 card.append(node("small","FDE MISSION 2027 · STUDENT"),node("h2",profile.name),node("p",profile.education),node("strong",code));
 root.append(card,node("p","This portal card encodes your member number only."));
 const QR=(await import("https://cdn.jsdelivr.net/npm/qrcode@1.5.4/+esm")).default;
 const canvas=node("canvas");await QR.toCanvas(canvas,code,{width:160,margin:2});card.append(canvas);
 root.append(action("Print / Save as PDF",()=>{
   const copy=card.cloneNode(true);copy.id="fde-resume-print";
   copy.querySelector("canvas").getContext("2d").drawImage(canvas,0,0);
   document.body.append(copy);window.addEventListener("afterprint",()=>copy.remove(),{once:true});window.print();
 }));
}
async function internships(root){
 const source=()=>db.from("internship_tracker");
 const company=field(root,"Company"),position=field(root,"Internship role"),stipend=field(root,"Monthly stipend (INR)","number"),deadline=field(root,"Deadline","date");
 stipend.min=0;stipend.step="0.01";
 root.append(action("Add internship",async()=>{
   if(!company.value.trim()||!position.value.trim()||!deadline.value||!stipend.checkValidity())throw Error("Check the company, role, deadline and stipend.");
   checked(await source().insert({company:company.value.trim(),position:position.value.trim(),stipend:stipend.value||null,deadline:deadline.value}));mount();
 }));
 for(const item of checked(await source().select("*").order("deadline"))){
   const row=node("article");
   row.append(node("h3",item.company+" · "+item.position),node("p","Deadline "+item.deadline+" · "+(item.stipend==null?"Stipend unknown":"₹"+item.stipend+"/month")));
   const stage=field(row,"Stage","select",["Interested","Applied","Interview","Selected","Declined"]);stage.value=item.stage;
   row.append(action("Save stage",async()=>{checked(await source().update({stage:stage.value}).eq("id",item.id));mount();}),
     action("Remove",async()=>{if(confirm("Remove internship?")){checked(await source().delete().eq("id",item.id));mount();}}));
   root.append(row);
 }
}
async function flashcards(root){
 const front=field(root,"Question"),back=field(root,"Answer","textarea");
 const source=()=>db.from("revision_cards");
 root.append(action("Add flashcard",async()=>{
   if(!front.value.trim()||!back.value.trim())throw Error("Enter both sides of the card.");
   checked(await source().insert({front:front.value.trim(),back:back.value.trim(),due_on:day()}));mount();
 }));
 const cards=checked(await source().select("*").order("due_on"));
 root.append(node("h3",cards.filter(c=>c.due_on<=day()).length+" due today or earlier"));
 for(const card of cards){
   const detail=node("details");
   detail.append(node("summary",card.due_on+" · "+card.front),node("p",card.back));
   for(const [title,gap] of [["Again",1],["Good",Math.max(2,card.gap_days*2)],["Easy",Math.max(4,card.gap_days*3)]]){
     const interval=Math.min(180,gap);
     detail.append(action(title+" · "+interval+"d",async()=>{
       const next=new Date();next.setDate(next.getDate()+interval);
       checked(await source().update({gap_days:interval,due_on:day(next)}).eq("id",card.id));mount();
     }));
   }
   detail.append(action("Delete",async()=>{if(confirm("Delete card?")){checked(await source().delete().eq("id",card.id));mount();}}));root.append(detail);
 }
}
async function appointments(root){
 const students=checked(await db.rpc("assigned_students"));
 if(students.length){
   const select=field(root,"Student","select"),time=field(root,"Offer a start time (local)","datetime-local");
   students.forEach(s=>select.append(new Option(s.label,s.id)));
   root.append(action("Offer appointment",async()=>{
     if(!time.value||Date.parse(time.value)<=Date.now())throw Error("Select a future time.");
     checked(await db.from("guidance_slots").insert({student_id:select.value,starts_at:new Date(time.value).toISOString()}));mount();
   }));
 }
 const slots=checked(await db.from("guidance_slots").select("*").order("starts_at"));
 if(!slots.length)root.append(node("p","No appointment times offered yet."));
 for(const slot of slots){
   const mine=slot.student_id===account,card=node("article");
   card.append(node("h3",new Date(slot.starts_at).toLocaleString()),node("p",(mine?"My mentor":students.find(s=>s.id===slot.student_id)?.label)+" · "+(slot.confirmed?"Booked":"Offered")));
   if(Date.parse(slot.starts_at)>Date.now()){
     if(mine)card.append(action(slot.confirmed?"Cancel booking":"Book appointment",async()=>{
       checked(await db.rpc("confirm_guidance",{p_slot:slot.id,p_confirm:!slot.confirmed}));mount();
     }));
     else if(!slot.confirmed)card.append(action("Withdraw offer",async()=>{checked(await db.from("guidance_slots").delete().eq("id",slot.id));mount();}));
   }
   root.append(card);
 }
}
async function battle(root){
 const code=field(root,"Opponent invite code");
 root.append(action("Create invite",async()=>{
   const id=checked(await db.rpc("create_duel"));code.value=id;await sync();
 }),action("Join battle",async()=>{checked(await db.rpc("join_duel",{p_code:code.value.trim()}));await sync();}));
 root.append(node("p","Share an invite code with a classmate. Joining starts a five-minute JavaScript round. Each player submits once. Rankings use browser-returned answers."));
 const list=node("section");root.append(list);
 const cards=new Map();
 let busy=false;
 async function sync(){
   if(busy||!root.isConnected)return;
   busy=true;
   try{
     const rows=checked(await db.from("coding_duels").select("*").order("created_at",{ascending:false}).limit(20));
     for(const row of rows){
       if(!cards.has(row.id)){
         const panel=node("article"),label=node("p"),body=node("section");
         panel.append(label,body);list.append(panel);cards.set(row.id,{label,body});
       }
       const {label,body}=cards.get(row.id);
       if(!row.started){
         label.textContent=Date.now()-Date.parse(row.created_at)>86400000?"Invite expired":"Waiting · "+row.id;continue;
       }
       const remaining=Math.ceil((Date.parse(row.started)+300000-Date.now())/1000);
       const me=row.host===account?row.host_score:row.guest_score;
       const other=row.host===account?row.guest_score:row.host_score;
       const done=remaining<=0||(me!=null&&other!=null);
       const difference=(me??0)-(other??0);
       label.textContent=(done?(difference===0?"Draw":difference>0?"You won":"Opponent won"):remaining+" seconds left")+" · You "+(me??"—")+" / Opponent "+(other??"—");
       if(done||me!=null){body.replaceChildren();continue;}
       if(body.children.length)continue;
       const [prompt,tests]=exercises[row.exercise];
       body.append(node("strong",prompt));
       const editor=field(body,"JavaScript","textarea");editor.value="function solve(input) {\n  return input;\n}";
       body.append(action("Submit once",async()=>{
         const result=await runExercise(editor.value,tests.map(t=>t[0]));
         checked(await db.rpc("score_duel",{p_code:row.id,p_output:result}));body.replaceChildren();await sync();
       }));
     }
   }finally{busy=false;}
 }
 await sync();
 const timer=setInterval(()=>{
   if(!root.isConnected){clearInterval(timer);return;}
   sync().catch(()=>{clearInterval(timer);root.append(node("p","Battle updates paused. Refresh to reconnect."));});
 },4000);
}
async function systemHealth(root){
 const owner=account;
 const {health}=await import("./next-study.js");
 if(admin&&owner===account&&root.isConnected)return health(root,{db,node,action,table,checked})
}
let lastErrorAt=0;
function reportError(error){
 if(!account||Date.now()-lastErrorAt<10000)return;
 lastErrorAt=Date.now();
 const code=String(error?.code||error?.name||"BrowserError").replace(/[^a-zA-Z0-9_-]/g,"").slice(0,40);
 db.from("site_errors").insert({area:admin?"Admin dashboard":page,code}).then(()=>{},()=>{});
}
window.addEventListener("error",event=>reportError(event.error));
window.addEventListener("unhandledrejection",event=>reportError(event.reason));
function toast(message){
  const notice=node("div",message,"mission-toast");
  notice.setAttribute("role","status");
  document.querySelector(".mission-toast")?.remove();
  document.body.append(notice);setTimeout(()=>notice.remove(),3500);
}
async function securityCenter(root){
  const api=db.auth;
  const password=field(root,"New password","password");
  password.autocomplete="new-password";strength(password);
  const confirmPassword=field(root,"Confirm new password","password");
  confirmPassword.autocomplete="new-password";
  root.append(action("Update password",async()=>{
    if(password.value.length<8||password.value!==confirmPassword.value)throw Error("Use at least eight characters and match both passwords.");
    checked(await api.updateUser({password:password.value}));
    password.value=confirmPassword.value="";toast("Password updated");
  }));
  const factors=checked(await api.mfa.listFactors());
  root.append(node("h3","Authenticator app"));
  if(factors.totp.length){
    for(const factor of factors.totp){
      root.append(node("p",factor.friendly_name||"Verified authenticator"),action("Remove authenticator",async()=>{
        if(checked(await db.rpc("launch_need_mfa"))&&factors.totp.length===1)throw Error("An authenticator is required. Contact your administrator to change your last factor.");
        if(!confirm("Remove this authenticator from your account?"))return;
        checked(await api.mfa.unenroll({factorId:factor.id}));
        checked(await api.refreshSession());mount();
      }));
    }
  }else{
    const panel=node("div");
    root.append(action("Set up authenticator",async button=>{
      const old=factors.all.find(f=>f.factor_type==="totp"&&f.status==="unverified"&&f.friendly_name==="FDE Mission");
      if(old)checked(await api.mfa.unenroll({factorId:old.id}));
      const enrolled=checked(await api.mfa.enroll({factorType:"totp",friendlyName:"FDE Mission",issuer:"FDE Mission 2027"}));
      button.hidden=true;
      const image=node("img");image.width=190;image.alt="Scan with an authenticator app";image.src=enrolled.totp.qr_code;
      panel.append(image,node("p","Scan the QR code, then enter the six-digit code."));
      const code=field(panel,"Authentication code");code.inputMode="numeric";code.maxLength=6;
      panel.append(action("Verify and enable",async()=>{
        checked(await api.mfa.challengeAndVerify({factorId:enrolled.id,code:code.value.trim()}));
        toast("Authenticator enabled");mount();
      }));
    }),panel);
  }
  const user=checked(await api.getUser()).user;
  root.append(node("h3","Sessions"),node("p",user.email+" · Last sign-in "+new Date(user.last_sign_in_at).toLocaleString()),
    action("Sign out other sessions",async()=>{
      checked(await api.signOut({scope:"others"}));toast("Other sessions signed out");
    }),action("Sign out everywhere",async()=>{
      if(confirm("Sign out on all devices, including this browser?")){
        try{await db.rpc("log_my_auth_activity",{p_event_type:"logout"})}catch{}
        checked(await api.signOut({scope:"global"}));
      }
    }));
}
function aiTool(root,codeMode){
  const status=node("p"),output=node("p");
  let prompt;
  if(codeMode){
    const language=field(root,"Language or framework");
    const source=field(root,"Code and expected behavior","textarea");source.rows=12;
    prompt=()=>{
      if(!source.value.trim())throw Error("Enter a code sample.");
      return "Review this "+language.value+" code. Explain its behavior, identify likely programming mistakes with examples, suggest a corrected version and explain the performance tradeoffs.\n"+source.value;
    };
  }else{
    const {text}=resumePicker(root);
    const job=field(root,"Target job description","textarea");
    prompt=()=>{
      if(!text.value.trim()||!job.value.trim())throw Error("Add your resume and a job description.");
      return "Score the resume for this job. Give four subscores out of 25: skills, experience, text structure and readability, job relevance. Show the sum /100 and cite evidence for each score. Give three specific edits. Only evaluate the supplied text. Job: "+job.value+"\nResume: "+text.value;
    };
    root.append(node("p","The AI estimates fit from resume text. Visual PDF layout is outside this review."));
  }
  root.append(action(codeMode?"Explain and improve code":"Score resume",async()=>{
    output.textContent=await generateLocal(prompt(),status);
  }),action("Ollama setup",()=>navigate("Local AI Assistant")),status,output);
}
function simulation(root){
  const stages=["Aptitude","Coding","Technical","HR"];
  const run=state.placementSimulation||={step:0,scores:[]};
  const saveRound=score=>{run.scores.push(score);run.step++;save();mount();};
  root.append(node("p","Four practice rounds · 25 points each. The technical and HR rounds use guided self-review."));
  if(run.step===4){
    table(root,["Round","Points"],stages.map((title,index)=>[title,run.scores[index]+"/25"]));
    root.append(node("h3","Total "+run.scores.reduce((sum,n)=>sum+n,0)+"/100"),
      action("Start another drive",()=>{delete state.placementSimulation;save();mount();}));
    return;
  }
  root.append(node("h3","Round "+(run.step+1)+" · "+stages[run.step]));
  if(!run.step){
    const q=field(root,"An item costs ₹800 after a 20% discount. Original price?","number");
    root.append(action("Submit aptitude",()=>{if(!q.value)throw Error("Enter an amount.");saveRound(Number(q.value)===1000?25:0);}));
  }else if(run.step===1){
    const [title,tests]=exercises[3];
    const code=field(root,title+" · JavaScript","textarea");code.value="function solve(input) {\n  return input;\n}";
    root.append(action("Submit code",async()=>{
      const values=await runExercise(code.value,tests.map(test=>test[0]));
      saveRound(Math.round(25*tests.filter((test,i)=>values[i]===test[1]).length/tests.length));
    }));
  }else{
    const technical=run.step===2;
    const answer=field(root,technical?"Explain how a database index speeds reads and affects writes.":"Describe a disagreement with a teammate and how you resolved it.","textarea");
    root.append(action("Review my answer",button=>{
      if(!answer.value.trim())throw Error("Write an answer first.");
      button.hidden=true;answer.readOnly=true;
      const criteria=technical?["Explained indexed lookup","Compared with a full scan","Explained write overhead","Mentioned storage cost","Gave an example"]:["Situation","My responsibility","Specific action","Outcome","Lesson learned"];
      const checks=criteria.map(label=>field(root,label,"checkbox"));
      root.append(action("Record self-review",()=>saveRound(checks.filter(c=>c.checked).length*5)));
    }));
  }
}
async function attendanceMonth(root){
  return (await import("./attendance.js?v=signin3")).calendar(root,db,account);
}
function goals(root){
  const date=day();
  const history=state.learningGoals||={};
  const items=history[date]||=[];
  const title=field(root,"Today's goal"),amount=field(root,"Target count","number");amount.min=1;amount.max=10000;amount.value=1;
  root.append(action("Add goal",()=>{
    if(!title.value.trim()||!amount.value||!amount.checkValidity())throw Error("Enter a goal and a positive target.");
    items.push({title:title.value.trim(),target:Number(amount.value),done:0});save();mount();
  }));
  const percent=items.length?Math.round(100*items.reduce((sum,g)=>sum+g.done/g.target,0)/items.length):0;
  root.append(node("h3",percent+"% complete today"));
  items.forEach((item,index)=>{
    const row=node("article");
    const progress=node("progress");progress.max=item.target;progress.value=item.done;
    row.append(node("strong",item.title+" · "+item.done+"/"+item.target),progress);
    for(const delta of [-1,1])row.append(action(delta>0?"+1":"−1",()=>{
      item.done=Math.max(0,Math.min(item.target,item.done+delta));save();mount();
    }));
    row.append(action("Remove",()=>{items.splice(index,1);save();mount();}));root.append(row);
  });
}
async function projectPortal(root){
  const students=checked(await db.rpc("assigned_students"));
  const title=field(root,"Project title"),repo=field(root,"GitHub repository","url"),demo=field(root,"Optional HTTPS demo","url");
  root.append(action("Submit to assigned mentor",async()=>{
    const url=new URL(repo.value);
    if(url.protocol!=="https:"||url.hostname!=="github.com"||url.pathname.split("/").filter(Boolean).length<2||!title.value.trim())throw Error("Provide a title and HTTPS GitHub repository URL.");
    if(demo.value&&new URL(demo.value).protocol!=="https:")throw Error("Use an HTTPS demo link.");
    checked(await db.rpc("send_project",{p_title:title.value.trim(),p_repo:url.href,p_demo:demo.value.trim()}));toast("Project submitted");mount();
  }));
  const rows=checked(await db.from("project_submissions").select("*").order("submitted_at",{ascending:false}));
  for(const item of rows){
    const mine=item.student_id===account;
    const card=node("article");
    card.append(node("h3",item.title+" · "+(mine?"My submission":students.find(s=>s.id===item.student_id)?.label)));
    for(const [label,url] of [["Repository",item.repository],["Demo",item.demo]]){
      if(!url||!url.startsWith("https://"))continue;
      const a=node("a",label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";card.append(a,node("br"));
    }
    card.append(node("p",item.score==null?"Awaiting review":item.score+"/100 · "+item.comments));
    if(!mine){
      const grade=field(card,"Score out of 100","number");grade.min=0;grade.max=100;grade.value=item.score??"";
      const comments=field(card,"Evaluation","textarea");comments.value=item.comments||"";
      card.append(action("Save evaluation",async()=>{
        if(!grade.value||!grade.reportValidity()||!comments.value.trim())throw Error("Provide a score and feedback.");
        checked(await db.from("project_submissions").update({score:Number(grade.value),comments:comments.value.trim()}).eq("id",item.id).select("id").single());mount();
      }));
    }
    root.append(card);
  }
}
async function ratings(root){
  if(!admin){
    const category=field(root,"Feedback for","select",["Course","Mentor"]);
    const subject=field(root,"Course or mentor name");
    const rating=field(root,"Rating out of 5","select",["5","4","3","2","1"]);
    const feedback=field(root,"Feedback","textarea");
    root.append(node("p","Your feedback is associated with your account and visible to administrators."),action("Submit feedback",async()=>{
      if(!subject.value.trim()||!feedback.value.trim())throw Error("Enter a name and feedback.");
      checked(await db.from("student_ratings").insert({category:category.value,subject:subject.value.trim(),rating:Number(rating.value),feedback:feedback.value.trim()}));
      toast("Feedback received");mount();
    }));
  }
  const rows=checked(await db.from("student_ratings").select("*").order("created_at",{ascending:false}).limit(100));
  table(root,["Date","Category","Subject","Rating","Feedback"],rows.map(r=>[new Date(r.created_at).toLocaleDateString(),r.category,r.subject,r.rating+"/5",r.feedback]));
}
function backupPanel(root){
  const restore=node("a","Restore to an isolated staging database");restore.href="https://github.com/salmon-99/fde-mission-2027/blob/main/WORKSHOP.md#backup-and-restore";root.append(restore,node("br"));
  const guide=node("a","Set up daily Windows backups");guide.href="./HIRING_SETUP.md";root.append(guide);
  root.append(node("p","Download a JSON snapshot of selected application tables. Exports are recorded in the moderation log."));
  const choices=["drives","announcements","feedback","assignments"].map(name=>[name,field(root,name,"checkbox")]);
  root.append(action("Download selected data",async()=>{
    const selected=choices.filter(([,box])=>box.checked).map(([name])=>name);
    if(!selected.length)throw Error("Choose at least one section.");
    const records=checked(await db.rpc("admin_export_sections",{p_sections:selected}));
    const link=node("a");
    link.download="fde-export-"+day()+".json";
    link.href=URL.createObjectURL(new Blob([JSON.stringify({exportedAt:new Date().toISOString(),records},null,2)],{type:"application/json"}));
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }));
}
async function dashboardExtras(root){
  if(simple)return;
  const owner=account;
  if(owner){
    const overview=node("section",null,"card production-home");
    const list=node("div",null,"production-links"),recommend=node("div",null,"production-next");
    overview.append(node("small","FDE MISSION 2027"),node("h2",tr("Today’s plan")),recommend,list);root.prepend(overview);
    const hero=node("section",null,"studio-hero");
    const meta=node("div"),tools=node("div",null,"studio-actions");hero.append(meta,tools);
    const solved=Object.values(state.codingPractice||{}).filter(x=>x===true).length;
    meta.append(node("small","FDE  /  2027"),node("h2",tr("Career Studio")),node("p",solved+" problems completed · "+(state.codingActivity?.[day()]?.length||0)+" practiced today"));
    for(const n of ["My Agenda",...studioPages])tools.append(action(n,()=>navigate(n)));
    root.prepend(hero);
    if(!localStorage.getItem("fde.pulse."+owner+".tour"))overview.append(action("Take guided tour",async()=> (await import("./pulse.js")).pulse({node,account:owner,action,navigate}).tour()));
    const next=[];
    const exam=JSON.parse(localStorage.getItem("fde.insights."+owner)||"{}").exams?.[0];
    if(exam&&exam.score<80)next.push(["Review "+exam.topic+" · "+exam.score+"%","Adaptive Practice"]);
    if(!state.challengeDays?.[day()])next.push(["Solve today’s coding problem","Daily Challenge"]);
    if(!state.interviewReports?.length)next.push(["Practice your first interview","AI Interview Simulator"]);
    const draw=()=>{
      if(account!==owner)return;
      recommend.replaceChildren();
      for(const [label,destination] of next.filter(x=>visiblePage(x[1])).slice(0,3))recommend.append(action(label,()=>navigate(destination)));
      if(!recommend.childElementCount)recommend.append(node("p","Daily practice complete. Review your progress or choose a new goal."));
    };
    draw();
    for(const n of [...paths,...studentExtras,...focusPages,...boostPages,...pulsePages,"Learning Hub","Career Center","Study Workshop","Progress Calendar","Notification Center","Account and Alerts","AI Settings"].filter(visiblePage))list.append(action(n,()=>navigate(n)));
  }
  const chart=node("section",null,"card"),timeline=node("section",null,"card");
  chart.append(node("h2","Practice · last 7 days"));
  const bars=node("div",null,"mission-bars");
  const values=Array.from({length:7},(_,i)=>{
    const date=new Date();date.setDate(date.getDate()+i-6);
    return [date.toLocaleDateString(undefined,{weekday:"short"}),state.codingActivity?.[day(date)]?.length||0,day(date)];
  });
  const max=Math.max(1,...values.map(v=>v[1]));
  const details=node("p","Select a day for details.");details.setAttribute("aria-live","polite");
  for(const [label,count,date] of values){
    const column=node("div"),bar=node("span");
    column.tabIndex=0;column.style.cursor="pointer";column.setAttribute("role","button");
    column.setAttribute("aria-label",date+" · "+count+" problems");
    column.onclick=()=>{details.textContent=date+" · "+count+" practiced · "+(state.challengeDays?.[date]?"Challenge completed":"Challenge pending")+" · "+(state.codingMock?.history||[]).filter(x=>day(new Date(x.finishedAt))===date).length+" mocks"};
    column.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();column.click()}}
    bar.style.height=Math.max(2,count/max*90)+"px";
    column.append(node("strong",count),bar,node("small",label));bars.append(column);
  }
  chart.append(bars,details,action("Daily goals",()=>navigate("Daily Goals")));
  timeline.append(node("h2","Recent activity"));
  root.append(chart,timeline);
  if(account)launch(db,account,{navigate,tr}).home(root);
  const quick=node("section",null,"card");quick.append(node("h2","Placement tools"));
  for(const name of modules.filter(visiblePage))quick.append(action(name,()=>navigate(name)));
  if(state.placementGoal?.account===account){
    const goal=state.placementGoal,days=Math.ceil((Date.parse(goal.date+"T23:59:59+05:30")-Date.now())/86400000);
    quick.append(node("p",goal.title+" · "+(days>0?days+" days left":"Deadline passed")));
  }
  for(const name of ["AI Practice Studio","Career Toolkit","Code Lab","Career Requests","Weekly Reports","Hiring Desk","Company Roadmap","Placement Readiness Estimate","Voice Interview","AI Resume Scoring","Daily Challenge","Digital Certificates"])quick.append(action(name,()=>navigate(name)));
  for(const platform of ["LeetCode","GeeksforGeeks"]){
    const solved=Object.entries(state.codingPractice||{}).filter(([k,v])=>k.startsWith(platform+":")&&v===true).length;
    quick.append(action(platform+" · "+solved+" solved",()=>navigate(platform)));
  }
  root.append(quick);
  if(account)campusTools({db,node,field,action,checked,table,account,admin,generateLocal,navigate,toast}).dashboard(root).catch(reportError);
  if(!account)return;
  const result=await db.rpc("my_recent_events");
  if(result.error){timeline.append(node("p","Activity history unavailable."));return;}
  if(!result.data.length)timeline.append(node("p","No activity recorded yet."));
  for(const item of result.data)timeline.append(node("p",new Date(item.occurred_at).toLocaleString()+" · "+item.activity));
}

const views={
  "Hiring Desk":root=>hire.desk(root,account,runExercise),
  "Company Roadmap":roadmapForCompany,
  "AI Resume Scoring":root=>aiTool(root,false),
  "Mock Placement Drive":simulation,
  "Attendance Calendar":attendanceMonth,
  "Daily Goals":goals,
  "AI Coding Assistant":root=>aiTool(root,true),
  "Project Submissions":projectPortal,
  "Student Feedback":ratings,
  "Account Security":securityCenter,
  "Career Roadmap":careerPlan,
  "Coding Battle":battle,
  "Student ID Card":digitalID,
  "Internships":internships,
  "Voice Interview":voiceInterview,
  "Flashcards":flashcards,
  "Document Vault":root=>certificates(root,true),
  "Mentor Appointments":appointments,
  "AI Cover Letter":root=>writingAssistant(root,'letter'),
  "AI Doubt Solver":root=>writingAssistant(root,'doubt'),
  "Interview Questions":root=>questionWorkspace(root,"Interview Questions"),
  "Study Rooms":focusRoom,
  "Challenge Rankings":challengeRanks,
  "Resume Review":resumeReviews,
  "Monthly Comparison":monthlyPerformance,
  "AI Career Counselor":careerAdvisor,
  "Skill Gap Analyzer":skillGap,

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
  "Company Questions":root=>questionWorkspace(root,"Company Questions"),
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
  "Notification Center":async root=>{
    root.append(action("Delivery settings",()=>navigate("Account and Alerts")));
    const reminders=node("div");root.append(reminders);
    const owner=account;
    const notices=import("./next-study.js").then(m=>{
      if(root.isConnected&&account===owner)return m.extras({db,account,node,action,checked,field,navigate,day,state,persist:()=>save()}).reminders(reminders)
    }).catch(()=>{reminders.textContent="Could not load reminders. Open My Agenda to retry."});
    await Promise.all([notices,planner(root,false)])
  },
  "Discussion Forum":forum,
  "Learning Roadmap":root=>planner(root,true)
};
const labels=new Map("Dashboard|डैशबोर्ड|డ్యాష్‌బోర్డ్|ડેશબોર્ડ\nPlacement Readiness|प्लेसमेंट तैयारी|ప్లేస్‌మెంట్ సన్నద్ధత|પ્લેસમેન્ટ તૈયારી\nAdvanced Interview Practice|उन्नत साक्षात्कार अभ्यास|అధునాతన ఇంటర్వ్యూ సాధన|અદ્યતન ઇન્ટરવ્યૂ અભ્યાસ\nAI Quiz Generator|AI प्रश्नोत्तरी|AI క్విజ్|AI ક્વિઝ\nStudy Streak Calendar|अध्ययन निरंतरता|చదువు క్రమం|અભ્યાસ સાતત્ય\nWeak Topic Analytics|कमज़ोर विषय|బలహీన అంశాలు|નબળા વિષયો\nWeekly Calendar|साप्ताहिक कैलेंडर|వారపు క్యాలెండర్|સાપ્તાહિક કેલેન્ડર\nApplication Tracker|आवेदन ट्रैकर|దరఖాస్తుల ట్రాకర్|અરજી ટ્રેકર\nResume Checker|रिज्यूमे जाँच|రెజ్యూమె తనిఖీ|રેઝ્યૂમે તપાસ\nSpaced Revision|अंतराल पुनरावृत्ति|విరామ పునశ్చరణ|અંતરાલ પુનરાવર્તન\n22-week roadmap|22 सप्ताह की योजना|22 వారాల ప్రణాళిక|22 અઠવાડિયાની યોજના\nComplete syllabus|पूरा पाठ्यक्रम|పూర్తి సిలబస్|સંપૂર્ણ અભ્યાસક્રમ\nDSA tracker|DSA प्रगति|DSA పురోగతి|DSA પ્રગતિ\nDaily planner|दैनिक योजना|రోజువారీ ప్రణాళిక|દૈનિક આયોજન\n150-day timetable|150 दिन की समय सारणी|150 రోజుల పట్టిక|150 દિવસનું સમયપત્રક\nProjects|परियोजनाएँ|ప్రాజెక్టులు|પ્રોજેક્ટ\nInterview prep|साक्षात्कार तैयारी|ఇంటర్వ్యూ తయారీ|ઇન્ટરવ્યૂ તૈયારી\nJob applications|नौकरी आवेदन|ఉద్యోగ దరఖాస్తులు|નોકરીની અરજીઓ\nResources|संसाधन|వనరులు|સંસાધનો\nSettings|सेटिंग्स|సెట్టింగ్‌లు|સેટિંગ્સ\nSystem Design|सिस्टम डिज़ाइन|సిస్టమ్ డిజైన్|સિસ્ટમ ડિઝાઇન\nDoing Projects|चालू परियोजनाएँ|ప్రస్తుత ప్రాజెక్టులు|ચાલુ પ્રોજેક્ટ\nCourses|कोर्स|కోర్సులు|કોર્સ\nStudy Materials|अध्ययन सामग्री|అధ్యయన సామగ్రి|અભ્યાસ સામગ્રી\nFree Link Library|मुफ़्त लिंक|ఉచిత లింకులు|મફત લિંક્સ\nLocal AI Assistant|स्थानीय AI सहायक|స్థానిక AI సహాయకుడు|સ્થાનિક AI સહાયક\nResume Builder|रिज्यूमे बनाएँ|రెజ్యూమె తయారీ|રેઝ્યૂમે બનાવો\nDaily Practice|दैनिक अभ्यास|రోజువారీ సాధన|દૈનિક અભ્યાસ\nCompany Prep|कंपनी तैयारी|కంపెనీ తయారీ|કંપની તૈયારી\nTimed Coding Mock|समयबद्ध कोडिंग|సమయబద్ధ కోడింగ్|સમયબદ્ધ કોડિંગ\nProject Demo Checklist|प्रोजेक्ट डेमो सूची|ప్రాజెక్టు డెమో జాబితా|પ્રોજેક્ટ ડેમો યાદી\nPlacement Drives|प्लेसमेंट ड्राइव|ప్లేస్‌మెంట్ డ్రైవ్‌లు|પ્લેસમેન્ટ ડ્રાઇવ\nWeekly Progress|साप्ताहिक प्रगति|వారపు పురోగతి|સાપ્તાહિક પ્રગતિ\nInterview Recorder|साक्षात्कार रिकॉर्डर|ఇంటర్వ్యూ రికార్డర్|ઇન્ટરવ્યૂ રેકોર્ડર\nPersonal Revision|व्यक्तिगत पुनरावृत्ति|వ్యక్తిగత పునశ్చరణ|વ્યક્તિગત પુનરાવર્તન\nInterview Experiences|साक्षात्कार अनुभव|ఇంటర్వ్యూ అనుభవాలు|ઇન્ટરવ્યૂ અનુભવ\nMock Interview Booking|मॉक इंटरव्यू बुकिंग|మాక్ ఇంటర్వ్యూ బుకింగ్|મોક ઇન્ટરવ્યૂ બુકિંગ\nPlacement Calendar|प्लेसमेंट कैलेंडर|ప్లేస్‌మెంట్ క్యాలెండర్|પ્લેસમેન્ટ કેલેન્ડર\nJob Checklist|नौकरी सूची|ఉద్యోగ తనిఖీ జాబితా|નોકરી ચકાસણી\nATS Resume Analyzer|ATS विश्लेषण|ATS విశ్లేషణ|ATS વિશ્લેષણ\nAI Interview Simulator|AI साक्षात्कार|AI ఇంటర్వ్యూ|AI ઇન્ટરવ્યૂ\nStudent Leaderboard|छात्र रैंकिंग|విద్యార్థి ర్యాంకులు|વિદ્યાર્થી ક્રમ\nCoding Heatmap|कोडिंग गतिविधि|కోడింగ్ చురుకుదనం|કોડિંગ પ્રવૃત્તિ\nOffer Tracker|ऑफ़र ट्रैकर|ఆఫర్ ట్రాకర్|ઓફર ટ્રેકર\nCertificates|प्रमाणपत्र|ధ్రువపత్రాలు|પ્રમાણપત્રો\nNotification Center|सूचनाएँ|నోటిఫికేషన్లు|સૂચનાઓ\nDiscussion Forum|चर्चा मंच|చర్చా వేదిక|ચર્ચા મંચ\nLearning Roadmap|अध्ययन योजना|అభ్యాస ప్రణాళిక|અભ્યાસ યોજના\nCoding Playground|कोडिंग अभ्यास|కోడింగ్ సాధన|કોડિંગ અભ્યાસ\nDaily Challenge|दैनिक चुनौती|రోజువారీ సవాలు|દૈનિક પડકાર\nCompany Questions|कंपनी प्रश्न|కంపెనీ ప్రశ్నలు|કંપની પ્રશ્નો\nAchievements|उपलब्धियाँ|విజయాలు|સિદ્ધિઓ\nStudent Profile|छात्र प्रोफ़ाइल|విద్యార్థి ప్రొఫైల్|વિદ્યાર્થી પ્રોફાઇલ\nMentor Dashboard|मेंटर डैशबोर्ड|మెంటర్ డ్యాష్‌బోర్డ్|માર્ગદર્શક ડેશબોર્ડ\nAI Study Planner|AI अध्ययन योजना|AI అధ్యయన ప్రణాళిక|AI અભ્યાસ યોજના\nInstall App|ऐप इंस्टॉल करें|యాప్ ఇన్‌స్టాల్ చేయండి|એપ ઇન્સ્ટોલ કરો\nInterview Reports|साक्षात्कार रिपोर्ट|ఇంటర్వ్యూ నివేదికలు|ઇન્ટરવ્યૂ અહેવાલ\nLive Contests|लाइव प्रतियोगिताएँ|ప్రత్యక్ష పోటీలు|લાઇવ સ્પર્ધાઓ\nAttendance|उपस्थिति|హాజరు|હાજરી\nMy Performance|मेरा प्रदर्शन|నా పనితీరు|મારું પ્રદર્શન\nApplication Pipeline|आवेदन चरण|దరఖాస్తు దశలు|અરજી તબક્કા\nStudy Groups|अध्ययन समूह|అధ్యయన సమూహాలు|અભ્યાસ જૂથો\nAdvanced Search|उन्नत खोज|అధునాతన శోధన|અદ્યતન શોધ\nAppearance|थीम|రూపం|દેખાવ\nAI Career Counselor|AI करियर सलाह|AI కెరీర్ సలహా|AI કારકિર્દી સલાહ\nSkill Gap Analyzer|कौशल विश्लेषण|నైపుణ్య విశ్లేషణ|કૌશલ્ય વિશ્લેષણ\nPomodoro Timer|पोमोडोरो टाइमर|పోమోడోరో టైమర్|પોમોડોરો ટાઇમર\nDigital Certificates|डिजिटल प्रमाणपत्र|డిజిటల్ ధ్రువపత్రాలు|ડિજિટલ પ્રમાણપત્રો\nGroup Chat|समूह चैट|సమూహ చాట్|જૂથ ચેટ\nPlacement Readiness Estimate|तैयारी अनुमान|సన్నద్ధత అంచనా|તૈયારી અંદાજ\nCompany Comparison|कंपनी तुलना|కంపెనీల పోలిక|કંપની તુલના\nPersonal Notes|निजी नोट्स|వ్యక్తిగత నోట్స్|વ્યક્તિગત નોંધો\nPublic Portfolio|सार्वजनिक पोर्टफोलियो|పబ్లిక్ పోర్ట్‌ఫోలియో|જાહેર પોર્ટફોલિયો\nAI Cover Letter|AI आवेदन पत्र|AI కవర్ లెటర్|AI અરજી પત્ર\nAI Doubt Solver|AI प्रश्न समाधान|AI సందేహ నివృత్తి|AI પ્રશ્ન ઉકેલ\nInterview Questions|साक्षात्कार प्रश्न|ఇంటర్వ్యూ ప్రశ్నలు|ઇન્ટરવ્યૂ પ્રશ્નો\nStudy Rooms|अध्ययन कक्ष|అధ్యయన గదులు|અભ્યાસ કક્ષ\nChallenge Rankings|चुनौती रैंकिंग|సవాలు ర్యాంకులు|પડકાર ક્રમ\nResume Review|रिज्यूमे समीक्षा|రెజ్యూమె సమీక్ష|રેઝ્યૂમે સમીક્ષા\nMonthly Comparison|मासिक तुलना|నెలవారీ పోలిక|માસિક તુલના\nLinks|लिंक|లింకులు|લિંક્સ\nCareer Roadmap|करियर योजना|కెరీర్ ప్రణాళిక|કારકિર્દી યોજના\nCoding Battle|कोडिंग मुकाबला|కోడింగ్ పోరు|કોડિંગ મુકાબલો\nStudent ID Card|छात्र पहचान पत्र|విద్యార్థి గుర్తింపు కార్డు|વિદ્યાર્થી ઓળખપત્ર\nInternships|इंटर्नशिप|ఇంటర్న్‌షిప్‌లు|ઇન્ટર્નશિપ\nVoice Interview|आवाज़ से साक्षात्कार|వాయిస్ ఇంటర్వ్యూ|વૉઇસ ઇન્ટરવ્યૂ\nFlashcards|फ्लैशकार्ड|ఫ్లాష్‌కార్డులు|ફ્લેશકાર્ડ\nDocument Vault|दस्तावेज़ संग्रह|పత్రాల భద్రపెట్టె|દસ્તાવેજ સંગ્રહ\nMentor Appointments|मेंटर से मुलाकात|మెంటర్ సమావేశాలు|માર્ગદર્શક મુલાકાત\nWelcome|स्वागत है|స్వాగతం|સ્વાગત છે\nSearch pages and resources|पृष्ठ और सामग्री खोजें|పేజీలు, వనరులు వెతకండి|પૃષ્ઠો અને સામગ્રી શોધો\nHome|मुख्य पृष्ठ|హోమ్|મુખ્ય પૃષ્ઠ\nLearn|अध्ययन|అభ్యాసం|અભ્યાસ\nPractice|अभ्यास|సాధన|પ્રેક્ટિસ\nInterviews|साक्षात्कार|ఇంటర్వ్యూలు|ઇન્ટરવ્યૂ\nCareers|करियर|కెరీర్|કારકિર્દી\nCommunity|समुदाय|సమాజం|સમુદાય\nAccount|खाता|ఖాతా|ખાતું\nRefresh|रीफ़्रेश|రిఫ్రెష్|રીફ્રેશ\nDownload|डाउनलोड|డౌన్‌లోడ్|ડાઉનલોડ\nDelete|हटाएँ|తొలగించు|કાઢી નાખો\nSave|सहेजें|సేవ్|સાચવો\nAdmin dashboard|एडमिन डैशबोर्ड|అడ్మిన్ డ్యాష్‌బోర్డ్|એડમિન ડેશબોર્ડ\nSystem health|सिस्टम स्वास्थ्य|సిస్టమ్ స్థితి|સિસ્ટમ સ્થિતિ".split("\n").map(line=>{const parts=line.split("|");return [parts[0],parts];}));
for(const line of "Sign out|साइन आउट|సైన్ అవుట్|સાઇન આઉટ\nTarget role|लक्षित भूमिका|లక్ష్య ఉద్యోగం|લક્ષ્ય ભૂમિકા\nCurrent skills|वर्तमान कौशल|ప్రస్తుత నైపుణ్యాలు|વર્તમાન કુશળતા\nDays|दिन|రోజులు|દિવસો\nHours per day|प्रतिदिन घंटे|రోజుకు గంటలు|દિવસના કલાકો\nGenerate roadmap|योजना बनाएँ|ప్రణాళిక రూపొందించు|યોજના બનાવો\nCompany|कंपनी|కంపెనీ|કંપની\nInternship role|इंटर्नशिप भूमिका|ఇంటర్న్‌షిప్ పాత్ర|ઇન્ટર્નશિપ ભૂમિકા\nMonthly stipend (INR)|मासिक वजीफा (₹)|నెలవారీ స్టైపెండ్ (₹)|માસિક સ્ટાઇપેન્ડ (₹)\nDeadline|अंतिम तिथि|చివరి తేదీ|છેલ્લી તારીખ\nAdd internship|इंटर्नशिप जोड़ें|ఇంటర్న్‌షిప్ జోడించు|ઇન્ટર્નશિપ ઉમેરો\nStage|चरण|దశ|તબક્કો\nRemove|हटाएँ|తొలగించు|દૂર કરો\nSave stage|चरण सहेजें|దశను సేవ్ చేయి|તબક્કો સાચવો\nQuestion|प्रश्न|ప్రశ్న|પ્રશ્ન\nAnswer|उत्तर|సమాధానం|જવાબ\nAdd flashcard|फ्लैशकार्ड जोड़ें|ఫ్లాష్‌కార్డ్ జోడించు|ફ્લેશકાર્ડ ઉમેરો\nBook appointment|मुलाकात बुक करें|సమావేశాన్ని బుక్ చేయండి|મુલાકાત બુક કરો\nCancel booking|बुकिंग रद्द करें|బుకింగ్ రద్దు చేయండి|બુકિંગ રદ કરો\nCreate invite|निमंत्रण बनाएँ|ఆహ్వానం సృష్టించండి|આમંત્રણ બનાવો\nJoin battle|मुकाबले में शामिल हों|పోటీలో చేరండి|મુકાબલામાં જોડાઓ\nUpload document|दस्तावेज़ अपलोड करें|పత్రం అప్‌లోడ్ చేయండి|દસ્તાવેજ અપલોડ કરો\nAsk question|प्रश्न पूछें|ప్రశ్న అడగండి|પ્રશ્ન પૂછો\nSpeak answer|उत्तर बोलें|సమాధానం చెప్పండి|જવાબ બોલો\nStop audio|ऑडियो रोकें|ఆడియో ఆపండి|ઓડિયો રોકો\nReview answer|उत्तर की समीक्षा|సమాధానం సమీక్షించు|જવાબ સમીક્ષા\nInterview language|साक्षात्कार की भाषा|ఇంటర్వ్యూ భాష|ઇન્ટરવ્યૂ ભાષા\nRole|भूमिका|పాత్ర|ભૂમિકા\nAnswer transcript|उत्तर का पाठ|సమాధాన పాఠం|જવાબનું લખાણ\nPrint / Save as PDF|प्रिंट / PDF सहेजें|ప్రింట్ / PDF సేవ్|પ્રિન્ટ / PDF સાચવો".split("\n")){const parts=line.split("|");labels.set(parts[0],parts);}
const languages=["en","hi","te","gu"];
const lang=Math.max(0,languages.indexOf(localStorage.getItem("fde.language")));
document.documentElement.lang=languages[lang];
for(const row of [
 ["Placement Coach","प्लेसमेंट कोच","ప్లేస్‌మెంట్ కోచ్","પ્લેસમેન્ટ કોચ"],
 ["Coding Profiles","कोडिंग प्रोफ़ाइल","కోడింగ్ ప్రొఫైల్స్","કોડિંગ પ્રોફાઇલ"],
 ["Competition Hub","प्रतियोगिताएँ","పోటీలు","સ્પર્ધાઓ"],
 ["Study Planner","अध्ययन योजना","చదువు ప్రణాళిక","અભ્યાસ યોજના"],
 ["Application Centre","आवेदन केंद्र","దరఖాస్తుల కేంద్రం","અરજી કેન્દ્ર"],
 ["Reviews and Ideas","समीक्षाएँ और सुझाव","సమీక్షలు మరియు సూచనలు","સમીક્ષાઓ અને સૂચનો"],
 ["Course Credentials","पाठ्यक्रम प्रमाणपत्र","కోర్సు ధ్రువపత్రాలు","અભ્યાસક્રમ પ્રમાણપત્રો"],
 ["Security History","सुरक्षा इतिहास","భద్రతా చరిత్ర","સુરક્ષા ઇતિહાસ"],
 ["Home","होम","హోమ్","હોમ"],["Jobs","नौकरियाँ","ఉద్యోగాలు","નોકરીઓ"],["Coach","कोच","కోచ్","કોચ"],["Plan","योजना","ప్రణాళిక","યોજના"],["Inbox","इनबॉक्स","ఇన్‌బాక్స్","ઇનબોક્સ"],
 ["Generate","बनाएँ","సృష్టించండి","બનાવો"],["Close","बंद करें","మూసివేయండి","બંધ કરો"]
])labels.set(row[0],row);
labels.set("Pomodoro Timer",["Study Timer","अध्ययन टाइमर","చదువు టైమర్","અભ્યાસ ટાઇમર"]);
labels.set("Weekly Goals",["Weekly Goals","साप्ताहिक लक्ष्य","వారపు లక్ష్యాలు","સાપ્તાહિક લક્ષ્યો"]);
labels.set("Study Reports",["Study Reports","अध्ययन रिपोर्ट","చదువు నివేదికలు","અભ્યાસ અહેવાલ"]);
const tr=key=>{
 const label=labels.get(key)?.[lang];
 return typeof label==="string"&&label.trim()&&!/^(undefined|null)$/i.test(label.trim())?label:key
};
const focusPages=["Pomodoro Timer","Weekly Goals","Study Reports"];
for(const line of `Career Studio|करियर स्टूडियो|కెరీర్ స్టూడియో|કારકિર્દી સ્ટુડિયો
Practice Studio|अभ्यास कक्ष|అభ్యాస కేంద్రం|અભ્યાસ કેન્દ્ર
Coding Studio|कोडिंग कक्ष|కోడింగ్ కేంద్రం|કોડિંગ કેન્દ્ર
Growth Plan|प्रगति योजना|ప్రగతి ప్రణాళిక|પ્રગતિ યોજના
Group discussion|समूह चर्चा|బృంద చర్చ|જૂથ ચર્ચા
English speaking|अंग्रेज़ी बोलना|ఇంగ్లీష్ సంభాషణ|અંગ્રેજી બોલવું
Salary negotiation|वेतन पर बातचीत|వేతన చర్చ|પગારની ચર્ચા
Compare careers|करियर तुलना|కెరీర్ పోలిక|કારકિર્દીની સરખામણી
Job skill gaps|कौशल की कमी|అవసరమైన నైపుణ్యాలు|કૌશલ્યની ખામી
Debug code|कोड सुधारें|కోడ్ సరిచేయండి|કોડ સુધારો
Shared editor|साझा संपादक|ఉమ్మడి ఎడిటర్|સહિયારું સંપાદન
Git playground|Git अभ्यास|Git అభ్యాసం|Git અભ્યાસ
Company mock test|कंपनी अभ्यास परीक्षा|కంపెనీ మాక్ పరీక్ష|કંપની મોક ટેસ્ટ
Preparation report|तैयारी रिपोर्ट|సన్నద్ధత నివేదిక|તૈયારી અહેવાલ
Accountability board|समूह लक्ष्य|బృంద లక్ష్యాలు|જૂથ લક્ષ્યો
Smart revision|पुनरावृत्ति|పునశ్చరణ|પુનરાવર્તન
Interview improvements|साक्षात्कार सुधार|ఇంటర్వ్యూ మెరుగుదల|ઇન્ટરવ્યૂ સુધારણા
Customize dashboard|डैशबोर्ड बदलें|డాష్‌బోర్డ్ మార్చండి|ડેશબોર્ડ બદલો
Today’s plan|आज की योजना|ఈరోజు ప్రణాళిక|આજની યોજના
Placement Live|प्लेसमेंट लाइव|ప్లేస్‌మెంట్ లైవ్|પ્લેસમેન્ટ લાઇવ
Interview Panel|साक्षात्कार पैनल|ఇంటర్వ్యూ ప్యానెల్|ઇન્ટરવ્યૂ પેનલ
Tournament Arena|प्रतियोगिता|పోటీలు|સ્પર્ધા
Learning Network|अध्ययन समूह|అభ్యాస వేదిక|અભ્યાસ સમૂહ
Drive Rooms|भर्ती कक्ष|నియామక గదులు|ભરતી રૂમ
My Workspace|मेरा कार्यक्षेत्र|నా కార్యస్థలం|મારું કાર્યસ્થળ`.split("\n")){const row=line.split("|");labels.set(row[0],row)}
labels.set("My Agenda",["My Agenda","मेरी समय-सारणी","నా షెడ్యూల్","મારું સમયપત્રક"]);
const boostPages=["My Agenda",'Career Mentor', 'Daily Coding', 'Placement Trends'];
const studioPages=["Practice Studio","Coding Studio","Growth Plan"];
const pulsePages=["Interview Panel", "Tournament Arena", "Learning Network", "Drive Rooms", "My Workspace"];
const paths=['Placement Roadmap', 'AI Resume Studio', 'Opportunity Finder', 'Study Challenges'];
const studentExtras=["AI Placement Prediction","Daily Planner","Performance Comparison"];
const simple=window.fdeMenu.compact;
const visiblePage=name=>window.fdeMenu.visible(name)&&!hiddenModules.includes(name);
const categories=window.fdeMenu.groups;
// The interview tools retain their existing routes and data, with one shared workspace navigation.
const interviewGroups=[
 ["Preparation",["Interview prep","Interview Questions","Company Questions","Interview Experiences"]],
 ["Mock interviews",["Mock Interview Booking","AI Interview Simulator","Voice Interview","Interview Panel","AI Interview Room","Advanced Interview Practice"]],
 ["Review",["Interview Recorder","AI Interview Coach","Interview Reports"]]
];
const interviewRoutes=new Set(interviewGroups.flatMap(([,items])=>items));
function interviewWorkspaceNav(){document.querySelectorAll(".interview-workspace-nav").forEach(n=>n.remove());}
function studentNav(){
  const nav=document.getElementById("nav");
  const groups=new Map(categories.map(([name,entries])=>{
    const visible=entries.filter(n=>pages.includes(n)&&visiblePage(n)&&(n!=="Company Questions"||!visiblePage("Interview Questions")));
    return [name,name==="Interview"?visible.slice(0,1):visible]
  }));
  nav.replaceChildren();
  const favorites=state.favouritePages||=[];
  const saved=node("details");saved.open=favorites.some(visiblePage);
  saved.append(node("summary","★ Favourites"));
  for(const name of favorites.filter(name=>pages.includes(name)&&visiblePage(name))){
    const link=node("button",tr(name));link.onclick=()=>{document.body.classList.remove("drawer-visible");navigate(name);};
    saved.append(link);
  }
  const pin=node("button",favorites.includes(page)?"Remove current favourite":"+ Save current page");
  pin.onclick=()=>{
    state.favouritePages=favorites.includes(page)?favorites.filter(name=>name!==page):[...favorites,page];
    save();studentNav();toast("Favourites updated");
  };
  if(visiblePage(page))saved.append(pin);if(favorites.some(visiblePage))nav.append(saved);
  for(const [name,members] of groups){
    if(!members.length)continue;
    if(name==="Roadmap"&&members.length===1){
      const title=members[0],direct=node("button",null,"fde-direct"+(page===title?" active":""));
      direct.type="button";direct.dataset.route=title;
      direct.append(window.fdeMenu.icon(name),node("span","Roadmaps"));
      if(page===title)direct.setAttribute("aria-current","page");
      direct.onclick=()=>{document.body.classList.remove("drawer-visible");navigate(title)};
      nav.append(direct);continue;
    }
    const section=node("details");section.className="fde-section";section.dataset.section=name;
    section.open=members.includes(page)||(name==="Interview"&&interviewRoutes.has(page));
    const heading=node("summary");
    heading.append(window.fdeMenu.icon(name),node("span",tr(name)));
    section.append(heading);
    section.ontoggle=()=>{
      if(!section.open)return;
      for(const other of nav.querySelectorAll(".fde-section[open]"))if(other!==section)other.open=false;
    };
    // Group placement tools by the stage of the student journey.
    const placementStages=[
      ["Preparation",["Placement Readiness","AI Analyzer","Resume Builder","Placement Coach","Company Prep"]],
      ["Drives & exams",["Placement Drives","Placement Calendar","Campus Registration","Campus Exams","Drive Rooms","Mock Placement Drive"]],
      ["Jobs & offers",["Internships","Opportunity Finder","Application Tracker","Offer Tracker"]]
    ];
    const ordered=name==="Placement"
      ? [...placementStages.flatMap(([,items])=>items.filter(x=>members.includes(x))),...members.filter(x=>!placementStages.some(([,items])=>items.includes(x)))]
      : members;
    for(const title of ordered){
      if(name==="Placement"){
        const stage=placementStages.find(([,items])=>items.includes(title));
        if(stage&&stage[1].find(x=>members.includes(x))===title)
          section.append(node("small",tr(stage[0]),"nav-divider"));
      }
      const button=node("button",name==="Interview"?"Interview Studio":name==="Roadmap"&&title==="Placement Roadmap"?"Roadmaps":tr(title),(page===title||(name==="Interview"&&interviewRoutes.has(page))||(page==="Company Questions"&&title==="Interview Questions"))?"active":"");
      button.dataset.route=name==="Interview"?"Interview prep":title;
      button.onclick=()=>{document.body.classList.remove("drawer-visible");navigate(name==="Interview"?"Interview prep":title);};
      if(title===page||(name==="Interview"&&interviewRoutes.has(page))||(page==="Company Questions"&&title==="Interview Questions"))button.setAttribute("aria-current","page");
      section.append(button);
    }
    nav.append(section);
  }
  const controls=nav.querySelector('[data-route="Student Profile"]')?.parentElement||nav;
  if(!favorites.some(visiblePage)&&visiblePage(page))controls.append(pin);
  document.getElementById("title").textContent=page==="Interview prep"?"Interview Studio":page==="Placement Roadmap"?"Roadmaps":tr(page);
}
const refreshKey="fde.refresh.student";
function refreshDestination(){
 try{
  const raw=sessionStorage.getItem(refreshKey);
  sessionStorage.removeItem(refreshKey);
  if(!raw||performance.getEntriesByType("navigation")[0]?.type!=="reload")return null;
  const target=JSON.parse(raw);
  return pages.includes(target.page)&&Date.now()-target.time<120000?target:null
 }catch{return null}
}
let returnTo=admin?null:refreshDestination();
function setupShell(){
  const header=document.querySelector(admin?".admin-header":"main header");
  const toolbar=node("div",null,"mission-toolbar");
  const language=node("select");language.setAttribute("aria-label","Language");
  ["English","हिन्दी","తెలుగు","ગુજરાતી"].forEach((name,i)=>language.append(new Option(name,languages[i])));
  language.selectedIndex=lang;
  language.onchange=()=>{localStorage.setItem("fde.language",language.value);location.reload();};
  const search=node("input");search.type="search";search.placeholder=tr("Search pages and resources");
  search.setAttribute("aria-label",search.placeholder);
  search.placeholder+=" · Ctrl K";
  document.addEventListener("keydown",e=>{
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){
    e.preventDefault();search.focus();search.select();
   }else if(e.key==="Escape"&&document.activeElement===search){search.value="";search.blur()}
  });
  const choices=node("datalist");choices.id="mission-choices";search.setAttribute("list",choices.id);
  const welcome=node("strong",tr("Welcome"));
  const menu=node("details",null,"mission-profile");menu.append(node("summary",tr("Account")));
  const bell=node("button","🔔");bell.title=tr("Notification Center");bell.setAttribute("aria-label",bell.title);
  if(!admin){
    const toggle=node("button","☰");toggle.setAttribute("aria-label","Toggle menu");
    const small=matchMedia("(max-width:900px)"),savedSidebar="fde.sidebar.collapsed";
    document.body.classList.toggle("sidebar-hidden",!small.matches&&localStorage.getItem(savedSidebar)==="1");
    function syncMenu(){toggle.setAttribute("aria-expanded",String(small.matches?document.body.classList.contains("drawer-visible"):!document.body.classList.contains("sidebar-hidden")))}
    toggle.onclick=()=>{
     const collapsed=document.body.classList.toggle(small.matches?"drawer-visible":"sidebar-hidden");
     if(!small.matches)localStorage.setItem(savedSidebar,collapsed?"1":"0");
     syncMenu()
    };
    new MutationObserver(syncMenu).observe(document.body,{attributes:true,attributeFilter:["class"]});syncMenu();
    document.addEventListener("keydown",e=>{if(e.key==="Escape")document.body.classList.remove("drawer-visible")});
    const close=node("button","×","mission-close");close.setAttribute("aria-label","Close navigation");close.onclick=()=>document.body.classList.remove("drawer-visible");
    document.querySelector("aside").prepend(close);
    toolbar.append(toggle);
    for(const name of pages.filter(visiblePage))choices.append(new Option(name,tr(name)));
    function findPage(){
      const value=search.value.trim().toLowerCase();
      if(!value)return;
      const match=pages.filter(visiblePage).find(p=>[p,tr(p)].some(n=>n.toLowerCase()===value));
      navigate(match||"Advanced Search");
      if(!match){
        const field=document.querySelector("#placement-tools input[type=search]");
        if(field){field.value=search.value.trim();field.dispatchEvent(new Event("input"));}
      }
      search.value="";
    }
    search.onkeydown=e=>{if(e.key==="Enter")findPage();};
    search.onchange=()=>{if(pages.some(p=>visiblePage(p)&&tr(p)===search.value))findPage();};
    bell.onclick=()=>navigate("Notification Center");
    for(const name of ["Student Profile","Student ID Card","Account Security","Appearance","Settings"].filter(visiblePage)){
      const button=node("button",tr(name));button.onclick=()=>{menu.open=false;navigate(name);};menu.append(button);
    }
    studentNav();
  }else{
    const content=document.getElementById("admin-content");
    content.prepend(content.querySelector(".metric-grid"));
    const headings=Array.from(content.querySelectorAll("h2"));
    for(const heading of headings)choices.append(new Option(heading.textContent));
    search.oninput=()=>{
      if(!search.value.trim())return;
      const target=Array.from(content.querySelectorAll("h2,summary")).find(h=>h.textContent.toLowerCase().includes(search.value.toLowerCase()));
      if(target)target.scrollIntoView({block:"center"});
    };
    header.querySelector("h1").textContent=tr("Admin dashboard");
    const home=node("a",tr("Dashboard"));home.href="./";menu.append(home);
    const health=node("button",tr("System health"));
    health.onclick=()=>{location.hash="admin-system-health";};
    toolbar.append(health);
    bell.onclick=()=>location.href="./#notifications";
  }
  const signOut=node("button",tr("Sign out"));
  signOut.onclick=()=>document.getElementById(admin?"admin-signout":"fde-global-signout")?.click();
  menu.append(signOut);
  const refresh=node("button","↻ "+tr("Refresh"),"mission-refresh");
  refresh.type="button";refresh.title="Reload this page";refresh.setAttribute("aria-label",tr("Refresh"));
  const edits=new WeakSet();
  document.addEventListener("input",event=>{
    if(event.target.matches("textarea, input:not([type=search]):not([type=checkbox]):not([type=radio]), [contenteditable=true]"))edits.add(event.target)
  });
  refresh.onclick=()=>{
    const fields=document.querySelectorAll("main textarea,main input,main [contenteditable=true]");
    const timer=document.querySelector('main [role="timer"]');
    if((timer||Array.from(fields).some(f=>edits.has(f)))&&!confirm("Refresh this page? Unsaved edits may be lost and timed activities may continue."))return;
    if(!admin&&account){
      const course=document.getElementById("learning-library")?.dataset.course;
      try{sessionStorage.setItem(refreshKey,JSON.stringify({account,page,course,time:Date.now()}))}catch{}
    }
    refresh.disabled=true;
    location.reload();
  };
  window.addEventListener("pageshow",()=>{refresh.disabled=false});
  toolbar.append(welcome,search,choices,language,refresh,bell,menu);header.before(toolbar);
  document.addEventListener("click",event=>{if(!menu.contains(event.target))menu.open=false;});
  async function update(){
    const uid=account;
    if(!uid){welcome.textContent=tr("Welcome");bell.textContent="🔔";return;}
    const [profile,notices,broadcasts]=await Promise.all([
      db.from("student_profiles").select("name").eq("user_id",uid).maybeSingle(),
      db.rpc("get_active_announcements"),
      db.from("student_broadcasts").select("id",{count:"exact",head:true}).eq("is_read",false)
    ]);
    if(account!==uid)return;
    const name=profile.data?.name||sessionName;
    welcome.textContent=tr("Welcome")+(name?", "+name:"");
    const count=(notices.data||[]).filter(item=>!item.is_read).length+(broadcasts.count||0);
    bell.textContent="🔔 "+count;bell.dataset.unread=String(count>0);
    bell.setAttribute("aria-live","polite");bell.setAttribute("aria-label",tr("Notification Center")+" · "+count);
  }
  window.addEventListener("focus",update);
  setInterval(()=>{if(!document.hidden&&account)update().catch(reportError);},30000);
  return update;
}
let sessionName="";
const updateShell=setupShell();
const target=document.getElementById(admin?"admin-content":"view");
if(target){
  target.tabIndex=-1;
  const skip=node("a","Skip to content","production-skip");skip.href="#"+target.id;
  skip.onclick=e=>{e.preventDefault();target.focus();target.scrollIntoView()};document.body.prepend(skip);
}
const connectivity=node("div",null,"production-network");connectivity.setAttribute("role","status");document.body.append(connectivity);
function networkState(){
  connectivity.hidden=navigator.onLine;
  connectivity.textContent=navigator.onLine?"":"Offline · Reconnect to save online changes.";
  if(!navigator.onLine){const a=node("a"," Offline bookshelf");a.href="./bookshelf.html";connectivity.append(a)}
}
networkState();
window.addEventListener("offline",networkState);
window.addEventListener("online",()=>{networkState();if(account)updateShell().catch(reportError)});
function failedView(root,error,render){
 reportError(error);
 const notice=node("section",null,"production-failure");notice.setAttribute("role","alert");
 const message=node("p",navigator.onLine?error?.message||"This page could not load.":"You are offline. Reconnect before retrying.");
 const retry=async()=>{
  if(!root.isConnected)return;
  root.replaceChildren();
  try{await showLoading(root,render)}catch(e){failedView(root,e,render)}
 };
 notice.append(message,action("Retry loading",retry));root.append(notice);
 if(!navigator.onLine)window.addEventListener("online",()=>{if(notice.isConnected)retry()},{once:true});
}
function deferred(names,load){
 const render=async (key,root)=>{
   const owner=account,feature=await load();
   if(owner===account&&root.isConnected)return feature.views[key](root)
 };
 return {views:Object.fromEntries(names.map(name=>[name,root=>render(name,root)])),panels:[]}
}

async function showLoading(root,render){
  const loading=node("div",null,"insight-loading");loading.setAttribute("role","status");loading.setAttribute("aria-label","Loading");
  for(let n=0;n<3;n++)loading.append(node("span"));
  const timer=setTimeout(()=>root.prepend(loading),170);
  try{await render(root)}finally{clearTimeout(timer);loading.remove()}
}
const interviewPageInfo={
 "Interview Questions":["Question workspace","Generate tailored practice questions or browse the company question bank."],
 "Company Questions":["Question workspace","Browse company practice questions and answer hints."],
 "Interview Experiences":["Experience library","Read approved experiences or share preparation tips for review."],
 "Mock Interview Booking":["Available interview slots","Review and book available mock interview sessions."],
 "AI Interview Simulator":["Interview setup","Choose a round and target role to generate a practice question."],
 "Voice Interview":["Voice practice","Choose your language and round, then practice your spoken answer."],
 "Interview Panel":["Interview studio","Set your practice mode and provide context for your session."],
 "AI Interview Room":["Practice room","Prepare answers, review feedback and compare your resume."],
 "Interview Recorder":["Answer recorder","Record and review your interview answers."],
 "AI Interview Coach":["Answer coaching","Review a question and your answer for specific feedback."],
 "Interview Reports":["Your interview reports","Review feedback from your completed practice interviews."]
};
function mount(){
  if(!admin){
    document.documentElement.dataset.dashboardAccent=state.dashboardAccent||"Teal";
    studentNav();
    interviewWorkspaceNav();
    if(page!=="Dashboard"||account)dashboardLayout();
  }
  if(!admin&&page==="Interview prep"){
    const host=document.getElementById("placement-tools");
    if(!host)return;
    host.replaceChildren();
    if(!account){host.append(node("p","Sign in to use Interview Studio."));return;}
    interviewStudio(host,{account,generateLocal});return;
  }
  const host=admin||document.getElementById("placement-tools");
  if(!host)return;
  const root=node("div");
  const interviewInfo=!admin&&interviewPageInfo[page];
  if(interviewInfo)root.className="interview-workspace";
  host.replaceChildren(root);
  const campus=campusTools({db,node,field,action,checked,table,account,admin,generateLocal,navigate,toast});
  const options={db,account,node,action,field,table,checked,navigate,generateLocal,resumePicker,day,persist:()=>save()};
  const ops=operations(options);
  const loadPaths=async()=> (await import("./pathways.js?v=topscan2")).pathways({...options,state:admin?{}:state});
  const pathsUI=deferred(paths,loadPaths);
  const adminPath=key=>async root=>{
    const id=account,mod=await loadPaths();
    if(admin&&id===account&&root.isConnected)return mod[key](root)
  };
  const extras=deferred(studentExtras,async()=> (await import("./next-study.js")).extras({...options,state,readinessEstimate}));
  const study=deferred(focusPages,async()=> (await import("./focus.js")).focus(options));
  const loadHub=async()=> (await import("./insights.js")).insights(options);
  const loadCenter=async()=> (await import("./career-center.js")).careerCenter(options);
  const loadAcademy=async()=> (await import("./academy.js")).academy(db,options.account,{admin,navigate,generateLocal,resumePicker,runExercise});
  const hub=deferred(insightPages,loadHub);
  const loadPulse=async()=> (await import("./pulse.js")).pulse({...options,admin,state,mobile,loadCenter,groups:categories.map(x=>x[0])});
  const live=deferred(pulsePages,loadPulse);
  const loadStudio=async()=> (await import("./studio.js")).studio({...options,state:admin?{}:state,tr});
  const studio=deferred(studioPages,loadStudio);
  const loadBoost=async()=> (await import("./boost.js")).boost({...options,state});
  const careerBoost=deferred(boostPages,loadBoost);
  const agenda=deferred(["My Agenda"],async()=>{const mod=await import("./agenda.js");return {views:{"My Agenda":root=>mod.agenda(root,options)}}});
  const work=workshop({db,account,node,action,field,table,checked,navigate,generateLocal,resumePicker});
  const pro=careerRelease({db,account,admin,record:work.record,node,field,action,table,checked,generateLocal,resumePicker,navigate,persist:()=>save()});
  const plus=suite(db,account,{admin,generateLocal,resumePicker,navigate});
  if(!admin&&hiddenModules.includes(page)){root.append(node("p","This page has been turned off by the placement office."));return;}
  const release=launch(db,account,{admin,navigate,generateLocal,resumePicker,tr});
  const learn=deferred(academyPages,loadAcademy);
  const center=deferred(["Career Center"],async()=>({views:{"Career Center":(await loadCenter()).home}}));
  const view=admin?analytics:(page==="Account and Alerts"?ops.accountPage:page==="AI Settings"?ops.ai:pathsUI.views[page]||extras.views[page]||study.views[page]||agenda.views[page]||careerBoost.views[page]||studio.views[page]||live.views[page]||center.views[page]||views[page]||campus.views[page]||pro.views[page]||plus.views[page]||release.views[page]||learn.views[page]||work.views[page]||hub.views[page]);
  if(interviewInfo){
    const heading=node("div",null,"interview-section-heading"),copy=node("div");
    copy.append(node("small","INTERVIEW WORKSPACE"),node("h2",interviewInfo[0]),node("p",interviewInfo[1]));
    heading.append(copy);
    if(view!==simulator){const refresh=action(tr("Refresh"),mount);refresh.className="interview-refresh";heading.append(refresh)}
    root.append(heading);
  }else if(admin){
    const hero=node("header",null,"placement-admin-heading");
    hero.append(node("small","ADMIN WORKSPACE"),node("h2","Learning management"),node("p","Manage courses and attendance. Student progress and roadmaps are available in the admin navigation."));
    root.append(hero);
  }else root.append(node("h2",page==="Placement Roadmap"?"Roadmaps":tr(page)));
  if(view!==heatmap&&view!==simulator&&!account){
    root.append(node("p","Sign in to access this page."));return;
  }
  if(!interviewInfo&&view!==simulator&&(admin||page!=="Campus Exams"))root.append(action(tr("Refresh"),mount));

  if(admin){
    let healthPanel=document.getElementById("admin-system-health");
    if(!healthPanel){
      healthPanel=node("section",null,"panel");healthPanel.id="admin-system-health";
      healthPanel.classList.add("admin-page-hidden");
      document.getElementById("admin-content").append(healthPanel);
    }
    healthPanel.replaceChildren();
    const healthDetails=node("details");healthDetails.id="mission-health";
    healthDetails.append(node("summary","System health checks"));
    healthPanel.append(healthDetails);
    let healthLoaded=false;
    healthDetails.ontoggle=()=>{
      if(healthDetails.open&&!healthLoaded&&account){
        healthLoaded=true;
        const content=node("div");healthDetails.append(content);
        showLoading(content,systemHealth).catch(error=>failedView(content,error,systemHealth));
      }
    };
    if(location.hash==="#admin-system-health")healthDetails.open=true;
    const shortcuts=node("div",null,"manage-shortcuts"),destinations=new Map();
    root.append(shortcuts);
    const storageKey="fde.adminLayout."+account,saved=JSON.parse(localStorage.getItem(storageKey)||"[]"),panels=node("div",null,"placement-admin-panels");
    const controls=node("div",null,"placement-admin-controls"),search=node("input"),category=node("select"),countLabel=node("p");
    search.type="search";search.placeholder="Search admin tools";search.setAttribute("aria-label","Search admin tools");
    category.setAttribute("aria-label","Filter tool category");
    for(const name of ["All tools","Learning","People","Placement","System"])category.add(new Option(name,name));
    function toolCategory(title){
      if(/course|syllabus|certificate|learning|study|roadmap|exam|quiz/i.test(title))return "Learning";
      if(/student|user|attendance|mentor|faculty|recruiter|interview|access|activity|inactivity/i.test(title))return "People";
      if(/system|health|database|audit|security|backup|notification|announcement/i.test(title))return "System";
      return "Placement";
    }
    function filterPanels(){
      let shown=0;
      for(const p of panels.children){
       const match=(!search.value||p.dataset.title.toLowerCase().includes(search.value.trim().toLowerCase()))&&(category.value==="All tools"||p.dataset.category===category.value);
       p.hidden=!match;if(match)shown++;
      }
      countLabel.textContent=shown+" tools";
    }
    search.oninput=filterPanels;category.onchange=filterPanels;
    controls.append(search,category,countLabel);
    const reorder=node("div",null,"placement-admin-reorder");
    reorder.append(node("small","Drag tool headings or use Alt + Up / Down to reorder."),action("Restore order",()=>{localStorage.removeItem(storageKey);mount()}));
    root.append(panels);
    const addPanels=entries=>{
    for(const [title,renderPanel] of entries){
      if(!["Course management and certificates","Attendance records"].includes(title))continue;
      if(renderPanel!==systemHealth&&!window.fdeMenu.panels.has(title))continue;
      const panel=node("details");
      if(renderPanel===systemHealth)panel.id="mission-health";
      if(title==="Course management and certificates")panel.id="admin-courses";
      if(title==="Attendance records")panel.id="admin-attendance-tools";
      const heading=node("summary",title);heading.draggable=true;panel.dataset.title=title;panel.dataset.category=toolCategory(title);
      heading.ondragstart=e=>e.dataTransfer.setData("text/plain",title);
      heading.ondragover=e=>e.preventDefault();
      heading.ondrop=e=>{
        e.preventDefault();
        const all=[...panels.children],src=all.find(p=>p.dataset.title===e.dataTransfer.getData("text/plain"));
        if(src&&src!==panel){
          panels.insertBefore(src,all.indexOf(src)<all.indexOf(panel)?panel.nextSibling:panel);
          localStorage.setItem(storageKey,JSON.stringify([...panels.children].map(p=>p.dataset.title)))
        }
      };
      heading.setAttribute("aria-keyshortcuts","Alt+ArrowUp Alt+ArrowDown");
      heading.onkeydown=e=>{
       if(!e.altKey||!["ArrowUp","ArrowDown"].includes(e.key))return;
       e.preventDefault();
       const target=e.key==="ArrowUp"?panel.previousElementSibling:panel.nextElementSibling;
       if(!target)return;
       panels.insertBefore(panel,e.key==="ArrowUp"?target:target.nextSibling);
       heading.focus();localStorage.setItem(storageKey,JSON.stringify([...panels.children].map(p=>p.dataset.title)))
      };
      panel.append(heading);panels.append(panel);filterPanels();
      let loading;
      function ensureLoaded(){
        if(!loading){
          panel.dataset.loaded="true";
          const content=node("div");panel.append(content);
          loading=showLoading(content,renderPanel).catch(error=>failedView(content,error,renderPanel));
        }
        return loading
      }
      panel.ontoggle=()=>{if(panel.open)ensureLoaded()};
      destinations.set(title,async target=>{
        search.value="";category.value="All tools";filterPanels();
        panel.open=true;await ensureLoaded();
        if(!panel.isConnected)return;
        const key=target==="create"?"full":target==="all-courses"?"browse":target;
        const box=panel.querySelector('[data-manage="'+key+'"]')||panel;
        if(box.tagName==="DETAILS")box.open=true;
        if(target==="create")box.querySelector("select")?.dispatchEvent(new Event("new-course"));
        if(target==="all-courses")box.querySelector('[data-course-action="all"]')?.click();
        box.scrollIntoView({block:"start"});
        (box.querySelector("select")||heading).focus({preventScroll:true})
      });
    }
    };
    addPanels([["Operations center",ops.control],["Course management and certificates",async r=>{
     const m=await import("./learning.js?v=portfolio1");if(account===options.account&&r.isConnected)await m.courseAdmin(r,options)
    }],["Department rankings",adminPath("rankings")],["Suspicious activity alerts",adminPath("alerts")],["Monthly placement reports",adminPath("monthly")],["Bulk student management",adminPath("approvals")],["Approvals and inactivity alerts",work.approvals],["Admin audit history",work.audit],...release.panels,...plus.panels,...pro.panels,["Online users",hire.online],["Recruiter and faculty access",hire.permissions],["Student comparison",hire.compare],["Historical placement estimates",baselines],...campus.panels,["Database export",backupPanel],["Student feedback",ratings],["Targeted announcements",broadcastPanel],["Admin Report Center",reportCenter],["Manage contests",contests],["Attendance records",attendance],["Mentors and moderation",controls]]);
    for(const [title,section,items] of [
      ["Attendance","Attendance records",[["Add or edit attendance","register"]]],
      ["Courses","Course management and certificates",[["Target role","browse"],["See all courses","all-courses"],["Add course","create"],["Edit content","content"],["Edit syllabus","syllabus"],["Edit course & files","full"]]]
    ]){
      const open=destinations.get(section);if(!open)continue;
      const group=node("div");group.append(node("h3",title));
      for(const [label,target] of items)group.append(action(label,()=>open(target)));
      shortcuts.append(group)
    }
    const restoreOrder=()=>{
      for(const name of saved){
        const panel=[...panels.children].find(n=>n.dataset.title===name);
        if(panel)panels.append(panel)
      }
    };
    restoreOrder();
    if(account)Promise.allSettled([loadCenter(),loadStudio()]).then(results=>{
      if(!panels.isConnected||options.account!==account)return;
      for(const result of results){
       if(result.status==="fulfilled")addPanels(result.value.panels);
       else{reportError(result.reason);root.append(action("Reload missing admin panels",mount))}
      }
      restoreOrder()
    })
  }
  showLoading(root,view).catch(error=>failedView(root,error,view));
}
window.addEventListener("fde-nav",()=>{if(account&&!admin)launchShell(db,account,false,tr,navigate).catch(reportError)});
window.placementTools={mount,generate:generateLocal,learning:()=>account&&!admin?{db,account,generate:generateLocal}:null};
mount();
if(db)db.auth.onAuthStateChange((_event,session)=>{
  const id=session?.user?.id||null;
  sessionName=session?.user?.email?.split("@")[0]||"";
  if(account!==id){
    stopWatch?.();stopMaintenance?.();stopGuard?.();stopFocus?.();hiddenModules=[];account=id;window.fdeAI?.setUser(id);setTimeout(()=>{
     if(account!==id)return;
     window.dispatchEvent(new Event("fde-learning-session"));
     const destination=returnTo;returnTo=null;
     if(id&&!admin&&destination?.account===id){
       if(destination.page==="Courses"&&typeof destination.course==="string")window.fdeOpenCourse=destination.course;
       navigate(destination.page)
     }else if(id&&!admin&&location.hash==="#notifications"&&pages.includes("Notification Center")){
       history.replaceState(null,"",location.pathname+location.search);
       navigate("Notification Center")
     }else mount();
     updateShell();
     if(id&&!admin)db.rpc("is_fde_admin").then(r=>{if(account===id)stopMaintenance=maintenance(db,r.data===true)});
     if(id)stopGuard=guard(db,id,config=>{
       if(account!==id||admin)return;
       hiddenModules=config.hidden.filter(name=>optionalPages.includes(name)&&name!=="Session Manager");
       studentNav();if(hiddenModules.includes(page))mount();
     });
     if(id&&!admin)import("./focus.js").then(mod=>{
      if(account===id){stopFocus?.();stopFocus=mod.watchFocus({db,account:id,node,navigate})}
     }).catch(reportError);
     if(id)launchShell(db,id,admin,tr,navigate).catch(reportError);
     else document.getElementById("launch-mobile")?.remove();
     if(id)stopWatch=hire.watch(id,title=>{
      if(account!==id)return;
      toast(title);updateShell();
      if(!admin&&page==="Notification Center"){
       const old=document.getElementById("live-inbox");if(old)inbox(old.parentNode,old);
      }
     });
    },0);
  }
});
