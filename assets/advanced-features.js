(function(){
"use strict";
const OLLAMA="http://127.0.0.1:11434";
const questions=[
 {type:"Technical",q:"A production API becomes slow during peak traffic. How would you investigate and improve it?"},
 {type:"Technical",q:"Design a service that accepts uploaded documents and lets users search them later. What would you build first?"},
 {type:"Technical",q:"A database query is slow after a release. Explain your debugging process."},
 {type:"Behavioral",q:"Tell me about a time you took ownership of a difficult problem. What did you do and what changed?"},
 {type:"Behavioral",q:"Describe a disagreement with a teammate or customer and how you resolved it."},
 {type:"FDE",q:"A customer says an AI feature is inaccurate and does not trust the results. How would you respond?"},
 {type:"FDE",q:"You have two days on site with a customer and unclear requirements. What would you do first?"},
 {type:"System Design",q:"Design a reliable notification system that can handle retries without sending duplicate messages."}
];
const safe=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const localDate=(date=new Date())=>{const d=new Date(date);d.setHours(12,0,0,0);return d.toLocaleDateString("en-CA");};
const safeHref=value=>{if(!String(value||"").trim())return "";try{const url=new URL(value,location.href);return ["http:","https:"].includes(url.protocol)?url.href:"";}catch{return "";}};
function allTracks(){return typeof readinessTrackList==="function"?readinessTrackList():[];}
function trackProgress(track){return typeof readinessProgress==="function"?readinessProgress(track):{done:0,total:0,pct:0};}
function interviewPage(){
 const picked=questions.find(x=>x.q===state.interviewQuestion)||questions[0];
 const history=(state.interviewHistory||[]).slice(-5).reverse();
 return '<div class="hero"><div>LOCAL AI · INTERVIEW PRACTICE</div><h1>Practice one question at a time</h1><p>Get private feedback from Ollama running on your computer, or use the built-in answer checklist.</p></div><div class="card"><div class="adv-row"><label>Question type<select id="interview-type" onchange="setInterviewType(this.value)">'+["Technical","Behavioral","FDE","System Design"].map(x=>'<option '+(x===picked.type?"selected":"")+'>'+x+'</option>').join("")+'</select></label><button onclick="newInterviewQuestion()">New question</button></div><div class="adv-question">'+safe(picked.q)+'</div><label class="adv-label">Your answer<textarea id="interview-answer" rows="8" placeholder="Explain your approach, trade-offs, actions, and results...">'+safe(state.interviewDraft||"")+'</textarea></label><div class="adv-row"><button type="button" onclick="startInterviewSpeech()">🎙 Start speech input</button><button type="button" class="secondary" onclick="stopInterviewSpeech()">Stop</button><span id="speech-status" class="muted">Speech input is optional.</span></div><p class="muted">Your browser may process microphone audio through its speech service. This site stores the transcript in this browser, not the audio.</p><div class="adv-row"><select id="interview-model" onchange="state.interviewModel=this.value;save()"><option value="">Built-in feedback checklist</option></select><button class="secondary" onclick="loadInterviewModels()">Load local AI models</button><button onclick="reviewInterviewAnswer()">Review answer</button></div><p class="muted">Local AI works only when Ollama is running on this device. The answer stays in this browser.</p><div id="interview-feedback">'+(state.interviewFeedback?'<div class="adv-feedback"><b>Latest feedback</b><p>'+safe(state.interviewFeedback)+'</p></div>':'')+'</div></div><div class="card"><h2>Recent practice</h2>'+(history.length?history.map(x=>'<details><summary>'+safe(x.type)+' · '+safe(x.date)+' · '+x.words+' words</summary><p>'+safe(x.question)+'</p><p>'+safe(x.feedback)+'</p></details>').join(""):'<p class="muted">Your reviewed answers will appear here.</p>')+'</div>';
}
function setInterviewType(type){const q=questions.find(x=>x.type===type);if(q){state.interviewQuestion=q.q;save();render();}}
function newInterviewQuestion(){const type=document.getElementById("interview-type")?.value||"Technical";const list=questions.filter(x=>x.type===type);const current=state.interviewQuestion;const next=list.find(x=>x.q!==current)||list[0];state.interviewQuestion=next.q;state.interviewDraft="";state.interviewFeedback="";save();render();}
async function loadInterviewModels(){
 const select=document.getElementById("interview-model");if(!select)return;
 select.innerHTML='<option value="">Loading local models…</option>';
 try{const response=await fetch(OLLAMA+"/api/tags");if(!response.ok)throw new Error("Ollama is not responding");const data=await response.json();const models=data.models||[];select.innerHTML=models.length?models.map(m=>'<option value="'+safe(m.name)+'">'+safe(m.name)+'</option>').join(""):'<option value="">No local models found</option>';if(state.interviewModel)select.value=state.interviewModel;}
 catch{select.innerHTML='<option value="">Built-in feedback checklist</option>';alert('Could not connect to Ollama. Start Ollama locally and allow this website origin in OLLAMA_ORIGINS.');}
}
function rubricFeedback(answer){
 const words=answer.trim().split(/\s+/).filter(Boolean).length;
 const hasAction=/\b(I|we)\s+(built|measured|tested|investigated|designed|shipped|reduced|improved|asked|validated|deployed|resolved)\b/i.test(answer);
 const hasResult=/\b(result|impact|improved|reduced|increased|measured|customer|latency|users|percent|%)\b/i.test(answer);
 const hasTradeoff=/\b(trade.?off|risk|alternative|constraint|because|however)\b/i.test(answer);
 const tips=[];if(words<70)tips.push("Add more detail: explain the steps you would take and why.");if(!hasAction)tips.push("Use specific action verbs and make your personal contribution clear.");if(!hasResult)tips.push("State how you measured the outcome or what changed for the user.");if(!hasTradeoff)tips.push("Mention one trade-off, risk, or alternative you considered.");if(!tips.length)tips.push("Good structure. Tighten the answer and keep the result measurable.");
 return "Built-in checklist (not an AI model): "+words+" words. "+tips.join(" ");
}
async function reviewInterviewAnswer(){
 const answer=document.getElementById("interview-answer")?.value.trim()||"";
 if(!answer){alert("Write an answer first.");return;}
 state.interviewDraft=answer;const select=document.getElementById("interview-model"),model=select?.value||"";
 let feedback=rubricFeedback(answer);
 if(model){
  try{
   const q=questions.find(x=>x.q===state.interviewQuestion)||questions[0];
   const prompt="Act as a concise placement interviewer. Give specific, fair feedback on this "+q.type+" answer. Use: strengths, missing details, one improvement, and a stronger outline. Do not invent facts. Question: "+q.q+" Answer: "+answer;
   const response=await fetch(OLLAMA+"/api/generate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:model,prompt:prompt,stream:false})});
   if(!response.ok)throw new Error("Local model request failed");
   const data=await response.json();feedback=data.response||feedback;state.interviewModel=model;
  }catch(error){feedback+=" Ollama could not respond, so the built-in checklist is shown instead.";}
 }
 state.interviewFeedback=feedback;state.interviewHistory=state.interviewHistory||[];
 state.interviewHistory.push({type:(questions.find(x=>x.q===state.interviewQuestion)||questions[0]).type,question:state.interviewQuestion,answer:answer,feedback:feedback,words:answer.split(/\s+/).filter(Boolean).length,date:new Date().toLocaleDateString()});
 save();render();
}

function analyticsPage(){
 const tracks=allTracks().map(track=>({track:track,progress:trackProgress(track),attempts:(state.readinessAttempts||[]).filter(x=>x.trackId===track.id)})).sort((a,b)=>a.progress.pct-b.progress.pct);
 const attempts=state.readinessAttempts||[],average=attempts.length?Math.round(attempts.reduce((n,x)=>n+x.score,0)/attempts.length):0;
 const weakTopics=allTracks().flatMap(track=>(track.topics||[]).map((topic,index)=>({track:track,topic:topic,index:index})).filter(item=>!state.readinessChecks?.[item.track.id+":"+item.index])).slice(0,10);
 return '<div class="hero"><div>PLACEMENT ANALYTICS</div><h1>Find your next improvement</h1><p>Track completion and mock-test results guide your practice priorities.</p></div><div class="grid"><div class="card"><div class="muted">Overall topic completion</div><div class="metric">'+(typeof readinessSummary==="function"?readinessSummary().pct:0)+'%</div></div><div class="card"><div class="muted">Mock tests completed</div><div class="metric">'+attempts.length+'</div></div><div class="card"><div class="muted">Average mock score</div><div class="metric">'+(attempts.length?average+"%":"—")+'</div></div></div><div class="card"><h2>Track-by-track progress</h2>'+tracks.map(item=>'<div class="adv-analytics-row"><div><b>'+safe(item.track.title)+'</b><small>'+item.progress.done+'/'+item.progress.total+' topics · '+item.attempts.length+' mock attempts</small></div><strong>'+item.progress.pct+'%</strong><progress max="100" value="'+item.progress.pct+'"></progress></div>').join("")+'</div><div class="card"><h2>Weak topics to prioritize</h2>'+(weakTopics.length?weakTopics.map(item=>'<div class="adv-revision-row"><div><b>'+safe(item.topic.name)+'</b><small>'+safe(item.track.title)+' · '+safe(item.topic.level)+'</small></div><button onclick="openReadinessPractice(\''+item.track.id+'\')">Practice</button></div>').join(""):'<p class="muted">All topics are complete.</p>')+'</div><div class="card"><h2>Practice recommendations</h2><ol>'+tracks.slice(0,3).map(item=>'<li>Spend a focused session on <b>'+safe(item.track.title)+'</b> ('+item.progress.pct+'% complete).</li>').join("")+(attempts.length?'<li>Review your lowest mock score ('+Math.min(...attempts.map(x=>x.score))+'%) and retry that track.</li>':'<li>Complete a mock test to add score-based feedback.</li>')+'</ol></div>';
}

function weeklyCalendarPage(){
 const events=state.studyEvents||[],today=new Date();today.setHours(12,0,0,0);const day=today.getDay(),monday=new Date(today);monday.setDate(today.getDate()+(day===0?-6:1-day));
 const days=Array.from({length:7},(_,i)=>{const d=new Date(monday);d.setDate(monday.getDate()+i);const key=localDate(d);return {date:key,label:d.toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"}),events:events.filter(x=>x.date===key)};});
 return '<div class="hero"><div>WEEKLY PLANNER</div><h1>Study calendar</h1><p>Plan sessions and keep upcoming deadlines in one view.</p></div><div class="card"><form class="adv-form" onsubmit="addStudyEvent(event)"><input name="title" required placeholder="Study session or task"><input name="date" type="date" required value="'+localDate()+'"><select name="category"><option>DSA</option><option>Java / Spring</option><option>AI / ML</option><option>System Design</option><option>Interview</option><option>Other</option></select><input name="duration" type="number" min="15" step="15" value="60" aria-label="Duration in minutes"><button type="submit">Add session</button></form></div><div class="adv-calendar">'+days.map(day=>'<section><h2>'+safe(day.label)+'</h2>'+(day.events.length?day.events.map(ev=>'<article><b>'+safe(ev.title)+'</b><small>'+safe(ev.category)+' · '+ev.duration+' min</small><button class="secondary" onclick="removeStudyEvent(\''+ev.id+'\')">Remove</button></article>').join(""):'<p class="muted">No sessions planned.</p>')+'</section>').join("")+'</div>';
}
function addStudyEvent(e){e.preventDefault();const f=e.currentTarget;state.studyEvents=state.studyEvents||[];state.studyEvents.push({id:"event-"+Date.now(),title:f.elements.title.value.trim(),date:f.elements.date.value,category:f.elements.category.value,duration:Number(f.elements.duration.value)||60});save();render();}
function removeStudyEvent(id){state.studyEvents=(state.studyEvents||[]).filter(x=>x.id!==id);save();render();}
function applicationPage(){
 const items=state.jobs||[];
 const counts=["Saved","Applied","Assessment","Interview","Offer","Rejected"].map(status=>[status,items.filter(x=>x.status===status).length]);
 return '<div class="hero"><div>CAREER PIPELINE</div><h1>Application tracker</h1><p>Track roles, stages, follow-ups, and interview dates.</p></div><div class="grid">'+counts.map(x=>'<div class="card"><div class="muted">'+x[0]+'</div><div class="metric">'+x[1]+'</div></div>').join("")+'</div><div class="card"><form class="adv-form" onsubmit="addTrackedApplication(event)"><input name="company" required placeholder="Company"><input name="role" required placeholder="Role"><select name="status">'+["Saved","Applied","Assessment","Interview","Offer","Rejected"].map(x=>'<option>'+x+'</option>').join("")+'</select><input name="applied" type="date" aria-label="Applied date"><input name="followUp" type="date" aria-label="Follow-up date"><input name="url" type="url" placeholder="Job link"><button type="submit">Add application</button></form><p><button class="secondary" type="button" onclick="enableApplicationReminders()">Enable follow-up reminders</button></p></div><div class="card tablewrap"><table><thead><tr><th>Company / role</th><th>Stage</th><th>Applied</th><th>Follow-up</th><th>Job link</th><th>Notes</th></tr></thead><tbody>'+items.map((x,i)=>'<tr><td><b>'+safe(x.company)+'</b><small>'+safe(x.role)+'</small></td><td><select onchange="updateApplication('+i+',\'status\',this.value)">'+["Saved","Applied","Assessment","Interview","Offer","Rejected"].map(status=>'<option '+(status===x.status?"selected":"")+'>'+status+'</option>').join("")+'</select></td><td>'+safe(x.applied||"—")+'</td><td><input type="date" value="'+safe(x.followUp||"")+'" onchange="updateApplication('+i+',\'followUp\',this.value)"></td><td>'+(safeHref(x.url)?'<a href="'+safe(safeHref(x.url))+'" target="_blank" rel="noopener">Open ↗</a>':"—")+'</td><td><textarea placeholder="Notes" oninput="updateApplication('+i+',\'notes\',this.value)">'+safe(x.notes||"")+'</textarea></td></tr>').join("")+'</tbody></table></div>';
}
function addTrackedApplication(e){e.preventDefault();const f=e.currentTarget;state.jobs=state.jobs||[];state.jobs.push({company:f.elements.company.value.trim(),role:f.elements.role.value.trim(),status:f.elements.status.value,applied:f.elements.applied.value||localDate(),followUp:f.elements.followUp.value,url:safeHref(f.elements.url.value.trim()),notes:""});save();render();}
function updateApplication(i,key,value){if(!state.jobs?.[i])return;state.jobs[i][key]=value;save();}
function resumeCheckerPage(){
 return '<div class="hero"><div>PRIVATE · IN-BROWSER CHECK</div><h1>Resume readiness checker</h1><p>Paste resume text for a local checklist of sections, measurable impact, and role keywords. This is not a guarantee of ATS results.</p></div><div class="card"><textarea id="resume-text" class="adv-resume" placeholder="Paste resume text here. You can also load a plain text (.txt) file." oninput="state.resumeDraft=this.value;save()">'+safe(state.resumeDraft||"")+'</textarea><div class="adv-row"><input type="file" accept=".txt,text/plain" onchange="loadResumeText(event)"><button onclick="checkResume()">Check resume</button></div><div id="resume-results">'+(state.resumeResults||"")+'</div></div>';
}
function loadResumeText(e){const file=e.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=function(){state.resumeDraft=String(reader.result||"");save();render();};reader.readAsText(file);}
function checkResume(){
 const text=(document.getElementById("resume-text")?.value||"").trim();if(!text){alert("Paste your resume text first.");return;}
 state.resumeDraft=text;const words=text.split(/\s+/).filter(Boolean).length;
 const sections=[["Contact details",/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(text)||/\b\+?[0-9][0-9() .-]{7,}\b/.test(text)],["Experience",/experience|employment|internship/i.test(text)],["Education",/education|university|college|bachelor|degree/i.test(text)],["Skills",/skills|technologies|technical/i.test(text)],["Projects",/projects/i.test(text)],["Measurable impact",/\b\d+(?:\.\d+)?\s*(?:%|x|ms|users|hours|days|requests|records)\b/i.test(text)],["Action verbs",/\b(built|designed|implemented|improved|deployed|automated|led|optimized|delivered|analyzed)\b/i.test(text)],["FDE / engineering terms",/\b(api|customer|client|java|spring|sql|react|cloud|ai|machine learning|deployment)\b/i.test(text)]];
 const passed=sections.filter(x=>x[1]).length;state.resumeResults='<div class="adv-resume-score"><b>'+Math.round(passed/sections.length*100)+'% checklist coverage</b><span>'+words+' words</span></div><ul>'+sections.map(x=>'<li class="'+(x[1]?'pass':'miss')+'">'+(x[1]?'✓ ':'○ ')+safe(x[0])+'</li>').join("")+'</ul><p class="muted">Review the missing items and keep every claim accurate. This check runs in your browser.</p>';
 save();render();
}
function spacedRevisionPage(){
 const entries=state.revisionSchedule||[],today=localDate();
 const due=entries.filter(x=>x.nextReview<=today),upcoming=entries.filter(x=>x.nextReview>today).sort((a,b)=>a.nextReview.localeCompare(b.nextReview));
 return '<div class="hero"><div>SPACED REVISION</div><h1>Review at the right interval</h1><p>Schedule completed topics and revise them after 1, 3, 7, then 14 days.</p></div><div class="card"><button onclick="seedRevisionQueue()">Schedule completed topics</button><p class="muted">Your completed readiness topics are added once; reviewed topics move to their next interval.</p></div><div class="card"><h2>Due today · '+due.length+'</h2>'+(due.length?due.map(x=>'<div class="adv-revision-row"><div><b>'+safe(x.topic)+'</b><small>'+safe(x.track)+' · Review '+(x.reviewCount+1)+'</small></div><button onclick="completeRevision(\''+safe(x.id)+'\')">Reviewed today</button></div>').join(""):'<p class="muted">Nothing due today.</p>')+'</div><div class="card"><h2>Coming up</h2>'+(upcoming.length?upcoming.map(x=>'<div class="adv-revision-row"><div><b>'+safe(x.topic)+'</b><small>'+safe(x.track)+'</small></div><span>'+safe(x.nextReview)+'</span></div>').join(""):'<p class="muted">No upcoming reviews.</p>')+'</div>';
}
function seedRevisionQueue(){
 state.revisionSchedule=state.revisionSchedule||[];const existing=new Set(state.revisionSchedule.map(x=>x.id));
 allTracks().forEach(track=>(track.topics||[]).forEach((topic,i)=>{const key=track.id+":"+i;if(state.readinessChecks?.[key]&&!existing.has(key)){state.revisionSchedule.push({id:key,track:track.title,topic:topic.name,reviewCount:0,nextReview:localDate()});existing.add(key);}}));
 save();render();
}
function completeRevision(id){const entry=(state.revisionSchedule||[]).find(x=>x.id===id);if(!entry)return;const intervals=[1,3,7,14];entry.reviewCount=Math.min((entry.reviewCount||0)+1,intervals.length);const d=new Date();d.setDate(d.getDate()+intervals[entry.reviewCount-1]);entry.nextReview=localDate(d);save();render();}
window.advancedFeaturePage=function(page){
 if(page==="Advanced Interview Practice")return interviewPage();
 if(page==="Weak Topic Analytics")return analyticsPage();
 if(page==="Weekly Calendar")return weeklyCalendarPage();
 if(page==="Application Tracker")return applicationPage();
 if(page==="Resume Checker")return resumeCheckerPage();
 if(page==="Spaced Revision")return spacedRevisionPage();
 return '<div class="card"><h2>Feature not found</h2></div>';
};
window.setInterviewType=setInterviewType;window.newInterviewQuestion=newInterviewQuestion;window.loadInterviewModels=loadInterviewModels;window.reviewInterviewAnswer=reviewInterviewAnswer;
window.addStudyEvent=addStudyEvent;window.removeStudyEvent=removeStudyEvent;window.addTrackedApplication=addTrackedApplication;window.updateApplication=updateApplication;
window.loadResumeText=loadResumeText;window.checkResume=checkResume;window.seedRevisionQueue=seedRevisionQueue;window.completeRevision=completeRevision;
})();