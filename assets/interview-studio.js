// FDE Interview Studio — browser-local practice for the signed-in account.
export function interviewStudio(root,{account,generateLocal}) {
  if(!account||!root.isConnected)return;
  const key="fde.interview.questions.v1."+account;
  const reportKey="fde.interview.reports.v1."+account;
  let history=[];try{const a=JSON.parse(localStorage.getItem(reportKey)||"[]");if(Array.isArray(a))history=a.filter(r=>Array.isArray(r.answers))}catch{}
  function saveReport(){
    const entry={...report,date:new Date().toISOString(),id:Date.now().toString(36)+Math.random().toString(36).slice(2)};
    history=[entry,...history].slice(0,50);
    try{localStorage.setItem(reportKey,JSON.stringify(history));return true}catch{return false}
  }
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
  const btn=(text,fn,primary=false)=>{const b=el("button",text,primary?"nis-primary":"nis-button");b.type="button";b.onclick=fn;return b};
  const field=(parent,label,type="input",values=[])=>{const l=el("label",label),n=el(type);values.forEach(v=>n.append(el("option",v)));l.append(n);parent.append(l);return n};
  const shell=el("section",null,"nis"), head=el("div",null,"nis-head");
  head.append(el("small","INTERVIEW STUDIO"),el("h2","Interview Practice"),
    el("p","Practice role-based questions, add your own Q&A and review your performance."));
  const tabs=el("nav",null,"nis-tabs"),body=el("div",null,"nis-body"),notice=el("p","","nis-notice");
  notice.setAttribute("role","status");
  const bar=el("header",null,"nis-top"),brand=el("div",null,"nis-brand"),brandText=el("div");
  brandText.append(el("strong","Interview Studio"),el("small","FDE MISSION 2027"));
  brand.append(el("span","✦","nis-logo"),brandText);
  const status=el("span","Setup ready","nis-status");
  const resetSession=btn("Reset session",()=>{
    if((run||report)&&!confirm("Clear this session and report? Saved questions will remain."))return;
    run=null;report=null;go("Interview Setup");
  });
  const addTop=btn("＋ Add question",()=>openQuestionDialog(),true);addTop.setAttribute("aria-label","Add your own question");
  const barActions=el("div",null,"nis-bar-actions");barActions.append(status,addTop,resetSession);bar.append(brand,barActions);
  const layout=el("div",null,"nis-layout"),side=el("aside",null,"nis-side"),main=el("main",null,"nis-main");
  side.append(tabs);main.append(head,body,notice);layout.append(side,main);shell.append(bar,layout);root.append(shell);
  let view="Interview Setup",run=null,report=null,stream=null,recorder=null,clip="",speech=null,disposed=false,request=0;
  let questions=[];try{const a=JSON.parse(localStorage.getItem(key)||"[]");if(Array.isArray(a))questions=a.filter(q=>typeof q.question==="string")}catch{}
  const persist=()=>{try{localStorage.setItem(key,JSON.stringify(questions));return true}catch{notice.textContent="Browser storage is unavailable.";return false}};
  const bank={
    "Forward Deployed Engineer":[["How would you discover a customer's main workflow problem?","Stakeholders, requirements, questions, success metrics"],["Design a reliable customer API integration.","Authentication, retries, idempotency, monitoring"],["How would you debug a production incident?","Logs, metrics, reproduction, mitigation"],["How would you evaluate a RAG assistant?","Retrieval, groundedness, test set"],["Describe a difficult stakeholder trade-off.","Context, options, decision, outcome"]],
    "Java Developer":[["Explain dependency injection in Spring Boot.","Constructor injection, dependencies, testability"],["How would you design a REST endpoint?","Resources, validation, status codes"],["How would you diagnose a slow SQL query?","Execution plan, indexes, measurement"],["How do Java collections differ?","List, set, map, ordering"],["How would you test a service?","Unit tests, integration tests, mocks"]],
    "Frontend Developer":[["How would you manage state in React?","Component state, context, lifting state"],["How do you make a form accessible?","Labels, keyboard, errors"],["How would you improve page performance?","Measure, lazy loading, bundle size"],["When would you use grid or flexbox?","Dimensions, layout"],["How do you handle API errors?","Loading, retry, error state"]]
  };
  // Each role has a tailored prompt plus four practice prompts from its discipline.
  const roleGroups={
    "Software engineering":[
      ["Full Stack Developer","How would you connect a React frontend to a secure API?","API contracts, authentication, error handling, testing"],
      ["Backend Developer","How would you make a background job safe to retry?","Idempotency, queues, retry limits, monitoring"],
      ["Python Developer","How would you package and test a Python service?","Virtual environments, dependencies, pytest, CI"],
      ["JavaScript Developer","Explain how asynchronous JavaScript handles errors.","Promises, async await, try catch, rejection"],
      ["TypeScript Developer","How would you model a discriminated union for API responses?","Union types, discriminant, narrowing, exhaustive checks"],
      ["C++ Developer","How do smart pointers help manage object lifetimes?","RAII, unique pointer, shared pointer, ownership"],
      ["C Developer","How would you prevent a buffer overrun in application code?","Bounds checking, allocation size, validation, testing"],
      ["Go Developer","How would you cancel a worker when a request ends?","Context, cancellation, goroutines, cleanup"],
      ["Rust Developer","Explain ownership and borrowing in a Rust service.","Lifetimes, references, ownership, compiler checks"]
    ],
    "Web and mobile":[
      ["React Developer","How would you diagnose unnecessary React renders?","Profiler, state boundaries, memoization, measurement"],
      ["Angular Developer","How would you manage shared data using Angular services?","Dependency injection, observables, lifecycle, testing"],
      ["Next.js Developer","When would you choose server rendering for a Next.js page?","Rendering, caching, freshness, performance"],
      ["Android Developer","How would you preserve state across an Android configuration change?","ViewModel, saved state, lifecycle, testing"],
      ["iOS Developer","How would you manage asynchronous work in a SwiftUI view?","Tasks, cancellation, state, main actor"],
      ["Flutter Developer","How would you structure state for a multi-screen Flutter app?","Widgets, state management, navigation, testing"]
    ],
    "AI and data":[
      ["AI Engineer","How would you evaluate an AI feature before release?","Evaluation set, quality metrics, latency, monitoring"],
      ["Machine Learning Engineer","How would you detect model drift in production?","Baseline, data distribution, metrics, retraining"],
      ["Deep Learning Engineer","How would you diagnose overfitting in a neural network?","Validation loss, regularization, augmentation, early stopping"],
      ["NLP Engineer","How would you evaluate a text classification model?","Precision, recall, F1, error analysis"],
      ["Computer Vision Engineer","How would you evaluate an object detector?","Intersection over union, precision, recall, test set"],
      ["LLM Engineer","How would you reduce unsupported answers in an LLM application?","Retrieval, grounding, evaluation, abstention"],
      ["RAG Engineer","How would you test whether retrieval finds the right documents?","Recall, labeled queries, ranking, chunks"],
      ["Data Scientist","How would you design an experiment to test a hypothesis?","Control group, sample size, metrics, uncertainty"],
      ["Data Analyst","How would you validate a dashboard metric?","Definitions, source checks, aggregation, reconciliation"],
      ["Data Engineer","How would you build a reliable incremental data pipeline?","Watermarks, deduplication, retries, data quality"],
      ["Business Intelligence Analyst","How would you model sales data for reporting?","Facts, dimensions, measures, refresh schedule"]
    ],
    "Cloud and operations":[
      ["DevOps Engineer","How would you design a safe deployment pipeline?","Build, tests, approval, rollback, monitoring"],
      ["Cloud Engineer","How would you design a resilient cloud application?","Availability zones, scaling, backups, monitoring"],
      ["Site Reliability Engineer","How would you respond to an availability incident?","SLO, alerting, mitigation, postmortem"],
      ["Platform Engineer","How would you give teams a secure deployment platform?","Self service, templates, access controls, observability"],
      ["Cloud Security Engineer","How would you review cloud identity permissions?","Least privilege, roles, audit, remediation"]
    ],
    "Quality and security":[
      ["QA Engineer","How would you prioritize tests for a new checkout flow?","Risk, happy path, edge cases, regression"],
      ["Test Automation Engineer","How would you reduce flaky browser tests?","Isolation, explicit waits, stable selectors, diagnostics"],
      ["Performance Engineer","How would you investigate rising API latency?","Load tests, percentiles, profiling, bottlenecks"],
      ["Application Security Engineer","How would you review an API for authorization flaws?","Access checks, ownership, tests, remediation"],
      ["Security Analyst","How would you triage a suspicious security alert?","Evidence, scope, escalation, containment"]
    ],
    "Design and product":[
      ["UI Designer","How would you design a consistent component library?","Tokens, components, states, accessibility"],
      ["UX Designer","How would you validate a new onboarding flow?","Research, usability testing, findings, iteration"],
      ["Product Designer","How would you balance user needs and engineering constraints?","Research, tradeoffs, prototypes, measurement"],
      ["Product Manager","How would you prioritize competing feature requests?","Impact, effort, risk, strategy"],
      ["Business Analyst","How would you turn stakeholder needs into requirements?","Discovery, scope, acceptance criteria, validation"],
      ["Project Manager","How would you manage a slipping delivery schedule?","Dependencies, risks, communication, recovery plan"]
    ],
    "Career and leadership":[
      ["Placement Aptitude","What is the percentage increase from 80 to 100?","25 percent; difference divided by original value"],
      ["Communication Practice","Explain one of your projects in 60 seconds.","Problem, contribution, approach, outcome"],
      ["Software Architect","How would you select an architecture for a growing product?","Constraints, tradeoffs, scalability, evolution"],
      ["Engineering Manager","How would you support a team facing delivery problems?","Listen, blockers, priorities, coaching"],
      ["Solutions Architect","How would you propose a customer integration architecture?","Requirements, interfaces, security, tradeoffs"],
      ["Technical Support Engineer","How would you diagnose a customer-reported outage?","Reproduction, logs, scope, communication"],
      ["HR Interview","How would you describe a time you resolved a disagreement?","Situation, action, result, reflection"],
      ["Fresher / Graduate","How would you explain a project you built?","Goal, contribution, challenges, result"]
    ]
  };
  bank["Java Developer"]=[
    ["How would you design a secure order API for an e-commerce app?","Validation, authentication, transactions, error handling"],
    ["How would you enforce student and admin permissions in a placement portal?","Role checks, backend authorization, tests"],
    ...bank["Java Developer"]
  ];
  const discipline={
    "Software engineering":[["How would you test a feature before release?","Unit tests, integration tests, edge cases"],["How do you investigate a production bug?","Reproduce, logs, isolate, verify"],["How would you design a maintainable API?","Contracts, validation, errors, versioning"],["Describe a technical tradeoff you made.","Options, constraints, decision, outcome"]],
    "Web and mobile":[["How would you make an interface accessible?","Keyboard, labels, contrast, testing"],["How would you handle a failed network request?","Error state, retry, user feedback"],["How would you improve application performance?","Measure, profiling, loading, optimization"],["How would you test a user flow?","Components, integration, end to end"]],
    "AI and data":[["How would you check data quality?","Missing values, duplicates, validation"],["How would you prevent data leakage?","Train test split, preprocessing, validation"],["How would you communicate an uncertain result?","Assumptions, metrics, limitations"],["How would you monitor a data or model pipeline?","Quality checks, drift, alerts"]],
    "Cloud and operations":[["How would you monitor a production service?","Metrics, logs, tracing, alerts"],["How would you plan a rollback?","Previous version, verification, recovery"],["How would you protect service credentials?","Secrets manager, least privilege, rotation"],["How would you test disaster recovery?","Backups, restore, recovery objectives"]],
    "Quality and security":[["How would you prioritize a reported defect?","Impact, likelihood, severity, reproduction"],["How would you document your findings?","Evidence, steps, expected result, remediation"],["How would you verify a fix?","Regression, test cases, evidence"],["How would you communicate a critical issue?","Risk, scope, escalation, next steps"]],
    "Design and product":[["How would you identify a user's main problem?","Research, interviews, evidence, needs"],["How would you measure success?","Baseline, metrics, outcomes"],["How would you handle conflicting priorities?","Stakeholders, impact, tradeoffs"],["Describe a decision that changed after feedback.","Evidence, decision, iteration, result"]],
    "Career and leadership":[["Describe a difficult project and your contribution.","Situation, task, action, result"],["How do you prioritize competing tasks?","Impact, urgency, effort, communication"],["Tell me about a mistake you learned from.","Ownership, correction, learning"],["How would you work with a cross-functional team?","Communication, alignment, feedback"]]
  };
  for(const [group,roles] of Object.entries(roleGroups)){
    for(const [roleName,question,hint] of roles)bank[roleName]=[[question,hint],...discipline[group]];
  }

  const projectQuestions={
   "Full Stack Developer":[["How would you connect a React cart to a Spring Boot order API?","API contract, state, validation, failure handling"],["How would you test a placement portal's role permissions?","Authorization, student and admin cases, integration tests"]],
   "NLP Engineer":[["How would you split a sentiment dataset to avoid leakage?","Holdout split, deduplication, training-only preprocessing"],["How would you inspect sentiment classification errors?","Confusion matrix, class metrics, examples"]],
   "Computer Vision Engineer":[["How would you prepare and split an image classification dataset?","Labels, train validation test, leakage, augmentation"],["How would you assess a CNN on a held-out test set?","Accuracy, per-class metrics, error analysis"]],
   "Placement Aptitude":[["A price rises 20% then falls 20%. What is the net change?","1.2 × 0.8 = 0.96, a 4 percent decrease"],["Two workers finish a task in 6 and 12 days. How long together?","Combined rate 1/6 + 1/12 = 1/4, so 4 days"]],
   "Communication Practice":[["Describe a project challenge using STAR.","Situation, task, action, result"],["Explain an API to a nontechnical stakeholder.","Plain language, example, check understanding"]]
  };
  for(const [role,qs] of Object.entries(projectQuestions))bank[role]=[...qs,...(bank[role]||discipline["Career and leadership"])];
  const setup=el("div",null,"nis-setup"), config=el("section",null,"nis-config"), grid=el("div",null,"nis-grid");
  config.append(el("h3","Session settings"),el("p","Choose your role and practice level."),grid);setup.append(config);
  const name=field(grid,"Candidate name");name.placeholder="Enter your name";name.maxLength=80;
  const nameKey="fde.interview.candidate.v1."+account;
  try{name.value=localStorage.getItem(nameKey)||""}catch{}
  function rememberName(){const value=name.value.trim();if(value)try{localStorage.setItem(nameKey,value)}catch{}}
  name.addEventListener("change",rememberName);
  const role=field(grid,"Target role","select");
  function addGroup(label,names){const group=el("optgroup");group.label=label;names.forEach(n=>group.append(el("option",n)));role.append(group)}
  addGroup("Core roles",["Forward Deployed Engineer","Java Developer","Frontend Developer"]);
  for(const [group,items] of Object.entries(roleGroups))addGroup(group,items.map(x=>x[0]));
  role.append(el("option","Other / custom role"));
  const customRole=field(grid,"Custom role name");customRole.placeholder="Enter your role";customRole.parentElement.hidden=true;
  role.onchange=()=>{customRole.parentElement.hidden=role.value!=="Other / custom role"};
  const roleName=()=>role.value==="Other / custom role"?customRole.value.trim():role.value;
  const level=field(grid,"Experience level","select",["Entry-Level","Mid-Level","Senior-Level"]);level.value="Mid-Level";
  const length=field(grid,"Interview length","select",["3","5"]);
  const include=field(config,"Include saved custom questions");include.type="checkbox";include.parentElement.className="nis-check";include.checked=true;
  const actions=el("div",null,"nis-actions");
  const start=btn("Start interview",()=>{
    if(!name.value.trim()){notice.textContent="Enter a candidate name.";name.focus();return}
    rememberName();
    if(run&&!confirm("Replace the active interview?"))return;
    const selectedRole=roleName();
    if(!selectedRole){notice.textContent="Enter your custom role name.";customRole.focus();return}
    const roleBank=bank[role.value]||[["Describe a project relevant to a "+selectedRole+".","Goals, contribution, approach, results"],...discipline["Career and leadership"]];
    const list=roleBank.slice(0,Number(length.value)).map(([question,hint])=>({question,hint}));
    if(include.checked)questions.forEach(q=>list.push({question:q.question,hint:q.hint||"",custom:true}));
    run={name:name.value.trim(),role:selectedRole,level:level.value,questions:list,answers:[],index:0,draft:""};
    report=null;go("Interview Room");
  },true);
  actions.append(start);config.append(actions);
  function openQuestionDialog(editIndex=-1){
    const dialog=el("dialog",null,"nis-dialog"),form=el("form");
    form.append(el("h3",editIndex>=0?"Edit question":"Add your own question"),el("p","Saved questions automatically appear in My Reports."));
    const q=field(form,"Interview question","textarea"),a=field(form,"Expected answer (optional)","textarea");
    q.required=true;q.maxLength=500;a.maxLength=1200;q.rows=3;a.rows=3;
    if(editIndex>=0&&questions[editIndex]){q.value=questions[editIndex].question;a.value=questions[editIndex].hint||""}
    const controls=el("div",null,"nis-actions"),close=btn("Cancel",()=>dialog.close()),submit=btn(editIndex>=0?"Update question":"Save question",()=>{
      if(!q.value.trim()){q.reportValidity();q.focus();return}
      const entry={...(editIndex>=0?questions[editIndex]:{id:Date.now().toString(36)+Math.random().toString(36).slice(2),topic:"Technical",level:level.value,role:roleName()||"Custom role"}),question:q.value.trim(),hint:a.value.trim()};
      if(editIndex>=0)questions[editIndex]=entry;else questions.unshift(entry);
      const saved=persist();dialog.close();if(view==="My Reports")draw();
      notice.textContent=saved?"Question saved to My Reports.":"Question saved for this session. Browser storage is unavailable.";
    },true);
    controls.append(close,submit);form.append(controls);form.onsubmit=e=>{e.preventDefault();submit.click()};
    dialog.append(form);shell.append(dialog);
    dialog.addEventListener("close",()=>{dialog.remove();addTop.focus()},{once:true});
    dialog.showModal();q.focus();
  }
  function stopMedia(){
    request++;if(recorder&&recorder.state==="recording")recorder.stop();
    if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;
    if(speech){try{speech.stop()}catch{}speech=null}
  }
  function clearClip(){if(clip)URL.revokeObjectURL(clip);clip=""}
  function go(dest){
    if(view!==dest){stopMedia();clearClip()}
    view=dest;notice.textContent="";draw();
  }
  function draw(){
    tabs.replaceChildren();body.replaceChildren();body.className="nis-body";status.textContent=report?"Report ready":run?"Interview active":"Setup ready";
    for(const [i,t] of ["Interview Setup","Interview Room","Performance Report","My Reports"].entries()){
      const b=btn(t,()=>{if(t==="Interview Room"&&!run){notice.textContent="Start an interview first.";return}
        if(t==="Performance Report"&&!report){notice.textContent="Finish an interview first.";return}go(t)});
      b.prepend(el("span",["☷","▣","▥","▤"][i],"nis-step"));b.classList.toggle("selected",view===t);b.setAttribute("aria-current",view===t?"page":"false");tabs.append(b);
    }
    if(view==="Interview Setup"){body.append(setup);return}
    if(view==="Interview Room"&&run){
      const q=run.questions[run.index];body.className="nis-body nis-room";
      body.append(el("p","Question "+(run.index+1)+" of "+run.questions.length+" · "+run.role,"nis-kicker"));
      const progress=el("progress");progress.max=run.questions.length;progress.value=run.index+1;body.append(progress,el("h3",q.question));
      const answer=field(body,"Your answer","textarea");answer.rows=7;answer.value=run.draft;answer.oninput=()=>{run.draft=answer.value};
      const roomActions=el("div",null,"nis-actions");
      const read=btn("Read aloud",()=>{if(!window.speechSynthesis){notice.textContent="Speech playback unavailable.";return}speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(q.question))});
      const voice=btn("Voice input",()=>{
        if(speech){try{speech.stop()}catch{}return}
        const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
        if(!SR){notice.textContent="Voice input is unavailable in this browser.";return}
        const r=new SR();speech=r;r.lang="en-US";r.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)answer.value+=(answer.value?" ":"")+e.results[i][0].transcript;run.draft=answer.value};
        r.onend=()=>{speech=null;voice.textContent="Voice input"};r.onerror=()=>{notice.textContent="Microphone unavailable."};
        try{r.start();voice.textContent="Stop voice input";notice.textContent="Your browser may send speech to its speech service."}catch{speech=null;notice.textContent="Voice input unavailable."}
      });
      const next=(skip)=>{
        const a=skip?"":answer.value.trim();if(!skip&&!a){notice.textContent="Enter an answer or skip.";return}
        const words=(a.toLowerCase().match(/[a-z0-9]+/g)||[]),keys=[...new Set((q.hint.toLowerCase().match(/[a-z0-9]+/g)||[]).filter(w=>w.length>3))];
        const matched=keys.filter(w=>words.includes(w));const coverage=keys.length?matched.length/keys.length:Math.min(words.length/45,1);
        const score=a?Math.round((coverage*7+Math.min(words.length/50,1)*3)*10)/10:0;
        run.answers.push({...q,answer:a,score,matched});run.index++;run.draft="";
        stopMedia();clearClip();
        if(run.index===run.questions.length){
          report=run;run=null;const saved=saveReport();go("Performance Report");
          notice.textContent=saved?"Interview questions and results saved to My Reports.":"Report is available in this session. Browser storage is unavailable.";
        }else draw();
      };
      roomActions.append(read,voice,btn("Skip",()=>next(true)),btn(run.index===run.questions.length-1?"Finish interview":"Save & continue",()=>next(false),true));body.append(roomActions);
      const camera=el("details",null,"nis-card");camera.append(el("summary","Optional camera practice"),el("p","Camera and recordings stay in this tab. No facial scoring is performed."));
      const preview=el("video");preview.autoplay=true;preview.muted=true;preview.playsInline=true;
      const playback=el("video");playback.controls=true;playback.playsInline=true;playback.hidden=true;
      const cam=el("div",null,"nis-actions");let recording=false;
      const enable=btn("Enable camera & microphone",async()=>{
        const token=++request;try{if(!navigator.mediaDevices?.getUserMedia)throw Error("Camera requires HTTPS or localhost.");
          const s=await navigator.mediaDevices.getUserMedia({video:true,audio:true});
          if(disposed||token!==request||!preview.isConnected){s.getTracks().forEach(t=>t.stop());return}
          stream=s;preview.srcObject=s;enable.disabled=true;record.disabled=!window.MediaRecorder;off.disabled=false;
        }catch(e){notice.textContent=e.message||"Camera permission denied."}
      });
      const off=btn("Turn off",()=>{stopMedia();preview.srcObject=null;enable.disabled=false;record.disabled=true;halt.disabled=true;off.disabled=true});
      const record=btn("Record answer",()=>{
        if(!stream||!window.MediaRecorder)return;
        try{clearClip();const chunks=[];recorder=new MediaRecorder(stream);const current=recorder;
          current.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
          current.onstop=()=>{recording=false;if(!playback.isConnected||!chunks.length)return;clip=URL.createObjectURL(new Blob(chunks,{type:current.mimeType}));playback.src=clip;playback.hidden=false};
          current.start();recording=true;record.disabled=true;halt.disabled=false;
        }catch(e){notice.textContent=e.message||"Recording unavailable."}
      });
      const halt=btn("Stop recording",()=>{if(recording&&recorder?.state==="recording")recorder.stop();halt.disabled=true;record.disabled=!stream});
      off.disabled=record.disabled=halt.disabled=true;cam.append(enable,record,halt,off);camera.append(preview,cam,playback);body.append(camera);return;
    }
    if(view==="My Reports"){
      body.append(el("h3","My Reports"),el("p","Your questions and completed interview records are saved in this browser for your account."));
      const own=el("section",null,"nis-report-group"),given=el("section",null,"nis-report-group");
      own.append(el("h3","My added questions"),el("p","Questions you saved in Interview Setup appear here automatically."));
      if(!questions.length)own.append(el("p","No saved questions yet."));
      questions.forEach((q,i)=>{
        const card=el("article",null,"nis-card");
        card.append(el("strong","Q"+(i+1)+" · "+q.question),el("p","Expected answer: "+(q.hint||"Not provided")));
        const row=el("div",null,"nis-actions");row.append(btn("Edit question",()=>openQuestionDialog(i)),btn("Remove question",()=>{
          if(!confirm("Remove this saved question? Completed interview reports will remain."))return;
          questions.splice(i,1);const saved=persist();draw();notice.textContent=saved?"Question removed.":"Removed for this session. Browser storage is unavailable.";
        }));card.append(row);own.append(card);
      });
      given.append(el("h3","Questions given in interviews"),el("p","Completed sessions are listed separately from your question library."));
      if(!history.length)given.append(el("p","Finish an interview to see its questions and results here."));
      history.forEach((r,i)=>{
        const card=el("details",null,"nis-card"),date=new Date(r.date);
        card.append(el("summary",(Number.isNaN(date.getTime())?"Session":date.toLocaleDateString())+" · "+(r.role||"Interview")+" · "+r.answers.length+" questions"));
        r.answers.forEach((a,n)=>card.append(el("h4","Q"+(n+1)+" · "+a.question),
          el("p",a.custom?"Source: My added question":"Source: Interview question bank"),
          el("p","Your answer: "+(a.answer||"Skipped")),el("p","Score: "+a.score+"/10")));
        card.append(btn("Open performance report",()=>{report=r;go("Performance Report")}));given.append(card);
      });
      body.append(own,given);return;
    }
    if(view==="Performance Report"&&report){
      const avg=report.answers.reduce((s,a)=>s+a.score,0)/report.answers.length;
      const banner=el("div",null,"nis-report");banner.append(el("small","INTERVIEW COMPLETED"),el("h3",report.name+"'s Performance Report"),
        el("p",report.level+" · "+report.role+" · "+report.answers.length+" questions"),el("strong",avg.toFixed(1)+" / 10"));body.append(banner);
      body.append(el("h3","Question-by-question breakdown"),el("p","Scores are a keyword and answer-length checklist for practice only."));
      report.answers.forEach((a,i)=>{const card=el("details",null,"nis-card");card.append(el("summary","Q"+(i+1)+" · "+a.question+" · "+a.score+"/10"),
        el("p","Your answer: "+(a.answer||"Skipped")),el("p","Ideal answer: "+(a.hint||"Not provided")),
        el("p",a.matched.length?"Matched terms: "+a.matched.join(", "):"Review relevant details and concrete examples."));body.append(card)});
      const row=el("div",null,"nis-actions");row.append(btn("New interview",()=>go("Interview Setup"),true),btn("My Reports",()=>go("My Reports")),btn("Download report",()=>{
        const text=[report.name+" · "+report.role,"Average "+avg.toFixed(1)+"/10",...report.answers.map((a,i)=>"Q"+(i+1)+": "+a.question+"\nAnswer: "+(a.answer||"Skipped")+"\nIdeal: "+(a.hint||"Not provided")+"\nScore: "+a.score+"/10")].join("\n\n");
        const url=URL.createObjectURL(new Blob([text],{type:"text/plain"})),a=el("a");a.href=url;a.download="interview-report.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
      }));body.append(row);
    }
  }
  draw();
  const observer=new MutationObserver(()=>{if(!shell.isConnected){disposed=true;stopMedia();clearClip();window.speechSynthesis?.cancel();observer.disconnect()}});
  observer.observe(document.body,{childList:true,subtree:true});
}
