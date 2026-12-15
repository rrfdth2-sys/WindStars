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
