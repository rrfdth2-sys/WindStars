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

  const angle=.48, reach=.62, pivot=V(X+7.48,Y+.64,Z+1.38);
  function bench(jammed,visible){
   const a=rig(visible),w=a.w,axis=V(0,0,1), q0=new T.Quaternion().setFromAxisAngle(axis,angle);
   const anchor=w.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(...pivot.toArray()).setRotation(q0));
   const arm=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...pivot.toArray()).setRotation(q0).setGravityScale(0).setCanSleep(false).setCcdEnabled(true));
   const joint=w.createImpulseJoint(R.JointData.revolute(V(0,0,0),V(0,0,0),axis),anchor,arm,true);
   joint.setLimits(-angle*2,0);
   const leverTip=w.createCollider(C.ball(.05).setTranslation(0,reach,0).setMass(.45).setFriction(.25),arm);
   w.createCollider(C.cuboid(.025,reach*.5,.026).setTranslation(0,reach*.5,0).setMass(.55),arm);
   const tipAt=(theta)=>V(0,reach,0).applyAxisAngle(axis,theta).add(pivot);
   const sensors=[angle,-angle].map(theta=>{
    const c=tipAt(theta);
    return w.createCollider(C.ball(.016).setTranslation(...c.toArray()).setSensor(true));
   });
   const blockPos=tipAt(0);
   const block=jammed?w.createCollider(C.cuboid(.065,.08,.075).setTranslation(...blockPos.toArray())):null;
   const lever=new T.Group(), finishMeshes=[], mat=(color)=>new T.MeshBasicMaterial({color});
   function put(parent,geo,color,x,y,z){
    const m=new T.Mesh(geo,mat(color));m.position.set(x,y,z);parent.add(m);return m;
   }
   if(visible){
    a.group.add(lever);
    put(a.group,new T.BoxGeometry(.68,.64,.30),0x47525a,pivot.x,pivot.y-.32,pivot.z);
    put(a.group,new T.BoxGeometry(.85,.075,.42),0x856254,pivot.x,pivot.y,pivot.z);
    put(lever,new T.BoxGeometry(.053,reach,.055),0xcc9952,0,reach/2,0);
    put(lever,new T.SphereGeometry(.082,16,10),0xe64338,0,reach,0);
    for(const theta of [angle,-angle]){
     const p=tipAt(theta);finishMeshes.push(put(a.group,new T.TorusGeometry(.092,.012,12,30),0x7c8896,p.x,p.y,p.z-.06));
    }
    if(jammed)put(a.group,new T.BoxGeometry(.13,.16,.15),0xeeaf35,...blockPos.toArray());
   }
   function measured(){
    const q=arm.rotation(), p=arm.translation(),theta=2*Math.atan2(q.z,q.w);
    const detected=sensors.map(c=>w.intersectionPair(leverTip,c));
    const nearest=theta>=0?0:1;
    const e=Math.abs(theta-(nearest===0?angle:-angle));
    const ms=arm.angvel().z;
    if(visible){
     lever.position.copy(p);lever.quaternion.copy(q);
     finishMeshes.forEach((m,i)=>m.material.color.setHex(detected[i]&&e<=angle*.002&&Math.abs(ms)<=.03?0x67ecaf:0x7c8896));
    }
    return {theta,omega:ms,detected,position:[p.x,p.y,p.z],gearPosition:Math.max(-1,Math.min(1,theta/angle)),
      gearDetent:detected[nearest]&&e<=angle*.002&&Math.abs(ms)<=.03,turnoutPosition:0,turnoutDetent:true};
   }
   function touch(){
    if(!block)return 0;let n=0;w.contactPair(leverTip,block,m=>{for(let i=0;i<m.numContacts();i++)if(m.contactImpulse(i)>.00001)n++;});
    return n;
   }

   for(let i=0;i<12;i++){joint.configureMotorPosition(0,1800,90);a.advance();}
   if(!measured().gearDetent)throw Error("unconfirmed physical forward seat");
   const gate=createLeverGate({stations:[2.55,7.5],stationWindow:.05,settleTicks:12});
   const envelope={hardEndS:7.55,maxPositiveAccel:2.5,minEmergencyDecel:2.8,minServiceDecel:2.3,stopReserveM:.025};
   const sim=createSim(cfg.a,{physicalEdgeId:"m01p-flat-proxy",envelope,roundTrip:{returnHardEndS:2.50}});
   const spec=cfg.a.carts[0],rows=[];let dir=1,requested=false,dwell=0,handshake,issue=null;
   for(let tick=0;tick<800;tick++){
    const before=a.sample(),s=before.x-X,support=a.support(),v=a.body.linvel(), mr=a.body.angvel();
    const sp=Math.hypot(v.x,v.y,v.z), h=Math.hypot(v.x,v.z), ang=Math.hypot(mr.x,mr.y,mr.z);
    const actual=measured();
    const ask=!!(handshake&&handshake.direction===-1);
    const fb={schema:"windstars.m01.feedback.v1",tick,edgeId:"m01p-flat-proxy",dir,s,speed:Math.abs(v.x),stopped:Math.abs(v.x)<=.001,fault:null};
    const witness={tick,s,velocityMps:v.x,horizontalSpeedMps:h,angularSpeedRadS:ang,supported:support>=2,
      detentSource:"measured-native-commissioning",actual,...(ask?{request:"return-to-start",handshake}:{})};
    const ctl=sim.physicalFeedback(fb,witness);
    const grant=ctl.schema==="windstars.m01.command.v3"?{tick:ctl.ackTick,direction:ctl.direction,turnout:ctl.turnout,moveGrantM:ctl.moveGrantM,targetSpeedMps:ctl.targetSpeedMps,stopReason:ctl.stopReason}:null;
    dwell=(ctl.phase==="outbound"&&Math.abs(s-7.5)<=.05&&sp<=.001&&ang<=.001&&support>=2)?dwell+1:0;
    if(dwell>=12&&!requested){requested=true;gate.request({source:"auto",direction:-1,turnout:"main"});}
    const g=gate.step({tick,s,velocityMps:v.x<0?-sp:sp,actual,grant});handshake=g.handshake;
    const relative=actual.theta-angle, desired=angle*(g.target.gearPosition-1);
    const bounded=relative+Math.max(-.037,Math.min(.037,desired-relative));
    joint.configureMotorPosition(g.fault?relative:bounded,g.fault?0:1800,g.fault?0:90);
    const signed=grant?.direction??dir, along=signed*v.x;
    if(grant===null||ctl.stopReason&&!["early-braking","terminal-braking","at-station"].includes(ctl.stopReason))issue??=ctl.stopReason||"NO_SIGNED_AUTHORITY";
    if(g.fault)issue??=g.fault;
    const powered=grant&&g.permit&&grant.tick===tick&&grant.direction===g.motorDirection&&!issue;
    let net=0;
    if(powered) net=along>grant.targetSpeedMps? -signed*Math.min(spec.serviceBrake,Math.max(along,0)/step):
       signed*Math.min(spec.accel,Math.max(0,(grant.targetSpeedMps-along)/step));
    else net=-Math.sign(v.x)*Math.min(issue?spec.emergencyBrake:ctl.brakeMps2||spec.serviceBrake,Math.abs(v.x)/step);
    a.advance(net);
    const after=a.sample(), dx=after.x-before.x, traveled=dx*signed;
    if(ctl.phase==="transition"){
     if(grant.moveGrantM!==0||grant.targetSpeedMps!==0||Math.abs(dx)>.000001)issue??="TRANSITION_NOT_STILL";
     dir=-1;
    } else if(grant&&Math.abs(dx)>grant.moveGrantM+.000001)issue??="PHYSICAL_GRANT_OVERRUN";
    if(after.x-X<2.50||after.x-X>7.55)issue??="PHYSICAL_HARD_END";
    rows.push({tick,s,actual,sp,h,ang,vx:v.x,vz:v.z,stoppedAxial:fb.stopped,actualNativeRest:sp<=.001&&ang<=.001,support,requested,ask,grant,g,phase:ctl.phase,dwell,net,powered,sAfter:after.x-X,dx,traveled,issue,blockImpulseContacts:touch()});
    if(ctl.phase==="returned"&&!issue)break;
    if(issue&&sp<=.001)break;
   }
   measured();
   if(visible){
    camera.position.copy(pivot).add(V(-2.0,1.42,3.0));camera.lookAt(pivot.clone().add(V(.1,.28,0)));camera.updateMatrixWorld();
    renderer.render(scene,camera);renderer.getContext().finish();
   }
   const final=a.sample();a.w.free();
   return {rows,final,issue,transverse:a.transverse};
  }
  const nominal=bench(false,true),blocked=bench(true,false);
  function control(kind,withRail){
   const r=rig(false,false,kind==="unloaded"?0:60,scene,withRail);
   const rows=[];
   r.body.applyImpulse(V(0,0,50),true);
   for(let i=0;i<130;i++){
    r.advance(i<60?"drive":"coast");const e=r.sample();
    rows.push({tick:i,s:e.x-X,vx:e.vx,vz:e.vz,support:r.support()});
   }
   r.w.free();
   return {kind,rows,transverse:r.transverse};
  }
  const controls=calibration?[control("unloaded",true), control("no-support",false)]:[];
  return {dt:step,calibration,controls,nominal,blocked,hostUnchanged:JSON.stringify([localStorage,sessionStorage,p.toArray(),phys.carriers.length])===old};
 },{cfg:auth.config,calibration});
 result.g07SHA=g07SHA;result.controllerPin=auth.provenance;
 const img=join(out,"signed-roundtrip-webgl.png");await page.screenshot({path:img,timeout:90000});
 result.imageSHA=createHash("sha256").update(readFileSync(img)).digest("hex");
 writeFileSync(join(out,"signed-roundtrip.json"),JSON.stringify(result)+"\n");
 assert(result.hostUnchanged);
}, {viewport:{width:1136,height:540},deviceScaleFactor:1,isMobile:false,hasTouch:false});
