import {mountCatalogSettings} from "./shared-catalog.js?v=1";
import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import {mountRoadmaps} from "./roadmap-manager.js?v=portfolio1";
const cfg=window.FDE_SUPABASE||{};
const db=cfg.url&&cfg.publishableKey?createClient(cfg.url,cfg.publishableKey):null;
let pending=false,owner="",panel=null,settings=null;
async function mount(){
 const content=document.getElementById("admin-content");
 if(!content||content.hidden||!db){settings?.remove();settings=null;panel?.remove();panel=null;owner="";return}
 if(pending||panel?.isConnected)return;
 pending=true;
 try{
  const {data:auth,error}=await db.auth.getUser();if(error||!auth.user)return;
  const {data,error:accessError}=await db.rpc("get_my_account_access");
  const access=Array.isArray(data)?data[0]:data;
  if(accessError||!access?.is_admin||!access.is_enabled||content.hidden||!content.isConnected)return;
  owner=auth.user.id;
  panel=document.createElement("section");panel.id="admin-roadmaps";panel.className="panel private-roadmap-host";
  content.prepend(panel);settings=mountCatalogSettings(content,db);await mountRoadmaps(panel,{db,account:owner});
 }catch(e){console.warn("Could not load admin roadmaps",e)}
 finally{pending=false}
}
new MutationObserver(()=>{mount()}).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:["hidden"],childList:true});
db?.auth.onAuthStateChange(event=>{if(event==="SIGNED_OUT"){settings?.remove();settings=null;panel?.remove();panel=null;owner=""}else setTimeout(mount,0)});
mount();
