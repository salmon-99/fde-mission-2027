// Import a local study source into the existing roadmap draft editor.
const CDN="https://cdn.jsdelivr.net/npm/";
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
let tess,whisper;
async function tesseract(){
 if(window.Tesseract)return window.Tesseract;
 tess??=new Promise((resolve,reject)=>{
  const script=el("script");script.src=CDN+"tesseract.js@5.1.1/dist/tesseract.min.js";
  script.onload=()=>window.Tesseract?resolve(window.Tesseract):reject(Error("OCR could not initialize."));
  script.onerror=()=>reject(Error("Could not download OCR tools."));document.head.append(script)
 }).catch(e=>{tess=null;throw e});
 return tess
}
async function imageText(images,status){
 const api=await tesseract();status.textContent="Loading English OCR model…";
 const worker=await api.createWorker("eng",1);let out=[];
 try{for(const [i,image] of images.entries()){
  status.textContent="Scanning image "+(i+1)+" of "+images.length+"…";
  const result=await worker.recognize(image);out.push(result.data.text||"")
 }}finally{await worker.terminate()}
 return out.join("\n")
}
async function pdfText(file,status){
 const pdfjs=await import(CDN+"pdfjs-dist@4.10.38/build/pdf.min.mjs");
 pdfjs.GlobalWorkerOptions.workerSrc=CDN+"pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";
 const pdf=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise;
 let parts=[],scans=[];
 try{
  for(let i=1;i<=Math.min(pdf.numPages,20);i++){
   status.textContent="Reading PDF page "+i+"…";
   const page=await pdf.getPage(i),content=await page.getTextContent();
   const text=content.items.map(x=>x.str+(x.hasEOL?"\n":" ")).join("");
   if(text.trim().length>20)parts.push(text);
   else{
    const base=page.getViewport({scale:1}),viewport=page.getViewport({scale:Math.min(2,1800/base.width)});
    const canvas=el("canvas");canvas.width=viewport.width;canvas.height=viewport.height;
    await page.render({canvasContext:canvas.getContext("2d"),viewport}).promise;scans.push(canvas)
   }
  }
  if(scans.length)parts.push(await imageText(scans,status));
  return parts.join("\n")
 }finally{await pdf.destroy()}
}
async function videoFrames(file,status){
 const video=el("video"),url=URL.createObjectURL(file);video.muted=true;video.preload="auto";video.src=url;
 const wait=event=>new Promise((resolve,reject)=>{
  const done=()=>{clearTimeout(timer);video.removeEventListener("error",bad);resolve()};
  const bad=()=>{clearTimeout(timer);video.removeEventListener(event,done);reject(Error("Video could not be decoded."))};
  const timer=setTimeout(bad,15000);video.addEventListener(event,done,{once:true});video.addEventListener("error",bad,{once:true})
 });
 try{
  await wait("loadedmetadata");if(!Number.isFinite(video.duration)||!video.videoWidth)throw Error("No video frames available.");
  const frames=[];
  for(let i=0;i<Math.min(6,Math.max(1,Math.ceil(video.duration/10)));i++){
   const total=Math.min(6,Math.max(1,Math.ceil(video.duration/10)));
   const ready=wait("seeked");video.currentTime=Math.min(video.duration-0.05,(i+0.5)*video.duration/total);await ready;
   const canvas=el("canvas"),scale=Math.min(1,1600/video.videoWidth);
   canvas.width=video.videoWidth*scale;canvas.height=video.videoHeight*scale;
   canvas.getContext("2d").drawImage(video,0,0,canvas.width,canvas.height);frames.push(canvas)
  }
  return await imageText(frames,status)
 }finally{video.removeAttribute("src");video.load();URL.revokeObjectURL(url)}
}
async function videoText(file,status){
 try{
  status.textContent="Reading video audio…";
  const audio=await new OfflineAudioContext(1,1,16000).decodeAudioData(await file.arrayBuffer());
  if(audio.duration>1800)throw Error("Use a video under 30 minutes.");
  const samples=new Float32Array(audio.length);
  for(let i=0;i<audio.numberOfChannels;i++){const ch=audio.getChannelData(i);for(let j=0;j<ch.length;j++)samples[j]+=ch[j]/audio.numberOfChannels}
  status.textContent="Loading English transcription model…";
  if(!whisper)whisper=(async()=>{
   const {pipeline,env}=await import(CDN+"@huggingface/transformers@3.7.2/dist/transformers.min.js");
   env.allowLocalModels=false;return pipeline("automatic-speech-recognition","onnx-community/whisper-tiny.en",{device:"wasm",dtype:"q8"})
  })().catch(e=>{whisper=null;throw e});
  const recognize=await whisper;status.textContent="Transcribing video locally…";
  const result=await recognize(samples,{chunk_length_s:30,stride_length_s:5});
  if(result.text?.trim().length>20)return result.text
 }catch(e){status.textContent="Audio transcription unavailable. Checking visible slides…"}
 return await videoFrames(file,status)
}
function draft(text,file){
 const cleaned=text.replace(/\r/g,"").replace(/^WEBVTT.*$/gm,"").replace(/^\s*\d+\s*$/gm,"")
  .replace(/^.*\d{2}:\d{2}.*-->.*$/gm,"").replace(/<[^>]*>/g,"").trim();
 let pieces=cleaned.split(/\n+|(?<=[.!?])\s+/).map(x=>x.replace(/^\s*(?:[-•*]|\d+[.)])\s*/,"").trim())
  .filter(x=>x.length>=9&&!/^\d+$/.test(x));
 const unique=[...new Set(pieces.map(x=>x.slice(0,160)))];
 if(!unique.length)throw Error("No readable text found. Try a clearer image or a text PDF.");
 const title=file.name.replace(/\.[^.]+$/,"").replace(/[_-]+/g," ").trim().slice(0,90)||"Imported roadmap";
 return {title,description:"Learning roadmap extracted from "+file.name.slice(0,180)+". Review the milestones before saving.",milestones:unique.slice(0,20)}
}
export function mountRoadmapImport(editor,form,onDraft){
 const box=el("section",null,"pr-import"),heading=el("h3","Scan a roadmap source"),
  help=el("p","Choose an image, PDF or video to create an editable draft. OCR and English transcription run on this device after downloading tools. Maximum 50 MB, 20 PDF pages or 30 minutes of video."),
  label=el("label","Choose file"),file=el("input"),status=el("p");
 file.type="file";file.accept="image/*,.pdf,application/pdf,video/*,.vtt,.srt,.txt";
 status.setAttribute("role","status");label.append(file);box.append(heading,help,label,status);editor.insertBefore(box,editor.querySelector(".pr-builder")||form);
 file.onchange=async()=>{
  const f=file.files[0];if(!f)return;
  file.disabled=true;
  try{
   if(f.size>52428800)throw Error("File exceeds 50 MB.");
   let text;
   if(f.type==="application/pdf"||/\.pdf$/i.test(f.name))text=await pdfText(f,status);
   else if(f.type.startsWith("image/"))text=await imageText([f],status);
   else if(f.type.startsWith("video/")||/\.(mp4|webm|mov)$/i.test(f.name))text=await videoText(f,status);
   else if(/\.(txt|vtt|srt)$/i.test(f.name))text=await f.text();
   else throw Error("Choose an image, PDF, video or caption file.");
   const d=draft(text,f);
   if(box.isConnected&&onDraft(d.title,d.description,d.milestones))status.textContent="Draft created. Review it below and select Save Roadmap.";
   else status.textContent="Draft was not replaced."
  }catch(e){status.textContent="Import failed. "+(e.message||"Try another file.")}
  finally{file.disabled=false;file.value=""}
 }
}
