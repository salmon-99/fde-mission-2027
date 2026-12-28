import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const read=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
const pages=JSON.parse(read('index.html').match(/const pages=(\[.*?\]);/)[1].replaceAll("'",'"'));
const stored=new Map();
function load(){
 const window={};
 vm.runInNewContext(read("assets/essentials.js"),{window,location:{reload(){}},document:{documentElement:{classList:{toggle(){}}}},sessionStorage:{getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)}});
 return window.fdeMenu
}
const simple=load();
assert.equal(simple.groups.length,8);
assert.equal(simple.names.length,new Set(simple.names).size);
for(const name of simple.names)assert(pages.includes(name),name);
for(const name of ["Courses","Resume Builder","Code Lab","Placement Drives","Student Profile","Notification Center","Account Security"])assert(simple.visible(name));
for(const name of ["Student ID Card","Group Chat","Alumni Sessions","Coding Battle","Tournament Arena"])assert(!simple.visible(name));
simple.toggle();
const expanded=load();
const removed=pages.slice(pages.indexOf("Adaptive Practice")+1,pages.indexOf("Links")+1);
for(const name of [...removed,"Adaptive Practice",undefined,null,"undefined","null",""])if(!simple.names.includes(name))assert(!expanded.visible(name),String(name));
for(const name of simple.names)assert(expanded.visible(name));
assert(expanded.visible("Coding Playground"));
load().toggle();
assert(load().compact);
console.log(pages.length,"routes preserved,",simple.names.length,"essential pages")
const groups=new Map(simple.groups);
for(const key of ["Interview","Placement","Courses","Roadmap","Attendance"])assert(groups.has(key));
for(const route of pages.filter(x=>x.includes("Interview")))assert(groups.get("Interview").includes(route),route);
for(const route of ["Placement Drives","Placement Calendar","Placement Readiness","Placement Coach","Internships","Offer Tracker"])assert(groups.get("Placement").includes(route),route);
for(const [,route] of simple.shortcuts)assert(simple.visible(route));
assert.deepEqual(Array.from(groups.get("Attendance")),["Attendance","Attendance Calendar"]);
