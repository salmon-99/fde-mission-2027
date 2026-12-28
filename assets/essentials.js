// Presentation only. Page indices, access policies and stored student records stay unchanged.
(()=>{
 const groups=[
  ["Home",["Dashboard","Placement Readiness","My Performance","Daily planner","Attendance","Notification Center"]],
  ["Learn",["Courses","Study Materials"]],
  ["Practice",["DSA tracker","Daily Practice","LeetCode","GeeksforGeeks","Coding Profiles","Code Lab","Timed Coding Mock","Campus Exams"]],
  ["Interviews",["AI Interview Simulator","Company Prep","Mock Interview Booking","Interview Reports"]],
  ["Careers",["Placement Roadmap","Resume Builder","Placement Drives","Internships","Application Tracker"]],
  ["Account",["Student Profile","Certificates","Account Security","Account and Alerts","AI Settings","Settings"]]
 ];
 const names=groups.flatMap(([,entries])=>entries);
 const panels=new Set(["Operations center","Course management and certificates","Suspicious activity alerts","Bulk student management","Admin audit history","Online users","Database export","Targeted announcements","Admin Report Center","Attendance records","Recruiter and faculty access","Live examination monitor","Drive rules and bulk interviews","Admin notification center"]);
 const key="fde.navigation.full";
 const compact=sessionStorage.getItem(key)!=="yes";
 document.documentElement.classList.toggle("fde-simple",compact);
 window.fdeMenu={groups,names,panels,compact,visible:name=>!compact||names.includes(name),
  toggle(){
   if(compact)sessionStorage.setItem(key,"yes");else sessionStorage.removeItem(key);
   location.reload()
  }};
})();
