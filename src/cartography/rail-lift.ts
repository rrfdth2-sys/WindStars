import type {RailVec} from "./rail-line";

export type LiftPort={position:RailVec;tangent:RailVec;gaugeM:number};
export type LiftConfig={
  id:string;center:RailVec;forward:RailVec;deckLengthM?:number;widthM?:number;riseM?:number;gaugeM?:number;
  cartHalfM?:number;travelS?:number;lowConnection?:LiftPort;highConnection?:LiftPort;
};
export type LiftSample={aboard:boolean;sM:number;vMps:number;clear?:boolean};
export type LiftPhase="low"|"closing"|"canceling"|"rising"|"locking"|"opening"|"high"|"closingTop"|"lowering"|"lowLock"|"lowOpening"|"fault";
const vec=(x:number,y:number,z:number):RailVec=>[x,y,z];
const finite=(p:RailVec)=>p.length===3&&p.every(Number.isFinite);
const bound=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x));
function add(p:RailVec,n:RailVec,s:number){return vec(p[0]+n[0]*s,p[1]+n[1]*s,p[2]+n[2]*s);}
function distance(a:RailVec,b:RailVec){return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);}
const ease=(u:number)=>u*u*u*(10+u*(-15+6*u));
export const liftLimits={
  centeredM:.065,stationaryMps:.025,portGapM:.025,gaugeMismatchM:.008,tangentDot:.99985,
  gateSeconds:.46,lockSeconds:.28,fastestStepS:1/20,
};
export function makeRailLiftSpec(c:LiftConfig){
  if(!c.id||!finite(c.center)||!finite(c.forward)||Math.abs(c.forward[1])>.000001||
    Math.abs(Math.hypot(c.forward[0],c.forward[2])-1)>.00001)throw Error("rail lift needs a planar unit forward");
  const center=vec(...c.center),forward=vec(...c.forward),deckLengthM=c.deckLengthM??4.6,widthM=c.widthM??2.5,
    riseM=c.riseM??2.8,gaugeM=c.gaugeM??1.06,cartHalfM=c.cartHalfM??1.36,travelS=c.travelS??(2.4+riseM*.46);
  if(![deckLengthM,widthM,riseM,gaugeM,cartHalfM,travelS].every(Number.isFinite)||
    deckLengthM<4.2||deckLengthM>9||widthM<2.2||widthM>5||riseM<1.6||riseM>8||
    gaugeM<.60||gaugeM>widthM-.70||cartHalfM<1.2||cartHalfM+.35>=deckLengthM/2||
    travelS<Math.max(2.6,riseM*.85)||travelS>16)throw Error("rail lift dimensions out of range");
  const half=deckLengthM/2,lowPort={position:add(center,forward,-half),tangent:forward,gaugeM},
    highPort={position:add(vec(center[0],center[1]+riseM,center[2]),forward,half),tangent:forward,gaugeM};
  function verify(a:LiftPort,b:LiftPort|undefined){
    if(!b)return;
    if(!finite(b.position)||!finite(b.tangent)||!Number.isFinite(b.gaugeM)||
      distance(a.position,b.position)>liftLimits.portGapM||Math.abs(b.tangent[1])>.001||
      Math.abs(Math.hypot(...b.tangent)-1)>.00001||
      a.tangent[0]*b.tangent[0]+a.tangent[2]*b.tangent[2]<liftLimits.tangentDot||
      Math.abs(a.gaugeM-b.gaugeM)>liftLimits.gaugeMismatchM)throw Error("rail lift port misaligned");
  }
  verify(lowPort,c.lowConnection);verify(highPort,c.highConnection);
  return {id:c.id,center,forward,deckLengthM,widthM,riseM,gaugeM,cartHalfM,travelS,lowPort,highPort};
}
export type RailLiftSpec=ReturnType<typeof makeRailLiftSpec>;
export function createRailLift(c:LiftConfig){
  const spec=makeRailLiftSpec(c),half=spec.deckLengthM/2;
  let phase:LiftPhase="low",dy=0,deltaY=0,gate={rear:0,front:1},age=0,offset=0,attached=false,denied="";
  let cleared=false;
  const valid=(o:LiftSample)=>Number.isFinite(o.sM)&&Number.isFinite(o.vMps);
  const parked=(o:LiftSample)=>o.aboard&&o.clear!==false&&valid(o)&&Math.abs(o.vMps)<=liftLimits.stationaryMps&&
    Math.abs(o.sM)<=liftLimits.centeredM&&Math.abs(o.sM)+spec.cartHalfM<half-.22;
  function request(o:LiftSample){
    if(phase!=="low"){denied="LIFT_BUSY";return false;}
    if(!parked(o)){denied="VEHICLE_NOT_CENTERED";return false;}
    offset=o.sM;phase="closing";age=0;attached=true;denied="";
    return true;
  }
  function cancel(){
    if(phase!=="closing"){denied="LIFT_ALREADY_COMMITTED";return false;}
    age=0;phase="canceling";denied="";return true;
  }
  function requestReturnEmpty(){
    if(phase!=="high"||!cleared||attached){denied="LIFT_NOT_EMPTY";return false;}
    phase="closingTop";age=0;denied="";return true;
  }
  function step(dt:number,o:LiftSample){
    if(!Number.isFinite(dt)||dt<=0||dt>liftLimits.fastestStepS)throw Error("rail lift requires a fixed step");
    const prev=dy;
    if(attached&&phase!=="high"&&phase!=="fault"&&
      (!parked(o)||Math.abs(o.sM-offset)>.018)){
      denied="LIFT_OCCUPANCY_LOST";
      // Freeze at the last actual height. No snap, no gate reopening.
      phase="fault";deltaY=0;return;
    }
    if((phase==="closingTop"||phase==="lowering"||phase==="lowLock"||phase==="lowOpening")&&
      (!valid(o)||o.aboard!==false||o.clear===false)){
      phase="fault";denied="LIFT_NOT_EMPTY";deltaY=0;return;
    }
    age+=dt;
    const gateStep=dt/liftLimits.gateSeconds;
    if(phase==="closing"){
      gate.rear=bound(gate.rear+gateStep,0,1);
      if(gate.rear>=1-1e-9){gate.rear=1;phase="rising";age=0;}
    }else if(phase==="canceling"){
      gate.rear=bound(gate.rear-gateStep,0,1);
      if(gate.rear<=1e-9){gate.rear=0;phase="low";age=0;attached=false;}
    }else if(phase==="rising"){
      const t=bound(age/spec.travelS,0,1);
      dy=spec.riseM*ease(t);
      if(t>=1){phase="locking";age=0;}
    }else if(phase==="locking"&&age>=liftLimits.lockSeconds){
      if(Math.abs(dy-spec.riseM)>liftLimits.portGapM){denied="LIFT_MISALIGNED";phase="fault";}
      else{phase="opening";age=0;}
    }else if(phase==="opening"){
      gate.front=bound(gate.front-gateStep,0,1);
      if(gate.front<=1e-9){gate.front=0;phase="high";age=0;attached=false;}
    }else if(phase==="closingTop"){
      gate.front=bound(gate.front+gateStep,0,1);
      if(gate.front>=1-1e-9){gate.front=1;phase="lowering";age=0;}
    }else if(phase==="lowering"){
      const t=bound(age/spec.travelS,0,1);
      dy=spec.riseM*(1-ease(t));
      if(t>=1){phase="lowLock";age=0;}
    }else if(phase==="lowLock"&&age>=liftLimits.lockSeconds){
      if(Math.abs(dy)>liftLimits.portGapM){denied="LIFT_MISALIGNED";phase="fault";}
      else{phase="lowOpening";age=0;}
    }else if(phase==="lowOpening"){
      gate.rear=bound(gate.rear-gateStep,0,1);
      if(gate.rear<=1e-9){gate.rear=0;phase="low";age=0;cleared=false;offset=0;}
    }
    deltaY=dy-prev;
  }
  function clearAfterExit(o:LiftSample){
    if(phase!=="high"||cleared||!valid(o)||o.sM<half+spec.cartHalfM||o.vMps<0||o.aboard){
      denied="VEHICLE_NOT_CLEAR";return false;
    }
    cleared=true;denied="";return true;
  }
  return {spec,request,cancel,step,clearAfterExit,requestReturnEmpty,view(){
    const deckCenter=vec(spec.center[0],spec.center[1]+dy,spec.center[2]);
    return {phase,heightM:dy,deltaY,gate:{...gate},attached,cleared,denied,deckCenter,
      anchor:add(deckCenter,spec.forward,offset),boardOpen:phase==="low"&&gate.rear===0,
      releaseOpen:phase==="high"&&gate.front===0&&!cleared,
      lowPort:spec.lowPort,highPort:spec.highPort};
  }};
}
export type RailLiftView=ReturnType<ReturnType<typeof createRailLift>["view"]>;

// QA8 remains unchanged. The field host uses this separate custody adapter
// against live fixtures, not animated gate percentages or implied port clearance.
export type LoadedLiftLanding = "low" | "high";
export type LoadedLiftObservation = Readonly<{
 tick:number; power:boolean; authority:boolean; clear:boolean;
 gateClosed:readonly [boolean,boolean]; gateOpen:readonly [boolean,boolean];
 berthLock:readonly [boolean,boolean]; boltsClear:boolean; aligned:readonly [boolean,boolean];
 cart:null|Readonly<{id:string; fullyOnDeck:boolean; riderOnCart:boolean; brakeHeld:boolean; chockLocked:boolean; chockClear:boolean; vx:number}>;
}>;
export type LoadedLiftConfig = Readonly<{
 id:string; measuredRiseM:number; deckLengthM:number; deckWidthM:number;
 sweptHeadroomM:number; maxSpeedMps:number; accelerationMps2:number; emergencyDecelMps2:number;
}>;
export const loadedLiftEnvelope={lengthM:2.4,widthM:1.24,headroomM:2.4,endMarginM:.44,sideMarginM:.32};
type LoadedLiftPhase="dock"|"securing"|"transfer"|"emergencyBrake"|"landing"|"fault";
export function createLoadedRailLift(c:LoadedLiftConfig,start:LoadedLiftLanding="low"){
 const d=loadedLiftEnvelope;
 if((start!=="low"&&start!=="high")||!c.id||[c.measuredRiseM,c.deckLengthM,c.deckWidthM,c.sweptHeadroomM,c.maxSpeedMps,c.accelerationMps2,c.emergencyDecelMps2].some(x=>!Number.isFinite(x))||
   c.measuredRiseM<1.6||c.measuredRiseM>24||
   c.deckLengthM<d.lengthM+2*d.endMarginM||c.deckWidthM<d.widthM+2*d.sideMarginM||
   c.sweptHeadroomM<d.headroomM||c.maxSpeedMps<=0||c.maxSpeedMps>1.25||
   c.accelerationMps2<=0||c.accelerationMps2>.80||c.emergencyDecelMps2<c.accelerationMps2||c.emergencyDecelMps2>1.40)
  throw Error("M02 loaded lift measured configuration outside test envelope");
 const idx=(s:LoadedLiftLanding)=>s==="low"?0:1;
 const datum=(s:LoadedLiftLanding)=>s==="low"?0:c.measuredRiseM;
 let side=start,goal=start,phase:LoadedLiftPhase="dock",y=datum(start),v=0,dy=0;
 let lastTick=-1,owner:string|null=null,old:LoadedLiftObservation|null=null,pending=false;
 const current=(o:LoadedLiftObservation)=>o.power===true&&o.authority===true&&o.clear===true;
 const stable=(o:LoadedLiftObservation)=>!!o.cart?.id && o.cart.fullyOnDeck===true && o.cart.riderOnCart===true &&
   o.cart.brakeHeld===true && Number.isFinite(o.cart.vx)&&Math.abs(o.cart.vx)<=liftLimits.stationaryMps;
 const shutdown=()=>{phase="fault";v=0;dy=0;};
 const bothClosed=(o:LoadedLiftObservation)=>o.gateClosed[0]===true&&o.gateClosed[1]===true&&o.gateOpen[0]===false&&o.gateOpen[1]===false;
 const feedback=(v:unknown)=>Array.isArray(v)&&v.length===2&&v.every(x=>typeof x==="boolean");
 const contradictory=(o:LoadedLiftObservation)=>o.gateClosed.some((x,i)=>x===true&&o.gateOpen[i]===true)||
   (o.berthLock[0]===true&&o.berthLock[1]===true)||(o.aligned[0]===true&&o.aligned[1]===true);
 const aligned=(o:LoadedLiftObservation,s:LoadedLiftLanding)=>o.aligned[idx(s)]===true&&Math.abs(y-datum(s))<=liftLimits.portGapM;
 function permitted(s:LoadedLiftLanding,tick:number){
   return phase==="dock"&&!pending&&old&&lastTick===tick&&s===side&&current(old)&&aligned(old,s)&&
     old.berthLock[idx(s)]===true&&old.gateOpen[idx(s)]===true&&old.gateClosed[1-idx(s)]===true&&
     old.gateOpen[1-idx(s)]===false&&(!owner||old.cart?.id===owner&&old.cart.chockLocked===false&&old.cart.chockClear===true)&&v===0
     ? {landing:s,tick,liftId:c.id}:null;
 }
 function request(to:LoadedLiftLanding,cartId:string,tick:number){
   if(to!=="low"&&to!=="high")return false;
   if(!old||to===side||!permitted(side,tick)||!stable(old)||old.cart?.id!==cartId)return false;
   owner=cartId;goal=to;phase="securing";pending=true;return true;
 }
 function step(dt:number,o:LoadedLiftObservation){
   if(!Number.isFinite(dt)||dt<=0||dt>liftLimits.fastestStepS)throw Error("M02 loaded lift requires fixed game step");
   dy=0;
   if(phase==="fault")return;
   if(!o||!Number.isSafeInteger(o.tick)||o.tick<0||lastTick>=0&&o.tick!==lastTick+1||
     ![o.gateClosed,o.gateOpen,o.berthLock,o.aligned].every(feedback)||contradictory(o)){shutdown();return;}
   lastTick=o.tick;old=structuredClone(o);
   if(phase==="dock"){
     if(owner&&!o.cart){owner=null;pending=false;}
     return;
   }
   if(o.cart?.id!==owner||!stable(o)){shutdown();return;}
   if(phase==="securing"){
     if(!current(o)){shutdown();return;}
     if(bothClosed(o)&&o.cart.chockLocked===true&&o.boltsClear===true&&o.berthLock[idx(side)]===false&&aligned(o,side))phase="transfer";
     return;
   }
   if(phase==="landing"){
     if(!current(o)||!aligned(o,goal)){shutdown();return;}
     if(o.berthLock[idx(goal)]!==true){
       if(!bothClosed(o)||o.cart.chockLocked!==true)shutdown();
     }else if(o.gateOpen[idx(goal)]===true&&o.gateClosed[1-idx(goal)]===true&&o.cart.chockLocked===false&&o.cart.chockClear===true){
       side=goal;phase="dock";pending=false;
     }
     return;
   }
   // Loss of physical containment is a hard safety arrest. Loss of drive
   // permission/power with mechanical retention intact brakes continuously.
   if(!bothClosed(o)||o.cart.chockLocked!==true||o.boltsClear!==true||
      o.berthLock[idx(side)]===true||o.berthLock[idx(goal)]===true||o.clear!==true){shutdown();return;}
   const target=datum(goal),remaining=Math.abs(target-y),sign=goal==="high"?1:-1;
   if(!current(o))phase="emergencyBrake";
   const cap=phase==="transfer"?Math.min(c.maxSpeedMps,Math.sqrt(2*c.accelerationMps2*remaining)):0;
   const previousV=Math.abs(v),rate=(phase==="emergencyBrake"?c.emergencyDecelMps2:c.accelerationMps2)*dt;
   const nextV=bound(cap,Math.max(0,previousV-rate),previousV+rate);
   dy=sign*Math.min(remaining,(previousV+nextV)*.5*dt);y+=dy;v=sign*nextV;
   if(phase==="emergencyBrake"){
     if(nextV===0||Math.abs(target-y)<1e-9){phase="fault";v=0;}
   }else if(Math.abs(target-y)<1e-9){v=0;phase="landing";}
 }
 return {step,request,permitted,view:()=>{
   const physicalLock=old?.berthLock[idx(goal)]===true;
   return {phase,side,goal,y,v,dy,owner,
     berthLockCommand:phase==="dock"?side:phase==="landing"?goal:
       phase==="fault"&&old?.berthLock[idx(side)]===true&&aligned(old,side)?side:null,
     gateCommand: phase==="dock"?side:phase==="landing"&&physicalLock?goal:("closed" as const),
     chockCommand:phase==="securing"||phase==="transfer"||phase==="emergencyBrake"||phase==="fault"||
       phase==="landing"&&!(physicalLock&&old?.gateOpen[idx(goal)]===true),
     traction:permitted(side,lastTick)};
 }};
}

/** Geometry admission only. The game still requires a fresh Rapier lock,
 * support and positional observation every tick; no edge is registered here. */
export function checkLoadedLiftPortPair(c:LoadedLiftConfig,center:RailVec,forward:RailVec,low:LiftPort,high:LiftPort,highEnd:"front"|"rear"="front"){
  // A switchback returns through the same cabin end at two distinct landings.
  // The raised lower gate and the upper portal must not share headroom.
  if((highEnd!=="rear"&&highEnd!=="front")||highEnd==="rear"&&c.measuredRiseM<4.5)
    throw Error("M02 invalid or overlapping lift landing ends");
  if(!finite(center)||!finite(forward)||Math.abs(forward[1])>.001||
     Math.abs(Math.hypot(...forward)-1)>.00001||!Number.isFinite(c.measuredRiseM)||
     !Number.isFinite(c.deckLengthM))throw Error("M02 lift frame not level");
  const edge=c.deckLengthM/2;
  const out=[add(center,forward,-edge),add(vec(center[0],center[1]+c.measuredRiseM,center[2]),forward,highEnd==="rear"?-edge:edge)] as const;
  for(const [i,p] of [low,high].entries()){
    if(!p||!finite(p.position)||!finite(p.tangent)||Math.abs(p.tangent[1])>.001||
       !Number.isFinite(p.gaugeM)||Math.abs(p.gaugeM-1.06)>liftLimits.gaugeMismatchM||
       Math.abs(Math.hypot(...p.tangent)-1)>.00001||
       forward[0]*p.tangent[0]+forward[2]*p.tangent[2]<liftLimits.tangentDot||
       distance(out[i],p.position)>liftLimits.portGapM)
      throw Error("M02 lift real landing port misaligned");
  }
  return out;
}
