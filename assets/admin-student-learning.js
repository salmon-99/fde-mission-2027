import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import {courses as core} from "./course-catalog.js";
import {additionalCourses} from "./additional-courses.js?v=1";
const cfg=window.FDE_SUPABASE||{};
const db=cfg.url&&cfg.publishableKey?createClient(cfg.url,cfg.publishableKey):null;
const titles=new Map([...core,...additionalCourses].map(c=>[c.id,c.title]));
const title=id=>titles.get(id)||String(id).replace(/^(role|subject)-/,"").split("-").map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join(" ");
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const section=document.getElementById("admin-student-learning"),parent=document.getElementById("admin-content");
if(section&&parent){
 const search=section.querySelector("input"),refresh=section.querySelector("button"),status=section.querySelector("[role=status]"),list=section.querySelector(".student-learning-list"),stats=section.querySelector(".student-learning-stats");
 let rows=[],busy=false,loaded=false;
 function meter(done,total){
  const wrap=el("div",null,"student-learning-meter"),p=el("progress");p.max=Math.max(1,total);p.value=done;
  const pct=total?Math.round(done*100/total):0;
  p.setAttribute("aria-label",pct+" percent");wrap.append(p,el("span",done+" / "+total+" · "+pct+"%"));return wrap
 }
 function draw(){
  const q=search.value.trim().toLowerCase();list.replaceChildren();
  const matches=rows.filter(r=>String(r.user_email).toLowerCase().includes(q));
  stats.textContent=rows.length+" students · "+rows.filter(r=>r.updated_at||r.courses.length||r.roadmaps.length||r.enrollments.length).length+" with saved learning data";
  for(const r of matches){
   const card=el("details",null,"student-learning-card"),head=el("summary");
   head.append(el("strong",r.user_email||"Student"),el("span",(r.courses.length+r.enrollments.length)+" course records · "+r.roadmaps.length+" roadmaps"));
   card.append(head);
   const body=el("div",null,"student-learning-body");
   body.append(el("p",r.is_enabled?"Account enabled":"Account disabled"),el("p",r.updated_at?"Last synced · "+new Date(r.updated_at).toLocaleString():"No synced checklist progress"));
   body.append(el("h4","Self-study courses"));
   if(!r.courses.length)body.append(el("p","No completed course steps saved."));
   for(const c of r.courses){const row=el("div",null,"student-learning-item");row.append(el("strong",title(c.id)),meter(c.done,c.total));body.append(row)}
   body.append(el("h4","Enrolled courses"));
   if(!r.enrollments.length)body.append(el("p","No LMS enrollments."));
   for(const c of r.enrollments){const row=el("div",null,"student-learning-item");row.append(el("strong",c.title||title(c.id)),meter(c.chapters,c.total),el("small",c.passed?"Final exam passed":"Final exam not passed"));body.append(row)}
   body.append(el("h4","Roadmaps"));
   if(!r.roadmaps.length)body.append(el("p","No saved roadmaps."));
   for(const rmap of r.roadmaps){const row=el("div",null,"student-learning-item");row.append(el("strong",rmap.title),meter(rmap.done,rmap.total));body.append(row)}
   card.append(body);list.append(card)
  }
  if(!matches.length)list.append(el("p","No students match your search."));
 }
 async function load(){
  if(busy||parent.hidden||!db)return;
  busy=true;refresh.disabled=true;status.textContent="Loading student progress…";
  try{
   const all=[];
   for(let offset=0;;offset+=500){
    const {data,error}=await db.rpc("admin_student_learning_progress").order("user_email").range(offset,offset+499);
    if(error)throw error;
    all.push(...(data||[]));if(!data||data.length<500)break;
   }
   if(parent.hidden)return;
   rows=all;loaded=true;status.textContent="";draw();
  }catch(e){status.textContent=e.message||"Could not load student progress."}
  finally{busy=false;refresh.disabled=false}
 }
 search.addEventListener("input",draw);refresh.addEventListener("click",load);
 new MutationObserver(()=>{if(parent.hidden){rows=[];loaded=false;list.replaceChildren();stats.textContent=""}else if(!loaded)load()}).observe(parent,{attributes:true,attributeFilter:["hidden"]});
 db?.auth.onAuthStateChange(event=>{if(event==="SIGNED_OUT"){rows=[];loaded=false;list.replaceChildren();stats.textContent=""}else setTimeout(()=>{if(!loaded)load()},0)});
 if(!parent.hidden)load()
}
