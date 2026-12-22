import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const config = window.FDE_SUPABASE || {};
const client = config.url && config.publishableKey
  ? createClient(config.url, config.publishableKey) : null;
const stages = ["Not saved", "Saved", "Applied", "Assessment", "Interview", "Offer", "Closed"];
const companyPacks = ["TCS", "Infosys", "Amazon", "Microsoft"];
let drives = [];
let loading = true;
let message = "";
let request = 0;
let accountId = null;

function element(tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

function today() {
  const date = new Date();
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(part => String(part).padStart(2, "0")).join("-");
}

function openPage(name) {
  const index = pages.indexOf(name);
  if (index !== -1) go(index);
}

function roundPlanner(drive) {
  const rounds = state.driveRounds ||= {};
  const prior = rounds[drive.id] || {};
  const details = element("details");
  details.append(element("summary", prior.date ? "Next round · " + prior.date : "Plan next interview round"));
  const form = element("form");
  const date = element("input");
  date.type = "date"; date.required = true; date.value = prior.date || "";
  const dateLabel = element("label", "Round date "); dateLabel.append(date);
  const round = element("select");
  ["Assessment", "Technical interview", "HR interview", "Final interview"].forEach(name => round.append(element("option",name)));
  round.value = prior.type || "Assessment";
  const roundLabel = element("label", "Round type "); roundLabel.append(round);
  const notes = element("textarea");
  notes.maxLength = 1000; notes.value = prior.notes || "";
  const notesLabel = element("label","Preparation notes "); notesLabel.append(notes);
  const taskNames = ["Review the job description", "Practice likely questions", "Prepare examples and questions"];
  const tasks = taskNames.map((name,index) => {
    const box = element("input"); box.type = "checkbox"; box.checked = Boolean(prior.tasks?.[index]);
    const label = element("label"); label.append(box, document.createTextNode(" " + name));
    return {box,label};
  });
  const submit = element("button", "Save interview round"); submit.type = "submit";
  const remove = element("button", "Clear round"); remove.type = "button"; remove.hidden = !prior.date;
  form.append(dateLabel,roundLabel,notesLabel,...tasks.map(task => task.label),submit,remove);
  form.addEventListener("submit",event => {
    event.preventDefault();
    rounds[drive.id] = {date:date.value,type:round.value,notes:notes.value.trim(),tasks:tasks.map(task => task.box.checked)};
    save(); mount();
  });
  remove.addEventListener("click", () => { delete rounds[drive.id]; save(); mount(); });
  details.append(form);
  return details;
}

function driveCard(drive, admin = false) {
  const row = element("article");
  row.className = "card";
  const expired = drive.deadline < today();
  row.append(
    element("h3", drive.company + " · " + drive.role),
    element("p", [drive.eligibility,drive.branches,drive.graduation_year,drive.minimum_cgpa!=null?"CGPA ≥ "+drive.minimum_cgpa:"",drive.max_backlogs!=null?"Backlogs ≤ "+drive.max_backlogs:""].filter(Boolean).join(" · ")),
    element("p", "Deadline " + drive.deadline + (expired ? " · Passed" : ""))
  );
  let url;
  try { url = new URL(drive.application_url); } catch {}
  if (url?.protocol === "https:") {
    const link = element("a", "Application details");
    link.href = url.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    row.append(link);
  }
  if (admin) {
    const button = element("button", drive.published ? "Unpublish" : "Publish");
    button.addEventListener("click", async () => {
      button.disabled = true;
      const {error} = await client.from("placement_drives")
        .update({published:!drive.published}).eq("id",drive.id);
      if (error) { message = error.message; mount(); }
      else await load();
    });
    row.append(button);
  } else {
    const label = element("label", "Application stage ");
    const select = element("select");
    stages.forEach(stage => select.append(element("option", stage)));
    select.value = state.driveApplications?.[drive.id] || stages[0];
    select.addEventListener("change", () => {
      const applications = state.driveApplications ||= {};
      if (select.value === stages[0]) delete applications[drive.id];
      else applications[drive.id] = select.value;
      save();
    });
    label.append(select);
    row.append(label, roundPlanner(drive));
    const register=element("button","Campus registration");register.onclick=()=>openPage("Campus Registration");row.append(register);
    const experiences = element("button", "Candidate experiences");
    experiences.addEventListener("click",()=>window.FDEExperiences?.openCompany(drive.company));
    row.append(experiences);
    if (companyPacks.some(name => name.toLowerCase() === drive.company.toLowerCase())) {
      const prep = element("button", "Open Company Prep");
      prep.addEventListener("click", () => openPage("Company Prep"));
      row.append(prep);
    }
  }
  return row;
}

function eligibilityFields(form,admin){
  const profile=admin?{}:state.eligibilityProfile||{};
  for(const [key,title] of [["branches",admin?"Branches (comma separated)":"Your branch"],["graduation_year","Graduation year"],["minimum_cgpa",admin?"Minimum CGPA":"Your CGPA"],["max_backlogs",admin?"Maximum active backlogs":"Your active backlogs"]]){
    const label=element("label",title+" ");
    const input=element("input");
    input.name=key;
    if(key==="branches")input.maxLength=200;
    else {
      input.type="number";
      const year=key==="graduation_year";
      input.min=year?2000:0;input.max=year?2100:key==="max_backlogs"?100:10;input.step=key==="minimum_cgpa"?0.01:1;
    }
    input.value=profile[key]??"";
    label.append(input);form.append(label);
  }
}
function studentDrives(list){
  const form=element("form");form.className="row";
  eligibilityFields(form,false);
  const submit=element("button","Save and filter");
  const reset=element("button","Show all");reset.type="button";
  reset.onclick=()=>{state.eligibilityProfile={};save();mount();};
  form.append(submit,reset);
  form.onsubmit=event=>{
    event.preventDefault();
    state.eligibilityProfile=Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,value.trim()]));
    save();mount();
  };
  list.append(form,element("p","Only populated criteria are compared. Check the written eligibility requirements before applying."));
  const profile=state.eligibilityProfile||{};
  const visible=drives.filter(drive=>{
    if(profile.max_backlogs&&drive.max_backlogs!=null&&Number(profile.max_backlogs)>drive.max_backlogs)return false;
    const branches=(drive.branches||"").toLowerCase().split(",").map(value=>value.trim());
    return (!profile.branches||!drive.branches||branches.includes(profile.branches.toLowerCase())) &&
      (!profile.graduation_year||!drive.graduation_year||Number(profile.graduation_year)===drive.graduation_year) &&
      (!profile.minimum_cgpa||drive.minimum_cgpa==null||Number(profile.minimum_cgpa)>=Number(drive.minimum_cgpa));
  });
  if(drives.length&&!visible.length)list.append(element("p","No matching drives."));
  for(const drive of visible){
    const card=driveCard(drive);
    const fields=["branches","graduation_year","minimum_cgpa","max_backlogs"].filter(key=>drive[key]!=null&&drive[key]!=="");
    const missing=fields.filter(key=>!profile[key]);
    const label=!fields.length?"Check written requirements":missing.length?"Enter missing details to check eligibility":"Matches listed academic criteria";
    card.prepend(element("strong",label));
    list.append(card);
  }
  if(visible.length<drives.length)list.prepend(element("p",(drives.length-visible.length)+" drives excluded by academic criteria. Select Show all to review them."));
}
function adminForm() {
  const form = element("form");
  form.className = "toolbar";
  const fields = [
    ["company","Company","text",100],
    ["role","Role","text",120],
    ["eligibility","Eligibility","text",500],
    ["deadline","Application deadline","date"],
    ["application_url","Application URL","url",1500]
  ];
  for (const [name, title, type, limit] of fields) {
    const label = element("label", title);
    const input = element("input");
    input.name = name;
    input.type = type;
    input.required = true;
    if (limit) input.maxLength = limit;
    if (type === "date") input.min = today();
    label.append(input);
    form.append(label);
  }
  for(const [key,title] of [["salary_range","Salary range (optional)"],["selection_rounds","Selection rounds (optional)"]]){
    const label=element("label",title);
    const input=element("input");input.name=key;input.maxLength=250;label.append(input);form.append(label);
  }
  eligibilityFields(form,true);
  const submit = element("button", "Publish drive");
  submit.type = "submit";
  const status = element("p");
  status.setAttribute("role", "status");
  form.append(submit, status);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const values = Object.fromEntries([...new FormData(form)].map(([key,value]) => [key,value.trim()]));
    if (!fields.every(([key])=>values[key]) || !/^https:\/\//i.test(values.application_url)) {
      status.textContent = "Complete every field and enter an HTTPS application link.";
      return;
    }
    submit.disabled = true;
    for(const key of ["branches","graduation_year","minimum_cgpa","max_backlogs","salary_range","selection_rounds"])if(!values[key])delete values[key];
    const {error} = await client.from("placement_drives").insert(values);
    if (error) { status.textContent = error.message; submit.disabled = false; }
    else await load();
  });
  return form;
}

function exportCalendar(events){
  const stamp=date=>date.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z/,"Z");
  const escapeText=value=>value.replace(/\\/g,"\\\\").replace(/\r\n?|\n/g,"\\n").replace(/[,;]/g,ch=>"\\"+ch);
  const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//FDE Mission//Placement Calendar//EN"];
  for(const event of events){
    lines.push("BEGIN:VEVENT","UID:"+event.id+"@fde-mission","DTSTAMP:"+stamp(new Date()),"SUMMARY:"+escapeText(event.title));
    if(event.minutes){
      lines.push("DTSTART:"+stamp(event.start),"DTEND:"+stamp(new Date(event.start.getTime()+60000*event.minutes)));
    }else lines.push("DTSTART;VALUE=DATE:"+event.date.replaceAll("-",""));
    if(event.minutes)lines.push("BEGIN:VALARM","TRIGGER:-PT30M","ACTION:DISPLAY","DESCRIPTION:Placement event in 30 minutes","END:VALARM");
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  const encoder=new TextEncoder();
  const folded=lines.map(line=>{
    let output="",size=0;
    for(const char of line){
      const length=encoder.encode(char).length;
      if(size+length>75){output+="\r\n ";size=1;}
      output+=char;size+=length;
    }
    return output;
  });
  const url=URL.createObjectURL(new Blob([folded.join("\r\n")+"\r\n"],{type:"text/calendar;charset=utf-8"}));
  const link=element("a");link.href=url;link.download="placement-calendar.ics";link.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
let calendarVersion=0;
async function calendar(){
  const version=++calendarVersion;
  const root=document.getElementById("placement-calendar");
  if(!root)return;
  const events=[];
  for(const drive of drives){
    const stage=state.driveApplications?.[drive.id];
    const round=state.driveRounds?.[drive.id];
    const title=drive.company+" · "+drive.role;
    if(stage==="Saved"&&drive.deadline>=today())events.push({id:"deadline-"+drive.id,title:"Apply · "+title,date:drive.deadline});
    if(round?.date>=today())events.push({id:"round-"+drive.id,title:round.type+" · "+title,date:round.date});
  }
  if(client&&accountId){
    const [slots,exams]=await Promise.all([
      client.from("hiring_rounds").select("id,label,starts,campus_applications!inner(student)").eq("campus_applications.student",accountId).eq("booked",true).eq("outcome","Pending").gte("starts",new Date().toISOString()),
      client.rpc("campus_my_exams")
    ]);
    if(version!==calendarVersion||!root.isConnected)return;
    for(const s of slots.data||[])events.push({id:"interview-"+s.id,title:"Interview · "+s.label,start:new Date(s.starts),minutes:30});
    for(const e of exams.data||[])if(!e.submitted&&Date.parse(e.starts_at)>Date.now())events.push({id:"exam-"+e.id,title:"Exam · "+e.title,start:new Date(e.starts_at),minutes:e.minutes});
  }
  const mock=window.FDEMockBooking?.calendarData();
  for(const item of mock?.items||[]){
    const start=new Date(item.starts_at);
    if(start.getTime()>=Date.now())events.push({id:"mock-"+item.slot_id,title:"Mock · "+item.topic,start,minutes:item.duration_minutes});
  }
  for(const item of events)if(!item.start)item.start=new Date(item.date+"T00:00:00");
  events.sort((a,b)=>a.start-b.start);
  const prior=new Map([...root.querySelectorAll("input")].map(box=>[box.value,box.checked]));
  root.replaceChildren(element("h2","Placement Calendar"));
  if(message)root.append(element("p",message));
  if(mock?.status)root.append(element("p",mock.status));
  if(!events.length){root.append(element("p",loading?"Loading…":"Save a drive, schedule a round or book a mock to see upcoming events."));return;}
  let month="";
  const selected=new Set();
  const button=element("button","Export selected events (.ics)");
  for(const event of events){
    const heading=event.start.toLocaleDateString(undefined,{month:"long",year:"numeric"});
    if(month!==heading){month=heading;root.append(element("h3",month));}
    const label=element("label");label.style.display="block";
    const box=element("input");box.type="checkbox";box.value=event.id;box.checked=prior.get(event.id)??true;
    if(box.checked)selected.add(event);
    box.onchange=()=>{if(box.checked)selected.add(event);else selected.delete(event);button.disabled=!selected.size;};
    label.append(box,document.createTextNode(" "+(event.minutes?event.start.toLocaleString():event.start.toLocaleDateString())+" · "+event.title));
    root.append(label);
    const calendarLink=element("a","Add to Google Calendar");
    const stamp=date=>date.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z/,"Z");
    const dateOnly=date=>date.toISOString().slice(0,10).replaceAll("-","");
    const dates=event.minutes
      ? stamp(event.start)+"/"+stamp(new Date(event.start.getTime()+event.minutes*60000))
      : event.date.replaceAll("-","")+"/"+dateOnly(new Date(Date.parse(event.date)+86400000));
    const params=new URLSearchParams({action:"TEMPLATE",text:event.title,dates});
    calendarLink.href="https://calendar.google.com/calendar/render?"+params;
    calendarLink.target="_blank";
    calendarLink.rel="noopener noreferrer";
    root.append(calendarLink);
  }
  button.disabled=!selected.size;button.onclick=()=>exportCalendar([...selected]);root.append(button);
}
function mount() {
  calendar();
  const admin = document.getElementById("drive-admin");
  const list = document.getElementById("drive-student");
  const deadlines = document.getElementById("drive-deadlines");
  if (admin) {
    admin.replaceChildren(element("h2", "Manage placement drives"));
    if (!loading && !message && accountId) admin.append(adminForm());
    admin.append(...drives.map(drive => driveCard(drive, true)));
  }
  if (list) {
    list.replaceChildren(element("h2", "Placement drives"));
    studentDrives(list);
  }
  if (deadlines) {
    deadlines.replaceChildren(element("h2", "Upcoming deadlines"));
    const upcoming = drives.filter(drive => drive.deadline >= today()).slice(0, 3);
    if (upcoming.length) {
      const items = element("ul");
      upcoming.forEach(drive => items.append(element("li", drive.deadline + " · " + drive.company + " · " + drive.role)));
      deadlines.append(items);
    }
    const todayKey = today();
    // ISO date arithmetic keeps calendar days independent of daylight saving changes.
    const cutoff = new Date(Date.parse(todayKey) + 3 * 86400000).toISOString().slice(0,10);
    const due = drives.filter(drive => state.driveApplications?.[drive.id] === "Saved" &&
      drive.deadline >= todayKey && drive.deadline <= cutoff);
    if (due.length) {
      deadlines.append(element("h3", "Due soon · saved applications"));
      const reminders = element("ul");
      due.forEach(drive => {
        const item = element("li", drive.deadline + " · " + drive.company + " · ");
        let url;
        try { url = new URL(drive.application_url); } catch {}
        if (url?.protocol === "https:") {
          const link = element("a", "Apply"); link.href = url.href;
          link.target = "_blank"; link.rel = "noopener noreferrer"; item.append(link);
        }
        reminders.append(item);
      });
      deadlines.append(reminders);
    }
    const upcomingRounds = drives.flatMap(drive => {
      const round = state.driveRounds?.[drive.id];
      return round?.date >= todayKey ? [{drive,round}] : [];
    }).sort((a,b) => a.round.date.localeCompare(b.round.date)).slice(0,5);
    if (upcomingRounds.length) {
      deadlines.append(element("h3","Upcoming interview rounds"));
      const interviews = element("ul");
      upcomingRounds.forEach(({drive,round}) => interviews.append(element("li",round.date + " · " + drive.company + " · " + round.type)));
      deadlines.append(interviews);
    }
    const view = element("button", "View placement drives");
    view.addEventListener("click", () => openPage("Placement Drives"));
    deadlines.append(view);
    if (!upcoming.length && !loading && !message) deadlines.append(element("p", "No upcoming deadlines."));
  }
  const status = loading ? "Loading placement drives…" : message;
  if (status) for (const root of [admin,list,deadlines]) root?.append(element("p",status));
  else if (list && !drives.length) list.append(element("p", "No drives have been published yet."));
}

async function load() {
  const current = ++request;
  if (!client || !accountId) {
    drives = [];
    loading = false;
    message = client ? "Sign in to see placement drives." : "Connect Supabase to use placement drives.";
    mount();
    return;
  }
  const admin = Boolean(document.getElementById("drive-admin"));
  let query = client.from("placement_drives").select("*");
  if (!admin) query = query.eq("published",true);
  const {data,error} = await query.order("deadline").order("company");
  if (current !== request) return;
  loading = false;
  drives = data || [];
  message = error ? (error.code === "PGRST205" ? "Placement drives are awaiting database setup." : error.message) : "";
  mount();
}

window.FDEDrives = {mount,calendar};
mount();
if (client) {
  client.auth.onAuthStateChange((_event, session) => {
    const next = session?.user?.id || null;
    if (next !== accountId) drives = [];
    accountId = next;
    setTimeout(load, 0);
  });
  window.addEventListener("focus", load);
} else load();
