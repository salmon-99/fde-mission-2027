import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import {courses} from "./course-catalog.js";
const cfg=window.FDE_SUPABASE||{};
const db=cfg.url&&cfg.publishableKey?createClient(cfg.url,cfg.publishableKey):null;
let request=0,filter="All",panel=null;
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function safeUrl(value){
 try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password?u.href:""}catch{return ""}
}
function videoUrl(value){
 try{
  const u=new URL(value),host=u.hostname.toLowerCase();
  if(u.protocol!=="https:"||u.username||u.password||u.port)return "";
  let id="";
  if(host==="youtu.be")id=u.pathname.split("/")[1]||"";
  else if(["youtube.com","www.youtube.com","m.youtube.com"].includes(host)){
   if(u.pathname==="/watch")id=u.searchParams.get("v")||"";
   else id=u.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]+)/)?.[1]||"";
  }
  return /^[\w-]{11}$/.test(id)?"https://www.youtube.com/watch?v="+id:"";
 }catch{return ""}
}
async function load(root){
 const id=++request,list=root.querySelector(".dl-list");
 list.replaceChildren(el("p","Loading saved links…"));
 if(!db){list.replaceChildren(el("p","Connect Supabase to save links."));return}
 try{
  let query=db.from("course_resource_links").select("title,subject,url,category").in("category",["Videos","Links"]).order("created_at",{ascending:false}).limit(100);
  if(filter!=="All")query=query.eq("category",filter);
  const {data,error}=await query;
  if(id!==request||!root.isConnected)return;
  list.replaceChildren();
  if(error)throw error;
  const entries=(data||[]).map(x=>({...x,href:x.category==="Videos"?videoUrl(x.url):safeUrl(x.url)})).filter(x=>x.href);
  if(!entries.length){list.append(el("p","No saved links in this view yet."));return}
  for(const x of entries){
   const row=el("div",undefined,"dl-row"),a=el("a",x.title+" ↗");a.href=x.href;a.target="_blank";a.rel="noopener noreferrer";
   row.append(a,el("small",x.subject+" · "+(x.category==="Videos"?"YouTube":"Website")));list.append(row);
  }
 }catch(e){if(id===request&&root.isConnected){list.replaceChildren(el("p","Could not load saved links."));const retry=el("button","Retry");retry.type="button";retry.onclick=()=>load(root);list.append(retry)}}
}
async function extraCourses(select){
 if(!db)return;
 try{
  const {data,error}=await db.from("lms_courses").select("title").eq("active",true);
  if(error)return;
  const names=new Set([...select.options].map(o=>o.value));
  for(const c of data||[])if(c.title&&!names.has(c.title)){select.add(new Option(c.title,c.title));names.add(c.title)}
 }catch{}
}
function createPanel(){
 const root=el("section",undefined,"dashboard-video-links");root.id="dashboard-video-links";
 root.append(el("h2","Course resource links"),el("p","Add a YouTube video or website to a course. Saved links appear in the course content for signed-in students and admins.","dl-muted"));
 const form=el("form",undefined,"dl-form"),subject=el("select"),kind=el("select"),title=el("input"),url=el("input");
 subject.required=true;subject.add(new Option("Choose a course",""));courses.forEach(c=>subject.add(new Option(c.title,c.title)));
 kind.add(new Option("YouTube video","Videos"));kind.add(new Option("Website link","Links"));
 title.required=true;title.maxLength=120;title.placeholder="Resource title";
 url.type="url";url.required=true;url.placeholder="https://www.youtube.com/watch?v=…";
 kind.onchange=()=>{url.placeholder=kind.value==="Videos"?"https://www.youtube.com/watch?v=…":"https://example.com"};
 for(const [label,control] of [["Course",subject],["Resource type",kind],["Title",title],["URL",url]]){const l=el("label",label);l.append(control);form.append(l)}
 const save=el("button","Save link");save.type="submit";form.append(save);
 const status=el("p","","dl-muted");status.setAttribute("role","status");
 form.onsubmit=async e=>{
  e.preventDefault();const href=kind.value==="Videos"?videoUrl(url.value):safeUrl(url.value);
  if(!href||!title.value.trim()){status.textContent=kind.value==="Videos"?"Enter a valid YouTube video URL and title.":"Enter a valid HTTPS website URL and title.";return}
  if(!db){status.textContent="Supabase is unavailable.";return}
  save.disabled=true;status.textContent="Saving…";
  try{
   const {error:authError,data:auth}=await db.auth.getUser();if(authError||!auth.user)throw Error("Sign in again to save links.");
   const {error}=await db.from("course_resource_links").insert({title:title.value.trim(),subject:subject.value,category:kind.value,url:href,owner_shared:true}).select("id").single();
   if(error)throw error;
   form.reset();url.placeholder="https://www.youtube.com/watch?v=…";status.textContent="Saved to the course's Videos or Links tab.";filter="All";updateFilters(root);await load(root);
  }catch(err){status.textContent=err.message||"Could not save link."}finally{save.disabled=false}
 };
 const filters=el("div",undefined,"dl-filters");
 for(const name of ["All","Videos","Links"]){const b=el("button",name);b.type="button";b.dataset.filter=name;b.onclick=()=>{filter=name;updateFilters(root);load(root)};filters.append(b)}
 root.append(form,status,el("h3","Saved course links"),filters,el("div",undefined,"dl-list"));
 extraCourses(subject);return root;
}
function updateFilters(root){root.querySelectorAll("[data-filter]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.filter===filter)))}
function mount(){
 const view=document.getElementById("view"),admin=document.getElementById("admin-content");
 const student=view&&document.getElementById("title")?.textContent==="Dashboard"&&document.documentElement.classList.contains("fde-authenticated");
 const adminReady=admin&&!admin.hidden;
 if(!student&&!adminReady){panel=null;request++;return}
 const host=adminReady?admin:view;
 if(host.querySelector("#dashboard-video-links"))return;
 panel=createPanel();filter="All";updateFilters(panel);
 if(adminReady)host.prepend(panel);
 else {const hero=host.querySelector(".hero");if(hero)hero.after(panel);else host.prepend(panel)}
 load(panel);
}
const style=el("style");style.textContent=`
.dashboard-video-links{background:#fff;color:#173143;border:1px solid #dbe3e9;border-radius:16px;padding:1.2rem;margin:1rem 0;box-shadow:0 4px 16px #193d5010}
.dashboard-video-links h2,.dashboard-video-links h3{margin:.25rem 0}
.dl-muted,.dl-row small{color:#526b7a;font-size:.85rem}
.dl-form{display:grid;grid-template-columns:repeat(4,minmax(0,1fr)) auto;gap:.7rem;align-items:end;margin:1rem 0}
.dl-form label{display:grid;gap:.35rem;font-size:.85rem;font-weight:600}
.dl-form input,.dl-form select{width:100%;min-width:0;border:1px solid #cbd5df;border-radius:8px;background:#fff;color:#173143;padding:.65rem;font:inherit}
.dashboard-video-links button{border:1px solid #126d6a;border-radius:8px;background:#126d6a;color:white;padding:.65rem .9rem;cursor:pointer;font:inherit}
.dl-filters{display:flex;gap:.4rem;margin:.6rem 0}.dl-filters button{background:white;color:#126d6a}.dl-filters button[aria-pressed=true]{background:#126d6a;color:white}
.dl-row{display:flex;justify-content:space-between;gap:.7rem;align-items:center;border-top:1px solid #dbe3e9;padding:.65rem 0;overflow-wrap:anywhere}
.dl-row a{color:#126d6a;font-weight:650}
@media(max-width:1050px){.dl-form{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:600px){.dl-form{grid-template-columns:1fr}.dl-row{flex-wrap:wrap}}
@media print{.dashboard-video-links{display:none!important}}
`;document.head.append(style);
new MutationObserver(mount).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:["class","hidden"]});mount();
