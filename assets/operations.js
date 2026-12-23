export function operations({db,account,node,action,field,table,checked,navigate,generateLocal}){
 const run=async q=>checked(await q);
 const box=(root,title)=>{const b=node("section",null,"hire-box insight-box");b.append(node("h3",title));root.append(b);return b};
 const status=b=>{const n=node("p");n.setAttribute("role","status");b.append(n);return n};
 const jump=(b,...names)=>names.forEach(n=>b.append(action(n,()=>navigate(n))));
 async function services(){
  const cfg=await run(db.functions.invoke("notify",{body:{}}));
  if(!cfg||typeof cfg.mailReady!=="boolean")throw Error("Install the notify function.");
  return cfg
 }
 async function security(root){
  const b=box(root,"Sign-in protection"),level=await run(db.auth.mfa.getAuthenticatorAssuranceLevel()),policy=await run(db.rpc("launch_need_mfa"));
  b.append(node("p",(policy?"Authenticator required":"Authenticator optional")+" · "+(level.currentLevel==="aal2"?"Two-step session verified":"Password session")));
  jump(b,"Account Security","Session Manager");
  const result=status(b);
  b.append(action("Email me a password reset link",async()=>{
   if(!confirm("Send a password recovery email to your signed-in address?"))return;
   const {user}=await run(db.auth.getUser());
   await run(db.auth.resetPasswordForEmail(user.email,{redirectTo:new URL("./",location.href).href}));
   result.textContent="Recovery requested. Check your inbox and spam folder."
  }))
 }
 async function preferences(root){
  const b=box(root,"Notification delivery"),feedback=status(b);
  b.append(node("p","Keep in-app messages and optionally receive a generic alert for each new placement inbox broadcast. Push alerts are generic. Weekly emails include performance details only for subscribers."));
  jump(b,"Notification Center");
  let cfg;
  try{cfg=await services()}catch{feedback.textContent="Delivery service unavailable. In-app messages still work."}
  const [prefs,devices]=await Promise.all([run(db.from("delivery_preferences").select("email_enabled").eq("owner",account).maybeSingle()),run(db.from("delivery_devices").select("id,created,endpoint").eq("owner",account))]);
  const enabled=!!prefs?.email_enabled;
  const check=box(b,"Service checklist");
  table(check,["Service","Provider settings","Your account"],[
   ["Email",cfg?cfg.mailReady?"Configured":"Not configured":"Unknown",enabled?"Subscribed":"Off"],
   ["Browser push",cfg?cfg.pushReady?"Configured":"Not configured":"Unknown",devices.length+" registered device(s)"],
   ["WhatsApp",cfg?cfg.whatsappReady?"Configured":"Not configured":"Unknown","Manage in Placement Trends"],
   ["Local AI","Ollama on this device","Test in AI Settings"]
  ]);
  check.append(node("p","Configured means the server has settings. It does not confirm message receipt."));jump(check,"AI Settings","Placement Trends","My Agenda");
  const email=action(enabled?"Stop email alerts":"Enable email alerts",async()=>{
   if(!enabled&&!confirm("Send alerts to your verified account email?"))return;
   await run(db.from("delivery_preferences").upsert({owner:account,email_enabled:!enabled}));root.replaceChildren();await preferences(root)
  });
  email.disabled=!enabled&&!cfg?.mailReady;b.append(email);
  if(!cfg?.mailReady)b.append(node("p","Email delivery needs provider configuration."));
  const supported="serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;
  const registration=supported?await navigator.serviceWorker.getRegistration("./").catch(()=>null):null;
  const subscription=await registration?.pushManager?.getSubscription();
  const current=devices.find(x=>x.endpoint===subscription?.endpoint);
  if(!supported)b.append(node("p","Browser push is unavailable. Try a supported browser or an installed home-screen app."));
  else if(!cfg?.pushReady)b.append(node("p","Browser push needs server configuration."));
  else if(!current)b.append(action("Enable push on this device",async()=>{
   const permission=await Notification.requestPermission();
   if(permission!=="granted")throw Error("Allow notifications in your browser settings first.");
   await navigator.serviceWorker.register("./study-worker.js");
   const reg=await navigator.serviceWorker.ready;
   const base=cfg.publicKey.replace(/-/g,"+").replace(/_/g,"/");
   const key=Uint8Array.from(atob(base.padEnd(Math.ceil(base.length/4)*4,"=")),c=>c.charCodeAt(0));
   const old=await reg.pushManager.getSubscription();
   if(old){if(!confirm("Replace the existing push subscription for this browser?"))return;await old.unsubscribe()}
   const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
   try{
    const {keys}=sub.toJSON();
    await run(db.from("delivery_devices").insert({owner:account,endpoint:sub.endpoint,p256dh:keys.p256dh,auth_key:keys.auth}))
   }catch(e){await sub.unsubscribe();throw e}
   root.replaceChildren();await preferences(root)
  }));
  for(const device of devices){
   const here=device.id===current?.id;
   const line=node("p",(here?"This browser":"Another subscription")+" · "+new Date(device.created).toLocaleDateString());
   line.append(action("Disable push",async()=>{
    await run(db.from("delivery_devices").delete().eq("id",device.id));
    if(here)await subscription.unsubscribe();
    root.replaceChildren();await preferences(root)
   }));b.append(line)
  }
  b.append(node("small","Push remains active after sign-out. Disable it before leaving a shared device."))
 }
 async function accountPage(root){
  const sections=[node("div"),node("div")];root.append(...sections);
  await Promise.all([security,preferences].map((fn,i)=>fn(sections[i]).catch(e=>sections[i].append(node("p","Setup check · "+e.message)))))
 }
 function ai(root){
  const cfg=window.fdeAI,settings=cfg.settings(),b=box(root,"Local AI settings");
  const model=field(b,"Ollama model","select",settings.model?[settings.model,"Automatic"]:["Automatic"]),style=field(b,"Response style","select",["Precise","Balanced","Creative"]);
  style.value=settings.style||"Balanced";
  const note=status(b);
  b.append(action("Find installed models",async()=>{
   const res=await fetch("http://127.0.0.1:11434/api/tags",{signal:AbortSignal.timeout(8000)});
   if(!res.ok)throw Error("Ollama is unavailable.");
   const models=(await res.json()).models.map(x=>x.name);
   model.replaceChildren(...["Automatic",...models].map(x=>new Option(x,x)));model.value=models.includes(cfg.settings().model)?cfg.settings().model:"Automatic";
   note.textContent=models.length+" models available."
  }),action("Save AI settings",()=>{
   cfg.save({model:model.value==="Automatic"?"":model.value,style:style.value});note.textContent="Saved for this browser."
  }));
  b.append(action("Test saved AI model",async()=>{
   note.textContent="Checking your saved model…";
   const started=performance.now();
   try{
    await generateLocal("Respond with the word Ready.",note);
    note.textContent="Local model returned a response in "+((performance.now()-started)/1000).toFixed(1)+" seconds.";
   }catch(e){note.textContent=e.message+" Check Ollama and allow https://salmon-99.github.io in OLLAMA_ORIGINS."}
   draw()
  }));
  jump(b,"Local AI Assistant","Practice Coach","Adaptive Practice");
  const usage=box(root,"AI activity on this browser"),log=node("div");
  function draw(){
   const rows=cfg.history(account);
   log.replaceChildren(node("p",rows.length+" recent requests · "+rows.filter(x=>x.ok).length+" successful · "+rows.reduce((a,v)=>a+v.tokens,0)+" reported tokens"));
   table(log,["When","Tool","Model","Time","Result"],rows.slice(0,30).map(r=>[new Date(r.at).toLocaleString(),r.page,r.model,r.ms+" ms",r.ok?"Complete":"Failed"]))
  }
  usage.append(node("p","This log keeps up to 200 requests for your account on this device. It excludes prompts and answers."),log,action("Clear activity",()=>{cfg.clear(account);draw()}));draw()
 }
 async function control(root){
  const b=box(root,"Operations overview"),view=node("div"),links=node("div");b.append(view,links);
  const open=label=>{
   const panel=Array.from(root.closest("details").parentElement.children).find(d=>d.dataset.title===label);
   if(!panel)throw Error("Use the dashboard search to locate this panel.");
   panel.open=true;panel.querySelector("summary").focus();panel.scrollIntoView({block:"start"})
  };
  for(const [label,name] of [["Sign-in policy","Branding, policies, security and usage"],["Devices","Admin login devices and sessions"],["Service status","System health monitoring"],["Approvals","Approvals and inactivity alerts"],["Announcements","Bulk announcement scheduling"],["Audit log","Admin audit history"],["Feature controls","Feature controls, reminders and audit"]])links.append(action(label,()=>open(name)));
  async function check(){
   const start=performance.now();
   const [sql,policy,delivery,monitor,release]=await Promise.allSettled([run(db.rpc("launch_usage")),run(db.rpc("launch_need_mfa")),services(),run(db.rpc("delivery_monitor")),run(db.rpc("fde_release_checks"))]);
   if(!root.isConnected)return;
   const provider=delivery.value;
   view.replaceChildren(node("p","Checked "+new Date().toLocaleTimeString()+" · "+Math.round(performance.now()-start)+" ms"));
   table(view,["Check","Status"],[["MFA enforcement",policy.status==="fulfilled"?policy.value?"Required":"Optional":"Check database"],["Email",provider?.mailReady?"Configured":"Check provider"],["Browser push",provider?.pushReady?"Configured":"Check VAPID settings"],["WhatsApp",provider?provider.whatsappReady?"Configured":"Check Meta settings":"Unknown"],["Database",sql.status==="fulfilled"?"Connected":"Check database"]]);
   view.append(node("h4","Production checks"));
   if(release.status==="fulfilled"&&release.value?.length)table(view,["Component","Status"],release.value.map(r=>[r.component,r.result]));
   else view.append(node("p","Production checks unavailable. Verify admin access and production-checks.sql."));
   view.append(node("p","A recent worker run confirms queue access. Provider acceptance and inbox receipt are separate checks."));
   if(sql.status==="fulfilled"){
    const rows=sql.value;view.append(node("h4","Largest public tables"));
    table(view,["Table","MB"],rows.slice(0,8).map(r=>[r.item,(Number(r.bytes)/1048576).toFixed(2)]))
   }
   view.append(node("h4","Delivery queue · last 7 days"));
   if(monitor.status==="rejected")view.append(node("p","Install delivery.sql or check administrator access."));
   else if(!monitor.value.length)view.append(node("p","No recent email or browser push deliveries."));
   else table(view,["Channel","State","Count"],monitor.value.map(r=>[r.channel,r.status,r.total]))
  }
  b.append(action("Refresh checks",check));await check()
 }
 return {accountPage,ai,control}
}
