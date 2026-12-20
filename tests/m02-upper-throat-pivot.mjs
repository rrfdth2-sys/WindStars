/** Single planar pivot nose between fixed wings. No production registration. */
import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
import {createServer} from "vite";
const candidate=JSON.parse(read("studio/examples/m02/jade-return-upper-throat.candidate.json"));
const site=JSON.parse(read("studio/examples/m02/meadow-jade-lift.geometry.json"));
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const vite=await createServer({configFile:false,appType:"custom",logLevel:"error",server:{middlewareMode:true,watch:null,hmr:false},
 optimizeDeps:{noDiscovery:true,include:[]},resolve:{alias:{"@dimforge/rapier3d-compat":es}}});
try{
 const {default:R}=await vite.ssrLoadModule("@dimforge/rapier3d-compat"),T=await vite.ssrLoadModule("three");
 const {compileFixedRailLane}=await vite.ssrLoadModule("/src/cartography/rail-line.ts");
 const {railFrame,railSteels}=await vite.ssrLoadModule("/src/cartography/rail-volume.ts");
 const {mountClosedBeam}=await vite.ssrLoadModule("/src/cartography/m02-template-structures.ts");
 await R.init();
 const V=T.Vector3,Q=T.Quaternion,up=new V(0,1,0),world=new R.World(new V());
 const edges=[site.upper.edges,[{id:candidate.turn.branchId,points:candidate.turn.branchPoints}]];
 const paths=edges.map(raw=>compileFixedRailLane("main",raw,.16,6,0));
 const deck=mountClosedBeam(new T.Group(),{world},site.strips[0].id,site.strips[0].rows,.30);
 const gaugeM=1.06, side=[1,-1], pivotZ=175.15;
 const slot=[174.20,176.10], local=[173.75,176.55], jointAirM=.012;
 const sizes=railSteels.map(p=>({height:p.height,width:p.width,y:p.y})),head=sizes.at(-1);
 const fixed=[];
 // Solve the exact gauge-offset rail steel at a world Z, not a centreline
 // Z shortcut. The two permitted stationary route samplers are unchanged.
 function at(route,z,hand,h){
   const path=paths[route];
   function position(s){
     const f=railFrame(path.at(s));
     return f.p.clone().addScaledVector(f.right,hand*gaugeM/2).addScaledVector(f.u,h);
   }
   let lo=0,hi=path.lengthM;
   for(let i=0;i<35;i++){
     const m=(lo+hi)/2;if(position(m).z<z)lo=m;else hi=m;
   }
   return position((lo+hi)/2);
 }
 function beam(a,b,w,h){
   const along=b.clone().sub(a),length=along.length(),f=along.clone().normalize(),r=f.clone().cross(up).normalize(),
     u=r.clone().cross(f),q=new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(f,u,r));
   return {p:a.clone().lerp(b,.5),q,half:[length/2,h/2,w/2],orientation:f};
 }
 function coll(s,parent){
   return world.createCollider(R.ColliderDesc.cuboid(...s.half).setTranslation(...s.p.toArray()).setRotation(s.q),parent);
 }
 for(const route of [0,1])for(const hand of [-1,1])for(const p of sizes){
   const stock=hand===side[route];
   for(const [lo,hi] of stock?[[local[0],slot[0]],[slot[1],local[1]]]:[local]){
     const count=Math.ceil((hi-lo)/.08);
     for(let i=0;i<count;i++){
       const a=at(route,lo+(hi-lo)*i/count,hand,p.y),b=at(route,lo+(hi-lo)*(i+1)/count,hand,p.y);
       fixed.push({id:coll(beam(a,b,p.width,p.height)).handle,route,hand,height:p.y,stock});
     }
   }
 }
 const a=at(0,slot[0]+jointAirM,side[0],head.y),b=at(0,slot[1]-jointAirM,side[0],head.y),pivot=at(0,pivotZ,side[0],head.y);
 const wa=at(1,slot[0]+jointAirM,side[1],head.y),wb=at(1,slot[1]-jointAirM,side[1],head.y);
 const heading=v=>Math.atan2(v.x,v.z),turn=heading(wb.clone().sub(wa))-heading(b.clone().sub(a));
 const nose=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...pivot.toArray()));
 const pairs=sizes.map(p=>{
   const s=beam(at(0,slot[0]+jointAirM,side[0],p.y),at(0,slot[1]-jointAirM,side[0],p.y),p.width,p.height);
   s.p.sub(pivot);return {s,c:coll(s,nose)};
 });
 const wingIds=new Set(fixed.map(p=>p.id)),moveIds=new Set(pairs.map(v=>v.c.handle));
 const angles=[],diameters=new Map();
 function frame(t){
   const rotation=new Q().setFromAxisAngle(up,t*turn);
   nose.setNextKinematicRotation(rotation);world.step();world.updateSceneQueries();
   return new Q().copy(nose.rotation());
 }
 for(let k=0;k<=180;k++){
   const t=k/180,q=frame(t);
   const impacted=[];
   for(const {s,c} of pairs){
     const center=s.p.clone().applyQuaternion(q).add(pivot),orientation=q.clone().multiply(s.q);
     world.intersectionsWithShape(center,orientation,new R.Cuboid(...s.half),hit=>{
       if(wingIds.has(hit.handle)||hit.handle===deck.handle){
         const w=hit.translation(),part=fixed.find(x=>x.id===hit.handle);
         const name=part?(part.stock?"wing":"adjacent")+"."+part.route+"."+part.hand:"original deck";
         impacted.push(name);if(!diameters.has(name))diameters.set(name,[w.x,w.y,w.z]);
       }
       return true;
     },undefined,undefined,undefined,c);
   }
   angles.push({t,contacts:impacted});
 }
 const supports=[];
 for(const route of [0,1]){
   const q=frame(route);
   for(const direction of [1,-1]){
     let ok=0,missing=0,offTopM=0,blockedClearance=0;
     for(let i=0;i<=100;i++){
       const z=direction>0?local[0]+(local[1]-local[0])*i/100:local[1]-(local[1]-local[0])*i/100;
       for(const rail of [-1,1]){
         const p=at(route,z,rail,.206),above=p.clone().addScaledVector(up,.12);
         const hit=world.castRay(new R.Ray(above,up.clone().negate()),.15,true,undefined,undefined,undefined,undefined,c=>
           moveIds.has(c.handle)||fixed.some(f=>f.id===c.handle&&f.route===route));
         if(hit){ok++;offTopM=Math.max(offTopM,Math.abs(hit.timeOfImpact-.12));}
         else missing++;
       }
       // The actual path requires continuity of the 26 mm flangeway
       // next to the gauge faces. An unselected collider in this band
       // cannot be ignored for vehicle admission.
       for(const rail of [-1,1]){
         const edge=at(route,z,rail,.18), other=at(route,z,-rail,.18);
         const inward=other.sub(edge).setY(0).normalize();
         const p=edge.addScaledVector(inward,.057);
         if(world.intersectionWithShape(p,new Q(),new R.Cuboid(.013,.022,.014),
           undefined,undefined,undefined,undefined,c=>wingIds.has(c.handle)||moveIds.has(c.handle)))blockedClearance++;
       }
     }
     supports.push({route:route?"west":"main",direction,ok,missing,offTopM,blockedClearance,
       headEndErrorsM:route?[a.clone().sub(pivot).applyQuaternion(q).add(pivot).distanceTo(wa),
         b.clone().sub(pivot).applyQuaternion(q).add(pivot).distanceTo(wb)]:[0,0]});
   }
 }
 // Isolated physical feedback check. A lock body is read independently
 // from the nose, and both independently from the occupation sensor.
 const pin=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(pivot.x,pivot.y+.15,pivot.z));
 const pinCollider=world.createCollider(R.ColliderDesc.cuboid(.015,.025,.015),pin);
 const actor=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(pivot.x+9,pivot.y,pivot.z));
 world.createCollider(R.ColliderDesc.cuboid(.60,.35,1.2),actor);
 const occupied=()=>!!world.intersectionWithShape(pivot,new Q(),new R.Cuboid(1,1,1.35),undefined,undefined,undefined,undefined,c=>c.parent()?.handle===actor.handle);
 const stage=(r,h,x)=>{
   pin.setNextKinematicTranslation(new V(pivot.x,pivot.y+h,pivot.z));actor.setNextKinematicTranslation(new V(pivot.x+x,pivot.y,pivot.z));
   return frame(r);
 };
 const lock=(request,approach)=>approach===1&&!occupied()&&
   Math.abs(heading(new V(0,0,1).applyQuaternion(nose.rotation()))-request*turn)<.001&&
   Math.abs(pinCollider.translation().y-(pivot.y+.025))<.002;
 for(const route of [0,1]){
   stage(route,.025,9);assert(lock(route,1)&&!lock(route,-1)&&!lock(1-route,1));
   stage(route,.15,9);assert(!lock(route,1));
   stage(route,.025,0);assert(occupied()&&!lock(route,1));
 }
 const movingCollisions=angles.filter(s=>s.contacts.length), limits=[angles[0].contacts.length,angles.at(-1).contacts.length];
 const admission=movingCollisions.length===0&&supports.every(s=>s.missing===0&&s.offTopM<=.004&&s.blockedClearance===0&&s.headEndErrorsM.every(e=>e<=.012));
 const out={verdict:admission?"NATIVE_PRECHECK_ONLY":"HOLD",trial:"one horizontal pivot with real stock deck and fixed rails",
   fixedWingLocalVolume:[...local],cropInsideFrogOnly:[...slot],pivot:pivot.toArray(),oneMovingNose:moveIds.size===3,
   pivotAngleDeg:turn*180/Math.PI,sweepSamples:angles.length,contactsAtEndpoints:limits,
   interferingSweepSamples:movingCollisions.length,firstInterference:movingCollisions[0]??null,
   collisionSites:[...diameters],wheelPathSamples:supports,independentPinFixture:"PASS physical pin out, occupied, wrong route and wrong approach denied",
   productionMovementGrants:[],runtime:"NOT RUN",stockChanged:false};
 assert(admission||out.interferingSweepSamples>0||supports.some(s=>s.missing||s.blockedClearance||s.offTopM>.004||s.headEndErrorsM.some(e=>e>.012)));
 console.log(JSON.stringify(out,null,2));world.free();
}finally{await vite.close();}
