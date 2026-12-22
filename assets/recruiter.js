import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import {hiring} from "./hiring.js";
const cfg=window.FDE_SUPABASE;
const db=createClient(cfg.url,cfg.publishableKey);
const app=hiring(db),form=document.querySelector("form"),root=document.querySelector("#staff"),message=document.querySelector("[role=status]"),controls=document.querySelector("#controls");
let stop,current;
async function display(){
 const {data:{session}}=await db.auth.getSession();
 stop?.();root.replaceChildren();current=session?.user.id;form.hidden=!!session;controls.hidden=!session;message.textContent="";
 if(!session)return;
 try{
  const {data,error}=await db.auth.mfa.getAuthenticatorAssuranceLevel();if(error)throw error;
  if(data.nextLevel==="aal2"&&data.currentLevel!=="aal2"){
   const factors=await db.auth.mfa.listFactors();if(factors.error)throw factors.error;
   const code=prompt("Enter the 6-digit authenticator code");
   if(!code)throw Error("Refresh to verify your sign-in.");
   const verified=await db.auth.mfa.challengeAndVerify({factorId:factors.data.totp[0].id,code});
   if(verified.error)throw verified.error;
  }
  message.textContent=session.user.email;const panel=document.createElement("div");root.append(panel);
  await app.staff(panel);if(panel.isConnected)stop=app.watch(current,()=>{});
 }catch(e){message.textContent=e.message}
}
form.onsubmit=async e=>{
 e.preventDefault();form.querySelector("button").disabled=true;
 try{
  const {error}=await db.auth.signInWithPassword({email:form.elements[0].value.trim(),password:form.elements[1].value});
  if(error)throw error;form.reset();await display();
 }catch(e){message.textContent=e.message}finally{form.querySelector("button").disabled=false}
};
document.querySelector("#logout").onclick=async()=>{await db.auth.signOut({scope:"local"});await display()};
document.querySelector("#refresh").onclick=display;
db.auth.onAuthStateChange((event,session)=>{if(current&&current!==session?.user.id)location.reload()});
display();
