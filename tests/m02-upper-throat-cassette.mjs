/** One reversible, lowered alternate-stock cassette trial. A failed static
 * mounting or transfer phase prevents all route grants and browser drive. */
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
 const {default:R}=await vite.ssrLoadModule("@dimforge/rapier3d-compat"), T=await vite.ssrLoadModule("three");
 const {mountRailTrack}=await vite.ssrLoadModule("/src/cartography/rail-fixed-track.ts");
 const {compileFixedRailLane}=await vite.ssrLoadModule("/src/cartography/rail-line.ts");
 await R.init();
 const V=T.Vector3, y=new V(0,1,0), down=(p,d)=>p.clone().addScaledVector(y,-d);
 const crop=[169.8,178.7], dat=site.strips[0].rows;
 const {mountClosedBeam}=await vite.ssrLoadModule("/src/cartography/m02-template-structures.ts");
 const {railFrame}=await vite.ssrLoadModule("/src/cartography/rail-volume.ts");
 const thick=.30; // exact immutable G mountClosedBeam depth
 const demo=new R.World(new V());
 const base=mountClosedBeam(new T.Group(),{world:demo},site.strips[0].id,dat,thick);
 const main=[],branch=[];
 const get=(edges,label,out)=>{
   const r=compileFixedRailLane("main",edges,.16,6,0);
   mountRailTrack({schema:"windstars.rail.gameplay.v1",id:label,gaugeM:1.06,maxGrade:.16,routes:{main:r,siding:r},switchM:r.lengthM,homeM:0},
     [],()=>false,true,null,p=>{if(p.kind==="steel"&&p.position.z>=crop[0]&&p.position.z<=crop[1])out.push(p);},new T.Group());
   return r;
 };
 const mainPath=get(site.upper.edges,"m02.stock.cassette",main);
 const branchPath=get([{id:candidate.turn.branchId,points:candidate.turn.branchPoints}],"m02.branch.cassette",branch);
 assert(main.length>100&&branch.length>100);
 const shape=p=>new R.Cuboid(...p.size.map(n=>n*.5));
 const solid=(w,p,parent)=>w.createCollider(R.ColliderDesc.cuboid(...p.size.map(n=>n*.5))
   .setTranslation(...p.position.toArray()).setRotation(p.rotation),parent);
 const bodies=[demo.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()),demo.createRigidBody(R.RigidBodyDesc.kinematicPositionBased())];
 const ids=[main,branch].map((a,i)=>new Set(a.map(p=>solid(demo,p,bodies[i]).handle)));
 function readAt(offsets){
   // Advance the actual two kinematic carriers (no visibility mask, no
   // disabling the stock deck or either set of steel colliders).
   for(const [i,q] of bodies.entries())q.setNextKinematicTranslation(new V(0,-offsets[i],0));
   demo.step();demo.updateSceneQueries();
   const installed=bodies.map(q=>-q.translation().y), trim=[];
   let beam=0,pair=0;
   for(const [i,rows] of [main,branch].entries()){
     const offset=installed[i];
     assert(Math.abs(offset-offsets[i])<1e-6);
     for(const p of rows){
       const position=down(p.position,offset), hits=(owner)=>demo.intersectionWithShape(position,p.rotation,shape(p),
         undefined,undefined,undefined,undefined,c=>owner(c.handle))!==null;
       if(hits(h=>h===base.handle)){beam++;if(trim.length<3)trim.push(position.toArray());}
       if(i===1&&hits(h=>ids[0].has(h)))pair++;
     }
   }
   return {strokeM:installed,deckIntrusions:beam,crossSteelContacts:pair,sample:trim};
 }
 const staticOverlap=readAt([0,0]), mainSet=readAt([0,.12]),branchSet=readAt([.12,0]),bothLevel=readAt([.12,.12]);
 const staggered=readAt([.12,.23]),staggeredReverse=readAt([.23,.12]);
 const total=v=>v.deckIntrusions+v.crossSteelContacts;
 // Bounded sweep of the single selected vertical concept. In the real
 // overlap region, a continuous rest-to-rest order swap must cross zero
 // relative offset. This record does not assert anything about lateral
 // drawers, pivot blades or a different civil design.
 const feasible=[];
 for(let i=0;i<=23;i++){
   const z=i/100,q=readAt([z,z]);if(total(q)===0)feasible.push(z);
 }
 assert(staticOverlap.crossSteelContacts>0);
 assert(bothLevel.crossSteelContacts>0);
 assert(staggered.deckIntrusions>0&&staggeredReverse.deckIntrusions>0);
 assert.deepEqual(feasible,[]);

 // Independent Rapier sensor fixture at its own small mechanical station.
 // Keep tests separate from the installation: a positive pin alone cannot
 // grant this unfinished roadway. No second game movement integrator.
 const sensors=new R.World(new V()), pos=(x,z=0)=>new V(x,0,z);
 const blade=sensors.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(-.12,0,0));
 const bolt=sensors.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(-.12,0,.12));
 const span=sensors.createCollider(R.ColliderDesc.cuboid(.024,.025,.06).setSensor(true));
 for(const [q,d] of [[blade,.014],[bolt,.012]])sensors.createCollider(R.ColliderDesc.cuboid(d,d,d),q);
 const occupier=sensors.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(2,0,0));
 const live=sensors.createCollider(R.ColliderDesc.cuboid(.02,.02,.02),occupier);
 const tick=(b,p,o)=>{
   blade.setNextKinematicTranslation(pos(b));bolt.setNextKinematicTranslation(pos(b,p));occupier.setNextKinematicTranslation(pos(o));
   sensors.step();sensors.updateSceneQueries();
 };
 const occupied=()=>!!sensors.intersectionWithShape(span.translation(),span.rotation(),new R.Cuboid(.024,.025,.06),
   undefined,undefined,undefined,undefined,c=>c.handle===live.handle);
 const latch=(route,direction)=>direction===1&&!occupied()&&Math.abs(blade.translation().x-(route==="main"?-.12:.12))<.002&&
   Math.abs(blade.translation().x-bolt.translation().x)<.002&&Math.abs(bolt.translation().z-(-.04))<.002;
 const result=[];
 for(const [route,x] of [["main",-.12],["west",.12]]){
   tick(x,-.04,2);assert(latch(route,1));assert(!latch(route,-1));assert(!latch(route==="main"?"west":"main",1));
   tick(x,.12,2);assert(!latch(route,1)); // blade at same position, bolt physically out
   tick(x,-.04,0);assert(occupied());assert(!latch(route,1));
   result.push({route,positiveAtMechanicalFixtureOnly:true,rejected:["bolt out","occupied","wrong route","wrong direction"]});
 }
 const support=[];
 for(const [i,path] of [mainPath,branchPath].entries()){
   readAt(i===0?[0,.12]:[.12,0]);
   for(const sign of [1,-1]){
     let railContacts=0,misses=0,maxRailTopOffsetM=0;
     for(let k=0;k<=Math.ceil(path.lengthM/.05);k++){
       const d=Math.min(k*.05,path.lengthM),sample=path.at(sign===1?d:path.lengthM-d);
       if(sample.position[2]<170.4||sample.position[2]>178.1)continue;
       const f=railFrame(sample);
       for(const side of [-1,1]){
         const origin=f.p.clone().addScaledVector(f.right,.53*side).addScaledVector(f.u,.28);
         const ray=demo.castRay(new R.Ray(origin,f.u.clone().negate()),.12,true,undefined,undefined,undefined,undefined,c=>ids[i].has(c.handle));
         if(!ray){misses++;continue;}railContacts++;
         maxRailTopOffsetM=Math.max(maxRailTopOffsetM,Math.abs(ray.timeOfImpact-(.28-.206)));
       }
     }
     support.push({route:i===0?"main":"west",direction:sign,railContacts,misses,maxRailTopOffsetM});
   }
 }
 assert(support.every(r=>r.railContacts>100&&r.misses===0&&r.maxRailTopOffsetM<.004));
 const authorization=Math.min(total(mainSet),total(branchSet))===0&&feasible.length>0;
 assert.equal(authorization,false);
 console.log(JSON.stringify({result:"HOLD: vertical cassette cannot swap within unchanged stock deck",crop,mainRailParts:main.length,
   branchRailParts:branch.length,stockUpperDeckDepthM:thick,staticOverlap,mainSet,branchSet,bothLevel,staggered,staggeredReverse,
   equalDepthSamples:24,feasible,staticSeatedRailSupport:support,resultMechanicalSensorFixture:result,authorizedEdges:[],runtime:"NOT RUN"},null,2));
 sensors.free();demo.free();
}finally{await vite.close();}
