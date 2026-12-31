// Shared catalog preferences. Personal roadmaps and progress remain private.
export async function readCatalogSettings(db){
 const {data,error}=await db.from("fde_shared_catalog_settings").select("all_courses,shared_roadmaps").eq("id",1).single();
 if(error)throw error;
 return data
}
export function mountCatalogSettings(root,db){
 const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
 const box=el("section");box.className="panel";box.id="shared-learning-settings";
 box.append(el("h2","Student catalog visibility"),el("p","Control access to the shared course and roadmap catalog. Personal roadmaps stay private."));
 const status=el("p","Loading settings…");status.setAttribute("role","status");box.append(status);root.prepend(box);
 const labels=[["all_courses","Allow students to browse all courses"],["shared_roadmaps","Allow students to browse published roadmaps"]];
 readCatalogSettings(db).then(settings=>{
  if(!box.isConnected)return;
  status.textContent="";
  for(const [key,title] of labels){
   const label=el("label"),input=el("input");input.type="checkbox";input.checked=settings[key];
   label.append(input,document.createTextNode(" "+title));box.insertBefore(label,status);
   input.onchange=async()=>{
    const value=input.checked;input.disabled=true;status.textContent="Saving…";
    try{
     const {data,error}=await db.from("fde_shared_catalog_settings").update({[key]:value}).eq("id",1).select(key).single();
     if(error||!data)throw error||Error("Settings were not saved.");
     input.checked=data[key];status.textContent="Settings saved.";
    }catch(e){input.checked=!value;status.textContent=e.message||"Could not save settings."}
    finally{input.disabled=false}
   };
  }
 }).catch(e=>status.textContent=e.message||"Could not load catalog settings.");
 return box
}
