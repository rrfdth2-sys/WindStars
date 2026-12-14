// Physical sensor audit of the unmodified frozen M2 experiment. Not a movement grant.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {join} from "node:path";

const raw=readFileSync(join(process.argv[2],"m2-left-locked-main.json"));
const r=JSON.parse(raw);
const previous=JSON.parse(readFileSync("checks/m2/b2-left-locked-main-nominal.json"));
const sha=b=>createHash("sha256").update(b).digest("hex");
assert.equal(sha(readFileSync("tests/m2-left-locked-main.mjs")),"1e31a23e69239cdb4cc53b35ac14a74362ae95857e8f97df5b4b3cb4e60769f3");
assert(r.hostUnchanged && r.dt===1/60);
assert.deepEqual(r.sha256,previous.sha256);
assert.equal(r.imageSha256,sha(readFileSync(join(process.argv[2],"m2-left-locked-main-webgl.png"))));
const [lo,hi]=previous.noseWindowM;
const rows=r.rows.map((row,i)=>{
 const {trace,variant,mass,final}=row;
 const before=previous.rows[i];
 assert(variant===before.variant && mass===280);
 const axles={};
 for(const [axle,idx] of [["front",2],["rear",0]]){
  const samples=trace.filter(t=>t[axle]>lo&&t[axle]<hi).map(t=>{
   const wheels=["NegZ","PosZ"].map((side,di)=>{
    const relevant=t.events.filter(e=>e.movingRole==="tread_"+axle+side&&
     (e.fixedRole.startsWith("proxyFull")||e.fixedRole.endsWith(side==="NegZ"?"_right":"_left")));
    const c=relevant.flatMap(e=>e.contacts);
    assert.equal(c.length>0,t.supported[idx+di],"unexpected contact or missing observation");
    return {contacts:c.length,positiveNs:c.reduce((n,j)=>n+Math.max(0,j.normalImpulse),0),
     noseNs:relevant.filter(e=>e.fixedRole.startsWith("frog_nose_")).flatMap(e=>e.contacts)
      .reduce((n,j)=>n+Math.max(0,j.normalImpulse),0)};
   });
   return {tick:t.tick,s:t[axle],y:t.y,wheels};
  });
  assert.equal(samples.length,6);
  const count=key=>[0,1].map(w=>samples.filter(t=>t.wheels[w][key]>0).length);
  const bothAbsent=samples.filter(t=>t.wheels.every(w=>w.contacts===0)).map(t=>t.tick);
  axles[axle]={contacts:count("contacts"),positive:count("positiveNs"),onNose:count("noseNs"),bothAbsent,samples};
 }
 const exit=trace.find(t=>t.rear>10.9);
 return {variant,mass,ticks:trace.length,exitTick:exit?.tick??null,finalS:final.x+32,
  maxLateral:row.stats.maxZ,priorMaxLateral:before.stats.maxZ,
  sameFinal:Object.keys(before.final).every(k=>before.final[k]===final[k]),axles};
});
assert.deepEqual(rows.map(r=>r.axles.front.contacts),[[6,6],[6,6],[2,6]]);
assert.deepEqual(rows.map(r=>r.axles.rear.contacts),[[6,6],[3,3],[1,3]]);
assert.deepEqual(rows[1].axles.rear.bothAbsent,[224,225,226]);
assert(rows[2].exitTick!==null && rows[2].axles.rear.onNose[0]===0);
console.log(JSON.stringify({contract:"M2.native.replay.v1",source:"6c0e09f94e622c9606cabcbd0eec0006315ae50f",
 rawSha:sha(raw),imageSha:r.imageSha256,originalRawSha:previous.rawSha256,assetSha:r.sha256,
 hostUnchanged:r.hostUnchanged,dt:r.dt,noseWindow:[lo,hi],sideOrder:["right (world -Z)","left (world +Z)"],
 meanings:"Contacts count ticks with any manifold point. Positive counts ticks with nonzero positive normal impulse, not guaranteed sustained load. All Ns are solver readings.",
 status:"REPRODUCED, PHYSICAL AUTHORITY HOLD",rows},null,2));
