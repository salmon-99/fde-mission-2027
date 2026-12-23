(() => {
 const prefs="fde27_local_ai_prefs",key=id=>"fde.ai.events."+id;
 let owner=null;
 function read(k,fallback){try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}}
 const settings=()=>read(prefs,{});
 const history=id=>read(key(id),[]);
 window.fdeAI={
  settings,history,
  clear:id=>localStorage.removeItem(key(id)),
  setUser:id=>{if(owner!==id){owner=id;window.dispatchEvent(new CustomEvent("fde-ai-user",{detail:id}))}},
  save:values=>{localStorage.setItem(prefs,JSON.stringify({...settings(),...values}));window.dispatchEvent(new Event("fde-ai-settings"))},
  temperature:()=>({Precise:0.15,Balanced:0.5,Creative:0.8}[settings().style]??0.5),
  start:(page,model)=>{
   const id=owner,started=Date.now();let done=false;
   return (data,name=model)=>{
    if(!id||done)return;done=true;
    const entry={page,model:name||"Automatic",at:started,ms:Date.now()-started,ok:!!data?.message?.content,tokens:Number(data?.eval_count||0)+Number(data?.prompt_eval_count||0)};
    try{localStorage.setItem(key(id),JSON.stringify([entry,...history(id)].slice(0,200)))}catch{}
   }
  }
 }
})();
