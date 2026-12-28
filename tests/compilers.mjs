import assert from "node:assert/strict";
import {tools,subjects} from "../assets/compilers.js";
import {labs} from "../assets/labs.js";
const names=new Set(tools.map(t=>t[0]));
assert.equal(names.size,tools.length);
for(const [, ,url] of tools)assert.equal(new URL(url).protocol,"https:");
let total=0;
for(const [id,chapters] of Object.entries(labs)){
 assert(names.has(subjects[id]),id);total+=chapters.length
}
assert.equal(total,105);
console.log(tools.length+" practice tools and "+total+" mapped exercises passed")
