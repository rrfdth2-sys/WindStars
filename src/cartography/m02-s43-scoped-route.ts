/**
 * Route-local switch adapter. It observes one existing RailCart and a native
 * turnout; it owns no velocity, save data, mesh visibility, or traffic graph.
 * Deliberately has no production importer until a real installed and rollback-
 * safe frog adapter can supply these readbacks. No lift/stock flags are reused.
 */
import type {RailLine} from "./rail-line";
import type {RailProbe} from "./rail-cart";
type Lane=RailLine["routes"]["main"];
export type S43Side="main"|"west";
export const s43GuardM=1.7;
export const s43RequestWindowM=1.0;
export const s43ClosedTestCapMps=1.15;
export type S43Observation=Readonly<{
  tick:number;vehicleId:string;cartM:number;speedMps:number;brakeHeld:boolean;
  /** Physical box intersection, not a UI request or a route flag. */
  occupied:boolean;
  /** Actual carrier and independent pin read, do not copy the last request. */
  seated:S43Side|null;locked:S43Side|null;moving:boolean;
  /** Selected rail's same-step swept support + clearance observation. */
  railProved:boolean;
}>;
type Scope={
  vehicleId:string;stock:Lane;west:Lane;joinM:number;testEndM:number;nativeReceiverOnly?:boolean;
  /** Last carrier steel in local metres, not the open-world end. */
  carrierEndM:number;observer:()=>S43Observation;nativeThrow:(side:S43Side)=>boolean;
  stockProbe:RailProbe;westProbe:RailProbe;reseatReverse?:boolean;
};
const finite=(n:number)=>typeof n==="number"&&Number.isFinite(n);
const sides=["main","west"] as const;
/** Merely distinguishes a guarded approach marker from a valid request.
 * It never changes the switch, movement bounds or brake authority. */
export function classifyS43AutomaticMarker(q:{
  joinM:number;vehicle:string;s:number;v:number;dry:boolean;blocker:string|null;
  selected:S43Side;pending:S43Side|null;authorized:boolean;observation:S43Observation;
}, beforeLeadClear:(a:number,b:number)=>boolean):"hold"|"creep"|"request" {
  const n=q.observation,lead=q.joinM-s43GuardM,distance=lead-q.s;
  if(!q.dry||q.blocker!=="s43.stop-select"||q.selected!=="main"||q.pending!==null||!q.authorized||
     !Number.isSafeInteger(n.tick)||n.tick<=0||n.vehicleId!==q.vehicle||
     !finite(distance)||!finite(q.v)||q.v<0||q.s!==n.cartM||q.v!==n.speedMps||
     n.locked!=="main"||n.seated!=="main"||!n.railProved||n.moving||n.occupied||
     distance<0)return "hold";
  if(distance<=s43RequestWindowM)return q.v===0&&n.brakeHeld?"request":"hold";
  // Do not override a farther event or a genuine obstruction. This .30m
  // sample ends before the original protected 1.70m guard, and even a full
  // creep request still passes the cart's original braking/final sweeps.
  if(distance>1.25||q.v>.30||!beforeLeadClear(q.s,q.s+.30))return "hold";
  return "creep";
}
export function makeS43ScopedRoute(s:Scope){
  if(!s.vehicleId||![s.joinM,s.testEndM,s.carrierEndM].every(finite)||s.joinM<2*s43GuardM||
    s.carrierEndM<=0||s.west.lengthM<s.testEndM-s.joinM||s.testEndM<=s.joinM+s.carrierEndM+s43GuardM||
    s.testEndM>s.stock.lengthM&&!s.nativeReceiverOnly)throw Error("S43 requires a commissioned approach and a separate closed test limit");
  const lead=s.joinM-s43GuardM,far=s.joinM+s.carrierEndM+s43GuardM;
  const base=s.stock.at(s.joinM),branch=s.west.at(0),dx=Math.hypot(...base.position.map((x,i)=>x-branch.position[i]));
  if(!(dx<=.001&&base.tangent.reduce((a,v,i)=>a+v*branch.tangent[i],0)>=.99985))
    throw Error("S43 cannot arm on mismatched rail endpoints");
  let selected:S43Side="main",pending:S43Side|null=null,owned=false,reverseApproach=false,lastTick=-1,poisonedTick=-1,view:S43Observation|null=null;
  function refresh(){
    let q:S43Observation|null=null;
    try{q=s.observer();}catch{}
    const fresh=!!q&&Number.isSafeInteger(q.tick)&&q.tick>=0&&q.tick>=lastTick&&
      q.vehicleId===s.vehicleId&&finite(q.cartM)&&finite(q.speedMps)&&
      [q.occupied,q.brakeHeld,q.moving,q.railProved].every(v=>typeof v==="boolean")&&
      (q.seated===null||sides.includes(q.seated))&&(q.locked===null||sides.includes(q.locked));
    if(!fresh||!q||q.tick===poisonedTick){view=null;return null;}
    // A caller may consume an unchanged physical frame several times, but
    // contradictory observations with the same tick are not fresh authority.
    if(view&&q.tick===lastTick&&Object.keys(q).some(k=>q![k as keyof S43Observation]!==view![k as keyof S43Observation])){
      poisonedTick=q.tick;view=null;return null;
    }
    lastTick=q.tick;view={...q};
    if(pending&&q.seated===pending&&q.locked===pending&&!q.moving&&q.railProved&&!q.occupied&&
       q.speedMps===0&&q.brakeHeld&&q.cartM<=lead){selected=pending;pending=null;}
    if(owned&&!q.occupied&&(q.cartM<lead||q.cartM>far))owned=false;
    if(!s.reseatReverse||selected!=="west"||q.occupied||q.moving||q.locked!=="west"||!q.railProved||q.speedMps>0||q.cartM<=far)
      reverseApproach=false;
    if(s.reseatReverse&&selected==="west"&&q.cartM>far&&q.speedMps===0&&q.brakeHeld&&!q.occupied&&
       q.seated==="west"&&q.locked==="west"&&q.railProved&&!q.moving)
      reverseApproach=true;
    return view;
  }
  function command(side:S43Side){
    const q=refresh();
    if(!q||!sides.includes(side)||pending||owned||q.vehicleId!==s.vehicleId||q.occupied||q.moving||
      q.speedMps!==0||!q.brakeHeld||q.cartM>lead||lead-q.cartM>s43RequestWindowM)return false;
    if(side===selected&&q.railProved&&q.seated===side&&q.locked===side)return true;
    if(!s.nativeThrow(side))return false;
    pending=side;return true;
  }
  const proven=(q:S43Observation|null)=>!!q&&!pending&&!q.moving&&q.seated===selected&&q.locked===selected&&q.railProved;
  const routeAt=(at:number)=>selected==="west"&&at>s.joinM?s.west.at(Math.min(s.testEndM,at)-s.joinM):s.stock.at(at);
  const deny=(a:number,b:number,end:number,blockerId:string)=>({
    freeM:Math.max(0,Math.min(Math.abs(b-a),Math.sign(b-a)*(end-a))),blockerId});
  const safeProbe:RailProbe=(a,b,key)=>{
    const q=refresh();
    if(!finite(a)||!finite(b)||!q)return {freeM:0,blockerId:"s43.native-observation-invalid"};
    // West is an isolated low-speed test pocket. It is not a crossing into a
    // new region. Both lookahead and final movement see the same closed end.
    if(selected==="west"&&(a>s.testEndM||b>s.testEndM))
      return deny(a,b,s.testEndM,"s43.closed-test-end");
    const touches=Math.max(a,b)>=lead&&Math.min(a,b)<=far;
    if(touches){
      if(!proven(q))return deny(a,b,b>=a?lead:far,"s43.native-pin-or-support");
      if(b<a&&selected==="west"&&!owned&&q.cartM>far&&!q.brakeHeld&&!reverseApproach)
        return {freeM:0,blockerId:"s43.test-reverse-needs-brake"};
      if(q.occupied&&!owned)return {freeM:0,blockerId:"s43.unowned-occupancy"};
      // Retain the path while occupied. Merely asking for a stopping probe
      // does not acquire ownership: use the observed car, not proposed b.
      if((q.cartM>=lead&&q.cartM<=far)||q.occupied)owned=true;
    }
    return (selected==="west"&&Math.max(a,b)>s.joinM?s.westProbe:s.stockProbe)(a,b,key);
  };
  const branchOwns=(m:number)=>selected==="west"&&m>s.joinM;
  return {
    command,routeAt,safeProbe,refresh,branchOwns,
    mayExit:(m:number)=>!branchOwns(m),
    limitFor:(m:number,ordinary:number)=>selected==="west"?Math.min(ordinary,s.testEndM):ordinary,
    speedCapFor:(ordinary:number)=>selected==="west"?Math.min(ordinary,s43ClosedTestCapMps):ordinary,
    view:()=>({selected,pending,owned,authorized:proven(view),closedTestOnly:true,
      canPublishNavigation:false,canPersist:false}),
  };
}
