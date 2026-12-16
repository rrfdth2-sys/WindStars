import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {compileFixedRailLane,type RailEdge,type RailLine} from "./rail-line";
import {railFrame} from "./rail-volume";
import type {RailProbe} from "./rail-cart";

type Lane=RailLine["routes"]["main"];
export type BuiltReturnRun=Readonly<{
  id:string;revision:number;geometrySha256:string;gaugeM:number;
  mode:"ISOLATED_CONSTRUCTION";edges:readonly RailEdge[];
  ends:Readonly<{start:string;end:string}>;
  limits:Readonly<{grade:number;radiusM:number;bankDeg:number}>;
}>;
export type ReturnPortPin=Readonly<{id:string;revision:number;geometrySha256:string}>;
export type ReturnFit=Readonly<{before:Lane;after:Lane;gapM:number;tangentDot:number;rollDot:number}>;
const worldUp=new T.Vector3(0,1,0),down=worldUp.clone().negate();
const bad=(help:string)=>{throw Error("M02 return seam: "+help);};
const token=(s:string)=>typeof s==="string"&&/^[a-z0-9][a-z0-9_.-]{2,95}$/.test(s);
const digest=(s:string)=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);

function checkDesc(s:BuiltReturnRun){
  if(s.mode!=="ISOLATED_CONSTRUCTION"||!token(s.id)||!digest(s.geometrySha256)||
    !Number.isSafeInteger(s.revision)||s.revision<=0||s.gaugeM!==1.06||!s.edges.length||
    !token(s.ends.start)||!token(s.ends.end)||s.ends.start===s.ends.end||
    ![s.limits.grade,s.limits.radiusM,s.limits.bankDeg].every(Number.isFinite)||
    s.limits.grade<=0||s.limits.grade>.16||s.limits.radiusM<6||s.limits.bankDeg<0||s.limits.bankDeg>9.8)
    bad("invalid or out of admitted construction bounds: "+s.id);
}
export function compileReturnFit(a:BuiltReturnRun,b:BuiltReturnRun,ports:readonly [ReturnPortPin,ReturnPortPin]):ReturnFit{
  checkDesc(a);checkDesc(b);
  if(a.id===b.id||a.ends.end===b.ends.start||a.edges.some(x=>b.edges.some(y=>x.id===y.id)))bad("reused run, port or physical edge identity");
  for(const [i,s,end] of [[0,a,a.ends.end],[1,b,b.ends.start]] as const){
    const witness=ports[i];
    if(!witness||witness.id!==end||witness.revision!==s.revision||witness.geometrySha256!==s.geometrySha256)
      bad("exact geometry revision and port pin required");
  }
  const lane=(s:BuiltReturnRun)=>compileFixedRailLane("main",s.edges,s.limits.grade,s.limits.radiusM,0,s.limits.bankDeg);
  const before=lane(a),after=lane(b);
  if(before.lengthM<.60||after.lengthM<.60)bad("not enough physical rail adjacent to port");
  const u=railFrame(before.at(before.lengthM)),v=railFrame(after.at(0));
  const gapM=u.p.distanceTo(v.p),tangentDot=u.f.dot(v.f),rollDot=u.u.dot(v.u);
  if(gapM>.001||tangentDot<.99985||rollDot<.99985)bad("physical port pose mismatch");
  return {before,after,gapM,tangentDot,rollDot};
}
type NativeRailEnds=Readonly<{before:readonly R.Collider[];after:readonly R.Collider[]}>;
/** Positive witness only in the active world after both colliders are mounted.
 * A placeholder floor, another world's colliders, stock from the other half,
 * and sensor/disabled handles cannot provide admission evidence. */
export function auditReturnRunningHeads(world:R.World,fit:ReturnFit,ends:NativeRailEnds){
  const groups=[ends.before,ends.after],present=new Set<R.Collider>(),owned=new Set<number>();
  let checks=0,missing=0,errorM=0,filledFlange=0;
  for(const group of groups)if(group.length<2)return {proved:false,checks,missing,errorM,reason:"MISSING_STEEL"};
  for(const c of groups.flat()){
    if(!c||owned.has(c.handle)||world.getCollider(c.handle)!==c||!c.isValid()||c.isSensor()||!c.isEnabled())
      return {proved:false,checks,missing,errorM,reason:"STALE_OR_FOREIGN_STEEL"};
    owned.add(c.handle);present.add(c);
  }
  for(const [i,g] of groups.entries()){
    const lane=i===0?fit.before:fit.after,list=new Set(g);
    for(const dx of [.025,.11,.25,.48])for(const side of [-.53,.53]){
      const frame=railFrame(lane.at(i===0?lane.lengthM-dx:dx));
      const point=frame.p.clone().addScaledVector(frame.right,side).addScaledVector(worldUp,.38);
      const hit=world.castRayAndGetNormal(new R.Ray(point,down),.29,true,undefined,undefined,undefined,undefined,c=>list.has(c)&&present.has(c));
      checks++;
      if(!hit||hit.normal.y<.92){missing++;continue;}
      errorM=Math.max(errorM,Math.abs(hit.timeOfImpact-.174));
      for(const offset of [-.125,.125]){
        const gap=point.clone().addScaledVector(frame.right,offset);
        if(world.castRay(new R.Ray(gap,down),.23,true,undefined,undefined,undefined,undefined,c=>list.has(c)))
          filledFlange++;
      }
    }
  }
  return {proved:missing===0&&errorM<=.024&&filledFlange===0,checks,missing,errorM,filledFlange,reason:filledFlange?"FLANGE_FILL":missing?"SUPPORT_GAP":errorM>.024?"HEAD_LEVEL":"OK"};
}
export type ReturnCrossingView=Readonly<{
  tick:number;vehicleId:string;receiverInstalled:boolean;headsProved:boolean;clearanceProved:boolean;
  lockProved:boolean;direction:1|-1;occupiedBy:string|null;
}>;
/** A fresh native read gates lookahead and movement from the same integrator.
 * Never publishes a map edge, picks a route, steps a cart, or opens a port. */
export function guardReturnProbe(input:{boundaryM:number;vehicleId:string;tick:()=>number;read:()=>ReturnCrossingView|null;forward:RailProbe}):RailProbe{
  if(!Number.isFinite(input.boundaryM)||input.boundaryM<=1.7||!token(input.vehicleId))bad("invalid guard boundary");
  return (a,b,lane)=>{
    if(!Number.isFinite(a)||!Number.isFinite(b))return {freeM:0,blockerId:"m02.return.bad-query"};
    const sign=b>=a?1:-1,front=input.boundaryM-sign*1.7;
    if((a-front)*sign<0&&(b-front)*sign<0||(a-input.boundaryM)*sign>1.7&&(b-input.boundaryM)*sign>1.7)
      return input.forward(a,b,lane);
    let q:ReturnCrossingView|null=null;
    try{q=input.read();}catch{}
    const tick=input.tick(),proved=!!q&&Number.isSafeInteger(tick)&&tick>=0&&q.tick===tick&&q.vehicleId===input.vehicleId&&
      q.direction===sign&&q.receiverInstalled===true&&q.headsProved===true&&q.clearanceProved===true&&q.lockProved===true&&
      (q.occupiedBy===null||q.occupiedBy===input.vehicleId);
    if(!proved)return {freeM:Math.max(0,Math.min(Math.abs(b-a),(front-a)*sign)),blockerId:"m02.return.uncommissioned-or-unlocked-seam"};
    return input.forward(a,b,lane);
  };
}
