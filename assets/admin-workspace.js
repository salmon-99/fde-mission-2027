(()=>{
 const side=document.querySelector(".au-sidebar"),toggle=side?.querySelector(".au-menu-toggle"),parent=document.getElementById("admin-content");
 if(!side||!toggle||!parent)return;
 const links=[...document.querySelectorAll(".au-nav a")];
 const routes={
  "admin-overview":{title:"Overview",selectors:[".metric-grid",".charts-grid"]},
  "admin-courses":{title:"Courses",selectors:["#placement-analytics"],target:"admin-courses"},
  "admin-timetable":{title:"Timetable",selectors:["#admin-timetable"]},
  "admin-attendance":{title:"Attendance",selectors:["#admin-attendance"]},
  "admin-class-register":{title:"Class register",selectors:["#placement-analytics"],target:"admin-attendance-tools"},
  "admin-users":{title:"Students",selectors:["#admin-users","#admin-invite"]},
  "admin-student-learning":{title:"Student details",selectors:["#admin-student-learning"]},
  "admin-progress":{title:"Learning progress",selectors:["#admin-progress"]},
  "admin-roadmaps":{title:"Roadmaps",selectors:["#admin-roadmaps","#shared-learning-settings"]},
  "admin-help-support":{title:"Help & support",selectors:["#admin-help-support"]},
  "admin-system-health":{title:"System health",selectors:["#admin-system-health"],target:"mission-health"}
 };
 const heading=document.createElement("div"),kicker=document.createElement("small"),title=document.createElement("h2");
 heading.className="admin-page-heading";kicker.textContent="ADMIN WORKSPACE";heading.append(kicker,title);parent.prepend(heading);
 let current="",opened=null;
 function route(){
  const hash=location.hash.slice(1);
  if(hash==="placement-analytics")return "admin-courses";
  if(hash==="admin-attendance-tools")return "admin-class-register";
  return routes[hash]?hash:"admin-overview"
 }
 function close(){side.classList.remove("is-open");toggle.setAttribute("aria-expanded","false")}
 toggle.onclick=()=>{const open=side.classList.toggle("is-open");toggle.setAttribute("aria-expanded",String(open))};
 function show(){
  const key=route(),r=routes[key];
  if(current!==key){current=key;opened=null;window.scrollTo({top:0,behavior:"auto"})}
  document.body.dataset.adminView=key;
  if(title.textContent!==r.title)title.textContent=r.title;
  for(const child of parent.children){
   if(child===heading)continue;
   child.classList.toggle("admin-page-hidden",!r.selectors.some(s=>child.matches(s)));
  }
  for(const link of links){
   const active=link.hash.slice(1)===(key==="admin-class-register"?"admin-attendance":key);
   if(active)link.setAttribute("aria-current","page");else link.removeAttribute("aria-current");
  }
  if(r.target){
   const target=document.getElementById(r.target);
   if(target&&target!==opened){target.open=true;opened=target}
  }
 }
 document.addEventListener("click",e=>{
  const a=e.target.closest("a[href^='#admin-']");
  if(!a)return;
  const key=a.hash.slice(1);if(!routes[key])return;
  e.preventDefault();close();
  if(location.hash!==a.hash)history.pushState(null,"",a.hash);show();
 });
 window.addEventListener("hashchange",show);window.addEventListener("popstate",show);
 new MutationObserver(changes=>{
  if(changes.some(m=>m.target===parent||[...m.addedNodes].some(n=>n.nodeType===1&&(n.matches?.("#admin-courses,#admin-attendance-tools")||n.querySelector?.("#admin-courses,#admin-attendance-tools")))))show()
 }).observe(parent,{childList:true,subtree:true});
 document.addEventListener("keydown",e=>{if(e.key==="Escape")close()});
 show();
})();
