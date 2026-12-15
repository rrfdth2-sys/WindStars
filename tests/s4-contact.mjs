// L1. Exercise the actual pool and inspect submitted transforms, not a second
// model. Deliberately dry/foreign samples are negatives, not terrain evidence.
import assert from "node:assert/strict";
import * as THREE from "three";
import { loadForge } from "../tools/forge-loader.mjs";
const { ripples } = await loadForge("/src/water/interaction.ts");
const { waters } = await loadForge("/src/cartography/water/map.ts");
const { contactBudget:b,contactProfile } = await loadForge("/src/water/contact-profile.ts");
const { waterReview } = await loadForge("/studio/forge/water-review.ts");
const p={x:6,y:-.64,z:43}, col=waters.sample(p);
assert.equal(col.body.id,"moon-lake");
const review=waterReview(waters.plan);
for (const body of waters.plan.bodies) {
  const result=review.paths.find(path=>path.id===body.id);
  assert.deepEqual(result.surfaceContact,contactProfile(body));
  if (body.kind==="waterfall") assert.equal(result.surfaceContact,null);
}
const lake=contactProfile(col.body);
assert(contactProfile({...col.body,width:2}).maxRadiusM<lake.maxRadiusM);
assert(contactProfile({...col.body,wave:.05}).spread<lake.spread);
const stopped={x:0,y:0,z:0}, forward={x:0,y:0,z:-3.54};
const approximate=(a,b)=>assert(Math.abs(a-b)<1e-5,`${a} != ${b}`);
function setup(lookup=waters.sample) {
  const scene=new THREE.Scene();
  let probes=0;
  const pool=ripples(scene,(...args)=>{probes++;return lookup(...args)});
  const mesh=scene.getObjectByName("s4/interaction/wake");
  assert.equal(scene.children.length,1);
  assert(mesh.material.forceSinglePass && mesh.isInstancedMesh && mesh.instanceMatrix.count===12);
  const tick=(t,v=stopped,catchHand=false,w=col,point=p,swimming=true)=>{
    pool.tick(point,v,t,swimming,w,catchHand);
    pool.draw(t);
  };
  const stamp=()=>{
    assert.equal(mesh.count,1);
    const m=mesh.instanceMatrix.array;
    return {
      shape:mesh.geometry.attributes.pulse.getX(0),x:m[12],z:m[14],span:Math.hypot(m[0],m[2]),
      length:Math.hypot(m[8],m[10]),fx:-m[8],fz:-m[10],
    };
  };
  return {pool,mesh,tick,stamp,probes:()=>probes};
}
const idle=setup();
idle.tick(0); // wet save restore, not a landing.
idle.tick(.1,forward);
idle.tick(.2,col.current,true);
idle.tick(.3,stopped,true);
idle.tick(.4,forward,true,col,{...p,y:-1.1});
assert.equal(idle.mesh.count,0);
assert.equal(idle.probes(),0);
idle.tick(.5,forward,true);
const first=idle.stamp();
assert(first.shape>.9 && first.fz<0 && first.z>p.z);
assert.equal(idle.pool.counts.stroke,1);
const n=idle.probes();
assert(n>0 && n<=9*b.samples.length);
idle.pool.draw(.9);
assert(idle.stamp().span>first.span);
assert.equal(idle.probes(),n,"no field lookups during draw");
idle.pool.draw(2);
assert.equal(idle.mesh.count,0);
function stroke(speed) {
  const s=setup();
  s.tick(0);
  s.tick(.1,{x:col.current.x+speed,y:0,z:col.current.z},true);
  return s.stamp();
}
const low=stroke(.85),high=stroke(3.54),reverse=stroke(-3.54);
assert(high.length>low.length && high.span>low.span);
assert(high.fx>0 && high.x<p.x && reverse.fx<0 && reverse.x>p.x);
assert.deepEqual(high,stroke(200));
const drift=setup();
const pt={x:176,y:-.64,z:-7.682},river=waters.sample(pt);
assert.equal(river.body.id,"ravine");
drift.tick(0,stopped,false,null,{...pt,y:.1},false);
drift.tick(.1,{...stopped,y:-6.3},false,river,pt);
const entry=drift.stamp();
assert(entry.shape<-.65 && entry.shape>=-1);
drift.pool.draw(.5);
const spread=drift.stamp();
approximate(spread.x-pt.x,.4*river.current.x);
approximate(spread.z-pt.z,.4*river.current.z);
drift.tick(.6,forward,true,col);
assert.equal(drift.mesh.count,0,"no transfer between water bodies");
drift.tick(.7,forward,true,null,{x:0,y:12,z:115},false);
assert.equal(drift.mesh.count,0);
for(const invalid of [null,{...col,depth:.026},{...col,surfaceY:1},river]) {
  const s=setup(()=>invalid);
  s.tick(0);
  s.tick(.1,forward,true);
  assert.equal(s.mesh.count,0);
}
const sliver=setup((q)=>q.x>7.36?null:col);
sliver.tick(0); sliver.tick(.1,forward,true);
assert.equal(sliver.mesh.count,1);
sliver.pool.draw(.91);
assert.equal(sliver.mesh.count,0,"shoreline shortens the supported lifetime");
const over=setup();
over.tick(0);
for(let i=1;i<=30;i++) over.tick(i/60,forward,true);
assert.equal(over.mesh.count,12);
over.pool.reset();
assert.equal(over.mesh.count,0);
over.tick(1,forward,true);assert.equal(over.mesh.count,0);
over.tick(1.1,forward,true);assert.equal(over.mesh.count,1);
over.tick(1.2,{...forward,x:NaN},true);assert.equal(over.mesh.count,0);
console.log(JSON.stringify({status:"PASS L1",schema:b.schema,forgePaths:review.paths.length,
  low,high,reverse,entry,xDriftAt400ms:spread.x-pt.x,probesPerFullStroke:n,
  pool:over.mesh.instanceMatrix.count,trianglesPerInstance:over.mesh.geometry.index.count/3,
  gpuExtraBytes:over.mesh.geometry.attributes.pulse.array.byteLength-12*4}));
