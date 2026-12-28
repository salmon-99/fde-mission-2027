import {shortcuts,subjects} from "./compilers.js";
import {labs} from "./labs.js";
function el(tag,text){
 const n=document.createElement(tag);if(text!=null)n.textContent=text;return n
}
function action(title,callback){
 const b=el("button",title),error=el("p");b.type="button";error.setAttribute("role","alert");
 b.onclick=async()=>{b.disabled=true;error.remove();try{await callback()}catch(e){error.textContent=e.message||"Please retry.";b.after(error)}finally{b.disabled=false}};
 return b
}
async function read(request){const {data,error}=await request;if(error)throw error;return data}
function section(parent,title){
 const d=el("details");d.className="study-module";d.append(el("summary",title));parent.append(d);return d
}
export function exercise(parent,c,i){
 const data=labs[c.id]?.[i]||["","Apply "+c.lessons[i].term+" in a working example.",c.lessons[i].why];
 const [sample,task,check]=data,link=el("a","Download unit "+(i+1)+" notes · PDF");
 link.href="notes/chapters/"+c.id+"-"+(i+1)+".pdf";link.download=c.id+"-"+(i+1)+".pdf";
 if(labs[c.id]?.[i])parent.append(link);
 const b=section(parent,"Coding exercise "+(i+1)),code=el("pre",sample),draft=el("textarea"),key="lab-"+c.id+"-"+i;
 draft.rows=6;draft.spellcheck=false;draft.placeholder="Draft your solution here and run it in the course environment.";draft.setAttribute("aria-label","Solution for chapter "+(i+1));
 draft.value=state.courseNotes?.[key]||"";
 draft.onchange=()=>{state.courseNotes??={};state.courseNotes[key]=draft.value;save()};
 const lab=el("div");
 shortcuts(b,subjects[c.id]);
 b.append(action("Open playground",async btn=>{
  const {mount}=await import("./playground.js");
  lab.replaceChildren();mount(lab,window.placementTools.learning(),c.id,draft.value||sample);lab.scrollIntoView({block:"nearest"})
 }));
 b.append(el("p",task),code,action("Copy example",()=>navigator.clipboard.writeText(sample)),draft,action("Copy my solution",()=>navigator.clipboard.writeText(draft.value)),lab);
 section(b,"Check your result").append(el("p",check));
 const label=el("label"),done=el("input");done.type="checkbox";done.checked=!!state.checks[key];
 done.onchange=()=>{state.checks[key]=done.checked;save()};label.append(done," I tested my solution");b.append(label)
}
export function leaderboard(root,{db,account}){
 const d=section(root,"Course completion leaderboard"),out=el("div"),name=el("input"),msg=el("p");name.maxLength=32;name.placeholder="Public nickname";name.setAttribute("aria-label",name.placeholder);
 const remove=action("Leave leaderboard",async()=>{await read(db.from("lms_optin").delete().eq("student",account));await load()});
 d.append(el("p","Opt in to share only your nickname and number of courses passed. Ties share a rank. The top 100 entries are shown."),name,
 action("Join or change nickname",async()=>{
  if(name.value.trim().length<2)throw Error("Enter at least two characters.");
  await read(db.from("lms_optin").upsert({student:account,nickname:name.value.trim()},{onConflict:"student"}));await load()
 }),remove,action("Refresh standings",load),msg,out);
 async function load(){
  const [rows,me]=await Promise.all([read(db.rpc("lms_board")),read(db.from("lms_optin").select("nickname").eq("student",account).maybeSingle())]);
  name.value=me?.nickname||"";remove.hidden=!me;msg.textContent=me?"Joined as "+me.nickname+". Standings include passed courses only.":"Your account is private.";
  const table=el("table");
  for(const values of [["Rank","Nickname","Passed"],...rows.map(r=>[r.place,r.nickname,r.completed])]){
   const row=el("tr");for(const v of values)row.append(el(values[0]==="Rank"?"th":"td",v));table.append(row)
  }
  out.replaceChildren(rows.length?table:el("p","No ranked completions yet."))
 }
 d.ontoggle=()=>{if(d.open)load().catch(e=>msg.textContent=e.message)}
}
export function timed(root,c,{db},terms,finished){
 const begin=action("Start final exam",()=>load(true)),message=el("p"),area=el("div");
 let busy=false,active=null;
 root.append(el("p","10 minutes · Five randomized questions · Pass with 4 correct. Saved answers are graded at expiry even if you leave."),begin,message,area);
 function end(score){
  active=null;begin.hidden=false;area.replaceChildren();message.textContent=score+"% · "+(score>=80?"Passed":"Review the chapters and retry.");finished(score)
 }
 async function load(start){
  if(busy||active)return;
  busy=true;const sent=performance.now();let a;
  try{a=await read(db.rpc("lms_timed",{p_course:c.id,p_start:start}))}finally{busy=false}
  if(!a||!root.isConnected)return;
  if(a.score!=null){end(a.score);return}
  begin.hidden=true;root.open=true;active=a.id;area.replaceChildren();
  const until=sent+Number(a.ms),timer=el("strong"),status=el("p"),draft={...a.draft};timer.setAttribute("role","timer");
  area.append(timer,status);
  let queue=Promise.resolve(),closing=false,seq=0;
  function saveAttempt(finish){
   const values={...draft},current=++seq;
   status.textContent=finish?"Submitting…":"Saving…";
   const job=queue.then(async()=>{
    if(active!==a.id)return;
    const result=await read(db.rpc("lms_answer",{p_id:a.id,p_answers:values,p_finish:finish}));
    if(result!=null){end(result);return}
    if(current===seq)status.textContent="Answers saved"
   });
   queue=job.catch(()=>{});return job
  }
  const fields=a.questions.map((q,i)=>{
   const label=el("label",(i+1)+". "+q),select=el("select");
   select.add(new Option("Choose an answer",""));for(const choice of a.choices)select.add(new Option(choice,choice));
   select.value=draft[q]||"";select.onchange=()=>{draft[q]=select.value;saveAttempt(false).catch(()=>status.textContent="Save failed. Reconnect and resubmit before the deadline.")};
   label.append(select);area.append(label);return select
  });
  async function finish(auto){
   if(closing||!active)return;
   if(!auto&&fields.some(f=>!f.value))throw Error("Answer all questions before submitting.");
   closing=true;fields.forEach(f=>f.disabled=true);
   try{await saveAttempt(true)}catch(e){
    closing=false;fields.forEach(f=>f.disabled=performance.now()>=until);
    status.textContent="Could not confirm the result. Reconnect and refresh.";if(!auto)throw e
   }
  }
  const submit=action("Submit final exam",()=>finish(performance.now()>=until));area.append(submit);
  const tick=()=>{
   if(!area.isConnected||active!==a.id){clearInterval(interval);return}
   const s=Math.max(0,Math.ceil((until-performance.now())/1000));
   timer.textContent="Time left · "+Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
   if(!s){clearInterval(interval);finish(true)}
  };
  const interval=setInterval(tick,500);tick()
 }
 load(false).catch(()=>message.textContent="Could not check for an active exam. Click Start to retry.")
}
export function parseCues(raw){
 const t=s=>s.replace(",",".").split(":").reduce((n,x)=>n*60+Number(x),0);
 const cues=[];
 for(const block of raw.replace(/\r/g,"").split(/\n\s*\n/)){
  const m=block.match(/([\d:]+[.,]\d+)\s*-->\s*([\d:]+[.,]\d+)[^\n]*\n([\s\S]+)/);
  if(!m)continue;
  const start=t(m[1]),end=t(m[2]),text=m[3].replace(/<[^>]*>/g,"").trim();
  if(end>start&&text)cues.push({start,end,text})
 }
 return cues.sort((a,b)=>a.start-b.start)
}
export function transcript(box,list,entries,c,seek,bridge){
 const d=section(box,"Transcript and captions"),find=el("input"),lines=el("div"),summary=el("p");
 find.type="search";find.placeholder="Search transcript";find.setAttribute("aria-label",find.placeholder);
 lines.className="course-cues";d.append(summary,find,lines);
 let cues=[],last=-1,buttons=[];
 function draw(){
  const q=find.value.trim().toLowerCase();lines.replaceChildren();
  buttons=cues.map(x=>{
   const link=action(Math.floor(x.start/60)+":"+String(Math.floor(x.start%60)).padStart(2,"0")+"  "+x.text,()=>seek(x.start));
   if(!x.text.toLowerCase().includes(q))link.hidden=true;lines.append(link);return link
  });last=-1
 }
 find.oninput=draw;
 function load(){
  const e=entries[+list.value],raw=e.unit!=null?c.lessons[e.unit].transcript:c.transcript;
  cues=parseCues(raw||"");find.hidden=!cues.length;
  const end=entries.find(x=>x.id===e.id&&x.t>e.t)?.t??Infinity;
  bridge.text=cues.length?cues.filter(x=>x.end>e.t&&x.start<end).map(x=>x.text).join(" "):raw||"";
  summary.textContent=cues.length?cues.length+" synced captions · Select a line to seek.":raw||"No transcript supplied. YouTube captions are requested automatically when available. Use Show transcript on YouTube for the full text.";
  draw()
 }
 list.addEventListener("change",load);load();
 return {load,position(t){
  if(!d.open||!cues.length)return;
  const i=cues.findIndex(x=>t>=x.start&&t<x.end);if(last===i)return;
  buttons[last]?.removeAttribute("aria-current");last=i;
  if(buttons[i]){buttons[i].setAttribute("aria-current","true");if(!find.value&&!lines.matches(":hover"))lines.scrollTop=buttons[i].offsetTop-36}
 }}
}
export function importCaptions(parent,target){
 const label=el("label","Import authorized VTT, SRT or text file"),file=el("input"),msg=el("p");
 file.type="file";file.accept=".vtt,.srt,.txt";label.append(file);parent.append(label,msg);
 file.onchange=async()=>{
  const f=file.files[0];if(!f)return;
  if(f.size>750000){msg.textContent="Use a file under 750 KB.";return}
  const raw=await f.text(),count=parseCues(raw).length;
  if(!count&&!/\.txt$/i.test(f.name)){msg.textContent="No valid timestamps detected.";return}
  target.value=raw;msg.textContent=count?count+" captions loaded. Save the course to publish.":"Text loaded. Save to publish."
 }
}

async function awardPDF(r){
 const QR=(await import("https://cdn.jsdelivr.net/npm/qrcode@1.5.4/+esm")).default;
 const url=new URL("share.html",location.href);url.searchParams.set("course",r.id);
 const canvas=el("canvas");canvas.width=1684;canvas.height=1190;
 const g=canvas.getContext("2d"),ink="#122f47",teal="#04695d";
 function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
 function line(text,y,size,color=ink,bold=false){
  g.fillStyle=color;g.font=(bold?"bold ":"")+size+"px sans-serif";g.textAlign="center";g.fillText(text,842,y,1460)
 }
 rect(0,0,1684,1190,ink);rect(24,24,1636,1142,"white");rect(48,48,1588,1094,teal);rect(51,51,1582,1088,"white");
 line("F D E   /   M I S S I O N   2 0 2 7",152,32,teal,true);
 line("Certificate of completion",302,86,ink,true);
 line("Awarded to",401,36);line(r.recipient,508,79,teal,true);
 line("for passing the final examination in",610,36);
 line(r.title,698,53,ink,true);
 line("Approved on "+new Date(r.issued_at).toLocaleDateString("en-IN",{dateStyle:"long",timeZone:"Asia/Kolkata"}),775,31);
 const qr=el("canvas");await QR.toCanvas(qr,url.href,{width:232,margin:3});g.drawImage(qr,726,793);
 line("Scan to verify  /  "+r.id,1070,26,teal,true);
 const jpeg=atob(canvas.toDataURL("image/jpeg",.96).split(",")[1]),paint="q 842 0 0 595 0 0 cm /C Do Q";
 const parts=["<< /Type /Catalog /Pages 2 0 R >>","<< /Type /Pages /Kids [3 0 R] /Count 1 >>","<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /XObject << /C 4 0 R >> >> /Contents 5 0 R >>",
 "<< /Type /XObject /Subtype /Image /Width 1684 /Height 1190 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+jpeg.length+" >>\nstream\n"+jpeg+"\nendstream",
 "<< /Length "+paint.length+" >>\nstream\n"+paint+"\nendstream"];
 let doc="%PDF-1.4\n",index="xref\n0 6\n0000000000 65535 f \n";
 parts.forEach((x,i)=>{index+=String(doc.length).padStart(10,"0")+" 00000 n \n";doc+=(i+1)+" 0 obj\n"+x+"\nendobj\n"});
 doc+=index+"trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n"+doc.length+"\n%%EOF";
 return new Blob([Uint8Array.from(doc,x=>x.charCodeAt(0))],{type:"application/pdf"})
}
export async function issue(db,id){
 const r=await read(db.from("lms_certificates").select("*").eq("id",id).eq("status","Approved").single());
 const pdf=await awardPDF(r);
 const {error}=await db.storage.from("fde-approved-awards").upload(id+".pdf",pdf,{contentType:"application/pdf"});
 if(error&&Number(error.statusCode)!==409)throw error
}
export async function downloadAward(db,r){
 const {data}=await db.storage.from("fde-approved-awards").download(r.id+".pdf");
 const pdf=data||await awardPDF(r),a=el("a");
 a.download="Course-"+r.id+".pdf";a.href=URL.createObjectURL(pdf);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}

let recognizer;
export function autoTranscript(parent,file,target){
 const label=el("label"),opt=el("input"),status=el("p");opt.type="checkbox";
 label.append(opt," Automatically transcribe new English video uploads on this device");
 parent.append(label,el("small","Downloads Whisper Tiny and its browser runtime on first use. Review transcript accuracy before saving. For long videos or other languages import VTT or SRT."),status);
 let run=0;
 async function transcribe(){
  const video=file.files[0],current=++run;
  if(!video||!opt.checked){status.textContent="";return}
  if(video.size>52428800){status.textContent="File exceeds 50 MiB.";return}
  if(target.value&&!confirm("Replace the current transcript with a new transcription?")){opt.checked=false;return}
  target.dataset.busy="true";target.readOnly=true;
  try{
   status.textContent="Reading audio…";
   const audio=await new OfflineAudioContext(1,1,16000).decodeAudioData(await video.arrayBuffer());
   if(audio.duration>1800)throw Error("Use a video up to 30 minutes or import subtitles.");
   const samples=new Float32Array(audio.length);
   for(let i=0;i<audio.numberOfChannels;i++){
    const values=audio.getChannelData(i);
    for(let j=0;j<values.length;j++)samples[j]+=values[j]/audio.numberOfChannels
   }
   status.textContent="Loading the transcription model…";
   const {pipeline,env}=await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js");
   env.allowLocalModels=false;
   recognizer??=pipeline("automatic-speech-recognition","onnx-community/whisper-tiny.en",{device:"wasm",dtype:"q8"});
   const recognize=await recognizer;
   if(run!==current)return;
   status.textContent="Transcribing locally. Keep this page open.";
   const result=await recognize(samples,{return_timestamps:true,chunk_length_s:30,stride_length_s:5});
   if(run!==current)return;
   const stamp=n=>new Date(Math.round(n*1000)).toISOString().slice(11,23);
   const lines=(result.chunks||[]).filter(x=>x.timestamp&&x.text.trim()).map(x=>stamp(x.timestamp[0])+" --> "+stamp(x.timestamp[1]??audio.duration)+"\n"+x.text.trim());
   if(!lines.length&&!result.text.trim())throw Error("No speech detected.");
   target.value=lines.length?"WEBVTT\n\n"+lines.join("\n\n"):result.text;
   status.textContent="Transcript ready. Review the text and save the course."
  }catch(e){recognizer=null;status.textContent="Could not transcribe. "+e.message+" You can import a caption file."}
  finally{if(run===current){target.readOnly=false;delete target.dataset.busy}}
 }
 function change(){target.readOnly=false;delete target.dataset.busy;transcribe()}
 file.addEventListener("change",change);opt.onchange=change
}
