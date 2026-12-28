// Owner-only placement roadmaps shared by student and admin interfaces.
const templates=[
 {client_key:"default",title:"General placement preparation",description:"Your original placement checklist.",stages:[
  ["Assess your baseline","Placement Readiness"],["Build daily consistency","Daily Planner"],["Solve coding problems","Daily Practice"],["Prepare your résumé","AI Resume Studio"],["Practice HR answers","Voice Interview"],["Review company questions","Interview Questions"],["Apply to open roles","Opportunity Finder"],["Review progress","Performance Comparison"]
 ]},
 {client_key:"java-fullstack-12w",title:"Java Full Stack Placement · 12 weeks",description:"Prepare for Java full-stack roles with weekly practice and a portfolio project.",stages:[
  ["Weeks 1–2 · Java fundamentals and OOP","Courses"],["Weeks 3–4 · DSA, arrays and strings","Daily Practice"],
  ["Weeks 5–6 · SQL, PostgreSQL and database design","Courses"],["Weeks 7–8 · Spring Boot, REST APIs and JPA","Courses"],
  ["Weeks 9–10 · React and full-stack project integration","Courses"],["Week 11 · Mock interviews and résumé review","Voice Interview"],
  ["Week 12 · Company preparation and applications","Opportunity Finder"]
 ]}
].map(t=>({...t,stages:t.stages.map(([label,page])=>({label,page}))}));
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined&&text!==null)n.textContent=text;if(cls)n.className=cls;return n}
function btn(text,fn){const b=el("button",text);b.type="button";b.onclick=fn;return b}
const columns="id,client_key,title,description,stages,checks";
export async function mountRoadmaps(host,{db,account,state={},navigate=null}){
 if(!host.isConnected||!account)return;
 host.replaceChildren(el("p","Loading private roadmaps…"));
 let rows=[],selected="default",busy=false;
 const selectionKey="fde.roadmap.selected."+account;
 try{selected=localStorage.getItem(selectionKey)||"default"}catch{}
 function remember(){try{localStorage.setItem(selectionKey,selected)}catch{}}
 async function reload(){
  const {data,error}=await db.from("placement_roadmaps").select(columns).eq("owner_id",account).order("updated_at",{ascending:false});
  if(error)throw error;
  if(!host.isConnected)return;
  rows=data||[];draw();
 }
 function legacyChecks(t){
  if(t.client_key==="default")return t.stages.map(s=>!!state.pathSteps?.[s.page]);
  return t.stages.map(s=>!!state.pathRoadmapChecks?.[t.client_key]?.[s.label]);
 }
 function all(){
  return [...templates.map(t=>rows.find(r=>r.client_key===t.client_key)||{...t,checks:legacyChecks(t)}),
    ...rows.filter(r=>!templates.some(t=>t.client_key===r.client_key))];
 }
 async function saveRow(t,checks){
  const {data,error}=await db.from("placement_roadmaps").upsert({
   owner_id:account,client_key:t.client_key,title:t.title,description:t.description||"",
   stages:t.stages,checks,updated_at:new Date().toISOString()
  },{onConflict:"owner_id,client_key"}).select(columns).single();
  if(error)throw error;
  const index=rows.findIndex(r=>r.client_key===data.client_key);
  if(index<0)rows.push(data);else rows[index]=data;
  return data;
 }
 function draw(message=""){
  if(!host.isConnected)return;
  const list=all();if(!list.some(t=>t.client_key===selected))selected="default";
  const current=list.find(t=>t.client_key===selected);
  host.replaceChildren();
  const panel=el("section",null,"pr-panel");host.append(panel);
  panel.append(el("h3","Placement roadmaps"),el("p","Private roadmaps · Only your account can see the roadmaps you add.","pr-muted"));
  const controls=el("div",null,"pr-controls"),label=el("label","Choose roadmap"),select=el("select");
  for(const t of list)select.add(new Option(t.title,t.client_key));
  select.value=selected;label.append(select);controls.append(label);
  const editor=el("form",null,"pr-editor");editor.hidden=true;
  const input=el("input"),desc=el("textarea"),steps=el("textarea");
  input.required=true;input.maxLength=90;desc.maxLength=400;steps.required=true;steps.maxLength=3200;steps.rows=5;
  for(const [name,control] of [["Roadmap name",input],["Description",desc],["Milestones (one per line)",steps]]){
   const l=el("label",name);l.append(control);editor.append(l)
  }
  const submit=el("button","Save roadmap");submit.type="submit";
  const note=el("p",message);note.setAttribute("role","status");
  const add=btn("Add roadmap",()=>{editor.hidden=!editor.hidden;if(!editor.hidden)input.focus()});
  controls.append(add);panel.append(controls,editor);
  editor.append(submit,btn("Cancel",()=>{editor.hidden=true}));panel.append(note);
  const detail=el("div",null,"pr-detail");panel.append(detail);
  function showCurrent(){
   const t=all().find(x=>x.client_key===selected);if(!t)return;
   detail.replaceChildren(el("h4",t.title),el("p",t.description||""));
   const progress=el("progress"),count=el("p");progress.max=t.stages.length;progress.setAttribute("aria-label","Roadmap progress");
   const checks=t.stages.map((_,i)=>!!t.checks?.[i]);
   function countDone(){progress.value=checks.filter(Boolean).length;count.textContent=progress.value+" of "+progress.max+" milestones complete"}
   detail.append(progress,count);
   const feedback=el("p");feedback.setAttribute("role","status");
   const stageBox=el("div",null,"pr-stages");detail.append(stageBox,feedback);
   t.stages.forEach((stage,i)=>{
    const row=el("div",null,"pr-stage"),l=el("label"),check=el("input");check.type="checkbox";check.checked=checks[i];
    l.append(check,el("span",(i+1)+". "+stage.label));row.append(l);
    if(navigate&&stage.page)row.append(btn("Open practice",()=>navigate(stage.page)));
    check.onchange=async()=>{
     if(busy){check.checked=checks[i];return}
     const next=checks.slice();next[i]=check.checked;busy=true;
     stageBox.querySelectorAll("input").forEach(x=>x.disabled=true);feedback.textContent="Saving…";
     try{await saveRow(t,next);checks[i]=next[i];countDone();feedback.textContent="Progress saved."}
     catch(e){check.checked=checks[i];feedback.textContent=e.message||"Could not save progress."}
     finally{busy=false;stageBox.querySelectorAll("input").forEach(x=>x.disabled=false)}
    };
    stageBox.append(row);
   });
   countDone();
   if(!templates.some(x=>x.client_key===t.client_key)&&t.id){
    detail.append(btn("Delete this roadmap",async()=>{
     if(!confirm("Delete this private roadmap and its progress?"))return;
     const {error}=await db.from("placement_roadmaps").delete().eq("id",t.id).eq("owner_id",account);
     if(error){feedback.textContent=error.message;return}
     selected="default";remember();try{await reload()}catch(e){feedback.textContent=e.message}
    }))
   }
  }
  select.onchange=()=>{selected=select.value;remember();showCurrent()};
  editor.onsubmit=async e=>{
   e.preventDefault();
   const labels=[...new Set(steps.value.split(String.fromCharCode(10)).map(x=>x.trim()).filter(Boolean))];
   if(!input.value.trim()||!labels.length||labels.length>20||labels.some(x=>x.length>160)){
    note.textContent="Enter a name and 1–20 unique milestones, up to 160 characters each.";return
   }
   submit.disabled=true;note.textContent="Saving…";
   try{
    const key="custom-"+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36));
    await saveRow({client_key:key,title:input.value.trim(),description:desc.value.trim(),stages:labels.map(label=>({label}))},labels.map(()=>false));
    selected=key;remember();draw("Roadmap saved.");
   }catch(err){note.textContent=err.message||"Could not save roadmap.";submit.disabled=false}
  };
  // Earlier browser-only roadmaps are imported only after the user confirms ownership.
  if(Array.isArray(state.pathRoadmaps)&&state.pathRoadmaps.length){
   panel.append(btn("Import earlier browser roadmaps",async()=>{
    if(!confirm("Import only roadmaps you personally created on this browser into this account?"))return;
    note.textContent="Importing…";
    try{
     for(const old of state.pathRoadmaps){
      const key="legacy-"+String(old.id||"").slice(0,80);
      if(rows.some(r=>r.client_key===key))continue;
      const stages=(old.stages||[]).slice(0,20).map(s=>({label:String(s[0]||"").slice(0,160)})).filter(s=>s.label);
      if(!stages.length||!old.title)continue;
      await saveRow({client_key:key,title:String(old.title).slice(0,90),description:String(old.description||"").slice(0,400),stages},
       stages.map(s=>!!state.pathRoadmapChecks?.[old.id]?.[s.label]));
     }
     draw("Earlier roadmaps imported.");
    }catch(e){note.textContent=e.message||"Import failed.";editor.hidden=false}
   }))
  }
  showCurrent();
 }
 try{await reload()}catch(e){
  if(host.isConnected)host.replaceChildren(el("p",e.message||"Could not load private roadmaps."),btn("Retry",()=>mountRoadmaps(host,{db,account,state,navigate})))
 }
}
