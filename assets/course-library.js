import {readCatalogSettings} from "./shared-catalog.js?v=1";
import {additionalCourses} from "./additional-courses.js?v=1";
import {roleCourses} from "./role-courses.js?v=1";
import {courseTabs} from "./course-resources.js?v=courseDirect1";
import {courses as original,tracks} from "./course-catalog.js";
if(!tracks.includes("Role-based courses"))tracks.push("Role-based courses");
import {careerDoc} from "./career-doc.js";

const symbols=["<html>","{ css }","B","JS","TS","React","Next.js","Spring","Boot","REST","JPA","ORM","SQL","PG","Design","AI","ML","NN","DL","CV","LLM"];
const key=(c,i)=>"learn-"+c.id+"-"+i;
const done=(c,i)=>!!state.checks[key(c,i)];
const count=c=>Array.from({length:7},(_,i)=>Number(done(c,i))).reduce((a,b)=>a+b,0);
const percent=c=>Math.round(count(c)*100/7);
const subject=c=>tracks[c.track]||"General";
const video=c=>c.video?"https://www.youtube.com/watch?v="+c.video:"https://www.youtube.com/results?search_query="+encodeURIComponent(c.title+" course");
function el(tag,text,cls){
 const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n
}
function btn(label,run,cls){
 const n=el("button",label,cls);n.type="button";n.onclick=run;return n
}
function link(label,url){
 const a=el("a",label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a
}
function meter(c){
 const p=el("progress");p.max=7;p.value=count(c);p.setAttribute("aria-label",c.title+" completion");return p
}
function cover(c){
 const i=original.findIndex(x=>x.id===c.id),b=el("span",null,"cl-cover cl-t"+(i<0?c.track:i%6));
 b.setAttribute("aria-hidden","true");
 b.append(el("span",c.level,"cl-level"),el("strong",symbols[i]||c.title.slice(0,6)),el("span",subject(c),"cl-num"));
 return b
}
function set(c,i,value){
 state.checks[key(c,i)]=value;
 state.courseNotes??={};state.courseNotes.lastCourseId=c.id;
 if(count(c)===7){
  state.courseNotes??={};
  state.courseNotes[key(c,"date")]??=new Date().toLocaleDateString("en-IN",{dateStyle:"long"})
 }
 save()
}
import {catalogue,classroom,recommendations} from "./learning.js?v=rolevisibility2";
export async function library(root,selected,cached){
 const ctx=window.placementTools?.learning?.();
 let courses=original,offline=false;
 if(cached&&cached.account===ctx?.account){courses=cached.courses;offline=cached.offline}
 else if(ctx){
  try{
   courses=await catalogue(ctx);
   for(const c of courses)if(!c.answers){
    c.question="Which concept fits this definition? "+c.lessons[0].why;
    c.correct=c.lessons[0].term;c.answers=c.lessons.slice(0,3).map(l=>l.term)
   }
  }catch{offline=true}
 }
 // Keep self-study guides available alongside live course records.
 // Live records take precedence when a course has the same stable ID.
 const merged=new Map(original.map(c=>[c.id,c]));
 for(const c of courses)merged.set(c.id,c);
 for(const c of [...roleCourses(),...additionalCourses])if(!merged.has(c.id))merged.set(c.id,c);
 courses=[...merged.values()];
 if(!root.isConnected||ctx?.account!==window.placementTools?.learning?.()?.account)return;
 // Verify the signed-in user's admin status before showing the admin catalog.
 let isAdmin=false;
 if(cached&&cached.account===ctx?.account)isAdmin=cached.isAdmin===true;
 else if(ctx){
  try{const {data,error}=await ctx.db.rpc("is_fde_admin");isAdmin=!error&&data===true}catch{}
 }
 if(!root.isConnected||ctx?.account!==window.placementTools?.learning?.()?.account)return;
 let catalogSettings=cached?.catalogSettings||null;
 if(!cached&&ctx){try{catalogSettings=await readCatalogSettings(ctx.db)}catch{}}
 if(!root.isConnected||ctx?.account!==window.placementTools?.learning?.()?.account)return;
 const allowAll=isAdmin||catalogSettings?.all_courses===true;
 const allCourses=courses,roleData=window.FDECareerRoles;
 const roleName=isAdmin?(cached?.adminRole||""):(allowAll&&state.courseNotes?.catalogAllCourses!==false?"":(state.courseNotes?.selectedCourseRole||""));
 const role=roleData?.roles.find(r=>r.name===roleName);
 const normalize=s=>String(s||"").toLowerCase().replace(/\+\+/g,"plusplus").replace(/[^a-z0-9]/g,"");
 const aliases={"react.js":"React","next.js":"Next.js","natural language processing":"NLP","large language models":"LLMs","retrieval augmented generation":"RAG","data engineering":"Data Pipelines","software testing":"Testing","computer networking":"Networking","cloud computing":"Cloud","ui design":"UI Design"};
 function matchesRole(c,r){
  if(!r)return false;
  const ids=roleData.courseIds(r.name);
  if(ids.includes(c.id)||c.title===r.name+" Course")return true;
  const skills=new Set(r.skills.map(normalize));
  const title=c.title.replace(/ Course$/i,"");
  return skills.has(normalize(title))||skills.has(normalize(aliases[title.toLowerCase()]||""));
 }
 courses=role?allCourses.filter(c=>matchesRole(c,role)):allowAll?allCourses:[];


 const heading=el("div",null,"cl-heading"),search=el("input"),tabs=el("div",null,"cl-tabs"),grid=el("div",null,"cl-grid"),summary=el("p"),catalog=el("div"),detail=el("div");
 root.className="course-library";
 const filter=el("select"),resume=el("div",null,"cl-resume");
 filter.setAttribute("aria-label","Subject");
 ["All subjects",...tracks].forEach((name,i)=>filter.add(new Option(name,String(i-1))));
 filter.onchange=draw;
 summary.setAttribute("role","status");
 search.type="search";search.placeholder="Search courses";search.setAttribute("aria-label",search.placeholder);
 let group=0;
 ["All courses","In progress","Completed","Favourites"].forEach((label,i)=>{
  tabs.append(btn(label,()=>{group=i;draw()}))
 });
 heading.append(search,filter);
 const pathway=el("section",null,"cl-role-pathway");
 const rolePicker=el("select"),roleLabel=el("label","Your target role");
 roleLabel.append(rolePicker);
 pathway.append(el("h2",allowAll?"Course catalog":"Your role courses"),el("p",allowAll?"Browse all courses or filter by target role.":"Choose one target role to see only courses relevant to it."),roleLabel);
 if(roleData){
  rolePicker.append(new Option(allowAll?"All courses":"Choose a role",""));
  const groups=new Map();
  for(const r of roleData.roles){
   if(!groups.has(r.group)){const g=el("optgroup");g.label=r.group;groups.set(r.group,g);rolePicker.append(g)}
   groups.get(r.group).append(new Option(r.name,r.name));
  }
   if(allowAll){
   const all=btn("See all courses",()=>{rolePicker.value="";rolePicker.onchange()});
   pathway.append(all);
  }
  rolePicker.value=role?.name||"";
  rolePicker.onchange=()=>{
   if(!isAdmin){state.courseNotes??={};state.courseNotes.selectedCourseRole=rolePicker.value;state.courseNotes.catalogAllCourses=!rolePicker.value;save()}
   library(root,undefined,{courses:allCourses,offline,account:ctx?.account,isAdmin,catalogSettings,adminRole:isAdmin?rolePicker.value:""}).then(()=>root.querySelector(".cl-role-pathway select")?.focus());
  };
  if(role)pathway.append(el("p","Skills · "+role.skills.join(", ")));
 }else{
  rolePicker.disabled=true;pathway.append(el("p","Role list unavailable. Reload to try again."));
 }
 catalog.append(pathway);
 // On the first visit show role selection before any course cards or tools.
 if(!role&&!allowAll){root.replaceChildren(catalog);return}
 catalog.append(resume,heading,tabs,summary);
 if(role&&ctx&&!offline&&!window.fdeMenu?.compact)recommendations(catalog,courses,ctx);
 if(offline)catalog.append(el("p","Live courses unavailable. Showing available self-study guides. Reopen Courses to retry."));
 catalog.append(grid);
 if(role&&ctx&&!offline&&window.fdeMenu?.compact)recommendations(catalog,courses,ctx);
 detail.hidden=true;root.replaceChildren(catalog,detail);
 function draw(){
  [...tabs.children].forEach((button,i)=>button.setAttribute("aria-pressed",String(group===i)));
  grid.replaceChildren();
  const term=search.value.trim().toLowerCase().replace(/[^a-z0-9]+/g,"");
  const exact=term.length<=3&&courses.find(c=>c.id===term);
  const list=courses.filter(c=>{
   const text=[c.title,c.id,subject(c),...c.units,c.project].join(" ").toLowerCase().replace(/[^a-z0-9]+/g,"");
   return (exact?c===exact:text.includes(term))&&(filter.value==="-1"||Number(filter.value)===c.track)&&(group===0||group===1&&count(c)>0&&count(c)<7||group===2&&count(c)===7||group===3&&state.checks[key(c,"star")])
  }).sort((a,b)=>count(b)-count(a));
  summary.textContent=!role&&!allowAll?"Choose a target role to view your courses.":list.length+" of "+courses.length+" courses · "+courses.filter(c=>count(c)===7).length+" completed · Highest progress first";
  const active=courses.filter(c=>count(c)>0&&count(c)<7);
  const next=active.find(c=>c.id===state.courseNotes?.lastCourseId)||active[0];
  resume.hidden=!next||!!term||group!==0||filter.value!=="-1";
  if(!resume.hidden){
   const copy=el("div");
   copy.append(el("small","Continue learning"),el("strong",next.title+" · "+percent(next)+"%"));
   resume.replaceChildren(copy,btn("Resume →",()=>open(next)))
  }
  for(const c of list){
   const row=el("article"),card=btn("",()=>open(c),"cl-card"),body=el("span",null,"cl-body");
   card.dataset.id=c.id;card.setAttribute("aria-label","Open "+c.title+" syllabus");
   const stats=el("span",count(c)===7?"Completed":count(c)+" of 7 steps");
   stats.append(el("b",percent(c)+"%"));
   body.append(el("strong",personal(c)?.name||c.title),stats,meter(c));
   card.append(cover(c),body);
   const foot=el("div",null,"cl-foot");
   const star=btn(state.checks[key(c,"star")]?"★":"☆",()=>{
    state.checks[key(c,"star")]=!state.checks[key(c,"star")];save();draw();
    (Array.from(grid.querySelectorAll(".cl-card")).find(n=>n.dataset.id===c.id)?.closest("article").querySelector(".lesson-star")||tabs.children[group]).focus({preventScroll:true})
   },"lesson-star");
   star.setAttribute("aria-label","Favourite "+c.title);star.setAttribute("aria-pressed",String(!!state.checks[key(c,"star")]));
   foot.append(star,link("▶︎ YouTube",video(c)),btn("Change",()=>editPersonal(c)),btn("Syllabus →",()=>open(c)));
   row.append(card,foot);grid.append(row)
  }
  if(!role&&!allowAll)return;
  if(!list.length)grid.append(el("p",group===3&&!term?"No favourites here yet. Use the star on a course to save it.":"No matching courses."),btn("Clear filters",()=>{group=0;filter.value="-1";search.value="";draw();search.focus()}))
 }
 function personal(c){return state.courseNotes?.["personal-plan-"+c.id]||null}
 function editPersonal(c){
  const existing=personal(c),dialog=el("dialog",null,"cl-personal-dialog"),form=el("form");
  const heading=el("h2","Change personal course plan");heading.id="personal-plan-heading";
  dialog.setAttribute("aria-labelledby",heading.id);
  form.append(heading,el("p","Customize your own study plan. Official lessons, assessments and other students’ courses stay unchanged."));
  function input(label,value,multi=false){
   const l=el("label",label),f=el(multi?"textarea":"input");
   f.value=value||"";f.maxLength=500;l.append(f);form.append(l);return f
  }
  const name=input("Personal course name",existing?.name||c.title);
  name.required=true;name.maxLength=120;
  const goals=c.units.map((u,i)=>{const f=input("Milestone "+(i+1),existing?.units?.[i]||u,true);f.required=true;return f});
  const project=input("Personal project goal",existing?.project||c.project,true);
  const actions=el("div",null,"cl-personal-actions"),submit=el("button","Save changes");submit.type="submit";
  const cancel=btn("Cancel",()=>dialog.close());
  actions.append(submit,cancel);
  if(existing)actions.append(btn("Restore default plan",()=>{
   if(!confirm("Remove your personal plan for this course?"))return;
   delete state.courseNotes["personal-plan-"+c.id];save();dialog.close();
   if(root.dataset.course===c.id)open(c);else draw()
  }));
  form.append(actions);dialog.append(form);root.append(dialog);
  dialog.addEventListener("close",()=>dialog.remove(),{once:true});
  form.onsubmit=e=>{
   e.preventDefault();
   if(!name.value.trim()||goals.some(f=>!f.value.trim()))return;
   state.courseNotes??={};state.courseNotes["personal-plan-"+c.id]={
    name:name.value.trim(),units:goals.map(f=>f.value.trim()),project:project.value.trim()
   };
   save();dialog.close();
   if(root.dataset.course===c.id)open(c);else draw()
  };
  dialog.showModal();name.focus()
 }
 function open(c,initialSection="Overview"){
  root.dataset.course=c.id;
  catalog.hidden=true;detail.hidden=false;detail.replaceChildren();
  const back=btn("← All courses",()=>{
   delete root.dataset.course;
   detail.hidden=true;detail.replaceChildren();catalog.hidden=false;draw();
   (grid.querySelector('[data-id="'+c.id+'"]')||search).focus()
  });
  const title=el("h2",personal(c)?.name||c.title),info=el("section",null,"cl-info"),progress=meter(c),result=el("p");
  title.tabIndex=-1;result.setAttribute("role","status");
  info.append(el("small",subject(c)+" · "+c.level),title,link(c.video?"▶ Watch on YouTube · "+c.channel:"Search YouTube lessons",video(c)));
  info.append(btn("Download syllabus PDF",()=>careerDoc("FDE-"+c.id+"-syllabus",c.title,"FDE Mission 2027 · "+subject(c),[
   "PREREQUISITES",c.prereq,"","LEARNING OBJECTIVES",...c.units.map((u,i)=>(i+1)+". "+u),"","YOUTUBE LESSON",c.channel,video(c),"","PRACTICE PROJECT",c.project,"","KNOWLEDGE CHECK",c.question,"","Complete the checklist and answer the question in Courses for a self-study certificate."
  ].join("\n"),"Coastal"))," ",btn("Copy video link",async button=>{
   const target=button.currentTarget;try{await navigator.clipboard.writeText(video(c));target.textContent="Link copied"}catch{window.prompt("Copy the YouTube link",video(c))}
  }));
  info.append(btn("Change personal plan",()=>editPersonal(c))); 
  const lessons=el("section"),project=el("section"),quiz=el("section"),finish=el("section"),notes=el("textarea");
  lessons.append(el("h3","Practice checklist"),result,progress,el("p","Prerequisites · "+c.prereq),el("p","Check off each topic after practising it. Each lesson search opens YouTube in a new tab."));
  function step(parent,text,i){
   const row=el("div",null,"cl-step"),label=el("label"),box=el("input");box.type="checkbox";box.checked=done(c,i);
   box.onchange=()=>{set(c,i,box.checked);update()};
   label.append(box,el("span",text));row.append(label);
   if(i<5)row.append(link("Find lessons ↗","https://www.youtube.com/results?search_query="+encodeURIComponent(c.title+" "+text+" tutorial")));
   parent.append(row)
  }
  c.units.forEach((text,i)=>step(lessons,(i+1)+". "+text,i));
  project.append(el("h3","Practice project"),el("p",c.project));step(project,"I built and tested this project",5);
  notes.rows=4;notes.placeholder="Save implementation notes or a project link";notes.setAttribute("aria-label",c.title+" project notes");
  notes.value=state.courseNotes?.[key(c,"notes")]||"";
  notes.oninput=()=>{state.courseNotes??={};state.courseNotes[key(c,"notes")]=notes.value;save()};project.append(notes);
  const response=el("p");response.setAttribute("role","status");
  quiz.append(el("h3","Knowledge check"),el("p",c.question));
  const answers=el("div",null,"cl-answers"),shift=(courses.indexOf(c)+1)%3;
  for(let i=0;i<3;i++){
   const answer=c.answers[(i+shift)%3];
   answers.append(btn(answer,()=>{
    if(answer===c.correct){set(c,6,true);update()}else response.textContent="Try again. Review the syllabus or video before your next attempt."
   }))
  }
  quiz.append(answers,response);
  const name=el("input"),exportBtn=btn("Download certificate",()=>{
   if(count(c)!==7)return;
   if(!name.value.trim()){name.focus();name.setCustomValidity("Enter your name.");name.reportValidity();return}
   const date=state.courseNotes?.[key(c,"date")]||new Date().toLocaleDateString("en-IN");
   careerDoc("FDE-"+c.id+"-certificate","Certificate of completion","FDE MISSION 2027",[
    "Awarded to",name.value.trim(),"","COURSE",c.title,"Completed on "+date,"","SYLLABUS",...c.units.map((u,i)=>(i+1)+". "+u),"","PRACTICE PROJECT",c.project,"","KNOWLEDGE CHECK","Passed the course question.","","Self-study record based on learner checkmarks and a knowledge check.","Issued by the FDE Mission 2027 study portal. No external accreditation."
   ].join("\n"),"Executive")
  });
  name.type="text";name.maxLength=90;name.placeholder="Name for the certificate";name.setAttribute("aria-label",name.placeholder);name.oninput=()=>name.setCustomValidity("");
  const hint=el("p");
  finish.append(el("h3","Self-study certificate"),hint,name,exportBtn);
  function update(){
   const completed=count(c)===7;
   result.textContent=count(c)+" of 7 steps complete · "+percent(c)+"%";progress.value=count(c);
   if(done(c,6)){answers.hidden=true;response.textContent="Passed · "+c.correct}
   hint.textContent=completed?"Your self-study record is ready. This certificate has no external accreditation.":"Complete all five topics, the project and the knowledge check to unlock your certificate.";
   name.hidden=exportBtn.hidden=!completed
  }
  const room=el("div");
  const overview=el("section",null,"cl-syllabus"),practice=el("div");
  detail.append(back,info);
  const list=el("ol");
  for(const unit of c.units){
   const item=el("li",unit);
   if(c.id.startsWith("role-"))item.append(document.createTextNode(" · "),link("Find lessons","https://www.youtube.com/results?search_query="+encodeURIComponent(c.title+" "+unit)));
   list.append(item)
  }
  overview.append(el("h3","Syllabus"),list);
  practice.append(lessons,room,project,quiz,finish);
  if(ctx&&c.lessons)classroom(room,c,ctx);
  courseTabs(detail,c,ctx,overview,room,info,practice,initialSection);
  const plan=personal(c),roadmap=[...detail.querySelectorAll(".cr-pane")].find(p=>p.querySelector("h3")?.textContent==="Roadmap");
  if(plan&&roadmap){
   const section=el("section",null,"cl-personal-plan"),list=el("ol");
   section.append(el("h4","My personal milestones"));
   for(const unit of plan.units)list.append(el("li",unit));
   section.append(list,el("p","Project goal · "+plan.project),btn("Change personal plan",()=>editPersonal(c)));
   roadmap.append(section)
  }
  update();title.focus({preventScroll:true});root.scrollIntoView({block:"start"})
 }
 search.oninput=draw;draw();
 const c=courses.find(c=>c.id===selected||selected?.title?.trim().toLowerCase()===c.title.trim().toLowerCase());if(c)open(c,selected?.section)
}

window.addEventListener("fde-learning-session",()=>{
 const root=document.getElementById("learning-library");
 if(root){root.replaceChildren();library(root)}
});
