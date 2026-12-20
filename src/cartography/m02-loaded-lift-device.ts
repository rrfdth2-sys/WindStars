import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {mountRailLift} from "./rail-lift-view";
import {mountM02LoadedLiftMechanics} from "./m02-loaded-lift-mechanics";
import {checkLoadedLiftPortPair,createLoadedRailLift,type LoadedLiftConfig,type LoadedLiftLanding,type LoadedLiftObservation,type LiftPort,type RailLiftSpec,type RailLiftView} from "./rail-lift";
import type {RailVec} from "./rail-line";
import {longShaftRise,type LongShaftPlan} from "../../studio/forge/m02-long-shaft";

type Vehicle=NonNullable<LoadedLiftObservation["cart"]>;
type HostInput=Readonly<{
  tick:number;power:boolean;
  // A fresh keyed positive result from the current route, registration and
  // containment owner. These are never inferred from the requested command.
  authority:boolean;
  physicalPortReady:readonly [boolean,boolean];
  cart:(Omit<Vehicle,"chockLocked"|"chockClear">&Readonly<{colliders:readonly R.Collider[]}>)|null;
}>;
type Geometry=Readonly<{center:RailVec;forward:RailVec;low:LiftPort;high:LiftPort}>;
const Y=new T.Vector3(0,1,0);
const YAW=(f:RailVec)=>-Math.atan2(f[2],f[0]);

/** Installation adapter: same game scene/world and previous QA8 geometry.
 * Caller owns the sole game fixed step, cart and actor; this only updates
 * platform fixtures. It never creates a traffic edge or attaches a player. */
export function mountM02LoadedLiftDevice(scene:T.Group, world:R.World, c:LoadedLiftConfig, g:Geometry,lab?:LongShaftPlan){
 if(lab&&(longShaftRise(lab,c.measuredRiseM)!==c.measuredRiseM||lab.id!==c.id||
   lab.deckLengthM!==c.deckLengthM||lab.deckWidthM!==c.deckWidthM||lab.lowerY!==g.center[1]||
   c.sweptHeadroomM<2.80||c.maxSpeedMps>1.2||c.accelerationMps2>.65||c.emergencyDecelMps2<1.05))
   throw Error("M02 long shaft installed dimensions differ from its isolated Forge plan");
 const [p0,p1]=checkLoadedLiftPortPair(c,g.center,g.forward,g.low,g.high);
 const ctl=createLoadedRailLift(c,"low",lab), owned=new Set<number>();
 const q=new T.Quaternion().setFromAxisAngle(Y,YAW(g.forward));
 const spec:RailLiftSpec={id:c.id,center:[...g.center],forward:[...g.forward],
   riseM:c.measuredRiseM,deckLengthM:c.deckLengthM,widthM:c.deckWidthM,gaugeM:1.06,
   cartHalfM:1.2,travelS:c.measuredRiseM/c.maxSpeedMps,
   lowPort:{position:p0,tangent:[...g.forward],gaugeM:1.06},highPort:{position:p1,tangent:[...g.forward],gaugeM:1.06}};
 const floor:{c:R.Collider|null}={c:null}, steelHead:R.Collider[]=[],moving:{col:R.Collider;size:RailVec;direction:1|-1}[]=[];
 const shaftSolids:{bay:number;role:"upright"|"guide";col:R.Collider;lengthM:number;origin:T.Vector3}[]=[];
 // The inherited 2.18 m QA8 gate stops its lowest bar 2.4475 m
 // above the rail datum, inside this occupied vehicle's 2.54 m mover
 // envelope. Increase the actual hardware stroke, not a collider filter.
 const occupiedGateStroke=2.60;
 const platform=mountRailLift(scene,spec,(p,size,yaw,kind,segment)=>{
   const col=world.createCollider(R.ColliderDesc.cuboid(size[0]/2,size[1]/2,size[2]/2)
      .setTranslation(p.x,p.y,p.z).setRotation(new T.Quaternion().setFromAxisAngle(Y,yaw)));
   owned.add(col.handle);
   if(segment)shaftSolids.push({...segment,col,lengthM:size[1],origin:p.clone()});
   if(kind!=="tower")moving.push({col,size,direction:kind==="counterweight"?-1:1});
   if(kind==="rail"&&Math.abs(size[1]-.032)<1e-6)steelHead.push(col);
   if(kind==="deck"&&Math.abs(size[0]-(c.deckLengthM-.024))<.001&&Math.abs(size[1]-.163)<.001)floor.c=col;
   return col;
 },occupiedGateStroke,lab?.sections);
 const datum=():RailVec=>{
   if(!floor.c)throw Error("M02 elevator has no mounted floor collider");
   const p=floor.c.translation();return [p.x,p.y+.085,p.z];
 };
 const mechanics=mountM02LoadedLiftMechanics(scene,world,{center:g.center,forward:g.forward,riseM:c.measuredRiseM,
   deckLengthM:c.deckLengthM,deckWidthM:c.deckWidthM,gaugeM:1.06},datum,"low",lab);
 // Owned fixture handles are exclusions from the loaded external-volume
 // sweep, not collision disable switches; the draw and Rapier still share them.
 const hull=new R.Cuboid(1.20,1.195,.62);
 // Lab only: actual structural handles cannot be replaced by a positive
 // menu flag. Check the surveyed geometry once, then guard against loss or
 // translation of those exact supports every physics tick.
 const survey=lab?labSupportSurvey():null;
 const coreReady=()=>!lab||!!survey?.positive&&shaftSolids.every(({col,origin})=>{
   if(!col.isValid()||!col.isEnabled())return false;
   const p=col.translation();
   return Math.hypot(p.x-origin.x,p.y-origin.y,p.z-origin.z)<.001;
 });
 function step(dt:number,input:HostInput){
   const m=mechanics.read(),v=ctl.view(),p=datum(),car=input.cart;
   const external=(col:R.Collider)=>!owned.has(col.handle)&&!mechanics.owns(col)&&
      !car?.colliders.some(c=>c.handle===col.handle)&&col.isEnabled()&&!col.isSensor();
   const start=new T.Vector3(...p).addScaledVector(Y,1.205);
   const going=v.goal==="high"?1:-1,remain=going>0?c.measuredRiseM-v.y:v.y;
   const ahead=v.phase==="transfer"||v.phase==="emergencyBrake"?Math.min(remain,Math.abs(v.v)*.10+v.v*v.v/(2*c.emergencyDecelMps2)+.04):0;
   const blocked=!!world.intersectionWithShape(start,q,hull,undefined,undefined,undefined,undefined,external)||
      ahead>0&&!!world.castShape(start,q,new T.Vector3(0,going*ahead,0),hull,0,1,true,
        undefined,undefined,undefined,undefined,external);
   const supported=!!floor.c&&[-.78,.78].every(x=>[-.53,.53].every(z=>{
     const origin=new T.Vector3(x,.06,z).applyQuaternion(q).add(new T.Vector3(...p));
     return !!world.castRay(new R.Ray(origin,new T.Vector3(0,-1,0)),.24,true,
       undefined,undefined,undefined,undefined,c=>c.handle===floor.c!.handle);
   }));
   ctl.step(dt,{tick:input.tick,power:input.power,authority:input.authority===true&&input.physicalPortReady?.[0]===true&&input.physicalPortReady?.[1]===true,clear:!blocked&&supported&&coreReady(),
     gateClosed:m.gateClosed,gateOpen:m.gateOpen,berthLock:m.berthLock,boltsClear:m.allBoltsClear,aligned:m.aligned,
     cart:car?{id:car.id,fullyOnDeck:car.fullyOnDeck,riderOnCart:car.riderOnCart,brakeHeld:car.brakeHeld,
       chockLocked:m.chockLocked,chockClear:m.chockClear,vx:car.vx}:null});
   const state=ctl.view();
   // The controller can enter landing on the terminal integration step.
   // Its remaining dy is real deck movement, even with v already zero;
   // proximity alone must not extend the berth pin during that frame.
   mechanics.step(dt,state.dy===0&&state.v===0?state:{...state,berthLockCommand:null});
   const positive=mechanics.read();
   platform.draw({heightM:state.y,gate:{rear:positive.gateOpen[0]?0:1,front:positive.gateOpen[1]?0:1},
     boardOpen:state.traction?.landing==="low",releaseOpen:state.traction?.landing==="high"} as RailLiftView);
   return state;
 }
 const railEnds=(side:LoadedLiftLanding)=>{
   const dx=(side==="low"?-1:1)*(c.deckLengthM-.021)/2;
   return steelHead.map(rail=>{
     const m=rail.translation();
     return [m.x+g.forward[0]*dx,m.y+.016,m.z+g.forward[2]*dx] as RailVec;
   });
 };
 function auditExternalStroke(){
   if(ctl.view().phase!=="dock"||ctl.view().side!=="low"||ctl.view().y!==0)
      throw Error("Full fixture sweep is a low-parked preflight only");
   const accept=(col:R.Collider)=>!owned.has(col.handle)&&!mechanics.owns(col)&&col.isEnabled()&&!col.isSensor();
   const hits:(string|number)[][]=[];
   for(const [i,{col,size,direction}] of moving.entries()){
     const shape=new R.Cuboid(size[0]/2,size[1]/2,size[2]/2),p=col.translation(),r=col.rotation();
     const hit=world.castShape(p,r,new T.Vector3(0,direction*c.measuredRiseM,0),shape,0,1,true,
       undefined,undefined,undefined,undefined,accept);
     if(hit)hits.push(["moving-fixture",i,hit.collider.handle,hit.time_of_impact]);
   }
   const [x,y,z]=datum();
   const loaded=world.castShape(new T.Vector3(x,y+1.205,z),q,new T.Vector3(0,c.measuredRiseM,0),
      hull,0,1,true,undefined,undefined,undefined,undefined,accept);
   if(loaded)hits.push(["loaded-envelope",loaded.collider.handle,loaded.time_of_impact]);
   return {physicallySwept:moving.length+1,hits};
 }
 function labSupports(){
   return shaftSolids.map(({bay,role,col,lengthM})=>{
     if(!col.isValid())return {bay,role,collider:col.handle,enabled:false,center:null,bottomM:null,topM:null};
     const p=col.translation();
     return {bay,role,collider:col.handle,enabled:col.isEnabled(),center:[p.x,p.y,p.z] as RailVec,
       bottomM:p.y-lengthM/2,topM:p.y+lengthM/2};
   });
 }
 function labSupportSurvey(){
   const pieces=labSupports(),byMember=new Map<string,typeof pieces>();
   for(const p of pieces){
     if(!p.enabled||!p.center)continue;
     const [x,,z]=p.center,name=[p.role,x.toFixed(3),z.toFixed(3)].join(":");
     const group=byMember.get(name)??[];group.push(p);byMember.set(name,group);
   }
   const overlaps:number[]=[];
   let positive=!!lab&&byMember.size===8&&pieces.length===lab.sections.length*8;
   for(const group of byMember.values()){
     group.sort((a,b)=>a.bay-b.bay);
     if(!lab||group.length!==lab.sections.length||group.some((p,i)=>p.bay!==i)||
       group[0].bottomM!>g.center[1]-.08||group.at(-1)!.topM!<g.center[1]+c.measuredRiseM+2.5)positive=false;
     for(let i=1;i<group.length;i++){
       const n=group[i-1].topM!-group[i].bottomM!;
       if(n<.115||n>.125)positive=false;
       overlaps.push(n);
     }
   }
   return {positive,members:byMember.size,pieces:pieces.length,overlaps:overlaps.length,
     minimumLapM:overlaps.length?Math.min(...overlaps):null,maximumLapM:overlaps.length?Math.max(...overlaps):null};
 }
 return {step,railEnds,auditExternalStroke,labSupports,labSupportSurvey,request:(to:LoadedLiftLanding,cartId:string,tick:number)=>ctl.request(to,cartId,tick),
   permitted:ctl.permitted,view:ctl.view,datum,assembly:platform.assembly,fixtures:mechanics.read};
}
