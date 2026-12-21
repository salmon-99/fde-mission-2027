import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFirestore, collection, query, orderBy, onSnapshot, addDoc, doc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { getStorage, ref, uploadBytesResumable, getDownloadURL, deleteObject } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-storage.js";
import { firebaseConfig } from "./firebase-config.js";

const missingConfig = Object.values(firebaseConfig).some(v => !v || String(v).includes("REPLACE_WITH_"));
let auth, db, storage;
if (!missingConfig) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  storage = getStorage(app);
}
const TYPES = {
  "application/pdf": "PDF", "image/jpeg": "Image", "image/png": "Image",
  "image/webp": "Image", "video/mp4": "Video", "video/webm": "Video"
};
const MAX_BYTES = 50 * 1024 * 1024;
const fileTypes = Object.keys(TYPES);
const ui = { user: null, loading: true, items: [], filter: "All", search: "", uploading: false, percentage: 0, notice: "", error: false, authMode: "signin" };
let root = null;
let stopListening = null;
let authStarted = false;
const safe = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
const friendlyError = e => {
  const code = e?.code || "";
  if (code === "auth/invalid-credential" || code === "auth/wrong-password") return "Incorrect email or password.";
  if (code === "auth/email-already-in-use") return "An account with that email already exists.";
  if (code === "auth/weak-password") return "Choose a password containing at least 6 characters.";
  if (code === "auth/operation-not-allowed") return "Enable Email/Password sign-in in Firebase Authentication.";
  if (code === "storage/unauthorized" || code === "permission-denied" || code === "storage/unauthenticated") return "Permission denied. Check that you are signed in and the Firebase security rules are published.";
  if (code === "storage/quota-exceeded") return "Your cloud storage quota has been exceeded.";
  if (code === "auth/network-request-failed") return "Network error. Check your internet connection.";
  return e?.message || "Something went wrong. Please try again.";
};
const formatBytes = b => b >= 1048576 ? (b / 1048576).toFixed(1) + " MB" : (b / 1024).toFixed(0) + " KB";
function notify(message, isError = false) { ui.notice = message; ui.error = isError; draw(); }
function setupAuthListener() {
  if (authStarted || missingConfig) return;
  authStarted = true;
  onAuthStateChanged(auth, user => {
    ui.loading = false; ui.user = user; ui.items = []; ui.search = ""; ui.filter = "All";
    if (stopListening) { stopListening(); stopListening = null; }
    if (user) {
      const q = query(collection(db, "users", user.uid, "materials"), orderBy("createdAt", "desc"));
      stopListening = onSnapshot(q, snap => {
        ui.items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        draw();
      }, e => notify(friendlyError(e), true));
    }
    draw();
  });
}
function counts() {
  return { total: ui.items.length, pdf: ui.items.filter(x=>x.category==="PDF").length,
    images: ui.items.filter(x=>x.category==="Image").length, videos: ui.items.filter(x=>x.category==="Video").length };
}
function containerMarkup() {
  if (missingConfig) return `<div class="mat-hero"><div class="mat-eyebrow">PRIVATE CLOUD LIBRARY</div><h2>Study Materials</h2><p>Secure PDF, image and video storage for your FDE courses.</p></div>
    <div class="mat-panel mat-config"><h3>⚙ Firebase setup required</h3>
    <p class="mat-hint">The dashboard has been installed, but cloud uploads stay disabled until you configure a Firebase project. This avoids exposing any private credentials or storing files in GitHub.</p>
    <div class="mat-alert">Open <b>assets/firebase-config.js</b> in GitHub and replace all placeholders using your Firebase Web App configuration. Enable Email/Password sign-in, create Firestore and Cloud Storage, then publish the security rules supplied in the repository.</div>
    <p><a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer">Open Firebase Console ↗</a> · <a href="FIREBASE_SETUP.md" target="_blank">Step-by-step setup instructions ↗</a></p>
    <p class="mat-hint">Firebase Storage may require the Blaze billing plan. This website never needs service-account credentials or API secrets.</p></div>`;
  if (ui.loading) return '<div class="mat-panel">Checking your secure sign-in session…</div>';
  if (!ui.user) return authMarkup();
  return dashboardMarkup();
}
function authMarkup() {
  const isSignUp = ui.authMode === "signup", isReset = ui.authMode === "reset";
  return `<div class="mat-hero"><div class="mat-eyebrow">AUTHENTICATED PRIVATE LIBRARY</div><h2>Study Materials</h2><p>Sign in to manage your own PDFs, screenshots, diagrams and tutorial videos. Files are private to your Firebase account.</p></div>
  <div class="mat-panel mat-auth"><h3>${isReset?"Reset password":isSignUp?"Create your account":"Sign in securely"}</h3>
    ${ui.notice ? `<div class="mat-alert ${ui.error?"error":"success"}" role="status">${safe(ui.notice)}</div>` : ""}
    <form class="mat-form" id="mat-auth-form">
      <label>Email address<input name="email" type="email" autocomplete="email" required placeholder="you@example.com"></label>
      ${isReset?"":`<label>Password<input name="password" type="password" autocomplete="${isSignUp?"new-password":"current-password"}" minlength="6" required placeholder="At least 6 characters"></label>`}
      <button class="mat-btn" type="submit">${isReset?"Send reset email":isSignUp?"Create account":"Sign in"}</button>
    </form>
    <div class="mat-flex" style="margin-top:15px">
      <button type="button" class="mat-btn ghost" id="mat-switch">${isSignUp?"Already have an account? Sign in":isReset?"Back to sign in":"Create an account"}</button>
      ${isSignUp||isReset?"":'<button type="button" class="mat-btn ghost" id="mat-reset">Forgot password?</button>'}
    </div>
    <p class="mat-hint">Only you can access files inside your account. Files are stored in Firebase Cloud Storage, with metadata in Firestore.</p>
  </div>`;
}
function dashboardMarkup() {
  const stats = counts();
  const matches = ui.items.filter(x => (ui.filter === "All" || x.category === ui.filter) && x.name.toLowerCase().includes(ui.search.toLowerCase()));
  return `<div class="mat-hero"><div class="mat-flex"><div><div class="mat-eyebrow">MY PRIVATE RESOURCE LIBRARY</div><h2>Study Materials</h2><p>Upload course PDFs, architecture diagrams, code screenshots and short videos. All files belong to your signed-in account.</p></div><button class="mat-btn ghost" id="mat-signout">Sign out</button></div></div>
  <div class="mat-flex mat-top"><div class="mat-mini">🔒 Signed in as <b>${safe(ui.user.email)}</b></div><div class="mat-mini">Max 50 MB per file · PDF, JPG, PNG, WEBP, MP4, WEBM</div></div>
  ${ui.notice ? `<div class="mat-alert ${ui.error?"error":"success"}" role="status">${safe(ui.notice)}</div>` : ""}
  <div class="mat-layout"><div>
    <div class="mat-panel"><h3>☁ Upload learning material</h3>
    <form id="mat-upload-form" class="mat-form">
      <label>File title<input name="title" type="text" maxlength="140" required placeholder="e.g., Java Collections Notes"></label>
      <label>Course / subject<select name="subject" required>
        ${["Java","DSA","Spring Boot","Python","Machine Learning","Deep Learning","NLP","LLMs","RAG","Agentic AI","MCP","React","SQL","System Design","AWS / DevOps","Projects","Other"].map(s => `<option>${safe(s)}</option>`).join("")}
      </select></label>
      <label class="mat-upload"><strong>📂 Choose PDF, image or video</strong><span class="mat-hint">Files up to 50 MB · private to your account</span><input name="file" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.mp4,.webm" required></label>
      <button type="submit" class="mat-btn" id="mat-upload-button" ${ui.uploading?"disabled":""}>${ui.uploading?"Uploading…":"Upload to Cloud"}</button>
      <div class="mat-progress" id="mat-progress" ${ui.uploading?"":"hidden"}><div class="mat-flex"><small>Upload progress</small><strong id="mat-progress-value">${ui.percentage}%</strong></div><div class="mat-bar"><span id="mat-progress-bar" style="width:${ui.percentage}%"></span></div></div>
    </form><p class="mat-hint">Uploaded files are not committed to the public GitHub repository.</p>
    </div>
    <div class="mat-panel"><h3>🔐 Security</h3><p class="mat-hint">Firebase Authentication verifies your login. Cloud Storage and Firestore rules restrict access to your user ID. Anyone you send a generated download URL to may be able to use that link.</p></div>
  </div><div>
    <div class="mat-stat-grid"><div class="mat-stat"><b>${stats.total}</b><small>All files</small></div><div class="mat-stat"><b>${stats.pdf}</b><small>PDF notes</small></div><div class="mat-stat"><b>${stats.images+stats.videos}</b><small>Media</small></div></div>
    <div class="mat-panel"><div class="mat-flex"><h3>My files</h3><input id="mat-search" type="search" placeholder="Search filenames" value="${safe(ui.search)}" aria-label="Search files"></div>
      <div class="mat-categories" id="mat-filters">${["All","PDF","Image","Video"].map(c=>`<button type="button" class="${ui.filter===c?"active":""}" data-category="${c}">${c}</button>`).join("")}</div>
      <div class="mat-items" id="mat-items">${matches.length?matches.map(fileMarkup).join(""):'<div class="mat-empty">📚 No matching materials yet. Upload your first resource.</div>'}</div>
    </div>
  </div></div>`;
}
function fileMarkup(f) {
  const icon = f.category==="PDF"?"📕":f.category==="Image"?"🖼️":"🎬";
  return `<div class="mat-item"><div class="mat-icon">${icon}</div><div><strong>${safe(f.name)}</strong><small>${safe(f.subject||"Other")} · ${safe(f.category)} · ${formatBytes(f.size||0)}</small></div>
  <div class="mat-actions"><button type="button" class="mat-btn ghost" data-view="${safe(f.id)}">View</button><button type="button" class="mat-btn ghost" data-download="${safe(f.id)}">Download</button><button type="button" class="mat-btn danger" data-delete="${safe(f.id)}">Delete</button></div></div>`;
}
async function onAuthSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget; const email = form.elements.email.value.trim(); const password=form.elements.password?.value;
  const button=form.querySelector('button[type=submit]'); button.disabled=true;
  ui.notice="";
  try {
    if (ui.authMode === "signup") await createUserWithEmailAndPassword(auth,email,password);
    else if (ui.authMode === "reset") { await sendPasswordResetEmail(auth,email); ui.authMode="signin"; notify("Password reset email sent. Check your inbox."); }
    else await signInWithEmailAndPassword(auth,email,password);
  } catch(e) { notify(friendlyError(e),true); }
  finally {button.disabled=false;}
}
async function onUpload(event) {
  event.preventDefault();
  if (ui.uploading || !ui.user) return;
  const form = event.currentTarget;
  const file=form.elements.file.files?.[0];
  const name=form.elements.title.value.trim(),subject=form.elements.subject.value;
  if (!file||!name) return notify("Please select a file and enter a title.",true);
  if (!fileTypes.includes(file.type)) return notify("Allowed formats: PDF, JPG, PNG, WEBP, MP4, WEBM.",true);
  if (file.size>MAX_BYTES) return notify("File exceeds the 50 MB upload limit.",true);
  ui.uploading=true;ui.percentage=0;ui.notice="";const button=form.querySelector("#mat-upload-button");button.disabled=true;button.textContent="Uploading…";
  const progress=form.querySelector("#mat-progress");progress.hidden=false;
  const suffix = { "application/pdf":"pdf", "image/jpeg":"jpg", "image/png":"png", "image/webp":"webp", "video/mp4":"mp4", "video/webm":"webm" }[file.type];
  const path=`users/${ui.user.uid}/materials/${crypto.randomUUID()}.${suffix}`;
  const fileRef=ref(storage,path);
  let uploaded=false;
  try {
    await new Promise((resolve,reject)=>{
      const task=uploadBytesResumable(fileRef,file,{contentType:file.type});
      task.on("state_changed", snap=>{
        ui.percentage=Math.round(100*snap.bytesTransferred/snap.totalBytes);
        const label=form.querySelector("#mat-progress-value"),bar=form.querySelector("#mat-progress-bar");
        if(label)label.textContent=ui.percentage+"%";if(bar)bar.style.width=ui.percentage+"%";
      }, reject, resolve);
    });
    uploaded=true;
    await addDoc(collection(db,"users",ui.user.uid,"materials"),{
      ownerId:ui.user.uid,name,subject,category:TYPES[file.type],contentType:file.type,size:file.size,storagePath:path,createdAt:serverTimestamp()
    });
    ui.uploading=false;ui.percentage=0;notify("Your material was uploaded successfully.");return;
  } catch(e){
    if(uploaded) {try{await deleteObject(fileRef)}catch(ignore){}}
    ui.uploading=false;notify(friendlyError(e),true);
  } finally {button.disabled=false;button.textContent="Upload to Cloud";progress.hidden=true;}
}
function lookup(id){return ui.items.find(x=>x.id===id)}
async function openFile(id,download=false) {
  const item=lookup(id);if(!item)return;
  // Open a new tab synchronously, before awaiting the storage request, to avoid popup blockers.
  const tab=download?null:window.open("about:blank","_blank");
  if(tab) tab.opener=null;
  try{
    const url=await getDownloadURL(ref(storage,item.storagePath));
    if(download){const a=document.createElement("a");a.href=url;a.download=item.name;a.target="_blank";a.rel="noopener noreferrer";document.body.appendChild(a);a.click();a.remove();}
    else if(tab)tab.location.href=url;
    else window.open(url,"_blank","noopener");
  }catch(e){if(tab)tab.close();notify(friendlyError(e),true);}
}
async function removeFile(id) {
  const item=lookup(id);if(!item||!confirm(`Delete "${item.name}" permanently? This cannot be undone.`))return;
  try {
    await deleteObject(ref(storage,item.storagePath));
    await deleteDoc(doc(db,"users",ui.user.uid,"materials",item.id));
    notify("Material deleted.");
  } catch(e) {notify(friendlyError(e),true);}
}
function attachEvents() {
  if (!root) return;
  root.querySelector("#mat-auth-form")?.addEventListener("submit",onAuthSubmit);
  root.querySelector("#mat-switch")?.addEventListener("click",()=>{ui.authMode=ui.authMode==="signin"?"signup":"signin";ui.notice="";draw()});
  root.querySelector("#mat-reset")?.addEventListener("click",()=>{ui.authMode="reset";ui.notice="";draw()});
  root.querySelector("#mat-signout")?.addEventListener("click",()=>signOut(auth).catch(e=>notify(friendlyError(e),true)));
  root.querySelector("#mat-upload-form")?.addEventListener("submit",onUpload);
  root.querySelector("#mat-search")?.addEventListener("input",e=>{
    ui.search=e.target.value;
    refreshFiles();
  });
  root.querySelectorAll("[data-category]").forEach(b=>b.addEventListener("click",()=>{ui.filter=b.dataset.category;refreshFiles()}));
  root.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>openFile(b.dataset.view)));
  root.querySelectorAll("[data-download]").forEach(b=>b.addEventListener("click",()=>openFile(b.dataset.download,true)));
  root.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>removeFile(b.dataset.delete)));
}
function refreshFiles(){
  if(!root||!ui.user)return;
  root.querySelectorAll("[data-category]").forEach(b=>b.classList.toggle("active",b.dataset.category===ui.filter));
  const items=root.querySelector("#mat-items");if(!items)return;
  const matches=ui.items.filter(x=>(ui.filter==="All"||x.category===ui.filter)&&x.name.toLowerCase().includes(ui.search.toLowerCase()));
  items.innerHTML=matches.length?matches.map(fileMarkup).join(""):'<div class="mat-empty">No matching materials.</div>';
  items.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>openFile(b.dataset.view)));
  items.querySelectorAll("[data-download]").forEach(b=>b.addEventListener("click",()=>openFile(b.dataset.download,true)));
  items.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>removeFile(b.dataset.delete)));
}
function draw(){
  const el=document.getElementById("fde-materials-root");
  if(!el)return;
  // Avoid replacing a selected file or open forms on unrelated mutations.
  root=el;root.innerHTML=containerMarkup();attachEvents();
}
function findRoot(){
  const el=document.getElementById("fde-materials-root");
  if(el&&root!==el){root=el;draw();}
}
new MutationObserver(findRoot).observe(document.body,{childList:true,subtree:true});
findRoot();
setupAuthListener();
