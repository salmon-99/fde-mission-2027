import {careerDoc} from "./career-doc.js";
export function boost({db,account,node,action,field,table,checked,navigate,generateLocal,resumePicker,day,state}){
 const read=async q=>checked(await q),from=t=>db.from("career_"+t),jump=(n,label=n)=>action(label,()=>navigate(n));
 function box(r,title,msg){const b=node("section",null,"pulse-box studio");b.append(node("h3",title));if(msg)b.append(node("p",msg));r.append(b);return b}
 function ai(root){
  const b=box(root,"Personal placement mentor","Answers use Ollama on this device. Check your facts before sharing a resume.");
  const modes=[
   ["Personal mentor","Target role, available hours, obstacles","Coach this student. Build a realistic 7-day plan with one measurable goal per day. Use the supplied progress."],
   ["Resume writer","Target role and job description","Write a concise resume body in plain text using uppercase section titles on separate lines. Preserve only documented facts. No invented dates, names or numbers. Omit contact header and any introductory text."],
   ["Interview comparison","Interview question","Provide an illustrative strong answer, compare the student's answer on correctness, structure and clarity, quote specific omissions and give a revised answer. Never invent personal experience."],
   ["Project ideas","Interests, tech stack and timeline","Recommend three achievable portfolio projects ranked by fit, with deliverables, milestones, datasets and success criteria."],
   ["English trainer","Paste a paragraph or speaking transcript","Correct grammar sentence by sentence. Explain changes, give five useful vocabulary upgrades with examples, then a short fill-in-the-blank exercise without answers."]
  ];
  const mode=field(b,"Tool","select",modes.map(x=>x[0])),input=field(b,"Your context","textarea"),more=node("div");b.append(more);
  const answer=field(more,"Your interview answer","textarea"),cv=node("div");b.append(cv);
  const resume=resumePicker(cv).text,name=field(cv,"Full name"),contact=field(cv,"Contact details"),theme=field(cv,"PDF design","select",["Coastal","Executive","Classic"]);
  const result=field(b,"Editable result","textarea"),status=node("p");status.setAttribute("role","status");result.rows=14;
  let history=[],version=0;
  const download=action("Download resume PDF",()=>{if(!name.value.trim())throw Error("Enter your name.");careerDoc("Resume",name.value,contact.value,result.value,theme.value)});
  const run=action("Generate",async()=>{
   const i=mode.selectedIndex,context=input.value.trim(),id=++version;
   if(!context||i===2&&!answer.value.trim()||i===1&&!resume.value.trim())throw Error("Fill in the context and required text first.");
   const prompt=modes[i][2]+"\n"+context+(i===0?"\nProblems completed: "+Object.values(state.codingPractice||{}).filter(Boolean).length+"\nPrevious turns: "+JSON.stringify(history.slice(-3)):i===1?"\nFacts: "+resume.value:i===2?"\nStudent answer: "+answer.value:"");
   const out=await generateLocal(prompt,status);if(id!==version)return;result.value=out;
   if(i===0){history.push([context,out]);input.value="";input.placeholder="Ask your follow-up question";run.textContent="Continue"}
  });
  function reset(){version++;history=[];run.textContent="Generate";result.value=input.value=answer.value="";const i=mode.selectedIndex;input.placeholder=modes[i][1];cv.hidden=download.hidden=i!==1;more.hidden=i!==2}
  b.append(run,download,action("Start over",reset),jump("AI Settings"),status);mode.onchange=reset;reset()
 }
 const tasks=[
 ["Arrays","Two Sum","two-sum","Pair with given sum","key-pair5616"],
 ["Strings","Valid Anagram","valid-anagram","Anagram","anagram-1587115620"],
 ["Stacks","Valid Parentheses","valid-parentheses","Parenthesis Checker","parenthesis-checker2744"],
 ["Lists","Reverse Linked List","reverse-linked-list","Reverse a linked list","reverse-a-linked-list"],
 ["Trees","Maximum Depth","maximum-depth-of-binary-tree","Height of Binary Tree","height-of-binary-tree"],
 ["Search","Binary Search","binary-search","Binary Search","binary-search-1587115620"],
 ["Dynamic programming","Climbing Stairs","climbing-stairs","Count ways to reach the nth stair","count-ways-to-reach-the-nth-stair-1587115620"]
 ];
 async function daily(root){
  const b=box(root,"Today’s coding pair","Practice on either platform, then rate your recall to set the next review.");
  const choice=field(b,"Focus","select",["Daily rotation",...tasks.map(x=>x[0])]),links=node("div");
  function draw(){
   const t=tasks[choice.selectedIndex?choice.selectedIndex-1:Math.floor(Date.parse(day())/86400000)%tasks.length];links.replaceChildren(node("h4",t[0]+" · "+day()));
   for(const [label,url] of [["LeetCode · "+t[1],"https://leetcode.com/problems/"+t[2]+"/"],["GeeksforGeeks · "+t[3],"https://www.geeksforgeeks.org/problems/"+t[4]+"/1"]]){
    const a=node("a",label);a.href=url;a.rel="noopener noreferrer";a.target="_blank";links.append(a,node("br"))
   }
   for(const score of ["Retry","Good","Easy"])links.append(action(score,()=>rate(t[0],score)))
  }
  choice.onchange=draw;draw();b.append(links,jump("Code Lab","Open coding workspace"),jump("SQL Playground"),jump("Tournament Arena"));
  const review=box(root,"DSA review schedule","Retry resets to tomorrow. Good doubles the interval. Easy triples it, up to 90 days."),list=node("div");
  const custom=field(review,"Custom topic");review.append(action("Schedule tomorrow",()=>rate(custom.value.trim(),"Retry")),list);
  let rows=[];
  async function rate(topic,score){
   if(!topic)throw Error("Enter a topic.");
   const old=rows.find(x=>x.topic===topic),interval_days=score==="Retry"?1:Math.min(90,(old?.interval_days||1)*(score==="Good"?2:3)),date=new Date();date.setDate(date.getDate()+interval_days);
   const data={interval_days,due:day(date)};
   await read(old?from("reviews").update(data).eq("student",account).eq("topic",topic):from("reviews").insert({...data,topic}));await refresh()
  }
  async function refresh(){
   rows=await read(from("reviews").select("*").order("due"));list.replaceChildren();
   for(const row of rows){const p=box(list,row.topic,(row.due<=day()?"Due now · ":"Next · ")+row.due);for(const s of ["Retry","Good","Easy"])p.append(action(s,()=>rate(row.topic,s)))}
  }
  await refresh();
  const cert=box(root,"Contest certificates","A fully passing submission within the contest window earns one certificate per challenge.");
  const [awards,profile]=await Promise.all([read(from("awards").select("*").order("issued",{ascending:false})),read(db.from("campus_students").select("full_name,roll_no,status").eq("student",account).maybeSingle())]);
  if(!awards.length)cert.append(node("p","No certificates yet."));
  for(const a of awards)cert.append(action("Download · "+a.title,()=>careerDoc("Contest-"+a.id,"Certificate of Completion","FDE MISSION 2027   /   CODING CONTEST","\nPRESENTED TO\n"+(profile?.status==="Approved"?profile.full_name+" · "+profile.roll_no:"Student "+account)+"\n\nFor passing all test cases in\n"+a.title+"\n\nISSUED\n"+a.issued.slice(0,10)+"\n\nCERTIFICATE ID\n"+a.id,"Executive")))
 }
 async function charts(root,admin=false){
  const b=box(root,"Company placement trends",admin?"All applications by drive deadline year. Refreshes every 15 seconds.":"Published results by drive deadline year. Average salary appears for groups with at least three students with reported offers.");
  const filter=field(b,"Filter by company"),out=node("div"),stamp=node("small");b.append(out,stamp);
  let rows=[],busy=false;
  function draw(){
   const data=rows.filter(r=>r.company.toLowerCase().includes(filter.value.toLowerCase()));out.replaceChildren();
   if(!data.length){out.append(node("p","No matching placement results yet."));return}
   const sum=k=>data.reduce((v,x)=>v+Number(x[k]),0),peak=Math.max(1,...data.map(x=>+x.applications));
   out.append(node("h4",sum("offers")+" selected · "+sum("applications")+" applications"));
   for(const r of data){
    const row=node("div",null,"career-bars"),bar=node("div"),fill=node("div");
    row.append(node("strong",r.company+" · "+r.yr),node("p",r.offers+" selected / "+r.applications+" records · Average annual offer "+(r.mean_inr==null?"—":"₹"+Number(r.mean_inr).toLocaleString("en-IN"))));
    bar.style.width=100*r.applications/peak+"%";fill.style.width=100*r.offers/r.applications+"%";bar.append(fill);row.append(bar);out.append(row)
   }
  }
  async function sync(){if(busy)return;busy=true;try{rows=await read(db.rpc("career_stats"));draw();stamp.textContent="Updated "+new Date().toLocaleTimeString()}catch(e){stamp.textContent="Could not refresh · "+e.message}finally{busy=false}}
  filter.oninput=draw;b.append(action("Refresh trends",sync));await sync();
  if(admin){const timer=setInterval(()=>{if(!b.isConnected)clearInterval(timer);else if(!document.hidden&&b.getClientRects().length)sync()},15000)}
 }
 async function placement(root){
  const tools=box(root,"Placement passport and alerts","Update your academics in Application Centre. Matches for approved students are checked every 15 minutes and delivered to the Notification Center.");
  tools.append(jump("Learning Passport","Download placement passport"),jump("Application Centre"),jump("Notification Center"));
  await charts(root);
  const wa=box(root,"WhatsApp placement alerts","Optional for approved students with a verified Supabase phone. Sends a generic WhatsApp notice for new inbox updates. You can unsubscribe at any time.");
  const current=await read(from("whatsapp").select("student").eq("student",account).maybeSingle());
  if(current?.student){wa.append(action("Unsubscribe",async()=>{await read(from("whatsapp").delete().eq("student",account));wa.replaceChildren(node("p","Unsubscribed."))}));return}
  const cfg=await read(db.functions.invoke("notify",{body:{}}));
  if(!cfg.whatsappReady){wa.append(node("p","WhatsApp is awaiting provider configuration."));return}
  const {user}=await read(db.auth.getUser());
  if(!user.phone_confirmed_at||!user.phone){wa.append(node("p","Verify a phone number with Supabase Auth before subscribing."));return}
  wa.append(action("Subscribe · ending "+user.phone.slice(-4),async()=>{if(!confirm("Receive WhatsApp notices on your verified number?"))return;await read(from("whatsapp").insert({student:account}));root.replaceChildren();await placement(root)}))
 }
 return {views:{"Career Mentor":ai,"Daily Coding":daily,"Placement Trends":placement},panels:[["Live company analytics",r=>charts(r,true)]]}
}
