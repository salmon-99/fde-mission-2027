// Records safe activity labels only; input values and form contents are never read.
let trackingStarted=false;
const safeLabel=element=>{
  const explicit=element.getAttribute("aria-label")||element.getAttribute("title");
  const text=explicit||element.innerText||element.textContent||"";
  return String(text).replace(/\s+/g," ").trim().slice(0,100)||element.tagName.toLowerCase();
};
const currentPage=()=>{
  const heading=document.querySelector("main h1")||document.querySelector("h1");
  return String(heading?.textContent||document.title||"Website").replace(/\s+/g," ").trim().slice(0,120);
};
export function startUserActivityTracking(client){
  if(!client||trackingStarted)return;
  trackingStarted=true;
  let unavailableNoticeShown=false,lastSignature="",lastAt=0;
  const log=(type,label)=>{
    const signature=type+"|"+currentPage()+"|"+label;
    const now=Date.now();
    if(signature===lastSignature&&now-lastAt<500)return;
    lastSignature=signature;lastAt=now;
    client.rpc("record_my_user_activity",{p_event_type:type,p_page:currentPage(),p_label:String(label||"").slice(0,100)})
      .then(({error})=>{if(error&&!unavailableNoticeShown){unavailableNoticeShown=true;console.info("User activity log is unavailable until supabase/admin-dashboard.sql has been applied.");}})
      .catch(()=>{});
  };
  log("page_view","Page opened");
  document.addEventListener("click",event=>{
    const element=event.target?.closest?.("button,a,[role='button']");
    if(element&&!element.disabled)log("click",safeLabel(element));
  },true);
  document.addEventListener("submit",event=>{
    const form=event.target;
    if(!(form instanceof HTMLFormElement))return;
    const submitter=event.submitter;
    log("form_submit",submitter?safeLabel(submitter):"Form submitted");
  },true);
  document.addEventListener("change",event=>{
    const element=event.target;
    if(element instanceof HTMLInputElement&&["checkbox","radio"].includes(element.type)){
      const label=element.labels?.[0]?.textContent||element.getAttribute("aria-label")||"Setting changed";
      log("toggle",String(label).replace(/\s+/g," ").trim().slice(0,100));
    }else if(element instanceof HTMLSelectElement){
      const label=element.labels?.[0]?.textContent||element.getAttribute("aria-label")||"Selection changed";
      log("selection",String(label).replace(/\s+/g," ").trim().slice(0,100));
    }
  },true);
  window.addEventListener("hashchange",()=>log("page_view","Page opened"));
}
