import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg=window.FDE_SUPABASE||{},db=cfg.url&&cfg.publishableKey?createClient(cfg.url,cfg.publishableKey):null;
const host=document.getElementById("admin-support-body"),parent=document.getElementById("admin-content");
const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
if(host&&parent&&db){
 let loaded=false,busy=false;
 const status=el("p"),list=el("div"),refresh=el("button","Refresh tickets");status.setAttribute("role","status");refresh.type="button";
 host.append(refresh,status,list);refresh.onclick=load;
 async function load(){
  if(parent.hidden||busy)return;busy=true;refresh.disabled=true;status.textContent="Loading support tickets…";
  try{
   const access=await db.rpc("get_my_account_access"),a=Array.isArray(access.data)?access.data[0]:access.data;
   if(access.error||!a?.is_admin||!a.is_enabled)throw Error("Admin access required.");
   const [tickets,users]=await Promise.all([db.from("plus_tickets").select("*").order("created",{ascending:false}),db.rpc("admin_list_users")]);
   if(tickets.error)throw tickets.error;if(users.error)throw users.error;
   const emails=new Map((users.data||[]).map(u=>[u.user_id,u.user_email]));
   list.replaceChildren();
   for(const t of tickets.data||[]){
    const card=el("article");card.className="support-ticket";
    card.append(el("h4",t.subject),el("small",(emails.get(t.owner)||"Student")+" · "+new Date(t.created).toLocaleString()),el("p",t.body));
    const form=el("form"),sl=el("label","Status"),select=el("select"),rl=el("label","Reply visible to student"),reply=el("textarea");
    for(const s of ["Open","In progress","Resolved"])select.add(new Option(s,s));
    select.value=t.status;reply.value=t.reply||"";reply.maxLength=3000;reply.rows=3;sl.append(select);rl.append(reply);
    const save=el("button","Save reply");save.type="submit";form.append(sl,rl,save);
    form.onsubmit=async e=>{
     e.preventDefault();save.disabled=true;status.textContent="Saving reply…";
     try{
      const result=await db.from("plus_tickets").update({status:select.value,reply:reply.value.trim()}).eq("id",t.id).select("id").single();
      if(result.error)throw result.error;status.textContent="Ticket updated.";
     }catch(err){status.textContent=err.message||"Could not update ticket."}
     finally{save.disabled=false}
    };
    card.append(form);list.append(card);
   }
   status.textContent=(tickets.data||[]).length+" support tickets";loaded=true;
  }catch(e){status.textContent=e.message||"Could not load support tickets."}
  finally{busy=false;refresh.disabled=false}
 }
 new MutationObserver(()=>{if(parent.hidden){loaded=false;list.replaceChildren()}else if(!loaded)load()}).observe(parent,{attributes:true,attributeFilter:["hidden"]});
 db.auth.onAuthStateChange(e=>{if(e==="SIGNED_OUT"){loaded=false;list.replaceChildren()}else setTimeout(()=>{if(!loaded)load()},0)});
 if(!parent.hidden)load()
}
