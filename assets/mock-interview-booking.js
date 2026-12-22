import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const cfg=window.FDE_SUPABASE||{};
const client=cfg.url&&cfg.publishableKey?createClient(cfg.url,cfg.publishableKey):null;
const criteria=[["communication","Communication"],["problem_solving","Problem solving"],["technical_accuracy","Technical accuracy"]];
let userId, rows=[], status="Loading interview slots…", request=0;

function el(tag,text){
 const node=document.createElement(tag);
 if(text)node.textContent=text;
 return node;
}
function field(title,name,type,limit,value=""){
 const label=el("label",title+" ");
 const input=el(type==="textarea"?"textarea":"input");
 input.name=name;
 if(type!=="textarea")input.type=type;
 if(limit)input.maxLength=limit;
 input.required=true;input.value=value;
 label.append(input);
 return label;
}
function actionForm(fields,caption,handler,reload=true){
 const form=el("form");
 const button=el("button",caption);button.type="submit";
 const feedback=el("p");feedback.setAttribute("role","status");
 form.append(...fields,button,feedback);
 form.addEventListener("submit",async event=>{
   event.preventDefault();button.disabled=true;
   try{
     const result=await handler(Object.fromEntries(new FormData(form)));
     if(result?.error)throw result.error;
     if(reload)await load();
     else feedback.textContent="Saved.";
   }catch(error){
     feedback.textContent=error.message||"Could not complete the request.";
   }finally{button.disabled=false;}
 });
 return form;
}
function createSlotForm(){
 const start=field("Start date and time (your local time)","start","datetime-local");
 const duration=field("Minutes","duration","number",null,"30");
 const minutes=duration.querySelector("input");minutes.min=15;minutes.max=90;
 return actionForm([field("Interview topic","topic","text",120),start,duration],"Create interview slot",values=>
   client.from("mock_interview_slots").insert({
     topic:values.topic.trim(),starts_at:new Date(values.start).toISOString(),duration_minutes:Number(values.duration)
   })
 );
}
function openBooking(){
 const index=pages.indexOf("Mock Interview Booking");
 if(index!==-1)go(index);
}
function slotCard(item,admin){
 const card=el("article");card.className="card";
 const future=Date.parse(item.starts_at)>Date.now();
 card.append(el("h3",item.topic),el("p",new Date(item.starts_at).toLocaleString()+" · "+item.duration_minutes+" min"));
 if(admin){
   card.append(el("p",item.booked?"Booked by "+(item.student_email||"student"):"Unbooked"));
   if(item.booked&&!future){
     card.append(actionForm(criteria.map(([key,label])=>field(label,key,"textarea",1000,item[key]||"")),
       "Save private feedback",values=>client.rpc("save_mock_interview_feedback",{
         p_slot:item.slot_id,p_communication:values.communication,p_problem_solving:values.problem_solving,p_technical_accuracy:values.technical_accuracy
       })
     ));
   }
 }else if(item.mine){
   card.append(el("p",future?"Confirmed booking":"Past booking"));
   if(future){
     card.append(actionForm([],"Cancel booking",()=>client.rpc("cancel_mock_interview",{p_slot:item.slot_id})));
   }else if(item.communication){
     card.append(el("h4","Your feedback"));
     for(const [key,label] of criteria)card.append(el("strong",label),el("p",item[key]));
     const goal=field("One improvement goal before your next mock","goal","text",300,item.improvement_goal||"");
     goal.querySelector("input").required=false;
     card.append(actionForm([goal],"Save improvement goal",values=>
       client.rpc("save_mock_interview_goal",{p_slot:item.slot_id,p_goal:values.goal}),false
     ));
   }else card.append(el("p","Feedback is pending."));
 }else if(item.booked)card.append(el("p","Already booked"));
 else if(future)card.append(actionForm([],"Book this slot",()=>client.rpc("book_mock_interview",{p_slot:item.slot_id})));
 return card;
}
function mount(){
 const admin=document.getElementById("mock-booking-admin");
 const student=document.getElementById("mock-booking-student");
 const upcoming=document.getElementById("mock-booking-upcoming");
 if(admin){
   admin.replaceChildren(el("h2","Mock interview slots and feedback"));
   if(!status&&userId)admin.append(createSlotForm());
   admin.append(...rows.map(row=>slotCard(row,true)));
 }
 if(student){
   student.replaceChildren(el("h2","Mock Interview Booking"));
   student.append(...rows.map(row=>slotCard(row,false)));
   if(!rows.length&&!status)student.append(el("p","No interview slots are available yet."));
 }
 if(upcoming){
   upcoming.replaceChildren(el("h2","Upcoming mock interviews"));
   const sessions=rows.filter(row=>row.mine&&Date.parse(row.starts_at)>Date.now());
   for(const row of sessions)upcoming.append(el("p",new Date(row.starts_at).toLocaleString()+" · "+row.topic));
   if(!sessions.length&&!status)upcoming.append(el("p","No mock interviews booked."));
   const open=el("button","View mock interview slots");open.addEventListener("click",openBooking);upcoming.append(open);
 }
 if(status)for(const root of [admin,student,upcoming])root?.append(el("p",status));
}
async function load(){
 const current=++request;
 if(!client||!userId){rows=[];status="Sign in to view mock interviews.";mount();return;}
 const {data,error}=await client.rpc("list_mock_interviews");
 if(current!==request)return;
 rows=data||[];
 status=error?(error.code==="PGRST202"?"Mock interviews are awaiting database setup.":error.message):"";
 mount();
}
window.FDEMockBooking={mount};
mount();
if(client)client.auth.onAuthStateChange((_event,session)=>{
 const next=session?.user?.id||null;
 if(next===userId)return;
 userId=next;request++;rows=[];status="Loading interview slots…";mount();
 setTimeout(load,0);
});
else load();
