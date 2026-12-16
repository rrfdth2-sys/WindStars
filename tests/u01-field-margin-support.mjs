// L1: exact old local terrain triangles, existing KCC and the planted points.
// No renderer, full world, device, route authorization or bespoke support.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import R from "@dimforge/rapier3d-compat/rapier.es.js";
const [fieldPath,dataPath,outPath]=process.argv.slice(2);
assert(fieldPath&&dataPath&&outPath,"pass exact field, candidate staging receipt and fresh output");
const sha=b=>createHash("sha256").update(b).digest("hex");
const fieldRaw=read(fieldPath),dataRaw=read(dataPath),scene=JSON.parse(dataRaw),base=JSON.parse(fieldRaw);
assert.equal(sha(fieldRaw),scene.sourceWorld);assert.equal(scene.preservedPayload.count,33);
assert.equal(scene.combinedInstances,51);assert.equal(Object.keys(scene.activeRailGeometry).length,9);
assert.equal(scene.activeRailGeometry["jade-west-return"],"2245bee6f908f51fa99b16ec0e435e4ae42f91894bdec0753332222953e984e1");
assert.equal(scene.activeRailGeometry["silver-foothills"],"b23da4199b00a1949c24685118af967e798a46451520481de229307a335fa4c5");
assert(scene.changes.every(x=>x.kind==="model"&&x.solid===false));
const d=base.find(q=>q.id==="creekwind"),field=d.field,[left,far,right]=field.bounds,W=right-left+1;
const y=(x,z)=>field.heights[x-left+W*(z-far)];
const x0=299,x1=320,z0=95,z1=114,w=x1-x0+1;
const v=[],ind=[];
for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
  assert(Number.isFinite(y(x,z)),"terrain sample outside sealed patch");
  v.push(x,y(x,z),z);
  if(x<x1&&z<z1){
    const a=(z-z0)*w+x-x0;
    ind.push(a,a+w,a+1,a+1,a+w,a+w+1);
  }
}
await R.init();
const V=(x,y,z)=>({x,y,z}),Q={x:0,y:0,z:0,w:1};
const world=new R.World(V(0,-9.81,0));
const slope=world.createCollider(R.ColliderDesc.trimesh(Float32Array.from(v),Uint32Array.from(ind),R.TriMeshFlags.FIX_INTERNAL_EDGES));
const actor=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
const capsule=world.createCollider(R.ColliderDesc.capsule(.53,.27),actor);
const kcc=world.createCharacterController(.01);
kcc.enableSnapToGround(.12);
world.step();
function foot(x,z) {
  const r=world.castRay(new R.Ray(V(x,30,z),V(0,-1,0)),22,true,
    undefined,undefined,undefined,undefined,q=>q.handle===slope.handle);
  assert(r,"exact original triangles did not support "+x+","+z);
  return 30-r.timeOfImpact;
}
const roots=scene.changes.map(({id,points:[p]})=>{
 const [x,h,z]=p,err=Math.abs(foot(x,z)-h);
 assert(err<.00055,"schema millimetre root drift");
 return {id,errorM:err};
});
const gap=scene.changes[0].points[0].slice();
gap[1]+=.08;
assert(Math.abs(foot(gap[0],gap[2])-gap[1])>.079,"airborne negative drift not detected");
const road=d.ways.find(q=>q.id==="cw-main").points.filter(([x])=>x>=302.09&&x<=309.90);
assert(road.length>=18);
const before=road[0], start=V(before[0],foot(before[0],before[2])+.81,before[2]);
actor.setTranslation(start,true);world.step();
const step=()=>actor.translation(), range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
let last=step(), travelM=0, minFoot=Infinity,maxFoot=-Infinity,maxCapsuleContact=0,minFloorY=Infinity,maxFloorY=-Infinity, steps=0;
for(const p of [...road.slice(1),...road.slice(0,-1).reverse()]){
  let n=0;
  while(range(step(),{x:p[0],z:p[2]})>.09){
    assert(n++<65,"old road could not be traversed on exact local mesh");
    const a=step(), dx=p[0]-a.x,dz=p[2]-a.z,span=Math.hypot(dx,dz), speed=Math.min(.044,span);
    kcc.computeColliderMovement(capsule,V(dx*speed/span,-.032,dz*speed/span),
      undefined,undefined,q=>q.handle===slope.handle);
    const m=kcc.computedMovement();
    actor.setNextKinematicTranslation(V(a.x+m.x,a.y+m.y,a.z+m.z));
    world.step();const current=step(),h0=foot(current.x,current.z);
    const clearance=current.y-.80-h0;
    // On grades the closest point is usually offset from the centre ray.
    // Retain the raw foot-centre measure too, under the F 50 mm gate.
    const support=world.castShape(current,Q,V(0,-1,0),capsule.shape,0,.08,true,
      undefined,undefined,undefined,undefined,q=>q.handle===slope.handle);
    assert(support&&Number.isFinite(support.time_of_impact),"lost physical capsule support");
    maxCapsuleContact=Math.max(maxCapsuleContact,support.time_of_impact);
    minFoot=Math.min(minFoot,clearance);maxFoot=Math.max(maxFoot,clearance);
    minFloorY=Math.min(minFloorY,h0);maxFloorY=Math.max(maxFloorY,h0);
    travelM+=range(current,last);last=current;steps++;
  }
}
const returnM=range(step(),start);
assert(steps>360&&travelM>19&&returnM<.092,"unexpected physical local-road witness");
assert(minFoot>-.002&&maxFoot<.05&&maxCapsuleContact<.05&&world.colliders.len()===2,JSON.stringify({minFoot,maxFoot,maxCapsuleContact,colliders:world.colliders.len(),travelM,returnM}));
const p={schema:"windstars.u01.field-margin-support/1",
 scope:"L1 isolated Rapier and the actual original triangulated field samples only; not full game",
 rapier:R.version(),fieldSha256:sha(fieldRaw),stageReceiptSha256:sha(dataRaw),
 confirmedRootSamples:roots.length,maxRootGapM:Math.max(...roots.map(x=>x.errorM)),roots,
 negativeRootGapM:Math.abs(foot(gap[0],gap[2])-gap[1]),noAdditionalSceneryColliders:true,
 westRoad:{path:"cw-main",nativeTerrainTriangles:ind.length/3,steps,travelM,returnM,minFoot,maxFoot,maxCapsuleContact,minFloorY,maxFloorY},
 spec50Mm:{maxM:.05,pass:true},
 optionalTighter30Mm:{maxM:.03,pass:maxCapsuleContact<.03,meaning:"stricter diagnostic, not a release claim"},
 actualWeb:"NOT RUN by this L1 test",android:"NOT RUN"};
world.free();
write(outPath,JSON.stringify(p,null,2)+"\n",{flag:"wx",mode:0o600});
console.log(JSON.stringify({scope:p.scope,root:p.maxRootGapM,from:p.westRoad}));
