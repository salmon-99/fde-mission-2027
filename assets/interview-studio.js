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
  const setup=el("div",null,"nis-setup"), config=el("section",null,"nis-config"), grid=el("div",null,"nis-grid");
  config.append(el("h3","Session settings"),el("p","Choose your role and practice level."),grid);setup.append(config);
  const name=field(grid,"Candidate name");name.placeholder="Enter your name";name.maxLength=80;
  const nameKey="fde.interview.candidate.v1."+account;
  try{name.value=localStorage.getItem(nameKey)||""}catch{}
  function rememberName(){const value=name.value.trim();if(value)try{localStorage.setItem(nameKey,value)}catch{}}
  name.addEventListener("change",rememberName);
  const role=field(grid,"Target role","select",Object.keys(bank));
  const level=field(grid,"Experience level","select",["Entry-Level","Mid-Level","Senior-Level"]);level.value="Mid-Level";
  const length=field(grid,"Interview length","select",["3","5"]);
  const include=field(config,"Include saved custom questions");include.type="checkbox";include.parentElement.className="nis-check";include.checked=true;
  const actions=el("div",null,"nis-actions");
  const start=btn("Start interview",()=>{
    if(!name.value.trim()){notice.textContent="Enter a candidate name.";name.focus();return}
    rememberName();
    if(run&&!confirm("Replace the active interview?"))return;
    const list=bank[role.value].slice(0,Number(length.value)).map(([question,hint])=>({question,hint}));
    if(include.checked)questions.forEach(q=>list.push({question:q.question,hint:q.hint||"",custom:true}));
    run={name:name.value.trim(),role:role.value,level:level.value,questions:list,answers:[],index:0,draft:""};
    report=null;go("Interview Room");
  },true);
  actions.append(start);config.append(actions);
  const editor=el("div",null,"nis-editor"),editorTitle=el("h3","Add your own questions");
  editor.append(editorTitle,el("p","Save your own questions and answer outlines for future sessions."));
  const question=field(editor,"Interview question","textarea"),hint=field(editor,"Expected answer (optional)","textarea");
  question.rows=2;hint.rows=2;let editing=-1;
  const list=el("div",null,"nis-list");
  const reset=()=>{editing=-1;question.value="";hint.value="";save.textContent="Save question";cancel.hidden=true};
  const save=btn("Save question",()=>{
    if(!question.value.trim()){notice.textContent="Enter a question.";return}
    const q={id:editing>=0?questions[editing].id:Date.now().toString(36)+Math.random().toString(36).slice(2),question:question.value.trim(),hint:hint.value.trim(),topic:"Technical",level:level.value,role:role.value};
    if(editing>=0)questions[editing]=q;else questions.unshift(q);
    const saved=persist();reset();drawList();notice.textContent=saved?"Question saved and added to My Reports.":"Browser storage is unavailable.";
  },true);
  const cancel=btn("Cancel edit",reset);cancel.hidden=true;
  const ai=btn("Generate with Ollama",async()=>{
    ai.disabled=true;notice.textContent="Generating question…";
    try{const q=await generateLocal("Write exactly one "+level.value+" interview question for "+role.value+". Return only the question.",notice);
      if(q){question.value=q.trim();notice.textContent="Review the generated question before saving."}
    }catch(e){notice.textContent=e.message||"Ollama is unavailable."}finally{ai.disabled=false}
  });
  const sample=btn("Add sample question",()=>{question.value="How would you troubleshoot a slow API?";hint.value="Logs, metrics, tracing, database queries, verification";question.focus()});
  const editActions=el("div",null,"nis-actions");editActions.append(save,cancel,ai,sample);editor.append(editActions,list);setup.append(editor);
  function openQuestionDialog(){
    const dialog=el("dialog",null,"nis-dialog"),form=el("form");
    form.append(el("h3","Add your own question"),el("p","Saved questions automatically appear in My Reports."));
    const q=field(form,"Interview question","textarea"),a=field(form,"Expected answer (optional)","textarea");
    q.required=true;q.maxLength=500;a.maxLength=1200;q.rows=3;a.rows=3;
    const controls=el("div",null,"nis-actions"),close=btn("Cancel",()=>dialog.close()),submit=btn("Save question",()=>{
      if(!q.value.trim()){q.reportValidity();q.focus();return}
      questions.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2),question:q.value.trim(),hint:a.value.trim(),topic:"Technical",level:level.value,role:role.value});
      const saved=persist();reset();dialog.close();if(view==="My Reports")draw();else drawList();
      notice.textContent=saved?"Question added to My Reports.":"Question added for this session. Browser storage is unavailable.";
    },true);
    controls.append(close,submit);form.append(controls);form.onsubmit=e=>{e.preventDefault();submit.click()};
    dialog.append(form);shell.append(dialog);
    dialog.addEventListener("close",()=>{dialog.remove();addTop.focus()},{once:true});
    dialog.showModal();q.focus();
  }
  function drawList(){
    list.replaceChildren(el("h4","Saved questions ("+questions.length+")"));
    if(!questions.length)list.append(el("p","No custom questions saved yet."));
    questions.forEach((q,i)=>{const card=el("article",null,"nis-card");card.append(el("strong",q.question),el("p",q.hint||"No expected answer"));
      const row=el("div",null,"nis-actions");row.append(btn("Edit",()=>{editing=i;question.value=q.question;hint.value=q.hint||"";save.textContent="Update question";cancel.hidden=false;question.focus()}),
        btn("Remove",()=>{if(!confirm("Remove this saved question?"))return;questions.splice(i,1);persist();reset();drawList()}));card.append(row);list.append(card)});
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
    if(view==="Interview Setup"){drawList();body.append(setup);return}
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
        const row=el("div",null,"nis-actions");row.append(btn("Remove question",()=>{
          if(!confirm("Remove this saved question? Completed interview reports will remain."))return;
          questions.splice(i,1);const saved=persist();reset();draw();notice.textContent=saved?"Question removed.":"Removed for this session. Browser storage is unavailable.";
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
