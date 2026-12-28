/* FDE Mission 2027 | Enhanced experience */
(function(){
  'use strict';
  const icons={'Dashboard':'◈','22-week roadmap':'◷','Complete syllabus':'▤','DSA tracker':'⌘','Daily planner':'▦','150-day timetable':'▣','Projects':'▥','Interview prep':'◎','Job applications':'▰','Resources':'◇','Settings':'⚙','System Design':'⬡','Doing Projects':'◉','Courses':'▧','Study Materials':'☁','Free Link Library':'◇','Local AI Assistant':'✦','Links':'↗'};
  const prefsKey='fde27_ui';
  let prefs={};
  try{prefs=JSON.parse(localStorage.getItem(prefsKey))||{}}catch(e){}
  if(prefs.dark)document.body.classList.add('fde-dark');
  function remember(){try{localStorage.setItem(prefsKey,JSON.stringify(prefs))}catch(e){}}
  const originalRender=window.render;
  const originalGo=window.go;
  if(typeof originalRender!=='function'||typeof originalGo!=='function')return;
  const actionBar=document.createElement('div');
  actionBar.className='header-actions';
  actionBar.innerHTML='<button class="fde-mobile-toggle" id="fde-menu" aria-label="Open navigation">☰ Menu</button><button id="fde-find" title="Search pages (Ctrl+K)">⌕ Search <span style="opacity:.55">Ctrl K</span></button><button id="fde-theme" title="Toggle dark mode">☾ Theme</button><button id="fde-export" title="Download your progress backup">⇩ Backup</button>';
  const header=document.querySelector('main header');
  if(header)header.appendChild(actionBar);
  const nav=document.querySelector('nav');
  if(nav){
    const footer=document.createElement('div');footer.className='aside-footer';footer.innerHTML='<strong>150-Day FDE Mission</strong><span>Build skills. Ship projects. Track progress.</span>';nav.insertAdjacentElement('afterend',footer);
  }
  function closeMenu(){document.body.classList.remove('fde-nav-open')}
  document.getElementById('fde-menu')?.addEventListener('click',()=>document.body.classList.toggle('fde-nav-open'));
  document.addEventListener('click',ev=>{if(document.body.classList.contains('fde-nav-open')&&!ev.target.closest('aside')&&!ev.target.closest('#fde-menu'))closeMenu()});
  document.getElementById('fde-theme')?.addEventListener('click',()=>{
    prefs.dark=!prefs.dark;document.body.classList.toggle('fde-dark',!!prefs.dark);remember();updateThemeText();
  });
  function updateThemeText(){const b=document.getElementById('fde-theme');if(b)b.textContent=prefs.dark?'☀ Light mode':'☾ Dark mode'}
  updateThemeText();
  function exportProgress(){
    const raw=localStorage.getItem('fde27')||'{}';
    const body=JSON.stringify({app:'FDE Mission 2027',date:new Date().toISOString(),progress:JSON.parse(raw)},null,2);
    const url=URL.createObjectURL(new Blob([body],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='FDE-progress-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  document.getElementById('fde-export')?.addEventListener('click',exportProgress);
  function goTo(i){originalGo(i);closeMenu();window.scrollTo({top:0,behavior:'smooth'})}
  let dialog;
  function closePalette(){if(dialog){dialog.remove();dialog=null}}
  function openPalette(){
    closePalette();
    dialog=document.createElement('div');dialog.className='fde-modal';dialog.setAttribute('role','presentation');
    dialog.innerHTML='<div class="fde-dialog" role="dialog" aria-modal="true" aria-label="Search portal"><div style="display:flex;align-items:center;justify-content:space-between"><strong style="font-size:18px">Quick navigation</strong><button id="fde-close" style="background:transparent;color:var(--ink)" aria-label="Close">✕</button></div><input id="fde-query" placeholder="Search pages, courses, topics, projects..." aria-label="Search sections"><div id="fde-results" class="fde-results"></div><p class="muted" style="font-size:12px;margin-bottom:0">Use ↑ ↓ and Enter to navigate · Esc to close</p></div>';
    document.body.appendChild(dialog);
    const input=dialog.querySelector('#fde-query'),results=dialog.querySelector('#fde-results');
    const catalog=[
      ...pages.map((p,i)=>({label:p,detail:'Page',index:i})).filter(item=>window.fdeMenu.visible(item.label)),
      ...Object.keys(data.groups).map(group=>({label:group,detail:'Syllabus subject',index:pages.indexOf(window.fdeMenu.compact?'Courses':'Complete syllabus')})),
      ...((typeof courseData!=='undefined')?courseData.map(c=>({label:c.name,detail:'Course',index:pages.indexOf('Courses')})):[]),
      ...((!window.fdeMenu.compact&&typeof resumeProjects!=='undefined')?resumeProjects.map(p=>({label:p.name,detail:'Resume project',index:pages.indexOf('Doing Projects')})):[])
    ];
    let matches=[],selected=0;
    function choose(i){const item=matches[i];if(item){closePalette();goTo(item.index);if(item.detail==='Syllabus subject'){setTimeout(()=>{const ds=[...document.querySelectorAll('summary')];const found=ds.find(x=>x.textContent.toLowerCase().includes(item.label.toLowerCase()));if(found){found.parentElement.open=true;found.scrollIntoView({behavior:'smooth',block:'center'})}},50)}}}
    function redraw(){
      const q=input.value.trim().toLowerCase();matches=catalog.filter(x=>!q||x.label.toLowerCase().includes(q)).slice(0,15);selected=0;
      results.innerHTML=matches.map((x,i)=>'<button type="button" data-idx="'+i+'"><span>'+escapeHTML(x.label)+'</span><small style="opacity:.6">'+escapeHTML(x.detail)+'</small></button>').join('')||'<p>No matches found.</p>';
      results.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>choose(+b.dataset.idx)));
    }
    input.addEventListener('input',redraw);
    input.addEventListener('keydown',e=>{
      if(e.key==='ArrowDown'){e.preventDefault();selected=Math.min(matches.length-1,selected+1);results.querySelectorAll('button')[selected]?.focus()}
      if(e.key==='Enter'){e.preventDefault();choose(selected)}
    });
    results.addEventListener('keydown',e=>{
      const btns=[...results.querySelectorAll('button')];
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const i=btns.indexOf(document.activeElement);btns[(i+(e.key==='ArrowDown'?1:-1)+btns.length)%btns.length]?.focus()}
      if(e.key==='Enter'){choose(+document.activeElement.dataset.idx)}
    });
    dialog.querySelector('#fde-close').addEventListener('click',closePalette);
    dialog.addEventListener('click',e=>{if(e.target===dialog)closePalette()});
    redraw();input.focus();
  }
  function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
  document.getElementById('fde-find')?.addEventListener('click',openPalette);
  document.addEventListener('keydown',e=>{
    if(!document.querySelector('.mission-toolbar')&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openPalette()}
    if(e.key==='Escape'){closePalette();closeMenu()}
  });
  function enhanceNav(){
    nav?.querySelectorAll(':scope > button[data-page-index]').forEach(btn=>{
      const i=Number(btn.dataset.pageIndex);
      if(!Number.isInteger(i)||!window.fdeMenu.visible(pages[i])){btn.remove();return}
      if(!btn.querySelector('.nav-glyph'))btn.innerHTML='<span class="nav-glyph" aria-hidden="true">'+(icons[pages[i]]||'•')+'</span><span>'+escapeHTML(pages[i])+'</span>';
      btn.setAttribute('aria-current',pages[i]===page?'page':'false');
      btn.onclick=()=>goTo(i);
    });
  }
  function summaryBar(){
    const root=document.getElementById('view');
    if(!root)return;
    const solved=Object.values(state.counts||{}).reduce((n,v)=>n+(+v||0),0);
    const target=(typeof targets!=='undefined')?targets.reduce((a,b)=>a+b,0):450;
    const checks=state.checks||{};
    const completed=Object.keys(checks).filter(k=>k.startsWith('plan')&&checks[k]).length;
    const taskPercent=Math.min(100,Math.round(100*completed/150));
    const projDone=Object.keys(checks).filter(k=>/^doing-[01]-/.test(k)&&checks[k]).length;
    const pct=Math.min(100,Math.round(100*solved/Math.max(1,target)));
    const cards='<div class="fde-spotlight" aria-label="Preparation statistics">'+[
      ['Study completion',completed+' / 150','Days completed',taskPercent],
      ['DSA progress',solved+' / '+target,'Problems solved',pct],
      ['Resume projects',projDone+' tasks','Milestones checked',Math.min(100,Math.round(projDone/22*100))]
    ].map(x=>'<article><div class="eyebrow">'+x[0]+'</div><div class="big">'+x[1]+'</div><div class="sub">'+x[2]+'</div><div class="meter"><span style="width:'+x[3]+'%"></span></div></article>').join('')+'</div>';
    const focus='<div class="fde-focus"><div><strong>🎯 Your next study session</strong><br><small>Build consistency with daily practice, one concept at a time.</small></div><div class="row"><button onclick="go('+pages.indexOf('150-day timetable')+')">Open daily timetable →</button><button class="quick-action" onclick="go('+pages.indexOf('Doing Projects')+')">Resume projects ↗</button></div></div>';
    const hero=root.querySelector('.hero');
    if(hero)hero.insertAdjacentHTML('afterend',cards+focus);
    else root.insertAdjacentHTML('afterbegin',cards+focus);
  }
  function repairCoursePdfLinks(){
    const root=document.getElementById('view');if(!root||page!=='Courses')return;
    root.querySelectorAll('a[href^="notes/course_"]').forEach((link,i)=>{
      link.removeAttribute('href');link.href='#';link.title='Open the PDF notes in a new browser tab';
      link.addEventListener('click',e=>{
        e.preventDefault();
        const c=courseData[i];
        if(!c)return;
        try{
          const bytes=Uint8Array.from(atob(c.pdf),ch=>ch.charCodeAt(0));
          const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
          const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.click();
          setTimeout(()=>URL.revokeObjectURL(url),45000);
        }catch(err){coursePDF(i)}
      });
    });
  }
  function pageToolbar(){
    const root=document.getElementById('view');if(!root)return;
    if(page==='Dashboard')return;
    const bar=document.createElement('div');bar.className='fde-toolbar';
    bar.innerHTML='<button type="button" id="fde-back">← Dashboard</button><button type="button" id="fde-print">⎙ Print current page</button><button type="button" id="fde-find-page">⌕ Search portal</button>';
    root.insertAdjacentElement('afterbegin',bar);
    bar.querySelector('#fde-back').onclick=()=>goTo(0);
    bar.querySelector('#fde-print').onclick=()=>window.print();
    bar.querySelector('#fde-find-page').onclick=openPalette;
  }
  function enhance(){
    enhanceNav();
    if(page==='Dashboard'){if(!window.fdeMenu.compact)summaryBar();}
    else pageToolbar();
    repairCoursePdfLinks();
    document.title=page+' | FDE Mission 2027';
  }
  window.render=function(){originalRender();enhance()};
  window.go=function(i){originalGo(i);closeMenu()};
  enhance();
})();
