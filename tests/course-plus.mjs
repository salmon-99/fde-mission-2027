import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {labs} from '../assets/labs.js';
import {courses} from '../assets/course-catalog.js';
import {parseCues} from '../assets/course-plus.js';
for(const c of courses){
 assert.equal(labs[c.id].length,5);
 for(const [i,lab] of labs[c.id].entries()){
  assert.equal(lab.length,3);assert(lab.every(x=>x.trim()));
  const pdf=readFileSync(new URL('../notes/chapters/'+c.id+'-'+(i+1)+'.pdf',import.meta.url));
  assert.equal(pdf.toString('ascii',0,5),'%PDF-');
  assert(pdf.toString("ascii").includes("%%EOF"))
 }
}
assert.deepEqual(parseCues("WEBVTT\n\n00:03.225 --> 00:05.550\nFirst cue"),[{start:3.225,end:5.55,text:'First cue'}]);
assert.deepEqual(parseCues("1\r\n01:00:01,000 --> 01:00:02,000\r\n<b>Hello</b>"),[{start:3601,end:3602,text:'Hello'}]);
assert.equal(parseCues("plain text").length,0);
console.log('105 PDF and lab pairs, VTT and SRT passed');
