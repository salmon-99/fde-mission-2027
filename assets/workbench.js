export function workbench({root,lang,source,stdin,output,submit,node,action,account}){
 const shell=node("section",null,"code-bench"),tools=node("div"),editor=node("div",null,"bench-editor"),numbers=node("pre"),status=node("small"),bottom=node("div",null,"bench-bottom");
 const files={Python:["main.py","print(input())"],Java:["Main.java",'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello");\n    }\n}'],C:["main.c",'#include <stdio.h>\nint main(void) {\n    puts("Hello");\n    return 0;\n}'],"C++":["main.cpp",'#include <iostream>\nint main() {\n    std::cout << "Hello";\n}']};
 const path=l=>"fde.workbench."+account+"."+l;
 const file=node("strong"),tabs=node("div",null,"bench-tabs");
 const draw=()=>{
  const before=source.value.slice(0,source.selectionStart).split("\n"),count=source.value.split("\n").length;
  numbers.textContent=Array.from({length:count},(_,i)=>i+1).join("\n");numbers.scrollTop=source.scrollTop;
  status.textContent=lang.value+" · Ln "+before.length+", Col "+(before.at(-1).length+1)+" · Ctrl+Enter to run · Drafts in this tab";
  file.textContent=files[lang.value][0]
 };
 function save(){sessionStorage.setItem(path(lang.value),source.value);draw()}
 function open(){source.value=sessionStorage.getItem(path(lang.value))??"";for(const btn of tabs.children)btn.setAttribute("aria-pressed",String(btn.dataset.lang===lang.value));draw()}
 for(const [name,[filename]] of Object.entries(files)){
  const btn=action(filename,()=>{lang.value=name;open();source.focus()});btn.dataset.lang=name;tabs.append(btn)
 }
 source.spellcheck=false;source.wrap="off";source.setAttribute("aria-label","Source code");numbers.setAttribute("aria-hidden","true");
 source.oninput=save;source.onscroll=()=>numbers.scrollTop=source.scrollTop;source.onkeyup=source.onclick=draw;
 source.onkeydown=e=>{
  if((e.ctrlKey||e.metaKey)&&e.key==="Enter"){e.preventDefault();submit.click();return}
  if(e.key==="Tab"&&!e.shiftKey){e.preventDefault();source.setRangeText("    ",source.selectionStart,source.selectionEnd,"end");save()}
 };
 lang.onchange=open;
 tools.append(file,action("Starter",()=>{if(source.value&&!confirm("Replace this draft?"))return;source.value=files[lang.value][1];save()}),action("Save file",()=>{
  const a=node("a");a.href=URL.createObjectURL(new Blob([source.value],{type:"text/plain"}));a.download=file.textContent;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }),action("Expand",btn=>{shell.classList.toggle("bench-large");btn.textContent=shell.classList.contains("bench-large")?"Collapse":"Expand"}));
 const label=source.parentElement;label.before(shell);label.remove();editor.append(numbers,source);
 output.setAttribute("role","status");bottom.append(stdin.parentElement,submit,output);
 shell.append(tabs,tools,editor,status,bottom);open()
}
