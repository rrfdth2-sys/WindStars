import assert from "node:assert/strict";
import {createServer} from "vite";
const srv=await createServer({configFile:false,mode:"development",logLevel:"error",server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
const {createTransferDispatcher,exchangeZones,checkTransferContract}=await srv.ssrLoadModule("/src/cartography/m02-transfer-dispatch.ts");
const {checkpointTransferParking,readTransferParking}=await srv.ssrLoadModule("/src/cartography/m02-transfer-parking.ts");
const r={passenger:"m02.hub.car.passenger",mine:"m02.hub.car.mine"};
const topology="4".repeat(64), name="m02.lab.test.exchange";
const berth=(role,zone)=>({id:name+"."+role+"."+zone,zone,runId:name+"."+zone,sM:zone==="platform"?8:7,facing:1});
const c={schema:"windstars.forge.rail-transfer.v1",scope:"isolated-candidate",topology,units:"m",hub:name,
  cableShaftId:"m02.ridge-tide.shaft",vehicles:r,
  berths:{passenger:["surface","platform","passenger-store"].map(z=>berth("passenger",z)),
    mine:["shaft","platform","mine-store"].map(z=>berth("mine",z))}};
checkTransferContract(c);
let tick=0,h,d;
const empty=()=>Object.fromEntries(exchangeZones.map(z=>[z,[]]));
const yes=(side="through")=>({valid:true,moving:false,set:side,pin:side,blade:side,runningHeadProved:true});
const fake=(id,at)=>({id,body:[at],berth:at,vMps:0,stopped:true,brake:true,planted:true});
function refresh(){
 h.tick=++tick;h.occupied=empty();for(const v of Object.values(h.vehicles))for(const z of v.body)h.occupied[z].push(v.id);
 return h;
}
function fixture(){
 tick=0;d=createTransferDispatcher(c,{maximumIdleTicks:10});
 h={tick,topology,vehicles:{passenger:fake(r.passenger,"surface"),mine:fake(r.mine,"mine-store")},
   occupied:empty(),obstacle:Object.fromEntries(exchangeZones.map(z=>[z,false])),
   points:{west:yes(),east:yes()},player:{on:r.passenger,safePlatform:false},
   shaft:{valid:true,landedUpper:false,aligned:false,pin:false,deckFree:true,authorisedVehicle:null}};
 return h;
}
const count={};
const test=(name,f)=>{f(); count[name]=true;};
const frame=kind=>{refresh();const a=d.step(h,tick); assert.equal(a.kind,kind,JSON.stringify(a)); return a;};
function lodge(role,z){h.vehicles[role]=fake(r[role],z);}
function moving(role,zones){
 h.vehicles[role]={id:r[role],body:zones,berth:null,vMps:.3,brake:false,stopped:false,planted:false};
}
function expectRun(role,a,b){const q=frame("run");assert.deepEqual([q.vehicle,q.from.zone,q.to.zone,q.expiresAtTick],[r[role],a,b,tick]);return q;}
function alignment(){
 assert.equal(frame("request-shaft").vehicle,r.mine);
 Object.assign(h.shaft,{landedUpper:true,aligned:true,pin:true,authorisedVehicle:r.mine});
}
function parkStep(k,side){
 if(h.points[k].pin===side)return;
 const q=frame("request-point");
 assert.equal(q.side,side);assert.equal(q.throat,k);
 h.points[k]={...yes(),moving:true};frame("wait");h.points[k]=yes(side);
}
function oneWay(direction){
 assert.equal(d.start(direction),true);assert.equal(d.start(direction),false);
 const mineUp=direction==="to-surface";
 const A=mineUp?"mine":"passenger",B=mineUp?"passenger":"mine";
 const x=mineUp?"shaft":"surface",y=mineUp?"surface":"shaft";
 const hitA=mineUp?"west":"east",hitB=mineUp?"east":"west";
 if(mineUp){if(h.points[hitA].pin!=="through")parkStep(hitA,"through");alignment();}
 expectRun(A,x,"platform");
 moving(A,[x,hitA]);expectRun(A,x,"platform");
 lodge(A,"platform");frame("dismount");
 h.player={on:null,safePlatform:true};
 if(mineUp)h.shaft.authorisedVehicle=null;
 frame("wait");parkStep(hitB,"store");
 expectRun(A,"platform",A+"-store");
 moving(A,[hitB]);expectRun(A,"platform",A+"-store");
 lodge(A,A+"-store");frame("wait");
 parkStep(hitA,"store");
 expectRun(B,B+"-store","platform");
 lodge(B,"platform");frame("board");
 h.player={on:r[B],safePlatform:false};frame("wait");
 parkStep(hitB,"through");if(!mineUp)alignment();
 expectRun(B,"platform",y);moving(B,["platform",hitB]);expectRun(B,"platform",y);
 lodge(B,y);assert.equal(frame("complete").direction,direction);
 h.shaft.authorisedVehicle=null;
}
test("four independent alternating cycles; two physical seat actions each way",()=>{
 fixture(); for(let i=0;i<4;i++){oneWay("to-mine");oneWay("to-surface");}
});
test("lost or stale physical witness latches brake",()=>{
 fixture();assert(d.start("to-mine"));frame("run");assert.equal(d.step(h,tick).reason,"missing-or-stale-witness");
 refresh();assert.equal(d.step(h,tick).kind,"brake-both");assert.equal(d.start("to-surface"),false);
});
test("tampered topology and duplicate ownership hold",()=>{
 fixture();d.start("to-mine");h.topology="6".repeat(64);frame("brake-both");
 fixture();d.start("to-mine");h.vehicles.mine.id=r.passenger;frame("brake-both");
 fixture();d.start("to-mine");moving("mine",["platform"]);assert.equal(frame("brake-both").reason,"route-blocked-or-storage-full");
});
test("storage release denied when fouled by obstacle and when pose straddles turnout",()=>{
 fixture();d.start("to-mine");frame("run");lodge("passenger","platform");frame("dismount");
 h.player={safePlatform:true,on:null};frame("wait");h.obstacle["passenger-store"]=true;
 assert.equal(frame("brake-both").reason,"route-blocked-or-storage-full");
 fixture();d.start("to-mine");moving("passenger",["surface","east"]);
 h.points.east=yes("store");frame("brake-both");
});
test("hardware pin, blade and head are independent interlocks",()=>{
 for(const k of ["pin","blade","runningHeadProved"]){
   fixture();d.start("to-mine");frame("run");
   h.points.east[k]=k==="runningHeadProved"?false:null;
   moving("passenger",["surface","east"]);assert.equal(frame("brake-both").reason,"moving-or-occupied-unproved-point");
 }
});
test("cancel preserves points, permits manual only at proved rest, rejects reset amid throat",()=>{
 fixture();d.start("to-mine");frame("run");moving("passenger",["surface","east"]);d.cancel(true);
 assert.equal(frame("brake-both").manualEligible,null);
 Object.assign(h.vehicles.passenger,{vMps:0,stopped:true,brake:true});
 assert.equal(frame("brake-both").manualEligible,r.passenger);
 assert.equal(d.reset(refresh(),tick),false);
 lodge("passenger","surface");assert.equal(d.reset(refresh(),tick),true);
 frame("wait");
});
test("bad player/undefined point and occupied or missing lift fail closed",()=>{
 fixture();d.start("to-mine");h.player.on=r.mine;assert.equal(frame("brake-both").reason,"wrong-rider");
 fixture();d.start("to-mine");delete h.points.east.pin;frame("brake-both");
 fixture();lodge("passenger","passenger-store");lodge("mine","shaft");h.player.on=r.mine;d.start("to-surface");
 h.shaft.valid=false;assert.equal(frame("brake-both").reason,"shaft-authority-lost");
 fixture();lodge("passenger","passenger-store");lodge("mine","shaft");h.player.on=r.mine;d.start("to-surface");alignment();
 frame("run");h.shaft.deckFree=false;moving("mine",["shaft","west"]);assert.equal(frame("brake-both").reason,"shaft-authority-lost");
});
test("old saves are not imported as new vehicle positions",()=>{
 fixture();
 const state=Object.fromEntries(["mine","passenger"].map(role=>{
   const b=c.berths[role].find(p=>p.zone===role+"-store");
   return [role,{id:r[role],runId:b.runId,sM:b.sM,facing:1,berthId:b.id,velocityMps:0,owner:"parked",brakeProved:true,wholeBodyInBerth:true,riderPresent:false,mechanismCustody:false}];
 }));
 const s=checkpointTransferParking(c,state);assert.deepEqual(readTransferParking(c,JSON.parse(JSON.stringify(s))),s.cars);
 for(const f of [o=>o.topology="3".repeat(64),o=>o.cars.pop(),o=>o.cars[0].sM+=.01,o=>o.cars[0].vehicleId=o.cars[1].vehicleId]) {
   const t=structuredClone(s);f(t);assert.throws(()=>readTransferParking(c,t));
 }
 for(const [k,v] of [["owner","active"],["wholeBodyInBerth",false],["velocityMps",.001],["brakeProved",false],["riderPresent",true],["mechanismCustody",true]]) {
  const t=structuredClone(state);t.mine[k]=v;assert.throws(()=>checkpointTransferParking(c,t));
 }
});
console.log(JSON.stringify({schema:"windstars.m02.transfer-contract-check.v1",source:"scripted input to isolated dispatcher, no physics",count:Object.keys(count).length,tests:count,realGame:"NOT RUN",Android:"NOT RUN"},null,2));
}finally{await srv.close();}
