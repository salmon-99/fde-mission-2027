import assert from "node:assert/strict";
import {courses,tracks} from "../assets/course-catalog.js";
assert.equal(courses.length,21);
for(const prop of ["id","title","video"])assert.equal(new Set(courses.map(x=>x[prop])).size,courses.length);
for(const c of courses){
 assert.match(c.video,/^[a-zA-Z0-9_-]{11}$/);
 assert.ok(tracks[c.track]&&c.channel&&c.project&&c.question&&c.prereq);
 assert.equal(c.units.length,5);
 assert.equal(new Set(c.answers).size,3);
 assert.ok(c.answers.includes(c.correct));
}
console.log("All 21 course records, 105 topics, video IDs and knowledge checks passed");
