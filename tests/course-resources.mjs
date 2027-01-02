import assert from "node:assert/strict";
import {matches,safeUrl,groups,groupCourseResources} from "../assets/course-resources.js";
import {courses} from "../assets/course-catalog.js";
const find=(title,subject="Other")=>courses.filter(c=>matches(c,{title,subject})).map(c=>c.id);
for(const c of courses)assert.deepEqual(find("Reference",c.title),[c.id]);
assert.deepEqual(find("HTML notebook"),["html"]);
assert.deepEqual(find("PostgreSQL video"),["postgres"]);
assert.deepEqual(find("Spring Boot guide"),["boot"]);
assert.deepEqual(find("React.js lessons"),["react"]);
assert.deepEqual(find("CSS guide","HTML"),["html"]);
assert.deepEqual(find("ML basics"),["ml"]);
assert.equal(safeUrl("javascript:alert(1)"),"");
assert.equal(safeUrl("https://user:pass@example.org"),"");
assert.equal(safeUrl("https://example.org"),"https://example.org/");

// Explicit course tags win over words in the title, including custom courses.
const boot=courses.find(c=>c.id==="boot");
const tagged=groups.map((category,i)=>({id:"r"+i,title:"Resource "+i,subject:"Spring Boot",category,url:"https://example.org/"+i}));
const custom={id:"custom",title:"Java Placement Portal"};
assert.equal(matches(boot,{title:"Spring Boot notes",subject:custom.title}),false);
assert.equal(matches(custom,{title:"Spring Boot notes",subject:custom.title}),true);
const uploaded=[{id:"pdf",subject:"Spring Boot",category:"PDF"},{id:"video",subject:"Spring Boot",category:"Video"},{id:"image",subject:"Spring Boot",category:"Image"}];
const result=groupCourseResources(boot,uploaded,tagged);
for (const category of groups)assert.equal(result[category][0].item.category,category);
assert.deepEqual(result.PDFs.map(x=>x.item.id),["r2","pdf"]);
assert.deepEqual(result.Videos.map(x=>x.item.id),["r3","video"]);
assert.deepEqual(result.Notebooks.map(x=>x.item.id),["r1","image"]);
assert.equal(groupCourseResources(boot,uploaded,tagged.filter(x=>x.category!=="Roadmap")).Roadmap.length,0);
assert.equal(groupCourseResources(boot,uploaded,[...tagged,{id:"new",subject:"Spring Boot",category:"Roadmap"}]).Roadmap.length,2);
