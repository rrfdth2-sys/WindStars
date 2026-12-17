import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {loadForge} from "../tools/forge-loader.mjs";
const api=await loadForge("/src/cartography/m02-vehicle-profile.ts"),views=await loadForge("/src/cartography/m02-passenger-preview.ts");
const rails=await loadForge("/src/cartography/rail-cart.ts"),mine=api.MINE_CART_PROFILE,train=api.SURFACE_PASSENGER_PROFILE;
const fit={place:"surface",gaugeM:1.06,minRadiusM:12.60,absMaxGrade:.045,absMaxBankDeg:5,halfWidthM:1.28,topAboveRailM:2.60,verifiedSweep:true};
const near=(a,b,eps=1e-6)=>assert(Math.abs(a-b)<=eps,String(a)+" vs "+String(b));
const hash=b=>createHash("sha256").update(b).digest("hex");
test("existing mine identity, axle, lifted capability and motion preset remain unchanged",()=>{
 assert.equal(mine.id,"trial.rail.cart.01");assert.deepEqual(mine.motion,rails.railCartPreset);
 assert.equal(mine.gaugeM,1.06);assert.deepEqual(mine.cells[0].bogies.map(x=>x.centerM),[-.78,.78]);
 assert.equal(mine.cells[0].lengthM,2.4);assert.equal(mine.cells[0].widthM,1.24);
 assert.equal(api.vehicleClearance(mine,{...fit,place:"lift"}),"PASS");
 assert.equal(api.railVehicleProfile("not-registered"),null);
 assert.notEqual(train.id,mine.id);
});
test("two connected surfaces fit the 8.36m gauge contract, seats and door",()=>{
 const [l,c]=train.cells;near(l.centerSM+l.lengthM/2,4.18);near(c.centerSM-c.lengthM/2,-4.18);
 near(l.centerSM-l.lengthM/2-(c.centerSM+c.lengthM/2),.36);
 near(train.lengthM,8.36);near(train.halfLongM+train.stopBufferM,4.80);
 assert.equal(train.motion.maxForwardMps,2.65);assert.equal(train.motion.maxReverseMps,1.25);
 assert.equal(train.motion.tractionMps2,.98);assert.equal(train.motion.brakeMps2,1.95);
 assert.equal(c.seats.length,4);assert.deepEqual(api.vehicleDock(train,"coach",1).offsetM,[-1.98,.766,.88]);
 assert.equal(api.vehicleDock(train,"loco",1),null);
 assert.throws(()=>{c.bogies[0].axlesM[0]=10},TypeError);
});
test("deny wrong-gauge, narrow, steep, tight, unverified and mining/lift/turntable routes for the train",()=>{
 assert.equal(api.vehicleClearance(train,fit),"PASS");
 for(const place of ["subsurface","lift","turntable"])assert.equal(api.vehicleClearance(train,{...fit,place}),"ZONE_DENIED");
 assert.equal(api.vehicleClearance(train,{...fit,gaugeM:1.435}),"WRONG_GAUGE");
 for(const change of [{minRadiusM:11.9},{absMaxGrade:.081},{absMaxBankDeg:5.1}])
  assert.equal(api.vehicleClearance(train,{...fit,...change}),"ROUTE_SHAPE");
 for(const change of [{halfWidthM:1.27},{topAboveRailM:2.59}])
  assert.equal(api.vehicleClearance(train,{...fit,...change}),"CLEARANCE");
 assert.equal(api.vehicleClearance(train,{...fit,verifiedSweep:false}),"UNPROVEN_SWEEP");
 assert.equal(api.vehicleClearance(train,{...fit,minRadiusM:NaN}),"INVALID_SURVEY");
});
const port={vehicleId:"m02.transfer.passenger.cart",profileId:train.id,routeId:"m02.transfer.passenger",
 stationId:"m02.transfer.platform",routeRevision:"m02.transfer.rev1",parkSM:8.0,freeAheadM:7,freeBehindM:8,clearance:fit};
const pose={sM:8.02,direction:1,speedMps:0,brakeHeld:true,seatOccupied:false,mechanismOwned:false};
test("parked save is namespaced and restores only to the same certified vehicle, route revision, berth and direction",()=>{
 const parked=api.encodeVehiclePark(port,pose);assert(parked.key.startsWith(api.VEHICLE_PARK_NAMESPACE));
 assert.equal(api.restoreVehiclePark(port,parked.raw).sM,pose.sM);
 for(const delta of [{vehicleId:"m02.other.cart"},{profileId:mine.id},{routeId:"m02.other.route"},{stationId:"m02.other.halt"},
  {routeRevision:"m02.transfer.rev2"},{freeAheadM:4.81},{freeBehindM:4.81},{clearance:{...fit,place:"lift"}}])
  assert.equal(api.restoreVehiclePark({...port,...delta},parked.raw),null);
 for(const delta of [{speedMps:.0001},{brakeHeld:false},{seatOccupied:true},{mechanismOwned:true},{sM:8.15},{direction:0}])
  assert.equal(api.encodeVehiclePark(port,{...pose,...delta}),null);
 assert.equal(api.restoreVehiclePark(port,"{}"),null);
 assert.equal(api.restoreVehiclePark(port,parked.raw.replace('"schema":1','"schema":1,"schema":1')),null);
 assert.equal(api.restoreVehiclePark(port,parked.raw.slice(0,-1)+',"ride":true}'),null);
});
test("only the same stock integrator runs; default and explicitly selected mine produce identical state",()=>{
 const ln={homeM:15,switchM:Infinity,routes:{main:{berthM:180,at:s=>({position:[s,0,0],tangent:[1,0,0],edgeId:"bench"})}}};
 const q=(a,b)=>({freeM:Math.abs(b-a),blockerId:null});
 const make=motion=>rails.createRailCart(ln,q,{fixedLane:"main",...(motion?{motion}:{}),localReverse:{minimum:()=>15,maxMps:4}});
 const a=make(),b=make(mine.motion),c=make(train.motion);for(const x of [a,b,c])assert(x.input("power"));
 for(let i=0;i<600;i++){for(const x of [a,b,c])x.step(1/60);assert.deepEqual(a.view(),b.view());}
 near(c.view().v,Math.min(c.view().v,train.motion.maxForwardMps));assert(a.view().s>c.view().s);
 for(const x of [a,b,c])assert(x.input("brake"));
 for(let n=0;n<180;n++)for(const x of [a,b,c])x.step(1/60);
 for(const x of [a,b,c])assert.equal(x.view().v,0);
 assert(c.input("reverse"));assert(c.input("power"));for(let n=0;n<180;n++)c.step(1/60);
 assert(c.view().v<0&&c.view().v>=-train.motion.maxReverseMps);
});
const frame=s=>({position:[s,0,0],tangent:[1,0,0]});
const gather=o=>{const names=[];o.traverse(x=>names.push(x.name));return names;};
test("renderable locomotive and windowed coach have real seat/door anchors and independently pivoted wheels",()=>{
 const rig=views.createM02PassengerPreview();rig.pose(34,1,frame);
 const names=gather(rig.root);
 for(const id of ["loco.front-lamp","coach.tail-lamp","coach.cabin-lamp","coach.window","coach.left-door","coach.right-door",
  "dock.right","seat.rear-left","coach.cabin-lamp","articulated.coupler"])assert(names.includes(id),id);
 const world=o=>o.getWorldPosition(new T.Vector3());const door=rig.root.getObjectByName("dock.right");
 const [x,y,z]=world(door).toArray();near(x,32.02);near(y,.766);near(z,.88);
 const box=new T.Box3().setFromObject(rig.root,true);
 near(box.max.x-box.min.x,8.36);near(box.min.y,.206,.0021);
 assert(box.max.y<=.206+train.topSweepAboveRailM);
 const axles=[];rig.root.traverse(o=>{if(o.name.includes(".axle."))axles.push(o);});
 assert.equal(axles.length,6);assert.equal(new Set(axles.map(o=>world(o).x)).size,6);
 for(const a of axles)for(const w of a.children){near(Math.abs(world(w).z),.53);assert(a.rotation.z<0);}
 rig.pose(34,0,frame,1);
 near(rig.root.getObjectByName("coach.right-door").position.x,.78);near(rig.root.getObjectByName("coach.left-door").position.x,0);
 rig.dispose();
});
test("R02 LOD0 locomotive donor fits authored envelope without importing vendor wheels/LOD1", {skip:!process.env.R02_VEHICLES_ZIP},async()=>{
 const z=process.env.R02_VEHICLES_ZIP,s=views.R02_CANDIDATE_VEHICLE_SOURCES;
 assert.equal(hash(readFileSync(z)),s.archiveSHA256);
 for(const [name,expected] of [["locomotive_small",s.locomotiveSHA256],["enclosed_coach",s.coachSHA256]]){
  const b=execFileSync("unzip",["-p",z,"WindStars_R02_Batch3_Vehicles/models/ws_r02_veh_"+name+"_v1.glb"]);
  assert.equal(hash(b),expected);
  const glb=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),"");
  const nodes=gather(glb.scene);assert(nodes.some(n=>n.includes("LOD1"))&&nodes.some(n=>n.includes("MOVABLE_")));
  if(name==="locomotive_small"){
   const rig=views.createM02PassengerPreview(glb.scene);rig.pose(0,0,frame);
   const loco=rig.root.getObjectByName("loco"),names=gather(loco);assert(names.includes("R02.near-hull-only"));
   assert(!names.some(n=>/LOD1|MOVABLE/.test(n)));
   const fit=new T.Box3().setFromObject(loco,true).getSize(new T.Vector3());
   assert(fit.x<=3.6+1e-6&&fit.y<=2.38&&fit.z<=1.62);
   rig.dispose();
  }
 }
});
