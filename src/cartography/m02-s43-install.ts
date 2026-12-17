/** Isolated production mounting only. The only world step remains the native
 * host's seated physics step. No rail registry node or new player spawn. */
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import raw from "../../studio/examples/m02/creekwind-return-foothill-s43.candidate.json";
import {compileFixedRailLane,type RailEdge,type RailLine} from "./rail-line";
import {railFrame,railSteels} from "./rail-volume";
import {height} from "../land";
import {makeS43ScopedRoute,type S43Side,type S43Observation} from "./m02-s43-scoped-route";
import {mountS43Next} from "./m02-s43-next";
import type {RailProbe} from "./rail-cart";
import {createS43Carrier} from "./m02-s43-carrier";
type Lane=RailLine["routes"]["main"];
const V=T.Vector3,Q=T.Quaternion,up=new V(0,1,0),windowM=5;
type Driver={s:number;v:number;arm:string;body:R.Collider};
type Pilot={
 lane:Lane;isDry:()=>boolean;
 lap?:{ready:(q:Driver,physical:S43Observation)=>boolean;authorize:(q:Driver,physical:S43Observation)=>boolean;
       probe:(a:number,b:number)=>string|null;name:(c:R.Collider)=>string|undefined};
 read:(old:{lane:Lane;positionM:number;heads:readonly R.Collider[];cap:R.Collider},requireOldCap:boolean)
   =>{native:{proved:boolean;checks:number;errorM:number;reason:string};nearCap:boolean};
};
export const s43Requested=import.meta.env.VITE_WS_U01_G_S43==="1";
export function mountS43InG(o:{world:R.World;scene:T.Scene;stock:Lane;old:Lane;offsetM:number;vehicleId:string;canvas:HTMLCanvasElement;pilot?:Pilot}){
 const {world,pilot}=o,joinM=o.offsetM+raw.candidate.start;
 const extend=import.meta.env.VITE_WS_U01_S43_NEXT==="1",withhold=import.meta.env.VITE_WS_U01_S43_NEXT_WITHHOLD==="1";
 if(!s43Requested||raw.gaugeM!==1.06||raw.authority.authorityGrant||raw.authority.routeConnections.length)throw Error("s43 isolated geometry only");
 const stockEdge=o.old.edges.find(e=>e.id===raw.candidate.oldEdge);
 if(!stockEdge||stockEdge.s0>raw.candidate.start-1.4||stockEdge.s1<raw.candidate.start+windowM+1.4)throw Error("s43 crop not entirely inside one rail edge");
 const west=compileFixedRailLane("main",[{id:raw.stableDeviceCandidateId+".closed-test",points:raw.candidate.controls} as unknown as RailEdge],.16,6,0);
 const stockHeads:R.Collider[]=[];
 const {at,put,beam,names,carriers}=createS43Carrier({...o,branch:west,startM:raw.candidate.start,id:raw.stableDeviceCandidateId,prefix:"m02.s43."});
 for(const [name,r,a,b] of [["stock",0,stockEdge.s0-raw.candidate.start,-.004],
   ["main",0,windowM+.004,stockEdge.s1-raw.candidate.start],["west",1,windowM+.004,9.0]] as const){
   const n=Math.ceil((b-a)/.10);
   for(const side of [-1,1])for(const p of railSteels)for(let j=0;j<n;j++){
     const q=beam(at(r,a+(b-a)*j/n,p.y,side),at(r,a+(b-a)*(j+1)/n,p.y,side));
     const own=put(q,p.height,p.width,p.color,undefined,q.span,name+"."+side+"."+p.y+"."+j).c;
     if(name==="west"&&p.y>.16&&a+(b-a)*(j+1)/n>=8.5)stockHeads.push(own);
   }
 }
 const {engage}=carriers();
 // These five same measured dry sites are visible in the lab. They only
 // seat equipment and do not provide a hidden player/rail collision floor.
 const anchors=[[285.9886569,22.520606,135.2202199,.5674553],[289.1351734,22.1477445,134.8417541,.7410873],
 [292.3658643,21.762312,134.3237683,.9284384],[295.640284,21.3449,133.3997615,1.0240831],[298.7795892,20.8834494,131.7065029,1.0249118]];
 for(const [x,y,z,h] of anchors)put({p:new V(x,y-h/2,z),q:new Q(),span:1.1},h,1.1,0x746753,undefined,1.1,"dry-anchor."+x);
 // Unregistered, isolated running bay: ties are real steel/wood geometry.
 // Keep the old shared sleepers; only add supports on the branch outside
 // the existing roadbed. Low parts are founded on unchanged terrain.
 for(let d=1.2;d<9;d+=.50){
   const f=railFrame(west.at(d)),ref=railFrame(o.old.at(raw.candidate.start+d));
   const oldDepth=Math.abs(f.p.clone().sub(ref.p).dot(ref.right));
   if(oldDepth<1.35)continue;
   const outside=f.p.clone().addScaledVector(f.right,-1.04),bottom=height(outside.x,outside.z)-.025;
   const top=f.p.y+.015,h=top-bottom;
   if(h>.06)put({p:outside.clone().setY((top+bottom)/2),q:new Q(),span:.36},h,.34,0x726458,undefined,.36,"west-foot."+d);
   put({p:f.p.clone().addScaledVector(f.u,.053),q:f.q,span:.26},.09,1.7,0x745640,undefined,.26,"west-sleeper."+d);
 }
 const stop=railFrame(west.at(9.45));
 const oldStop=put({p:stop.p.clone().addScaledVector(stop.u,.51),q:stop.q,span:.14},.78,1.72,0xa96635,undefined,.14,"old-closed-stop");
 const oldMouth={lane:west,positionM:9,heads:stockHeads,cap:oldStop.c};
 const pilotLength=pilot?.lap?pilot.lane.lengthM:5.20,boundary=joinM+9;
 let activePilot=false,pilotRevoked=false,storedStop=oldStop,mouthReads={forward:0,reverse:0};
 const readPilot=(closed:boolean)=>pilot?.read({...oldMouth,cap:storedStop.c},closed);
 if(pilot)world.updateSceneQueries();
 const pilotFit=pilot?readPilot(true):null;
 if(pilot&&(!pilotFit?.native.proved||!pilotFit.nearCap||pilot.lane.lengthM<pilotLength))throw Error("S43 exact guarded receiver lost physical registration "+JSON.stringify(pilotFit));
 const pilotReceiver=pilot?{
   combined:{...west,lengthM:9+pilotLength,berthM:9+pilotLength,at:(s:number)=>s<=9?west.at(s):pilot.lane.at(s-9)},
   proof:(_n:number)=>readPilot(!activePilot)!.native,seams:[9],fit:[],steel:0,cuts:0,maxTrimRatio:0,owners:new Map<number,string>(),
 }:null;
 const receiver=pilotReceiver??(extend?mountS43Next(world,o.scene,west,stockHeads):null);
 const initial=receiver?.seams.map((_,i)=>receiver.proof(i));
 const admitted=!!(receiver&&initial?.every(p=>p.proved)&&!withhold);
 if(receiver&&!initial?.every(p=>p.proved)&&!withhold){
  o.canvas.dataset.m02S43NextHold=JSON.stringify(initial);
 }
 const front=admitted&&(!!pilot||!!import.meta.env.VITE_WS_U01_S43_FRONT);
 const route=admitted?receiver!.combined:west,testEndM=joinM+(admitted?route.lengthM-(pilot?.lap?0:1.12):8.18);
 let endBuffer=oldStop.c.handle,proofWindows=(receiver?.seams??[]).map(()=>({forward:0,reverse:0})),lastProof=initial;
 if(admitted&&!pilot?.lap){
   const dst=railFrame(route.at(route.lengthM-.17));
   endBuffer=put({p:dst.p.clone().addScaledVector(dst.u,.51),q:dst.q,span:.14},.78,1.72,0xa96635,undefined,.14,"new-closed-stop").c.handle;
   // Lift precisely the old removable construction stop only after new
   // native receiver and outer buffer both exist. A withheld/malformed
   // receiver leaves the original solid piece exactly where it was.
   if(!pilot){world.removeCollider(oldStop.c,false);oldStop.mesh.removeFromParent();world.updateSceneQueries();}
 }
 const native=engage(),{rows,observe,nativeThrow}=native;
 let armed=false;
 let probe:RailProbe=()=>({freeM:0,blockerId:"s43.unbound"});
 const choice=makeS43ScopedRoute({vehicleId:o.vehicleId,stock:o.stock,west:route,joinM,testEndM,carrierEndM:windowM,observer:observe,reseatReverse:admitted,nativeReceiverOnly:front,
   nativeThrow,
   stockProbe:(a,b,k)=>probe(a,b,k),westProbe:(a,b,k)=>{
     const sign=b>=a?1:-1;
     if(pilot&&Math.max(a,b)>=boundary-1.7){
       const q=observe();
       if(pilotRevoked||!pilot.isDry()||!activePilot||q.locked!=="west"||q.moving||!q.railProved)
         return {freeM:0,blockerId:"s43.pilot-dry-lock-withheld"};
       const have=pilot.lap?.probe(a,b);
       if(have)return {freeM:0,blockerId:have};
       if(Math.max(a,b)>=boundary&&Math.min(a,b)<=boundary)
         mouthReads[sign===1?"forward":"reverse"]++;
     }
     if(admitted)for(const [i,local] of receiver!.seams.entries()){
       const seam=joinM+local;
       if(Math.max(a,b)<seam-1.7||Math.min(a,b)>seam+1.7)continue;
       const observed=receiver!.proof(i);
       lastProof![i]=observed;
       if(sign===1)proofWindows[i].forward++;else proofWindows[i].reverse++;
       if(!observed.proved)return {freeM:Math.max(0,Math.min(Math.abs(b-a),(seam-sign*1.7-a)*sign)),blockerId:"s43.new-seam-unsafe"};
     }
     return probe(a,b,k);
   }});
 function update(dt:number,next:Driver){
   const q=next;
   native.update(dt,next);
   const read=choice.refresh();
   if(pilot){
     if(!activePilot&&pilot.isDry()&&read?.locked==="west"&&read.seated==="west"&&read.railProved&&!read.moving&&
        !read.occupied&&read.speedMps===0&&read.brakeHeld&&q.s<=joinM-1.7&&choice.view().authorized){
       const check=readPilot(true);
       const granted=!!check?.native.proved&&check.nearCap&&
         (pilot.lap?pilot.lap.ready(q,read)&&pilot.lap.authorize(q,read):!!world.getCollider(endBuffer)?.isEnabled());
       if(granted){
        world.removeCollider(storedStop.c,false);storedStop.mesh.removeFromParent();world.updateSceneQueries();activePilot=true;
       }
     }else if(activePilot&&(!pilot.isDry()||read?.locked!=="west")){
       if(pilot.lap)pilotRevoked=true;
       if(q.s<boundary-2.0&&!read?.occupied){
       storedStop=put({p:stop.p.clone().addScaledVector(stop.u,.51),q:stop.q,span:.14},.78,1.72,0xa96635,undefined,.14,"old-closed-stop");
       world.updateSceneQueries();activePilot=false;
       }
     }
     o.canvas.dataset.m02S43Pilot=JSON.stringify({active:activePilot,dry:pilot.isDry(),boundary,counts:mouthReads,lock:read?.locked,
       public:false,pose:route.at(Math.max(0,q.s-joinM)).position,revoked:pilotRevoked,oldCap:storedStop.c.isValid(),newCap:world.getCollider(endBuffer)?.isEnabled()===true});
   }
   if(extend||pilot)o.canvas.dataset.m02S43Next=JSON.stringify({admitted,withhold,proof:lastProof,windows:proofWindows,
     lengthM:receiver?.combined.lengthM,constructionEndM:testEndM,joinsLocalM:receiver?.seams,fit:receiver?.fit,steel:receiver?.steel,
     cuts:receiver?.cuts,trimRatio:receiver?.maxTrimRatio,oldStopRetained:pilot?!activePilot:!admitted,externalPort:"CLOSED"});
   o.canvas.dataset.m02S43=JSON.stringify({s:q.s,v:q.v,joinM,testEndM,stage:native.stage,read,armed,selector:choice.view(),steel:rows.length,closed:true});
 }
 return {cutEdge:stockEdge.id,choice,update,joinM,
   observeClosedWestMouth:()=>({lane:west,positionM:9,heads:stockHeads as readonly R.Collider[],reading:observe(),cap:oldStop.c}),testEndM,endBuffer,extended:admitted,front,obstacleName:(c:R.Collider)=>names.get(c.handle)??receiver?.owners.get(c.handle)??pilot?.lap?.name(c),
   canRetreat:(atM:number)=>admitted&&atM>=testEndM-.90&&atM<=testEndM&&choice.view().selected==="west"&&
     choice.view().authorized&&probe(atM,atM-.40,"main").blockerId===null,
   select(side:S43Side){if(pilot&&side==="west"&&(!pilot.isDry()||pilotRevoked))return false;const ok=choice.command(side);if(ok)armed=true;return ok;},
   bind(p:RailProbe){probe=p;},
   lap:!!pilot?.lap,
   automaticState:()=>({read:observe(),route:choice.view(),active:activePilot,revoked:pilotRevoked,stage:native.stage,goal:native.goal===1?"west" as const:"main" as const}),
   ask(a:number,b:number,k:"main"|"siding"){
     const lead=joinM-1.7;
     if(!armed&&b>=lead&&a<=lead)
       return {freeM:Math.max(0,Math.min(b-a,lead-a)),blockerId:"s43.stop-select"};
     return choice.safeProbe(a,b,k);
   }
 };
}
export type InstalledS43=ReturnType<typeof mountS43InG>;
