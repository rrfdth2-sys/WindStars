// One conserved horizontal metre coordinate; only its dwell is transferred
// to physical vertical custody while both traction grants are closed.
import * as T from "three";
import type R from "@dimforge/rapier3d-compat";
import type {mountM02LoadedLiftDevice} from "./m02-loaded-lift-device";
import type {RailLine,RailVec} from "./rail-line";
import type {LoadedLiftLanding} from "./rail-lift";

type Lane=RailLine["routes"]["main"];

export function loadedThroughRail(o:{
 low:Lane;high:Lane;center:RailVec;deckLength:number;startM:number;finishM:number;commissionedUpperM:number;
 axis?:{forward:RailVec;cartId:string;deckId:string};
 lift:ReturnType<typeof mountM02LoadedLiftDevice>;world:R.World;
 installed:()=>readonly [boolean,boolean];canvas:HTMLCanvasElement;
}){
 // Existing meadow shaft is X aligned. Opt-in shafts must match the measured
 // entrance and exit before assigning a physical deck to any route.
 const id=o.axis?.cartId??"m02.meadow-jade.loaded.cart";
 const axis=o.axis?.forward??[1,0,0],deckId=o.axis?.deckId??"m02.lift.physical-deck";
 if(o.axis){
  const [x,y,z]=axis;
  if(!id||!deckId||!axis.every(Number.isFinite)||Math.abs(y)>1e-6||
    Math.abs(Math.hypot(x,z)-1)>1e-6)throw Error("Invalid through-rail lift axis");
  for(const [p,sign] of [[o.low.at(o.low.lengthM),-1],[o.high.at(0),1]] as const){
    const dx=p.position[0]-o.center[0]-sign*.5*o.deckLength*x;
    const dz=p.position[2]-o.center[2]-sign*.5*o.deckLength*z;
    if(!(Math.hypot(dx,dz)<.001&&Math.abs(p.tangent[1])<.001&&p.tangent[0]*x+p.tangent[2]*z>=.99985))
     throw Error("Through-rail lift axis differs from mounted port");
  }
 }
 const half=o.deckLength/2, seam=o.low.lengthM+half, out=seam+half,total=out+o.high.lengthM;
 let tick=0,active=false,eligible=false,request=false,hold=true;
 let lastSide:LoadedLiftLanding="low",movingSteps=0,movingWithPin=0;
 const permittedUpper=out+o.commissionedUpperM;
 const intake:readonly [number,number]=[o.low.lengthM-1.55,out+1.55];
 const part=(s:number)=>{
   if(s<o.low.lengthM)return o.low.at(s);
   if(s>out)return o.high.at(s-out);
   const landing=o.lift.datum();
   if(!o.axis)return {position:[o.center[0]+s-seam,landing[1],o.center[2]] as RailVec,tangent:[1,0,0] as RailVec,
     bankRad:0,edgeId:"m02.lift.physical-deck"};
   return {position:[o.center[0]+(s-seam)*axis[0],landing[1],o.center[2]+(s-seam)*axis[2]] as RailVec,
     tangent:[...axis] as RailVec,bankRad:0,edgeId:deckId};
 };
 const lane:Lane={branch:"main",edges:[],lengthM:total,berthM:out+o.finishM,at:part};
 const line:RailLine={schema:"windstars.rail.gameplay.v1",id,gaugeM:1.06,maxGrade:.16,
   homeM:o.startM,routes:{main:lane,siding:lane},switchM:total};
 function limits(lo:number,hi:number,s:number):[number,number]{
   const v=o.lift.view(),permit=o.lift.permitted(v.side,tick);
   if(active||v.phase!=="dock"&&s>=intake[0]&&s<=intake[1])return [s,s];
   if(s<seam-1e-5 || Math.abs(s-seam)<1e-5&&lastSide==="low")
     return [lo,Math.min(hi,permit&&v.side==="low"?seam:Math.max(s,intake[0]))];
   return [Math.max(lo,permit&&v.side==="high"?seam:Math.min(s,intake[1])),Math.min(hi,permittedUpper)];
 }
 function step(dt:number,q:{s:number;v:number;arm:string;position:T.Vector3;actor:T.Vector3;seat:T.Vector3;seated:boolean;body:R.Collider}){
   const before=o.lift.view(),on=Math.abs(q.s-seam)<1e-5;
   const c=o.lift.datum(),error=q.position.distanceTo(new T.Vector3(...c));
   const rider=q.actor.distanceTo(q.seat)<.055;
   // The host owns the existing collision proxy. Read it before initial
   // acquisition; render interpolation cannot revoke a moving custody lease.
   const collider=q.body.translation(),sameBody=Math.hypot(collider.x-c[0],collider.z-c[2])<.025;
   const deckFit=half-1.2>=.44&&error<.019&&sameBody;
   const physical=o.installed();
   // A nose can reach the deck before its center enters the custody pocket.
   // Notify the lift of the one known participant so the load-envelope scan
   // does not report that very wagon as an external obstruction. The cart is
   // not captured early: the separate fullyOnDeck check still requires the
   // complete centered footprint, stable rider and exact actual brake.
   const participant=Math.abs(q.s-seam)<=half+1.20&&Math.abs(q.position.y-c[1])<.10;
   const observation={tick:++tick,power:true,authority:physical.every(Boolean),
     physicalPortReady:physical,cart:participant?{id,fullyOnDeck:on&&deckFit,riderOnCart:q.seated&&rider,
       brakeHeld:q.arm==="brake"&&q.v===0,vx:q.v,colliders:[q.body]}:null};
   const next=o.lift.step(dt,observation);
   o.world.updateSceneQueries();
   const mechanics=o.lift.fixtures();
   if(Math.abs(next.dy)>1e-9){movingSteps++;if(!mechanics.allBoltsClear)movingWithPin++;}
   if(request){
     request=false;
     active=o.lift.request(next.side==="low"?"high":"low",id,tick)||active;
   }
   if(next.phase==="dock"&&before.phase!=="dock"){lastSide=next.side;active=false;hold=true;}
   const permit=!!o.lift.permitted(next.side,tick);
   eligible=permit&&on&&q.v===0&&q.arm==="brake"&&deckFit&&rider&&next.phase==="dock"&&!active;
   const blocked=active||on&&(next.phase!=="dock"||!permit);
   o.canvas.dataset.m02LiftRide=JSON.stringify({id,phase:next.phase,side:next.side,owner:next.owner,
     y:next.y,v:next.v,dy:next.dy,brake:q.arm,custody:blocked?"deck":"rail",ready:eligible,permit,
     align:mechanics.aligned,gate:mechanics.gateOpen,pins:mechanics.berthLock,
     movingSteps,movingWithPin,
     seam,ports:physical,joint:[o.low.lengthM,out],deckFit,rider,station:q.s,delta:o.lift.datum()[1]-q.position.y});
   const stationary=blocked||hold&&on;hold=false;
   return stationary;
 }
 function canStop(fromM:number,toM:number){
   const v=o.lift.view();
   if(active||v.phase!=="dock"||Math.abs(fromM-seam)<1e-4)return false;
   return fromM<seam?toM<o.low.lengthM:toM>out&&toM<=permittedUpper+1e-6;
 }
 return {line,out,seam,limits,step,canStop, available:()=>eligible,
   automaticState(s:number):"fault"|"travel"|"ready"|"wait-for-brake"|"rail" {
     const q=o.lift.view();
     if(q.phase==="fault"||!o.installed().every(Boolean))return "fault";
     if(active||q.phase!=="dock")return "travel";
     if(q.side==="low"&&Math.abs(s-seam)<1e-5)return eligible?"ready":"wait-for-brake";
     return "rail";
   },
   request:()=>{if(!eligible||active)return false;request=true;return true;},
   text:()=>{
     const p=o.lift.view();
     return p.phase==="fault"?"升降机故障 · 已锁止":active?"升降机 · 载车闭锁":eligible?
       "矿车已停稳 · 可启动升降机":"";
   }};
}
