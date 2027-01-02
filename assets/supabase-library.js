import {materialForm,resourceChanged,openResourceCourse} from "./course-resources.js?v=courseDirect1";
import { createClient } from "./supabase-client.js";
const conf=window.FDE_SUPABASE||{};
const configured=/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(conf.url||"")&&!!conf.publishableKey&&!String(conf.publishableKey).includes("REPLACE_WITH");
const sb=configured?createClient(conf.url,conf.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null;
const BUCKET="fde-study-materials", TABLE="study_materials";
const MAX=50*1024*1024, accepted={"application/pdf":"PDF","image/jpeg":"Image","image/png":"Image","image/webp":"Image","video/mp4":"Video","video/webm":"Video"};
const ext={"application/pdf":"pdf","image/jpeg":"jpg","image/png":"png","image/webp":"webp","video/mp4":"mp4","video/webm":"webm"};
let materialReports=[], reportError="";
const reportReasons={outdated:"Outdated material",broken:"Broken or unreadable file",duplicate:"Duplicate material"};
let user=null,isAdmin=false,root=null,rows=[],filter="All",search="",notice="",error=false,busy=false,percent=0,preview=null,started=false,mode="signin";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const human=n=>n>=1048576?(n/1048576).toFixed(1)+" MB":Math.max(1,Math.ceil(n/1024))+" KB";
const currentRoot=()=>document.getElementById("fde-supabase-root");
const msg=(t,err=false)=>{notice=t;error=err;draw()};
const errText=e=>String(e?.message||"Request failed").slice(0,400);
function setupScreen(){return `<div class="sb-hero"><div class="sb-eyebrow">PRIVATE CLOUD LIBRARY</div><h2>Study Materials</h2><p>Direct PDF, image and video uploads with Supabase Auth, private Storage and Postgres.</p></div><div class="sb-panel sb-setup">
<h3>Connect your Supabase project</h3><p>Your upload dashboard is installed. To activate it, create a free project at <a href="https://supabase.com/dashboard" target="_blank" rel="noopener noreferrer">Supabase Dashboard ↗</a>.</p>
<p>In GitHub, edit <code>assets/supabase-config.js</code> with your <b>Project URL</b> and <b>publishable key</b>. Then run the SQL in <a href="https://github.com/salmon-99/fde-mission-2027/blob/main/supabase/setup.sql" target="_blank" rel="noopener noreferrer">supabase/setup.sql ↗</a> inside the Supabase SQL Editor.</p>
<p class="sb-note">Only a Supabase publishable/anon key belongs in your frontend. Never share or commit a service_role key or secret key. The free plan has storage, file-size and bandwidth limits.</p>
<p><a href="https://github.com/salmon-99/fde-mission-2027/blob/main/SUPABASE_SETUP.md" target="_blank" rel="noopener noreferrer">Open detailed setup instructions ↗</a></p>
</div>`}
function authScreen(){return `<div class="sb-hero"><div class="sb-eyebrow">PRIVATE USER STORAGE</div><h2>Study Materials</h2><p>Sign in to submit a material or browse approved resources.</p></div>
<div class="sb-panel sb-auth"><h3>${mode==="reset"?"Reset password":"Sign in"}</h3>
${notice?`<div class="sb-notice ${error?"error":""}" role="status">${esc(notice)}</div>`:""}
<form id="sb-auth-form" class="sb-form">
<label>Email<input type="email" autocomplete="email" name="email" placeholder="name@example.com" required></label>
${mode==="reset"?"":`<label>Password<input type="password" name="password" minlength="6" required autocomplete="current-password"></label>`}
<button class="sb-btn" type="submit">${mode==="reset"?"Send password reset email":"Sign in"}</button></form>
<div class="sb-row" style="margin-top:12px">${mode==="reset"?'<button id="sb-switch" type="button" class="sb-btn alt">Back to sign in</button>':""}
${mode==="signin"?'<button class="sb-btn alt" type="button" id="sb-reset">Forgot password?</button>':""}</div>
<p class="sb-note">New accounts are invited by an administrator. Private storage access is enforced by database and Storage policies, not by this page.</p></div>`}
function dashboard(){
 const counts={PDF:rows.filter(x=>x.category==="PDF").length,Image:rows.filter(x=>x.category==="Image").length,Video:rows.filter(x=>x.category==="Video").length};
 return `<div class="sb-hero"><div class="sb-row"><div><div class="sb-eyebrow">${isAdmin?"ADMIN MATERIALS":"AUTHENTICATED CLOUD STORAGE"}</div><h2>Study Materials</h2><p>Select a course by name to share files and links inside it.</p></div><button id="sb-signout" class="sb-btn alt">Sign out</button></div></div>
<div class="sb-row" style="margin-bottom:14px"><span class="sb-note">🔒 Signed in: <b>${esc(user.email)}</b></span><span class="sb-note">Signed-in students · 50 MB maximum per file</span></div>
${notice?`<div class="sb-notice ${error?"error":""}" role="status">${esc(notice)}</div>`:""}
<div class="sb-grid"><div><section class="sb-panel"><h3>Add material</h3>
<form id="sb-upload-form" class="sb-form"><p class="sb-note">Choose a course and resource type. Saved resources appear automatically inside that course. Links are private unless you choose to share them; files are shared with signed-in students.</p>
<label>Title<input type="text" maxlength="140" required name="title" placeholder="e.g. Java Streams Notes"></label>
<label>Course or subject<select name="subject" required><option value="">Choose a course</option>${["Java","DSA","Spring Boot","Python","AI / ML","NLP","LLMs","RAG","Agentic AI","MCP","System Design","Cloud / DevOps","Projects","Other"].map(x=>`<option>${esc(x)}</option>`).join("")}</select></label>
<label>Resource type<select name="kind"><option value="File">Upload file</option></select></label>
<label hidden>HTTPS address<input type="url" name="url" maxlength="2048" placeholder="https://…"></label>
<div class="cr-status" role="status"></div>
<label class="sb-upload">Select PDF, image or video<input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.mp4,.webm" name="file" required></label>
<button type="submit" class="sb-btn" id="sb-upload-button" ${busy?"disabled":""}>${busy?"Uploading…":"Upload to Supabase"}</button>
<div id="sb-progress" ${busy?"":"hidden"}><div class="sb-row"><small>Uploading file</small><b id="sb-progress-value">${percent}%</b></div><div class="sb-meter"><span id="sb-progress-bar" style="width:${percent}%"></span></div></div>
</form><p class="sb-note">File extensions and MIME types must match the allowed formats. Large videos may exceed the Supabase Free allowance.</p>
</section><section class="sb-panel"><h3>Who can see uploads?</h3><p class="sb-note">Files and links you share are immediately available to signed-in students. Only share materials you have permission to distribute.</p></section></div>
<div><section class="sb-panel" id="cr-links"></section><div class="sb-stats"><div class="sb-stat"><b>${rows.length}</b><small>Total files</small></div><div class="sb-stat"><b>${counts.PDF}</b><small>PDFs</small></div><div class="sb-stat"><b>${counts.Image+counts.Video}</b><small>Images + videos</small></div></div>
<section class="sb-panel"><h3>${isAdmin?"Review study materials":"Shared resources and my submissions"}</h3><div class="sb-toolbar">
<input id="sb-search" type="search" value="${esc(search)}" placeholder="Search title or subject" aria-label="Search materials">
<select id="sb-filter" aria-label="File type">${["All","PDF","Image","Video"].map(x=>`<option ${x===filter?"selected":""}>${x}</option>`).join("")}</select></div>
<div id="sb-collections"></div><div id="sb-file-list"></div></section>${isAdmin ? reportPanel() : ""}</div></div>`;
}
function reportPanel(){
 const panel = materialReports.map(report =>
   '<div class="sb-file"><div><strong>'+esc(report.study_materials?.title || "Study material")+
   '</strong><p>'+esc(reportReasons[report.reason] || report.reason)+
   '</p></div><button class="sb-btn alt" data-resolve-report="'+esc(report.id)+'">Resolve</button></div>'
 ).join("");
 return '<section class="sb-panel"><h3>Open material reports</h3>'+
   (reportError ? '<p role="status">'+esc(reportError)+'</p>' : panel || '<p>No open reports.</p>')+'</section>';
}
function fileRow(x){const symbol={PDF:"📕",Image:"🖼️",Video:"🎬"}[x.category]||"📎";return `<div class="sb-file"><div style="display:flex;gap:12px;align-items:center;min-width:0"><span class="sb-file-icon">${symbol}</span>
<div><strong>${esc(x.title)}</strong><small>${esc(x.subject)} · ${esc(x.category)} · ${human(x.file_size)} · ${x.approved_at ? "Approved" : x.owner_shared ? "Shared" : "Pending review"}</small></div></div>
<div class="sb-actions"><button class="sb-btn alt" data-open-course="${esc(x.id)}">Open course</button>${x.owner_id===user.id?`<button class="sb-btn alt" data-edit-file="${esc(x.id)}">Edit file</button>`:""}${(x.approved_at||x.owner_shared)?'<button class="sb-btn alt" data-collect="'+esc(x.id)+'">Collections</button>':""}<button class="sb-btn alt" data-view="${esc(x.id)}">View</button><button class="sb-btn alt" data-download="${esc(x.id)}">Download</button>${!isAdmin && (x.approved_at||x.owner_shared) ? `<button class="sb-btn alt" data-report-material="${esc(x.id)}">Report</button>` : ""}${isAdmin && !x.approved_at && !x.owner_shared ? `<button class="sb-btn" data-approve="${esc(x.id)}">Approve</button>` : ""}${isAdmin?`<button class="sb-btn del" data-delete="${esc(x.id)}">Delete</button>`:""}</div></div>`}
let activeCollection="";
function collections(){
 return state.materialCollections ||= [];
}
function collectionFilter(){
 const panel=root.querySelector("#sb-collections");
 if(!panel)return;
 const pick=document.createElement("select");
 pick.setAttribute("aria-label","Filter by collection");
 pick.add(new Option("All collections",""));
 for(const group of collections())pick.add(new Option(group.name,group.id));
 if(!collections().some(group=>group.id===activeCollection))activeCollection="";
 pick.value=activeCollection;
 pick.onchange=()=>{activeCollection=pick.value;refreshFiles();};
 panel.replaceChildren(pick);
 if(activeCollection){
   const remove=document.createElement("button");remove.className="sb-btn alt";remove.textContent="Delete collection";
   remove.onclick=()=>{
     if(!confirm("Delete this collection? Its files will stay in the library."))return;
     state.materialCollections=collections().filter(group=>group.id!==activeCollection);
     activeCollection="";save();refreshFiles();
   };
   panel.append(remove);
 }
}
function editCollections(button){
 const id=button.dataset.collect;
 const form=document.createElement("form");form.className="sb-form";
 const groups=collections();
 for(const group of groups){
   const label=document.createElement("label");
   const box=document.createElement("input");box.type="checkbox";box.name="group";box.value=group.id;box.checked=group.files.includes(id);
   label.append(box,document.createTextNode(group.name));form.append(label);
 }
 const name=document.createElement("input");name.placeholder="New collection name";name.maxLength=60;name.setAttribute("aria-label",name.placeholder);
 const submit=document.createElement("button");submit.className="sb-btn";submit.textContent="Save collections";
 const cancel=document.createElement("button");cancel.type="button";cancel.textContent="Cancel";cancel.onclick=refreshFiles;
 form.append(name,submit,cancel);
 form.onsubmit=event=>{
   event.preventDefault();
   const chosen=new Set(new FormData(form).getAll("group"));
   const title=name.value.trim();
   if(title){
     let group=groups.find(item=>item.name.toLowerCase()===title.toLowerCase());
     if(!group){group={id:crypto.randomUUID(),name:title,files:[]};groups.push(group);}
     chosen.add(group.id);
   }
   for(const group of groups){
     group.files=group.files.filter(file=>file!==id);
     if(chosen.has(group.id))group.files.push(id);
   }
   save();refreshFiles();
 };
 button.replaceWith(form);
}
function refreshFiles(){const list=root?.querySelector("#sb-file-list");if(!list)return;
 collectionFilter();
 const selected=collections().find(group=>group.id===activeCollection);
 const subset=rows.filter(x=>(!selected||((x.approved_at||x.owner_shared)&&selected.files.includes(x.id)))&&(filter==="All"||x.category===filter)&&[x.title,x.subject].join(" ").toLowerCase().includes(search.toLowerCase()));
 list.innerHTML=subset.length?subset.map(fileRow).join(""):'<div class="sb-empty">No materials found. Upload a PDF or image to begin.</div>';
 list.querySelectorAll("[data-open-course]").forEach(b=>b.onclick=()=>{const x=byId(b.dataset.openCourse);if(x)openResourceCourse(x.subject,x.category==="Video"?"Videos":x.category==="PDF"?"PDFs":"Notebooks")});
 list.querySelectorAll("[data-edit-file]").forEach(b=>b.onclick=()=>root.querySelector("#sb-upload-form").dispatchEvent(new CustomEvent("edit-file",{detail:byId(b.dataset.editFile)})));
 list.querySelectorAll("[data-collect]").forEach(button=>button.onclick=()=>editCollections(button));
 list.querySelectorAll("[data-report-material]").forEach(button=>button.onclick=()=>reportMaterial(button));
 list.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>viewFile(b.dataset.view));
 list.querySelectorAll("[data-download]").forEach(b=>b.onclick=()=>downloadFile(b.dataset.download));
 list.querySelectorAll("[data-approve]").forEach(b=>b.onclick=()=>approveFile(b));
 list.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>removeFile(b.dataset.delete));
}
async function loadRows(){if(!sb||!user)return;
 const uid=user.id;
 const access=await sb.rpc("get_my_account_access");
 if(user?.id!==uid)return;
 isAdmin=!access.error&&Boolean(access.data?.[0]?.is_admin);
 const {data,error:e}=await sb.from(TABLE).select("id,title,subject,category,file_size,storage_path,created_at,approved_at,owner_id,owner_shared").order("created_at",{ascending:false}).limit(500);
 if(user?.id!==uid)return;
 if(e){msg(errText(e),true);return}
 rows=data||[];
 materialReports=[]; reportError="";
 if(isAdmin){
   const result=await sb.from("study_material_reports")
     .select("id,reason,study_materials(title)").is("resolved_at",null)
     .order("created_at",{ascending:true}).limit(100);
   if(user?.id!==uid)return;
   if(result.error)reportError=errText(result.error);
   else materialReports=result.data||[];
 }
 draw();
}
async function begin(){if(!configured||started)return;started=true;
 sb.auth.onAuthStateChange((_event,session)=>{const uid=session?.user?.id||null;if(uid!==user?.id){user=session?.user||null;isAdmin=false;rows=[];notice="";draw();if(user)setTimeout(()=>loadRows(),0)}});
 const {data,error:e}=await sb.auth.getUser();if(e&&e.status!==400)console.warn("Supabase session:",e.message);
 if(data?.user&&!user){user=data.user;isAdmin=false;draw();await loadRows()}else draw();
}
function draw(){const newRoot=currentRoot();if(!newRoot)return;root=newRoot;root.innerHTML=!configured?setupScreen():!user?authScreen():dashboard();bind();if(user)refreshFiles()}
function bind(){if(!root)return;
 if(user&&root.querySelector("#sb-upload-form"))materialForm(root,sb,isAdmin,user.id);
 root.querySelector("#sb-auth-form")?.addEventListener("submit",async e=>{e.preventDefault();const form=e.currentTarget,email=form.elements.email.value.trim(),password=form.elements.password?.value,button=form.querySelector("button");button.disabled=true;
 try{let res;if(mode==="reset")res=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});else res=await sb.auth.signInWithPassword({email,password});
 if(res.error)throw res.error;if(mode==="reset"){mode="signin";msg("Password reset email sent. Check your inbox.");}else if(!res.data.session)msg("Check your email to confirm your account.");else{user=res.data.user;isAdmin=false;draw();await loadRows();}}
 catch(ex){msg(errText(ex),true)}finally{button.disabled=false}
 });
 root.querySelector("#sb-switch")?.addEventListener("click",()=>{mode="signin";notice="";draw()});
 root.querySelector("#sb-reset")?.addEventListener("click",()=>{mode="reset";notice="";draw()});
 root.querySelector("#sb-signout")?.addEventListener("click",async()=>{try{await sb.rpc("log_my_auth_activity",{p_event_type:"logout"})}catch{}const {error}=await sb.auth.signOut();if(error)return msg(errText(error),true);user=null;isAdmin=false;rows=[];draw()});
 root.querySelector("#sb-search")?.addEventListener("input",e=>{search=e.target.value;refreshFiles()});
 root.querySelector("#sb-filter")?.addEventListener("change",e=>{filter=e.target.value;refreshFiles()});
 root.querySelector("#sb-upload-form")?.addEventListener("submit",uploadFile);
 root.querySelectorAll("[data-resolve-report]").forEach(button=>button.onclick=async()=>{
   button.disabled=true;
   const {error:e}=await sb.rpc("resolve_study_material_report",{p_id:button.dataset.resolveReport});
   if(e)msg(errText(e),true);else await loadRows();
 });
}
function reportMaterial(button){
 if(button.parentElement.querySelector("form"))return;
 const form=document.createElement("form");
 const select=document.createElement("select");
 select.setAttribute("aria-label","Report reason");
 for(const [value,label] of Object.entries(reportReasons))select.add(new Option(label,value));
 const submit=document.createElement("button");
 submit.type="submit";submit.textContent="Send report";submit.className="sb-btn";
 form.append(select,submit);
 button.after(form);
 select.focus();
 form.addEventListener("submit",async event=>{
   event.preventDefault();
   submit.disabled=true;
   const {error:e}=await sb.from("study_material_reports").insert({
     material_id:button.dataset.reportMaterial,reason:select.value
   });
   if(e)msg(e.code==="23505"?"You already have an open report for this material.":errText(e),true);
   else msg("Report sent for admin review.");
 });
}
async function uploadFile(e){e.preventDefault();if(busy||!user)return;
 const ownerId=user.id;
 const form=e.currentTarget,src=form.elements.file.files[0],title=form.elements.title.value.trim(),subject=form.elements.subject.value;
 const editing=byId(form.dataset.editFile);
 if(editing&&editing.owner_id===ownerId&&title&&subject&&!src){
  busy=true;
  try{
   const {error}=await sb.from(TABLE).update({title,subject,owner_shared:true}).eq("owner_id",ownerId).eq("id",editing.id).select("id").single();
   if(error)throw error;
   busy=false;resourceChanged();msg("Changes saved to "+subject+".");await loadRows()
  }catch(err){busy=false;msg(errText(err),true)}
  return
 }
 if(!src||!title||!subject)return msg("Choose a course and file, and enter its title.",true);
 const category=accepted[src.type];
 if(!category)return msg("Unsupported file type. Use PDF, JPG, PNG, WEBP, MP4 or WEBM.",true);
 if(src.size<=0||src.size>MAX)return msg("File must be between 1 byte and 50 MB.",true);
 const fileExt=src.name.split(".").pop()?.toLowerCase();
 const validExt={pdf:["pdf"],jpg:["jpg","jpeg"],png:["png"],webp:["webp"],mp4:["mp4"],webm:["webm"]}[ext[src.type]]||[];
 if(!validExt.includes(fileExt))return msg("File extension does not match its content type.",true);
 busy=true;percent=0;notice="";let path=null,completed=false;
 const button=form.querySelector("#sb-upload-button"),p=form.querySelector("#sb-progress");button.disabled=true;button.textContent="Uploading…";p.hidden=false;
 try{
   path=`${ownerId}/${crypto.randomUUID()}.${ext[src.type]}`;
   // Standard Supabase JS Storage upload does not expose progress callbacks.
   const {error:uploadError}=await sb.storage.from(BUCKET).upload(path,src,{contentType:src.type,upsert:false,cacheControl:"3600"});
   if(uploadError)throw uploadError;completed=true;
   const values={title,subject,category,file_size:src.size,content_type:src.type,storage_path:path,owner_shared:true};
   const q=sb.from(TABLE);
   const {error:dbError}=await (editing?q.update(values).eq("owner_id",ownerId).eq("id",editing.id):q.insert({...values,owner_id:ownerId})).select("id").single();
   if(dbError)throw dbError;
   completed=false;
   if(editing)await sb.storage.from(BUCKET).remove([editing.storage_path]).catch(()=>{});
   busy=false;resourceChanged();msg("File saved to "+subject+" and shared with signed-in students.");await loadRows();
 }catch(ex){if(completed&&path)await sb.storage.from(BUCKET).remove([path]);busy=false;msg(errText(ex),true)}
 finally{button.disabled=false;button.textContent="Upload to Supabase";p.hidden=true}
}
async function approveFile(button){
 const material=byId(button.dataset.approve);
 if(!isAdmin||!material)return;
 button.disabled=true;
 try{
   const {error}=await sb.rpc("approve_study_material",{p_id:material.id});
   if(error)throw error;
   notice="Material approved.";error=false;resourceChanged();
   await loadRows();
 }catch(ex){msg(errText(ex),true)}
 finally{button.disabled=false}
}
function byId(id){return rows.find(x=>x.id===id)}
async function signed(x,download=false){
 const {data,error:e}=await sb.storage.from(BUCKET).createSignedUrl(x.storage_path,90,download?{download:x.title}:undefined);
 if(e)throw e;return data.signedUrl;
}
async function viewFile(id){const x=byId(id);if(!x)return;
 try{const url=await signed(x);closePreview();const overlay=document.createElement("div");overlay.className="sb-preview-overlay";
 const pane=document.createElement("div");pane.className="sb-preview";pane.setAttribute("role","dialog");pane.setAttribute("aria-modal","true");
 const top=document.createElement("div");top.className="sb-row";top.style.marginBottom="13px";const name=document.createElement("strong");name.textContent=x.title;const close=document.createElement("button");close.className="sb-btn alt";close.textContent="Close ✕";close.onclick=closePreview;top.append(name,close);pane.appendChild(top);
 let media;if(x.category==="Image"){media=document.createElement("img");media.alt=x.title;media.src=url}
 else if(x.category==="Video"){media=document.createElement("video");media.controls=true;media.src=url}
 else{media=document.createElement("iframe");media.title=x.title;media.src=url}
 pane.appendChild(media);const caption=document.createElement("p");caption.className="sb-note";caption.textContent="This temporary preview URL expires after 90 seconds. Closing the preview removes the player.";pane.appendChild(caption);
 overlay.appendChild(pane);overlay.addEventListener("click",ev=>{if(ev.target===overlay)closePreview()});document.body.appendChild(overlay);preview=overlay;
 }catch(ex){msg(errText(ex),true)}
}
function closePreview(){preview?.remove();preview=null}
async function downloadFile(id){const x=byId(id);if(!x)return;try{const url=await signed(x,true);const a=document.createElement("a");a.href=url;a.target="_blank";a.rel="noopener noreferrer";a.download=x.title;document.body.appendChild(a);a.click();a.remove()}catch(ex){msg(errText(ex),true)}}
async function removeFile(id){if(!isAdmin)return msg("Only the admin can delete study materials.",true);const x=byId(id);if(!x||!confirm("Permanently delete "+x.title+"?"))return;
 try{const {error:fileError}=await sb.storage.from(BUCKET).remove([x.storage_path]);if(fileError)throw fileError;
 const {error:dbError}=await sb.from(TABLE).delete().eq("id",x.id);if(dbError)throw dbError;rows=rows.filter(y=>y.id!==x.id);resourceChanged();msg("File deleted.");await loadRows();}
 catch(ex){msg(errText(ex),true)}
}
document.addEventListener("keydown",ev=>{if(ev.key==="Escape")closePreview()});
new MutationObserver(()=>{const el=currentRoot();if(el&&root!==el){root=el;draw()}}).observe(document.body,{childList:true,subtree:true});
root=currentRoot();draw();begin();
