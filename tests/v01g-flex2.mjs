import R from '../node_modules/@dimforge/rapier3d-compat/rapier.es.js';
import{loadForge}from'../tools/forge-loader.mjs';
import fs from'node:fs';import assert from'node:assert/strict';
const {sample}=await loadForge('/src/cartography/region.ts'),{field}=JSON.parse(fs.readFileSync(".studio-build/f/roads/paired/districts.json"))[0];
const trace=JSON.parse(fs.readFileSync(".studio-build/g11-step/walk.json")).trace;
const plate=trace.floor.targets.find(x=>x.name.includes("foundation_plinth"));
await R.init();
function mount(withLand,withSnap=true){
const scene=new R.World({x:0,y:-9.81,z:0});scene.timestep=1/60;
const body=scene.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
const player=scene.createCollider(R.ColliderDesc.capsule(.56,.3),body);
const c=scene.createCharacterController(.012);
if(withSnap)c.enableSnapToGround(.31);
c.enableAutostep(.32,.22,false);c.setMaxSlopeClimbAngle(.88);c.setMinSlopeSlideAngle(.92);c.setCharacterMass(49);c.setApplyImpulsesToDynamicBodies(true);
const slab=scene.createCollider(R.ColliderDesc.cuboid(...plate.e).setTranslation(...plate.t).setRotation(plate.q));
if(withLand){
 const v=[],i=[];
 for(let x=320;x<=352;x++)for(let z=96;z<=128;z++){
   const n=v.length/3;
   v.push(x,sample(field,x,z),z);
   if(x<352&&z<128)i.push(n,n+1,n+33,n+1,n+34,n+33);
 }
 scene.createCollider(R.ColliderDesc.trimesh(new Float32Array(v),new Uint32Array(i)));
}
scene.step();
return function probe(x,z,clearance=.012,dx=0,dz=0){
 const y=18.145+.86+clearance;
 body.setTranslation({x,y,z},true);
 scene.propagateModifiedBodyPositionsToColliders();scene.updateSceneQueries();
 c.computeColliderMovement(player,{x:dx,y:-9.81/3600,z:dz});
 const m=c.computedMovement();
 if(m.y<-.01||m.y>.002||!c.computedGrounded()){
   const hits=[];for(let j=0;j<c.numComputedCollisions();j++){let h=c.computedCollision(j);hits.push({target:h.collider===slab?"slab":"other",n:h.normal1,p:h.witness1,d:h.toi});}
   return {x,y,z,clearance,dx,dz,m,ground:c.computedGrounded(),hits};
 }
 return null;
}
}
const fn=mount(true), control=mount(false), nosnap=mount(true,false);
for (const q of trace.floor.rows.filter(q=>q.i===7772||q.i===11087)){
 const args=[q.a[0],q.a[2],q.a[1]-18.145,q.req[0]/60,q.req[2]/60];
 console.log("known",q.i,JSON.stringify(fn(...args)),JSON.stringify(control(...args)));
}
let seed=1301199;function u(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
let worst=.002,nBad=0,drop=0,witness=null;
for(let i=0;i<450000;i++){
 const x=324.84+u()*.72,z=106.155-(x-324.89)*.1062+(u()-.5)*.045,dir=i%2===1?1:-1,dx=dir*(.004+.023*u()),dz=-.1062*dx;
 const args=[x,z,.01165+u()*.0005,dx,dz];
 const bad=fn(...args);
 if(!bad)continue;
 nBad++;
 if(bad.m.y<-.01)drop++;
 if(Math.abs(bad.m.y)>worst||bad.m.y<-.03){
   witness={i,args,bad,withoutLand:control(...args),noSnap:nosnap(...args)};
   worst=Math.abs(bad.m.y);
   if(bad.m.y<-.03)break;
 }
}
console.log({worst,nBad,drop});console.log(JSON.stringify(witness));fs.writeFileSync("flex.json",JSON.stringify({worst,nBad,drop,witness},null,2));

