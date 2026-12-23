import assert from "node:assert/strict"
import {buildAgenda,calendar} from "../assets/agenda.js"
const now=Date.parse('2026-12-31T08:00:00Z')
const data={
 goals:[{id:1,title:"Read, study;\nBEGIN:OTHER",due:"2026-12-30"},{id:2,title:"Done",done:true,due:"2026-12-31"}],
 reviews:[{topic:"Binary trees",due:"2026-12-31"}],exams:[{id:"e",title:"Campus",starts_at:"2026-12-31T07:45:00Z",minutes:60},{id:"2",title:"Submitted",submitted:true,starts_at:"2026-12-31T07:45:00Z",minutes:60}],
 applications:[{id:"mine",drive:"a",result:"Selected"}],
 drives:[{id:"a",company:"Sample"},{id:"b",company:"Fresh",published:true,role:"Dev",deadline:"2027-01-01"}],
 matches:[{drive:"a"},{drive:"b"}],decisions:[{application:"mine",deadline:"2027-01-03T10:00:00Z"}],
 rounds:[{id:7,application:"mine",starts:"2026-12-31T08:15:00Z",label:"Interview",booked:true,outcome:"Pending"},{id:8,application:"other",starts:"2026-12-31T08:15:00Z",label:"Other",booked:true,outcome:"Pending"}]
}
const rows=buildAgenda(data,now)
assert.equal(rows.length,6);assert.equal(rows.filter(x=>x.clash).length,2);assert.equal(rows.filter(x=>x.overdue).length,1);assert.equal(rows[0].kind,"Exam")
const file=calendar(rows,now)
assert.match(file,/DTEND;VALUE=DATE:20270101/)
assert.match(file,/DTSTART:20261231T081500Z/)
assert(!file.includes('\r\nBEGIN:OTHER'))
assert.equal(file.split('BEGIN:VEVENT').length,7)
assert.ok(file.split('\r\n').every(l=>Buffer.byteLength(l)<=75))
console.log("Six agenda sources, ownership, conflicts, calendar escaping and year rollover OK")
