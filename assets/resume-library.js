import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg=window.FDE_SUPABASE||{};
const client=cfg.url&&cfg.publishableKey?createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,storage:localStorage}}):null;
const bucket="fde-student-resumes";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const date=s=>{const d=new Date(s);return Number.isNaN(d.valueOf())?"—":d.toLocaleString()};
async function session(){
 if(!client)throw Error("Supabase is not configured.");
 const {data,error}=await client.auth.getUser();if(error||!data.user)throw Error("Sign in to access resumes.");
 const ready=await client.rpc("fde_session_ready");if(ready.error||!ready.data)throw Error("Complete your account verification to access resumes.");
 return data.user;
}
async function openFile(path,name,download,status){
 let tab=null;
 if(!download){tab=window.open("about:blank","_blank");if(tab)tab.opener=null;}
 try{
  status.textContent="Opening private file…";
  if(download){
   const {data,error}=await client.storage.from(bucket).download(path);if(error)throw error;
   const url=URL.createObjectURL(data),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }else{
   const {data,error}=await client.storage.from(bucket).createSignedUrl(path,60);if(error)throw error;
   if(tab)tab.location.href=data.signedUrl;
   else {status.innerHTML='Popup blocked. <a target="_blank" rel="noopener noreferrer">Open private PDF</a>';status.querySelector("a").href=data.signedUrl;return;}
  }
  status.textContent="";
 }catch(e){if(tab)tab.close();status.textContent=e.message||"Could not open file.";}
}
function listMarkup(rows,admin){
 if(!rows.length)return '<p class="muted">No resumes uploaded yet.</p>';
 return rows.map((r,i)=>'<article class="fr-item"><div><strong>'+esc(r.title)+'</strong><p>'+esc(admin?r.student_email+" · ":"")+esc(r.track)+" · "+esc(date(r.created_at))+'</p><small>'+esc(r.file_name)+'</small></div><div class="fr-actions"><button type="button" data-view="'+i+'">View</button><button type="button" data-download="'+i+'">Download</button></div></article>').join("");
}
async function mount(root,admin){
 if(root.dataset.started)return;root.dataset.started="1";
 root.innerHTML='<p role="status">Loading private resumes…</p>';
 try{
  const user=await session();
  if(admin){const check=await client.rpc("is_fde_admin");if(check.error||!check.data)throw Error("Admin access required.");}
  root.innerHTML='<div class="fr-library">'+
    (admin?'':'<section class="fr-card"><h2>Add resume</h2><p>Upload a PDF for your own account. Only you and authorized administrators can view it.</p>'+
    '<form class="fr-form"><label>Resume title<input name="title" maxlength="120" value="Java Full Stack Resume" required></label>'+
    '<label>Track<input name="track" maxlength="80" value="Java Full Stack" list="fde-resume-roles" required></label><datalist id="fde-resume-roles"></datalist>'+
    '<label>Resume PDF<input name="file" type="file" accept=".pdf,application/pdf" required></label>'+
    '<small>PDF only, maximum 5 MB.</small><button type="submit">Upload resume</button></form></section>')+
    '<section class="fr-card"><h2>'+(admin?'Student resumes':'My resumes')+'</h2><p>'+(admin?'Review resumes submitted by all students.':'Your private resume uploads.')+'</p>'+
    (admin?'<label class="fr-search">Search student or track<input type="search" placeholder="Search resumes"></label>':'')+
    '<div class="fr-list"></div></section><p class="fr-status" role="status" aria-live="polite"></p></div>';
  const roleList=root.querySelector("#fde-resume-roles");
  if(roleList)for(const role of window.FDECareerRoles?.roles||[]){const option=document.createElement("option");option.value=role.name;roleList.append(option)}
  const status=root.querySelector(".fr-status"),list=root.querySelector(".fr-list");let rows=[];
  function draw(){
   const q=(root.querySelector(".fr-search input")?.value||"").toLowerCase();
   const visible=rows.filter(r=>[r.student_email,r.title,r.track,r.file_name].join(" ").toLowerCase().includes(q));
   list.innerHTML=listMarkup(visible,admin);
   list.querySelectorAll("[data-view],[data-download]").forEach(b=>b.onclick=()=>{
    const down=b.hasAttribute("data-download"),r=visible[Number(down?b.dataset.download:b.dataset.view)];
    if(r)openFile(r.storage_path,r.file_name,down,status);
   });
  }
  async function refresh(){
   const res=admin?await client.rpc("admin_list_student_resumes"):
    await client.from("student_resume_files").select("id,title,track,file_name,storage_path,created_at").eq("student_id",user.id).order("created_at",{ascending:false});
   if(res.error)throw res.error;rows=res.data||[];draw();
  }
  root.querySelector(".fr-search input")?.addEventListener("input",draw);
  root.querySelector("form")?.addEventListener("submit",async e=>{
   e.preventDefault();const form=e.currentTarget,button=form.querySelector("button"),f=form.elements.file.files[0];
   const title=form.elements.title.value.trim(),track=form.elements.track.value.trim();
   if(!f||!title||!track)return;
   if(!/\.pdf$/i.test(f.name)||(f.type&&f.type!=="application/pdf")||f.size>5242880){status.textContent="Choose a PDF no larger than 5 MB.";return;}
   button.disabled=true;status.textContent="Uploading privately…";
   let path=null,uploaded=false;
   try{
    const current=await session();if(current.id!==user.id)throw Error("Account changed. Refresh and try again.");
    const id=crypto.randomUUID();path=current.id+"/"+id+".pdf";
    const up=await client.storage.from(bucket).upload(path,f,{contentType:"application/pdf",upsert:false});
    if(up.error)throw up.error;uploaded=true;
    const insert=await client.from("student_resume_files").insert({id,student_id:current.id,title,track,file_name:f.name.slice(0,200),storage_path:path});
    if(insert.error)throw insert.error;
    uploaded=false;form.elements.file.value="";status.textContent="Resume uploaded successfully.";await refresh();
   }catch(err){
    if(uploaded&&path){const cleanup=await client.storage.from(bucket).remove([path]);if(cleanup.error)console.error("Resume cleanup failed");}
    status.textContent=err.message||"Upload failed.";
   }finally{button.disabled=false;}
  });
  await refresh();
 }catch(e){root.innerHTML='<p role="alert">'+esc(e.message||"Resume library unavailable.")+'</p>';}
}
function scan(){
 const student=document.getElementById("student-resume-root"),admin=document.getElementById("admin-resume-root");
 if(student)mount(student,false);if(admin)mount(admin,true);
}
new MutationObserver(scan).observe(document.documentElement,{childList:true,subtree:true});scan();
