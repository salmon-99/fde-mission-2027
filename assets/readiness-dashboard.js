// Placement-readiness dashboard and track-detail pages inspired by the supplied references.
let activeReadinessTrackId = null;
let readinessTab = "overview";

const readinessBaseTracks = [
  {
    id:"dsa", badge:"Core Track", title:"DSA101 - Data Structures & Algorithms",
    summary:"Build problem-solving speed with core data structures, algorithms and timed coding practice.",
    topics:[
      {name:"Arrays, Hashing & Two Pointers",level:"Easy",count:18},
      {name:"Sliding Window & Stack Patterns",level:"Easy",count:12},
      {name:"Binary Search on Answer",level:"Medium",count:10},
      {name:"Linked Lists, Trees & Tries",level:"Medium",count:20},
      {name:"Graphs: BFS, DFS & Dijkstra",level:"Hard",count:14},
      {name:"Dynamic Programming & Greedy",level:"Hard",count:22}
    ],
    focus:["Arrays & Strings","Dynamic Programming","Graphs & Trees","Blind 75"],
    companies:["Google","Amazon","Microsoft","Atlassian"],
    questions:[
      {q:"What is the worst-case time complexity of searching in a balanced binary search tree?",choices:["O(1)","O(log n)","O(n)","O(n log n)"],answer:1},
      {q:"Which data structure is primarily used to implement breadth-first search?",choices:["Stack","Queue","Priority queue","Hash set"],answer:1},
      {q:"Which technique stores results of overlapping subproblems?",choices:["Divide and conquer","Greedy","Dynamic programming","Backtracking"],answer:2}
    ]
  },
  {
    id:"aptitude", badge:"Round 1", title:"APT201 - Aptitude & Logical Reasoning",
    summary:"Practice quantitative aptitude, logical patterns, speed and accuracy under time limits.",
    topics:[
      {name:"Percentages, Ratios & Averages",level:"Easy",count:20},
      {name:"Number Series & Patterns",level:"Easy",count:15},
      {name:"Time, Speed & Distance",level:"Medium",count:18},
      {name:"Permutations & Probability",level:"Medium",count:14},
      {name:"Logical Deduction & Puzzles",level:"Hard",count:12},
      {name:"Timed Mixed Mock Sets",level:"Hard",count:10}
    ],
    focus:["Quantitative aptitude","Speed & logic","Data interpretation","Timed practice"],
    companies:["TCS","Infosys","Accenture","Cognizant"],
    questions:[
      {q:"A value increases from 80 to 100. What is the percentage increase?",choices:["20%","25%","30%","40%"],answer:1},
      {q:"Find the next number: 2, 6, 12, 20, 30, ...",choices:["36","40","42","44"],answer:2},
      {q:"If all coders are learners and some learners are mentors, which statement must be true?",choices:["All coders are mentors","Some mentors are coders","All coders are learners","No learner is a coder"],answer:2}
    ]
  },
  {
    id:"corecs", badge:"Technical", title:"CS301 - Core CS Fundamentals",
    summary:"Review OS, DBMS, computer networks and object-oriented programming for technical rounds.",
    topics:[
      {name:"OOP, SOLID & Design Basics",level:"Easy",count:16},
      {name:"SQL, Joins & Normalization",level:"Easy",count:18},
      {name:"Transactions, Indexes & ACID",level:"Medium",count:15},
      {name:"Processes, Threads & Scheduling",level:"Medium",count:15},
      {name:"Memory, Paging & Deadlocks",level:"Hard",count:12},
      {name:"HTTP, TCP/IP, DNS & TLS",level:"Hard",count:14}
    ],
    focus:["DBMS / SQL","Operating Systems","Computer Networks","OOP"],
    companies:["Google","Amazon","Oracle","Wipro"],
    questions:[
      {q:"Which property of ACID ensures committed changes survive a system failure?",choices:["Atomicity","Consistency","Isolation","Durability"],answer:3},
      {q:"What is a context switch?",choices:["Changing a database schema","Saving one process state and loading another","A DNS lookup","A thread deadlock"],answer:1},
      {q:"Which protocol provides reliable, ordered delivery?",choices:["UDP","TCP","DNS","ARP"],answer:1}
    ]
  },
  {
    id:"system", badge:"Technical", title:"SD401 - System Design & Scalability",
    summary:"Design reliable services and explain architecture choices, trade-offs and failure handling.",
    topics:[
      {name:"Requirements & Capacity Estimation",level:"Easy",count:8},
      {name:"APIs, Data Models & Caching",level:"Easy",count:10},
      {name:"Load Balancing & Rate Limits",level:"Medium",count:10},
      {name:"Queues, Retries & Idempotency",level:"Medium",count:8},
      {name:"Sharding, Replication & Consistency",level:"Hard",count:8},
      {name:"Architecture Case Studies",level:"Hard",count:12}
    ],
    focus:["Scalability","API design","Caching & queues","Reliability"],
    companies:["Atlassian","Amazon","Uber","Microsoft"],
    questions:[
      {q:"Why is an idempotency key useful for a payment API?",choices:["It encrypts the request","It prevents duplicate effects on retries","It speeds up DNS","It compresses the payload"],answer:1},
      {q:"What is a common use for a message queue?",choices:["Store passwords","Buffer work between producers and consumers","Replace all databases","Resolve hostnames"],answer:1},
      {q:"Which approach usually helps serve static content near users?",choices:["CDN","Write-through cache only","Database trigger","Thread lock"],answer:0}
    ]
  },
  {
    id:"profile", badge:"Profile", title:"PRJ501 - Projects, Resume & Portfolio",
    summary:"Turn project work into clear evidence with a polished resume, GitHub profile and demos.",
    topics:[
      {name:"Resume Structure & ATS Basics",level:"Easy",count:6},
      {name:"Project README & Architecture",level:"Easy",count:8},
      {name:"GitHub Repositories & Issues",level:"Medium",count:8},
      {name:"Project Metrics & Evidence",level:"Medium",count:6},
      {name:"Demo Story & Technical Walkthrough",level:"Hard",count:6},
      {name:"Portfolio Review & Refinement",level:"Hard",count:5}
    ],
    focus:["Resume & ATS","Portfolio projects","GitHub","Demo preparation"],
    companies:["Startup roles","Product teams","Service firms","FDE roles"],
    questions:[
      {q:"Which resume bullet is strongest?",choices:["Worked on a website","Built a REST API","Built a REST API with JWT and cut p95 latency from 420 ms to 180 ms","Used Java"],answer:2},
      {q:"What belongs in a useful project README?",choices:["Only screenshots","Setup, features, architecture and usage","Personal passwords","No install steps"],answer:1},
      {q:"What is the best way to describe an unmeasured improvement?",choices:["Invent a percentage","State the change and explain the evidence you do have","Hide the work","Claim it is the fastest"],answer:1}
    ]
  },
  {
    id:"hr", badge:"Final Round", title:"HR601 - HR & Behavioural Interview Prep",
    summary:"Prepare concise, honest examples for teamwork, ownership, conflict and customer-facing situations.",
    topics:[
      {name:"Tell Me About Yourself",level:"Easy",count:5},
      {name:"Strengths, Growth & Motivation",level:"Easy",count:5},
      {name:"STAR Story: Ownership",level:"Medium",count:6},
      {name:"Conflict, Feedback & Teamwork",level:"Medium",count:6},
      {name:"Customer Discovery & Communication",level:"Hard",count:5},
      {name:"Offer, Role & Career Questions",level:"Hard",count:5}
    ],
    focus:["STAR method","Communication","Ownership","Customer mindset"],
    companies:["All interview rounds","Product teams","Client-facing roles","FDE roles"],
    questions:[
      {q:"What does STAR stand for in a behavioural answer?",choices:["Situation, Task, Action, Result","Scope, Target, Aim, Review","Skill, Time, Approach, Response","Story, Thought, Answer, Reflection"],answer:0},
      {q:"What should you do if you do not know an interview answer?",choices:["Invent an answer","Explain your current understanding and reasoning","Change the topic","Blame the question"],answer:1},
      {q:"Which is the best way to discuss a team conflict?",choices:["Blame a teammate","Describe the issue, your actions and the outcome","Avoid giving context","Claim it never happens"],answer:1}
    ]
  }
];

function readinessStudyStreak(){
  const days=new Set(state.readinessDays||[]);
  let cursor=new Date();
  const todayKey=cursor.toISOString().slice(0,10);
  if(!days.has(todayKey))cursor.setDate(cursor.getDate()-1);
  let count=0;
  while(days.has(cursor.toISOString().slice(0,10))){count++;cursor.setDate(cursor.getDate()-1);}
  return count;
}
function markReadinessActivity(){
  state.readinessDays=state.readinessDays||[];
  const today=new Date().toISOString().slice(0,10);
  if(!state.readinessDays.includes(today))state.readinessDays.push(today);
}
function readinessSafeText(value){return String(value||'').replace(/[<>"']/g,'').trim()}
function readinessTrackList(){
  const edits=state.readinessTrackEdits||{};
  return readinessBaseTracks.map(function(track){return Object.assign({},track,edits[track.id]||{});}).concat(state.customReadinessTracks||[]);
}
window.addReadinessTrack=function(){
  const title=prompt("New track name");if(!title||!readinessSafeText(title))return;
  const summary=prompt("What should this track help you prepare?","");if(summary===null)return;
  const raw=prompt("Topics, separated by commas","Topic 1, Topic 2");if(raw===null)return;
  const topics=raw.split(",").map(function(name){return readinessSafeText(name);}).filter(Boolean).map(function(name){return {name:name,level:"Easy",count:0};});
  if(!topics.length){alert("Add at least one topic.");return;}
  const id="custom-"+Date.now();
  state.customReadinessTracks=state.customReadinessTracks||[];
  state.customReadinessTracks.push({id:id,badge:"Custom",title:readinessSafeText(title),summary:readinessSafeText(summary),topics:topics,focus:[],companies:[],questions:[]});
  save();render();
};
window.editReadinessTrack=function(id){
  const current=readinessTrackList().find(function(track){return track.id===id;});if(!current)return;
  const title=prompt("Track name",current.title);if(title===null)return;
  const summary=prompt("Track description",current.summary||"");if(summary===null)return;
  const raw=prompt("Topics, separated by commas",current.topics.map(function(topic){return topic.name;}).join(", "));if(raw===null)return;
  const topics=raw.split(",").map(function(name){return readinessSafeText(name);}).filter(Boolean).map(function(name){const old=current.topics.find(function(topic){return topic.name===name;});return old||{name:name,level:"Easy",count:0};});
  if(!topics.length){alert("A track must contain at least one topic.");return;}
  const patch={title:readinessSafeText(title)||current.title,summary:readinessSafeText(summary),topics:topics};
  if(readinessBaseTracks.some(function(track){return track.id===id;})){
    state.readinessTrackEdits=state.readinessTrackEdits||{};state.readinessTrackEdits[id]=Object.assign({},state.readinessTrackEdits[id]||{},patch);
  }else{
    const custom=state.customReadinessTracks?.find(function(track){return track.id===id;});if(custom)Object.assign(custom,patch);
  }
  save();render();
};
function readinessProgress(track){
  const done=(track.topics||[]).filter((_,i)=>state.readinessChecks?.[track.id+":"+i]).length;
  return {done:done,total:track.topics.length,pct:track.topics.length?Math.round(done/track.topics.length*100):0};
}
function readinessArt(id){
  const drawings={
    dsa:'<path d="M26 80h148M100 26v30M100 56 58 82M100 56l42 26"/><circle cx="100" cy="25" r="12"/><circle cx="58" cy="82" r="11"/><circle cx="142" cy="82" r="11"/><circle cx="38" cy="113" r="9"/><circle cx="78" cy="113" r="9"/><circle cx="122" cy="113" r="9"/><circle cx="162" cy="113" r="9"/><text x="24" y="40">O(log n)</text>',
    aptitude:'<path d="M36 112h128M52 110V82h20v28M84 110V61h20v49M116 110V40h20v70"/><circle cx="152" cy="53" r="20"/><path d="M152 53V39M152 53l10 7"/>',
    corecs:'<ellipse cx="50" cy="43" rx="20" ry="8"/><path d="M30 43v45c0 10 40 10 40 0V43M30 65c0 10 40 10 40 0"/><rect x="92" y="38" width="47" height="47" rx="8"/><text x="105" y="66">OS</text><circle cx="162" cy="52" r="9"/><circle cx="146" cy="92" r="9"/><circle cx="174" cy="92" r="9"/><path d="m156 58-7 25m18-25 7 25m-7 9h-14"/>',
    system:'<rect x="18" y="45" width="42" height="28" rx="6"/><rect x="78" y="45" width="48" height="28" rx="6"/><rect x="145" y="22" width="38" height="24" rx="6"/><rect x="145" y="72" width="38" height="24" rx="6"/><path d="M60 59h18m48 0h12m-2 0V34h9m-9 25v27h9"/>',
    profile:'<rect x="56" y="19" width="86" height="108" rx="10"/><circle cx="79" cy="49" r="10"/><path d="M100 43h25M100 55h20M69 77h60M69 90h60M69 103h42"/><circle cx="143" cy="32" r="16"/><path d="m135 32 6 6 11-13"/>',
    hr:'<path d="M21 34h83a12 12 0 0 1 12 12v25a12 12 0 0 1-12 12H58l-20 17V83H21A12 12 0 0 1 9 71V46a12 12 0 0 1 12-12z"/><path d="M102 81h55a12 12 0 0 1 12 12v19a12 12 0 0 1-12 12h-15l-14 11v-11h-26a12 12 0 0 1-12-12V93a12 12 0 0 1 12-12z"/><path d="M34 55h56M34 66h40M112 101h39"/>'
  };
  return '<svg class="readiness-art-svg" viewBox="0 0 200 145" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+(drawings[id]||drawings.dsa)+'</g></svg>';
}
function readinessSummary(){
  const all=readinessTrackList().map(readinessProgress);
  const done=all.reduce((n,p)=>n+p.done,0),total=all.reduce((n,p)=>n+p.total,0);
  const attempts=state.readinessAttempts||[];
  const avg=attempts.length?Math.round(attempts.reduce((n,a)=>n+a.score,0)/attempts.length)+"%":"--";
  return {done:done,total:total,pct:total?Math.round(done/total*100):0,attempts:attempts.length,avg:avg,streak:readinessStudyStreak()};
}
function readinessCoach(){
  const tracks=readinessTrackList();
  const ranked=tracks.map(function(track){return {track:track,progress:readinessProgress(track)};}).sort(function(a,b){return a.progress.pct-b.progress.pct;});
  const next=ranked.find(function(item){return item.progress.pct<100;})||ranked[0];
  const nextTopic=next?next.track.topics.find(function(topic,i){return !state.readinessChecks?.[next.track.id+":"+i];}):null;
  const attempts=state.readinessAttempts||[];
  const average=attempts.length?Math.round(attempts.reduce(function(total,item){return total+item.score;},0)/attempts.length):null;
  const weakest=attempts.length?attempts.slice().sort(function(a,b){return a.score-b.score;})[0]:null;
  const pending=Object.keys(state.readinessTasks||{}).flatMap(function(id){return (state.readinessTasks[id]||[]).map(function(task){return Object.assign({trackId:id},task);});}).filter(function(task){return !task.done;});
  const due=pending.filter(function(task){return task.due;}).sort(function(a,b){return a.due.localeCompare(b.due);})[0];
  const weekly=ranked.flatMap(function(item){return item.track.topics.map(function(topic,index){return {track:item.track,topic:topic,index:index};}).filter(function(entry){return !state.readinessChecks?.[entry.track.id+":"+entry.index];});}).slice(0,5);
  return '<section class="readiness-coach"><div class="readiness-coach-head"><div><span class="readiness-coach-kicker">PERSONALIZED STUDY COACH</span><h2>Your next best steps</h2><p>Recommendations update as you complete topics and mock tests.</p></div><span class="readiness-coach-icon">✦</span></div><div class="readiness-coach-grid"><article><small>FOCUS TRACK</small><b>'+(next?esc(next.track.title):'No tracks available')+'</b><span>'+(nextTopic?'Next topic: '+esc(nextTopic.name):'All topics completed')+'</span>'+(next?'<button onclick="openReadinessPractice(\''+next.track.id+'\')">Start practice →</button>':'')+'</article><article><small>MOCK TEST INSIGHT</small><b>'+(average===null?'No attempts yet':'Average score: '+average+'%')+'</b><span>'+(weakest?'Lowest score: '+weakest.score+'% · '+esc(readinessTrackList().find(function(track){return track.id===weakest.trackId;})?.title||'Track'):'Take a mock test to get a score-based recommendation.')+'</span></article><article><small>UPCOMING WORK</small><b>'+pending.length+' pending task'+(pending.length===1?'':'s')+'</b><span>'+(due?'Next due: '+esc(due.name)+' · '+esc(due.due):'No dated pending tasks')+'</span></article></div><div class="readiness-week-plan"><b>Suggested topics this week</b><ol>'+(weekly.length?weekly.map(function(item){return '<li>'+esc(item.topic.name)+' <small>· '+esc(item.track.title)+'</small></li>';}).join(''):'<li>All topics are complete. Review a mock test or add a new track.</li>')+'</ol></div></section>';
}
window.openReadinessPractice=function(id){activeReadinessTrackId=id;readinessTab='practice';page='Placement Readiness';render();};
window.placementReadiness=function(){
  const s=readinessSummary();
  return '<section class="readiness-summary"><div class="readiness-overall"><div class="readiness-label">OVERALL PLACEMENT READINESS</div><div class="readiness-number">'+s.pct+'%</div><progress value="'+s.done+'" max="'+s.total+'"></progress><small>'+s.done+' of '+s.total+' topics completed across '+readinessTrackList().length+' tracks</small></div><div class="readiness-quick"><div class="readiness-chip streak-chip"><span>🔥</span><div><small>STUDY STREAK</small><b>'+s.streak+' Day Streak</b></div></div><div class="readiness-chip mock-chip"><span>◉</span><div><small>MOCK TESTS</small><b>'+s.attempts+' Attempted · Avg '+s.avg+'</b></div></div><button class="readiness-reset" onclick="resetReadiness()">⟳ Reset Progress</button><button onclick="exportReadinessProgress()">⇩ Export PDF</button><button onclick="addReadinessTrack()">+ Add Track</button></div></section>'+
  readinessCoach()+'<section class="readiness-track-grid">'+readinessTrackList().map(function(t){const p=readinessProgress(t);return '<article class="readiness-track-card" role="link" tabindex="0" aria-label="Open track: '+t.title+'" onclick="openReadinessTrack(\''+t.id+'\')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();openReadinessTrack(\''+t.id+'\')}"><div class="readiness-track-art art-'+t.id+'"><span class="readiness-badge">'+t.badge+'</span>'+readinessArt(t.id)+'</div><div class="readiness-track-info"><div class="readiness-title-row"><h2>'+t.title+'</h2><span>'+p.pct+'% '+(p.pct===100?'✓':'•')+'</span></div><p>'+t.summary+'</p><div class="readiness-meter"><span style="width:'+p.pct+'%"></span></div><div class="readiness-open-track"><span>Open track</span><span>→</span></div></div></article>';}).join('')+'</section>';
};
window.openReadinessTrack=function(id){activeReadinessTrackId=id;readinessTab='overview';page='Placement Readiness';render();};
window.backToReadiness=function(){activeReadinessTrackId=null;page='Placement Readiness';render();};
window.setReadinessTab=function(tab){readinessTab=tab;render();};
window.toggleReadinessTopic=function(trackId,index,value){state.readinessChecks=state.readinessChecks||{};state.readinessChecks[trackId+":"+index]=value; if(value)markReadinessActivity();save();render();};
window.resetReadiness=function(){if(!confirm('Reset placement readiness progress and mock-test history?'))return;delete state.readinessChecks;delete state.readinessTrackDone;delete state.readinessAttempts;delete state.readinessMistakes;delete state.readinessTasks;delete state.readinessNotes;delete state.readinessDays;save();activeReadinessTrackId=null;render();};
window.readinessTrackDetail=function(){
  const t=readinessTrackList().find(function(x){return x.id===activeReadinessTrackId;});
  if(!t)return placementReadiness();
  const p=readinessProgress(t);
  let body='';
  if(readinessTab==='overview'){
    body='<div class="readiness-overview-layout"><div class="readiness-detail-art art-'+t.id+'">'+readinessArt(t.id)+'</div><div><div class="readiness-meta">'+t.badge+' · Career Readiness · 2026 Drive</div><h2>'+t.title+'</h2><p>'+t.summary+'</p><div class="readiness-progress-copy"><b>Track Readiness</b><span>'+p.done+'/'+p.total+' Topics ('+p.pct+'%)</span></div><div class="readiness-meter"><span style="width:'+p.pct+'%"></span></div><div class="readiness-two-panels"><section><small>KEY FOCUS AREAS</small><div class="readiness-tags">'+t.focus.map(function(x){return '<span>'+x+'</span>';}).join('')+'</div></section><section><small>TARGET COMPANIES</small><div class="readiness-tags">'+t.companies.map(function(x){return '<span>'+x+'</span>';}).join('')+'</div></section></div><label class="readiness-complete"><input type="checkbox" '+(state.readinessTrackDone?.[t.id]?'checked':'')+' onchange="toggleReadinessTrackComplete(\''+t.id+'\',this.checked)">Mark Track as Completed</label><label class="readiness-note-label">PERSONAL NOTES <span>Auto-saved</span><textarea oninput="setReadinessNote(\''+t.id+'\',this.value)" placeholder="Write key formulas, interview tips, or resource links for this track...">'+esc(state.readinessNotes?.[t.id]||'')+'</textarea></label><button class="readiness-export" onclick="window.print()">⇩ Export Summary / Print</button></div></div>';
  }else if(readinessTab==='practice'){
    const levels=['Easy','Medium','Hard'];
    body='<div class="readiness-panel-heading"><div><h2>Practice Content Checklist</h2><p>'+p.done+' of '+p.total+' topics completed ('+p.pct+'%)</p></div><select onchange="filterReadinessTopics(this.value)"><option value="All">Filter: All Topics</option>'+levels.map(function(x){return '<option>'+x+'</option>';}).join('')+'</select></div><div class="readiness-meter wide"><span style="width:'+p.pct+'%"></span></div><div class="readiness-topic-groups">'+levels.map(function(level){const list=t.topics.map(function(topic,i){return {topic:topic,index:i};}).filter(function(x){return x.topic.level===level;});return list.length?'<section class="readiness-topic-group" data-level="'+level+'"><h3>'+level+' <small>'+list.length+' topics</small></h3>'+list.map(function(x){const key=t.id+":"+x.index;return '<label class="readiness-topic"><input type="checkbox" '+(state.readinessChecks?.[key]?'checked':'')+' onchange="toggleReadinessTopic(\''+t.id+'\','+x.index+',this.checked)"><span>'+x.topic.name+'<small>'+x.topic.count+' Problems</small></span><span class="readiness-star">'+(x.topic.level==='Easy'?'★':'☆')+'</span></label>';}).join('')+'</section>':'';}).join('')+'</div>';
  }else if(readinessTab==='mistakes'){
    const mistakes=Object.values(state.readinessMistakes||{}).filter(item=>item.trackId===t.id);
    body='<div class="readiness-panel-heading"><div><h2>Mistake Notebook</h2><p>Answer a missed question correctly in a later mock quiz to clear it.</p></div></div>';
    if(!mistakes.length) body+='<p class="readiness-empty">No questions to review for this track.</p>';
    else body+='<div class="readiness-quiz">'+mistakes.map(item=>'<fieldset><legend>'+esc(item.question)+'</legend><p>Your answer: '+esc(item.selected)+'</p><p><strong>Correct answer:</strong> '+esc(item.correct)+'</p></fieldset>').join('')+'</div>';
  }else if(readinessTab==='tasks'){
    const tasks=(state.readinessTasks?.[t.id]||[]);
    body='<div class="readiness-panel-heading"><div><h2>Placement Tasks & Assignments</h2><p>'+tasks.filter(function(x){return !x.done;}).length+' pending tasks</p></div></div><div class="readiness-task-list">'+(tasks.length?tasks.map(function(x,i){return '<div class="readiness-task"><label><input type="checkbox" '+(x.done?'checked':'')+' onchange="toggleReadinessTask(\''+t.id+'\','+i+',this.checked)"><span>'+esc(x.name)+'<small>'+esc(x.priority)+' · Due: '+esc(x.due||'No due date')+'</small></span></label><button class="readiness-delete-task" onclick="deleteReadinessTask(\''+t.id+'\','+i+')">⌫</button></div>';}).join(''):'<p class="readiness-empty">No tasks yet. Add your first practice task below.</p>')+'</div><form class="readiness-add-task" onsubmit="addReadinessTask(event,\''+t.id+'\')"><input name="task" required placeholder="Add a placement task..."><input name="due" type="date" aria-label="Due date"><select name="priority"><option>Medium</option><option>High</option><option>Low</option></select><button type="submit">+ Add Task</button></form><button type="button" class="readiness-notify-button" onclick="enableReadinessReminders()">Enable due-date reminders</button><small>Reminders appear while this website is open.</small>';
  }else{
    const attempts=(state.readinessAttempts||[]).filter(function(x){return x.trackId===t.id;});
    body='<div class="readiness-panel-heading"><div><h2>'+t.title+' Mock Quiz</h2><p>'+(t.questions?.length?'3 questions · instant score and review':'Add quiz questions to this track later.')+'</p></div></div>'+(t.questions?.length?'<form class="readiness-quiz" onsubmit="submitReadinessQuiz(event,\''+t.id+'\')">'+t.questions.map(function(q,i){return '<fieldset><legend>'+(i+1)+'. '+q.q+'</legend>'+q.choices.map(function(choice,j){return '<label><input required type="radio" name="q'+i+'" value="'+j+'"><span>'+choice+'</span></label>';}).join('')+'</fieldset>';}).join('')+'<button type="submit">Submit Quiz</button></form>':'<p class="readiness-empty">This custom track has no mock questions yet.</p>')+'<div class="readiness-attempt-list"><b>Previous attempts:</b> '+attempts.length+(attempts.length?attempts.map(function(x){return '<span>'+x.score+'% · '+esc(x.date)+'</span>';}).join(''):'')+'</div>';
  }
  return '<button class="readiness-back" onclick="backToReadiness()">← Back to Tracks</button><header class="readiness-detail-header"><div><h1>'+t.title+'</h1><p>'+t.badge+' · Career Readiness · 2026 Drive</p><button class="track-edit-button" onclick="editReadinessTrack(\''+t.id+'\')">Edit Track</button></div><div class="readiness-timer"><span>25:00</span><button onclick="startReadinessTimer(this)">Start</button><button class="readiness-reset-small" onclick="resetReadinessTimer()">Reset</button></div></header><nav class="readiness-tabs"><button class="'+(readinessTab==='overview'?'active':'')+'" onclick="setReadinessTab(\'overview\')">◉ Overview</button><button class="'+(readinessTab==='practice'?'active':'')+'" onclick="setReadinessTab(\'practice\')">▣ Practice Content</button><button class="'+(readinessTab==='tasks'?'active':'')+'" onclick="setReadinessTab(\'tasks\')">▤ Pending Tasks</button><button class="'+(readinessTab==='mock'?'active':'')+'" onclick="setReadinessTab(\'mock\')">? Mock Tests</button><button class="'+(readinessTab==='mistakes'?'active':'')+'" onclick="setReadinessTab(\'mistakes\')">Mistake Notebook</button></nav><section class="readiness-detail-panel">'+body+'</section>';
};
window.toggleReadinessTrackComplete=function(id,value){state.readinessTrackDone=state.readinessTrackDone||{};state.readinessTrackDone[id]=value;markReadinessActivity();save();render();};
window.setReadinessNote=function(id,value){state.readinessNotes=state.readinessNotes||{};state.readinessNotes[id]=value;save();};
window.toggleReadinessTask=function(id,index,value){state.readinessTasks=state.readinessTasks||{};if(state.readinessTasks[id]?.[index])state.readinessTasks[id][index].done=value;if(value)markReadinessActivity();save();render();};
window.deleteReadinessTask=function(id,index){state.readinessTasks[id].splice(index,1);save();render();};
window.addReadinessTask=function(event,id){event.preventDefault();const form=event.currentTarget;state.readinessTasks=state.readinessTasks||{};state.readinessTasks[id]=state.readinessTasks[id]||[];state.readinessTasks[id].push({name:form.elements.task.value.trim(),due:form.elements.due.value,priority:form.elements.priority.value,done:false});markReadinessActivity();save();render();};
window.submitReadinessQuiz=function(event,id){
  event.preventDefault();
  const track=readinessTrackList().find(item=>item.id===id);
  const answers=new FormData(event.currentTarget);
  const notebook=state.readinessMistakes||={};
  let correct=0;
  track.questions.forEach((question,index)=>{
    const answer=Number(answers.get('q'+index));
    const key=JSON.stringify([id,question.q]);
    if(answer===question.answer){
      correct++;
      delete notebook[key];
    }else{
      notebook[key]={trackId:id,question:question.q,selected:question.choices[answer],correct:question.choices[question.answer]};
    }
  });
  const score=Math.round(correct/track.questions.length*100);
  state.readinessAttempts||=[];
  state.readinessAttempts.push({trackId:id,score,date:new Date().toLocaleDateString()});
  markReadinessActivity();
  save();
  alert('Mock test score: '+score+'% ('+correct+'/'+track.questions.length+')');
  if(correct<track.questions.length) readinessTab='mistakes';
  render();
};
window.filterReadinessTopics=function(level){document.querySelectorAll('.readiness-topic-group').forEach(function(section){section.hidden=level!=='All'&&section.dataset.level!==level;});};
let readinessTimer=null,readinessSeconds=25*60;
window.startReadinessTimer=function(button){if(readinessTimer)return;button.disabled=true;readinessTimer=setInterval(function(){readinessSeconds=Math.max(0,readinessSeconds-1);const el=document.querySelector('.readiness-timer span');if(el)el.textContent=Math.floor(readinessSeconds/60)+':'+String(readinessSeconds%60).padStart(2,'0');if(readinessSeconds===0){clearInterval(readinessTimer);readinessTimer=null;button.disabled=false;alert('Practice session complete.');}},1000);};
window.resetReadinessTimer=function(){if(readinessTimer)clearInterval(readinessTimer);readinessTimer=null;readinessSeconds=25*60;const el=document.querySelector('.readiness-timer span');if(el)el.textContent='25:00';const button=document.querySelector('.readiness-timer button');if(button)button.disabled=false;};

window.enableReadinessReminders=async function(){
  if(!("Notification" in window)){alert("This browser does not support notifications.");return;}
  const permission=await Notification.requestPermission();
  if(permission!=="granted"){alert("Allow notifications in your browser to enable reminders.");return;}
  state.readinessReminders=true;save();checkReadinessReminders();alert("Due-date reminders are enabled while this website is open.");
};
function checkReadinessReminders(){
  if(!state.readinessReminders||!("Notification" in window)||Notification.permission!=="granted")return;
  const today=new Date().toLocaleDateString("en-CA");
  let changed=false;
  Object.keys(state.readinessTasks||{}).forEach(function(trackId){
    (state.readinessTasks[trackId]||[]).forEach(function(task){
      if(!task.done&&task.due&&task.due<=today&&task.remindedFor!==today){
        new Notification("Placement task due",{body:task.name+" · "+task.due});
        task.remindedFor=today;changed=true;
      }
    });
  });
  if(changed)save();
}
setInterval(checkReadinessReminders,60000);
document.addEventListener("visibilitychange",function(){if(!document.hidden)checkReadinessReminders();});
checkReadinessReminders();
window.exportReadinessProgress=function(){
  const tracks=readinessTrackList(),summary=readinessSummary();
  const rows=tracks.map(function(track){
    const progress=readinessProgress(track),tasks=state.readinessTasks?.[track.id]||[];
    return '<section><h2>'+esc(track.title)+'</h2><p>'+progress.done+'/'+progress.total+' topics completed ('+progress.pct+'%)</p><ul>'+track.topics.map(function(topic,i){return '<li>'+((state.readinessChecks?.[track.id+":"+i])?'☑ ':'☐ ')+esc(topic.name)+' — '+esc(topic.level)+'</li>';}).join('')+'</ul>'+ (tasks.length?'<h3>Tasks</h3><ul>'+tasks.map(function(task){return '<li>'+ (task.done?'☑ ':'☐ ')+esc(task.name)+(task.due?' — due '+esc(task.due):'')+'</li>';}).join('')+'</ul>':'')+'</section>';
  }).join('');
  const popup=window.open("","_blank");
  if(!popup){window.print();return;}
  popup.document.write('<!doctype html><html><head><title>Placement Readiness Progress</title><style>body{font:14px Arial,sans-serif;color:#17243b;margin:32px}h1{color:#1f5bb5}section{border:1px solid #ccd6e2;border-radius:10px;padding:16px;margin:14px 0}li{margin:5px 0}p{color:#52627b}@media print{body{margin:12mm}}</style></head><body><h1>Placement Readiness Progress</h1><p>Exported '+new Date().toLocaleString()+' · Overall '+summary.pct+'% · '+summary.done+'/'+summary.total+' topics</p>'+rows+'</body></html>');
  popup.document.close();popup.focus();setTimeout(function(){popup.print();},400);
};
