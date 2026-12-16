import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {compileLongShaft} from "../studio/forge/m02-long-shaft";
import {mountM02LoadedLiftDevice} from "../src/cartography/m02-loaded-lift-device";
import {dimensions,mountShaftFixture,profiles,scenarios} from "./m02-long-shaft-fixture";

type Run=ReturnType<typeof mountShaftFixture>;
const sourceBase="99f900d5fa2cd50c52c8c1b441a4b904dd865d1c";
function check(value:unknown,name:string):asserts value {if(!value)throw Error(name);}
function rejects(fn:()=>unknown,needle:string){
 try{fn();}catch(e){if(String(e).includes(needle))return String(e);throw e;}
 throw Error("expected denial: "+needle);
}
function start(p:typeof profiles[number],barrierM?:number){
 const world=new R.World({x:0,y:-9.81,z:0}),stage=new T.Group();
 if(barrierM!==undefined)world.createCollider(R.ColliderDesc.cuboid(.52,.15,.51).setTranslation(0,p.lowerY+barrierM,0));
 const host=mountShaftFixture(stage,world,p);host.frame();return {host,world};
}
function until(q:Run,accept:(x:ReturnType<Run["state"]>)=>boolean,n=14000,canFault=false){
 let x=q.state();
 if(accept(x))return x;
 for(let i=0;i<n;i++){
  x=q.frame();if(accept(x))return x;
  if(x.phase==="fault"&&!canFault)throw Error(JSON.stringify(x));
 }
 throw Error("fixed-step timeout "+JSON.stringify(x));
}
function refusal(riseM:number){
 const p=compileLongShaft({...scenarios[0],riseM,landingYs:[scenarios[0].lowerY,scenarios[0].lowerY+riseM]});
 const d=dimensions(p),w=new R.World({x:0,y:-9.81,z:0});
 try{return {riseM,defaultDenial:rejects(()=>mountM02LoadedLiftDevice(new T.Group(),w,d.c,d.g),"outside test envelope")};}
 finally{w.free();}
}
function positive(p:typeof profiles[number]){
 const {host:a,world}=start(p);
 try{
  const s=a.audit;check(s.positive,"preflight: "+JSON.stringify({hits:s.hits,names:s.names,structures:s.structures,
   bad:s.assembly.contacts.filter(p=>p.overlapM<-.001),sliding:s.assembly.sliding,ropes:s.assembly.ropes}));
  check(a.state().traction==="low"&&a.dockFoot("low")&&a.dockFoot("high"),"real terminal feet and low permission");
  a.setPort(1);check(!a.state().portRead[1]&&!a.ask("high"),"remote port may not remain cached");
  const pu=a.frame();check(pu.traction===null&&pu.localM===0,"destination absent denies even source grant");
  a.setPort(null);check(a.frame().traction==="low"&&a.ask("high"),"fresh remounted port");
  const hi=until(a,x=>x.traction==="high");
  check(hi.phase==="dock"&&hi.pin[1]&&!hi.pin[0]&&hi.open[1]&&hi.closed[0]&&Math.abs(hi.localM-p.riseM)<.00001,"upper mechanical berth");
  const peak=a.device.assembly();check(peak.sliding.every(n=>n>=-.001)&&peak.ropes.every(r=>
    Object.entries(r).every(([k,v])=>Math.abs(v)<(k==="grooveGapM"?.005:.001))),"actual guide and rope at high");
  check(a.ask("low"),"return request permitted");
  const lo=until(a,x=>x.traction==="low");
  const e=a.proof();
  check(lo.localM===0&&lo.pin[0]&&lo.open[0],"lower mechanical berth");
  check(e.maxBays<=3&&e.regionalLoads>=p.sections.length&&e.visionValid&&
    new Set(e.bayEvents.map(x=>x.bay)).size===p.sections.length,"every resolved section, no support gaps");
  check(p.riseM<=20||e.regionalUnloads>0,"far sections really unloaded");
  check(e.finish.length===2&&e.pin.length===2&&e.finish.every((q,i)=>
    q.pinM<.004&&e.pin[i].tick>q.tick&&Math.abs(e.pin[i].physicalStepM)<1e-7),"native pins never advance on moving frame");
  check(e.actual.movingWithPin===0&&e.actual.movingWithOpenGate===0&&e.actual.maxDeltaM<=.02002&&e.actual.maxFollowM<.00003,
   "bounded rail/rider motion, closed on travel");
  check(e.dock.filter(x=>x.side==="high"||x.tick===lo.tick).every(x=>x.pin&&x.gap.every(d=>d!==null&&d>.009&&d<.012)),
   "actual mounted rail head joins within 12 mm");
  return {riseM:p.riseM,bays:p.sections.length,structures:s.structures,movingSweeps:s.physicallySwept,
   retentionAtHigh:{slidingM:peak.sliding,ropes:peak.ropes},fixedSteps:lo.tick,
   assembled:{minimumOverlapM:Math.min(...s.assembly.contacts.map(q=>q.overlapM)),supportFooting:s.supportFooting},
   terminations:[lo.y,hi.y],requestWhileRemoteUnloaded:"DENIED",
   ...e};
 }finally{world.free();}
}
function interruption(p:typeof profiles[number],cause:"power"|"remote"|"guide"){
 const {host:a,world}=start(p);
 try{
  check(a.ask("high"),"request before disruption");
  const from=until(a,x=>x.localM>p.riseM*.48&&x.v>1.1);
  const h=a.device.labSupports().find(x=>x.role==="guide"&&x.bay===Math.min(1,p.sections.length-1));
  if(cause==="power")a.cut();
  if(cause==="remote")a.setPort(1);
  if(cause==="guide"){check(h,"guide found");world.removeCollider(world.getCollider(h.collider)!,false);world.updateSceneQueries();}
  const end=until(a,x=>x.phase==="fault",180);
  check(end.traction===null&&end.closed.every(Boolean)&&end.chock&&end.v===0&&
    !end.open.some(Boolean)&&!end.pin.some(Boolean),"stationary fault retains load/closed doors");
  check(!a.ask("high")&&!a.ask("low"),"no restart/release inside suspended fault");
  if(cause==="remote")a.setPort(null);
  const later=until(a,x=>x.tick>=end.tick+20,22,true);
  check(later.y===end.y&&later.traction===null,"no motion or late bypass");
  const brakingM=end.y-from.y;
  check(cause==="guide"?brakingM===0:brakingM>.2&&brakingM<from.v*from.v/(2*1.05)+.005,
    "real stop remains inside braking envelope");
  return {riseM:p.riseM,cause,brakingM,from,end,afterTwentyTicks:later.traction};
 }finally{world.free();}
}
export async function proof(){
 await R.init();
 const defaultDenials=[50,64,100].map(refusal);
 const extraStop=rejects(()=>compileLongShaft({...scenarios[0],landingYs:[-12,-2,8]}),"TWO_TERMINAL");
 const tooTall=rejects(()=>compileLongShaft({...scenarios[2],riseM:100.01}),"DIMENSIONS");
 const d=dimensions(profiles[0]),world=new R.World({x:0,y:-9.81,z:0});
 let cloneDenial:string,dimensionDenial:string;
 try{
  cloneDenial=rejects(()=>mountM02LoadedLiftDevice(new T.Group(),world,d.c,d.g,structuredClone(profiles[0])),"UNVERIFIED_LAB_PLAN");
  dimensionDenial=rejects(()=>mountM02LoadedLiftDevice(new T.Group(),world,{...d.c,deckWidthM:2.4},d.g,profiles[0]),"dimensions differ");
 }finally{world.free();}
 const blocked=start(profiles[2],82.5);
 try{
  const obstruction=blocked.host.audit;
  check(!obstruction.positive&&obstruction.hits.some(q=>q[0]==="loaded-envelope")&&
    blocked.host.state().traction===null&&!blocked.host.ask("high"),"physical >64m obstruction denies commissioning");
  return {schema:"windstars.m02.long-shaft-native.v1",sourceBase,rapier:R.version(),
   scope:"real native Rapier fixture, same semi-physical single carriage/rider, no actual map placement",
   defaultDenials,extraStop,tooTall,cloneDenial,dimensionDenial,
   remoteShaftObstruction:{aboveLowerM:82.5,hits:obstruction.hits.map(x=>[x[0],x.at(-1)]),request:"DENIED"},
   runs:profiles.map(positive),
   interruptions:profiles.flatMap(p=>[interruption(p,"power"),interruption(p,"remote")]).concat(interruption(profiles[2],"guide")),
   notRun:["single-hoist intermediate halt","real geography","Android","APK"]};
 }finally{blocked.world.free();}
}
