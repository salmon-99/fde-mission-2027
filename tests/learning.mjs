import assert from 'node:assert/strict';
import {chapters} from '../assets/course-chapters.js';
import {courses} from '../assets/course-catalog.js';
import {catalogue,merge} from '../assets/learning.js';
for(const c of courses){
 const markers=chapters[c.video];
 assert.ok(markers.length>1,c.title);
 assert.equal(markers[0][0],0);
 for(const [i,[at,title]] of markers.entries()){
  assert.ok(Number.isInteger(at)&&title.length>0);
  if(i)assert.ok(at>markers[i-1][0],c.title);
 }
}
const custom={id:'my-course',title:'New course',active:true,info:{units:['First','Second','Third','Fourth','Fifth'],video:'videoid'}};
const html={id:'html',title:'HTML updated',active:true,info:{}};
assert.equal(merge(html).video,courses[0].video);
assert.equal(merge(html).title,html.title);
const db={from(t){assert.equal(t,'lms_courses');return {select(){return this},eq(k,v){assert.equal(k,'active');assert.equal(v,true);return {data:[custom,html]}}}}};
const list=await catalogue({db});
assert.deepEqual(list.map(c=>c.id),['html','my-course']);
console.log('Chapter ordering, overrides and active course catalogue passed');
assert.equal(list[1].level,"All levels");
assert.equal(list[1].prereq,"None listed");
assert.equal(list[1].channel,"YouTube");
assert.equal(custom.info.level,undefined);
