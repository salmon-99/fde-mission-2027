import {addLearningLinks} from "./course-learning-links.js";
import {courses} from "./course-catalog.js";
import {additionalCourses} from "./additional-courses.js?v=1";
import {roleCourses} from "./role-courses.js?v=1";
export const groups=["Channels","Notebooks","PDFs","Videos","Links","Instagram","Roadmap"];
const aliases={js:["js","java script"],ts:["ts","type script"],react:["react","reactjs"],next:["nextjs"],spring:["spring"],rest:["rest api","restful api"],jpa:["jpa"],postgres:["postgres"],ai:["ai"],ml:["ml"],dl:["dl"],nn:["neural network"],llm:["llm","llms","large language model"],cv:["cv"]};
const norm=s=>String(s||"").toLowerCase().replace(/[^a-z0-9\u0080-\uffff]+/g," ").trim();
export function matches(c,item){
 const subject=norm(item.subject);
 const names=[c.title,courses.find(x=>x.id===c.id)?.title,...(aliases[c.id]||[])].map(norm).filter(Boolean);
 if(names.includes(subject))return true;
 // A selected course is authoritative; title-based matching is only for
 // unassigned legacy records, not resources explicitly tagged to another course.
 if(subject&&!["other","general","uncategorized","unassigned"].includes(subject))return false;
 let text=" "+norm(item.title)+" ";
 if(c.id==="spring")text=text.replaceAll(" spring boot "," ").replaceAll(" spring data "," ");
 if(c.id==="js")text=text.replace(/ (react|next|node|vue) js /g," ");
 return names.some(n=>text.includes(" "+n+" "))
}
export function groupCourseResources(course,files=[],links=[]){
 const result=Object.fromEntries(groups.map(name=>[name,[]]));
 for(const x of links)if(matches(course,x)&&groups.includes(x.category))result[x.category].push({type:"link",item:x});
 for(const x of files)if(matches(course,x)){
  const category=x.category==="Video"?"Videos":x.category==="PDF"?"PDFs":"Notebooks";
  result[category].push({type:"file",item:x});
 }
 return result;
}
export const resourceChanged=()=>window.dispatchEvent(new Event("fde:course-resource-change"));
export function openResourceCourse(subject,section){
 window.fdeOpenCourse={title:subject,section};
 page="Courses";render();window.scrollTo(0,0)
}
const table="course_resource_links";
function node(tag,text,cls){
 const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el
}
function action(label,run){
 const b=node("button",label);b.type="button";b.onclick=async()=>{
  b.disabled=true;
  try{await run()}catch(e){const msg=node("span",e.message||"Please retry.");msg.setAttribute("role","alert");b.after(msg)}
  finally{b.disabled=false}
 };return b
}
export function safeUrl(s){
 try{const u=new URL(s);if(u.protocol==="https:"&&!u.username&&!u.password)return u.href}catch{}
 return ""
}
function anchor(text,url){
 const a=node("a",text);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a
}
async function read(query){const {data,error}=await query;if(error)throw error;return data}
async function rows(db,name,fields){
 const all=[];
 for(let i=0;;i+=500){
  const page=await read(db.from(name).select(fields).order("created_at",{ascending:false}).order("id").range(i,i+499));
  all.push(...page);if(page.length<500)return all
 }
}
function external(item){
 const url=safeUrl(item.url);if(!url)return node("span","Invalid URL");
 const a=anchor(item.title+" ↗",url);a.title=url;
 const row=node("div",null,"cr-row");row.append(a,node("small",(item.creator_name?item.creator_name+" · ":"")+new URL(url).hostname+(item.approved?" · Approved":item.owner_shared?" · Shared":" · Pending review")));return row
}
export async function materialForm(root,db,admin,owner){
 const select=root.querySelector('[name=subject]'),host=root.querySelector("#cr-links");
 if(!select||!host)return;
 const names=new Set([...select.options].map(o=>o.text));
 function add(list){for(const c of list)if(c.title&&c.title.length<=80&&!names.has(c.title)){select.add(new Option(c.title));names.add(c.title)}}
 add([...courses,...additionalCourses,...roleCourses()]);
 if(window.fdeMaterialSubject){root.dataset.subject=window.fdeMaterialSubject;delete window.fdeMaterialSubject}
 if(root.dataset.subject){add([{title:root.dataset.subject}]);select.value=root.dataset.subject}
 select.onchange=()=>{root.dataset.subject=select.value};
 read(db.from("lms_courses").select("title").eq("active",true)).then(add).catch(()=>{});
 const form=root.querySelector("#sb-upload-form"),kind=form.elements.kind,file=form.elements.file,url=form.elements.url;
 const creatorLabel=node("label","Person name (optional)"),creator=node("input");
 creator.type="text";creator.maxLength=100;creator.placeholder="Creator or channel owner";creatorLabel.append(creator);form.prepend(creatorLabel);
 const shareLabel=node("label","Share link with signed-in students and show in course"),share=node("input");
 share.type="checkbox";share.checked=true;shareLabel.prepend(share);form.prepend(shareLabel);
 const cancel=action("Cancel edit",()=>finish());
 cancel.hidden=true;form.append(cancel);
 function finish(){
  delete form.dataset.editFile;delete form.dataset.editLink;
  cancel.hidden=true;kind.disabled=false;share.checked=true;form.elements.title.value=url.value=file.value=creator.value="";
  form.querySelector(".cr-status").textContent="";change()
 }
 function edit(x,isFile=false){
  finish();add([{title:x.subject}]);select.value=x.subject;
  form.elements.title.value=x.title;
  if(isFile){form.dataset.editFile=x.id;kind.value="File";kind.disabled=true}
  else{form.dataset.editLink=x.id;kind.value=x.category;url.value=x.url;creator.value=x.creator_name||"";share.checked=x.owner_shared===true}
  cancel.hidden=false;change();form.scrollIntoView({block:"center"});form.elements.title.focus()
 }
 form.addEventListener("edit-file",e=>edit(e.detail,true));
 function change(){
  const upload=kind.value==="File";creatorLabel.hidden=upload;shareLabel.hidden=upload;
  file.required=upload&&!form.dataset.editFile;url.required=!upload;
  file.parentElement.hidden=!upload;url.parentElement.hidden=upload;
  form.querySelector("#sb-upload-button").textContent=cancel.hidden?(upload?"Share file":"Save to course"):"Save changes";
  form.querySelector(".cr-status").textContent=form.dataset.editFile?"Leave the file blank to keep the current upload.":""
 }
 for(const g of groups)kind.add(new Option(g,g));
 kind.onchange=()=>{if(form.dataset.editLink&&kind.value==="File")finish();else change()};change();
 const status=node("p"),list=node("div");
 host.append(node("h3","Course links"),status,list);
 let links=[];
 function show(){
  list.replaceChildren();
  const term=root.querySelector("#sb-search").value.trim().toLowerCase();
  for(const x of links.filter(x=>[x.title,x.subject,x.category].join(" ").toLowerCase().includes(term))){
   const row=node("div",null,"cr-item");row.append(external(x),node("small",x.subject+" · "+x.category),action("Open course",()=>openResourceCourse(x.subject,x.category)));
   if(owner&&x.owner_id===owner)row.append(action("Edit link",()=>edit(x)));
   if(admin){
    if(!x.approved&&!x.owner_shared)row.append(action("Approve",async()=>{await read(db.from(table).update({approved:true}).eq("id",x.id).select("id").single());resourceChanged();await load()}));
    row.append(action("Remove",async()=>{if(confirm("Remove this link?")){await read(db.from(table).delete().eq("id",x.id).select("id").single());resourceChanged();await load()}}))
   }
   list.append(row)
  }
  status.textContent=list.childElementCount?"":"No course links found."
 }
 async function load(){try{links=await rows(db,table,"id,title,subject,category,url,creator_name,approved,owner_shared,owner_id");show()}catch{status.textContent="Unable to load course links. Reopen Study Materials to retry."}}
 root.querySelector("#sb-search").addEventListener("input",show);
 form.addEventListener("submit",async e=>{
  if(kind.value==="File")return;
  e.preventDefault();e.stopImmediatePropagation();
  const target=safeUrl(url.value),title=form.elements.title.value.trim(),submit=form.querySelector("#sb-upload-button"),msg=form.querySelector(".cr-status");
  if(!target||!title||!select.value){msg.textContent="Choose a course, enter a title and a valid HTTPS URL.";return}
  submit.disabled=true;
  try{
   const values={title,subject:select.value,category:kind.value,url:target,creator_name:creator.value.trim()||null,owner_shared:share.checked};
   const q=db.from(table);
   await read((form.dataset.editLink?q.update(values).eq("id",form.dataset.editLink).eq("owner_id",owner):q.insert(values)).select("id").single());
   finish();
   resourceChanged();
   msg.textContent="Saved to "+values.subject+" → "+values.category+(values.owner_shared?" · Shared with signed-in students.":" · Private to your account.");
   msg.append(" ",action("Open course",()=>openResourceCourse(values.subject,values.category)));
   await load()
  }catch(err){msg.textContent=err.message||"Unable to submit link."}finally{submit.disabled=false}
 },true);
 await load()
}

export function courseTabs(detail,c,ctx,overview,room,info,practice,initialSection="Overview"){
 const tabs=node("div",null,"cr-tabs"),panes={Overview:overview,Practice:practice},buttons={};
 tabs.setAttribute("role","group");tabs.setAttribute("aria-label","Course sections");
 detail.append(tabs,overview,practice);
 function select(name){
  if(name!=="Videos"&&!panes.Videos.hidden){
   panes.Videos.querySelector("video")?.pause();
   panes.Videos.querySelector("iframe")?.contentWindow?.postMessage(JSON.stringify({event:"command",func:"pauseVideo",args:[]}),"https://www.youtube-nocookie.com")
  }
  detail.dataset.section=name;
  for(const [key,pane] of Object.entries(panes)){
   pane.hidden=key!==name;
   buttons[key].setAttribute("aria-pressed",String(key===name))
  }
 }
 for(const name of ["Overview","Roadmap",...groups.filter(name=>name!=="Roadmap"),"Practice"]){
  buttons[name]=action(name,()=>{select(name);if(groups.includes(name))load()});tabs.append(buttons[name]);
  if(panes[name])continue;
  const pane=panes[name]=node("section",null,"cr-pane");
  pane.append(node("h3",name));detail.append(pane)
 }
 select(panes[initialSection]?initialSection:"Overview");
 const roadmap=panes.Roadmap,live=room.querySelector(".course-learning-roadmap");
 if(live)roadmap.append(live);
 else{
  const list=node("ol"),status=node("p");
  roadmap.append(status,list);
  function refreshRoadmap(){
   const completed=c.units.filter((_,i)=>!!state.checks["learn-"+c.id+"-"+i]).length;
   status.textContent=completed+" of "+c.units.length+" topics completed";
   list.replaceChildren(...c.units.map((unit,i)=>node("li",unit+(state.checks["learn-"+c.id+"-"+i]?" · Completed":""))));
  }
  buttons.Roadmap.addEventListener("click",refreshRoadmap);refreshRoadmap();
 }
 const tools=[...info.querySelectorAll("button")];
 panes.PDFs.append(tools[0]);panes.Videos.append(info.querySelector("a"),tools[1]);
 const channels=new Map([["freeCodeCamp.org","freecodecamp"],["Programming with Mosh","programmingwithmosh"],["Telusko","Telusko"],["Amigoscode","amigoscode"],["ByteByteGo","ByteByteGo"],["3Blue1Brown","3blue1brown"],["Andrej Karpathy","AndrejKarpathy"]]);
 const handle=channels.get(c.channel);
 if(c.channel)panes.Channels.append(anchor(handle?c.channel+" ↗":"Find "+c.channel+" on YouTube ↗",handle?"https://www.youtube.com/@"+handle:"https://www.youtube.com/results?search_query="+encodeURIComponent(c.channel+" channel")));
 const notes=node("textarea"),key="notebook-"+c.id;
 notes.placeholder="Write your own study notes…";notes.rows=6;notes.setAttribute("aria-label","Personal course notebook");
 notes.value=state.courseNotes?.[key]||"";
 notes.oninput=()=>{state.courseNotes??={};state.courseNotes[key]=notes.value;save()};
 panes.Notebooks.append(node("p","Personal notebook · Saved automatically"),notes);
 if(courses.some(x=>x.id===c.id))c.units.slice(0,5).forEach((name,i)=>{
  const row=node("div",null,"cr-row");
  row.append(anchor((i+1)+". "+name,"notes/chapters/"+c.id+"-"+(i+1)+".pdf"),node("small","PDF"));panes.PDFs.append(row)
 });
 if(ctx&&c.lessons){
  const [player,reference,writing]=room.querySelectorAll(":scope > details");
  if(player)panes.Videos.append(player);
  if(writing)panes.Notebooks.append(writing);
  if(reference)panes.PDFs.append(reference)
 }
 addLearningLinks(panes,c,anchor);
 const shared={};
 for(const name of groups){
  shared[name]=node("div");panes[name].append(shared[name]);
 }
 const status=node("p",null,"cr-message");status.setAttribute("role","status");
 detail.append(status);
 let request=0;
 async function load(){
  const version=++request;
  if(!ctx){status.textContent="Sign in to load shared materials.";return}
  status.textContent="Loading study materials…";
  const {db}=ctx;
  const [files,links]=await Promise.allSettled([
   rows(db,"study_materials","id,title,subject,category,storage_path,approved_at,owner_shared"),
   rows(db,table,"id,title,subject,category,url,creator_name,approved,owner_shared,owner_id")
  ]);
  if(version!==request||!detail.isConnected||!tabs.isConnected||ctx.account!==window.placementTools?.learning?.()?.account)return;
  for(const box of Object.values(shared))box.replaceChildren();
  const grouped=groupCourseResources(c,files.value||[],links.value||[]);
  for(const [category,resources] of Object.entries(grouped)){
   for(const {type,item:x} of resources){
    if(type==="link"){shared[category].append(external(x));continue}
    const row=node("div",null,"cr-row");
    row.append(node("span",x.title+(x.approved_at||x.owner_shared?"":" · Pending review")));
    for(const download of [false,true])row.append(action(download?"Download":"View",async()=>{
     const data=await read(db.storage.from("fde-study-materials").createSignedUrl(x.storage_path,90,download?{download:x.title}:undefined));
     anchor("",data.signedUrl).click()
    }));
    shared[category].append(row);
   }
   if(!resources.length&&files.status==="fulfilled"&&links.status==="fulfilled")
    shared[category].append(node("p","No saved "+category.toLowerCase()+" for this course yet."));
  }
  status.replaceChildren();
  if(files.status==="rejected"||links.status==="rejected")status.append("Some materials could not load. ",action("Retry",load));

 }
 load();
 const refresh=()=>{if(tabs.isConnected)load();else cleanup()};
 const cleanup=()=>{
  window.removeEventListener("fde:course-resource-change",refresh);
  window.removeEventListener("focus",refresh);
  observer.disconnect();
 };
 const observer=new MutationObserver(()=>{if(!tabs.isConnected)cleanup()});
 observer.observe(document.body,{childList:true,subtree:true});
 window.addEventListener("fde:course-resource-change",refresh);
 window.addEventListener("focus",refresh);
 const footer=node("div",null,"cr-footer");
 footer.append(node("span","Share a resource with this course"),action("Add in Study Materials ↗",()=>{
  window.fdeMaterialSubject=c.title;page="Study Materials";render();window.scrollTo(0,0)
 }));
 detail.append(footer)
}
