import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
const refs={
 "checks/g07-west/west-apron-normal-45-summary.json": "0c895cd1d828f2788eed4ac10e746e50f85882bd46d20605ba65c05fe458ee98",
 "checks/g07-west/west-apron-gate.json": "3705e5dcb888221c6d0f9f9712dde7f17887613358dee1f64916f75816aaa8ea",
 "checks/g07-west/bypass-comparison.json": "b2abccef50984463307c91d6c4096ad8700b100f1486e39599cd3b148ca9b5d3",
 "src/cartography/world.json": "1d1a555e5e3470e30f849f63c75c312d689146e6111be237b9433456cb768eb7",
 "src/cartography/water/network.json": "dca81a69fa45d53a88fb84bbce6f513057aa1eafb0f8aecf7403854f577c8811",
 "src/world/strata.ts": "4e8a854417b327efaf5c09f23b1c51d8fd1597436c5c3bc1fd81ce780cb8955f"
};
const src=Object.fromEntries(Object.entries(refs).map(([path,hash])=>{
 const data=readFileSync(path,"utf8");
 assert.equal(createHash("sha256").update(data).digest("hex"),hash,path);
 return [path,path.endsWith(".json")?JSON.parse(data):data];
}));
const proof=src["checks/g07-west/west-apron-normal-45-summary.json"];
const datum=src["checks/g07-west/west-apron-gate.json"].proposal;
const route=src["checks/g07-west/bypass-comparison.json"];
const stock=src["src/cartography/world.json"], water=src["src/cartography/water/network.json"];
const strata=src["src/world/strata.ts"];
assert(strata.includes("export const mineX = -144")&&strata.includes("[74, -9.7, 3]")&&strata.includes("[79, -9.7, 10]"));
assert.deepEqual(proof.fullWidthStandableRowsM,[.75,1.5,2.25,3]);
assert.equal(proof.pairedRockSeparator6p5,"NOT RUN");
const xyz=p=>[p[0],p[2]];
const xy=(s,t)=>datum.outerWallXZ.map((v,i)=>v-datum.inward[i]*s+datum.tangent[i]*t);
const r=x=>+x.toFixed(6);
// Conservative plan box for a bounded test reservation only. Width and +50mm
// margin are here by design; this is not approval to cut/convert rock.
const poly=[xy(-.8,-3.05),xy(2.05,-3.05),xy(2.05,3.05),xy(-.8,3.05)];
const lo=(p,i)=>Math.min(...p.map(v=>v[i])),hi=(p,i)=>Math.max(...p.map(v=>v[i]));
const aabb=p=>[lo(p,0),lo(p,1),hi(p,0),hi(p,1)];
const dist=(p,a,b)=>{
 const ab=b.map((x,i)=>x-a[i]),ap=p.map((x,i)=>x-a[i]);
 const k=Math.max(0,Math.min(1,ab.reduce((s,v,i)=>s+v*ap[i],0)/ab.reduce((s,v)=>s+v*v,0)||0));
 return Math.hypot(...p.map((x,i)=>x-a[i]-k*ab[i]));
};
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const overlap=(a,b,c,d)=>cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0 &&
 [0,1].every(i=>Math.max(Math.min(a[i],b[i]),Math.min(c[i],d[i]))<=Math.min(Math.max(a[i],b[i]),Math.max(c[i],d[i])));
const inside=(p,polygon)=>{const c=polygon.map((q,i)=>cross(q,polygon[(i+1)%polygon.length],p));return c.every(n=>n>=0)||c.every(n=>n<=0);};
const segmentToPoly=(c,d,polygon)=>{
 if(inside(c,polygon)||inside(d,polygon))return 0;
 let best=Infinity;
 for(let i=0;i<polygon.length;i++){
  const a=polygon[i],b=polygon[(i+1)%polygon.length];
  if(overlap(a,b,c,d))return 0;
  best=Math.min(best,dist(a,c,d),dist(b,c,d),dist(c,a,b),dist(d,a,b));
 }
 return best;
};
const pathDistance=(p,polygon=poly)=>{
 const pts=p.map(xyz);if(pts.length===1)return segmentToPoly(pts[0],pts[0],polygon);
 return Math.min(...pts.slice(1).map((x,i)=>segmentToPoly(pts[i],x,polygon)));
};
const declared=stock.features.filter(f=>["tunnel","portal"].includes(f.kind)).map(f=>{
  const plan=pathDistance(f.points), serviceMargin=(f.width??4)/2;
  return {id:f.id,centerlineLowerBoundM:r(plan),halfWidthM:serviceMargin,planEdgeLowerBoundM:r(Math.max(0,plan-serviceMargin))};
}).sort((a,b)=>a.planEdgeLowerBoundM-b.planEdgeLowerBoundM);
const creek=water.bodies.find(x=>x.id==="crystal-creek");
assert(creek);
const creekDist=pathDistance(creek.points), protectedCreek={centerlineLowerBoundM:r(creekDist),
 conservativeRadialPadM:creek.width,planEdgeLowerBoundM:r(Math.max(0,creekDist-creek.width))};
const shiftDistance=(shift,outerOnly)=>{const offset=(d,t)=>xy(d,t+(!outerOnly||d>0?shift:0));
 const moved=[offset(-.8,-3.05),offset(2.05,-3.05),offset(2.05,3.05),offset(-.8,3.05)];
 return r(pathDistance(creek.points,moved)-creek.width);
};
const tangentialScreen={wholeMouth:[
 ...[-.25,.25,.5].map(shift=>({shift,creekPlanGapM:shiftDistance(shift,false),
    supportedOldApronAcrossFullMovedWidth:"UNMEASURED"}))],
 holdOldApronAndShiftOuterOnly:[.25,.5].map(shift=>({shift,creekPlanGapM:shiftDistance(shift,true)}))};
assert(tangentialScreen.wholeMouth[1].creekPlanGapM>protectedCreek.planEdgeLowerBoundM);
assert(tangentialScreen.holdOldApronAndShiftOuterOnly.every(p=>p.creekPlanGapM===protectedCreek.planEdgeLowerBoundM));
const m02Plan=pathDistance(route.m02);
const anchors=Object.entries(route.anchors).map(([id,p])=>({id,point:p,planDistanceM:r(pathDistance([p]))}));
console.log(JSON.stringify({mode:"bounded exact-source reservation screen; no paired rock measurement or physical changes",
 apronRawSHA:proof.rawSHA256,shape:[-.8,2.05,-3.05,3.05],candidateXZ:poly.map(p=>p.map(r)),aabb:aabb(poly).map(r),
 intendedAirY:[datum.floorDatumM,datum.floorDatumM+3], knownNearestDry:declared.slice(0,5),protectedCreek,
 futureM02CenterlineLowerBoundM:r(m02Plan),tangentialScreen,futureM02PhysicalSection:"UNKNOWN",
 anchors,legacyOldApron:{stockVerifiedInwardM:.75,standable:"9/9",minimumHeadroomM:proof.headroomMinAt075M,wallFacingAtPointOneM:"0/9"},
 expectedOutsideOwnership:"UNKNOWN. Known-route buffers exclude neither unseen overlapping B22 topology nor solid outer rock continuity",
 separator6p5:"HOLD_UNPAIRED",
 localCut:"NOT RUN",formalChanges:false},null,2));
