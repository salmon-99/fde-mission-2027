// Private, browser-local question library and opt-in webcam practice.
export function interviewStudio(root, {account, generateLocal}) {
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
  root.append(panel); renderList();
  const observer = new MutationObserver(() => {
    if (!panel.isConnected) { disposed = true; stopCamera(); clearPlayback(); observer.disconnect(); }
  });
  observer.observe(document.body, {childList:true, subtree:true});
}
