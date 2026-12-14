import assert from "node:assert/strict";
import {mkdirSync,writeFileSync,readFileSync} from "node:fs";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {withBrowser,manual,ready} from "./browser.mjs";


const out=process.argv[2]||".studio-build/m01m-signed-roundtrip";
mkdirSync(out,{recursive:true});
const calibration=process.env.M01M_LATERAL==="supported-1s-50N";
const g07SHA="8775ef576ee05289e048b2911ca29ae877f0bdf86809c35fe24d15a4aae145cf";
const gateBytes=readFileSync(process.env.M01M_G07_GATE);
assert.equal(createHash("sha256").update(gateBytes).digest("hex"),g07SHA);
const {stagePartnerA}=await import("./m01m-stage-signed-return.mjs");
const auth=await stagePartnerA(process.env.M01M_BASE_DIR,process.env.M01P_A_ZIP,process.env.M01M_A_RETURN_PATCH,process.env.M01M_A_RETURN_CONFIG);
await withBrowser(async page=>{
 await page.route("**/__m01m_A__.mjs",r=>r.fulfill({contentType:"application/javascript",body:auth.module}));
 await page.route("**/__m01m_g07__.mjs",r=>r.fulfill({contentType:"application/javascript",body:gateBytes}));
 await manual(page);await page.goto("/");await ready(page);
 const result=await page.evaluate(async({cfg,calibration})=>{
  const {createSim}=await import("/__m01m_A__.mjs");
  const extended=false;
  const {createLeverGate}=await import("/__m01m_g07__.mjs");
  const {R,T,Physics,step}=await import("/tests/m01p-host-deps.ts");
  const {scene,camera,renderer,phys,p}=debug;
  const old=JSON.stringify([localStorage,sessionStorage,p.toArray(),phys.carriers.length]);
  const Y=142, Z=31, X=-32, length=28, railHalfW=.03, railY=.18, halves=.53;
  const V=(x,y,z)=>new T.Vector3(x,y,z);
  const q=new T.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2);
  const fixed=(v,x,y,z)=>v.setTranslation(x,y,z).setFriction(0).setRestitution(0);
  const C=R.ColliderDesc;
  function rig(visible=false,hazard=false,cargoMass=60,parent=scene,withRail=true){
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
   const rails=withRail?[-halves,halves].map(z=>fixedBox(X+length/2,Y+.124,Z+z,length,.112,railHalfW*2,0xacb3bf)):[];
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
   const transverse={tauS:1,capN:50,maxN:0,dissipatedJ:0,maxPowerW:0,onSupportTicks:0,nonzeroTicks:0};
   const support=()=>treads.filter(t=>rails.some(r=>contacts(t,r)>0)).length;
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
    // Calibrated transverse dissipation on real support, no pose/velocity write,
    // same law anywhere; no proximity/oracle dependency on either station.
    const vz=body.linvel().z, treadSupport=support()>=2;
    const side=calibration&&treadSupport?Math.max(-transverse.capN,Math.min(transverse.capN,-m*vz/transverse.tauS)):0;
    if(treadSupport)transverse.onSupportTicks++;
    if(side)transverse.nonzeroTicks++;
    const p=side*vz;
    transverse.maxN=Math.max(transverse.maxN,Math.abs(side));
    transverse.dissipatedJ-=p*step;
    transverse.maxPowerW=Math.max(transverse.maxPowerW,p);
    body.addForce(V(motor-drag-brake,0,side),true);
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
   return {support,transverse,body,sample,advance,sync,group,w,wheelPhase,visualAngles:()=>spokePivots.map(o=>o.rotation.z),stats:()=>({supportTicks,flangeTicks,supportLeak,barrierTicks,maxZ,minY,maxJump})};
  }


  const angle=.48, reach=.62, axis=V(0,0,1);
  function trial(jam,visible){
   const a=rig(visible);const w=a.w;
   const put=(parent,geo,color,x,y,z)=>{
    if(!visible)return null;
    const m=new T.Mesh(geo,new T.MeshBasicMaterial({color}));m.position.set(x,y,z);parent.add(m);return m;
   };
   function physicalLever(name,s,zOff,color,blocked=false){
    const pivot=V(X+s,Y+.64,Z+zOff), q0=new T.Quaternion().setFromAxisAngle(axis,angle);
    const anchor=w.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(...pivot.toArray()).setRotation(q0));
    const arm=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...pivot.toArray()).setRotation(q0).setGravityScale(0).setCanSleep(false).setCcdEnabled(true));
    const joint=w.createImpulseJoint(R.JointData.revolute(V(0,0,0),V(0,0,0),axis),anchor,arm,true);
    joint.setLimits(-angle*2,0);
    const tip=w.createCollider(C.ball(.05).setTranslation(0,reach,0).setMass(.45).setFriction(.25),arm);
    w.createCollider(C.cuboid(.025,reach*.5,.026).setTranslation(0,reach*.5,0).setMass(.55),arm);
    const tipAt=(theta)=>V(0,reach,0).applyAxisAngle(axis,theta).add(pivot);
    const sensors=[angle,-angle].map(theta=>w.createCollider(C.ball(.016).setTranslation(...tipAt(theta).toArray()).setSensor(true)));
    const blockPoint=tipAt(0), block=blocked?w.createCollider(C.cuboid(.065,.08,.075).setTranslation(...blockPoint.toArray())):null;
    const lever=new T.Group(), rings=[];
    if(visible){
     a.group.add(lever);
     put(a.group,new T.BoxGeometry(.59,.64,.31),0x47525a,pivot.x,pivot.y-.32,pivot.z);
     put(a.group,new T.BoxGeometry(.68,.07,.37),0xb4956c,pivot.x,pivot.y,pivot.z);
     const axle=put(lever,new T.CylinderGeometry(.069,.069,.45,20),0xb3c2ce,0,0,0);axle.rotation.x=Math.PI/2;
     put(lever,new T.BoxGeometry(.053,reach,.055),0xd6ac61,0,reach/2,0);
     put(lever,new T.SphereGeometry(.074,16,10),color,0,reach,0);
     put(lever,new T.BoxGeometry(.044,.25,.042),0xa6b2bf,0,-.125,.18);
     for(const theta of [angle,-angle]){const p=tipAt(theta);rings.push(put(a.group,new T.TorusGeometry(.084,.013,12,26),0x7c8896,p.x,p.y,p.z-.067));}
     if(blocked)put(a.group,new T.BoxGeometry(.13,.16,.15),0xeeaf35,...blockPoint.toArray());
    }
    function read(){
     const q=arm.rotation(), p=arm.translation(),theta=2*Math.atan2(q.z,q.w),omega=arm.angvel().z;
     const sense=sensors.map(c=>w.intersectionPair(tip,c));
     const seat=[angle,-angle].map((goal,j)=>sense[j]&&Math.abs(theta-goal)<=angle*.002&&Math.abs(omega)<=.03);
     if(visible){lever.position.copy(p);lever.quaternion.copy(q);rings.forEach((m,i)=>m.material.color.setHex(seat[i]?0x67ecaf:0x7c8896));}
     return {name,theta,omega,sense,seat,position:Math.max(-1,Math.min(1,theta/angle))};
    }
    function stepTo(goal,actual,enabled=true){
     const theta=actual.theta-angle, dest=angle*(goal-1);
     const cmd=theta+Math.max(-.037,Math.min(.037,dest-theta));
     joint.configureMotorPosition(enabled?cmd:theta,enabled?1800:0,enabled?90:0);
    }
    function blockage(){
     let n=0;if(block)w.contactPair(tip,block,m=>{for(let i=0;i<m.numContacts();i++)if(m.contactImpulse(i)>.00001)n++;});return n;
    }
    return {read,stepTo,blockage};
   }
   const gear=physicalLever("gear",5.5,1.4,0x4477e9);
   const power=physicalLever("power",3.85,1.4,0x47ce70);
   const brake=physicalLever("service-brake",4.68,1.4,0xe84f3e,jam);
   for(let i=0;i<12;i++){for(const m of [gear,power,brake])m.stepTo(1,m.read());a.advance();}
   const gate=createLeverGate({stations:[2.55,7.5],stationWindow:.05,settleTicks:12});
   const envelope={hardEndS:7.55,maxPositiveAccel:2.5,minEmergencyDecel:2.8,minServiceDecel:2.3,stopReserveM:.025};
   const sim=createSim(cfg.a,{physicalEdgeId:"m01p-flat-proxy",envelope,roundTrip:{returnHardEndS:2.50}});
   const spec=cfg.a.carts[0],rows=[];
   let manual=false, requestedAt=null,emergency=false, acceptedPower=0,acceptedBrake=0,dwell=0,jamTicks=0,unintended=null;
   let resume=false, armedReturn=false, farDwell=0, dir=1, handshake=null;
   for(let tick=0;tick<1100;tick++){
    const before=a.sample(),s=before.x-X,support=a.support(),v=a.body.linvel(),om=a.body.angvel();
    const sp=Math.hypot(v.x,v.y,v.z),h=Math.hypot(v.x,v.z),ang=Math.hypot(om.x,om.y,om.z);
    const gg=gear.read(),pp=power.read(),bb=brake.read();
    const actual={gearPosition:gg.position,gearDetent:gg.seat.some(Boolean),turnoutPosition:0,turnoutDetent:true};
    // Safe demonstrator input: one manual release/pedal on reaching a
    // measurable full-speed condition. No UI or occupant state is represented.
    if(requestedAt===null&&v.x>=1.35){manual=true;requestedAt=tick;}
    // One authored bench input only: after ordinary service stopping, request
    // release; power remains withheld until both real shaft readbacks agree.
    if(!jam&&manual&&dwell>=12&&acceptedBrake>=3){manual=false;resume=true;}
    const jamContact=brake.blockage();
    jamTicks=jamContact?jamTicks+1:0;
    // Deliberate obstruction-signal injection after a real jam. This tests
    // independent fail-safe braking; it is not a physical detector claim.
    if(jam&&jamTicks>=4)emergency=true;
    const ctl=sim.physicalFeedback({schema:"windstars.m01.feedback.v1",tick,edgeId:"m01p-flat-proxy",dir,s,speed:Math.abs(v.x),stopped:Math.abs(v.x)<=.001,fault:emergency?"obstruction":null},
     {tick,s,velocityMps:v.x,horizontalSpeedMps:h,angularSpeedRadS:ang,supported:support>=2,detentSource:"measured-native-commissioning",actual,
     ...(handshake?.direction===-1?{request:"return-to-start",handshake}:{})});
    const grant=ctl.schema==="windstars.m01.command.v3"?{tick:ctl.ackTick,direction:ctl.direction,turnout:ctl.turnout,moveGrantM:ctl.moveGrantM,targetSpeedMps:ctl.targetSpeedMps,stopReason:ctl.stopReason}:null;
    farDwell=ctl.phase==="outbound"&&resume&&Math.abs(s-7.5)<=.05&&sp<=.001&&ang<=.001&&support>=2?farDwell+1:0;
    if(farDwell>=12&&!armedReturn){armedReturn=true;gate.request({source:"auto",direction:-1,turnout:"main"});}
    const g=gate.step({tick,s,velocityMps:v.x<0?-sp:sp,actual,grant,emergency});
    handshake=g.handshake;
    acceptedPower=pp.seat[1]?acceptedPower+1:0;acceptedBrake=bb.seat[1]?acceptedBrake+1:0;
    gear.stepTo(g.target.gearPosition,gg,!g.fault);
    power.stepTo(manual?1:-1,pp,!emergency&&!g.fault);
    brake.stepTo(manual?-1:1,bb,!emergency&&!g.fault);
    let net=0,mode="hold",engagement=0;
    const braking=(amount)=>-Math.sign(v.x)*Math.min(amount,Math.abs(v.x)/step);
    if(emergency||g.fault){net=braking(spec.emergencyBrake);mode="bypass-emergency";}
    else if(ctl.stopReason||!grant||grant.tick!==tick){
     // Authorised safety brake bypass is unaffected by the manual brake shaft.
     net=braking(ctl.brakeMps2||spec.emergencyBrake);mode="bypass-controller-braking";
    }else if(manual){
     if(acceptedBrake>=3){net=braking(spec.serviceBrake);mode="manual-detented-service";engagement=1;}
     else{
      // Travel physically measured from live shaft quaternion, with 2%
      // fixed deadband. Never mint a seat from analog travel.
      const frac=Math.max(0,Math.min(1,(angle-bb.theta)/(2*angle)));
      engagement=Math.max(0,Math.min(1,(frac-.02)/.98));
      const roll=(108+34*Math.abs(v.x))/a.body.mass();
      const limit=spec.serviceBrake*.85;
      const service=roll+(Math.max(0,limit-roll))*engagement;
      net=braking(service);
      mode=engagement>0?"manual-measured-progressive":"manual-wait-no-traction";
     }
    }else if(g.permit&&acceptedPower>=3&&bb.seat[0]&&grant.direction===g.motorDirection){
     const along=grant.direction*v.x;
     net=along>grant.targetSpeedMps?braking(spec.serviceBrake):grant.direction*Math.min(spec.accel,Math.max(0,(grant.targetSpeedMps-along)/step));mode="signed-measured-power";
    }
    a.advance(net);
    const after=a.sample(),delta=after.x-before.x;
    if(ctl.phase==="transition"){
     if(grant.moveGrantM!==0||grant.targetSpeedMps!==0||Math.abs(delta)>.000001)unintended??="transition-not-still";
     dir=-1;
    }
    if(!emergency&&grant&&(!g.fault)&&Math.abs(delta)>grant.moveGrantM+.000001)unintended??="authority-overrun";
    if(after.x-X>7.55||after.x-X<2.5)unintended??="hard-end";
    if(mode==="signed-measured-power"&&(acceptedPower<3||manual||emergency||!g.permit||!bb.seat[0]))unintended??="early-power";
    if(mode==="manual-detented-service"&&acceptedBrake<3)unintended??="phantom-brake";
    dwell=manual&&sp<=.001&&ang<=.001&&support>=2?dwell+1:0;
    rows.push({tick,s,sAfter:after.x-X,vx:v.x,vz:v.z,speed:sp,angular:ang,support,gear:gg,power:pp,brake:bb,manual,requestedAt,emergency,mode,net,
      acceptedPower,acceptedBrake,engagement,jamContact,grant,gFault:g.fault,delta,dwell,unintended,resume,phase:ctl.phase,farDwell,gearTruth:gg.seat,returnedRest:ctl.settledTicks});
    if(ctl.phase==="returned"||jam&&emergency&&dwell>=12)break;
   }
   if(visible){
    gear.read();power.read();brake.read();
    camera.position.set(X+2.1,Y+2.25,Z+4.2);camera.lookAt(X+4.47,Y+.57,Z+.62);camera.updateMatrixWorld();renderer.render(scene,camera);renderer.getContext().finish();
   }
   const final=a.sample();a.w.free();return {jam,rows,final,unintended};
  }
  const nominal=trial(false,true),jammed=trial(true,false);
  return {dt:step,calibration,nominal,jammed,hostUnchanged:JSON.stringify([localStorage,sessionStorage,p.toArray(),phys.carriers.length])===old};
 },{cfg:auth.config,calibration});
 result.g07SHA=g07SHA;result.controllerPin=auth.provenance;
 const img=join(out,"m01m-three-shaft-roundtrip-webgl.png");await page.screenshot({path:img,timeout:90000});
 result.imageSHA=createHash("sha256").update(readFileSync(img)).digest("hex");
 writeFileSync(join(out,"m01m-three-shaft-roundtrip.json"),JSON.stringify(result)+"\n");
 assert(result.hostUnchanged);
}, {viewport:{width:1136,height:540},deviceScaleFactor:1,isMobile:false,hasTouch:false});
