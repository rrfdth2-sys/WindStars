import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const R=(await import(pathToFileURL(join(dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')),'rapier.es.js')).href)).default;
import * as T from 'three';
await R.init();
const dt=1/60,axis=new T.Vector3(-.93346,0,-.35859).normalize(),up=new T.Vector3(0,1,0);
const rows=[];
for(const origin of [new T.Vector3(),new T.Vector3(-64.62,30.9318966,-201.80)]){
 for(const rotated of [false,true])for(const floor of ['cuboid','convex'])for(const down of ['gravity','grounded-horizontal'])for(const nudge of [null,.005])for(const carrier of ['fixed','kinematic']){
  const w=new R.World({x:0,y:-9.81,z:0});w.timestep=dt;
  const q=new T.Quaternion().setFromAxisAngle(up,rotated?.367:0);
  const fixed=w.createRigidBody((carrier==='fixed'?R.RigidBodyDesc.fixed():R.RigidBodyDesc.kinematicPositionBased()).setTranslation(origin.x,origin.y-.25,origin.z).setRotation(q));
  const p=[];
  for(const x of [-1.5,1.5])for(const y of [-.25,.25])for(const z of [-.68,.68])p.push(x,y,z);
  w.createCollider(floor==='cuboid'?R.ColliderDesc.cuboid(1.5,.25,.68):R.ColliderDesc.convexHull(Float32Array.from(p)),fixed);
  const who=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(origin.x,origin.y+.872,origin.z));
  const cap=w.createCollider(R.ColliderDesc.capsule(.56,.3),who);
  const k=w.createCharacterController(.012);k.enableSnapToGround(.31);k.enableAutostep(.32,.22,false);if(nudge!==null)k.setNormalNudgeFactor(nudge);
  w.step();
  let vy=0,grounded=0,maxDelta=0,wasGrounded=true;const results=[];
  for(const direction of [1,-1,1,-1]){
   const from=new T.Vector3().copy(who.translation());
   for(let t=0;t<24;t++){
    const movement=axis.clone().multiplyScalar(dt*.85*direction);vy=Math.max(-4,vy-9.81*dt);movement.y=down==='grounded-horizontal'&&wasGrounded?0:vy*dt;
    k.computeColliderMovement(cap,movement);
    const d=new T.Vector3().copy(k.computedMovement());
    assert(d.length()<.085);maxDelta=Math.max(maxDelta,d.length());
    wasGrounded=k.computedGrounded();if(wasGrounded){grounded++;vy=0;}
    who.setNextKinematicTranslation(new T.Vector3().copy(who.translation()).add(d));w.step();
   }
   results.push(direction*new T.Vector3().copy(who.translation()).sub(from).dot(axis));
  }
  rows.push({farOrigin:origin.x!==0,floor,rotated,down,nudge,carrier,grounded,maxDelta,results});
  w.free();
 }
}
writeFileSync(process.argv[2],JSON.stringify({scope:'isolated stationary floor only, not original dock/door/plate/terrain',reports:rows},null,2)+'\n');
const groups=new Map();
for(const r of rows){
 const key=JSON.stringify([r.down,r.nudge,r.carrier]), v=groups.get(key)??[];
 v.push(...r.results);groups.set(key,v);
}
console.log([...groups].map(([k,results])=>[JSON.parse(k),results.filter(m=>m>=.30).length,Math.min(...results)]));
