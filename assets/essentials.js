// Presentation only. Page indices, access policies and stored student records stay unchanged.
(()=>{
 const groups=[
  ["Home",["Dashboard","My Performance","Notification Center"]],
  ["Interview",["Interview prep","Interview Questions","Company Questions","Interview Experiences","Mock Interview Booking","AI Interview Simulator","Voice Interview","Interview Panel","AI Interview Room","Advanced Interview Practice","Interview Recorder","AI Interview Coach","Interview Reports"]],
  ["Roadmap",["Placement Roadmap","Company Roadmap","Career Roadmap","Learning Roadmap","22-week roadmap","Daily planner"]],
  ["Courses",["Courses","Study Materials","Certificates"]],
  ["Attendance",["Attendance","Attendance Calendar"]],
  ["Placement",["Placement Readiness","Placement Coach","Placement Readiness Estimate","AI Placement Prediction","Mock Placement Drive","Company Prep","Resume Builder","Placement Drives","Placement Calendar","Campus Registration","Campus Exams","Drive Rooms","Internships","Opportunity Finder","Application Tracker","Offer Tracker","Placement Trends","Placement Insights","Placement Journey"]],
  ["Practice",["DSA tracker","Daily Practice","LeetCode","GeeksforGeeks","Coding Profiles","Code Lab","Timed Coding Mock"]],
  ["Account",["Student Profile","Account Security","Account and Alerts","AI Settings","Settings"]]
 ];
 const icons={
  Home:"M3 10 12 3l9 7v11h-6v-7H9v7H3Z",
  Interview:"M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-6 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM7 9h10M7 13h6",
  Roadmap:"M6 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM9 5h8a3.5 3.5 0 0 1 0 7H7a3.5 3.5 0 0 0 0 7h8",
  Courses:"M2 5q5-2 10 1 5-3 10-1v15q-5-2-10 1-5-3-10-1ZM12 6v15",
  Attendance:"M3 5h18v16H3ZM7 3v4M17 3v4M3 10h18M8 15l3 3 5-5",
  Placement:"M3 7h18v14H3ZM8 7V3h8v4M3 12q9 4 18 0M12 13v3",
  Practice:"m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16",
  Account:"M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM3 21c0-9 18-9 18 0Z",
  More:"M4 6h16M4 12h16M4 18h16"
 };
 function icon(key){
  const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),path=document.createElementNS(ns,"path");
  for(const [name,value] of Object.entries({viewBox:"0 0 24 24",width:20,height:20,fill:"none",stroke:"currentColor","stroke-width":1.8,"stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"}))svg.setAttribute(name,value);
  path.setAttribute("d",icons[key]||icons.More);svg.append(path);return svg
 }
 const shortcuts=[["Home","Dashboard"],["Interview","Interview prep"],["Courses","Courses"],["Attendance","Attendance"],["Placement","Placement Drives"]];
 // Exclude retired shortcuts in both layouts without renumbering saved routes.
 const retired=new Set([
  "Adaptive Practice","Code Insights","Schema Designer","Progress Calendar","PDF Notebook",
  "Study Workshop","Practice Coach","Learning Journal","Achievement Showcase","Career Center","AI Study Room",
  "SQL Playground","Algorithm Lab","My Semester","Shared Notebook","Goals and Rewards","Leave and Attendance",
  "Staff Workspace","Grievances","Links"
 ]);
 const names=groups.flatMap(([,entries])=>entries);
 const panels=new Set(["Operations center","Course management and certificates","Suspicious activity alerts","Bulk student management","Admin audit history","Online users","Database export","Targeted announcements","Admin Report Center","Attendance records","Recruiter and faculty access","Live examination monitor","Drive rules and bulk interviews","Admin notification center"]);
 const key="fde.navigation.full";
 const compact=sessionStorage.getItem(key)!=="yes";
 document.documentElement.classList.toggle("fde-simple",compact);
 window.fdeMenu={groups,icon,shortcuts,names,panels,compact,visible:name=>typeof name==="string"&&!!name.trim()&&!/^(undefined|null)$/i.test(name.trim())
   &&!retired.has(name)&&(!compact||names.includes(name)),
  toggle(){
   if(compact)sessionStorage.setItem(key,"yes");else sessionStorage.removeItem(key);
   location.reload()
  }};
})();
