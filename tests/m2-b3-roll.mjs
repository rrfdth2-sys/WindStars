import {lowerBound} from "./m2-b3-shape-bound.mjs";
// Linkage and pin regression + rolling dyno. No positive authority enters
// the motor. Existing A's signed route still covers the earlier straight only.
import { makeRig } from "./m2-native-rig.mjs";
import { fixture as fixtureB2 } from "./m2-steel-head.mjs";
import { gates, oneAssembly } from "./m2-b3-assembly.mjs";

const assert=(v,msg)=>{if(!v)throw Error("M2_ROLL_"+msg)};
const options={layout:oneAssembly,substeps:6,pitch:true,steer:true,roll:true,
  localFrame:true,fillet:.006,axialDrive:true};
const sideNames=["rear-negativeZ","rear-positiveZ","front-negativeZ","front-positiveZ"];
const round=x=>Number.isFinite(x)?+x.toFixed(8):null;
const speed=a=>a.direction().dot(a.body.linvel());
const push=(a,n)=>a.advance(n,{tickBefore:k=>a.assembly.drive(k)});
const stepN=(a,n)=>{for(let k=0;k<n;k++)push(a,0)};
const brake=(a,limit)=>-Math.sign(speed(a))*Math.min(limit,Math.abs(speed(a))*60);

function nominal(host,models,scene,route,setup={}){
  const a=makeRig(host,models,scene,{...options,...setup}),tr=a.assembly;
  stepN(a,50);
  assert(tr.sensors().locked==="main"&&!tr.sensors().occupancy.busy,"BOOT_SENSOR");
  if(route==="branch"){
    assert(tr.request(route),"THROW_DENIED");stepN(a,130);
  }
  const state=tr.sensors();
  assert(!tr.state().trip&&state.locked===route&&tr.sameSet(),"UNSAFE_LAUNCH");
  assert(a.combinedMass()===280&&Math.abs(a.sample().s-2.55)<.001,"DRIFT");
  return a;
}

// Inject a missing part while a lightly rolling test vehicle is still in
// the clear. Consume M2's brake output at the next real 60 Hz update.
function failureStop(host,models,scene,id,setup){
  const a=nominal(host,models,scene,"main",setup),tr=a.assembly;
  try{
    const m=gates();
    for(let n=0;n<14;n++){
      const r=m.step(tr.m2Input(n,tr.sensors(),a.sample()));
      assert(!r.permit&&!!r.handshake===(n===13),"PREGRANT");
      push(a,0);
    }
    for(let tick=14;tick<28;tick++){
      // The matching input tests that no earlier interlock fault is latched.
      // The external test shove is independent of the permit field.
      const g=m.step(tr.m2Input(tick,tr.sensors(),a.sample(),{tick,turnout:"main",
        routeId:tr.ids.main,direction:1,moveGrantM:.04,targetSpeedMps:.5}));
      assert(!g.fault&&g.permit,"PRIOR_FAULT");
      push(a,1.5);
    }
    const p=a.sample();
    assert(p.vx>.30&&!tr.sensors().occupancy.busy,"MOVING_SAMPLE");
    tr.withdraw(id);
    const trace=[];
    for(let n=0;n<18;n++){
      const tick=28+n;
      const g=m.step(tr.m2Input(tick,tr.sensors(),a.sample(),{tick,turnout:"main",
        routeId:tr.ids.main,direction:1,moveGrantM:.04,targetSpeedMps:.5}));
      assert(!g.permit&&!g.handshake&&!g.motorDirection&&g.brake==="emergency","BRAKE_NOT_ISSUED");
      const r=push(a,brake(a,fixtureB2.emergency));
      const s=a.sample();
      assert(s.s+1.2<4&&!tr.sensors().occupancy.busy,"UNSAFE_STOP");
      trace.push({tick,reason:g.m2Reason,netN:round(r.motor-r.drag),s:round(s.s),vx:round(s.vx)});
    }
    const stop=trace.findIndex(t=>Math.abs(t.vx)<.001),end=a.sample();
    assert(stop>=0&&trace.slice(stop).every(t=>Math.abs(t.vx)<.0015)&&end.s>p.s,"SETTLE");
    return {id,startSpeedMps:round(p.vx),ticks:stop+1,distanceM:round(end.s-p.s),marginM:round(4-end.s-1.2),trace};
  }finally{a.free()}
}

const vec=(p,a)=>[p.x-a.origin.X,p.z-a.origin.Z];
function reference(x,z,route){
  if(route==="main"||x<5)return {lateral:z,station:x};
  const theta=Math.atan2(x-5,8-z);
  if(theta>Math.PI/6){
    const dx=x-9,dz=z-8*(1-Math.sqrt(3)/2);
    return {station:5+8*Math.PI/6+dx*Math.sqrt(3)/2+dz/2,lateral:-dx/2+dz*Math.sqrt(3)/2};
  }
  return {lateral:8-Math.hypot(x-5,z-8),station:5+theta*8};
}
const wheelzone=(x,z,route)=>{
  const s=reference(x,z,route);
  const back=route==="main"?fixtureB2.nose:5+8*Math.asin((fixtureB2.nose-5)/8.53);
  return {middle:Math.abs(s.station-back)<.12,body:Math.abs(s.station-back)<.36};
};

function tally(){
 return {ticks:0,contacts:0,positive:0,nose:0,noseNs:0,upNs:0,offRailNs:0,zeroTicks:[],blankTicks:[]};
}
function add(k,t,w){
  k.ticks++;k.upNs+=w.upNs;k.offRailNs+=w.offSteelNs;
  const n=w.roles["frog_point_movable:0"]??0;
  if(w.blank.length)k.blankTicks.push(t);else k.contacts++;
  if(w.upNs>0)k.positive++;else k.zeroTicks.push(t);
  if(n>0)k.nose++;k.noseNs+=n;
}
function finish(g){
  return {...g,upNs:round(g.upNs),offRailNs:round(g.offRailNs),noseNs:round(g.noseNs)};
}
// Query only physical heads/guards and independently report the vertical
// gap to sleepers. The first is a nearest signed 3D distance, not an XZ ray.
function flange(a,i,probe){
  const c=a.flanges[i];
  a.w.collidersWithAabbIntersectingAabb(c.translation(),{x:.33,y:.30,z:.28},b=>{
    const head=a.steelNames.get(b.handle),other=a.other.get(b.handle);
    const kind=head?"head":other?.startsWith("guard_")?"guard":other?.includes("tie_")?"tie":null;
    if(kind){
      const q=c.contactCollider(b,.08);
      if(q&&probe[kind]>q.distance){probe[kind]=q.distance;probe[kind+"Id"]=head??other;}
    }
    return true;
  });
}

// A zero upward contact impulse may be a solver event or a true new
// separation. Independently measure the closest load-bearing head after
// w.step() for that wheel and substep. This is a geometric witness only;
// no result here feeds force, pose, steering, motor, speed, or release.
function freeWitness(a,index,tick,sub,record,R){
 const c=a.treads[index],center=c.translation(),vel=c.parent().linvel(),lip=a.flanges[index];
 let bearing=null,flange=null;
 a.w.collidersWithAabbIntersectingAabb(center,{x:.34,y:.32,z:.28},b=>{
   const head=a.steelNames.get(b.handle),other=a.other.get(b.handle);
   if(head){
     const q=c.contactCollider(b,.012);
     if(q&&q.normal2.y>=.9&&Math.abs(q.point2.y-a.origin.Y-.180)<.002&&
        (!bearing||q.distance<bearing.distanceM))
         bearing={role:head,distanceM:round(q.distance),normalY:round(q.normal2.y),
           topY:round(q.point2.y-a.origin.Y)};
   }
   if(head||other?.startsWith("guard_")){
     const q=lip.contactCollider(b,.012);
     if(q&&(!flange||q.distance<flange.distanceM))
        flange={role:head??other,distanceM:round(q.distance),normalY:round(q.normal2.y)};
   }
   return true;
 });
 return {tick,sub,manifold:!!record.samples[sub][1],centerM:vec(center,a).map(round),
    treadY:round(center.y-a.origin.Y),vyMps:round(vel.y),bearing,flange,shape:lowerBound(R,a,c)};
}

function roll(host,models,scene,route,setup,render,existing=null){
  const a=existing??nominal(host,models,scene,route,{contactDamping:true,sprung:true,...setup}),tr=a.assembly;
  const landing=route==="main"?13.60:14.25;
  try{
    const rows=[],legs=[],startY=a.sample().y;
    // Lead-in diagnostics run at most one forward branch entry. The proof
    // window uses original rolling drive until either an existing safety
    // trip or an explicit observation boundary; no route or gear changes.
    const capture=setup.entryOnly?[]:null,entryStopM=5.28;
    let lost=null,seenRender=false,denials=0;
    const hostMs=[];
    // A low-speed shunt is an extra trial, not a replacement for either
    // previous target. Both routes share the switch when their speed is capped.
    const fast=route==="main"?fixtureB2.maxSpeed:1.5;
    const forwardLimit=setup.shunt?1.2:fast;
    for(const dir of [1,-1]){
      if(lost)break;
      const station=dir>0?landing:2.55;
      const wheels=sideNames.map(id=>({id,all:tally(),middle:tally(),insert:tally(),zeroReactionChecks:[],
        gap:{head:Infinity,guard:Infinity,tie:Infinity},maxAxleAbsLateralM:0}));
      const impulses={},events={};
      const momentum=()=>[a.body,...a.bogies].reduce((sum,b)=>sum+b.mass()*b.linvel().y,0);
      const initialPy=momentum();
      let flangeY=0;
      let stopped=0,peak=0,maxLift=0,minLift=0,lat=0,occupied=0,bothRear=0,bothFront=0;
      let badTick=0,t=0,unseatedSubsteps=0;
      const frames=[],faultRows=[];
      for(;t<=860;t++){
        const time=performance.now();
        const b=a.sample(),readback=tr.sensors();
        const loc=reference(b.s,b.z,route);
        if(readback.occupancy.busy){
          occupied++;
          assert(!tr.request(route==="main"?"branch":"main"),"SWITCHED_UNDER_CART");
          denials++;
        }
        if(readback.locked!==route||!tr.sameSet()||tr.state().trip){
          if(!lost)lost={tick:t,dir,s:round(b.s),blade:readback.blade,nose:readback.nose,
           lock:readback.lock,missing:readback.missing,p:readback.p,speed:readback.speed,
           flags:readback.flags.map(Number).join("")};
          badTick++;
        }
        const u=speed(a),left=dir*(station-loc.station),target=Math.min(
          dir>0?forwardLimit:Math.min(forwardLimit,2),
          Math.sqrt(Math.max(0,2*1.8*(left-.012))),Math.max(0,left*4));
        const cmd=lost?brake(a,fixtureB2.emergency):
            dir*Math.min(fixtureB2.accel,Math.max(-fixtureB2.service,(target-dir*u)/host.step));
        const braking=lost?.reason==="LOST_WHEEL_CONTACT"||lost?.reason==="NO_TREAD_REACTION"||
           (capture&&lost?.reason==="ENTRY_LIMIT");
        const contact=a.advance(cmd,{details:true,tickBefore:k=>tr.drive(k),observeSub(at,k){
          const sample=tr.sensors();
          if(sample.locked!==route||tr.state().trip){
            unseatedSubsteps++;
            if(!lost){
              lost={tick:t,substep:k,dir,s:round(a.sample().s),blade:sample.blade,nose:sample.nose,
                 lock:sample.lock,missing:sample.missing,p:sample.p,speed:sample.speed,flags:sample.flags.map(Number).join("")};
              // Immediately remove test thrust. The full emergency brake
              // starts on the next 60 Hz control tick. Never auto-rearm.
              a.body.resetForces(true);a.body.resetTorques(true);
            }
          }
          const mouth=capture&&t>=100?Array.from({length:4},()=>[]):null;
          const details=a.criticalContacts((kind,index,role,b,m,j,flip,impulse)=>{
            if(mouth&&kind==="flange"){
              const n=m.normal(),v=flip?1:-1;
              mouth[index].push([role,round(impulse),round(n.x*v),round(n.y*v),round(n.z*v),
                                  round(m.contactDist(j))]);
            }
            if(kind==="flange")flangeY+=impulse*m.normal().y*(flip?1:-1);
            const key=kind+"."+index+"."+role;
            if(impulse<.5||impulse<=(events[key]?.impulseNs??0))return;
            const contact=flip?m.localContactPoint1(j):m.localContactPoint2(j);
            const point=new host.T.Vector3().copy(contact).applyQuaternion(b.rotation()).add(b.translation());
            const normal=new host.T.Vector3().copy(m.normal()).multiplyScalar(flip?1:-1);
            const source=(kind==="flange"?a.flanges[index]:index?a.load:a.hull);
            const gap=m.contactDist(j);
            events[key]={kind,index,role,tick:t,substep:k,impulseNs:round(impulse),gapM:round(gap),
              pointM:point.toArray().map(round),normal:normal.toArray().map(round),
              centreY:round(source.translation().y),vyMps:round(source.parent().linvel().y)};
          });
          for(const [key,ns] of Object.entries(details))impulses[key]=(impulses[key]??0)+ns;
          const moment=mouth?a.sample():null;
          if(mouth)capture.push([t,k,round(moment.s),round(moment.z),round(moment.speed),
            sample.locked,sample.occupancy.busy,at.map(({samples},i)=>{
              const c=a.treads[i],p=c.translation(),v=c.parent().linvel();
              const [x,contact,up]=samples[k];
              return [round(x),round(p.y),round(p.z),round(v.y),contact,round(up),mouth[i]];
            })]);
          for(let i=0;i<4;i++){
            flange(a,i,wheels[i].gap);
            const [,manifold,verticalImpulse]=at[i].samples[k];
            if(!verticalImpulse)wheels[i].zeroReactionChecks.push(freeWitness(a,i,t,k,at[i],host.R));
            // A retained manifold is only a solver cache entry. For a
            // strict run, the first substep without positive tread
            // reaction cuts the bench drawbar even before the manifold
            // disappears. This is a refusal, not a calibrated force gauge.
            if(setup.watch&&!lost&&(!manifold||(setup.watch==="strict"&&!(verticalImpulse>0)))){
               // Never wait for the next sampled grant or an averaged tick.
               // This is only an emergency cut-out on the external drawbar:
               // no additional velocity, support or rigid pose is commanded.
               const q=a.sample(),z=reference(q.s,q.z,route);
               lost={tick:t,substep:k,dir,wheel:i,reason:manifold?"NO_TREAD_REACTION":"LOST_WHEEL_CONTACT",
                 s:round(q.s),projected:round(z.station),speed:round(q.speed),vx:round(q.vx),
                 lock:sample.lock,occupied:sample.occupancy.busy,shaftNs:round(verticalImpulse)};
               a.body.resetForces(true);a.body.resetTorques(true);
            }
          }
          if(capture&&!lost&&moment?.s>=entryStopM){
            // Bound even a clean run in the entry: never cross the heel or
            // frog. Uses the same latch, no teleport/position write.
            lost={tick:t,substep:k,dir,reason:"ENTRY_LIMIT",s:round(moment.s),
              projected:round(reference(moment.s,moment.z,route).station),speed:round(moment.speed),
              vx:round(moment.vx),occupied:sample.occupancy.busy,lock:sample.locked};
            a.body.resetForces(true);a.body.resetTorques(true);
          }
        }});
        hostMs.push(performance.now()-time);
        const p=a.sample(),path=reference(p.s,p.z,route),wheelData=[];
        if(braking){
          assert(cmd*u<=0&&Math.abs(cmd)<=fixtureB2.emergency,"ACTUATED_AFTER_TRIP");
          faultRows.push([t,round(u),round(cmd),round(contact.motor-contact.drag),
            round(p.speed),round(path.station),readback.occupancy.busy]);
        }
        peak=Math.max(peak,p.speed);maxLift=Math.max(maxLift,p.y-startY);minLift=Math.min(minLift,p.y-startY);
        lat=Math.max(lat,Math.abs(path.lateral));
        for(const i of [0,2]){
          const ta=a.treads[i].translation(),tb=a.treads[i+1].translation();
          const x=(ta.x+tb.x)/2-a.origin.X,z=(ta.z+tb.z)/2-a.origin.Z;
          const {middle,body}=wheelzone(x,z,route),off=reference(x,z,route).lateral;
          if(!contact.wheels[i].upNs&&!contact.wheels[i+1].upNs){if(i)bothFront++;else bothRear++;}
          for(const j of [i,i+1]){
            const w=contact.wheels[j],m=wheels[j];
            m.maxAxleAbsLateralM=Math.max(m.maxAxleAbsLateralM,Math.abs(off));
            add(m.all,t,w);
            if(middle)add(m.middle,t,w);
            if(body)add(m.insert,t,w);
            wheelData.push([w.blank.length,w.loaded,round(w.upNs),round(w.roles["frog_point_movable:0"]??0),
                round(w.offSteelNs),round(off)]);
          }
          if(render&&i===0&&middle&&!seenRender){render(a);seenRender=true;}
        }
        frames.push([t,round(p.s),round(p.z),round(p.y),round(p.vx),round(p.vz),round(path.station),
          round(path.lateral),readback.locked,readback.occupancy.busy,round(contact.motor-contact.drag),round(contact.guide),...wheelData]);
        assert([p.s,p.z,p.y,p.speed].every(Number.isFinite),"NONFINITE");
        if(p.y<.45||p.y>1.1||lat>.15){lost??={tick:t,dir,reason:"OUT_OF_ENVELOPE"};break;}
        if(p.speed<.001&&(lost||Math.abs(path.station-station)<.05))stopped++;else stopped=0;
        if(stopped>=12)break;
      }
      const p=a.sample(),pos=reference(p.s,p.z,route);
      const endError=pos.station-station;
      const finished=stopped>=12&&Math.abs(endError)<.05&&!lost;
      const stats=wheels.map(({gap,all,middle,insert,...rest})=>({...rest,all:finish(all),
         middle:finish(middle),insert:finish(insert),gap:Object.fromEntries(Object.entries(gap)
            .map(([k,v])=>[k,typeof v==="string"?v:round(v)]))}));
      const inspect=stats.every((m,i)=>m.middle.ticks>0&&m.middle.positive===m.middle.ticks&&
        m.middle.contacts===m.middle.ticks&&((i%2)===(route==="main"?1:0)?m.middle.nose===m.middle.ticks:m.middle.nose===0));
      const all=stats.every(m=>m.all.ticks===m.all.contacts&&m.all.ticks===m.all.positive&&m.all.offRailNs===0);
      const stop={x:round(p.s),y:round(p.y),z:round(p.z),speedMps:round(p.speed),errorM:round(endError)};
      const critical=Object.entries(impulses).sort((a,b)=>b[1]-a[1]);
      // Solver manifold values are observations, not calibrated force cells.
      // Publish the discrepancy instead of normalising it away. The fixture
      // applies no vertical drive force; account for the actual host gravity.
      const needY=momentum()-initialPy-a.w.gravity.y*a.combinedMass()*frames.length*host.step;
      const treadY=stats.reduce((sum,w)=>sum+w.all.upNs,0);
      const budget={expectedNs:round(needY),treadsNs:round(treadY),flangesNs:round(flangeY),
        residualNs:round(treadY+flangeY-needY),fraction:round((treadY+flangeY-needY)/needY)};
      let tripStop=null;
      if(faultRows.length){
        if(setup.watch==="strict"&&render)render(a);
        const dt=(frames.length-lost.tick-(lost.substep+1)/a.substeps)*host.step;
        const restStart=faultRows.findIndex((q,i)=>q[4]<.001&&faultRows.slice(i).every(x=>x[4]<.001));
        const denied=tr.request(route==="branch"?"main":"branch")===false;
        tripStop={trigger:lost.reason,firstBrakeTick:faultRows[0][0],firstStillTick:restStart<0?null:faultRows[restStart][0],
          settledTicks:stopped,secondsUntilBenchPaused:round(dt),held:stopped>=12,
          protected:tr.sensors().occupancy.busy,refusedThrow:denied,
          signedTravelM:round(dir*(pos.station-lost.projected)),maxSpeedAfterMps:Math.max(...faultRows.map(x=>x[4])),
          columns:["tick","actualForwardMps","requestedBrakeMps2","netN","speedMps","stationM","occupied"],rows:faultRows};
      }
      legs.push({dir,ticks:frames.length,tripStop,finished,stop,verticalImpulse:budget,observedLossTicks:badTick,unseatedSubsteps,occupied,bothRear,bothFront,
        peakSpeedMps:round(peak),maxBodyAbsLateralM:round(lat),maxLiftM:round(maxLift),minLiftM:round(minLift),
        wheels:stats,fullContactAndLoad:all,middleContactAndLoad:inspect,
        everyWheelSubstepLoaded:finished&&all&&stats.every(m=>!m.zeroReactionChecks.length),
        peakImpacts:Object.values(events).sort((a,b)=>b.impulseNs-a.impulseNs).slice(0,8),
        strongestCollisionsNs:critical.slice(0,6),bodyOrNonrail:critical.filter(([k])=>/^body\.|tie_|sleeper|stand|lever|deck_/.test(k))});
      rows.push({dir,frames});
      if(!finished)break;
    }
    hostMs.sort((a,b)=>a-b);
    const ms=q=>hostMs[Math.min(hostMs.length-1,Math.floor(q*hostMs.length))];
    return {route,targetMps:forwardLimit,benchTickMs:{p50:ms(.5),p95:ms(.95),max:ms(1)},
       chassisKg:a.body.mass(),carrierKg:a.bogies.map(b=>b.mass()),assemblyKg:a.combinedMass(),
       solverExtra:setup.deepSolve?12:8,internalPgs:a.w.numInternalPgsIterations,filletM:setup.fillet??options.fillet,substeps:a.substeps,
       reverse:legs.length>1?"ATTEMPTED":"NOT RUN",oneSet:tr.sameSet(),state:tr.state(),deniedWhileOccupied:denials,legs,lost,rows,
       ...(capture?{entryOnly:{entryStopM,boundM:6.95,trace:capture}}:{})};
  }finally{if(!existing)a.free()}
}

export function runBench(host,models,scene,render){
  const start=performance.now();
  const failures=["nose","lock"].map(id=>failureStop(host,models,scene,id));
  const trials=[roll(host,models,scene,"main",{fillet:0,show:!!render},render),
       roll(host,models,scene,"main",{}),
       roll(host,models,scene,"branch",{fillet:0,deepSolve:true}),roll(host,models,scene,"branch",{deepSolve:true})];
  return {schema:"m2.b3.rolling.v3",testSeconds:(performance.now()-start)/1000,
     hostStep:host.step,fixtureKg:280,failures,trials,
     suspension:{stiffnessNm:24000,dampingNsm:720,travelEachWayM:.038,loadKg:60,axleSlipForcePerAxleN:25},
     timing:"60 Hz test input, six explicit substeps; includes probes/diagnostics, excludes scene render",
     emergencyFixture:"rigid 220+60 kg, 6 mm fillet: not the sprung drive variant",
     catches:"three ideal pin-gated bearing constraints; no claim of structural strength",
     force:"Isolated external drawbar force along measured vehicle heading only. No A movement authority.",
     positionFrame:"X forward, Y up, +Z to diverging side; 0,0,0 is the 28m bench origin",
     traceColumns:["tick","x","z","y","vx","vz","station","lateral","lockRoute","occupied","netN","sideDampingN",...sideNames],
     wheelColumns:["missingSubsteps","positiveSubsteps","verticalNs","noseNs","offRailNs","axleOffsetM"],
     physicsGate:"HOLD",authority:"HOLD",android:"NOT RUN"};
}

// Reuse a single occupied 28 m rig in the actual host world. A departure
// only occurs after the cart has stopped, cleared the detector volume and
// released the previous route. The dyno has no authority over M01-A.
export function runAlternating(host,models,scene,render,shunt=false,critical=false,watch=false){
 const start=performance.now();
 const setup={shunt,critical,watch,auditApron:true,contactDamping:true,sprung:true,deepSolve:true,fillet:.006};
 const failures=["nose","lock"].map(id=>failureStop(host,models,scene,id,setup));
 const a=nominal(host,models,scene,"main",{...setup,show:!!render}),tr=a.assembly;
 const immutable=[a.body,...a.bogies].map(b=>b.handle);
 const same=()=>immutable.every((h,i)=>h===[a.body,...a.bogies][i].handle)&&tr.sameSet();
 const trials=[],changes=[];
 let hold=null;
 try{
   for(const route of ["branch","main","branch","main"]){
     const before=a.sample(),initial=tr.sensors();
     assert(same(),"RIG_IDENTITY_LOST");
     if(before.speed>=fixtureB2.stopSpeed||initial.occupancy.busy||!tr.request(route)){
       hold={reason:"ENTRY_NOT_SAFE",route,before};break;
     }
     let unlockedTicks=0,arrival=0,maxMotion=0,maxSpeed=0;
     for(let t=1;t<=130;t++){
       push(a,0);const p=a.sample(),obs=tr.sensors();
       if(!obs.locked)unlockedTicks++;
       if(!arrival&&obs.locked===route)arrival=t;
       maxMotion=Math.max(maxMotion,Math.hypot(p.s-before.s,p.z-before.z));
       maxSpeed=Math.max(maxSpeed,p.speed);
       assert(same(),"CHANGED_DURING_THROW");
       if(obs.occupancy.busy||tr.state().trip||maxMotion>.005){
         hold={reason:"OBSTRUCTED_THROW",t,route};break;
       }
     }
     const q=tr.sensors();
     changes.push({from:initial.locked,to:route,startX:before.s,unlockedTicks,arrival,
       maxCartDriftM:maxMotion,maxSpeedMps:maxSpeed,final:q.locked,pawls:q.pawls});
     if(!arrival||q.locked!==route||q.occupancy.busy||!unlockedTicks||a.sample().speed>=fixtureB2.stopSpeed){
       hold??={reason:"UNCONFIRMED",route};break;
     }
     if(hold)break;
     const j=roll(host,models,scene,route,setup,trials.length===0?render:null,a);
     trials.push(j);
     assert(same(),"CHANGED_DURING_MOTION");
     if(j.legs.length!==2||j.legs.some(l=>!l.finished)){
       hold={reason:j.lost?.reason??"INCOMPLETE_TRIP",route};break;
     }
   }
   return {schema:"m2.b3.rolling.single-rig.v1",testSeconds:(performance.now()-start)/1000,
     hostStep:host.step,fixtureKg:a.combinedMass(),failures,trials,changes,hold,sameHardware:same(),shunt,critical,apronIncluded:true,
     watch:watch==="strict"?"first missing manifold or nonpositive wheel reaction cuts thrust; brake at next control tick; latched":
       watch?"first missing upward tread manifold cuts thrust; brake at next control tick; latched":"off: metrology only",
     peakPolicy:"max raw Rapier collision per component/wheel >=0.5 Ns; top eight; not calibrated load cells",
     suspension:{...a.rates,travelEachWayM:.038,loadKg:60,axleSlipLimitN:25},
     wheel:"6 mm rim comparison, not baseline straight-wheel authorization",
     emergencyFixture:"same sprung 280 kg configuration, low-speed injection on separate instance",
     force:"External lab drawbar only; no live traffic or riding",
     seat:"Measured pin and three bearing joint constraints. No separate pawl geometry.",
     traceColumns:["tick","x","z","y","vx","vz","station","lateral","lockRoute","occupied","netN","sideDampingN",...sideNames],
     wheelColumns:["missingSubsteps","positiveSubsteps","verticalNs","noseNs","offRailNs","axleOffsetM"],
     physicsGate:"HOLD",authority:"HOLD",android:"NOT RUN"};
 }finally{a.free()}
}


/** Bounded entry comparison, using the unchanged strict single-rig setup. */
export function runLeadIn(host,models,scene,render){
 const setup={entryOnly:true,critical:true,watch:"strict",auditApron:true,
   contactDamping:true,sprung:true,deepSolve:true,fillet:.006,show:!!render};
 const a=nominal(host,models,scene,"branch",setup);
 try{
   const r=roll(host,models,scene,"branch",setup,render,a);
   assert(r.assemblyKg===280&&r.legs.length===1&&r.oneSet&&r.lost,"UNBOUNDED_ENTRY");
   const channels=r.entryOnly.trace;
   assert(channels.length>0&&channels[0][0]===100,"NO_ENTRY_CAPTURE");
   const maxWheelX=Math.max(...channels.flatMap(row=>row[7].map(w=>w[0])));
   assert(maxWheelX+.212<r.entryOnly.boundM,"REACHED_BLADE_HEEL");
   const stop=r.legs[0].tripStop;
   assert(stop?.held&&stop.protected&&stop.refusedThrow,"UNSAFE_ENTRY_STOP");
   assert(r.reverse==="NOT RUN"&&!r.legs[0].finished,"UNEXPECTED_RUN");
   return {...r,maxWheelX,safety:"HOLD",authority:"HOLD",android:"NOT RUN"};
 }finally{a.free()}
}
