/* Skill-based placement readiness. Scores are estimates from student input. */
(() => {
  "use strict";
  const roles = {
    "Java Developer": ["Java","Spring Boot","SQL","REST APIs","JPA","Spring Security","Docker","System Design"],
    "Full Stack Developer": ["JavaScript","HTML","CSS","React","REST APIs","SQL","Git","Docker"],
    "Python Developer": ["Python","FastAPI","SQL","Git","Testing","Docker","REST APIs","System Design"],
    "AI / ML Engineer": ["Python","NumPy","Pandas","Machine Learning","Deep Learning","SQL","MLOps","Docker"],
    "Frontend Developer": ["HTML","CSS","JavaScript","TypeScript","React","Git","Testing","REST APIs"],
    "Forward Deployed Engineer": ["Python","Java","SQL","REST APIs","System Design","RAG","Docker","Communication"]
  };
  for(const r of window.FDECareerRoles?.roles||[])if(!roles[r.name])roles[r.name]=r.skills;
  const clean = s => String(s || "").trim().replace(/\s+/g," ").slice(0,60);
  const key = s => clean(s).toLowerCase();
  const escape = s => String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const unique = list => [...new Map(list.map(clean).filter(Boolean).map(x=>[key(x),x])).values()].slice(0,40);
  let draft = null;
  function saved(){
    const d = state.skillAnalyzer || {};
    return {role: roles[d.role] ? d.role : "Java Developer", skills:unique(Array.isArray(d.skills)?d.skills:[]),
      projects: typeof d.projects==="number"?d.projects:null, communication:typeof d.communication==="number"?d.communication:null,
      analyzed:!!d.analyzed};
  }
  function icon(name){
    const paths={
      layers:'M12 3 2 8l10 5 10-5-10-5ZM2 12l10 5 10-5M2 16l10 5 10-5',
      chart:'M4 20V10m6 10V5m6 15V9m5 11V3',
      gap:'M12 3 2 21h20L12 3Zm0 6v5m0 3v1',
      check:'M4 4h16v16H4z m4 8 3 3 6-7',
      spark:'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z'
    };
    return '<svg class="sa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
  }
  function result(d){
    if(!d.analyzed) return '<section class="sa-card"><h2>'+icon("chart")+' Placement readiness</h2><p>Enter your skills and select Analyze skills to see your estimate.</p></section>';
    const required=roles[d.role]||roles["Java Developer"];
    const have=new Set(d.skills.map(key));
    const missing=required.filter(s=>!have.has(key(s)));
    const match=Math.round((required.length-missing.length)/required.length*100);
    const metrics=[["Skills match",match],["Projects",d.projects],["Communication",d.communication]];
    const weights=[60,20,20];
    const available=metrics.map((m,i)=>({value:m[1],weight:weights[i]})).filter(m=>m.value!==null);
    const score=Math.round(available.reduce((n,m)=>n+m.value*m.weight,0)/available.reduce((n,m)=>n+m.weight,0));
    return '<section class="sa-card"><h2>'+icon("chart")+' Placement readiness</h2><p>Estimated from your entered skills and self-ratings.</p>'+
      '<div class="sa-results"><div class="sa-ring" style="--score:'+score+'%"><div><strong>'+score+'%</strong><small>Readiness</small></div></div>'+
      '<div class="sa-metrics">'+metrics.map(([label,n])=>'<div><div class="sa-metric-label"><b>'+label+'</b><span>'+(n===null?'Not rated':n+'%')+'</span></div><div class="sa-track"><i style="width:'+(n||0)+'%"></i></div></div>').join('')+'</div></div>'+
      '<small>Weights · skills 60%, projects 20%, communication 20%. Unrated areas are excluded.</small></section>'+
      '<section class="sa-card"><h2>'+icon("gap")+' Skill gaps</h2><p>Skills in the selected role that you have not listed.</p><div class="sa-tags">'+
      (missing.length?missing.map(s=>'<span>'+escape(s)+'</span>').join(''):'<span>All role skills listed</span>')+'</div></section>'+
      '<section class="sa-card"><h2>'+icon("check")+' Recommended next steps</h2><p>Suggested practice for your selected role.</p><ol class="sa-steps">'+
      (missing.length?missing.slice(0,3).map(s=>'<li>Study '+escape(s)+' and complete a small practice task.</li>').join(''):'<li>Build a project using your listed skills.</li><li>Practice explaining your project in a mock interview.</li>')+'</ol></section>';
  }
  function renderAnalyzer(){
    const root=document.getElementById("skill-analyzer-root");
    if(!root)return;
    if(!draft)draft=saved();
    root.innerHTML='<div class="sa"><p class="sa-intro">Analyze your skills and track placement readiness.</p><div class="sa-grid">'+
      '<section class="sa-card"><h2>'+icon("layers")+' Skill analyzer</h2><p>Evaluate your skills for a target role.</p>'+
      '<form id="sa-form"><label for="sa-role">Target role</label><select id="sa-role">'+Object.keys(roles).map(r=>'<option '+(r===draft.role?'selected':'')+'>'+escape(r)+'</option>').join('')+'</select>'+
      '<label for="sa-skill">Skills</label><div class="sa-input" id="sa-input"><div id="sa-chips" class="sa-tags"></div><input id="sa-skill" placeholder="Add a skill" maxlength="60"></div>'+
      '<small>Press Enter or comma to add a skill.</small>'+
      '<details><summary>Optional self-ratings</summary><p>Rate your current project and communication skills.</p>'+
      ['projects','communication'].map(k=>'<label for="sa-'+k+'">'+(k==='projects'?'Projects':'Communication')+'</label><select id="sa-'+k+'"><option value="">Not rated</option>'+[20,40,60,80,100].map(n=>'<option value="'+n+'" '+(draft[k]===n?'selected':'')+'>'+n+'%</option>').join('')+'</select>').join('')+
      '</details><button class="sa-submit" type="submit">'+icon("spark")+' Analyze skills</button></form></section><div id="sa-results">'+result(draft)+'</div></div></div>';
    const input=document.getElementById("sa-skill"), chips=document.getElementById("sa-chips");
    function draw(){
      chips.replaceChildren();
      draft.skills.forEach((s,i)=>{
        const chip=document.createElement("span");chip.textContent=s+" ";
        const remove=document.createElement("button");remove.type="button";remove.textContent="×";remove.setAttribute("aria-label","Remove "+s);
        remove.onclick=()=>{draft.skills.splice(i,1);draw();input.focus();};chip.append(remove);chips.append(chip);
      });
    }
    function add(){draft.skills=unique(draft.skills.concat(input.value.split(",").filter(x=>x.trim())));input.value="";draw();}
    draw();
    input.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===","){e.preventDefault();add();}});
    input.addEventListener("blur",add);
    document.getElementById("sa-form").addEventListener("submit",e=>{
      e.preventDefault();add();if(!draft.skills.length){input.focus();input.reportValidity();return;}
      draft.role=document.getElementById("sa-role").value;
      ["projects","communication"].forEach(k=>{const v=document.getElementById("sa-"+k).value;draft[k]=v===""?null:Number(v);});
      draft.analyzed=true;state.skillAnalyzer={...draft,skills:[...draft.skills]};save();
      document.getElementById("sa-results").innerHTML=result(draft);
    });
  }
  window.renderSkillAnalyzer=renderAnalyzer;
  window.addEventListener("fde:progress-restored",()=>{draft=null;});
})();
