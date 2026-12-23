/* FDE Mission 2027 — Ollama local AI. No hosted proxy. */
(() => {
"use strict";
const BASE = "http://127.0.0.1:11434";
let KEY = "fde27_local_ai_messages.pending";
const PREFS = "fde27_local_ai_prefs";
const SYSTEM = "You are a practical Forward Deployed Engineer (FDE) interview and project preparation tutor. Help the learner master Java, Spring Boot, DSA, Python, AI/ML, LLMs, RAG, system design, deployment and customer-facing engineering. Provide concise but useful explanations, examples and actionable steps. Be transparent about uncertainty. Never claim to access private user files or external resources unless the user explicitly supplies their contents.";
const examples = [
  ["Java & Spring Boot","Explain dependency injection with a real Spring Boot example."],
  ["DSA practice","Give me one medium graph problem with hints, but do not reveal the solution yet."],
  ["System design","Run a system design interview for a URL shortener. Ask me one question at a time."],
  ["AI / RAG","Explain how to build a local RAG assistant for my portfolio using Python and Ollama."],
  ["FDE mock interview","Act as an FDE interviewer. Ask one practical customer problem and wait for my answer."]
];
let root = null, messages = [], models = [], model = "", busy = false, connected = false, checked = false, notice = "", error = false;
let saveHistory = false, abort = null, requestIndex = 0;
const safe = x => String(x ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
try {
  const p = JSON.parse(localStorage.getItem(PREFS) || "{}");
  model = typeof p.model === "string" ? p.model : "";
  saveHistory = !!p.saveHistory;
  if (saveHistory) {
    const h = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (Array.isArray(h)) messages = h.filter(m => m && ["user","assistant"].includes(m.role) && typeof m.content === "string").slice(-50);
  }
} catch {}
function store() {
  try {
    localStorage.setItem(PREFS, JSON.stringify({...window.fdeAI.settings(),model,saveHistory}));
    if (saveHistory) localStorage.setItem(KEY,JSON.stringify(messages.slice(-50)));
    else localStorage.removeItem(KEY);
  } catch { /* browser private mode / quota */ }
}
function status(text,isError=false){ notice=text;error=isError; draw(); }
function aiHTML() {
  return `<div class="ai-hero"><div class="ai-eyebrow">FDE MISSION 2027 · OFFLINE-FIRST AI</div><h2>Local AI Assistant</h2><p>Practice DSA, learn Spring Boot, design systems and prepare for real FDE interviews with an AI model running on <strong>your own computer</strong> through Ollama.</p></div>
  <div class="ai-layout"><div>
    <div class="ai-panel"><div class="ai-row"><h3>⚡ Ollama connection</h3><span class="ai-indicator ${checked?(connected?"ok":"bad"):""}" role="status">${!checked?"Not checked":connected?"● Connected":"● Offline"}</span></div>
      <p class="ai-hint">Local server: <code>${BASE}</code></p>
      <button class="ai-btn" id="ai-check">↻ Check connection</button>
      <div style="margin-top:15px"><label>Installed model<select id="ai-model" ${busy?"disabled":""}>${models.length?models.map(m=>`<option value="${safe(m.name)}" ${m.name===model?"selected":""}>${safe(m.name)}</option>`).join(""):'<option value="">Run Ollama to load models</option>'}</select></label></div>
      <p class="ai-hint">The local AI works only while Ollama is running on the device opening this website. Your FDE site remains hosted online.</p>
    </div>
    <div class="ai-panel"><h3>📚 Study prompts</h3><div class="ai-suggestions">${examples.map((p,i)=>`<button type="button" data-example="${i}">${safe(p[0])}</button>`).join("")}</div></div>
    <div class="ai-panel"><h3>🔒 Privacy & saved chats</h3><label class="ai-checkbox"><input id="ai-history" type="checkbox" ${saveHistory?"checked":""}> Save my chat history in this browser</label>
      <p class="ai-hint">Messages are sent to Ollama on this computer. They are not sent to GitHub, Firebase, Supabase or OpenAI by this page. Ollama may use locally installed models; the hosting and setup of any model is your responsibility.</p>
      <button class="ai-btn alt" id="ai-clear">Clear conversation</button>
    </div>
    <div class="ai-panel"><h3>🛠 Windows quick setup</h3><p class="ai-hint">Install Ollama and download a small model, then allow your GitHub Pages origin in Ollama's CORS configuration.</p>
      <code class="ai-code">ollama pull llama3.2:3b</code>
      <p class="ai-hint">For a PowerShell session launching Ollama manually, first exit Ollama if it is already running:</p>
      <code class="ai-code">$env:OLLAMA_ORIGINS="https://salmon-99.github.io"
ollama serve</code>
      <p class="ai-hint">Keep Ollama bound to localhost. Do <strong>not</strong> set OLLAMA_HOST to 0.0.0.0 or expose port 11434 to the internet.</p>
      <a class="ai-small-link" href="https://github.com/salmon-99/fde-mission-2027/blob/main/LOCAL_AI_SETUP.md" target="_blank" rel="noopener noreferrer">Full Windows setup and troubleshooting ↗</a>
    </div>
  </div>
  <div><div class="ai-panel">
    <div class="ai-row"><h3>💬 Your FDE learning assistant</h3><div class="ai-session-control"><span class="ai-hint">${messages.length} messages</span><button type="button" class="ai-btn alt" id="ai-new">New chat</button></div></div>
    ${notice?`<div class="ai-alert ${error?"error":""}" role="alert">${safe(notice)}</div>`:""}
    <div id="ai-messages" class="ai-messages" aria-live="polite">
      ${messages.length?messages.map((m,i)=>`<article class="ai-bubble ${m.role==="user"?"user":"assistant"}"><div class="ai-role">${m.role==="user"?"You":"Local AI"}</div><div class="ai-body" data-idx="${i}"></div></article>`).join(""):'<div class="ai-empty"><div style="font-size:38px">✦</div><h3>What would you like to learn?</h3><p>Try a study prompt, or ask your own question about Java, AI, DSA, FDE projects or system design.</p></div>'}
    </div>
    <form id="ai-form"><label for="ai-prompt" class="ai-hint">Your message</label><textarea id="ai-prompt" maxlength="12000" placeholder="Explain microservices, give me a DSA problem, conduct a mock interview..." rows="4" ${busy?"disabled":""} required></textarea>
    <div class="ai-row" style="margin-top:11px"><span class="ai-hint">Ctrl + Enter to send · Local model · No API key</span><div style="display:flex;gap:8px"><button type="button" id="ai-stop" class="ai-btn alt" ${busy?"":"hidden"}>Stop</button><button type="submit" id="ai-send" class="ai-btn" ${busy||!connected?"disabled":""}>${busy?"Thinking…":"Send to local AI ➤"}</button></div></div></form>
  </div></div></div>`;
}
function draw() {
  const el = document.getElementById("fde-local-ai-root");
  if (!el) return;
  root = el;
  const draft = root.querySelector("#ai-prompt")?.value || "";
  root.innerHTML = aiHTML();
  root.querySelectorAll(".ai-body").forEach(node => { node.textContent = messages[Number(node.dataset.idx)]?.content || ""; });
  if (!busy && draft) root.querySelector("#ai-prompt").value = draft;
  const list = root.querySelector("#ai-messages");
  if (list) list.scrollTop = list.scrollHeight;
  bind();
}
function bind() {
  root.querySelector("#ai-check").onclick = connect;
  root.querySelector("#ai-model").onchange = e => {model=e.target.value;store();};
  root.querySelector("#ai-history").onchange = e => {saveHistory=e.target.checked;store();};
  root.querySelector("#ai-clear").onclick = () => {if(!confirm("Clear all local AI messages from this website?"))return;cancel();messages=[];store();notice="";draw();};
  root.querySelector("#ai-new").onclick = () => {cancel();messages=[];store();notice="";draw();};
  root.querySelector("#ai-stop").onclick = cancel;
  root.querySelectorAll("[data-example]").forEach(b=>b.onclick=()=>{root.querySelector("#ai-prompt").value=examples[Number(b.dataset.example)][1];root.querySelector("#ai-prompt").focus();});
  const form = root.querySelector("#ai-form");
  form.addEventListener("submit",send);
  root.querySelector("#ai-prompt").addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();form.requestSubmit();}});
}
async function connect() {
  checked=true;
  try {
    const response = await fetch(BASE+"/api/tags",{method:"GET",signal:AbortSignal.timeout(8000)});
    if (!response.ok) throw new Error("Ollama returned HTTP "+response.status);
    const data = await response.json();
    models = Array.isArray(data.models) ? data.models.filter(x=>typeof x.name==="string"):[];
    connected = true;
    if (!models.length) status("Ollama is online, but you have no downloaded models. Run: ollama pull llama3.2:3b",true);
    else {
      if(!models.some(x=>x.name===model))model=models[0].name;
      store();status("Connected to Ollama. "+models.length+" installed model(s) available.");
    }
  } catch(ex) {
    connected=false;models=[];status("Cannot reach Ollama at 127.0.0.1:11434. Start Ollama and configure OLLAMA_ORIGINS for your website. Some browsers may block HTTPS-site access to localhost (CORS/private-network restrictions). Details: "+(ex?.message||"Network error"),true);
  }
}
function cancel(){requestIndex++;if(abort){abort.abort();abort=null}busy=false;draw();}
async function send(ev){
  ev.preventDefault();
  const input=root.querySelector("#ai-prompt");
  const prompt=(input.value||"").trim();
  if(!prompt||busy)return;
  if(!connected||!model)return status("Connect to Ollama and select an installed model first.",true);
  const id=++requestIndex,finish=window.fdeAI.start("Local AI Assistant",model);
  const payload = messages.map(m=>({role:m.role,content:m.content}));
  payload.push({role:"user",content:prompt});
  messages.push({role:"user",content:prompt});
  busy=true;notice="";store();draw();
  abort=new AbortController();
  try {
    const response=await fetch(BASE+"/api/chat",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({model,stream:false,messages:[{role:"system",content:SYSTEM},...payload.slice(-25)],options:{temperature:window.fdeAI.temperature(),num_predict:1100}}),
      signal:abort.signal
    });
    if (!response.ok){
      const detail=await response.text();
      throw new Error("Ollama HTTP "+response.status+": "+detail.slice(0,200));
    }
    const data=await response.json();
    if(id!==requestIndex)return;
    const content=String(data?.message?.content||"").trim();
    if(!content)throw new Error("The model returned an empty response. Try a different model.");
    finish(data);messages.push({role:"assistant",content});
    store();
  } catch(ex) {
    if(id!==requestIndex)return;
    notice="Local AI request failed: "+String(ex.message||ex)+". Confirm Ollama is running and that this website origin is allowed.";error=true;
  } finally {
    finish();if(id===requestIndex){abort=null;busy=false;draw();}
  }
}
window.addEventListener("fde-ai-user",({detail})=>{
 requestIndex++;abort?.abort();busy=false;messages=[];KEY="fde27_local_ai_messages."+detail;
 if(detail&&saveHistory){try{const h=JSON.parse(localStorage.getItem(KEY)||"[]");if(Array.isArray(h))messages=h.slice(-50)}catch{}}
 if(root?.isConnected)draw()
});
window.addEventListener("fde-ai-settings",()=>{
 model=window.fdeAI.settings().model||models[0]?.name||"";
 if(root?.isConnected)draw()
});
function watch(){const el=document.getElementById("fde-local-ai-root");if(el&&el!==root){root=el;draw();if(!checked)connect();}}
new MutationObserver(watch).observe(document.body,{childList:true,subtree:true});
watch();
})();
