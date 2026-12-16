// L1 command and custody authorization, not a substitute for physical motion.
// Drive the *actual* lift state-machine against explicit positive/negative
// observations and the active host adapter with an observed fixture double.
import assert from "node:assert/strict";
import {createServer} from "vite";
import {Vector3} from "three";
const app=await createServer({configFile:false,appType:"custom",logLevel:"error",server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const {loadedThroughRail}=await app.ssrLoadModule("/src/cartography/m02-lift-through.ts");
 const {createLoadedRailLift}=await app.ssrLoadModule("/src/cartography/rail-lift.ts");
 const low="low",high="high",id="m02.meadow-jade.loaded.cart";
 const params={id:"physical-test-state",measuredRiseM:19.73,deckLengthM:5.55,deckWidthM:2.5,
  sweptHeadroomM:2.4,maxSpeedMps:1.17,accelerationMps2:.68,emergencyDecelMps2:1.2};
 const cart={id,fullyOnDeck:true,riderOnCart:true,brakeHeld:true,chockLocked:false,chockClear:true,vx:0};
 const observation={tick:30,power:true,authority:true,clear:true,
  gateClosed:[false,true],gateOpen:[true,false],berthLock:[true,false],boltsClear:false,aligned:[true,false],cart};
 for(const [name,patch,tick] of [
  ["missing positive pin",{berthLock:[false,false]},30],
  ["occupied sweep",{clear:false},30],
  ["stale tick",{},29],
  ["mismatched landing",{aligned:[false,true]},30],
  ["invalid cart custody",{cart:{...cart,fullyOnDeck:false}},30],
  ["moving rider",{cart:{...cart,vx:.3}},30],
 ]){
  const core=createLoadedRailLift(params);
  core.step(1/60,{...observation,...patch});
  assert.equal(core.request(high,id,tick),false,name);
  assert.equal(core.view().owner,null,name);
 }
 const core=createLoadedRailLift(params), calls=[];
 let ports=[true,true],clear=true;
 const device={datum:()=>[0,core.view().y,0],permitted:core.permitted,view:core.view,
  fixtures:()=>({aligned:observation.aligned,gateOpen:observation.gateOpen,berthLock:observation.berthLock,allBoltsClear:true}),
  step:(dt,o)=>{
   core.step(dt,{...observation,tick:o.tick,authority:o.authority,clear,
      cart:o.cart?{id:o.cart.id,fullyOnDeck:o.cart.fullyOnDeck,riderOnCart:o.cart.riderOnCart,brakeHeld:o.cart.brakeHeld,vx:o.cart.vx,chockLocked:false,chockClear:true}:null});
   return core.view();
  },
  request:(goal,p,t)=>{const granted=core.request(goal,p,t);calls.push({goal,granted});return granted;}};
 const lane={branch:"main",edges:[],lengthM:10,berthM:1,at:()=>({position:[0,0,0],tangent:[1,0,0],bankRad:0,edgeId:"guard"})};
 const host=loadedThroughRail({low:lane,high:lane,center:[0,0,0],deckLength:5.55,startM:1,finishM:3,
  commissionedUpperM:7,lift:device,world:{updateSceneQueries(){}},installed:()=>ports,canvas:{dataset:{}}});
 const p=new Vector3(),step=(autoSelected=true)=>host.step(1/60,
  {s:host.seam,v:0,arm:"brake",position:p,actor:p,seat:p,seated:true,body:{translation:()=>p},autoSelected});
 const far=host.out+3;
 assert.equal(host.autoCanStop(1,far),false,"no fresh dock witness");
 step();
 assert.equal(host.autoCanStop(1,far),true);
 assert.equal(host.autoCanStop(far,1),false,"empty car platform won't be summoned from opposite side");
 assert.equal(host.autoCanStop(1,host.out+9),false,"uncommissioned upper track rejected");
 assert.equal(host.autoHold(host.seam,far,.3,"power"),true);
 step();assert.equal(calls.length,0,"nonzero velocity must never issue a request");
 host.autoHold(host.seam,far,0,"brake");
 step(false);assert.equal(calls.length,0,"manual takeover or cancel drops a queued lease before custody");
 host.autoHold(host.seam,far,0,"brake");
 clear=false;step();
 assert.deepEqual(calls,[{goal:high,granted:false}],"real core rechecks clearance on request tick");
 assert.deepEqual(host.limits(1,far,host.seam),[1,host.seam]);
 clear=true;step();host.autoHold(host.seam,far,0,"brake");
 ports=[false,true];step();
 assert.deepEqual(calls.at(-1),{goal:high,granted:false},"no fixed port, no grant");
 ports=[true,true];step();host.autoHold(host.seam,far,0,"brake");step();
 assert.deepEqual(calls.at(-1),{goal:high,granted:true});
 assert.equal(core.view().owner,id);assert.equal(core.view().phase,"securing");
 assert.deepEqual(host.limits(1,far,host.seam),[host.seam,host.seam]);
 step(false);
 assert.equal(core.view().owner,id,"cancellation after accepted custody doesn't undo retention");
 assert.deepEqual(host.limits(1,far,host.seam),[host.seam,host.seam]);
 console.log("PASS lift auto plan negative witnesses: actual controller independent dock, pins, blockage, stale tick, cancellation, in-motion retention");
}finally{await app.close();}
