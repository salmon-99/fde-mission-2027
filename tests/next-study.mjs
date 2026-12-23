import assert from "node:assert/strict";
import {practice,planFor,periodStats} from "../assets/next-study.js";
const stats=practice({
 readinessAttempts:[{score:45,trackId:"Arrays"},{score:60,trackId:"Trees"},{score:90,trackId:"Arrays"}],
 codingPractice:{a:true,b:false},codingMock:{history:[{solved:1}]}
});
assert.deepEqual(stats.weakest,["Trees",60]);
assert.equal(stats.solved,1);
const events=[{kind:"Goal",title:"Practice"},{kind:"Interview",title:"Round one",page:"Hiring Desk"}];
for(const n of [15,30,45,60,90,120]){
 const plan=planFor(stats,events,n);
 assert.equal(plan.reduce((sum,t)=>sum+t.minutes,0),n);
 assert.equal(plan[0].page,"Hiring Desk");
 assert.ok(plan[1].title.includes("Trees"));
}
assert.equal(planFor(practice({}),[],30)[0].page,"Placement Readiness");
const row={session_id:"one",study_date:"2026-12-31",minutes:45};
const state={codingActivity:{"2027-01-01":[1,2]},challengeDays:{"2027-01-01":true}};
const period=periodStats(state,"2026-12-31","2027-01-01",[row,row,{...row,session_id:"two",study_date:"2026-12-30"}],{"2027-01-01":25},null);
assert.equal(period["Focus minutes"],70);
assert.equal(period["Completed sessions"],2);
assert.equal(period["Study days"],2);
assert.equal(period["Problems practiced"],2);
assert.equal(period["Daily challenges"],1);
console.log("Priorities, time budgets, new students and comparison boundaries passed");
