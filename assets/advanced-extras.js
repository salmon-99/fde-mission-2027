(function(){
"use strict";
const OLLAMA="http://127.0.0.1:11434";
const safe=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const localDate=(value=new Date())=>{const d=new Date(value);d.setHours(12,0,0,0);return d.toLocaleDateString("en-CA");};
let monthOffset=0,recognition=null,interimTranscript="";
function quizPage(){
 const q=state.generatedQuiz,models=state.quizModels||[];
 return '<div class="hero"><div>LOCAL AI · QUIZ BUILDER</div><h1>Generate a topic quiz</h1><p>Create multiple-choice practice from Ollama running locally on your computer.</p></div><div class="card"><form class="adv-form" onsubmit="generateTopicQuiz(event)"><input name="topic" required placeholder="Topic, e.g. Java collections or graph BFS" value="'+safe(state.quizTopic||"")+'"><select name="count"><option value="3">3 questions</option><option value="5">5 questions</option><option value="8">8 questions</option></select><select id="quiz-model" name="model">'+(models.length?models.map(x=>'<option value="'+safe(x)+'" '+(state.quizModel===x?"selected":"")+'>'+safe(x)+'</option>').join(""):'<option value="">Load local models first</option>')+'</select><button type="button" class="secondary" onclick="loadQuizModels()">Load local models</button><button type="submit" '+(state.quizBusy?"disabled":"")+'>'+(state.quizBusy?"Generating…":"Generate quiz")+'</button></form><p class="muted">Quiz prompts and answers go only to Ollama on this computer. No hosted AI API is used.</p>'+(state.quizStatus?'<p class="adv-feedback">'+safe(state.quizStatus)+'</p>':'')+'</div>'+(q?'<div class="card"><h2>'+safe(q.topic)+' quiz</h2><form onsubmit="submitTopicQuiz(event)">'+q.questions.map((item,i)=>'<fieldset class="adv-quiz-question"><legend>'+(i+1)+'. '+safe(item.question)+'</legend>'+item.choices.map((choice,j)=>'<label><input required type="radio" name="q'+i+'" value="'+j+'"><span>'+safe(choice)+'</span></label>').join("")+'</fieldset>').join("")+'<button type="submit">Submit quiz</button></form></div>':'')+(state.quizResult?'<div class="card"><h2>Latest result</h2><div class="metric">'+safe(state.quizResult.score)+'%</div><p>'+safe(state.quizResult.correct)+' of '+safe(state.quizResult.total)+' correct · '+safe(state.quizResult.topic)+'</p></div>':'');
}
async function loadQuizModels(){
 try{const response=await fetch(OLLAMA+"/api/tags");if(!response.ok)throw new Error();const data=await response.json();state.quizModels=(data.models||[]).map(x=>x.name);state.quizStatus=state.quizModels.length?"Local models ready.":"No Ollama models found.";save();render();}
 catch{state.quizStatus="Cannot reach Ollama. Start it on this computer and allow the website origin in OLLAMA_ORIGINS.";save();render();}
}
async function generateTopicQuiz(event){
 event.preventDefault();const form=event.currentTarget,topic=form.elements.topic.value.trim(),count=Number(form.elements.count.value)||3,model=form.elements.model.value;
 state.quizTopic=topic;state.quizModel=model;
 if(!model){state.quizStatus="Load a local Ollama model first.";save();render();return;}
 state.quizBusy=true;state.quizStatus="Generating topic questions locally…";save();render();
 try{
  const prompt='Write exactly '+count+' original multiple-choice questions about '+topic+'. Return only a JSON array, no markdown. Each object must have keys question (string), choices (array of exactly 4 strings), answer (zero-based integer), and explanation (string). Ensure one unambiguous correct answer.';
  const response=await fetch(OLLAMA+"/api/generate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:model,prompt:prompt,stream:false,format:"json"})});
  if(!response.ok)throw new Error("Ollama request failed");
  const data=await response.json();let raw=String(data.response||"").replace(/\u0060\u0060\u0060(?:json)?/gi,"").trim();
  const first=raw.indexOf("[");const last=raw.lastIndexOf("]");
  if(first<0||last<=first)throw new Error("The model did not return a quiz in the expected format");
  const questions=JSON.parse(raw.slice(first,last+1)).filter(q=>typeof q.question==="string"&&Array.isArray(q.choices)&&q.choices.length===4&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<4);
  if(!questions.length)throw new Error("The model returned no usable questions");
  state.generatedQuiz={topic:topic,questions:questions,createdAt:Date.now()};state.quizStatus="Quiz ready.";state.quizResult=null;
 }catch(error){state.quizStatus=error.message||"Quiz generation failed."}
 finally{state.quizBusy=false;save();render();}
}
function submitTopicQuiz(event){
 event.preventDefault();const quiz=state.generatedQuiz;if(!quiz)return;const form=event.currentTarget;let correct=0;
 quiz.questions.forEach((q,i)=>{if(Number(new FormData(form).get("q"+i))===q.answer)correct++;});
 state.quizResult={topic:quiz.topic,correct:correct,total:quiz.questions.length,score:Math.round(correct/quiz.questions.length*100),date:new Date().toLocaleDateString()};
 state.aiQuizAttempts=state.aiQuizAttempts||[];state.aiQuizAttempts.push(state.quizResult);if(typeof markReadinessActivity==='function')markReadinessActivity();save();render();
}
function streakCalendarPage(){
 const now=new Date(),view=new Date(now.getFullYear(),now.getMonth()+monthOffset,1,12),year=view.getFullYear(),month=view.getMonth(),firstOffset=(view.getDay()+6)%7,daysInMonth=new Date(year,month+1,0).getDate();
 const active=new Set(state.readinessDays||[]), cells=[];
 for(let i=0;i<42;i++){const day=i-firstOffset+1;if(day<1||day>daysInMonth)cells.push('<span class="streak-cell outside"></span>');else{const key=localDate(new Date(year,month,day,12));cells.push('<span class="streak-cell '+(active.has(key)?"active":"")+(key===localDate()?" today":"")+'" title="'+safe(key)+'">'+day+'</span>');}}
 const start=new Date(now);start.setHours(12,0,0,0);start.setDate(start.getDate()-6);
 const week=Array.from({length:7},(_,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);const key=localDate(d);return {key:key,label:d.toLocaleDateString(undefined,{weekday:"short"}),count:active.has(key)?1:0};});
 const monthActive=Array.from(active).filter(x=>x.startsWith(year+"-"+String(month+1).padStart(2,"0"))).length;
 return '<div class="hero"><div>CONSISTENCY</div><h1>Study streak calendar</h1><p>Days with study activity are highlighted from your saved topic, task, and quiz progress.</p></div><div class="grid"><div class="card"><div class="muted">Current streak</div><div class="metric">'+(typeof readinessStudyStreak==="function"?readinessStudyStreak():0)+' days</div></div><div class="card"><div class="muted">Active days this month</div><div class="metric">'+monthActive+'</div></div><div class="card"><div class="muted">Last 7 days</div><div class="metric">'+week.reduce((n,x)=>n+x.count,0)+' days</div></div></div><div class="card"><div class="adv-row"><button class="secondary" onclick="changeStreakMonth(-1)">← Previous</button><h2>'+safe(view.toLocaleDateString(undefined,{month:"long",year:"numeric"}))+'</h2><button class="secondary" onclick="changeStreakMonth(1)">Next →</button></div><div class="streak-calendar-grid">'+["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(x=>'<b>'+x+'</b>').join("")+cells.join("")+'</div></div><div class="card"><h2>Study activity · last seven days</h2><div class="streak-week-bars">'+week.map(x=>'<div><span class="streak-bar-track"><i style="height:'+(x.count?100:8)+'%"></i></span><b>'+x.label+'</b><small>'+(x.count?"Studied":"No activity")+'</small></div>').join("")+'</div></div>';
}
function changeStreakMonth(delta){monthOffset+=delta;render();}
function enableApplicationReminders(){
 if(!("Notification" in window)){alert("This browser does not support notifications.");return;}
 Notification.requestPermission().then(permission=>{if(permission!=="granted"){alert("Allow notifications to enable follow-up reminders.");return;}state.applicationReminders=true;save();checkApplicationFollowUps();alert("Application reminders are enabled while this website is open.");});
}
function checkApplicationFollowUps(){
 if(!state.applicationReminders||!("Notification" in window)||Notification.permission!=="granted")return;
 const today=localDate();let changed=false;
 (state.jobs||[]).forEach(job=>{if(job.followUp&&job.followUp<=today&&job.followUpRemindedFor!==today){new Notification("Application follow-up",{body:(job.company||"Company")+(job.role?" · "+job.role:"")+" — follow-up due "+job.followUp});job.followUpRemindedFor=today;changed=true;}});
 if(changed)save();
}
setInterval(checkApplicationFollowUps,60000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)checkApplicationFollowUps();});checkApplicationFollowUps();
function startInterviewSpeech(){
 const Engine=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Engine){alert("Speech recognition is unavailable in this browser. You can type your answer instead.");return;}
 if(recognition){recognition.stop();recognition=null;}
 const output=document.getElementById("interview-answer"),status=document.getElementById("speech-status");if(!output)return;
 recognition=new Engine();recognition.lang=navigator.language||"en-IN";recognition.continuous=true;recognition.interimResults=true;interimTranscript=output.value?output.value.trim()+" ":"";
 recognition.onstart=()=>{if(status)status.textContent="Listening…"};
 recognition.onresult=event=>{let finalText="",interim="";for(let i=event.resultIndex;i<event.results.length;i++){const piece=event.results[i][0].transcript;if(event.results[i].isFinal)finalText+=piece+" ";else interim+=piece;}if(finalText)interimTranscript+=finalText;output.value=interimTranscript+interim;state.interviewDraft=output.value;save();if(status)status.textContent="Listening… click Stop when finished.";};
 recognition.onerror=event=>{if(status)status.textContent="Speech input: "+event.error;};
 recognition.onend=()=>{if(status)status.textContent="Speech input stopped. Review or edit the transcript.";recognition=null;};
 try{recognition.start();}catch{if(status)status.textContent="Speech input could not start. Try again.";}
}
function stopInterviewSpeech(){if(recognition){recognition.stop();recognition=null;}const status=document.getElementById("speech-status");if(status)status.textContent="Speech input stopped.";}
const base=window.advancedFeaturePage;
window.advancedFeaturePage=function(page){
 if(page==="AI Quiz Generator")return quizPage();
 if(page==="Study Streak Calendar")return streakCalendarPage();
 return base?base(page):'<div class="card">Feature unavailable.</div>';
};
window.loadQuizModels=loadQuizModels;window.generateTopicQuiz=generateTopicQuiz;window.submitTopicQuiz=submitTopicQuiz;window.changeStreakMonth=changeStreakMonth;
window.enableApplicationReminders=enableApplicationReminders;window.startInterviewSpeech=startInterviewSpeech;window.stopInterviewSpeech=stopInterviewSpeech;
})();