import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {compileLongShaft,type LongShaftPlan} from "../studio/forge/m02-long-shaft";
import catalog from "../studio/examples/m02/long-shaft-lab.json";
import {mountM02LoadedLiftDevice} from "../src/cartography/m02-loaded-lift-device";
import {railSteels} from "../src/cartography/rail-volume";
import type {LoadedLiftConfig,LoadedLiftLanding} from "../src/cartography/rail-lift";

const halfStep=1/60,Z={x:0,y:0,z:0,w:1},down=new T.Vector3(0,-1,0),square=new T.BoxGeometry(1,1,1);
const v=(x:number,y:number,z:number):[number,number,number]=>[x,y,z];
export const scenarios=catalog.profiles.map(source=>Object.freeze({...catalog.base,...source}));
export const profiles=scenarios.map(compileLongShaft);
export function dimensions(plan:LongShaftPlan){
 const c:LoadedLiftConfig={id:plan.id,measuredRiseM:plan.riseM,deckLengthM:plan.deckLengthM,deckWidthM:plan.deckWidthM,
  sweptHeadroomM:2.8,maxSpeedMps:1.2,accelerationMps2:.65,emergencyDecelMps2:1.05};
 const x=plan.deckLengthM/2;
 const g={center:v(0,plan.lowerY,0),forward:v(1,0,0),
  low:{position:v(-x,plan.lowerY,0),tangent:v(1,0,0),gaugeM:1.06},
  high:{position:v(x,plan.lowerY+plan.riseM,0),tangent:v(1,0,0),gaugeM:1.06}};
 return {c,g};
}
/** Native single-integrator loaded lift in a disposable shaft, not a new game
 * driver, real terrain placement, network edge, real vehicle load test or APK. */
export function mountShaftFixture(scene:T.Group,world:R.World,plan:LongShaftPlan){
 world.timestep=halfStep;
 const {c,g}=dimensions(plan),device=mountM02LoadedLiftDevice(scene,world,c,g,plan);
 const tint=new Map<number,T.MeshLambertMaterial>();
 const names=new Map<number,string>();
 const material=(rgb:number)=>{
  if(!tint.has(rgb))tint.set(rgb,new T.MeshLambertMaterial({color:rgb}));
  return tint.get(rgb)!;
 };
 function part(group:T.Group,name:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,color:number){
   const graphic=new T.Mesh(square,material(color));graphic.name=name;graphic.position.set(x,y,z);graphic.scale.set(sx,sy,sz);
   group.add(graphic);
   const c=world.createCollider(R.ColliderDesc.cuboid(sx/2,sy/2,sz/2).setTranslation(x,y,z));
   names.set(c.handle,name);return c;
 }
 function group(id:string){const h=new T.Group();h.name=id;scene.add(h);return h;}
 type Resource={group:T.Group;pieces:R.Collider[]};
 const release=(r:Resource)=>{scene.remove(r.group);for(const x of r.pieces){names.delete(x.handle);if(x.isValid())world.removeCollider(x,false);}};
 // Concrete sill under all four steel plinths. The top overlaps the pads by
 // 15 mm and sits 210 mm below the loaded moving deck/sill envelope.
 const base=group(plan.id+".foundation");
 const footing=part(base,base.name,0,plan.lowerY-.83,0,6.3,.61,4.25,0x67645d);
 const footingTopM=footing.translation().y+.305;
 const bays=new Map<number,Resource>(),ports=new Map<number,Resource&{heads:R.Collider[]}>();
 let regionalLoads=0,regionalUnloads=0,maxBays=0,visionValid=true,peakPieces=0;
 const bayEvents:{tick:number;bay:number;selected:readonly number[]}[]=[];
 let tick=0,currentBay=-1;
 let unavailablePort:number|null=null,power=true;
 function bayFor(height:number){
  const i=plan.sections.findIndex(x=>height<x.highM-1e-7);return i<0?plan.sections.length-1:i;
 }
 function loadBay(i:number){
  const {id,lowM,highM}=plan.sections[i],y=plan.lowerY+lowM,d=highM-lowM,h=group(id);
  // Noncritical adjacent rock/catwalk chunks; the bearing members and moving
  // fixtures are always resident. Removing a chunk never drops physical guides.
  const collision=[part(h,id+".north",0,y+d/2,3.2,8,d,.32,i%2?0x596067:0x637178),
   part(h,id+".south",0,y+d/2,-3.2,8,d,.32,i%2?0x545d63:0x59676c),
   part(h,id+".band",0,y+.12,3.0,8,.21,.16,0x78877e)];
  bays.set(i,{group:h,pieces:collision});regionalLoads++;
 }
 function loadPort(i:number){
  const sign=i===0?-1:1,p=plan.landingIds[i],y=plan.landingYs[i],h=group(p),r=plan.deckLengthM/2,len=4.8;
  const x=sign*(r+len/2),heads:R.Collider[]=[];
  const component=(id:string,xx:number,yy:number,zz:number,sx:number,sy:number,sz:number,color:number)=>
    part(h,p+"."+id,xx,yy,zz,sx,sy,sz,color);
  const pieces=[component("bed",x+sign*.04,y-.115,0,len-.08,.23,2.14,0x684e3b),
   component("walk-stone",x+sign*.09,y-.145,1.36,len-.18,.29,.60,0x8f8772),
   component("foundation",x+sign*.15,y-.69,0,len-.30,1.10,2.40,0x676561)];
  for(const z of [-.53,.53])for(const [j,s] of railSteels.entries()){
   const running=Math.abs(s.height-.032)<1e-6,setback=running?0:.05;
   const h=component("steel."+z+"."+j,x+sign*setback/2,y+s.y,z,len-setback,s.height,s.width,s.color);
   if(running)heads.push(h);
   pieces.push(h);
  }
  ports.set(i,{group:h,pieces,heads});
 }
 function stream(currentHeight:number){
  const i=bayFor(currentHeight),expected=[i-1,i,i+1].filter(x=>x>=0&&x<plan.sections.length);
  let dirty=false;
  if(i!==currentBay){bayEvents.push({tick,bay:i,selected:expected});currentBay=i;}
  for(const [id,r] of bays)if(!expected.includes(id)){
   release(r);bays.delete(id);regionalUnloads++;dirty=true;
  }
  for(const n of expected)if(!bays.has(n)){loadBay(n);dirty=true;}
  for(const n of [0,1]){
   if(n===unavailablePort){
    const r=ports.get(n);if(r){release(r);ports.delete(n);dirty=true;}
   }else if(!ports.has(n)){loadPort(n);dirty=true;}
  }
  if(dirty)world.updateSceneQueries();
  maxBays=Math.max(maxBays,bays.size);
  peakPieces=Math.max(peakPieces,world.colliders.len());
  visionValid&&=expected.every(n=>{
    const r=bays.get(n);
    return r?.group.parent===scene&&r.pieces.every(p=>p.isValid()&&p.isEnabled());
  });
 }
 function portRead(){
  return [0,1].map(i=>{
   const r=ports.get(i),p=plan.landingYs[i],x=plan.deckLengthM/2*(i===0?-1:1),d=i===0?-.09:.09;
   return !!r&&r.group.parent===scene&&r.heads.length===2&&[-.53,.53].every(z=>{
    const hit=world.castRay(new R.Ray({x:x+d,y:p+.32,z},down),.15,true,
     undefined,undefined,undefined,undefined,c=>r.heads.some(h=>h.handle===c.handle&&h.isValid()&&h.isEnabled()));
    return !!hit&&Math.abs(hit.timeOfImpact-.114)<.003;
   });
  }) as [boolean,boolean];
 }
 function gap(side:LoadedLiftLanding){
  const i=side==="low"?0:1,r=ports.get(i),sign=i===0?-1:1;
  return device.railEnds(side).map(([x,y,z])=>{
   const f=r?.heads.find(c=>c.isValid()&&c.isEnabled()&&Math.abs(c.translation().z-z)<.002)?.translation();
   return f?Math.hypot(f.x-sign*2.4-x,f.y+.016-y,f.z-z):null;
  });
 }
 function dockFoot(side:LoadedLiftLanding){
  const i=side==="low"?0:1,p=ports.get(i),x=(i===0?-1:1)*(plan.deckLengthM/2+2.6),y=plan.landingYs[i],z=1.36;
  if(!p)return null;
  const hit=world.castRay(new R.Ray({x,y:y+.5,z},down),.75,true,
   undefined,undefined,undefined,undefined,c=>c.handle===p.pieces[1].handle&&c.isValid()&&c.isEnabled());
  if(!hit||Math.abs(hit.timeOfImpact-.5)>.003)return null;
  if(world.intersectionWithShape({x,y:y+.90,z},Z,new R.Capsule(.53,.28),undefined,undefined,
     undefined,undefined,c=>c.isValid()&&c.isEnabled()&&!c.isSensor()))return null;
  return v(x,y+.5-hit.timeOfImpact,z);
 }
 // Full physical sweep before an actual rider/wagon is seated; independent
 // host obstacles (including a fixture beyond 64m) are already in the scene.
 stream(0);
 const report=device.auditExternalStroke(),structures=device.labSupportSurvey(),assembly=device.assembly();
 const preflightPassed=!report.hits.length&&structures.positive&&assembly.sliding.every(z=>z>=-.001)&&
   assembly.contacts.every(p=>p.overlapM>=-.001)&&assembly.ropes.every(p=>
     Object.entries(p).every(([k,n])=>k==="grooveGapM"?Math.abs(n)<.005:Math.abs(n)<.001));
 const audit={positive:preflightPassed&&footing.isEnabled()&&
   Math.abs(footingTopM-(plan.lowerY-.525))<.001,...report,
   names:report.hits.map(a=>names.get(Number(a.at(-2)))??"external"),structures,assembly,
   supportFooting:{topM:footingTopM,plinthBearingOverlapM:footingTopM-(plan.lowerY-.54)}};
 const wagon=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,plan.lowerY+.72,0));
 const wagonShell=world.createCollider(R.ColliderDesc.cuboid(1.2,.32,.62),wagon);
 const person=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(-.21,plan.lowerY+1.49,0));
 const rider=world.createCollider(R.ColliderDesc.capsule(.56,.3),person);
 const cartId=plan.id+".cart",body=group(cartId);
 const shell=new T.Mesh(square,material(0xb78347));shell.scale.set(2.4,.64,1.24);body.add(shell);
 const head=new T.Mesh(square,material(0xffe3a1));head.position.set(1.21,.10,0);head.scale.set(.07,.18,.23);body.add(head);
 for(const xx of [-.78,.78])for(const zz of [-.53,.53]){
  const wheel=new T.Mesh(new T.CylinderGeometry(.16,.16,.10,12),material(0x394045));
  wheel.rotation.x=Math.PI/2;wheel.position.set(xx,-.356,zz);body.add(wheel);
 }
 const passenger=new T.Mesh(square,material(0xdedbbe));passenger.scale.set(.41,1,.38);scene.add(passenger);
 const semantic=()=>ports.size===2&&portRead().every(x=>x===true);
 let maxDeltaM=0,maxFollowM=0,movingWithPin=0,movingWithOpenGate=0,sectionsWhileMoving=0;
 const finish:{tick:number;y:number;modelStepM:number;physicalStepM:number;pinM:number}[]=[];
 const dock:{tick:number;y:number;side:LoadedLiftLanding;pin:boolean;gap:(number|null)[]}[]=[];
 const pin:{tick:number;y:number;physicalStepM:number;pinM:number}[]=[];
 let prevLanding:LoadedLiftLanding|null=null;
 world.step();
 function frame(){
  const old=device.view(),before=device.datum()[1],fp=device.fixtures();
  stream(old.y);
  const physicalPortReady=portRead();
  const x=wagon.translation(),p=person.translation();
  const d=device.datum(),carFit=Math.hypot(x.x-d[0],x.y-d[1]-.72,x.z-d[2])<.003;
  const ruler=Math.hypot(p.x-d[0]+.21,p.y-d[1]-1.49,p.z-d[2]);
  const q=device.step(halfStep,{tick:++tick,power,authority:audit.positive&&visionValid&&footing.isValid()&&footing.isEnabled(),physicalPortReady,
    cart:{id:cartId,fullyOnDeck:carFit,riderOnCart:ruler<.003,brakeHeld:true,vx:0,colliders:[wagonShell,rider]}});
  const [a,b,z]=device.datum();
  wagon.setNextKinematicTranslation({x:a,y:b+.72,z});person.setNextKinematicTranslation({x:a-.21,y:b+1.49,z});
  world.step();
  const fixtures=device.fixtures(),physicalStepM=b-before,isMoving=Math.abs(physicalStepM)>2e-7||Math.abs(q.dy)>1e-10;
  if(isMoving){
   sectionsWhileMoving++;
   if(!fixtures.allBoltsClear)movingWithPin++;
   if(fixtures.gateOpen.some(Boolean)||!fixtures.gateClosed.every(Boolean))movingWithOpenGate++;
   if(q.phase==="landing")finish.push({tick,y:b,physicalStepM,modelStepM:q.dy,pinM:Math.max(...fixtures.boltExtensionM)});
  }
  if(Math.max(...fp.boltExtensionM)<.004&&Math.max(...fixtures.boltExtensionM)>.004&&q.phase==="landing")
    pin.push({tick,y:b,physicalStepM,pinM:Math.max(...fixtures.boltExtensionM)});
  if(q.traction&&q.traction.landing!==prevLanding){
    const s=q.traction.landing;
    dock.push({tick,y:b,side:s,pin:fixtures.berthLock[s==="low"?0:1],gap:gap(s)});prevLanding=s;
  }else if(!q.traction)prevLanding=null;
  maxDeltaM=Math.max(maxDeltaM,Math.abs(physicalStepM));
  maxFollowM=Math.max(maxFollowM,Math.abs(wagon.translation().y-b-.72),Math.abs(person.translation().y-b-1.49));
  const wc=wagon.translation(),rc=person.translation();
  body.position.set(wc.x,wc.y,wc.z);passenger.position.set(rc.x,rc.y,rc.z);
  return state();
 }
 const ask=(s:LoadedLiftLanding)=>audit.positive&&footing.isValid()&&footing.isEnabled()&&
   power&&visionValid&&semantic()&&device.request(s,cartId,tick);
 function setPort(i:number|null){unavailablePort=i;stream(device.view().y);}
 function state(){
  const q=device.view(),h=device.datum()[1],f=device.fixtures();
  return {tick,phase:q.phase,y:h,localM:q.y,v:q.v,side:q.side,power,portRead:portRead(),
   traction:q.traction?.landing??null,pin:f.berthLock,closed:f.gateClosed,open:f.gateOpen,chock:f.chockLocked,
   parked:plan.landingYs[q.side==="low"?0:1]===h||Math.abs(plan.landingYs[q.side==="low"?0:1]-h)<.00002,
   bay:currentBay,loadedBays:[...bays.keys()],physicalColliders:world.colliders.len(),owners:q.owner,
   maxFollowM,maxDeltaM,movingWithPin,movingWithOpenGate};
 }
 return {plan,device,audit,stream,state,frame,ask,dockFoot,setPort,cartId,cut:()=>{power=false;},
  proof:()=>({finish,dock,pin,travelSteps:sectionsWhileMoving,bayEvents,regionalLoads,regionalUnloads,maxBays,
    peakPieces,visionValid,actual:state()})};
}
