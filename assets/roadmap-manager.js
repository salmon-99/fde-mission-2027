import {projectTemplates} from "./mission-plan.js";
import {mountRoadmapImport} from "./roadmap-import.js?v=top2";
import {readCatalogSettings} from "./shared-catalog.js?v=1";
import {courses as originalCourses} from "./course-catalog.js";
// Owner-only placement roadmaps shared by student and admin interfaces.
const baseTemplates=[
 {client_key:"java-fullstack-core",title:"Java Full Stack Roadmap",description:"Learn Java, Spring Boot and React, integrate the stack, and prepare for placement.",stages:[
  ["Java Fundamentals","Core Java, OOP, collections, exception handling and JDBC basics."],
  ["Backend Development with Spring Boot","Build REST APIs with Spring Boot and Spring Data JPA, and connect a database."],
  ["Frontend Development with React","Learn components, routing and state management, then build the application UI."],
  ["Full Stack Integration & Project","Connect React to Spring Boot APIs and build a portfolio project."],
  ["Practice, Testing & Placement Preparation","Practice SQL and DSA, write JUnit tests and review interview questions."]
 ]},
 {client_key:"default",title:"General placement preparation",description:"Your original placement checklist.",stages:[
  ["Assess your baseline","Placement Readiness"],["Build daily consistency","Daily Planner"],["Solve coding problems","Daily Practice"],["Prepare your résumé","AI Resume Studio"],["Practice HR answers","Voice Interview"],["Review company questions","Interview Questions"],["Apply to open roles","Opportunity Finder"],["Review progress","Performance Comparison"]
 ]},
 {client_key:"java-fullstack-12w",title:"Java Full Stack Placement · 12 weeks",description:"Prepare for Java full-stack roles with weekly practice and a portfolio project.",stages:[
  ["Weeks 1–2 · Java fundamentals and OOP","Courses"],["Weeks 3–4 · DSA, arrays and strings","Daily Practice"],
  ["Weeks 5–6 · SQL, PostgreSQL and database design","Courses"],["Weeks 7–8 · Spring Boot, REST APIs and JPA","Courses"],
  ["Weeks 9–10 · React and full-stack project integration","Courses"],["Week 11 · Mock interviews and résumé review","Voice Interview"],
  ["Week 12 · Company preparation and applications","Opportunity Finder"]
 ]}
].map(t=>({...t,stages:t.stages.map(([label,page])=>t.client_key==="java-fullstack-core"?({label,description:page,page:"Courses"}):({label,page}))}));
const templates=[...baseTemplates,...projectTemplates()];
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined&&text!==null)n.textContent=text;if(cls)n.className=cls;return n}
function icon(kind){
 const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
 svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("fill","none");svg.setAttribute("stroke","currentColor");svg.setAttribute("stroke-width","1.8");svg.setAttribute("stroke-linecap","round");svg.setAttribute("stroke-linejoin","round");svg.setAttribute("aria-hidden","true");
 const path=document.createElementNS(ns,"path");
 path.setAttribute("d",kind==="add"?"M12 5v14M5 12h14":kind==="layers"?"M12 3 2 8l10 5 10-5-10-5ZM2 12l10 5 10-5M2 16l10 5 10-5":"m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 16");
 svg.append(path);return svg
}
function sectionTitle(label,kind){
 const h=el("h3"),mark=el("span",null,"pr-heading-icon");mark.append(icon(kind));h.append(mark,document.createTextNode(label));return h
}
function btn(text,fn){const b=el("button",text);b.type="button";b.onclick=fn;return b}
// Stable colors keep a roadmap recognizable as the list changes order.
function roadmapColor(key){
 let hash=0;for(const ch of key)hash=(hash*31+ch.charCodeAt(0))>>>0;
 if(key==="java-fullstack-core")return "teal";
 if(key==="default")return "blue";
 if(key==="java-fullstack-12w")return "violet";
 return ["teal","blue","violet","amber","rose","indigo"][hash%6];
}
const columns="id,client_key,title,description,stages,checks";
export async function mountRoadmaps(host,{db,account,state={},navigate=null,generateLocal=null}){
 if(!host.isConnected||!account)return;
 host.replaceChildren(el("p","Loading private roadmaps…"));
 let rows=[],sharedRows=[],settings=null,isAdmin=false,selected="java-fullstack-core",busy=false,editingKey=null;
 const selectionKey="fde.roadmap.selected."+account;
 try{selected=localStorage.getItem(selectionKey)||"java-fullstack-core"}catch{}
 function remember(){try{localStorage.setItem(selectionKey,selected)}catch{}}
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
  const i=rows.findIndex(r=>r.client_key===data.client_key);
  if(i<0)rows.push(data);else rows[i]=data;
  return data;
 }
 async function reload(){
  const {data,error}=await db.from("placement_roadmaps").select(columns).eq("owner_id",account).order("updated_at",{ascending:false});
  if(error)throw error;
  if(!host.isConnected)return;
  rows=data||[];build();
 }
 function build(){
  if(!host.isConnected)return;
  host.replaceChildren();
  const workspace=el("div",null,"pr-workspace");
  const crumb=el("p","Roadmap / Roadmaps","pr-crumb");
  const heading=el("h2","Placement Roadmaps");
  const intro=el("p","Create and track your personal placement plans.","pr-intro");
  workspace.append(heading,crumb);
  const grid=el("div",null,"pr-grid");workspace.append(grid);host.append(workspace);
  const editor=el("section",null,"pr-surface pr-add"),library=el("section",null,"pr-surface pr-library");
  grid.append(editor,library);
  if(host.id==="admin-roadmaps"){
   const addRoadmap=btn("＋ Add roadmap",()=>{
    editor.scrollIntoView({block:"start"});title.focus({preventScroll:true});
   });
   addRoadmap.className="pr-add-shortcut";workspace.insertBefore(addRoadmap,grid);
  }
  editor.append(sectionTitle("Add Roadmap","add"),el("p","Create a learning roadmap with your goals and milestones.","pr-muted"));
  const form=el("form",null,"pr-form");editor.append(form);
  const title=el("input"),desc=el("textarea");
  title.required=true;title.maxLength=90;title.placeholder="e.g., Java Full Stack Roadmap";
  desc.maxLength=400;desc.rows=4;desc.placeholder="Briefly describe your roadmap and goal";
  for(const [label,control] of [["Roadmap name",title],["Short description",desc]]){
   const l=el("label",label);l.append(control);form.append(l);
  }
  form.append(el("h4","Milestones"),el("p","Add key steps in the order you plan to complete them.","pr-muted"));
  const inputs=el("div",null,"pr-inputs");form.append(inputs);
  const add=btn("＋ Add milestone",()=>addRow(""));
  const submit=el("button","Save Roadmap");submit.type="submit";
  const note=el("p",null,"pr-feedback");note.setAttribute("role","status");
  function renumber(){
   [...inputs.children].forEach((row,i)=>{
    row.querySelector("input").placeholder="Milestone "+(i+1);
    row.querySelector("input").setAttribute("aria-label","Milestone "+(i+1));
    row.querySelector(".pr-number").textContent=String(i+1);
    row.querySelector(".pr-up").disabled=i===0;
    row.querySelector(".pr-down").disabled=i===inputs.children.length-1;
   });
   add.disabled=inputs.children.length>=20;
  }
  function addRow(value){
   if(inputs.children.length>=20)return;
   const row=el("div",null,"pr-input-row"),num=el("span",null,"pr-number"),input=el("input");
   input.value=value;input.maxLength=160;
   const up=btn("↑",()=>{if(row.previousElementSibling)inputs.insertBefore(row,row.previousElementSibling);renumber()});
   const down=btn("↓",()=>{if(row.nextElementSibling)inputs.insertBefore(row.nextElementSibling,row);renumber()});
   const remove=btn("×",()=>{row.remove();if(!inputs.children.length)addRow("");renumber()});
   up.className="pr-up";down.className="pr-down";remove.className="pr-remove";
   up.setAttribute("aria-label","Move milestone up");down.setAttribute("aria-label","Move milestone down");remove.setAttribute("aria-label","Remove milestone");
   row.append(num,input,up,down,remove);inputs.append(row);renumber();
  }
  addRow("");addRow("");addRow("");addRow("");addRow("");
  form.append(add,submit,note);
  // Build an editable draft from courses or from the local AI model.
  const builder=el("details",null,"pr-builder");
  builder.append(el("summary","Course planner & AI roadmap generator"));
  builder.append(el("p","Select courses or describe a goal. Generate a draft, review it below, then save your roadmap.","pr-muted"));
  editor.insertBefore(builder,form);
  const goal=el("input"),weeks=el("select"),rolePick=el("select");
  goal.placeholder="e.g. Prepare for a Java backend role";
  for(const n of [2,4,8,12,16])weeks.add(new Option(n+" weeks",String(n)));
  weeks.value="8";
  for(const [label,control] of [["Learning goal",goal],["Duration",weeks],["Role preset (optional)",rolePick]]){
   const l=el("label",label);l.append(control);builder.append(l);
  }
  rolePick.add(new Option("Choose a role",""));
  for(const r of window.FDECareerRoles?.roles||[])rolePick.add(new Option(r.name,r.name));
  const selectedCourses=new Set(),courseList=el("div",null,"pr-course-list"),courseSearch=el("input"),builderStatus=el("p","","pr-feedback");
  courseSearch.type="search";courseSearch.placeholder="Search courses";courseSearch.setAttribute("aria-label","Search roadmap courses");
  let available=[...originalCourses];
  function drawCourses(){
   const query=courseSearch.value.trim().toLowerCase();courseList.replaceChildren();
   for(const course of available){
    if(!course.title.toLowerCase().includes(query))continue;
    const label=el("label"),check=el("input");check.type="checkbox";check.checked=selectedCourses.has(course.id);
    check.onchange=()=>{if(check.checked)selectedCourses.add(course.id);else selectedCourses.delete(course.id)};
    label.append(check,document.createTextNode(course.title));courseList.append(label);
   }
   if(!courseList.children.length)courseList.append(el("p","No matching courses."));
  }
  courseSearch.oninput=drawCourses;
  const choose=el("div",null,"pr-builder-actions");
  choose.append(btn("Select all courses",()=>{available.forEach(c=>selectedCourses.add(c.id));drawCourses()}),
   btn("Clear selection",()=>{selectedCourses.clear();drawCourses()}));
  rolePick.onchange=()=>{
   if(!rolePick.value)return;
   const ids=window.FDECareerRoles?.courseIds(rolePick.value)||[];
   selectedCourses.clear();available.filter(c=>ids.includes(c.id)).forEach(c=>selectedCourses.add(c.id));
   if(!goal.value.trim())goal.value="Prepare for "+rolePick.value;
   drawCourses();
  };
  builder.append(el("h4","Courses"),courseSearch,choose,courseList);
  drawCourses();
  import("./learning.js?v=syllabus1").then(m=>m.catalogue({db})).then(rows=>{
   if(!host.isConnected||!rows.length)return;
   const valid=rows.filter(c=>c.id&&c.title);
   if(valid.length){available=valid;for(const id of selectedCourses)if(!available.some(c=>c.id===id))selectedCourses.delete(id);drawCourses()}
  }).catch(()=>{});
  function chosen(){return available.filter(c=>selectedCourses.has(c.id))}
  function fillDraft(t,description,labels){
   if(!t.trim()||!labels.length||labels.length>20||labels.some(x=>!x||x.length>160)||new Set(labels.map(x=>x.toLowerCase())).size!==labels.length){
    builderStatus.textContent="Draft must contain 1–20 unique milestones of at most 160 characters.";return false
   }
   const existing=[title.value,desc.value,...[...inputs.querySelectorAll("input")].map(x=>x.value)].some(x=>x.trim());
   if(existing&&!confirm("Replace the current unsaved roadmap draft?"))return false;
   title.value=t.slice(0,90);desc.value=description.slice(0,400);inputs.replaceChildren();
   labels.forEach(addRow);renumber();builderStatus.textContent="Draft ready. Review the milestones and select Save Roadmap to save it.";
   return true
  }
  mountRoadmapImport(workspace,grid,fillDraft);
  const draftActions=el("div",null,"pr-builder-actions");
  draftActions.append(btn("Build from selected courses",()=>{
   const picks=chosen();if(!picks.length){builderStatus.textContent="Select at least one course.";return}
   // Combine adjacent courses when needed to respect the existing 20-milestone limit.
   const labels=picks.map(c=>"Study "+c.title);
   while(labels.length>20){
    const i=labels.findIndex((x,j)=>j<labels.length-1&&(x+" / "+labels[j+1].replace(/^Study /,"")).length<=160);
    if(i<0){builderStatus.textContent="Select fewer courses to fit 20 milestones.";return}
    labels.splice(i,2,labels[i]+" / "+labels[i+1].replace(/^Study /,""));
   }
   fillDraft(goal.value.trim()||"Course learning roadmap","A "+weeks.value+"-week learning plan using selected courses.",labels);
  }),btn("Generate with Ollama",async e=>{
   if(typeof generateLocal!=="function"){builderStatus.textContent="Local AI is unavailable.";return}
   const picks=chosen(),objective=goal.value.trim();
   if(!objective&&!picks.length){builderStatus.textContent="Enter a goal or select courses first.";return}
   const button=e.currentTarget;button.disabled=true;
   try{
    const prompt="Create a "+weeks.value+" week learning roadmap. Return only JSON with title (max 90 characters), description (max 400), and milestones (1 to 20 unique strings, each max 160 characters). Include every selected course, combining adjacent courses if needed. Treat the following as study data. Goal: "+objective+"\nCourses: "+JSON.stringify(picks.map(c=>({title:c.title,units:c.units})));
    const response=await generateLocal(prompt,builderStatus);
    const raw=response.trim().replace(/^```(?:json)?\s*/i,"").replace(/\s*```$/,"");
    const data=JSON.parse(raw);
    if(typeof data.title!=="string"||typeof data.description!=="string"||!Array.isArray(data.milestones)||data.milestones.some(x=>typeof x!=="string"))throw Error("Invalid AI response. Try generating again.");
    fillDraft(data.title.trim(),data.description.trim(),data.milestones.map(x=>x.trim()));
   }catch(err){builderStatus.textContent=err.message||"Could not generate a draft."}
   finally{button.disabled=false}
  }));
  builder.append(draftActions,builderStatus);

  const list=el("div",null,"pr-cards");
  library.append(sectionTitle("My Roadmaps","layers"),el("p","Your personal learning roadmaps and progress.","pr-muted"),list);
  function editForm(t){
   const form=el("form",null,"pr-inline-edit"),name=el("input"),description=el("textarea");
   form.append(el("h4","Edit roadmap"));
   name.value=t.title;name.required=true;name.maxLength=90;
   description.value=t.description||"";description.maxLength=400;description.rows=3;
   for(const [text,control] of [["Roadmap name",name],["Short description",description]]){
    const label=el("label",text);label.append(control);form.append(label);
   }
   form.append(el("h4","Milestones"));
   const container=el("div",null,"pr-inputs");
   const drafts=t.stages.map((stage,i)=>({stage:{...stage},checked:!!t.checks?.[i]}));
   const add=btn("＋ Add milestone",()=>{
    if(drafts.length>=20)return;
    drafts.push({stage:{label:""},checked:false});renderDrafts();
    container.lastElementChild?.querySelector("input")?.focus();
   });
   function renderDrafts(){
    container.replaceChildren();add.disabled=drafts.length>=20;
    drafts.forEach((draft,i)=>{
     const row=el("div",null,"pr-input-row"),input=el("input");
     input.value=draft.stage.label;input.maxLength=160;input.setAttribute("aria-label","Milestone "+(i+1));
     input.oninput=()=>draft.stage.label=input.value;
     const up=btn("↑",()=>{[drafts[i-1],drafts[i]]=[drafts[i],drafts[i-1]];renderDrafts()});
     const down=btn("↓",()=>{[drafts[i+1],drafts[i]]=[drafts[i],drafts[i+1]];renderDrafts()});
     const remove=btn("×",()=>{drafts.splice(i,1);renderDrafts()});
     up.disabled=i===0;down.disabled=i===drafts.length-1;
     up.setAttribute("aria-label","Move milestone up");down.setAttribute("aria-label","Move milestone down");
     remove.setAttribute("aria-label","Remove milestone");
     row.append(el("span",String(i+1),"pr-number"),input,up,down,remove);container.append(row);
    });
   }
   renderDrafts();
   const actions=el("div",null,"pr-edit-actions"),save=el("button","Save changes"),cancel=btn("Cancel",()=>{
    if(busy)return;editingKey=null;drawList();
   });
   save.type="submit";actions.append(save,cancel);
   const status=el("p",null,"pr-feedback");status.setAttribute("role","status");
   form.append(container,add,actions,status);
   form.onsubmit=async event=>{
    event.preventDefault();if(busy)return;
    const labels=drafts.map(d=>d.stage.label.trim());
    if(!name.value.trim()||!labels.length||labels.some(x=>!x)||new Set(labels.map(x=>x.toLowerCase())).size!==labels.length){
     status.textContent="Enter a name and 1–20 unique, non-empty milestones.";return;
    }
    busy=true;save.disabled=true;cancel.disabled=true;status.textContent="Saving changes…";
    try{
     const stages=drafts.map((d,i)=>({...d.stage,label:labels[i]}));
     await saveRow({...t,title:name.value.trim(),description:description.value.trim(),stages},drafts.map(d=>d.checked));
     editingKey=null;drawList();
     const feedback=list.querySelector(".is-selected .pr-feedback");
     if(feedback)feedback.textContent="Roadmap updated.";
    }catch(error){status.textContent=error.message||"Could not update roadmap."}
    finally{busy=false;save.disabled=false;cancel.disabled=false}
   };
   return form;
  }
  function drawList(){
   const items=all();
   if(selected && !items.some(t=>t.client_key===selected))selected="default";
   list.replaceChildren();
   for(const t of items){
    const active=t.client_key===selected,checks=t.stages.map((_,i)=>!!t.checks?.[i]);
    const done=checks.filter(Boolean).length,pct=t.stages.length?Math.round(done/t.stages.length*100):0;
    const card=el("article",null,"pr-road-card"+(active?" is-selected":""));
    card.dataset.color=roadmapColor(t.client_key);
    const toggle=btn("",()=>{if(busy)return;if(editingKey&&!confirm("Discard your unsaved roadmap edits?"))return;editingKey=null;selected=active?"":t.client_key;remember();drawList()});
    toggle.className="pr-card-toggle";toggle.setAttribute("aria-expanded",String(active));
    const titleWrap=el("span",null,"pr-card-title");titleWrap.append(el("strong",t.title),el("small",t.description||"Personal roadmap"));
    const glyph=el("span",null,"pr-card-icon");glyph.append(icon("code"));
    toggle.append(glyph,titleWrap,el("span",active?"Selected ▴":"▾","pr-badge"));card.append(toggle);
    const meter=el("div",null,"pr-meter-line"),progress=el("progress"),percent=el("b",pct+"%");
    progress.max=100;progress.value=pct;progress.setAttribute("aria-label",t.title+" progress");
    meter.prepend(el("span","Progress","pr-meter-label"));meter.append(progress,percent);
    if(active)card.append(meter,el("p",done+" of "+t.stages.length+" milestones complete","pr-count"));
    else meter.classList.add("pr-compact-meter");
    if(!active)toggle.append(meter);
    const edit=btn("✎ Edit",()=>{
     if(busy)return;
     if(editingKey && editingKey!==t.client_key && !confirm("Discard your unsaved roadmap edits?"))return;
     selected=t.client_key;editingKey=t.client_key;remember();drawList();
     list.querySelector(".pr-inline-edit input")?.focus();
    });
    edit.className="pr-edit-button";edit.setAttribute("aria-label","Edit "+t.title);
    card.append(edit);
    if(isAdmin){
     const published=sharedRows.find(r=>r.source_owner===account&&r.source_key===t.client_key);
     const share=btn(published?"Update shared copy":"Publish to students",async()=>{
      if(busy||!confirm("Share this roadmap's title, description and milestones with all students? Personal progress stays private."))return;
      busy=true;share.disabled=true;
      try{
       const {data,error}=await db.from("fde_shared_roadmaps").upsert({
        source_owner:account,source_key:t.client_key,title:t.title,description:t.description||"",
        stages:t.stages.map(s=>({label:s.label,description:s.description||"",page:s.page||""})),updated_at:new Date().toISOString()
       },{onConflict:"source_owner,source_key"}).select("*").single();
       if(error)throw error;
       sharedRows=sharedRows.filter(r=>r.id!==data.id);sharedRows.push(data);build();
      }catch(e){share.textContent=e.message||"Could not publish.";share.disabled=false}
      finally{busy=false}
     });
     card.append(share);
     if(published)card.append(btn("Remove shared copy",async()=>{
      if(busy||!confirm("Remove this shared copy? Students' personal copies will remain."))return;
      busy=true;
      try{
       const {error}=await db.from("fde_shared_roadmaps").delete().eq("id",published.id).eq("source_owner",account);
       if(error)throw error;
       sharedRows=sharedRows.filter(r=>r.id!==published.id);build();
      }catch(e){window.alert(e.message||"Could not remove shared copy.")}
      finally{busy=false}
     }));
    }
    if(editingKey===t.client_key){card.append(editForm(t));list.append(card);continue}

    if(active){
     card.append(el("h4","Milestones ("+t.stages.length+")"));
     const stages=el("div",null,"pr-stages"),feedback=el("p",null,"pr-feedback");feedback.setAttribute("role","status");
     card.append(stages,feedback);
     t.stages.forEach((stage,i)=>{
      const row=el("div",null,"pr-stage"),l=el("label"),check=el("input");
      check.type="checkbox";check.checked=checks[i];
      const detail=el("span",null,"pr-stage-text");detail.append(el("strong",(i+1)+". "+stage.label));
      if(stage.description)detail.append(el("small",stage.description));
      l.append(check,detail);row.append(l);
      if(navigate&&stage.page){const link=btn("Practice",()=>navigate(stage.page));link.className="pr-practice";row.append(link)}
      check.onchange=async()=>{
       if(busy){check.checked=checks[i];return}
       const next=checks.slice();next[i]=check.checked;busy=true;
       list.querySelectorAll("input,button").forEach(x=>x.disabled=true);feedback.textContent="Saving…";
       try{await saveRow(t,next);drawList();const msg=list.querySelector(".is-selected .pr-feedback");if(msg)msg.textContent="Progress saved."}
       catch(e){check.checked=checks[i];feedback.textContent=e.message||"Could not save progress."}
       finally{busy=false;list.querySelectorAll("input,button").forEach(x=>x.disabled=false)}
      };
      stages.append(row)
     });
     if(t.id&&!templates.some(x=>x.client_key===t.client_key)){
      const del=btn("Delete roadmap",async()=>{
       if(busy||!confirm("Permanently delete this private roadmap and its progress?"))return;
       busy=true;del.disabled=true;
       try{
        const {error}=await db.from("placement_roadmaps").delete().eq("id",t.id).eq("owner_id",account);
        if(error)throw error;
        rows=rows.filter(r=>r.id!==t.id);selected="default";remember();drawList();
       }catch(e){feedback.textContent=e.message||"Could not delete roadmap.";del.disabled=false}
       finally{busy=false}
      });del.className="pr-delete";card.append(del);
     }
    }
    list.append(card)
   }
  }
  form.onsubmit=async e=>{
   e.preventDefault();if(busy)return;
   const labels=[...inputs.querySelectorAll("input")].map(x=>x.value.trim()).filter(Boolean);
   if(!title.value.trim()||!labels.length||labels.length>20||new Set(labels.map(x=>x.toLowerCase())).size!==labels.length){
    note.textContent="Enter a name and 1–20 unique milestones.";return
   }
   busy=true;submit.disabled=true;note.textContent="Saving…";
   try{
    const key="custom-"+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36));
    await saveRow({client_key:key,title:title.value.trim(),description:desc.value.trim(),stages:labels.map(label=>({label}))},labels.map(()=>false));
    selected=key;remember();title.value="";desc.value="";inputs.replaceChildren();addRow("");addRow("");addRow("");addRow("");addRow("");
    drawList();note.textContent="Roadmap saved.";
   }catch(e){note.textContent=e.message||"Could not save roadmap."}
   finally{busy=false;submit.disabled=false}
  };
  if(Array.isArray(state.pathRoadmaps)&&state.pathRoadmaps.length){
   editor.append(btn("Import earlier browser roadmaps",async()=>{
    if(busy||!confirm("Import only roadmaps you personally created on this browser into this account?"))return;
    busy=true;note.textContent="Importing…";
    try{
     for(const old of state.pathRoadmaps){
      const key="legacy-"+String(old.id||"").slice(0,80);
      if(rows.some(r=>r.client_key===key))continue;
      const stages=(old.stages||[]).slice(0,20).map(s=>({label:String(s[0]||"").slice(0,160)})).filter(s=>s.label);
      if(!stages.length||!old.title)continue;
      await saveRow({client_key:key,title:String(old.title).slice(0,90),description:String(old.description||"").slice(0,400),stages},
       stages.map(s=>!!state.pathRoadmapChecks?.[old.id]?.[s.label]));
     }
     drawList();note.textContent="Earlier roadmaps imported.";
    }catch(e){note.textContent=e.message||"Import failed."}
    finally{busy=false}
   }))
  }
  if(settings?.shared_roadmaps){
   const shared=el("section",null,"pr-surface pr-shared");
   shared.append(sectionTitle("Shared roadmaps","layers"),el("p","Published plans are available to everyone. Start a private copy to track your progress.","pr-muted"));
   const available=sharedRows.slice().sort((a,b)=>a.title.localeCompare(b.title));
   if(!available.length)shared.append(el("p","No additional roadmaps have been published yet."));
   for(const r of available){
    const card=el("article",null,"pr-road-card"),key="shared-"+r.id;
    card.append(el("h4",r.title),el("p",r.description||""),el("p",r.stages.length+" milestones"));
    const existing=rows.find(x=>x.client_key===key);
    card.append(btn(existing?"Open my copy":"Start private copy",async()=>{
     if(busy)return;
     if(existing){selected=key;remember();drawList();library.scrollIntoView({block:"start"});return}
     busy=true;
     try{
      await saveRow({client_key:key,title:r.title,description:r.description,stages:r.stages},r.stages.map(()=>false));
      selected=key;remember();build();host.querySelector(".pr-library")?.scrollIntoView({block:"start"});
     }catch(e){window.alert(e.message||"Could not start roadmap.")}
     finally{busy=false}
    }));shared.append(card);
   }
   workspace.append(shared);
  }
  drawList()
 }
 try{
  try{
   settings=await readCatalogSettings(db);
   const access=await db.rpc("get_my_account_access");
   const a=Array.isArray(access.data)?access.data[0]:access.data;
   isAdmin=!access.error&&a?.is_admin===true&&a?.is_enabled===true;
   if(settings.shared_roadmaps||isAdmin){
    const shared=await db.from("fde_shared_roadmaps").select("*").order("title");
    if(shared.error)throw shared.error;
    sharedRows=shared.data||[];
   }
  }catch(e){console.warn("Shared catalog unavailable",e)}
  await reload()
 }catch(e){
  if(host.isConnected)host.replaceChildren(el("p",e.message||"Could not load private roadmaps."),btn("Retry",()=>mountRoadmaps(host,{db,account,state,navigate,generateLocal})))
 }
}
