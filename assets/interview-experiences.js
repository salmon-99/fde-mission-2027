import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const cfg = window.FDE_SUPABASE || {};
const client = cfg.url && cfg.publishableKey ? createClient(cfg.url,cfg.publishableKey) : null;
const rounds = ["Assessment","Technical interview","HR interview","Final interview"];
let accountId, companyFilter = "", experiences = [], outcomes = [];
let experienceStatus = "Loading experiences…", outcomeStatus = "", request = 0;
let bufferedRoot;
const adminRoot = () => document.getElementById("experience-admin");
const studentRoot = () => document.getElementById("experience-student");
function node(tag, text) {
  const el = document.createElement(tag);
  if(text) el.textContent = text;
  return el;
}
function input(labelText, name, type, max) {
  const label = node("label",labelText+" ");
  const field = node(type==="textarea"?"textarea":"input");
  field.name=name; field.required=true; field.maxLength=max;
  label.append(field);
  return label;
}
function submission() {
  const form = node("form");
  const choice = node("select"); choice.name="round_type";
  for (const value of rounds) choice.append(node("option",value));
  const round = node("label","Round "); round.append(choice);
  const submit = node("button","Submit for review"); submit.type="submit";
  const status = node("p"); status.setAttribute("role","status");
  form.append(input("Company","company","text",100),input("Role","role","text",120),round,
    input("Topics asked","topics","textarea",1000),input("Preparation tips","tips","textarea",1500),submit,status);
  form.addEventListener("submit", async event=>{
    event.preventDefault();
    const values=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]));
    if(!Object.values(values).every(Boolean)){status.textContent="Complete each field.";return}
    submit.disabled=true;
    try{
      const {error}=await client.from("interview_experiences").insert(values);
      if(error)throw error;
      form.reset();
      status.textContent="Submitted. An admin will review your experience before it appears in the library.";
    }catch(error){status.textContent=error.message}
    finally{submit.disabled=false}
  });
  return form;
}
function cards(list, admin) {
  const fragment = document.createDocumentFragment();
  if (!list.length) fragment.append(node("p",admin?"No experiences to review.":"No approved experiences match this company."));
  for (const item of list) {
    const card = node("article"); card.className="card panel";
    card.append(node("h3",item.company+" · "+item.role),node("p",item.round_type),
      node("h4","Topics asked"),node("p",item.topics),node("h4","Preparation tips"),node("p",item.tips));
    if(admin){
      const button = node("button",item.published?"Unpublish":"Approve");
      const remove = node("button","Remove");
      const status = node("p");status.setAttribute("role","status");
      button.addEventListener("click",()=>moderate(button,status,item.id,item.published?"hide":"publish"));
      remove.addEventListener("click",()=>{
        if(window.confirm("Remove this interview experience?"))moderate(remove,status,item.id,"remove");
      });
      card.append(button,remove,status);
    }
    fragment.append(card);
  }
  return fragment;
}
async function moderate(button,status,id,action) {
  button.disabled=true;
  const {error}=await client.rpc("admin_moderate_interview_experience",{p_id:id,p_action:action});
  if(error){status.textContent=error.message;button.disabled=false;}
  else await load();
}
function outcomesPanel() {
  const panel = node("section");panel.className="panel";
  panel.append(node("h2","Placement outcomes"),node("p","Counts use the latest synced application stage for each student and drive."));
  if(outcomeStatus || !outcomes.length){
    panel.append(node("p",outcomeStatus || "No synced application stages yet."));
    return panel;
  }
  const table = node("table");
  const head = node("thead");const columns = node("tr");
  for(const heading of ["Drive","Stage","Students"])columns.append(node("th",heading));
  head.append(columns);
  const body = node("tbody");
  for(const item of outcomes){
    const row=node("tr");row.append(node("td",item.company+" · "+item.role),node("td",item.stage),node("td",String(item.students)));body.append(row);
  }
  table.append(head,body);const wrap=node("div");wrap.className="table-wrap";wrap.append(table);panel.append(wrap);
  return panel;
}
function mount(force=false) {
  const admin=adminRoot(),student=studentRoot();
  if(admin){
    admin.replaceChildren(node("h2","Interview experience moderation"));
    if(experienceStatus)admin.append(node("p",experienceStatus));
    else admin.append(cards(experiences,true));
    admin.append(outcomesPanel());
  }
  if(!student || (student===bufferedRoot && !force))return;
  bufferedRoot=student;
  student.replaceChildren(node("h2","Interview Experience Library"));
  const label=node("label","Filter by company ");
  const filter=node("input");filter.type="search";filter.value=companyFilter;label.append(filter);
  const list=node("section");
  function show(){
    list.replaceChildren(experienceStatus ? node("p",experienceStatus) :
      cards(experiences.filter(item=>item.company.toLowerCase().includes(companyFilter.trim().toLowerCase())),false));
  }
  filter.addEventListener("input",()=>{companyFilter=filter.value;show()});
  student.append(label,list);
  if(accountId && !experienceStatus){
    student.append(node("h3","Share your experience"),
      node("p","Share topics and preparation tips. Leave out candidate names and confidential interview content."),
      submission());
  }
  show();
}
async function load() {
  const current=++request;
  if(!client || !accountId){
    experiences=[];outcomes=[];
    experienceStatus="Sign in to view interview experiences.";
    outcomeStatus=experienceStatus;
    mount(true);return;
  }
  const admin=Boolean(adminRoot());
  let query=client.from("interview_experiences").select("id,company,role,round_type,topics,tips,published");
  if(!admin)query=query.eq("published",true);
  const [result,summary]=await Promise.all([
    query.order("created_at",{ascending:false}).limit(200),
    admin?client.rpc("admin_placement_outcomes"):Promise.resolve({data:[]})
  ]);
  if(current!==request)return;
  experiences=result.data||[];outcomes=summary.data||[];
  experienceStatus=result.error?(result.error.code==="PGRST205"?"Interview experiences are awaiting database setup.":result.error.message):"";
  outcomeStatus=summary.error?summary.error.message:"";
  mount(true);
}
window.FDEExperiences={
  mount,
  openCompany(name){
    companyFilter=name;
    const index=pages.indexOf("Interview Experiences");
    if(index!==-1)go(index);
  }
};
mount();
if(client)client.auth.onAuthStateChange((_event,session)=>{
  const id=session?.user?.id||null;
  if(id===accountId)return;
  accountId=id;
  experiences=[];outcomes=[];
  experienceStatus="Loading experiences…";outcomeStatus="";
  mount(true);
  setTimeout(load,0);
});
else load();