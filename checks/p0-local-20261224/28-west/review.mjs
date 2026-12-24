// Offline review of the only isolated adjacent A/B. No game or browser required.
import {readFileSync as read,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {isDeepStrictEqual as same} from "node:util";
import assert from "node:assert/strict";
const url=n=>new URL(n,import.meta.url),get=n=>JSON.parse(read(url(n+".json")));
const {files}=get("manifest");
for(const [name,digest] of Object.entries(files))assert.equal(createHash("sha256").update(read(url(name))).digest("hex"),digest,name);
const a=get("bend"),b=get("west"),touch=get("contact"),survey=get("survey"),grade=pass=>pass?"PASS":"HOLD";
function side(d){
 const walk=d.walk.map(({s,rows,state,canStand})=>({start:s,travel:rows.at(-1)[2],ground:rows.filter(r=>r[0]).length,
  wall:rows.filter(r=>r[1]).length,overlapSteps:rows.flatMap((r,i)=>r[4]?[i+1]:[]),canStand,
  activeWest:state.west,activeForge:state.active,fallback:state.fallback,buffers:state.buffers}));
 const cart=d.drives.map(q=>({from:q.s,brake:q.order,requestedAt:q.braking?.[1],peak:q.peak,
  end:q.final[1],stopSpeed:q.final[2],stop:q.final[3],blocked:q.final[4],deniedSiding:q.deny,interventions:q.interventions}));
 return {registeredWest:d.registeredWest,registeredForge:d.stock,coldWest:d.start.west,coldForge:d.start.active,
  walk,cart,stats:d.stats,finish:d.finish,bufferDistance:d.sameSeal,
  recovered:d.save.filter(s=>s.accepted).map(s=>s.name),rejected:d.save.filter(s=>!s.accepted).length};
}
const A=side(a),B=side(b);
const gates={
 count:grade(survey.rows+survey.civil===a.registeredWest&&b.registeredWest===a.registeredWest-survey.boxes-survey.kinds.bolt+survey.groups&&a.stock-b.stock===a.registeredWest-b.registeredWest&&b.stock===survey.stock),
 mesh:grade(b.shell.meshes===65&&b.shell.boxes===1948&&b.shell.triangles===23376&&!b.shell.openEdges&&!b.shell.inverted),
 visualInstances:grade(a.visualHash===b.visualHash&&a.visualParts===52211&&b.visualParts===52211),
 walk:grade([A,B].every(u=>u.walk.length===4&&u.walk.every((q,j)=>q.ground===40&&q.canStand&&!q.wall&&q.travel>1&&q.buffers.every(Boolean)&&!q.fallback&&
  same(q.overlapSteps,A.walk[j].overlapSteps)&&!q.overlapSteps.some(i=>i>2)))),
 transient:grade(touch.length===3&&touch.every(t=>t.nearestUnmodified.role==="sleeper"&&t.nearestUnmodified.s<460&&((t.nearestUnmodified.gap<0)===!!t.overlap))),
 stockBogieAndBraking:grade([A,B].every(u=>u.cart.length===4&&u.cart.every(q=>q.deniedSiding&&q.peak>0&&q.end>q.requestedAt&&q.stopSpeed===0&&q.stop===q.brake.toUpperCase()&&!q.interventions&&!q.blocked)&&u.stats.wheel>0&&u.stats.minNormal>=.92&&u.stats.maxError<=.024&&u.stats.sweeps>0&&u.stats.sweeps===u.stats.overlaps&&!u.stats.failures.length)),
 sealed:grade([a,b].every(d=>d.dt===Math.fround(1/60)&&d.start.west===0&&d.finish.steps===160&&!d.finish.fallback&&d.finish.buffers.every(Boolean)&&d.sameSeal.length===2&&d.sameSeal.every(x=>x>0&&x<1))),
 restore:grade([a,b].every(d=>d.save.length===11&&d.save.every(s=>s.writes===0&&s.accepted===(s.name==="meadow")&&s.parsed===(s.name!=="invalid")&&s.originKnown===(s.name!=="no-authority"))))
};
const pct=(x,y)=>100*(x-y)/x;
const out={sample:grade(Object.values(gates).every(s=>s==="PASS")),fullRelease:"HOLD",gates,base:A,candidate:B,
 pctReduction:{sample:pct(a.registeredWest,b.registeredWest),forge:pct(a.stock,b.stock),activeSampleAtEnd:pct(a.finish.west,b.finish.west),activeForgeAtEnd:pct(a.finish.active,b.finish.active)},
 liveMountWorldRail:"NOT RUN",stationInteraction:"NOT RUN",fullEntry:"NOT RUN",realSave:"NOT RUN",memory:"NOT RUN",FPS:"NOT RUN",android:"NOT RUN"};
if(process.argv[2]==="--capture")writeFileSync(url("report.json"),JSON.stringify(out,null,2)+"\n",{flag:"wx"});
else assert.deepEqual(out,get("report"));
console.log(out.sample,gates,out.pctReduction);
