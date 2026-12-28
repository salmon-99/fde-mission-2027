import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg=window.FDE_SUPABASE||{};
const api=cfg.url && cfg.publishableKey ? createClient(cfg.url,cfg.publishableKey) : null;
let month="", selected="", users=[], request=0, activeRoot=null;
const istDate=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const currentMonth=()=>{const parts=new Intl.DateTimeFormat("en",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit"}).formatToParts(new Date());return parts.find(p=>p.type==="year").value+"-"+parts.find(p=>p.type==="month").value};
const time=s=>s?new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",hour:"2-digit",minute:"2-digit",hour12:true}).format(new Date(s)):"—";
function element(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e}
function mount(){
 const title=document.getElementById("title")?.textContent;
 const view=document.getElementById("view");
 if(!view||!document.documentElement.classList.contains("fde-authenticated")||!["Attendance","Attendance Calendar"].includes(title)){activeRoot=null;request++;return}
 if(view.querySelector("#fde-attendance-panel"))return;
 activeRoot=element("section",undefined,"card fde-attendance-panel");activeRoot.id="fde-attendance-panel";
 view.replaceChildren(activeRoot);month=month||currentMonth();selected="";users=[];load(activeRoot);
}
async function load(root){
 const id=++request;
 root.replaceChildren(element("h2","Daily attendance"));
 const controls=element("div",undefined,"fde-attendance-controls");
 const label=element("label","Month ");const input=element("input");input.type="month";input.value=month;input.max=currentMonth();label.append(input);controls.append(label);
 input.onchange=()=>{if(input.value&&input.value<=currentMonth()){month=input.value;load(root)}};
 const result=element("div");result.setAttribute("aria-live","polite");
 root.append(controls,result);result.textContent="Loading attendance…";
 if(!api){result.textContent="Configure Supabase to view attendance.";return}
 try{
  const access=await api.rpc("get_my_account_access");if(access.error)throw access.error;
  const admin=(Array.isArray(access.data)?access.data[0]:access.data)?.is_admin===true;
  if(id!==request||!root.isConnected)return;
  if(admin){
   const list=await api.rpc("admin_list_users");if(list.error)throw list.error;
   if(id!==request||!root.isConnected)return;
   users=list.data||[];
   const who=element("label","Account ");const select=element("select");
   select.append(new Option("My attendance",""));
   users.forEach(u=>select.append(new Option(u.user_email,u.user_id)));
   select.value=selected;who.append(select);controls.append(who);
   select.onchange=()=>{selected=select.value;load(root)};
  }
  const {data,error}=await api.rpc("fde_attendance_month",{p_month:month+"-01",p_user_id:selected||null});
  if(error)throw error;
  if(id!==request||!root.isConnected)return;
  const rows=data||[];result.replaceChildren();
  const summary=element("section",undefined,"fde-attendance-summary");
  summary.setAttribute("aria-label","Monthly attendance summary");
  const counts={};
  ["Present","Absent","Pending"].forEach(status=>{
   counts[status]=rows.filter(r=>String(r.status).trim().toLowerCase()===status.toLowerCase());
   const card=element("div",undefined,"fde-attendance-stat fde-stat-"+status.toLowerCase());
   card.append(element("span",status),element("strong",String(counts[status].length)));
   summary.append(card);
  });
  result.append(summary);
  if(counts.Absent.length){
   const absent=element("div",undefined,"fde-absent-dates");
   absent.append(element("strong","Absent dates"));
   const dates=element("p",counts.Absent.map(r=>r.attendance_date).join(", "));
   absent.append(dates);result.append(absent);
  }else{
   result.append(element("p","Absent dates: None","fde-absent-dates"));
  }
  const note=element("p","A day is present after a sign-in. Past days without a recorded sign-in are absent. Today remains pending until sign-in or midnight (IST). Earlier records may be incomplete.","muted");result.append(note);
  if(!rows.length){result.append(element("p","No attendance dates for this month."));return}
  const wrap=element("div",undefined,"fde-attendance-table");const table=element("table");const head=element("thead");const tr=element("tr");
  ["Date","Status","First sign-in","Last sign-in"].forEach(t=>tr.append(element("th",t)));head.append(tr);table.append(head);
  const body=element("tbody");
  rows.forEach(r=>{const row=element("tr");row.append(element("td",r.attendance_date));const cell=element("td");cell.append(element("span",r.status,"fde-attendance-"+r.status.toLowerCase()));row.append(cell,element("td",time(r.first_sign_in)),element("td",time(r.last_sign_in)));body.append(row)});
  table.append(body);wrap.append(table);result.append(wrap);
 }catch(e){if(id===request&&root.isConnected){result.replaceChildren(element("p","Unable to load attendance. Check that supabase/attendance.sql has been run."));const retry=element("button","Retry");retry.onclick=()=>load(root);result.append(retry)}}
}
const observer=new MutationObserver(()=>mount());
observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:["class"]});
mount();

const style=document.createElement("style");
style.textContent=`
.fde-attendance-controls{display:flex;gap:1rem;flex-wrap:wrap;margin:1rem 0}
.fde-attendance-controls label{display:grid;gap:.35rem}
.fde-attendance-table{overflow-x:auto}
.fde-attendance-table table{width:100%;border-collapse:collapse}
.fde-attendance-table th,.fde-attendance-table td{text-align:left;padding:.7rem;border-bottom:1px solid #94a3b855;white-space:nowrap}
.fde-attendance-present,.fde-attendance-absent,.fde-attendance-pending{display:inline-block;padding:.22rem .65rem;border-radius:1rem;font-weight:600}
.fde-attendance-present{background:#dcfce7;color:#166534}
.fde-attendance-absent{background:#fee2e2;color:#991b1b}
.fde-attendance-pending{background:#fef3c7;color:#92400e}
.fde-attendance-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:.75rem;margin:1rem 0}
.fde-attendance-stat{display:grid;gap:.25rem;padding:1rem;border:1px solid;border-radius:12px}
.fde-attendance-stat strong{font-size:1.8rem;line-height:1.2}
.fde-stat-present{background:#dcfce7;color:#166534}
.fde-stat-absent,.fde-absent-dates{background:#fee2e2;color:#991b1b}
.fde-stat-pending{background:#fef3c7;color:#92400e}
.fde-absent-dates{padding:.75rem 1rem;border-radius:10px;margin:.75rem 0}
.fde-absent-dates p{margin:.35rem 0 0}
`;document.head.append(style);
let lastDay=istDate();
setInterval(()=>{const day=istDate();if(day!==lastDay){lastDay=day;if(activeRoot?.isConnected){if(month!==currentMonth())month=currentMonth();load(activeRoot)}}},60000);
