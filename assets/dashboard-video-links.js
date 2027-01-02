import {createClient} from "./supabase-client.js";
import {courses} from "./course-catalog.js";
import {groups} from "./course-resources.js?v=sync1";
const cfg=window.FDE_SUPABASE||{};
const db=cfg.url&&cfg.publishableKey?createClient(cfg.url,cfg.publishableKey):null;
let filter="All",previewTab="Instagram",entries=[],request=0;
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function safeUrl(value){try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password?u.href:""}catch{return ""}}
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
function instagramUrl(value){
 try{
  const u=new URL(value),host=u.hostname.toLowerCase(),parts=u.pathname.split("/").filter(Boolean);
  if(u.protocol!=="https:"||u.username||u.password||u.port||!["instagram.com","www.instagram.com"].includes(host)||parts.length!==1||!/^[a-zA-Z0-9._]{1,30}$/.test(parts[0])||["p","reel","reels","explore","accounts"].includes(parts[0].toLowerCase()))return "";
  return "https://www.instagram.com/"+parts[0]+"/";
 }catch{return ""}
}
function icon(kind){
 const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
 svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("aria-hidden","true");svg.setAttribute("class","rl-icon rl-"+kind);
 const paths={instagram:"M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M18 6h.01",video:"M3 7.5C3 5.6 4.6 4 6.5 4h11C19.4 4 21 5.6 21 7.5v9c0 1.9-1.6 3.5-3.5 3.5h-11C4.6 20 3 18.4 3 16.5z M10 8l6 4-6 4z",
 globe:"M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M2 12h20 M12 2c-5 5-5 15 0 20 M12 2c5 5 5 15 0 20",
 external:"M14 4h6v6 M20 4l-9 9 M10 5H5v15h15v-6"};
 const p=document.createElementNS(ns,"path");p.setAttribute("d",paths[kind]);p.setAttribute("fill",kind==="video"?"currentColor":"none");p.setAttribute("fill-rule","evenodd");p.setAttribute("stroke",kind==="video"?"none":"currentColor");p.setAttribute("stroke-width","1.8");p.setAttribute("stroke-linecap","round");p.setAttribute("stroke-linejoin","round");svg.append(p);return svg;
}
function button(label,fn){const b=el("button",label);b.type="button";b.onclick=fn;return b}
function resourceRow(x){
 const href=(x.category==="Videos"?videoUrl(x.url):x.category==="Instagram"?instagramUrl(x.url):"")||safeUrl(x.url);if(!href)return null;
 const a=el("a",undefined,"rl-resource");a.href=href;a.target="_blank";a.rel="noopener noreferrer";
 const text=el("span",undefined,"rl-resource-title");text.append(el("span",x.title));
 if(x.creator_name)text.append(el("small",x.creator_name,"rl-creator"));
 const badge=x.category==="Videos"?"Video":x.category==="Instagram"?"Instagram":x.category;
 a.append(icon(x.category==="Videos"?"video":x.category==="Instagram"?"instagram":"globe"),text,el("span",badge,"rl-badge rl-badge-"+badge.toLowerCase()),icon("external"));
 return a;
}
function fillPreview(root){
 const select=root.querySelector(".rl-preview-course"),body=root.querySelector(".rl-preview-body"),name=select.value;
 root.querySelectorAll(".rl-tab").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.tab===previewTab)));
 body.replaceChildren();
 const course=courses.find(c=>c.title===name);
 if(previewTab==="Overview"){
  body.append(el("h3",name||"Course overview"));
  if(course){body.append(el("p",course.level+" · "+course.prereq));const list=el("ol");course.units.forEach(u=>list.append(el("li",u)));body.append(list)}
  else body.append(el("p","Open Courses for the full syllabus."));
  return;
 }
 const matched=entries.filter(x=>x.subject?.trim().toLowerCase()===name.trim().toLowerCase()&&x.category===previewTab);
 for(const x of matched){const row=resourceRow(x);if(row)body.append(row)}
 if(!body.childElementCount)body.append(el("p","No saved "+(previewTab==="Videos"?"videos":"links")+" for this course yet.","rl-muted"));
}
function fillSaved(root){
 const list=root.querySelector(".rl-saved-list");list.replaceChildren();
 const shown=entries.filter(x=>filter==="All"||x.category===filter);
 if(!shown.length)list.append(el("p","No resources found for your account.","rl-muted"));
 for(const x of shown){
  const row=resourceRow(x);if(!row)continue;
  const item=el("div",undefined,"rl-saved-item"),line=el("div",undefined,"rl-saved-line"),menu=el("details",undefined,"rl-more");
  const summary=el("summary","⋮");summary.setAttribute("aria-label","Options for "+x.title);
  const copy=button("Copy link",async()=>{try{await navigator.clipboard.writeText(row.href);copy.textContent="Copied";menu.open=false}catch{window.prompt("Copy resource link",row.href)}});
  menu.append(summary,copy);line.append(row,menu);item.append(line,el("small",x.subject,"rl-muted"));list.append(item);
 }
 root.querySelectorAll(".rl-filter").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.filter===filter)));
 fillPreview(root);
}
async function load(root){
 const id=++request,list=root.querySelector(".rl-saved-list");
 if(!db){list.replaceChildren(el("p","Connect Supabase to save resources.","rl-muted"));return}
 list.replaceChildren(el("p","Loading saved resources…","rl-muted"));
 try{
  const {data,error}=await db.from("course_resource_links").select("title,subject,url,category,creator_name").in("category",groups).order("created_at",{ascending:false}).limit(200);
  if(id!==request||!root.isConnected)return;
  if(error)throw error;entries=data||[];fillSaved(root);
 }catch{
  if(id!==request||!root.isConnected)return;
  list.replaceChildren(el("p","Could not load resources.","rl-muted"),button("Retry",()=>load(root)));
 }
}
function createPanel(){
 const root=el("section",undefined,"resource-workspace");root.id="dashboard-video-links";
 const header=el("header",undefined,"rl-header");header.append(el("h2","Course resource links"),el("p","Saved course links · Private unless explicitly shared. All categories appear inside the selected course."));root.append(header);
 const layout=el("div",undefined,"rl-layout"),left=el("div",undefined,"rl-left"),formCard=el("section",undefined,"rl-card"),saved=el("section",undefined,"rl-card"),preview=el("section",undefined,"rl-card rl-preview");
 layout.append(left,preview);left.append(formCard,saved);root.append(layout);
 formCard.append(el("h3","Add resource"));
 const form=el("form",undefined,"rl-form"),subject=el("select"),kind=el("select"),title=el("input"),creator=el("input"),url=el("input");
 subject.required=true;subject.add(new Option("Choose a course",""));courses.forEach(c=>subject.add(new Option(c.title,c.title)));
 subject.value="Spring Boot";
 for(const category of groups)kind.add(new Option(category,category));kind.value="Instagram";
 title.required=true;title.maxLength=120;title.placeholder="Resource title";creator.maxLength=100;creator.placeholder="Person or channel name (optional)";
 url.type="url";url.required=true;url.placeholder="https://www.instagram.com/username/";
 kind.onchange=()=>{url.placeholder=kind.value==="Videos"?"https://www.youtube.com/watch?v=…":kind.value==="Instagram"?"https://www.instagram.com/username/":"https://example.com"};
 for(const [label,control] of [["Course",subject],["Resource type",kind],["Person name",creator],["Resource title",title],["URL",url]]){
  const l=el("label",undefined,"rl-field");l.append(el("span",label),control);form.append(l)
 }
 const sample=button("Fill Instagram example",()=>{
  kind.value="Instagram";kind.dispatchEvent(new Event("change"));
  title.value=subject.value+" tips";creator.value="Alex Developer";
  url.value="https://www.instagram.com/example/";
  status.textContent="Example filled. Replace the person name and Instagram URL before saving.";
 });
 sample.className="rl-sample";form.append(sample);
 const save=el("button","Save link","rl-save");save.type="submit";form.append(save);formCard.append(form);
 const status=el("p","","rl-status");status.setAttribute("role","status");formCard.append(status);
 const select=el("select",undefined,"rl-preview-course");select.setAttribute("aria-label","Preview course");
 courses.forEach(c=>select.add(new Option(c.title,c.title)));select.value="Spring Boot";
 const tabs=el("div",undefined,"rl-tabs");tabs.setAttribute("aria-label","Course content");
 for(const name of ["Overview",...groups]){
  const b=button(name,()=>{previewTab=name;fillPreview(root)});b.className="rl-tab";b.dataset.tab=name;tabs.append(b)
 }
 const previewBody=el("div",undefined,"rl-preview-body");preview.append(el("h3","Course content"),select,tabs,previewBody);
 select.onchange=()=>fillPreview(root);
 subject.onchange=()=>{if(subject.value){if(![...select.options].some(o=>o.value===subject.value))select.add(new Option(subject.value,subject.value));select.value=subject.value;fillPreview(root)}};
 saved.append(el("h3","Saved course links"));
 const filters=el("div",undefined,"rl-filters");
 for(const [name,value] of [["All","All"],...groups.map(name=>[name,name])]){
  const b=button(name,()=>{filter=value;fillSaved(root)});b.className="rl-filter";b.dataset.filter=value;filters.append(b)
 }
 saved.append(filters,el("div",undefined,"rl-saved-list"));
 form.onsubmit=async e=>{
  e.preventDefault();const href=(kind.value==="Videos"?videoUrl(url.value):kind.value==="Instagram"?instagramUrl(url.value):"")||safeUrl(url.value);
  if(kind.value==="Instagram"&&href==="https://www.instagram.com/example/"){status.textContent="Replace the example URL with a real Instagram profile before saving.";return}
  if(!href||!title.value.trim()||!subject.value){status.textContent=kind.value==="Videos"?"Enter a valid YouTube video URL, course and title.":kind.value==="Instagram"?"Enter a valid Instagram profile URL, course and title.":"Enter a valid HTTPS URL, course and title.";return}
  if(!db){status.textContent="Supabase is unavailable.";return}
  save.disabled=true;status.textContent="Saving…";
  try{
   const {error:authError,data:auth}=await db.auth.getUser();if(authError||!auth.user)throw Error("Sign in again to save links.");
   const {error}=await db.from("course_resource_links").insert({title:title.value.trim(),subject:subject.value,category:kind.value,url:href,creator_name:creator.value.trim()||null,owner_shared:false}).select("id").single();
   if(error)throw error;
   select.value=subject.value;previewTab=kind.value;filter="All";
   title.value="";creator.value="";url.value="";status.textContent="Private link saved to your course content.";window.dispatchEvent(new Event("fde:course-resource-change"));
  }catch(err){status.textContent=err.message||"Could not save link."}finally{save.disabled=false}
 };
 fillPreview(root);
 if(db)db.from("lms_courses").select("title").eq("active",true).then(({data})=>{
  const names=new Set([...subject.options].map(o=>o.value));
  for(const c of data||[])if(c.title&&!names.has(c.title)){subject.add(new Option(c.title,c.title));select.add(new Option(c.title,c.title));names.add(c.title)}
 }).catch(()=>{});
 return root;
}
window.addEventListener("fde:course-resource-change",()=>{const panel=document.getElementById("dashboard-video-links");if(panel?.isConnected)load(panel)});
function mount(){
 const view=document.getElementById("view"),admin=document.getElementById("admin-content");
 const student=view&&document.getElementById("title")?.textContent==="Dashboard"&&document.documentElement.classList.contains("fde-authenticated");
 const adminReady=admin&&!admin.hidden;
 if(!student&&!adminReady){request++;return}
 const host=adminReady?admin:view;if(host.querySelector("#dashboard-video-links"))return;
 const panel=createPanel();
 if(adminReady)host.prepend(panel);
 else {const hero=host.querySelector(".hero");if(hero)hero.before(panel);else host.prepend(panel)}
 load(panel);
}
const style=el("style");style.textContent=`
.resource-workspace{--rl-ink:#14273b;--rl-muted:#526579;--rl-line:#cdd9e3;--rl-teal:#087e75;color:var(--rl-ink);margin:1rem 0 1.5rem;min-width:0}
.rl-header{margin:0 0 1.1rem}.rl-header h2{font-size:clamp(25px,3vw,38px);letter-spacing:-.045em;line-height:1.15;margin:0;color:var(--rl-ink)}.rl-header p{margin:.3rem 0;color:var(--rl-muted);font-size:1rem}
.rl-layout{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(270px,1fr);gap:1rem;align-items:stretch}
.rl-left{display:grid;gap:1rem;align-content:start;min-width:0}
.resource-workspace .rl-card{background:#fff;border:1px solid var(--rl-line);border-radius:15px;box-shadow:0 4px 14px #17334d0d;padding:clamp(15px,2vw,26px);min-width:0}
.resource-workspace h3{font-size:clamp(19px,2vw,25px);letter-spacing:-.035em;color:var(--rl-ink);margin:0 0 1rem}
.resource-workspace .rl-form{display:grid;gap:.8rem}
.resource-workspace .rl-field{display:grid;grid-template-columns:minmax(70px,.55fr) minmax(0,2fr);align-items:center;gap:.6rem;font-weight:650;font-size:.92rem}
.resource-workspace :is(input,select){width:100%;min-width:0;border:1px solid #b8c8d5;border-radius:8px;background:#fff;color:var(--rl-ink);padding:.7rem .75rem;font:inherit;font-weight:400}
.resource-workspace button{font:inherit;cursor:pointer}
.resource-workspace .rl-save{width:100%;background:var(--rl-teal);color:#fff;border:0;border-radius:8px;padding:.85rem;font-weight:750;margin-top:.35rem}
.resource-workspace button:disabled{opacity:.6;cursor:wait}
.resource-workspace :is(a,button,input,select):focus-visible{outline:3px solid #2bb8ab;outline-offset:2px}
.resource-workspace .rl-sample{justify-self:start;background:transparent;border:1px solid var(--rl-line);color:var(--rl-teal);border-radius:8px;padding:.45rem .7rem;font-size:.85rem}
.rl-status,.rl-muted{font-size:.85rem;color:var(--rl-muted)}.rl-status:empty{display:none}
.rl-filters,.rl-tabs{display:flex;gap:.3rem;flex-wrap:wrap}
.resource-workspace .rl-filter{background:#fff;color:var(--rl-muted);border:1px solid var(--rl-line);border-radius:20px;padding:.3rem .7rem;font-size:.78rem}
.resource-workspace .rl-filter[aria-pressed=true]{background:#d9f4ee;color:#075e55;border-color:#9bd9cf}
.rl-saved-list,.rl-preview-body{display:grid;gap:.6rem;margin-top:.85rem}
.rl-saved-item > small{display:block;margin:.2rem .3rem}
.rl-saved-line{display:flex;align-items:center;gap:.3rem}
.rl-saved-line > .rl-resource{flex:1}
.rl-more{position:relative;flex:none}
.rl-more summary{cursor:pointer;list-style:none;padding:.35rem .55rem;border-radius:6px;font-size:1.25rem}
.rl-more summary::-webkit-details-marker{display:none}
.rl-more button{position:absolute;right:0;z-index:3;white-space:nowrap;background:white;border:1px solid var(--rl-line);border-radius:6px;padding:.4rem .65rem;color:var(--rl-ink);box-shadow:0 3px 10px #17334d20}
.resource-workspace .rl-resource{display:flex;align-items:center;gap:.65rem;border:1px solid var(--rl-line);border-radius:9px;padding:.7rem .75rem;background:#fff;text-decoration:none;color:var(--rl-ink);min-width:0}
.resource-workspace .rl-resource:hover{border-color:var(--rl-teal);background:#f2fbf8}
.rl-creator{display:block;font-size:.78rem;font-weight:400;color:var(--rl-muted)}
.rl-icon.rl-instagram{color:#b52679}
.rl-badge-instagram{background:#f9e1f1;color:#902366}
.rl-badge-youtube{background:#ffe4e7;color:#a21b2b}
.rl-badge-website{background:#e1eaff;color:#244e99}
.rl-resource-title{flex:1;font-weight:650;overflow-wrap:anywhere;min-width:0}
.rl-icon{width:21px;height:21px;flex:none;color:#234456}.rl-icon.rl-video{color:#d52732}.rl-icon.rl-external{width:17px;height:17px}
.rl-badge{font-size:.7rem;font-weight:650;color:#075e55;background:#d9f4ee;border-radius:5px;padding:.2rem .4rem;white-space:nowrap}
.rl-tabs{border-bottom:1px solid var(--rl-line);margin:1rem 0 .5rem;gap:0}
.resource-workspace .rl-tab{flex:1;border:0;border-bottom:3px solid transparent;border-radius:0;background:transparent;color:var(--rl-muted);padding:.65rem .3rem;font-weight:650}
.resource-workspace .rl-tab[aria-pressed=true]{border-bottom-color:var(--rl-teal);color:var(--rl-teal)}
.rl-preview-body ol{padding-left:1.3rem}.rl-preview-body li{margin:.4rem 0}
@media(max-width:850px){.rl-layout{grid-template-columns:1fr}.rl-preview{min-height:200px}}
@media(max-width:480px){.resource-workspace .rl-field{grid-template-columns:1fr;gap:.25rem}.rl-badge{font-size:.65rem}.rl-resource{gap:.4rem!important}}
@media print{.resource-workspace{display:none!important}}
`;document.head.append(style);
new MutationObserver(mount).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:["class","hidden"]});mount();
