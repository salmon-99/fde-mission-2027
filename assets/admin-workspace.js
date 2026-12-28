(()=>{
 const side=document.querySelector(".au-sidebar"),toggle=side?.querySelector(".au-menu-toggle"),links=[...document.querySelectorAll(".au-nav a")];
 if(!side||!toggle)return;
 function close(){side.classList.remove("is-open");toggle.setAttribute("aria-expanded","false")}
 toggle.addEventListener("click",()=>{const open=side.classList.toggle("is-open");toggle.setAttribute("aria-expanded",String(open))});
 function active(link){links.forEach(a=>{if(a===link)a.setAttribute("aria-current","location");else a.removeAttribute("aria-current")})}
 links.forEach(a=>a.addEventListener("click",()=>{active(a);close()}));
 let scheduled=false;
 function update(){scheduled=false;const targets=links.map(a=>({a,el:document.getElementById(a.hash.slice(1))})).filter(x=>x.el&&x.el.getClientRects().length);
 let current=targets[0];for(const item of targets){if(item.el.getBoundingClientRect().top<=100)current=item}
 if(current)active(current.a);
 }
 window.addEventListener("scroll",()=>{if(!scheduled){scheduled=true;requestAnimationFrame(update)}},{passive:true});
 window.addEventListener("hashchange",()=>{const link=links.find(a=>a.hash===location.hash);if(link)active(link)});
 document.addEventListener("keydown",e=>{if(e.key==="Escape")close()});
})();