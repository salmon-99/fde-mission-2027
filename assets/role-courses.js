// Supplemental self-study courses for the roles in the course workspace.
const plans={
 "Core roles":null,
 "Software engineering":{
  steps:["Map the core concepts and syntax of {s0}; build a small example.","Practice {s1} with a working application and document the trade-offs.","Implement a service using {s2} and validate normal and error cases.","Apply {s3} to improve maintainability and test the change.","Review {s4}, profile the implementation and prepare a technical walkthrough."],
  project:"Build a tested service or application, document its API and explain your design decisions.",
  quiz:"What is the strongest way to verify an implementation?",correct:"Run relevant tests and inspect the results",wrong:["Rely only on the file name","Skip edge cases"]},
 "Web and mobile":{
  steps:["Set up a small application and explore the fundamentals of {s0}.","Build a responsive screen using {s1} and check accessibility.","Connect a data flow with {s2}, including loading and failure states.","Use {s3} to manage interaction across screens.","Test a complete user journey with {s4} and review performance."],
  project:"Build a multi-screen application with accessible navigation, data loading and tests.",
  quiz:"How should a screen handle a failed network request?",correct:"Show a clear error and allow a safe retry",wrong:["Hide the failure from the user","Retry indefinitely without feedback"]},
 "AI and data":{
  steps:["Explore {s0} using a small reproducible dataset or experiment.","Prepare and validate inputs for a {s1} workflow.","Build a baseline using {s2} and record the assumptions.","Evaluate results with {s3} using an appropriate held-out sample.","Use {s4} to monitor quality and document limitations."],
  project:"Create a reproducible analysis or model prototype with an evaluation set, clear metrics and a limitations report.",
  quiz:"Which approach helps detect data leakage?",correct:"Separate evaluation data before fitting preprocessing",wrong:["Fit preprocessing on the full dataset first","Evaluate only on training examples"]},
 "Cloud and operations":{
  steps:["Set up a safe practice environment for {s0}.","Configure a repeatable workflow using {s1}.","Apply {s2} to secure and deploy a sample service.","Monitor the service with {s3} and investigate a simulated failure.","Practice recovery using {s4} and write a short incident review."],
  project:"Deploy a sample service in a test environment with monitoring, a rollback plan and a recovery exercise.",
  quiz:"What should a deployment rollback plan include?",correct:"A tested previous version and verification steps",wrong:["Only the deployment date","Deleting all logs before rollback"]},
 "Quality and security":{
  steps:["Identify risks and define a baseline for {s0}.","Design repeatable checks using {s1}.","Use {s2} to investigate a controlled test scenario.","Document evidence and prioritize findings with {s3}.","Verify fixes using {s4} and write a regression plan."],
  project:"Review a sample application in a permitted test environment, document findings and verify fixes.",
  quiz:"What makes a finding reproducible?",correct:"Clear steps, expected behavior and observed evidence",wrong:["A severity label alone","An unverified assumption"]},
 "Design and product":{
  steps:["Define a user problem and constraints through {s0}.","Gather evidence with {s1} and summarize key findings.","Create a proposal or prototype using {s2}.","Evaluate trade-offs and priorities with {s3}.","Measure outcomes using {s4} and present an iteration plan."],
  project:"Develop a product proposal or prototype, validate it with a small review and document decisions.",
  quiz:"How should a proposed product change be evaluated?",correct:"Compare outcomes against a defined user or business goal",wrong:["Choose only the most colorful option","Ignore feedback and constraints"]},
 "Career and leadership":{
  steps:["Establish a baseline for {s0} using a realistic scenario.","Practice {s1} and document your approach.","Work through a team or stakeholder scenario using {s2}.","Review evidence and trade-offs with {s3}.","Present a portfolio example involving {s4} and reflect on improvements."],
  project:"Prepare a case study describing the situation, your decisions, measurable outcomes and lessons learned.",
  quiz:"What makes a strong case-study answer?",correct:"A clear situation, personal actions and an outcome",wrong:["A list of unrelated buzzwords","A claim with no supporting example"]}
};
function slug(s){return s.toLowerCase().replaceAll("+","plus").replaceAll("#","sharp").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}
export function roleCourses(){
 return (window.FDECareerRoles?.roles||[]).map(r=>{
  const group=r.group==="Core roles"?(r.name==="Forward Deployed Engineer"?"Career and leadership":r.name==="Frontend Developer"?"Web and mobile":"Software engineering"):r.group;
  const plan=plans[group]||plans["Software engineering"],skills=[...r.skills,"Communication","Problem Solving","Testing","Project Review"].slice(0,5);
  const fill=s=>s.replace(/\{s(\d)\}/g,(_,i)=>skills[Number(i)]);
  return {id:"role-"+slug(r.name),title:r.name+" Course",track:4,level:"All levels",prereq:"Basic familiarity with "+skills[0]+" is helpful.",
   channel:"YouTube lesson search",video:"",units:plan.steps.map(fill),project:r.name+" project · "+plan.project,
   question:plan.quiz,correct:plan.correct,answers:[plan.correct,...plan.wrong]};
 });
}
