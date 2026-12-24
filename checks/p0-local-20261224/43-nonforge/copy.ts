// One read of the real masked roster. Never mutate the running game.
// The counterfactual is solver-only and uses two disposable copies in memory.
import R from "@dimforge/rapier3d-compat";
import {source31} from "./p0-owners";

type Span=[number,number,number,number,number,number];
export function audit43(w:R.World,forge:ReadonlyMap<number,unknown>,indexed:Set<number>,seen:Set<number>,
  cold:number[],view:(s:Span,f:(id:number)=>void)=>void,valid:(b:Span)=>boolean,
  cell:(v:number)=>number,player:number[]){
 const owners:Record<string,number[]>={},extras:number[]=[],near=new Set(cold);
 for(const c of w.colliders.getAll()){
   if(forge.has(c.handle))continue;
   const o=source31(c),b=c.parent(),t=c.shapeType();
   const type=b?.isDynamic()?"dyn":b?.isKinematic()?"kin":c.isSensor()?"sensor":"fixed";
   const kind=t===R.ShapeType.Cuboid?"box":t===R.ShapeType.Cylinder?"cylinder":t===R.ShapeType.TriMesh?"mesh":"other";
   const row=owners[o+" "+type+"."+kind]??=Array(10).fill(0);
   row[0]++;if(indexed.has(c.handle))row[2]++;
   if(near.has(c.handle))row[3]++;
   if(!c.isEnabled())continue;row[1]++;
   if(indexed.has(c.handle)||b||c.isSensor()||c.activeHooks()||c.activeEvents()||
      c.contactSkin()!==0||c.activeCollisionTypes()!==R.ActiveCollisionTypes.DEFAULT)continue;
   const p=c.translation();
   let r=0;
   if(t===R.ShapeType.Cuboid){const a=c.halfExtents();r=Math.hypot(a.x,a.y,a.z)+.1}
   else if(t===R.ShapeType.Cylinder)r=Math.hypot(c.radius(),c.halfHeight())+.1;
   if(!(r>.1&&r<=12))continue;
   const ext:Span=[cell(p.x-r),cell(p.y-r),cell(p.z-r),cell(p.x+r),cell(p.y+r),cell(p.z+r)];
   if(!valid(ext))continue;row[4]++;
   const lower=Math.max(0,Math.hypot(p.x-player[0],p.y-player[1],p.z-player[2])-r);
   if(lower>48)row[5]++;
   let hit=false;
   view(ext,key=>{if(seen.has(key))hit=true});
   if(hit){row[6]++;continue}
   row[7]++;
   if(lower>48)row[8]++;
   // No rail authoring, stops, traffic or unclassified colliders. The ordinary
   // source tags below are attached at high-level physics.box/disc call sites.
   if(/^(?:valley|galleries|caverns|props|roads|scenery|starCourt|terrace|timber|stone|expedition|spring)@\d+\/(?:disc|box)$/.test(o)){
      extras.push(c.handle);row[9]++;
   }
 }
 const info={owners,columns:["all","on","indexed","masked","newBound","newBoundBeyond48","insideAnySweep","outsideAllSweeps","outsideBeyond48","copyOnly"],sweptCells:seen.size,player,originalCold:cold.length,extra:extras.length};
 if(extras.length<128)return {...info,copy:null};
 const state=w.serializationPipeline.serializeAll(w.gravity,w.integrationParameters,w.islands,w.broadPhase,
   w.narrowPhase,w.bodies,w.colliders,w.impulseJoints,w.multibodyJoints);
 const a=R.World.restoreSnapshot(state),b=R.World.restoreSnapshot(state);
 try{
   const steps=16, all=cold.concat(extras),rows:{i:number,order:string,a:number[],b:number[]}[]=[];
   const run=(v:R.World,ids:number[])=>{
    const raw=v.colliders.raw;
    const t=performance.now();for(const h of ids)raw.coSetEnabled(h,false);
    const m=performance.now();
    v.physicsPipeline.step(v.gravity,v.integrationParameters,v.islands,v.broadPhase,
     v.narrowPhase,v.bodies,v.colliders,v.impulseJoints,v.multibodyJoints,v.ccdSolver);
    const n=performance.now();for(let j=ids.length-1;j>=0;j--)raw.coSetEnabled(ids[j],true);
    return [n-m,performance.now()-t]
   };
   if(w.colliders.len()!==a.colliders.len()||a.colliders.len()!==b.colliders.len()||w.timestep!==a.timestep||a.timestep!==b.timestep||
      !extras.every(h=>a.getCollider(h).isEnabled()&&b.getCollider(h).isEnabled()))throw Error("bad native copy");
   for(let i=-4;i<steps;i++){
     const ab=i%2===0,first=ab?run(a,cold):run(b,all),second=ab?run(b,all):run(a,cold);
     if(i>=0)rows.push({i,order:ab?"AB":"BA",a:ab?first:second,b:ab?second:first});
   }
   let maxPositionDelta=0,checked=0;
   a.forEachRigidBody(body=>{
     if(body.isFixed())return;
     const x=body.translation(),y=b.getRigidBody(body.handle).translation();
     maxPositionDelta=Math.max(maxPositionDelta,Math.hypot(x.x-y.x,x.y-y.y,x.z-y.z));checked++;
   });
   return {...info,copy:{scope:"Detached same-state solver pair; no further controls, no rendering, no live candidate, no FPS",stepSeconds:a.timestep,
     order:"alternating, 4 warm pairs, [native ms, native plus both mask writes ms]",checked,maxPositionDelta,rows}};
 }finally{a.free();b.free()}
}
