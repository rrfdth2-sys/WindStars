import assert from "node:assert/strict";
export async function drivePair({mod,pair,R,T,dt,world,device,low,high,oldHigh,old,railFrame,stock,alpha,report,name,junction,oldLanes,registration,beds,water}){
const {g,c,plan}=pair,V=T.Vector3;

const {loadedThroughRail}=await mod("m02-lift-through");
const {createRailCart}=await mod("rail-cart");
const {createHoldDriver}=await mod("rail-hold");
const {bogieOffsets,railHeadTopM}=await mod("rail-volume");
const up=new V(0,1,0),down=new V(0,-1,0);
const measure={lockedAt:[],portChecks:0,maxVerticalM:0,maxTangentGapM:0,
  maxStepM:0,maxVerticalStepM:0,maxShaftSpeed:0,
  signedTravelM:0,absoluteTravelM:0,steps:0,movingSteps:0,shapeSweeps:0,railReadings:0,maxRailErrorM:0,
  jointReadings:0,rejections:0,fixedM:report.fixedLeadM};
const fixtures=device.assembly();
assert(fixtures.sliding.every(z=>z>=-.001)&&fixtures.contacts.every(p=>p.overlapM>=-.001));
assert(fixtures.ropes.every(p=>Object.entries(p).every(([k,n])=>k==="grooveGapM"?Math.abs(n)<.005:Math.abs(n)<.001)));
const arrival=(t)=>t.phase==="dock"?t.side:t.phase==="landing"?t.goal:null;
function ports(){
 const state=device.view(),aligned=device.fixtures().aligned;
 return [low,high].map((rail,i)=>{
   const port=i?"high":"low",sign=i?1:-1;
   const f=railFrame(rail.lane.at(i?0:rail.lane.lengthM));
   const real=device.railEnds(port);
   return [-.53,.53].every(side=>{
      const origin=f.p.clone().addScaledVector(f.right,side).addScaledVector(f.f,sign*.08).addScaledVector(up,.32);
      const hit=world.castRay(new R.Ray(origin,down),.160,true,undefined,undefined,undefined,undefined,c=>rail.heads.has(c.handle)&&c.isEnabled());
      measure.portChecks++;
      if(!hit||Math.abs(hit.timeOfImpact-.114)>=.025)return false;
      if(arrival(state)!==port)return true;
      if(!aligned[i])return false;
      const anchor=f.p.clone().addScaledVector(f.right,side);
      const tip=real.map(p=>new V(...p)).find(p=>Math.abs(p.clone().sub(anchor).dot(f.right))<.003);
      if(!tip)return false;
      // Old .009 m vertical and .016 m actual joint limits. +.004 m is
      // the signed steel setback after the terminal cut (.007-.003).
      const gap=Math.abs(tip.clone().sub(anchor).dot(f.f))+.004;
      const level=Math.abs(tip.y-(origin.y-hit.timeOfImpact));
      measure.maxTangentGapM=Math.max(measure.maxTangentGapM,gap);
      measure.maxVerticalM=Math.max(measure.maxVerticalM,level);
      return gap<.016&&level<.009;
   });
 });
}
const upper={...high.lane,lengthM:high.lane.lengthM+oldHigh.lane.lengthM,
 at:s=>s<=high.lane.lengthM?high.lane.at(s):oldHigh.lane.at(s-high.lane.lengthM)};

const jointMetrics={shifts:[],entries:[],proofs:0,rollingContacts:0,maxWheelDropM:0,occupiedRefusals:0,movingRefusals:0,bladeSweep:0};
const offsetStation=junction?pair.lowerSource.lengthM-old.tide.map.stops.at(-1).sM:2.2;
let signLock=0,nextSignal=junction?junction.join-2.45:null;
const running=new Set([...oldLanes?.flatMap(x=>[...x.heads])??[],...low.heads,...junction?.steel??[]]);
const testWheel=new R.Cylinder(.0655,.16),rollQ=new T.Quaternion().setFromAxisAngle(new V(1,0,0),Math.PI/2);
function actualWheels(rail,t){
 const f=railFrame(rail.at(t));
 for(const hand of [-.53,.53]){
    const origin=f.p.clone().addScaledVector(f.u,.206+.16+.017).addScaledVector(f.right,hand);
    const hit=world.castShape(origin,f.q.clone().multiply(rollQ),new V(0,-1,0),testWheel,0,.041,true,
       undefined,undefined,undefined,undefined,c=>c.isEnabled()&&!c.isSensor()&&running.has(c.handle));
    assert(hit&&Math.abs(hit.time_of_impact-.017)<.009,"physical wheel support "+t+"/"+hand+" "+hit?.time_of_impact);
    jointMetrics.maxWheelDropM=Math.max(jointMetrics.maxWheelDropM,Math.abs(hit.time_of_impact-.017));
    jointMetrics.rollingContacts++;
 }
}
function proveWindow(which){
 const rail=which==="main"?junction.stock:junction.gallery;
 for(let k=0;k<=435;k++)actualWheels(rail,junction.join-.7+6.4*k/435);
 jointMetrics.proofs++;
}

const begin=offsetStation,end=high.lane.lengthM+(registration?.corridor.high.berths.at(-1).sM??old.ridge.map.stops.at(-1).sM);
const bodyId=pair.map.id+".loaded",canvas={dataset:{}};
const railLow=junction?.gallery??low.lane;
const params={low:railLow,high:upper,center:g.center,deckLength:c.deckLengthM,world,lift:device,
  startM:begin,finishM:end,commissionedUpperM:end,installed:ports,canvas,
  axis:{forward:g.forward,cartId:bodyId,deckId:plan.id+".deck"}};
assert.throws(()=>loadedThroughRail({...params,axis:{...params.axis,forward:[1,0,0]}}),/differs from mounted port/);
// The original +X contract is unchanged for callers without axis metadata.
const original=loadedThroughRail({...params,axis:undefined});
assert.equal(original.line.id,"m02.meadow-jade.loaded.cart");
assert.deepEqual(original.line.routes.main.at(original.seam+1).tangent,[1,0,0]);
assert.equal(original.line.routes.main.at(original.seam+1).edgeId,"m02.lift.physical-deck");
const ride=loadedThroughRail(params);
const line=ride.line,lane=line.routes.main;
for(const s of [railLow.lengthM,ride.out]){
 const a=railFrame(lane.at(s)),b=railFrame(s===ride.out?high.lane.at(0):railLow.at(s));
 assert(Math.hypot(a.p.x-b.p.x,a.p.z-b.p.z)<1e-5&&a.f.dot(b.f)>.99985);
}
const initial=railFrame(lane.at(begin)),follow=f=>f.p.clone().addScaledVector(f.u,.72);
const shell=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...follow(initial).toArray()).setRotation(initial.q));
const chassis=world.createCollider(R.ColliderDesc.cuboid(1.2,.36,.65),shell);
const seat=f=>new V(-.18,.999,0).applyQuaternion(f.q).add(f.p);
let seated=seat(initial),s=begin;
const externalShape=c=>c.handle!==chassis.handle&&!c.isSensor()&&c.isEnabled();
const cabin=new R.Cuboid(1.22,(2.54-.352)/2,.66);
const query=(a,b)=>{
 const d=Math.abs(b-a),n=Math.max(1,Math.ceil(d/.16));
 let p=railFrame(lane.at(a));
 for(let j=1;j<=n;j++){
  const t=a+(b-a)*j/n,f=railFrame(lane.at(t));
  const onDeck=Math.abs(t-ride.seam)<6.2;
  const shape=onDeck?cabin:stock,offset=onDeck?(.352+2.54)/2:alpha;
  const origin=p.p.clone().addScaledVector(p.u,offset),dest=f.p.clone().addScaledVector(f.u,offset);
  const h=world.castShape(origin,p.q,dest.clone().sub(origin),shape,.022,1,true,undefined,undefined,undefined,undefined,externalShape)||
          world.intersectionWithShape(dest,f.q,shape,undefined,undefined,undefined,undefined,externalShape);
  measure.shapeSweeps++;
  if(h)return {freeM:d*(j-1)/n,blockerId:name(h)};
  p=f;
 }
 return {freeM:d,blockerId:null};
};
let rider=true,receiver=null,chart=null;
if(registration){
 const {bindShaftHost}=await mod("m02-shaft-host");
 const {corridor,receipt}=registration;
 const dry=()=>{const [x,y,z]=cart.at(1).position;return !water.sample({x,y:y+.05,z},10.35,.035)};
 const lead=new Set(high.heads);
 receiver=bindShaftHost({world,corridor,junction,ride,device,lead,ridge:oldHigh.heads,supports:beds,
     installed:ports,query,dry,vehicle:()=>cart,riderPresent:()=>rider});
 receipt.bearings=receiver.counts;
 registration.missingHead=()=>{
   const seam=corridor.fixed[0].sM;
   // Keep all steel physically installed. Reject if the registered left
   // owner is missing even when a ray could find someone else's support.
   lead.clear();
   const unavailable=receiver.probe(seam-.04,seam+.04,"main");
   assert.equal(unavailable.blockerId,"m02.shaft.unproved."+corridor.join.id);
   for(const h of high.heads)lead.add(h);
   assert.equal(receiver.probe(seam-.04,seam+.04,"main").blockerId,null);
   receipt.ownershipRejected=unavailable.blockerId;
 };
}else if(junction)junction.bind(query);
const bounds=()=>{
 const [a,b]=ride.limits(begin,lane.berthM,s);
 if(!junction||nextSignal===null)return [a,b];
 return signLock===-1?[Math.max(nextSignal,a),b]:[a,Math.min(nextSignal,b)];
};
const cart=createRailCart(line,receiver?.probe??junction?.probe??query,{fixedLane:"main",startM:begin,speedLimitMps:1.15,
 scopedStop:()=>bounds()[1],localReverse:{minimum:()=>bounds()[0],maxMps:1.15},endContinuous:true,reverseContinuous:true});
const driver=createHoldDriver(cart);
world.step();
const destination=registration?ride.out+high.lane.lengthM+old.ridge.map.stops[0].sM:lane.berthM;
if(registration){
 const {checkAtlas}=await import("./m02-shaft-host.mjs");
 chart=await checkAtlas({mod,host:receiver,receipt:registration.receipt,corridor:registration.corridor,cart});
}
const steelAt=(s)=>{
 if(junction&&s<=junction.far+1)return actualWheels(railLow,s);
 const f=railFrame(lane.at(s));
 for(const off of [-.53,.53]){
  // The seam has a real expansion gap: both endpoints must carry the
  // tread in that window, not a full-width plate masquerading as a rail.
  const joint= [railLow.lengthM,ride.out,ride.out+high.lane.lengthM].some(m=>Math.abs(s-m)<.026);
  if(joint)measure.jointReadings++;
  for(const d of joint?[-.040,.040]:[0]){
    const n=d?railFrame(lane.at(s+d)):f;
    const p=n.p.clone().addScaledVector(n.right,off).addScaledVector(n.u,.38);
    const hit=world.castRayAndGetNormal(new R.Ray(p,n.u.clone().negate()),.29,true,undefined,undefined,undefined,undefined,externalShape);
    measure.railReadings++;
    if(!hit||n.u.dot(hit.normal)<.92||Math.abs(hit.timeOfImpact-.38+railHeadTopM)>.024)
     throw Error("running contact "+JSON.stringify([s,off,d,hit&&name(hit),hit?.timeOfImpact]));
    measure.maxRailErrorM=Math.max(measure.maxRailErrorM,Math.abs(hit.timeOfImpact-.38+railHeadTopM));
  }
 }
};
function frame(sign){
 const old=cart.view(),f=railFrame(lane.at(old.s)),y=device.datum()[1];
 if(junction){
   if(!receiver)junction.update(dt,{s:old.s,v:old.v,arm:old.arm,body:chassis});
   if(Math.abs(old.s-junction.join-1)<.015&&!jointMetrics.entries.includes(old.direction)){
     assert(junction.observer().occupied&&junction.observer().locked==="west");
     assert(!junction.set("main"));jointMetrics.occupiedRefusals++;
     jointMetrics.entries.push(old.direction);
   }
 }
 const vertical=(receiver?.update??ride.step)(dt,{s:old.s,v:old.v,arm:old.arm,position:f.p,actor:seated,seat:seat(f),seated:true,body:chassis});
 if(vertical)driver.park();else{driver.apply(sign,dt);cart.step(dt)}
 const v=cart.view(),next=railFrame(lane.at(v.s)),q=device.view(),m=device.fixtures();
 if(q.phase==="fault"||v.reason==="QUERY_FAULT"||v.blockedBy)
   throw Error("host blocked "+JSON.stringify({old,v,q,frame:canvas.dataset.m02LiftRide}));
 seated=seat(next);shell.setNextKinematicTranslation(follow(next));shell.setNextKinematicRotation(next.q);
 world.step();
 s=v.s;measure.steps++;
 if(chart&&q.phase==="transfer"&&measure.movingSteps===800)chart("between landings","west","L-1");
 const dy=Math.abs(device.datum()[1]-y),ds=Math.abs(old.s-s);
 measure.absoluteTravelM+=ds;measure.signedTravelM+=s-old.s;
 measure.maxVerticalStepM=Math.max(measure.maxVerticalStepM,dy);measure.maxStepM=Math.max(measure.maxStepM,ds);
 measure.maxShaftSpeed=Math.max(measure.maxShaftSpeed,Math.abs(q.v));
 assert(follow(next).distanceTo(shell.translation())<.00005);
 if(dy>1e-6||Math.abs(q.dy)>1e-10){
  assert(!ds&&v.v===0&&q.owner===bodyId&&m.allBoltsClear&&m.gateClosed.every(Boolean)&&!m.gateOpen.some(Boolean));
  assert(m.chockLocked&&!q.traction);
  measure.movingSteps++;
 }
 if(!vertical||dy>0&&measure.movingSteps%20===0)for(const wheel of bogieOffsets)steelAt(s+wheel);
 return v;
}
function moveTo(target,sign){
 for(let n=0;n<11200;n++){
  const v=frame(sign);
  if(Math.abs(v.s-target)<1e-6&&v.v===0){
   frame(0);assert.equal(cart.view().arm,"brake");return;
  }
 }
 throw Error("horizontal progress timeout "+JSON.stringify({s,target,cart:cart.view(),q:device.view()}));
}
function changeLanding(side){
 for(let n=0;n<80&&!ride.available();n++)frame(0);
 assert(ride.available()&&ride.request());
 for(let n=0;n<4900;n++){
  frame(0);
  const q=device.view();
  if(q.phase==="dock"&&q.side===side&&q.traction){
    assert(ports().every(Boolean)&&device.fixtures().berthLock[side==="high"?1:0]);
    measure.lockedAt.push({side,s,tick:measure.steps,y:device.datum()[1]});return;
  }
 }
 throw Error("vertical progress timeout "+JSON.stringify(device.view()));
}

function throwCarrier(side){
 const before=junction.observer();
 assert(before.brakeHeld&&!before.occupied&&before.speedMps===0);
 assert(junction.set(side),"pending "+JSON.stringify(junction.lock()));
 let moved=0;
 for(let step=0;step<70;step++){
   frame(0);
   const status=junction.lock();
   if(status.real.moving){
     moved++;
     if(moved===4&&chart)chart("unlocked","open","L-2");
     if(step===1){assert(!junction.set(side==="main"?"west":"main"));jointMetrics.movingRefusals++;}
     const check=junction.probe(junction.join-.05,junction.join+.08,"main");
     assert(check.blockerId);
   }
   for(const {c} of junction.assembly.rows){
      const hit=world.intersectionWithShape(c.translation(),c.rotation(),c.shape,undefined,undefined,c,undefined,
        other=>other.handle!==junction.assembly.pin.handle&&!junction.steel.has(other.handle));
      jointMetrics.bladeSweep++;
      assert(!hit,"S43 against "+(hit&&name(hit)));
   }
   if(status.selected===side&&!status.real.moving&&status.authorized&&status.real.locked===side&&status.real.railProved){
     assert(moved>1);proveWindow(side);
     jointMetrics.shifts.push({side,step:measure.steps,moved});return;
   }
 }
 throw Error("failed arm switch "+JSON.stringify(junction.lock()));
}

if(junction){
 frame(0);proveWindow("main");
 if(chart){
   chart("cold donor","main","L-2");
   registration.missingHead();
   await assert.rejects(receiver.retire(),/unsafe live/);
   registration.receipt.hotRemovalDenied=true;
 }
 assert(!junction.set("west")); // station is outside the request window
 moveTo(nextSignal,1);frame(0);throwCarrier("west");
 if(chart)chart("branch locked","west","L-2");
 nextSignal=null;
}
assert(!ride.request());measure.rejections++;
moveTo(ride.seam,1);changeLanding("high");
if(chart)nextSignal=destination;
moveTo(destination,1);assert(!ride.request());measure.rejections++;
if(chart){
 chart("ridge berth","west","L0");
 assert(receiver.counts.forward>0);nextSignal=null;
}
moveTo(ride.seam,-1);changeLanding("low");
if(junction){
 // Re-enter under the existing S43 reverse-approach contract. Verify a real
 // brake stop outside the blade before probing any reverse sweep through it.
 signLock=-1;nextSignal=junction.far+2.55;
 moveTo(nextSignal,-1);frame(0);
 const reverse=junction.lock();
 assert(reverse.real.brakeHeld&&reverse.real.speedMps===0&&reverse.real.locked==="west"&&
        reverse.real.railProved&&!reverse.real.occupied&&reverse.authorized);
 jointMetrics.reverseHoldM=cart.view().s;
 nextSignal=junction.join-2.45;
 moveTo(nextSignal,-1);frame(0);throwCarrier("main");nextSignal=null;
 assert.deepEqual(jointMetrics.entries,[1,-1]);
 report.switch=jointMetrics;
}
moveTo(begin,-1);
const final=cart.view();
if(chart){
 const {receipt,corridor}=registration;
 chart("back at donor","main","L-2");
 assert(receiver.counts.reverse>0);
 rider=false;
 const restored=await receiver.retire();
 assert.equal(restored.fingerprint,corridor.prior.fingerprint);
 assert.equal(receiver.probe(begin,begin+.01,"main").blockerId,"m02.shaft.revoked");
 assert.throws(()=>receiver.map(),/retired/);
 receipt.rolledBack=restored.fingerprint;receipt.staleProbeRejected=true;
 receipt.scope="One private registered map, inherited same driver and real colliders. Only the new cross-layer handover driven, not old western extensions. V01-D atlas projection, not browser screenshots.";
}
assert(measure.movingSteps>0&&measure.maxStepM<=1.15*dt+.0001&&measure.maxVerticalStepM<=1.20*dt+.0001);
assert(Math.abs(measure.absoluteTravelM-2*(destination-begin))<.001&&Math.abs(final.travelM)<.001&&Math.abs(measure.signedTravelM-final.travelM)<.0001&&final.v===0&&final.safetyInterventions===0);
report.loaded={...measure,from:begin,to:destination,reachedRidge:old.ridge.map.stops.at(registration?0:-1).id,
 startAt:junction?old.tide.map.stops.at(-1).id:'isolated-throat',stoppedAt:final.s,netDisplacementM:final.travelM,verticalM:2*c.measuredRiseM,
 scope:"Isolated physical host; same RailCart with physical chassis proxy + seat reference. No player, production Web or network graph grant."};

}
