import assert from "node:assert/strict";
import {mkdirSync,writeFileSync,readFileSync} from "node:fs";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {withBrowser,manual,ready} from "./browser.mjs";

const extended=process.env.M01P_EXTEND==="1";
const out=process.argv[2] || ".studio-build/m01p";
mkdirSync(out,{recursive:true});
const aVersion=process.env.M01P_A_VERSION??"v1";
const aInputs=process.env.M01P_A_ROOT || process.env.M01P_A_ZIP
 ? await (await import("./m01p-stage-a.mjs")).stagePartnerA(process.env.M01P_A_ROOT,process.env.M01P_A_ZIP,aVersion)
 : null;
await withBrowser(async page=>{
 if(aInputs)await page.route("**/__m01a_pinned__.mjs",route=>route.fulfill({contentType:"application/javascript",body:aInputs.module}));
 await manual(page);
 await page.goto("/");await ready(page);
 const result=await page.evaluate(async({extended,aConfig,aVersion})=>{
  const {R,T,Physics,step}=await import("/tests/m01p-host-deps.ts");
  const {scene,camera,renderer,phys,p}=debug;
  const old=JSON.stringify([localStorage,sessionStorage,p.toArray(),phys.carriers.length]);
  const Y=142, Z=31, X=-32, length=28, railHalfW=.03, railY=.18, halves=.53;
  const V=(x,y,z)=>new T.Vector3(x,y,z);
  const q=new T.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2);
  const fixed=(v,x,y,z)=>v.setTranslation(x,y,z).setFriction(0).setRestitution(0);
  const C=R.ColliderDesc;
  function rig(visible=false,hazard=false,cargoMass=60,parent=scene){
   const physics=new Physics(), w=physics.world;
   if(Math.abs(w.timestep-step)>.000001)throw Error("wrong existing WindStars Physics dt");
   // Rendering is a one-way copy of the simulated body pose.
   // The only position write is initial placement on body creation.
   const group=new T.Group();const cart=new T.Group();group.add(cart);if(visible)parent.add(group);
   function mesh(parent,geo,color,x,y,z,rot){
    if(!visible)return;
    const m=new T.Mesh(geo,new T.MeshBasicMaterial({color}));m.position.set(x,y,z);
    if(rot)m.quaternion.copy(rot);parent.add(m);return m;
   }
   function fixedBox(x,y,z,sx,sy,sz,clr){
    mesh(group,new T.BoxGeometry(sx,sy,sz),clr,x,y,z);
    return w.createCollider(fixed(C.cuboid(sx/2,sy/2,sz/2),x,y,z));
   }
   const deck=fixedBox(X+length/2,Y-.25,Z,length,.5,3.6,0x4d535c);
   const sleepers=[];
   for(let s=.25;s<length;s+=.62)
    sleepers.push(fixedBox(X+s,Y+.035,Z,.24,.07,1.63,0x775946));
   const rails=[-halves,halves].map(z=>fixedBox(X+length/2,Y+.124,Z+z,length,.112,railHalfW*2,0xacb3bf));
   const bumper=hazard?fixedBox(X+7.4,Y+.72,Z,.48,1.44,1.38,0xb94831):null;
   const body=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(X+2.55,Y+.805,Z)
    .setCanSleep(false).setCcdEnabled(true).lockRotations());
   function cartBox(x,y,z,sx,sy,sz,color,mass){
    mesh(cart,new T.BoxGeometry(sx,sy,sz),color,x,y,z);
    return w.createCollider(fixed(C.cuboid(sx/2,sy/2,sz/2),x,y,z).setMass(mass),body);
   }
   const hull=cartBox(0,-.16,0,2.40,.68,1.24,0x835444,220);
   const load=cargoMass ? cartBox(0,.413,0,2.04,.50,1.03,0xd69556,cargoMass) : null;
   const envelope=load?[hull,load]:[hull];
   const spokePivots=[];
   function rollingCylinder(x,z,r,half,color){
    mesh(cart,new T.CylinderGeometry(r,r,half*2,24),color,x,-.46,z,q);
    if(extended&&visible&&r===.16){
      const pivot=new T.Group();pivot.position.set(x,-.46,z+Math.sign(z)*(half+.005));
      cart.add(pivot);spokePivots.push(pivot);
      mesh(pivot,new T.BoxGeometry(.024,.205,.01),0xaf8150,0,0,0);
    }
    return w.createCollider(fixed(C.cylinder(half,r),x,-.46,z).setRotation(q).setMass(0),body);
   }
   const treads=[],flanges=[];
   for(const x of [-.78,.78])for(const side of [-1,1]){
    treads.push(rollingCylinder(x,side*halves,.16,.06,0x344458));
    flanges.push(rollingCylinder(x,side*.454,.212,.022,0xadb9c2));
   }
   const sample=()=>({x:body.translation().x,y:body.translation().y,z:body.translation().z,vx:body.linvel().x,vz:body.linvel().z});
   const initialX=body.translation().x;
   const wheelPhase=()=>-(body.translation().x-initialX)/.16;
   const sync=()=>{
    cart.position.copy(body.translation());cart.quaternion.copy(body.rotation());
    for(const pivot of spokePivots)pivot.rotation.z=wheelPhase();
   };
   const contacts=(a,b)=>{
    let m=0;
    if(a&&b)w.contactPair(a,b,k=>{m+=k.numContacts();});
    return m;
   };
   let supportTicks=0,flangeTicks=0,supportLeak=0,barrierTicks=0,maxZ=0,minY=Infinity,maxJump=0,previous=sample();
   const advance=(mode="coast",brakeBudget=900)=>{
    const v=body.linvel().x, m=body.mass(), sign=Math.sign(v);
    body.resetForces(true);
    // Empirical rolling resistance, not a wheel-torque/suspension simulation.
    const drag=sign*Math.min(Math.abs(v)*m/step,108+34*Math.abs(v));
    const brake=mode==="brake"?sign*Math.min(brakeBudget,Math.max(0,Math.abs(v)*m/step-Math.abs(drag))):0;
    const traction=mode==="drive"?640:0;
    // The optional, separately audited A adapter requests net acceleration only.
    // A bounded motor compensates calibrated drag; solver alone advances pose.
    const motor=typeof mode==="number"?Math.max(-900,Math.min(640,mode*m+drag)):traction;
    body.addForce(V(motor-drag-brake,0,0),true);
    w.step();sync();
    if(treads.some(t=>rails.some(r=>contacts(t,r)>0)))supportTicks++;
    if(flanges.some(t=>rails.some(r=>contacts(t,r)>0)))flangeTicks++;
    if(envelope.some(t=>[deck,...sleepers,...rails].some(r=>contacts(t,r)>0)))supportLeak++;
    if(bumper&&envelope.some(t=>contacts(t,bumper)>0))barrierTicks++;
    const now=sample();
    maxZ=Math.max(maxZ,Math.abs(now.z-Z));minY=Math.min(minY,now.y-Y);
    maxJump=Math.max(maxJump,Math.abs(now.x-previous.x));previous=now;
   };
   for(let i=0;i<50;i++)advance();
   return {body,sample,advance,sync,group,w,wheelPhase,visualAngles:()=>spokePivots.map(o=>o.rotation.z),stats:()=>({supportTicks,flangeTicks,supportLeak,barrierTicks,maxZ,minY,maxJump})};
  }
  function condition(mode,shown){
   const a=rig(shown),start=a.sample(), count=96;
   for(let i=0;i<count;i++)a.advance("drive");
   const approach=a.sample();
   let stop=null;
   const marks=[];let maxDecel=0;
   let prev=approach.vx;
   for(let i=0;i<144;i++){
    a.advance(mode);
    const v=a.sample();
    maxDecel=Math.max(maxDecel,(prev-v.vx)/step);prev=v.vx;
    if((i+1)%30===0)marks.push({seconds:(i+1)*step,distance:v.x-approach.x,speed:v.vx});
    if(stop===null&&Math.abs(v.vx)<.04)stop={seconds:(i+1)*step,distance:v.x-approach.x};
   }
   const finish=a.sample();const data={start,approach,finish,mass:a.body.mass(),driveSeconds:count*step,
    driveMeanAcceleration:(approach.vx-start.vx)/(count*step),driveDistance:approach.x-start.x,
    phaseDistance:finish.x-approach.x,stop,marks,maxDecel,...a.stats()};
   if(shown){
    const dx=finish.x;
    camera.position.set(dx-3.9,Y+2.55,Z+4.25);camera.lookAt(dx+.58,Y+.42,Z);camera.updateMatrixWorld();
    renderer.render(scene,camera);renderer.getContext().finish();
   }
   a.w.free();return data;
  }
  const coast=condition("coast",false);
  const guide=rig(), initial=guide.sample(), beforeGuide=guide.stats().flangeTicks;
  guide.body.applyImpulse(V(0,0,85),true);
  for(let i=0;i<130;i++)guide.advance(i<70?"drive":"brake");
  const guided={initial,final:guide.sample(),newGuideContacts:guide.stats().flangeTicks-beforeGuide,...guide.stats()};guide.w.free();
  const hit=rig(false,true), bumperX=X+7.4-.24;
  for(let i=0;i<230;i++)hit.advance("drive");
  const obstacle={bumperX,bodyFront:hit.sample().x+1.20,finalSpeed:hit.sample().vx,...hit.stats()};hit.w.free();
  function paced(cargoMass,brakeBudget,hz,matchSpeed=null){
    const tiny=new T.Scene(), tinyCamera=new T.PerspectiveCamera(54,4/3,.1,100);
    const target=new T.WebGLRenderTarget(64,48);
    const r=rig(true,false,cargoMass,tiny);
    const samples=[];
    const start=r.sample(), observedBefore=r.wheelPhase();
    let physicsTicks=0, frames=0, clock=0, brakingAt=null, brakeTick=null, nearestStop=null, debt=0, dwellTicks=0;
    let previous=start.vx, maxDecel=0;
    // An integer wall-clock quantum of 1/120 s avoids floating-point
    // accumulator ambiguity when the renderer sees 30 vs 120 frames/s.
    const frameSlice=120/hz;
    const previousTarget=renderer.getRenderTarget();
    try{
      renderer.setRenderTarget(target);
      for(;clock<480;clock+=frameSlice){
        debt+=frameSlice;
        while(debt>=2){
          debt-=2;
          if(brakingAt===null&&(matchSpeed===null ? physicsTicks===96 : r.sample().vx>=matchSpeed)){
            brakingAt=r.sample();brakeTick=physicsTicks;previous=brakingAt.vx;
          }
          r.advance(brakingAt===null?"drive":"brake",brakeBudget);physicsTicks++;
          const s=r.sample();
          if(brakingAt){
            maxDecel=Math.max(maxDecel,(previous-s.vx)/step);previous=s.vx;
            if(nearestStop===null&&Math.abs(s.vx)<.04)
             nearestStop={atTick:physicsTicks,seconds:(physicsTicks-brakeTick)*step,distance:s.x-brakingAt.x};
            dwellTicks=Math.abs(s.vx)<=.001 ? dwellTicks+1 : 0;
          }
          if(physicsTicks%12===0)samples.push([physicsTicks,s.x,s.y,s.z,s.vx,s.vz]);
        }
        r.sync();const sx=r.sample().x;
        tinyCamera.position.set(sx-3.1,Y+2.2,Z+4.4);tinyCamera.lookAt(sx,Y+.35,Z);
        renderer.render(tiny,tinyCamera);frames++;
      }
    }finally{
      renderer.setRenderTarget(previousTarget);target.dispose();
    }
    const finish=r.sample(), observedPhase=r.wheelPhase()-observedBefore;
    const data={cargoMass,brakeBudget,hz,frames,physicsTicks,debt,brakingAt,brakeTick,dwellTicks,matchSpeed,
      mass:r.body.mass(),start,finish,nearestStop,maxDecel,samples,
      drivenDistance:brakingAt.x-start.x,averageDriveAcceleration:(brakingAt.vx-start.vx)/(brakeTick*step),
      wheelVisual:{radius:.16,linearDistance:finish.x-start.x,observedPhase,spokeAngles:r.visualAngles(),
       reconstructedDistance:-observedPhase*.16},...r.stats()};
    r.w.free();
    return data;
  }
  const loadedComparisons=extended?[
    paced(0,900,30),paced(60,900,30),paced(120,900,30),paced(60,480,30),paced(60,900,120),
    paced(0,900,30,2.75),paced(60,900,30,2.75),paced(120,900,30,2.75),
  ]:null;
  let coupledA=null;
  if(aConfig){
    const {createSim,validateFlatProxy}=await import("/__m01a_pinned__.mjs");
    const {edgeId,targetS,holdTicks}=validateFlatProxy(aConfig);
    const spec=aConfig.a.carts[0], window=aConfig.evidence.stationSafety.windowM;
    const envelope=aVersion==="v2"?{hardEndS:7.55,maxPositiveAccel:2.5,minEmergencyDecel:2.8,minServiceDecel:2.3,stopReserveM:.025}:undefined;
    const create=()=>createSim(aConfig.a,{physicalEdgeId:edgeId,...(envelope?{envelope}:{})});
    const feedback=(s,tick,patch={})=>({schema:"windstars.m01.feedback.v1",tick,edgeId,dir:1,
      s:s.x-X,speed:Math.abs(s.vx),stopped:Math.abs(s.vx)<=.001,fault:null,...patch});
    const actuator=(s,cmd)=>{
      if(cmd.stopReason||cmd.targetSpeedMps<s.vx){
        const strength=cmd.brakeMps2||spec.serviceBrake;
        return Math.max(-strength, -Math.max(s.vx,0)/step);
      }
      return Math.min(spec.accel,Math.max(0,(cmd.targetSpeedMps-s.vx)/step));
    };
    const wrongRig=rig(),badSim=create(), initial=wrongRig.sample();
    const wrong=badSim.physicalFeedback(feedback(initial,0,{edgeId:"e_depot"}));
    for(let j=0;j<18;j++)wrongRig.advance(actuator(wrongRig.sample(),wrong));
    const wrongID={reply:wrong,displacement:wrongRig.sample().x-initial.x,finalSpeed:Math.abs(wrongRig.sample().vx)};
    wrongRig.w.free();
    function trial(inject=false){
     const a=rig(), sim=create(), trace=[];
     let status=null, firstOverrun=null, maxOverrun=0, maxS=0, dwell=0, fault=null, latched=null, emergencyWindow=null, firstGuardFault=null;
     let maxPositiveAccel=0,minServiceDecel=Infinity,minEmergencyDecel=Infinity;
     for(let k=0;k<450;k++){
      const before=a.sample(), testFault=inject&&k===48?"obstruction":null;
      const cmd=sim.physicalFeedback(feedback(before,k,{fault:testFault}));
      if(testFault)fault={k,before,cmd};
      const failSafe=cmd.stopReason&&!["early-braking","terminal-braking","at-station"].includes(cmd.stopReason);
      if(!inject&&failSafe&&!firstGuardFault)firstGuardFault={k,before,cmd};
      if(fault&&k===fault.k+1)latched=cmd;
      // Local host cap and emergency policy are independent of controller status.
      const authority=firstOverrun||emergencyWindow||firstGuardFault;
      const net=authority?Math.max(-spec.emergencyBrake,-Math.max(before.vx,0)/step):actuator(before,cmd);
      a.advance(net);
      const after=a.sample(), dx=after.x-before.x, s=after.x-X,
        delta=dx-cmd.moveGrantM, h=Math.hypot(after.vx,after.vz);
      maxS=Math.max(s,maxS);maxOverrun=Math.max(maxOverrun,delta);
      const actualAccel=(after.vx-before.vx)/step;
      maxPositiveAccel=Math.max(maxPositiveAccel,actualAccel);
      // Exclude the final zero clamp: a low-speed full step can't realise the
      // sustained commanded deceleration without going backwards.
      if(before.vx>.08&&net<=-spec.serviceBrake+.0001&&net>-spec.emergencyBrake+.0001)
        minServiceDecel=Math.min(minServiceDecel,-actualAccel);
      if(before.vx>.08&&net<=-spec.emergencyBrake+.0001)
        minEmergencyDecel=Math.min(minEmergencyDecel,-actualAccel);
      if(k%4===0||testFault||cmd.stopReason)trace.push({k,s,speed:h,target:cmd.targetSpeedMps,grant:cmd.moveGrantM,authority:cmd.authorityRemainingM,ceiling:cmd.physicalStepCeilingM,reserve:cmd.emergencyStopReserveM,dx,overrun:delta,reason:cmd.stopReason,net,actualAccel});
      if(!inject&&!firstOverrun&&delta>(envelope ? .000001 : .001)){
       firstOverrun={k,sBefore:before.x-X,sAfter:s,speedBefore:before.vx,target:cmd.targetSpeedMps,
        grant:cmd.moveGrantM,actual:dx,overrun:delta,reason:cmd.stopReason};
      }
      if(testFault)emergencyWindow={k,x:before.x};
      if(inject&&emergencyWindow && k>emergencyWindow.k && h<=.001){
        status="EMERGENCY_STOP";break;
      }
      dwell=(Math.abs(s-targetS)<=window && h<=.001)?dwell+1:0;
      if(dwell>=holdTicks){status=firstOverrun?"HOLD_GRANT_VIOLATION":"PASS_STATION";break;}
      if(firstOverrun&&h<=.001){status="HOLD_GRANT_VIOLATION";break;}
      if(firstGuardFault&&h<=.001){status="HOLD_GUARD";break;}
     }
     const final=a.sample();
     const out={status:status??"HOLD_NOT_SETTLED",maxOverrun,firstOverrun,firstGuardFault,maxS,dwell,
      dynamics:{maxPositiveAccel,sustainedServiceDecel:Number.isFinite(minServiceDecel)?minServiceDecel:null,
       sustainedEmergencyDecel:Number.isFinite(minEmergencyDecel)?minEmergencyDecel:null},
      finalS:final.x-X,finalSpeed:Math.hypot(final.vx,final.vz),targetS,centerError:Math.abs(final.x-X-targetS),
      fault,latched,forwardResidualAfterFaultM:fault?final.x-fault.before.x:null,trace,...a.stats()};
     a.w.free();return out;
    }
    coupledA={edgeId,targetS,version:aVersion,envelope:envelope??null,strokeSeconds:step,stationWindow:window,requiredDwell:holdTicks,wrongID,
      nominal:trial(false),emergency:trial(true)};
  }
  const brake=condition("brake",true);
  return {source:"WindStars Physics class and Rapier step in isolated browser only; flat dynamic cart, fixed straight orientation, no production model",
   dt:step,length,rail:{innerGauge:1,centerGauge:1.06,aboveBase:railY,railHeadWidth:.06},
   cart:{length:2.4,width:1.24,loadedBodyHeight:1.335,axleSpacing:1.56,nominalMassKg:280,ccd:true},
   force:{tractionN:640,brakeN:900,rollingResistanceN:108,speedDragNsM:34,guideImpulseNs:85},
   coast,brake,guided,obstacle,loadedComparisons,coupledA,
   hostUnchanged:JSON.stringify([localStorage,sessionStorage,p.toArray(),phys.carriers.length])===old,
   renderCalls:renderer.info.render.calls,
   notRun:["curves, grades and turnout", "riding and player occupancy integration", "suspension, wheel torque or variable loads", "lifts and save/load", "Android and production asset authorization"]};
 },{extended,aConfig:aInputs?.config??null,aVersion});
 console.log(JSON.stringify(result));
 assert(result.hostUnchanged&&result.renderCalls>70);
 const {coast,brake,guided,obstacle}=result;
 assert.equal(coast.mass,280);assert.equal(brake.mass,280);
 assert(coast.driveDistance>1.7&&coast.approach.vx>2.3&&coast.approach.vx<4);
 assert.equal(coast.approach.vx,brake.approach.vx);
 assert(coast.phaseDistance>brake.phaseDistance*2&&brake.stop?.distance>.32&&brake.stop.distance<2.5);
 assert(Math.abs(brake.finish.vx)<.04&&brake.finish.x>=brake.approach.x&&coast.finish.vx>.35);
 for(const run of [coast,brake,guided,obstacle])assert(run.supportTicks>160&&run.supportLeak===0&&run.minY>.798&&run.maxJump<.12,JSON.stringify(run));
 assert(guided.newGuideContacts>1&&guided.maxZ<.055&&guided.maxZ>.011);
 assert(obstacle.barrierTicks>8&&obstacle.bodyFront<=obstacle.bumperX+.022&&Math.abs(obstacle.finalSpeed)<.04);
 if(extended){
   const [empty,normal,ballast,softBrake,fasterFrames,matchEmpty,matchNormal,matchBallast]=result.loadedComparisons;
   assert.deepEqual([empty.mass,normal.mass,ballast.mass],[220,280,340]);
   assert(empty.averageDriveAcceleration>normal.averageDriveAcceleration&&normal.averageDriveAcceleration>ballast.averageDriveAcceleration);
   assert(softBrake.nearestStop?.distance>normal.nearestStop?.distance*1.25);
   assert(normal.frames===120&&fasterFrames.frames===480&&normal.physicsTicks===240&&fasterFrames.physicsTicks===240);
   const max=(col)=>Math.max(...normal.samples.map((x,i)=>Math.abs(x[col]-fasterFrames.samples[i][col])));
   const cadence={positionDeltaM:Math.hypot(max(1),max(2),max(3)),velocityDeltaMS:Math.hypot(max(4),max(5))};
   assert(cadence.positionDeltaM<.002&&cadence.velocityDeltaMS<.002,JSON.stringify(cadence));
   result.renderCadenceComparison=cadence;
   const matched=[matchEmpty,matchNormal,matchBallast];
   assert(matched.every(c=>c.brakingAt.vx>=2.75&&c.brakingAt.vx<2.795));
   assert(matchEmpty.nearestStop.distance<matchNormal.nearestStop.distance&&matchNormal.nearestStop.distance<matchBallast.nearestStop.distance);
   assert(normal.dwellTicks>=95&&normal.dwellTicks===fasterFrames.dwellTicks);
   for(const c of result.loadedComparisons){
     assert(c.physicsTicks===240&&c.debt===0);
     assert(c.nearestStop!==null&&Math.abs(c.finish.vx)<.04&&c.supportTicks>=280&&c.supportLeak===0);
     assert(Math.abs(c.wheelVisual.linearDistance-c.wheelVisual.reconstructedDistance)<1e-8);
     assert.equal(c.wheelVisual.spokeAngles.length,4);
     assert(c.wheelVisual.spokeAngles.every(a=>Math.abs(a-c.wheelVisual.observedPhase)<1e-8));
   }
 }
 if(aInputs){
  const c=result.coupledA;
  assert(c.edgeId==="m01p-flat-proxy"&&c.targetS===7.5);
  assert(c.wrongID.reply.stopReason==="invalid-feedback"&&c.wrongID.reply.moveGrantM===0);
  assert(Math.abs(c.wrongID.displacement)<.001&&c.wrongID.finalSpeed<.001);
  assert(c.emergency.fault.cmd.stopReason==="physical-obstruction"&&c.emergency.fault.cmd.moveGrantM===0);
  assert(c.emergency.latched?.stopReason==="fault-latched");
  assert(c.emergency.status==="EMERGENCY_STOP"&&c.emergency.finalSpeed<=.001&&c.emergency.maxS<7.5);
  if(aVersion==="v2"){
   const {nominal:n,emergency:e,envelope:v}=c;
   const coefficientMatch=n.dynamics.maxPositiveAccel<=v.maxPositiveAccel+.002&&n.dynamics.sustainedServiceDecel>=v.minServiceDecel&&
     e.dynamics.sustainedEmergencyDecel>=v.minEmergencyDecel;
   c.nominalCoefficientCheck=coefficientMatch;
   if(n.status==="PASS_STATION"&&(!coefficientMatch||n.maxS>v.hardEndS||n.firstGuardFault||n.firstOverrun||n.dwell<c.requiredDwell))
     n.status="HOLD_UNCERTIFIED_ACTUATOR";
  }
  result.coupledA.provenance=aInputs.provenance;
 }
 const img=join(out,"straight-dynamic-brake.png");await page.screenshot({path:img,timeout:90000});
 result.screenshotSha256=createHash("sha256").update(readFileSync(img)).digest("hex");
 writeFileSync(join(out,aInputs?"coupled-a-flat.json":"dynamic-straight.json"),JSON.stringify(result,null,2)+"\n");
},{viewport:{width:1136,height:540},deviceScaleFactor:1,isMobile:false,hasTouch:false});
