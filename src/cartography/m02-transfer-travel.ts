import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import {createRailCart,type RailProbe} from "./rail-cart";
import type {RailLine,RailVec} from "./rail-line";
import {railFrame,railHeadTopM} from "./rail-volume";
import type {BerthPose,ExchangeRole,Side} from "./m02-transfer-dispatch";
import type {buildTransferSite} from "../../studio/forge/m02-transfer-site";
import {transferVehicleProfiles,type mountIsolatedTransfer} from "./m02-transfer-native-fixture";
type Site=ReturnType<typeof buildTransferSite>;
type Native=ReturnType<typeof mountIsolatedTransfer>;
type Lane=RailLine["routes"]["main"];
type Pose=ReturnType<Lane["at"]>;
const V=T.Vector3;
const demand=(c:unknown,msg:string)=>{if(!c)throw Error("M02 transfer move: "+msg)};
const signOf=(n:number)=>n>=0?1:-1;
const mirror=(p:Pose):Pose=>({...p,tangent:p.tangent.map(x=>-x) as unknown as RailVec,bankRad:-p.bankRad});
type Span={lane:Lane;from:number;to:number};
/** The whole body follows the installed curve even before/after the consist pivot
 * enters it. A new itinerary is installed only at the same proved, zero-speed
 * berth. It neither replaces the cart nor re-initialises its signed integrator. */
function itinerary(site:Site, from:BerthPose, to:BerthPose){
 const {lead,common,surface,store,mineStore}=site.lanes;
 const L=site.old,l=lead.lane,p=common.lane,a=surface.lane,b=store.lane,m=mineStore.lane;
 const end=(x:Lane)=>x.lengthM;
 const ref=(lane:Lane,from:number,to:number):Span=>({lane,from,to});
 const spec=(keys:string,y:Span[])=>[keys,y] as const;
 const pairs=[
   spec("surface/platform",[ref(a,end(a),0),ref(p,end(p),0)]),
   spec("platform/passenger-store",[ref(p,end(p),0),ref(b,0,end(b))]),
   spec("mine-store/platform",[ref(m,end(m),0),ref(p,end(p),0)]),
   spec("platform/shaft",[ref(p,end(p),0),ref(l,end(l),0),ref(L,site.donorToeM,site.contract.berths.mine.find(x=>x.zone==="shaft")!.sM-3.2)]),
 ];
 const direct=from.zone+"/"+to.zone,back=to.zone+"/"+from.zone;
 const match=pairs.find(q=>q[0]===direct||q[0]===back);
 if(!match)throw Error("No admitted yard route "+direct);
 const legs=(match[0]===direct?match[1]:[...match[1]].reverse().map(a=>ref(a.lane,a.to,a.from)));
 for(let i=1;i<legs.length;i++){
   const a=legs[i-1],b=legs[i],f=a.lane.at(a.to),g=b.lane.at(b.from);
   const err=new V(...f.position).distanceTo(new V(...g.position));
   demand(err<=.001&&new V(...f.tangent).dot(new V(...g.tangent))*signOf(a.to-a.from)*signOf(b.to-b.from)>.9995,"unwelded stop seam "+err);
 }
 const first=legs[0],last=legs[legs.length-1],start=signOf(first.to-first.from)*(from.sM-first.from),
   endM=legs.slice(0,-1).reduce((n,q)=>n+Math.abs(q.to-q.from),0)+signOf(last.to-last.from)*(to.sM-last.from);
 const lengthM=legs.reduce((n,q)=>n+Math.abs(q.to-q.from),0);
 demand(Number.isFinite(start+endM)&&0<=start&&start<endM&&endM<=lengthM,"same berth or invalid stationing");
 function at(s:number):Pose{
   let x=Math.max(0,Math.min(lengthM,s));
   for(const q of legs){const k=Math.abs(q.to-q.from),v=signOf(q.to-q.from);
     if(x<=k+1e-8){const f=q.lane.at(q.from+v*Math.min(k,x));return v===1?f:mirror(f);}
     x-=k;
   }
   throw Error("no projected pose");
 }
 return {at,start,endM,lengthM,id:direct};
}
type MotionEvidence={continuousSteps:number;headChecks:number;shapeChecks:number;maxStepM:number;maxRemapM:number;lastFault:string|null;totalM:number};
export function makeNativeTransferTravel(site:Site,world:R.World,physical:Native,role:ExchangeRole,berth:BerthPose){
 const v=physical.travel[role];
 const model=transferVehicleProfiles[role],layout=model.cells.map(p=>({offset:p.centerSM,L:p.lengthM,W:p.widthM,H:p.topAboveRailM-p.bottomAboveRailM,
   lo:p.bottomAboveRailM,axles:p.bogies.flatMap(b=>b.axlesM.map(a=>a+b.centerM))}));
 demand(v?.c.length===layout.length,"register both native units first");
 const source=Object.values(site.lanes).find(L=>L.run.id===berth.runId);
 const origin=(source?.lane??site.old).at(berth.sM);
 let current=berth,mapped:ReturnType<typeof itinerary>|null=null;
 let compass:RailVec=v.facing===1?origin.tangent:mirror(origin).tangent;
 let orientation:1|-1=1, offsetS=0, grant:((s:number)=>boolean)|null=null;
 let activeTo:BerthPose|null=null;
 let dockM:number|null=null;
 let dockRoll:{target:number;actor:R.Collider;revision:number;external:()=>boolean}|null=null;
 let dockTripped=false;
 const evidence:MotionEvidence={continuousSteps:0,headChecks:0,shapeChecks:0,maxStepM:0,maxRemapM:0,lastFault:null,totalM:0};
 const at=(s:number)=>mapped?mapped.at(s-offsetS):origin;
 const base=site.lanes.common.lane,vehicles=new Set(v.c.map(c=>c.handle));
 const riderIndex=role==="passenger"?1:0;
 const readSeat=(actor:R.Collider,revision:number,requireDock=false)=>role==="passenger"?
   physical.sealedCoachRider(actor,revision,requireDock):physical.sealedMineRider(actor,revision,requireDock);
 const switchRiderBody=(actor:R.Collider,revision:number,on:boolean)=>role==="passenger"?
   physical.setSealedCoachBodyKinematic(actor,revision,on):physical.setSealedMineBodyKinematic(actor,revision,on);
 const line:RailLine={id:v.role+"-transfer-lab",schema:"windstars.rail.gameplay.v1",gaugeM:1.06,maxGrade:.16,homeM:0,switchM:0,
   routes:{main:{...base,at,berthM:Number.MAX_SAFE_INTEGER,lengthM:Number.MAX_SAFE_INTEGER},siding:base}};
 const bodyAt=(part:typeof layout[number],s:number)=>{
   const raw=at(s+part.offset*orientation),f=railFrame(orientation===1?raw:mirror(raw));
   return {...f,center:f.p.clone().addScaledVector(f.u,railHeadTopM+part.lo+part.H*.5)};
 };
 const probe:RailProbe=(a,b)=>{
   const good=(s:number)=>{
     if(!grant?.(s))return "unlocked";
     // Read the real rider support before each movement probe. Own cabin
     // colliders are excluded only for this scoped proof; its full envelope,
     // including a seated torso above the side wall, is probed separately.
     const seat=dockRoll?readSeat(dockRoll.actor,dockRoll.revision):null;
     if(dockRoll&&!seat?.torsoClear)return "seat-lease-lost";
     const external=(c:R.Collider)=>!vehicles.has(c.handle)&&!c.isSensor()&&c.isEnabled()&&
       (!dockRoll||c.parent()?.handle!==v.group[riderIndex].handle)&&physical.physical.get(c.handle)?.group!=="steel";
     const body=v.group[riderIndex],bodyP=body.translation(),bodyQ=body.rotation();
     const riderLocal=seat?new V(...seat.surface).add(new V(0,.50,0)).sub(new V(bodyP.x,bodyP.y,bodyP.z))
       .applyQuaternion(new T.Quaternion(bodyQ.x,bodyQ.y,bodyQ.z,bodyQ.w).invert()):null;
     for(const [part,p] of layout.entries()){
       const f=bodyAt(p,s);
       const shape=new R.Cuboid(p.L/2+.017,p.H/2+.012,p.W/2+.022);
       const obstacle=world.intersectionWithShape(f.center,f.q,shape,undefined,undefined,undefined,undefined,external);
       evidence.shapeChecks++;
       if(obstacle)return physical.physical.get(obstacle.handle)?.id??"unknown-physical-blocker";
       if(riderLocal&&part===riderIndex&&world.intersectionWithShape(riderLocal.clone().applyQuaternion(f.q).add(f.center),
          f.q,new R.Capsule(.30,.225),undefined,undefined,undefined,undefined,external))return "rider-envelope-blocked";
       for(const axle of p.axles)for(const side of [-1,1]){
          const wheelAt=s+(p.offset+axle)*orientation;
          const r=physical.head(at(wheelAt),side);
          evidence.headChecks++;
          if(!r||r.normalY<.92||r.errorM>.024)return "unsupported-wheel";
       }
     }
     return null;
   };
   const dist=b-a,n=Math.max(1,Math.ceil(Math.abs(dist)/.18));
   for(let i=1;i<=n;i++){const why=good(a+dist*i/n);if(why){
     evidence.lastFault=why;
     return {freeM:Math.abs(dist)*(i-1)/n,blockerId:why};
   }}
   return {freeM:Math.abs(dist),blockerId:null};
 };
 const cart=createRailCart(line,probe,{fixedLane:"main",startM:0,motion:model.motion,speedLimitMps:role==="passenger"?2.4:2.2,
   requestedSpeedMps:(_s,_d,max)=>dockRoll?Math.min(max,.42):max,
   scopedStop:()=>mapped?offsetS+mapped.endM:0,endContinuous:true});
 function begin(to:BerthPose,authorise:(s:number)=>boolean){
   const q=cart.view();demand(!activeTo&&!dockRoll&&dockM===null&&q.v===0&&q.arm==="brake"&&physical.openBoardingRole===null,"dispatch tried to change a moving cart");
   const chosen=itinerary(site,current,to),p=chosen.at(chosen.start);
   const c=new V(...compass).dot(new V(...p.tangent));demand(Math.abs(c)>.9995,"car orientation change at itinerary handoff");
   offsetS=q.s-chosen.start;orientation=signOf(c);mapped=chosen;
   for(const [i,part] of layout.entries()){
     const old=v.c[i].translation(),expected=bodyAt(part,q.s).center;
     const d=expected.distanceTo(new V(old.x,old.y,old.z));
     evidence.maxRemapM=Math.max(evidence.maxRemapM,d);
     demand(d<=.002,"remap would teleport vehicle unit "+d);
   }
   activeTo=to;grant=authorise;cart.input("power");
 }
 // Isolated seated commissioning movement, never a storage move or
 // a route request. Physically remains within the existing common track
 // with every part/wheel and braking lookahead kept away from both throats.
 function beginDockRoll(actor:R.Collider,revision:number,external:()=>boolean,returning=false){
   const q=cart.view(),anchor=site.contract.berths[role].find(x=>x.zone==="platform")!;
   if(current.id!==anchor.id||activeTo||dockRoll||q.v!==0||q.arm!=="brake"||
      physical.openBoardingRole!==role||!external())return false;
   const from=dockM??anchor.sM,to=returning?anchor.sM:anchor.sM+(role==="passenger"?.42:.58);
   if(returning?dockM===null||from<=to+.02:dockM!==null)return false;
   const padding=(role==="passenger"?model.halfLongM:model.cells[0].lengthM/2)+1.25;
   if(Math.min(from,to)<padding||Math.max(from,to)>base.lengthM-padding)return false;
   const seat=readSeat(actor,revision,!returning);
   if(!seat?.torsoClear)return false;
   const sign=signOf(to-from),direction=base.at(from).tangent;
   const facing=new V(...compass).dot(new V(...direction));if(Math.abs(facing)<.9995)return false;
   const before={offsetS,orientation,mapped,grant};
   const start=padding,L=Math.abs(to-from);
   orientation=(signOf(facing)*sign) as 1|-1;offsetS=q.s-start;
   mapped={id:"private-common-dock-roll",start,endM:start+L,lengthM:2*start+L,at:(s:number)=>{
     const p=base.at(from+sign*(s-start));return sign===1?p:mirror(p);
   }};
   dockRoll={target:to,actor,revision,external};dockTripped=false;
   grant=(s)=>s>=q.s-.00001&&s<=q.s+L+.00001&&external()&&!dockTripped;
   const badRemap=layout.some((p,i)=>{
     const pose=v.c[i].translation(),expected=bodyAt(p,q.s),rot=v.c[i].rotation();
     return expected.center.distanceTo(new V(pose.x,pose.y,pose.z))>.002||
       role==="passenger"&&expected.q.angleTo(new T.Quaternion(rot.x,rot.y,rot.z,rot.w))>.005;
   });
   if(badRemap||probe(q.s,q.s+L,"main").blockerId||
        (!returning&&!switchRiderBody(actor,revision,true))||
        (returning&&v.group[riderIndex].bodyType()!==R.RigidBodyType.KinematicPositionBased)){
     ({offsetS,orientation,mapped,grant}=before);dockRoll=null;return false;
   }
   dockM=from;cart.input("power");return true;
 }
 const ZERO=1e-8;
 function step(h:number){
   if(!activeTo&&!dockRoll)return true;
   if(dockRoll&&(!dockRoll.external()||!readSeat(dockRoll.actor,dockRoll.revision)?.torsoClear)){dockTripped=true;cart.input("emergency");}
   const before=cart.view();cart.step(h);const q=cart.view();
   evidence.totalM+=Math.abs(q.s-before.s);
   for(const [i,part] of layout.entries()){
     const f=bodyAt(part,q.s),old=v.c[i].translation(),d=f.center.distanceTo(new V(old.x,old.y,old.z));
     evidence.maxStepM=Math.max(evidence.maxStepM,d);
     demand(d<=.07,"car body moved by more than a real frame "+d);
     v.group[i].setNextKinematicTranslation(f.center);v.group[i].setNextKinematicRotation(f.q);
     v.shell[i].position.copy(f.center);v.shell[i].quaternion.copy(f.q);
   }
   if(Math.abs(q.s-before.s)>ZERO)evidence.continuousSteps++;
   if(role==="passenger")physical.passengerVisual.pose(0,evidence.totalM*orientation,d=>{const v=at(q.s+d*orientation);return orientation===1?v:mirror(v);});
   const cursor=at(q.s);
   v.position=cursor.position;v.stationary=q.v===0;
   if(dockRoll&&q.v===0){
     if(dockTripped||q.blockedBy){cart.input("brake");return true;}
     if(Math.abs(q.s-(offsetS+mapped!.endM))<.0001){
       dockM=dockRoll.target;dockRoll=null;grant=null;cart.input("brake");return true;
     }
   }
   if(activeTo&&Math.abs(q.s-(offsetS+mapped!.endM))<.0001&&q.v===0){
     current=activeTo;activeTo=null;grant=null;compass=orientation===1?cursor.tangent:mirror(cursor).tangent;cart.input("brake");return true;
   }
   return false;
 }
 function finishDockRoll(actor:R.Collider,revision:number){
   const anchor=site.contract.berths[role].find(x=>x.zone==="platform")!;
   if(dockRoll||dockM!==anchor.sM||cart.view().v!==0||!switchRiderBody(actor,revision,false))return false;
   dockM=null;return true;
 }
 return {cart,begin,step,beginDockRoll,finishDockRoll,dockRollActive:()=>!!dockRoll,stop:()=>cart.input("brake"),evidence,at,point:()=>at(cart.view().s),
   role,current:()=>current,target:()=>activeTo,poseOrientation:()=>orientation};
}
