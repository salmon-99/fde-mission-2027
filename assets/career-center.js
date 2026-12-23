const groups=[
 ["Interview and resume",["Voice Interview","AI Resume Scoring","AI Study Planner","AI Coding Assistant","Interview Reports",["Job description match","AI Practice Studio"]]],
 ["Coding practice",[["LeetCode and GFG sync","Coding Profiles"],["GitHub contributions","Coding Profiles"],"Coding Battle","Daily Challenge","Company Prep","Code Lab"]],
 ["Student services",["Placement Readiness Estimate","Student ID Card","Course Credentials","Student Leaderboard",["Study partners","partners"],"Public Portfolio"]],
 ["Placement tools",[["Recommended jobs","recommend"],["Application timeline","Application Centre"],["Compare salaries","salary"],["Interview slots","Hiring Desk"],["Verify offer PDF","letters"],"Alumni Sessions"]]
];
export function careerCenter({db,account,node,action,field,table,checked,navigate,hire}){
 const run=async q=>checked(await q),rows=(t,cols="*")=>run(db.from(t).select(cols));
 const section=(p,s)=>{const b=node("section",null,"hire-box");b.append(node("h3",s));p.append(b);return b};
 const time=v=>new Date(v).toLocaleString("en-IN");
 const tokens=v=>[...new Set((v||"").toLowerCase().match(/[a-z0-9][a-z0-9+#.]*/g)?.map(t=>t.replace(/\.+$/,"")).filter(t=>t.length>1&&!["and","the","for","with","from"].includes(t))||[])];
 const overlap=(input,source)=>tokens(input).filter(t=>tokens(source).includes(t));
 function home(root){
  const pane=node("div"),grid=node("div");
  grid.style.cssText="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(310px,100%),1fr));gap:14px";
  root.append(node("p","Choose a tool to practice, find a study partner or check your next placement step."),grid,pane);
  for(const [group,links] of groups){
   const b=section(grid,group);
   for(const item of links){
    const [text,name]=Array.isArray(item)?item:[item,item];
    const button=action(text+" →",async()=>{
     const render={partners,recommend,salary,letters}[name];
     if(!render)return navigate(name);
     const target=node("div");pane.replaceChildren(target);target.tabIndex=-1;target.focus();
     try{await render(target)}catch(e){target.append(node("p",e.message))}
    });
    button.style.cssText="display:block;width:100%;margin:4px 0;text-align:left;padding:10px 14px";
    b.append(button);
   }
  }
 }
 async function partners(root){
  const b=section(root,"Study partners"),profiles=await rows("cc_partners"),mine=profiles.find(x=>x.owner===account);
  b.append(node("p","Search privately or share a profile with signed-in members. Use a study group name for contact. Keep personal details private."));
  const name=field(b,"Nickname"),skills=field(b,"Topics separated by commas"),slot=field(b,"Study time (IST)","select",["Flexible","Morning","Afternoon","Evening"]),group=field(b,"Study group name");
  name.value=mine?.nickname||"";skills.value=mine?.topics||"";slot.value=mine?.availability||"Flexible";group.value=mine?.meetup||"";
  const results=node("div");
  function draw(){
   results.replaceChildren();
   const matches=profiles.filter(p=>p.owner!==account).map(p=>{
    const common=overlap(skills.value,p.topics),fit=[slot.value,"Flexible"].includes(p.availability)||slot.value==="Flexible";
    return {p,common,score:common.length*2+Number(fit)}
   }).filter(m=>m.common.length).sort((a,b)=>b.score-a.score);
   if(!matches.length)return results.append(node("p","No shared topics yet. Try another topic."));
   table(results,["Partner","Shared topics","Time","Study group"],matches.map(({p,common})=>[p.nickname,common.join(", "),p.availability,p.meetup]));
  }
  skills.oninput=slot.onchange=draw;
  b.append(action("Publish profile",async()=>{
   if(!confirm("Share this nickname, study time, topics and group with signed-in members?"))return;
   await run(db.from("cc_partners").upsert({owner:account,nickname:name.value.trim(),topics:skills.value.trim(),availability:slot.value,meetup:group.value.trim(),updated:new Date().toISOString()}));
   root.replaceChildren();await partners(root)
  }),action("Open study groups",()=>navigate("Study Groups")));
  if(mine)b.append(action("Remove profile",async()=>{await run(db.from("cc_partners").delete().eq("owner",account));root.replaceChildren();await partners(root)}));
  b.append(results);draw();
 }
 async function recommend(root){
  const b=section(root,"Jobs and internships"),skills=field(b,"Skills or role keywords"),kind=field(b,"Role type","select",["All","Internship","Job"]),view=node("div");
  const [jobs,profile]=await Promise.all([rows("placement_drives"),run(db.from("student_profiles").select("skills").eq("user_id",account).maybeSingle())]);
  skills.value=profile?.skills||"";
  b.append(node("p","Ranked by matching words in the role and eligibility text. Internship labels use the role title. Check eligibility before applying."),view,action("Register for a drive",()=>navigate("Campus Registration")));
  function draw(){
   view.replaceChildren();
   const today=new Date(Date.now()+19800000).toISOString().slice(0,10);
   const choices=jobs.filter(j=>j.published&&j.deadline>=today&&(kind.value==="All"||(/intern/i.test(j.role)?"Internship":"Job")===kind.value)).map(j=>({j,matched:overlap(skills.value,j.role+" "+j.eligibility)})).sort((a,b)=>b.matched.length-a.matched.length||a.j.deadline.localeCompare(b.j.deadline));
   if(!choices.length)return view.append(node("p","No open drives for this filter."));
   for(const {j,matched} of choices){
    const c=section(view,j.company+" · "+j.role);
    c.append(node("p","Apply by "+j.deadline+" · "+(matched.join(", ")||"No keyword match")),node("p",j.eligibility));
    if(/^https:\/\//i.test(j.application_url)){const a=node("a","Open application");a.href=j.application_url;a.target="_blank";a.rel="noopener noreferrer";c.append(a)}
   }
  }
  skills.oninput=kind.onchange=draw;draw()
 }
 function salary(root){
  const b=section(root,"Compare annual packages"),items=[],output=node("div");
  b.append(node("p","Enter annual amounts in INR. First-year cash assumes full variable pay and excludes equity and tax."));
  const money=v=>v.toLocaleString("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0});
  function draw(){
   output.replaceChildren();
   table(output,["Company","Monthly fixed","Recurring annual","First-year cash"],items.map(([n,f,v,j],i)=>[n.value||"Offer "+(i+1),money(+f.value/12),money(+f.value + +v.value),money(+f.value + +v.value + +j.value)]))
  }
  function add(){
   const c=section(b,"Offer "+(items.length+1)),inputs=[field(c,"Company"),...["Fixed pay","Variable pay","Joining bonus"].map(l=>field(c,l,"number"))];
   for(const x of inputs){if(x.type==="number")x.min=0;x.oninput=()=>{if(+x.value<0&&x.type==="number")x.value=0;draw()}}
   items.push(inputs);draw()
  }
  add();add();root.append(action("Add offer",add),output)
 }
 async function letters(root,admin=false){
  const b=section(root,admin?"Register verified originals":"Check your offer letter");
  b.append(node("p","The PDF stays on this device. Exact file matching relies on an administrator independently confirming the original with the employer. Re-saving a PDF can change its fingerprint."));
  const [apps,registered,jobs,students]=await Promise.all([run(db.from("campus_applications").select("*").eq("result","Selected")),rows("cc_letters"),rows("placement_drives"),admin?rows("campus_students"):[]]);
  for(const a of apps.filter(x=>admin||x.student===account)){
   const d=jobs.find(j=>j.id===a.drive),s=students.find(y=>y.student===a.student),ref=registered.find(l=>l.application===a.id);
   const c=section(b,(admin?(s?s.full_name+" · "+s.roll_no:a.student)+" · ":"")+(d?d.company+" · "+d.role:a.id));
   c.append(node("p",ref?"Registered "+time(ref.recorded):"No verified original on file."));
   if(!admin&&!ref)continue;
   const file=field(c,"Offer PDF (up to 10 MB)","file"),status=node("p");file.accept="application/pdf";file.onchange=()=>status.textContent="";
   c.append(action(admin?"Register confirmed original":"Verify exact match",async()=>{
    const f=file.files[0];if(!f||f.size>10485760||await f.slice(0,5).text()!=="%PDF-")throw Error("Select a PDF up to 10 MB.");
    const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",await f.arrayBuffer())),v=>v.toString(16).padStart(2,"0")).join("");
    if(admin){
     if(!confirm("Confirmed directly with the employer? This will replace any previous fingerprint for this offer."))return;
     await run(db.from("cc_letters").upsert({application:a.id,fingerprint,recorded:new Date().toISOString()}));root.replaceChildren();await letters(root,true);
    }else{
     const latest=await run(db.from("cc_letters").select("fingerprint").eq("application",a.id).maybeSingle());
     status.textContent=!latest?"Verification withdrawn.":latest.fingerprint===fingerprint?"Exact match with the registered original.":"Files differ. Ask the placement office to review."
    }
   }),status);
   if(admin&&ref)c.append(action("Withdraw verification",async()=>{if(confirm("Withdraw this verification?")){await run(db.from("cc_letters").delete().eq("application",a.id));root.replaceChildren();await letters(root,true)}}))
  }
  if(!apps.length)b.append(node("p","No selected applications yet."));
 }
 async function reports(root){
  root.append(node("p","Previous Monday through Sunday in India. New reports are scheduled for Monday at 7 AM IST."));
  const all=await run(db.from("cc_reports").select("week_start,created").order("week_start",{ascending:false}));
  if(!all.length)root.append(node("p","No reports available."));
  for(const r of all)root.append(action("Download PDF · week of "+r.week_start,async()=>{
   const result=await run(db.from("cc_reports").select("document").eq("week_start",r.week_start).single());
   const a=node("a");a.download="placement-"+r.week_start+".pdf";a.href=URL.createObjectURL(new Blob([result.document],{type:"application/pdf"}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }))
 }
 async function inbox(root){
  const view=node("div"),status=node("p"),key="fde.inbox."+account;
  let latest=0;
  async function draw(){
   const [alerts,grievances,students,logs]=await Promise.all([run(db.rpc("admin_security_alerts",{p_days:7})),rows("campus_grievances","id,status,created_at"),rows("campus_students","student,full_name,status"),run(db.rpc("admin_recent_user_activity",{p_limit:100,p_offset:0}))]);
   view.replaceChildren();
   const events=[...alerts.map(a=>[a.occurred_at,a.alert_type,a.user_email]),...grievances.filter(g=>g.status==="Open").map(g=>[g.created_at,"Open grievance",g.id])].sort((a,b)=>Date.parse(b[0])-Date.parse(a[0]));
   latest=Math.max(0,...events.map(e=>Date.parse(e[0])));
   const pending=students.filter(s=>s.status==="Pending");
   status.textContent=events.filter(e=>Date.parse(e[0])>Number(localStorage.getItem(key))).length+" new alerts · "+pending.length+" pending registrations · refreshed "+time(Date.now());
   table(view,["When","Review signal","Account or case"],events.map(e=>[time(e[0]),e[1],e[2]]));
   if(pending.length)view.append(node("p","Awaiting approval · "+pending.map(s=>s.full_name).join(", ")));
   const b=section(view,"Activity timeline · last 100 events"),filter=field(b,"Filter by email"),timeline=node("div");b.append(timeline);
   const show=()=>{timeline.replaceChildren();table(timeline,["Time","Account","Activity","Page","Action"],logs.filter(l=>(l.user_email||"").toLowerCase().includes(filter.value.toLowerCase())).map(l=>[time(l.occurred_at),l.user_email,l.event_type,l.page_name,l.action_label]))};
   filter.oninput=show;show()
  }
  root.append(status,action("Refresh alerts",draw),action("Mark alerts seen on this device",async()=>{localStorage.setItem(key,String(latest));await draw()}),view);await draw()
 }
 return {home,salary,panels:[["Admin notification center",inbox],["Weekly PDF reports",reports],["Verify offer letters",root=>letters(root,true)]]};
}
