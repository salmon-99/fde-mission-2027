/* FDE Mission 2027 · Free hybrid learning library
   Files remain on Google Drive, YouTube, or GitHub.
   Saved links/notes live only in this browser's localStorage. */
(() => {
"use strict";
const KEY="fde_hybrid_library_v1";
const CATS=["All","PDF","Video","Image"];
const SUBJECTS=["Java","DSA","Spring Boot","Python","AI / ML","LLMs","RAG","Agentic AI","System Design","Cloud / DevOps","Projects","Other"];
let items=[],filter="All",search="",notice="",isError=false,editing=null,preview=null,activeRoot=null;
try {const old=JSON.parse(localStorage.getItem(KEY)||"[]");if(Array.isArray(old))items=old.filter(x=>x&&typeof x==="object").slice(0,500)} catch(e){}
const esc=s=>String(s??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const typeIcon={PDF:"📕",Video:"🎬",Image:"🖼️"};
function linkInfo(value,type) {
  let u;try{u=new URL(value.trim())}catch{return {error:"Enter a complete https:// URL."}}
  if(u.protocol!=="https:")return {error:"Only HTTPS links are accepted."};
  const host=u.hostname.toLowerCase();
  if(u.username||u.password)return {error:"Links containing credentials are not supported."};
  if(type==="PDF"){
    if(!["drive.google.com","docs.google.com"].includes(host))return {error:"PDF links must come from Google Drive."};
    let id="";
    const m=u.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if(m)id=m[1];
    else if(u.pathname==="/open"||u.pathname==="/uc")id=u.searchParams.get("id")||"";
    if(!/^[a-zA-Z0-9_-]{10,}$/.test(id))return {error:"Use a Google Drive file sharing link (drive.google.com/file/d/FILE_ID/view)."};
    return {href:u.href,embed:"https://drive.google.com/file/d/"+encodeURIComponent(id)+"/preview",provider:"Google Drive"};
  }
  if(type==="Video"){
    if(!["youtube.com","www.youtube.com","m.youtube.com","youtube-nocookie.com","www.youtube-nocookie.com","youtu.be","www.youtu.be"].includes(host))return {error:"Video links must be from YouTube."};
    let id="";
    if(host.endsWith("youtu.be"))id=u.pathname.split("/")[1]||"";
    else if(u.pathname==="/watch")id=u.searchParams.get("v")||"";
    else {const m=u.pathname.match(/^\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]+)/);if(m)id=m[1]}
    if(!/^[a-zA-Z0-9_-]{11}$/.test(id))return {error:"Enter a valid YouTube video or Shorts URL."};
    return {href:u.href,embed:"https://www.youtube-nocookie.com/embed/"+id,provider:"YouTube"};
  }
  if(type==="Image"){
    const allowed=["raw.githubusercontent.com","github.com","user-images.githubusercontent.com","private-user-images.githubusercontent.com","avatars.githubusercontent.com"];
    if(!allowed.includes(host))return {error:"Image links must come from public GitHub-hosted files."};
    if(host==="github.com" && !/^\/[^/]+\/[^/]+\/(blob|raw)\//.test(u.pathname))return {error:"Use a GitHub image file URL (not a repository homepage)."};
    let embed=u.href;
    if(host==="github.com"&&u.pathname.includes("/blob/"))embed="https://raw.githubusercontent.com"+u.pathname.replace("/blob/","/");
    return {href:u.href,embed,provider:"GitHub"};
  }
  return {error:"Choose a supported resource type."};
}
function store(){try{localStorage.setItem(KEY,JSON.stringify(items));return true}catch(e){message("Browser storage is full. Export your resource list and remove older items.",true);return false}}
function message(txt,err=false){notice=txt;isError=err;draw()}
function stats(){return {total:items.length,pdf:items.filter(x=>x.type==="PDF").length,video:items.filter(x=>x.type==="Video").length,image:items.filter(x=>x.type==="Image").length}}
function formMarkup(){
 const item=items.find(x=>x.id===editing)||{};
 return `<div class="hybrid-panel" id="hybrid-editor"><div class="hybrid-flex"><h3 style="margin-top:0">${editing?"Edit resource":"Add a learning resource"}</h3></div>
 <form id="hybrid-form" class="hybrid-form">
 <label>Title<input name="title" type="text" required maxlength="120" placeholder="e.g. Spring Boot Notes" value="${esc(item.title||"")}"></label>
 <label>Resource type<select name="type" id="hybrid-type">${CATS.slice(1).map(v=>`<option value="${v}" ${(item.type||"PDF")===v?"selected":""}>${v}</option>`).join("")}</select></label>
 <label>Subject<select name="subject">${SUBJECTS.map(v=>`<option ${(item.subject||"Java")===v?"selected":""}>${esc(v)}</option>`).join("")}</select></label>
 <label>Tag / topic<input name="tag" maxlength="65" placeholder="e.g. Graphs, JWT" value="${esc(item.tag||"")}"></label>
 <label class="full">Public resource URL<input name="url" type="url" required placeholder="Paste a Drive, YouTube or GitHub HTTPS link" value="${esc(item.url||"")}"></label>
 <label class="full">Description / personal note<textarea name="note" rows="2" maxlength="600" placeholder="What will you learn from this resource?">${esc(item.note||"")}</textarea></label>
 <div class="full" style="display:flex;gap:9px;flex-wrap:wrap;align-items:center"><button class="hybrid-btn" type="submit">${editing?"Save changes":"Add to library"}</button>${editing?'<button class="hybrid-btn secondary" type="button" id="hybrid-cancel">Cancel editing</button>':""}
 <span class="hybrid-privacy">Links only. Your media remains hosted on Drive, YouTube or GitHub.</span></div>
 </form></div>`;
}
function card(item){
 const info=linkInfo(item.url,item.type);
 const valid=!info.error;
 return `<article class="hybrid-card">
 <div class="hybrid-card-top"><span class="hybrid-icon">${typeIcon[item.type]||"🔗"}</span><div><span class="hybrid-pill">${esc(item.type)} · ${esc(item.subject)}</span><h3 style="margin-top:6px">${esc(item.title)}</h3></div></div>
 ${item.tag?`<span class="hybrid-tag"># ${esc(item.tag)}</span>`:""}
 ${item.note?`<div style="color:var(--muted,#64748b);font-size:13px">${esc(item.note)}</div>`:""}
 <div class="hybrid-card-actions">
 <button data-preview="${esc(item.id)}" ${valid?"":"disabled"}>Preview</button>
 ${valid?`<a href="${esc(info.href)}" target="_blank" rel="noopener noreferrer" class="secondary">Open original ↗</a>`:"<span class='hybrid-tag'>Invalid link</span>"}
 <button class="secondary" data-edit="${esc(item.id)}">Edit</button><button class="secondary" data-delete="${esc(item.id)}">Delete</button>
 </div></article>`;
}
function filtered(){const q=search.trim().toLowerCase();return items.filter(x=>(filter==="All"||x.type===filter)&&[x.title,x.note,x.subject,x.tag,x.url].join(" ").toLowerCase().includes(q))}
function draw(){
 const root=document.getElementById("fde-hybrid-root");if(!root)return;activeRoot=root;
 const s=stats();
 root.innerHTML=`
 <div class="hybrid-hero"><div class="hybrid-kicker">FREE • HYBRID LEARNING RESOURCE LIBRARY</div><h2>Study Materials</h2><p>Organize PDF notes from Google Drive, lesson videos from YouTube and architecture images from GitHub in one searchable study dashboard.</p></div>
 <div class="hybrid-stats">${[["All resources",s.total],["PDF notes",s.pdf],["Videos",s.video],["Images",s.image]].map(x=>`<div class="hybrid-stat"><strong>${x[1]}</strong><small>${x[0]}</small></div>`).join("")}</div>
 <div class="hybrid-help"><strong>How storage works:</strong> PDFs, images and videos remain hosted on their original services; only your resource links and personal notes are saved in this browser. This requires no cloud storage account or paid Firebase plan. You can export and import your library to transfer it between devices.</div>
 ${notice?`<div role="status" class="hybrid-notice ${isError?"error":""}">${esc(notice)}</div>`:""}
 ${formMarkup()}
 <div class="hybrid-panel"><div style="display:flex;gap:12px;justify-content:space-between;flex-wrap:wrap;align-items:center"><h3 style="margin:0">Your resource library</h3><div style="display:flex;gap:8px;flex-wrap:wrap"><button id="hybrid-export" class="hybrid-btn secondary" type="button">⇩ Export JSON</button><button id="hybrid-import-btn" class="hybrid-btn secondary" type="button">⇧ Import JSON</button><input id="hybrid-import-file" type="file" accept=".json,application/json" hidden></div></div>
 <div class="hybrid-toolbar"><input id="hybrid-search" type="search" placeholder="Search courses, topics, notes…" value="${esc(search)}" aria-label="Search resources"><select id="hybrid-filter" aria-label="Filter type">${CATS.map(c=>`<option ${filter===c?"selected":""}>${c}</option>`).join("")}</select>
 <select id="hybrid-sort" aria-label="Sort resources"><option value="recent">Recently added</option><option value="title">Title A–Z</option></select></div>
 <div id="hybrid-results"></div></div>
 <p class="hybrid-privacy">For Drive previews, your PDF must have access permissions suitable for the person viewing it. Videos use YouTube's privacy-enhanced embed domain. Never place private credentials or sensitive files into public GitHub repositories.</p>`;
 bind();refresh();
}
function refresh(){
 const results=activeRoot?.querySelector("#hybrid-results");if(!results)return;
 const sort=activeRoot.querySelector("#hybrid-sort")?.value||"recent";
 const visible=filtered().sort((a,b)=>sort==="title"?a.title.localeCompare(b.title):(b.createdAt||0)-(a.createdAt||0));
 results.innerHTML=visible.length?`<div class="hybrid-list">${visible.map(card).join("")}</div>`:
 `<div class="hybrid-empty"><div style="font-size:32px">📚</div><h3>${items.length?"No resources match your search":"Build your study library"}</h3><p>${items.length?"Try another subject or resource type.":"Add your first Google Drive PDF, YouTube lesson or GitHub architecture image above."}</p></div>`;
 results.querySelectorAll("[data-preview]").forEach(b=>b.addEventListener("click",()=>openPreview(b.dataset.preview)));
 results.querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>{editing=b.dataset.edit;notice="";draw();activeRoot.querySelector("#hybrid-editor")?.scrollIntoView({behavior:"smooth",block:"center"})}));
 results.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>{const it=items.find(x=>x.id===b.dataset.delete);if(!it||!confirm("Remove “"+it.title+"” from your library? The original file will not be deleted."))return;items=items.filter(x=>x.id!==it.id);store();message("Resource link removed. Your original file is unchanged.")}));
}
function handleAdd(ev){
 ev.preventDefault();const f=ev.currentTarget;const o={title:f.elements.title.value.trim(),type:f.elements.type.value,subject:f.elements.subject.value,tag:f.elements.tag.value.trim(),url:f.elements.url.value.trim(),note:f.elements.note.value.trim()};
 if(!o.title)return message("Enter a resource title.",true);
 const info=linkInfo(o.url,o.type);
 if(info.error)return message(info.error,true);
 if(editing){const idx=items.findIndex(x=>x.id===editing);if(idx>=0)items[idx]={...items[idx],...o};}
 else items.push({...o,id:(crypto.randomUUID?.()||Date.now()+"-"+Math.random()),createdAt:Date.now()});
 editing=null;if(store())message("Resource saved in this browser.");else draw();
}
function bind(){
 const root=activeRoot;if(!root)return;
 root.querySelector("#hybrid-form").addEventListener("submit",handleAdd);
 root.querySelector("#hybrid-cancel")?.addEventListener("click",()=>{editing=null;draw()});
 root.querySelector("#hybrid-search").addEventListener("input",e=>{search=e.target.value;refresh()});
 root.querySelector("#hybrid-filter").addEventListener("change",e=>{filter=e.target.value;refresh()});
 root.querySelector("#hybrid-sort").addEventListener("change",refresh);
 root.querySelector("#hybrid-export").addEventListener("click",()=>{
 const json=JSON.stringify({app:"FDE Mission 2027",format:"hybrid-links-v1",exportedAt:new Date().toISOString(),items},null,2);
 const uri=URL.createObjectURL(new Blob([json],{type:"application/json"}));const a=document.createElement("a");a.href=uri;a.download="fde-study-materials-links.json";a.click();setTimeout(()=>URL.revokeObjectURL(uri),2000);
 });
 root.querySelector("#hybrid-import-btn").addEventListener("click",()=>root.querySelector("#hybrid-import-file").click());
 root.querySelector("#hybrid-import-file").addEventListener("change",async e=>{
 const file=e.target.files?.[0];if(!file)return;if(file.size>1024*1024)return message("The JSON import must be smaller than 1 MB.",true);
 try {const data=JSON.parse(await file.text());if(!Array.isArray(data.items))throw Error("Invalid resource library format.");
 const cleaned=[];for(const x of data.items.slice(0,500)){if(!x||!CATS.includes(x.type)||x.type==="All")continue;
 const obj={title:String(x.title||"").slice(0,120),type:x.type,subject:SUBJECTS.includes(x.subject)?x.subject:"Other",tag:String(x.tag||"").slice(0,65),note:String(x.note||"").slice(0,600),url:String(x.url||"").slice(0,2000)};
 if(!obj.title||linkInfo(obj.url,obj.type).error)continue;
 cleaned.push({...obj,id:crypto.randomUUID?.()||String(Date.now()+Math.random()),createdAt:Date.now()});}
 if(!cleaned.length)throw Error("No valid Drive, YouTube or GitHub links were found.");
 const known=new Set(items.map(x=>x.type+"|"+x.url));
 for(const x of cleaned){const key=x.type+"|"+x.url;if(!known.has(key)){items.push(x);known.add(key)}}
 if(store())message("Resource links imported successfully. Your existing links were kept.");
 }catch(err){message(err.message||"Could not read the JSON file.",true)}
 });
}
function openPreview(id){
 const item=items.find(x=>x.id===id);if(!item)return;
 const info=linkInfo(item.url,item.type);if(info.error)return message(info.error,true);
 closePreview();
 const over=document.createElement("div");over.className="hybrid-preview-overlay";over.setAttribute("role","presentation");
 const dialog=document.createElement("div");dialog.className="hybrid-preview-dialog";dialog.setAttribute("role","dialog");dialog.setAttribute("aria-modal","true");
 const title=document.createElement("div");title.style.cssText="display:flex;justify-content:space-between;gap:8px;align-items:center;margin-bottom:12px";
 const h=document.createElement("strong");h.textContent=item.title;title.appendChild(h);
 const close=document.createElement("button");close.className="hybrid-btn secondary";close.textContent="✕ Close";close.onclick=closePreview;title.appendChild(close);dialog.appendChild(title);
 if(item.type==="Image"){const img=document.createElement("img");img.src=info.embed;img.alt=item.title;dialog.appendChild(img);}
 else {const iframe=document.createElement("iframe");iframe.src=info.embed;iframe.title=item.title;iframe.loading="lazy";iframe.referrerPolicy="strict-origin-when-cross-origin";iframe.setAttribute("allow","accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share");iframe.setAttribute("allowfullscreen","");dialog.appendChild(iframe);}
 const details=document.createElement("p");details.className="hybrid-privacy";details.textContent="If the preview is unavailable, open the original resource in a separate tab.";dialog.appendChild(details);
 const link=document.createElement("a");link.href=info.href;link.target="_blank";link.rel="noopener noreferrer";link.className="hybrid-btn";link.textContent="Open original ↗";link.style.display="inline-block";dialog.appendChild(link);
 over.appendChild(dialog);over.addEventListener("click",e=>{if(e.target===over)closePreview()});document.body.appendChild(over);preview=over;
}
function closePreview(){if(preview)preview.remove();preview=null;}
function updateRoot(){const x=document.getElementById("fde-hybrid-root");if(x&&x!==activeRoot){activeRoot=x;draw()}}
new MutationObserver(updateRoot).observe(document.body,{childList:true,subtree:true});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closePreview()});
updateRoot();
})();
