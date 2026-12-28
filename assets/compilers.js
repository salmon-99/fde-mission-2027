const programiz=(path)=>"https://www.programiz.com/"+path+"/online-compiler/";
export const tools=[
 ["Python","Languages",programiz("python-programming"),"Functions, loops and algorithms"],
 ["Java","Languages",programiz("java-programming"),"Classes, collections and algorithms"],
 ["C","Languages",programiz("c-programming"),"Pointers, arrays and input"],
 ["C++","Languages",programiz("cpp-programming"),"STL, graphs and dynamic programming"],
 ["C#","Languages",programiz("csharp-programming"),"Classes and LINQ"],
 ["Go","Languages","https://go.dev/play/","Packages and goroutines"],
 ["Rust","Languages","https://play.rust-lang.org/","Ownership and borrowing"],
 ["Kotlin","Languages","https://play.kotlinlang.org/","Collections and null safety"],
 ["PHP","Languages","https://onecompiler.com/php","Server-side scripting"],
 ["Ruby","Languages","https://onecompiler.com/ruby","Blocks and iterators"],
 ["Swift","Languages","https://onecompiler.com/swift","Optionals and structures"],
 ["R","Data & AI","https://onecompiler.com/r","Statistics and data frames"],
 ["JavaScript","Web",programiz("javascript"),"Arrays, loops and functions"],
 ["TypeScript","Web","https://www.typescriptlang.org/play/","Types, interfaces and generics"],
 ["HTML & CSS","Web","https://onecompiler.com/html","HTML, CSS and DOM events"],
 ["Bootstrap","Web","https://stackblitz.com/fork/bootstrap","Responsive layouts and components"],
 ["React","Web","https://stackblitz.com/fork/react","JSX, components and hooks"],
 ["Next.js","Web","https://stackblitz.com/fork/nextjs","Routing and rendering"],
 ["Node.js","Web","https://onecompiler.com/nodejs","JavaScript outside the browser"],
 ["Spring Boot","Backend","https://start.spring.io/","Generate a Java project for Spring, JPA and Hibernate. Run it locally."],
 ["REST APIs","Backend","https://hoppscotch.io/","Try HTTP requests with sample data"],
 ["SQL","Data & AI","https://www.programiz.com/sql/online-compiler/","Practice SQL on sample tables"],
 ["PostgreSQL","Data & AI","https://onecompiler.com/postgresql","Postgres queries, joins and indexes"],
 ["MySQL","Data & AI","https://onecompiler.com/mysql","Queries and schema design"],
 ["Python notebook","Data & AI","https://colab.research.google.com/","AI, ML, deep learning, computer vision and LLMs"],
 ["Bash","Languages","https://onecompiler.com/bash","Shell scripts and text processing"]
];
export const subjects={html:"HTML & CSS",css:"HTML & CSS",bootstrap:"Bootstrap",js:"JavaScript",ts:"TypeScript",react:"React",next:"Next.js",spring:"Spring Boot",boot:"Spring Boot",jpa:"Spring Boot",hibernate:"Spring Boot",rest:"REST APIs",sql:"SQL",postgres:"PostgreSQL",design:"Python",ai:"Python notebook",ml:"Python notebook",nn:"Python notebook",dl:"Python notebook",cv:"Python notebook",llm:"Python notebook"};
const make=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
function link(name,url){
 const a=make("a",name+" ↗");a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a
}
export function shortcuts(parent,preferred="Python",source){
 const bar=make("div","");bar.className="fde-compiler-links";
 const choose=make("select","");choose.setAttribute("aria-label","Practice language or tool");
 for(const [name] of tools)choose.add(new Option(name,name));
 const open=link("Open compiler","compilers.html");
 function sync(value){
  const [name,,url,tip]=tools.find(x=>x[0]===value)||tools[0];
  choose.value=name;open.href=url;open.title=tip;
  open.textContent=(name==="Spring Boot"?"Create project":name==="REST APIs"?"Test API":name==="Python notebook"?"Open notebook":["Web","Data & AI"].includes(tools[choose.selectedIndex][1])?"Open editor":"Open compiler")+" ↗"
 }
 choose.onchange=()=>sync(choose.value);sync(preferred);
 bar.append(choose,open,link("All practice links","compilers.html"));parent.append(bar);
 if(source)source.addEventListener("change",()=>sync(source.value));
 return bar
}
export function directory(root){
 const input=document.getElementById("find"),filters=document.getElementById("groups"),count=document.getElementById("total");
 let group="All";
 for(const category of new Set(["All",...tools.map(x=>x[1])])){
  const button=make("button",category);button.onclick=()=>{group=category;draw()};filters.append(button)
 }
 function draw(){
  for(const b of filters.children)b.setAttribute("aria-pressed",String(group===b.textContent));
  root.replaceChildren();
  for(const [name,type,url,desc] of tools){
   if(group!=="All"&&type!==group)continue;
   if(!(name+" "+type+" "+desc).toLowerCase().includes(input.value.toLowerCase().trim()))continue;
   const card=link("",url);card.replaceChildren(make("small",type),make("strong",name+" ↗"),make("span",desc));root.append(card)
  }
  count.textContent=root.children.length?root.children.length+" tools":"No matches. Clear the search or select All."
 }
 input.oninput=draw;draw()
}
