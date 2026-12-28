import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg=window.FDE_SUPABASE||{};
const api=cfg.url&&cfg.publishableKey?createClient(cfg.url,cfg.publishableKey):null;
let owner="",pending=false,box=null,dayKey="";
const dateFmt=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"});
function dateKey(){const p=dateFmt.formatToParts(new Date());const v=t=>p.find(x=>x.type===t).value;return v("year")+"-"+v("month")+"-"+v("day")}
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function key(){return "fde27-todo:"+owner+":"+dateKey()}
function read(){try{const a=JSON.parse(localStorage.getItem(key())||"[]");return Array.isArray(a)?a.filter(x=>x&&typeof x.text==="string"):[]}catch{return []}}
function write(items){try{localStorage.setItem(key(),JSON.stringify(items));return true}catch{return false}}
function paint(){
 if(!box?.isConnected||!owner)return;
 const items=read();box.replaceChildren();
 const heading=el("div",undefined,"ft-heading");
 const title=el("div");title.append(el("h2","Today's to-do list"),el("p","Daily tasks · India time · Saved in this browser","ft-muted"));
 const done=items.filter(x=>x.done).length;
 heading.append(title,el("span",done+" / "+items.length+" completed","ft-count"));box.append(heading);
 const progress=el("progress");progress.max=items.length||1;progress.value=done;progress.setAttribute("aria-label","Tasks completed");box.append(progress);
 const form=el("form",undefined,"ft-form"),input=el("input");input.placeholder="Add a task for today";input.maxLength=200;input.required=true;input.setAttribute("aria-label","New task");
 const add=el("button","Add task");add.type="submit";form.append(input,add);box.append(form);
 const notice=el("p","","ft-muted");notice.setAttribute("role","status");box.append(notice);
 function commit(next){if(!write(next)){notice.textContent="Browser storage is unavailable. Task could not be saved.";return false}paint();return true}
 form.onsubmit=e=>{e.preventDefault();const text=input.value.trim();if(!text)return;if(commit([...items,{id:crypto.randomUUID(),text,done:false}]))box.querySelector("input")?.focus()};
 if(!items.length)box.append(el("p","No tasks yet. Add your first task above.","ft-muted"));
 const list=el("ul",undefined,"ft-list");
 items.forEach((task,i)=>{
  const row=el("li"),label=el("label",undefined,task.done?"ft-done":"");const check=el("input");check.type="checkbox";check.checked=!!task.done;
  check.onchange=()=>{const next=read();const item=next.find(x=>x.id===task.id);if(item){item.done=check.checked;commit(next)}};
  label.append(check,el("span",task.text));const remove=el("button","Remove");remove.type="button";remove.setAttribute("aria-label","Remove "+task.text);
  remove.onclick=()=>commit(read().filter(x=>x.id!==task.id));row.append(label,remove);list.append(row);
 });box.append(list);
}
async function mount(){
 const auth=document.documentElement.classList.contains("fde-authenticated");
 if(!auth){owner="";box?.remove();box=null;return}
 const title=document.getElementById("title")?.textContent,view=document.getElementById("view");
 if(!view||!["Dashboard","Attendance","Attendance Calendar"].includes(title)){box=null;return}
 if(view.querySelector("#fde-todo-panel"))return;
 if(!owner){
  if(pending||!api)return;pending=true;
  try{const {data,error}=await api.auth.getUser();if(!error&&document.documentElement.classList.contains("fde-authenticated"))owner=data.user?.id||""}finally{pending=false}
  if(!owner)return;
  return mount();
 }
 box=el("section",undefined,"fde-todo-panel");box.id="fde-todo-panel";view.prepend(box);dayKey=dateKey();paint();
}
const style=el("style");style.textContent=`
.fde-todo-panel{background:#fff;color:#173143;border:1px solid #dbe3e9;border-radius:16px;padding:1.2rem;margin-bottom:1rem;box-shadow:0 4px 16px #193d5010}
.ft-heading,.ft-form,.ft-list li,.ft-list label{display:flex;align-items:center;gap:.7rem}
.ft-heading,.ft-list li{justify-content:space-between;flex-wrap:wrap}
.fde-todo-panel h2{margin:0;font-size:1.3rem}.ft-muted{color:#596e7d;font-size:.86rem;margin:.4rem 0}
.ft-count{background:#d9f3ec;color:#145d4b;border-radius:20px;padding:.35rem .7rem;font-size:.8rem;font-weight:600}
.fde-todo-panel progress{width:100%;height:.6rem;accent-color:#126d6a;margin:.5rem 0}
.ft-form{margin:.7rem 0}.ft-form input{flex:1;min-width:0;border:1px solid #cbd5df;border-radius:8px;padding:.65rem;color:#173143;background:#fff}
.fde-todo-panel button{border:1px solid #cbd5df;background:#fff;color:#126d6a;border-radius:8px;padding:.5rem .7rem;cursor:pointer}
.ft-form button{background:#126d6a;color:white;border-color:#126d6a}
.ft-list{list-style:none;padding:0;margin:0}.ft-list li{padding:.6rem 0;border-top:1px solid #e2e8f0}
.ft-list label{flex:1;min-width:0;overflow-wrap:anywhere}.ft-list input{accent-color:#126d6a;width:1.1rem;height:1.1rem}
.ft-done span{text-decoration:line-through;color:#64748b}
@media print{.fde-todo-panel{display:none!important}}
`;document.head.append(style);
new MutationObserver(()=>{mount().catch(()=>{})}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:["class"]});
mount().catch(()=>{});
setInterval(()=>{if(box?.isConnected&&dayKey!==dateKey()){dayKey=dateKey();paint()}},60000);
