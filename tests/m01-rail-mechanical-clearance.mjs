import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
import {withBrowser} from "./browser.mjs";
let result;
await withBrowser(async page=>{
 await page.goto("/__blank");
 result=await page.evaluate(async()=>{
  const {R,T}=await import("/tests/m01p-host-deps.ts");
  const {ridgeNetwork:n}=await import("/src/cartography/rail-network-recipe.ts");
  const {mountNetworkDevices}=await import("/src/cartography/rail-network-view.ts");
  const {createRailNetworkCart}=await import("/src/cartography/rail-network.ts");
  const {rotaryBed,radial,plus}=await import("/src/cartography/rail-rotary.ts");
  const {createRailLift}=await import("/src/cartography/rail-lift.ts");
  const {railFrame}=await import("/src/cartography/rail-volume.ts");
  await R.init();
  const world=new R.World({x:0,y:0,z:0}),V=T.Vector3,root=new T.Group(),registry=new Map(),hard=[];
  function init(c,p,size,isHard=false){
   const b={c,p:p.clone(),size,isHard};registry.set(c.handle,b);if(isHard)hard.push(b);return b;
  }
  const view=mountNetworkDevices(n,root,(p,r,h)=>init(world.createCollider(R.ColliderDesc.cylinder(h/2,r).setTranslation(p.x,p.y,p.z)),p,[2*r,h,2*r]),
   (p,size,yaw,isHard)=>{
    const q=new T.Quaternion().setFromAxisAngle(new V(0,1,0),yaw);
    const c=world.createCollider(R.ColliderDesc.cuboid(...size.map(x=>x*.5)).setTranslation(p.x,p.y,p.z).setRotation(q));
    const b=init(c,p,size,isHard);
    return {setTranslation(x){b.p.copy(x);c.setTranslation(x);}};
   });
  const state=createRailNetworkCart((a,b)=>({freeM:b-a,blockerId:null}),n).state();
  // Rail/wheel and deck/tread supporting contacts omitted; tested separately.
  const shell=[
   ["wagon",new R.Cuboid(1.248,.335,.674),new V(-.004,.742,0)],
   ["front light",new R.Cuboid(.067,.15,.15),new V(1.23,.90,0)],
   ["rear coupler",new R.Cuboid(.16,.11,.15),new V(-1.34,.51,0)],
   ["seated torso",new R.Cuboid(.32,.38,.34),new V(-.18,1.275,0)],
   ["head",new R.Ball(.265),new V(-.18,1.65,0)]
  ];
  const report={poses:{},gateMeshMaxErrorM:0,badGateStates:[],penetrations:[],aligned:[],lift:[]};
  const pos=new V(),sc=new V();
  function draw(x){
   const current=view.draw(x);root.updateMatrixWorld(true);world.updateSceneQueries();
   for(const b of hard){
    let best=Infinity;
    root.traverse(o=>{
     if(!(o instanceof T.Mesh)||o.geometry?.type!=="BoxGeometry")return;
     o.getWorldScale(sc);
     if(Math.max(...b.size.map((s,i)=>Math.abs(s-sc.getComponent(i))))>.00001)return;
     best=Math.min(best,o.getWorldPosition(pos).distanceTo(b.p));
    });
    report.gateMeshMaxErrorM=Math.max(best,report.gateMeshMaxErrorM);
   }
   return current;
  }
  function hit(track,label,poseId){
   report.poses[label]=(report.poses[label]??0)+1;
   const f=railFrame(track);
   for(const [body,shape,offset] of shell){
    const p=offset.clone().applyQuaternion(f.q).add(f.p);
    world.intersectionsWithShape(p,f.q,shape,c=>{
     const g=registry.get(c.handle);
     if(report.penetrations.length<32)report.penetrations.push({label,poseId,body,center:p.toArray(),
      obstacle:g?.p.toArray(),size:g?.size,hard:g?.isHard===true});
     return true;
    });
   }
  }
  const dt=1/60,bed=rotaryBed(n.hub,"west-in"),car={m:-.022,v:0,contained:true};
  function checkHub(phase,group){
   const hub=bed.view(),current=draw({...state,phase,hub});
   const ids=n.hub.ports.filter(p=>{
    const ray=new V(...radial(p.outward)),a=new V(...p.position).addScaledVector(ray,.70);a.y+=1.16;
    return !world.castRay(new R.Ray(a,ray.negate()),1.40,true,undefined,undefined,undefined,undefined,c=>registry.get(c.handle)?.isHard);
   }).map(p=>p.id);
   if(JSON.stringify(ids)!==JSON.stringify(current.ports)||ids.length>1||
    hub.phase!=="locked"&&ids.length||hub.held&&hub.alignedRole==="in"&&ids.length)report.badGateStates.push({phase,id:hub.aligned,ids,model:current.ports});
   if(hub.locked)report.aligned.push({group,id:hub.aligned,gateOpen:ids,gapM:current.gapM});
   hit({position:hub.held?hub.anchor:plus(n.hub.center,hub.dir,car.m),tangent:hub.dir},group,hub.yaw);
   return hub;
  }
  checkHub("rotaryReady","rotor-west-in");
  for(const [next,dir] of [["east-loop",1],["north-in",1],["east-loop",-1],["west-return",-1]]){
   if(!bed.begin(next,car,dir))throw Error("rotary fixture refused "+next);
   for(let i=0;i<480&&bed.view().phase!=="locked";i++){
    bed.step(dt);if(i%8===0&&bed.view().phase!=="locked")checkHub("rotaryBusy","rotary-turn");
   }
   const end=checkHub("rotaryDocked","rotor-"+next);
   if(next==="east-loop"||next==="west-return"){
    const lane=next==="east-loop"?n.paths.fanout:n.paths.return;
    for(let s=n.handoff+end.offset;s<n.handoff+n.hub.radiusM+5;s+=.16)hit(lane.at(s),"rotor-exit-"+next,s);
   }
  }
  const lift=createRailLift(n.lift),parked={aboard:true,sM:-.022,vMps:0,clear:true};
  const liftDraw=v=>draw({...state,phase:"liftBusy",lift:v});
  liftDraw(lift.view());
  for(let s=n.paths.toLift.berthM-6;s<n.paths.toLift.berthM;s+=.16)hit(n.paths.toLift.at(s),"lift-low-entry",s);
  if(!lift.request(parked))throw Error("lift admission rejected");
  for(let i=0;i<600&&!lift.view().releaseOpen;i++){
   lift.step(dt,parked);const q=lift.view();if(i%6===0){
    const v=liftDraw(q);report.lift.push({phase:q.phase,heightM:q.heightM,deckYM:v.liftY,assembly:v.assembly});
    hit({position:q.anchor,tangent:n.lift.forward},"lift-occupied",q.heightM);
   }
  }
  if(!lift.view().releaseOpen)throw Error("lift did not release");
  liftDraw(lift.view());
  for(let s=n.handoff+parked.sM;s<n.handoff+n.lift.deckLengthM/2+7;s+=.16)hit(n.paths.ridge.at(s),"lift-high-exit",s);
  const clear={aboard:false,sM:n.lift.deckLengthM/2+n.lift.cartHalfM+.15,vMps:.8};
  if(!lift.clearAfterExit(clear)||!lift.requestReturnEmpty())throw Error("empty-lift fixture rejected");
  for(let i=0;i<600&&!lift.view().boardOpen;i++){lift.step(dt,clear);if(i%8===0)liftDraw(lift.view());}
  if(!lift.view().boardOpen)throw Error("empty-lift fixture did not reset");
  report.colliders=registry.size;report.hardGateColliders=hard.length;world.free();return report;
 });
});
const output=JSON.stringify({schema:"windstars.qa.mechanical-clearance.v1",scope:"Mounted Three and matching Rapier query sweep; not Android, full road/track clearance, or signed touch.",...result},null,2)+"\n";
if(process.env.M01_MECH_EVIDENCE)writeFileSync(process.env.M01_MECH_EVIDENCE,output);
console.log(output);
assert(result.gateMeshMaxErrorM<.000001);
assert.deepEqual(result.badGateStates,[]);
assert.deepEqual(result.penetrations,[]);
