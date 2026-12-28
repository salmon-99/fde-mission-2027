import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import {courses} from "./course-catalog.js";
const cfg=window.FDE_SUPABASE||{};
const db=cfg.url&&cfg.publishableKey?createClient(cfg.url,cfg.publishableKey):null;
let panel=null,request=0;
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function validVideo(value){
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
 const id=++request,list=root.querySelector(".dl-list"),message=root.querySelector("[role=status]");
 list.replaceChildren(el("p","Loading saved links…"));
 if(!db){list.replaceChildren(el("p","Connect Supabase to save links."));return}
 const {data,error}=await db.from("course_resource_links").select("title,subject,url").eq("category","Videos").order("created_at",{ascending:false}).limit(12);
 if(id!==request||!root.isConnected)return;
 list.replaceChildren();
 if(error){list.append(el("p","Could not load saved links."));const retry=el("button","Retry");retry.type="button";retry.onclick=()=>load(root);list.append(retry);return}
 const videos=(data||[]).map(x=>({...x,href:validVideo(x.url)})).filter(x=>x.href);
 if(!videos.length){list.append(el("p","No saved YouTube videos yet."));return}
 for(const x of videos){
  const row=el("div",undefined,"dl-row"),a=el("a",x.title+" ↗");a.href=x.href;a.target="_blank";a.rel="noopener noreferrer";
  row.append(a,el("small",x.subject));list.append(row);
 }
}
function mount(){
 const view=document.getElementById("view");
 if(!view||document.getElementById("title")?.textContent!=="Dashboard"||!document.documentElement.classList.contains("fde-authenticated")){panel=null;request++;return}
 if(view.querySelector("#dashboard-video-links"))return;
 panel=el("section",undefined,"dashboard-video-links");panel.id="dashboard-video-links";
 const root=panel;
 root.append(el("h2","YouTube links"),el("p","Save a course video for your signed-in learning library.","dl-muted"));
 const form=el("form",undefined,"dl-form"),subject=el("select"),title=el("input"),url=el("input");
 subject.required=true;subject.add(new Option("Choose a course",""));courses.forEach(c=>subject.add(new Option(c.title,c.title)));
 title.required=true;title.maxLength=120;title.placeholder="Video title";
 url.type="url";url.required=true;url.placeholder="https://www.youtube.com/watch?v=…";
 for(const [label,control] of [["Course",subject],["Title",title],["YouTube URL",url]]){const l=el("label",label);l.append(control);form.append(l)}
 const save=el("button","Save link");save.type="submit";form.append(save);
 const status=el("p","","dl-muted");status.setAttribute("role","status");
 form.onsubmit=async e=>{
  e.preventDefault();const href=validVideo(url.value);if(!href){status.textContent="Enter a valid YouTube video URL.";return}
  if(!db){status.textContent="Supabase is unavailable.";return}
  save.disabled=true;status.textContent="Saving…";
  try{
   const {error:authError,data:auth}=await db.auth.getUser();if(authError||!auth.user)throw Error("Sign in again to save links.");
   const {error}=await db.from("course_resource_links").insert({title:title.value.trim(),subject:subject.value,category:"Videos",url:href,owner_shared:true}).select("id").single();
   if(error)throw error;
   form.reset();status.textContent="Link saved to the course Videos tab.";await load(root);
  }catch(err){status.textContent=err.message||"Could not save link."}finally{save.disabled=false}
 };
 root.append(form,status,el("h3","Recent saved videos"),el("div",undefined,"dl-list"));
 const hero=view.querySelector(".hero");if(hero)hero.after(root);else view.prepend(root);
 load(root);
}
const style=el("style");style.textContent=`
.dashboard-video-links{background:#fff;color:#173143;border:1px solid #dbe3e9;border-radius:16px;padding:1.2rem;margin:1rem 0;box-shadow:0 4px 16px #193d5010}
.dashboard-video-links h2,.dashboard-video-links h3{margin:.25rem 0}
.dl-muted,.dl-row small{color:#526b7a;font-size:.85rem}
.dl-form{display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) auto;gap:.7rem;align-items:end;margin:1rem 0}
.dl-form label{display:grid;gap:.35rem;font-size:.85rem;font-weight:600}
.dl-form input,.dl-form select{width:100%;min-width:0;border:1px solid #cbd5df;border-radius:8px;background:#fff;color:#173143;padding:.65rem;font:inherit}
.dl-form button,.dl-list button{border:0;border-radius:8px;background:#126d6a;color:white;padding:.7rem 1rem;cursor:pointer;font:inherit}
.dl-row{display:flex;justify-content:space-between;gap:.7rem;align-items:center;border-top:1px solid #dbe3e9;padding:.65rem 0;overflow-wrap:anywhere}
.dl-row a{color:#126d6a;font-weight:650}
@media(max-width:760px){.dl-form{grid-template-columns:1fr}.dl-row{flex-wrap:wrap}}
@media print{.dashboard-video-links{display:none!important}}
`;document.head.append(style);
new MutationObserver(mount).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:["class"]});mount();
