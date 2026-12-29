// Private, browser-local question library and opt-in webcam practice.
export function interviewStudio(root, {account, generateLocal, guidedOnly = false, hideGuided = false}) {
  if (!account || !root.isConnected) return;
  const key = "fde.interview.questions.v1." + account;
  const el = (tag, text, cls) => {
    const n = document.createElement(tag);
    if (text != null) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  };
  const button = (text, fn, primary = false) => {
    const b = el("button", text, primary ? "lab-primary" : "lab-button");
    b.type = "button"; b.onclick = fn; return b;
  };
  const panel = el("section", null, "interview-lab studio-extra");
  const heading = el("div", null, "lab-heading");
  heading.append(el("small", "INTERVIEW WORKSPACE"), el("h2", "Question & video studio"),
    el("p", "Create questions, generate one with Ollama, and practice on camera."));
  panel.append(heading);
  const status = el("p", "", "lab-status"); status.setAttribute("role", "status");
  const field = (parent, label, type = "input", values = []) => {
    const wrap = el("label", label), input = el(type);
    if (type === "select") values.forEach(v => input.append(el("option", v)));
    wrap.append(input); parent.append(wrap); return input;
  };
  const editor = el("div", null, "studio-block");
  editor.append(el("h3", "Question editor"));
  const row = el("div", null, "lab-grid"); editor.append(row);
  const topic = field(row, "Topic", "select", ["Technical", "Behavioral", "System design", "Customer discovery", "Aptitude"]);
  const level = field(row, "Difficulty", "select", ["Beginner", "Intermediate", "Advanced"]);
  const role = field(editor, "Target role or company"); role.placeholder = "e.g. Java developer";
  const question = field(editor, "Interview question", "textarea");
  question.placeholder = "Type a question or generate one with Ollama.";
  const hint = field(editor, "Expected answer or notes (optional)", "textarea");
  let editing = null, generating = false;
  function read() {
    try { const v = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(v) ? v : []; }
    catch { return []; }
  }
  function write(items) {
    try { localStorage.setItem(key, JSON.stringify(items)); return true; }
    catch { status.textContent = "Browser storage is unavailable."; return false; }
  }
  const list = el("div", null, "studio-list");
  const search = field(editor, "Search saved questions"); search.type = "search";
  const actions = el("div", null, "lab-actions");
  const generate = button("Generate one question", async () => {
    if (generating) return;
    generating = true; generate.disabled = true;
    const previous = question.value;
    try {
      const result = await generateLocal("Write exactly one " + level.value + " " + topic.value +
        " interview question for " + (role.value.trim() || "a software engineer") +
        ". Return only the question, with no answer or introduction.", status);
      if (!panel.isConnected) return;
      if (question.value !== previous) { status.textContent = "Your draft changed. Generate again when ready."; return; }
      question.value = result.trim();
      status.textContent = "Question generated. Review it before saving.";
    } catch (e) { status.textContent = e.message || "Start Ollama and check AI Settings."; }
    finally { generating = false; generate.disabled = false; }
  }, true);
  const reset = () => { editing = null; question.value = ""; hint.value = ""; save.textContent = "Save question"; };
  const save = button("Save question", () => {
    const q = question.value.trim();
    if (!q) { status.textContent = "Enter an interview question first."; question.focus(); return; }
    const items = read();
    const item = {id: editing || (Date.now().toString(36) + Math.random().toString(36).slice(2)),
      question: q, topic: topic.value, level: level.value, role: role.value.trim(), hint: hint.value.trim()};
    const i = items.findIndex(x => x.id === editing);
    if (i < 0) items.unshift(item); else items[i] = item;
    if (write(items)) { reset(); renderList(); status.textContent = "Question saved in this browser."; }
  }, true);
  actions.append(generate, save, button("Clear draft", reset));
  editor.append(actions, list);
  function renderList() {
    list.replaceChildren();
    const query = search.value.trim().toLowerCase();
    const items = read().filter(x => [x.question, x.topic, x.level, x.role].join(" ").toLowerCase().includes(query));
    list.append(el("h3", "Saved questions (" + items.length + ")"));
    if (!items.length) list.append(el("p", "No matching questions yet."));
    items.forEach(item => {
      const box = el("details", null, "lab-report");
      box.append(el("summary", item.question), el("p", item.topic + " · " + item.level + (item.role ? " · " + item.role : "")));
      if (item.hint) box.append(el("p", item.hint));
      const row = el("div", null, "lab-actions");
      row.append(button("Edit", () => {
        editing = item.id; question.value = item.question; hint.value = item.hint || "";
        topic.value = item.topic; level.value = item.level; role.value = item.role || "";
        save.textContent = "Update question"; question.focus();
      }), button("Practice", () => { prompt.value = item.question; answer.value = ""; cameraBox.scrollIntoView({behavior:"smooth", block:"start"}); }),
      button("Delete", () => {
        if (!confirm("Delete this saved question?")) return;
        if (write(read().filter(x => x.id !== item.id))) { if (editing === item.id) reset(); renderList(); status.textContent = "Question deleted."; }
      }));
      box.append(row); list.append(box);
    });
  }
  search.oninput = renderList;
  const cameraBox = el("div", null, "studio-block");
  cameraBox.append(el("h3", "Live video interview practice"),
    el("p", "Enable your webcam to see yourself while answering. Video and audio stay in this tab. AI feedback uses your transcript only."));
  const video = el("video"); video.autoplay = true; video.muted = true; video.playsInline = true;
  video.className = "studio-video"; video.setAttribute("aria-label", "Live camera preview");
  const playback = el("video"); playback.controls = true; playback.playsInline = true;
  playback.className = "studio-video"; playback.hidden = true;
  const prompt = field(cameraBox, "Practice question", "textarea"); prompt.value = "Tell me about a project you built and the challenges you solved.";
  const answer = field(cameraBox, "Your answer or transcript", "textarea");
  answer.placeholder = "Type your answer or transcript for feedback.";
  const cameraStatus = el("p", "", "lab-status"); cameraStatus.setAttribute("role", "status");
  const feedback = el("p", "", "lab-status"); feedback.setAttribute("role", "status");
  let stream = null, recorder = null, url = "", request = 0, disposed = false;
  function clearPlayback() {
    playback.pause(); playback.removeAttribute("src"); playback.hidden = true;
    if (url) URL.revokeObjectURL(url); url = "";
  }
  function stopCamera() {
    request++;
    if (recorder && recorder.state === "recording") recorder.stop();
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null; video.srcObject = null;
    enable.disabled = false; disable.disabled = true; record.disabled = true; stop.disabled = true;
  }
  const enable = button("Enable camera & microphone", async () => {
    const token = ++request; enable.disabled = true;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw Error("Camera access requires HTTPS or localhost.");
      const s = await navigator.mediaDevices.getUserMedia({video:true, audio:true});
      if (token !== request || disposed || !panel.isConnected) { s.getTracks().forEach(t => t.stop()); return; }
      stream = s; video.srcObject = s; disable.disabled = false;
      record.disabled = !window.MediaRecorder; cameraStatus.textContent = "Camera preview is live.";
    } catch (e) { enable.disabled = false; cameraStatus.textContent = e.message || "Camera permission denied."; }
  }, true);
  const disable = button("Turn off camera", () => { stopCamera(); cameraStatus.textContent = "Camera and microphone off."; });
  const record = button("Record answer", () => {
    if (!stream || !window.MediaRecorder) return;
    try {
      clearPlayback();
      const chunks = [], current = new MediaRecorder(stream);
      recorder = current;
      current.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      current.onstop = () => {
        if (disposed || !panel.isConnected || !chunks.length) return;
        url = URL.createObjectURL(new Blob(chunks, {type: current.mimeType}));
        playback.src = url; playback.hidden = false;
      };
      current.start(); record.disabled = true; stop.disabled = false;
      cameraStatus.textContent = "Recording locally. Stop recording when finished.";
    } catch (e) { cameraStatus.textContent = e.message || "Recording unavailable."; }
  });
  const stop = button("Stop recording", () => {
    if (recorder && recorder.state === "recording") recorder.stop();
    stop.disabled = true; record.disabled = !stream;
    cameraStatus.textContent = "Recording stopped. Preview it below.";
  });
  disable.disabled = record.disabled = stop.disabled = true;
  const ai = button("Review transcript with Ollama", async () => {
    if (!answer.value.trim() || !prompt.value.trim()) { feedback.textContent = "Enter the question and transcript first."; return; }
    ai.disabled = true;
    try {
      const result = await generateLocal("Review this interview answer for accuracy, clarity and structure. Give two actionable improvements. Do not infer personality or emotion. Question: " + prompt.value + "\nAnswer: " + answer.value, feedback);
      if (result && panel.isConnected) feedback.textContent = result;
    } catch (e) { feedback.textContent = e.message || "Ollama unavailable."; }
    finally { ai.disabled = false; }
  }, true);
  const camActions = el("div", null, "lab-actions"); camActions.append(enable, disable, record, stop);
  cameraBox.append(video, camActions, cameraStatus, playback, ai, feedback);
  panel.append(editor, status, cameraBox,
    el("p", "Questions are saved for this account in this browser. Video is never uploaded or saved by this studio."));
  // Guided practice uses the same private question library as the editor below.
  const guided = el("section", null, "interview-lab studio-block guided-studio");
  const guidedTitle = el("div", null, "lab-heading");
  guidedTitle.append(el("small","INTERVIEW STUDIO"), el("h2","Guided interview"),
    el("p","Set up a session, answer questions and review your performance."));
  guided.append(guidedTitle);
  const tabs = el("div", null, "lab-actions"), stage = el("div"), notice = el("p","","lab-status");
  notice.setAttribute("role","status");
  guided.append(tabs,stage,notice);
  let active = "Setup", run = null, result = null;
  const tabButtons = {};
  for (const name of ["Setup","Interview room","Performance report"]) {
    const b = button(name, () => { if(name==="Interview room"&&!run){notice.textContent="Start an interview first.";return}
      if(name==="Performance report"&&!result){notice.textContent="Finish an interview first.";return}
      active=name; renderGuided(); });
    tabButtons[name]=b; tabs.append(b);
  }
  const bank = {
    "Java Developer":[["Explain dependency injection in Spring Boot.","Constructor injection, dependencies, testability."],["How would you design a REST endpoint?","Resources, validation, status codes, error handling."],["How would you diagnose a slow SQL query?","Execution plan, indexes, joins, measurement."],["How do Java collections differ?","List, set, map, ordering and lookup."],["How would you test a service?","Unit tests, integration tests, mocks."]],
    "Frontend Developer":[["How would you manage state in React?","Component state, lifting state, context."],["How do you make a form accessible?","Labels, keyboard access, error messages."],["How would you improve page performance?","Measure, lazy loading, bundle size."],["When would you use grid or flexbox?","Two dimensions, one dimension."],["How do you handle API errors?","Loading, retry, error state."]],
    "Forward Deployed Engineer":[["How would you discover a customer's main workflow problem?","Stakeholders, questions, requirements, success metrics."],["Design a reliable API integration for a customer.","Authentication, retries, idempotency, monitoring."],["Describe how you would debug a production incident.","Logs, metrics, reproduction, mitigation."],["How would you evaluate a RAG assistant?","Retrieval, groundedness, test set, limitations."],["Describe a difficult stakeholder trade-off.","Context, options, decision, outcome."]]
  };
  const settings = el("div",null,"lab-grid");
  const candidate = field(settings,"Candidate name"); candidate.placeholder="Your name";
  const target = field(settings,"Target role","select",Object.keys(bank));
  const difficulty = field(settings,"Experience","select",["Entry-Level","Mid-Level","Senior-Level"]); difficulty.value="Mid-Level";
  const length = field(settings,"Number of bank questions","select",["3","5"]);
  const include = el("input");include.type="checkbox";
  const includeLabel=el("label","Include saved custom questions ");includeLabel.append(include);
  const setupPane=el("div");setupPane.append(settings,includeLabel);
  const start=button("Start interview",()=>{
    if(!candidate.value.trim()){notice.textContent="Enter your name first.";candidate.focus();return}
    if(run&&!confirm("Replace the active interview?"))return;
    const qs=bank[target.value].slice(0,Number(length.value)).map(([question,hint])=>({question,hint}));
    if(include.checked)read().forEach(q=>qs.push({question:q.question,hint:q.hint||""}));
    run={name:candidate.value.trim(),role:target.value,level:difficulty.value,questions:qs,index:0,answers:[]};
    result=null;active="Interview room";renderGuided();
  },true);
  const aiAdd=button("Generate one question with Ollama",async()=>{
    aiAdd.disabled=true;
    try{const q=await generateLocal("Write exactly one "+difficulty.value+" interview question for "+target.value+". Return only the question.",notice);
      if(q){question.value=q.trim();role.value=target.value;active="Setup";renderGuided();notice.textContent="Generated question is in the editor below. Review and save it before including it.";}
    }catch(e){notice.textContent=e.message||"Ollama unavailable."}finally{aiAdd.disabled=false}
  });
  const setupActions=el("div",null,"lab-actions");setupActions.append(start,aiAdd);
  setupPane.append(setupActions,el("p","Saved questions are included only when selected. Question generation requires local Ollama."));
  function scoreAnswer(q,a){
    const words=(a.toLowerCase().match(/[a-z0-9]+/g)||[]);
    const keys=[...new Set((q.hint.toLowerCase().match(/[a-z0-9]+/g)||[]).filter(w=>w.length>3))];
    const matched=keys.filter(w=>words.includes(w));
    const coverage=keys.length?matched.length/keys.length:Math.min(words.length/45,1);
    return {score:Math.round((coverage*7+Math.min(words.length/50,1)*3)*10)/10,
      feedback:matched.length?"Matched terms: "+matched.join(", ")+". Add specific examples and outcomes.":"Add relevant technical details and a concrete example."};
  }
  function renderGuided(){
    stage.replaceChildren();notice.textContent="";
    Object.entries(tabButtons).forEach(([n,b])=>{b.classList.toggle("lab-primary",n===active);b.classList.toggle("lab-button",n!==active);b.setAttribute("aria-pressed",String(n===active))});
    if(active==="Setup"){stage.append(setupPane);return}
    if(active==="Interview room"&&run){
      const q=run.questions[run.index];
      stage.append(el("p","Question "+(run.index+1)+" of "+run.questions.length+" · "+run.role),el("h3",q.question));
      const input=field(stage,"Your answer","textarea");input.rows=6;input.value=run.draft||"";input.oninput=()=>{if(run)run.draft=input.value};
      const actions=el("div",null,"lab-actions");
      const next=(skip)=>{const a=input.value.trim();if(!skip&&!a){notice.textContent="Enter an answer or skip.";return}
        run.answers.push({...q,answer:skip?"":a,...(skip?{score:0,feedback:"Skipped."}:scoreAnswer(q,a))});
        run.draft="";run.index++;
        if(run.index===run.questions.length){result=run;run=null;active="Performance report"}renderGuided();
      };
      actions.append(button("Read question aloud",()=>{if(!window.speechSynthesis){notice.textContent="Speech playback unavailable.";return}speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(q.question))}),
        button("Skip",()=>next(true)),button(run.index===run.questions.length-1?"Finish interview":"Save & continue",()=>next(false),true));
      stage.append(actions);return;
    }
    if(active==="Performance report"&&result){
      const avg=result.answers.reduce((s,a)=>s+a.score,0)/result.answers.length;
      stage.append(el("h3",result.name+"'s performance report"),el("p",result.level+" · "+result.role+" · Average "+avg.toFixed(1)+" / 10"),
        el("p","Scores use a keyword and answer-length checklist. Review technical accuracy yourself."));
      result.answers.forEach((a,i)=>{const d=el("details",null,"lab-report");d.append(el("summary","Q"+(i+1)+" · "+a.question+" · "+a.score+"/10"),
        el("p","Your answer: "+(a.answer||"Skipped")),el("p","Ideal answer: "+(a.hint||"Not provided")),el("p",a.feedback));stage.append(d)});
      const actions=el("div",null,"lab-actions");
      actions.append(button("New interview",()=>{active="Setup";renderGuided()},true),button("Download report",()=>{
        const body=[result.name+" · "+result.role,...result.answers.map((a,i)=>"Q"+(i+1)+": "+a.question+"\nAnswer: "+(a.answer||"Skipped")+"\nIdeal: "+(a.hint||"Not provided")+"\nScore: "+a.score+"/10\n"+a.feedback)].join("\n\n");
        const url=URL.createObjectURL(new Blob([body],{type:"text/plain"}));const a=el("a");a.href=url;a.download="interview-report.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      }));stage.append(actions);
    }
  }
  renderGuided();
  if (!hideGuided) root.append(guided);
  if (guidedOnly) return;

  root.append(panel); renderList();
  const observer = new MutationObserver(() => {
    if (!panel.isConnected) { disposed = true; stopCamera(); clearPlayback(); observer.disconnect(); }
  });
  observer.observe(document.body, {childList:true, subtree:true});
}
