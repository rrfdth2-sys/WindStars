// Third, opt-in G geography. The shaft and S43 are mounted, pinned and
// closed. One borrower uses the two actual donor platforms, never a transfer.
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import planRaw from "../../studio/examples/m02/jade-mirror-intertie.candidate.json";
import lakeRaw from "../../studio/examples/m02/mirror-lake.route.json";
import plots from "../world/plots.json";
import {buildIntertie,type IntertiePlan} from "../../studio/forge/m02-intertie";
import {compileIntertieAlignment} from "../../studio/forge/m02-intertie-alignment";
import {mountIntertiePoints,pointWheelWitness,type SwitchDriver} from "./m02-intertie-switch";
import {railFrame,bogieOffsets} from "./rail-volume";
import {surveyRailRegion,type RailRegionSpec} from "./rail-region";
import {withinWorld} from "./active";
import {height,path,reserved} from "../land";
import {waters} from "./water/map";
import {mountWorldRail,type WorldRailInfrastructure} from "./m02-world-ride";
import {openM02WorldRail as openLake} from "./m02-silver-foothills-entry";
import {openManualLiftWorldRail} from "./m02-loaded-field-preview";
import {mountMeasuredRunningHeads} from "./m02-measured-heads";
import {bindM02Maps} from "./m02-atlas-mount";
import {shareRegisteredBerths} from "./rail-service-atlas";
import type {mountUnifiedReturnClosed,prepareUnifiedReturn} from "./m02-return-unified-closed";
import type {mountJadeReturnInfrastructure} from "./m02-jade-west-return-entry";
type Host=Parameters<typeof openLake>[0];
type Train=Awaited<ReturnType<typeof mountWorldRail>>;
type Resident=ReturnType<typeof mountUnifiedReturnClosed>;
export type WestPin={resident:Resident;closed:Awaited<ReturnType<typeof prepareUnifiedReturn>>;
 west:Awaited<ReturnType<typeof mountJadeReturnInfrastructure>>;oldJadeHeads:readonly R.Collider[];
 jadeHold:R.Collider;westHold:T.Object3D;checkJade:(held:boolean)=>ReturnType<Resident["inspectOldMouth"]>;
 s43Held:()=>boolean};
type LakePin={i:WorldRailInfrastructure;body:R.Collider;heads:Set<R.Collider>;stockOffsetM:number};
const plan=planRaw as unknown as IntertiePlan;
const shore=lakeRaw.map as unknown as RailRegionSpec;
const up=new T.Vector3(0,1,0),down=up.clone().negate();
function field(){
 const cache=new Map<number,number>();
 function vertex(x:number,z:number){
   const k=x+100000*z;
   if(!cache.has(k))cache.set(k,height(x,z));
   return cache.get(k)!;
 }
 const objects=[...plots.plants.map(([x,z,r])=>[x,z,.34*r]),...plots.stones.filter(v=>v[2]>.9).map(([x,z,r])=>[x,z,.8*r])];
 return (x:number,z:number)=>{
  const a=Math.floor(x),b=Math.floor(z),i=x-a,j=z-b;
  const groundM=i+j<1?(1-i-j)*vertex(a,b)+i*vertex(a+1,b)+j*vertex(a,b+1):
   (i+j-1)*vertex(a+1,b+1)+(1-i)*vertex(a,b+1)+(1-j)*vertex(a+1,b);
  const wet=waters.surface(x,z,groundM);
  return {groundM,waterM:wet?.surfaceY??null,roadM:path(x,z),protected:!withinWorld(x,z)||reserved(x,z,.18),
   occupied:objects.some(([a,b,r])=>(a-x)**2+(b-z)**2<(r+.33)**2)};
 };
}
async function mountPassage(host:Host,p:WestPin,n:LakePin,lake:Train,share:{stock:boolean}){
 const {world}=host.phys;
 const {closed,west,resident}=p;
 const {spec,northM,hollowM,jadeM,stock,throat,measuredRoute:lane}=compileIntertieAlignment(
   plan,shore,west.extension,closed.compiled,planRaw.end.sectionId);
 if(closed.sha!==planRaw.sources.ring||!closed.welded||
  (await surveyRailRegion(spec,"world")).fingerprint!=="350006c2ccf52e8cda2016ddd7a9a9149b205560fdeed1d25d53aebade3212c2")
   throw Error("Survey changed: Jade/Mirror candidate no longer applies");
 const built=buildIntertie(plan,stock,throat,field());
 const points=mountIntertiePoints(host.scene,world,built.lane,built.geometry,plan.id);
 const [north,bank]=spec.stops;
 const platforms=[n.i.platforms.find(q=>q.id===north.id),west.infrastructure.platforms.find(q=>q.id===bank.id)];
 const floors=new Map([...n.i.floors,...west.infrastructure.floors]);
 const ids=spec.stops.map(s=>s.id);
 const valid=points.valid;
 const jadeHeads=new Set(p.oldJadeHeads);
 const d=host.canvas.dataset,trace={s:bank.sM,revision:0,handed:false,retired:0,lockedReads:0,pins:0,
   firstFault:"",wheels:0,pointCasts:0,errorM:0,conflicts:0,oldJoints:0,asset:closed.sha,builtM:built.lane.lengthM,
   source:planRaw.sources,stops:ids,markers:[northM,hollowM,jadeM],pass:[0,0,0],back:[0,0,0],gap:null as unknown,
   authorized:false,public:false,mode:"EXCLUSIVE_SOLO_DRY"};
 let driver:SwitchDriver|null=null,active:R.Collider|null=null;
 let denied="",ready=false,permanent=false;
 const braked=(v:SwitchDriver)=>v.v===0&&v.arm==="brake"&&valid(v.body);
 const here=(s:number)=>spec.stops.some(q=>Math.abs(s-q.sM)<=.04);
 const actors=(v:SwitchDriver)=>[v.body,n.body];
 const clear=()=>!lake.busy()&&lake.state().v===0&&valid(n.body)&&Math.abs(lake.state().s-n.stockOffsetM)>7&&p.s43Held();
 const dry=()=>host.dryRail?.()===true;
 const publish=()=>{d.m02JadeMirror=JSON.stringify({...trace,ready,dry:dry(),denied,
   held:p.jadeHold.isValid(),device:points.view(),other:lake.state().s});};
 const fault=(reason:string)=>{
   trace.firstFault||=reason;permanent=true;ready=false;publish();return {freeM:0,blockerId:reason};
 };
 function commission(v:SwitchDriver){
   const grant=()=>dry()&&clear()&&braked(v)&&here(v.s)&&points.view().ready&&p.checkJade(true).native.proved&&p.checkJade(true).nearCap;
   if(!p.westHold.parent||!grant())return false;
   const removed=resident.releaseIsolatedInterior(grant);
   if(!removed||removed.length!==22)return false;
   world.removeCollider(p.jadeHold,false);p.westHold.removeFromParent();world.updateSceneQueries();
   trace.handed=true;active=v.body;trace.retired=removed.length+1;
   return p.checkJade(false).native.proved;
 }
 const select=(v:SwitchDriver)=>{
   if(permanent||!here(v.s)||!braked(v)||!dry()||!clear()||active&&active!==v.body){denied="no closed, dry, parked custody";publish();return;}
   const open=points.view().phase==="closed";
   if(!open&&Math.abs(v.s-bank.sM)>.04){denied="release only at unshared bank berth";publish();return;}
   if(!points.request(open,actors(v),true)){denied="occupied or in motion";trace.conflicts++;publish();return;}
   denied="";share.stock=false;ready=false;trace.revision++;publish();
 };
 const step=(dt:number,v:SwitchDriver)=>{
   if(!valid(v.body)||driver&&driver.body!==v.body||active&&active!==v.body){fault("CUSTODY_CHANGED");return false;}
   driver=v;
   for(const [j,m]of trace.markers.entries()){
     if(trace.s<m&&v.s>=m)trace.pass[j]++;
     if(trace.s>m&&v.s<=m)trace.back[j]++;
   }
   trace.s=v.s;
   if(permanent)return false;
   const validMotion=braked(v)&&dry()&&clear()&&here(v.s);
   points.tick(dt,actors(v),validMotion);
   const reading=points.view();
   if(reading.phase==="fault"){fault("NATIVE_POINT_MOTION");return false;}
   if(reading.phase==="open"&&!reading.ready){fault("PIN_OR_TONGUE_LOST");return false;}
   if(reading.ready&&!active&&(!validMotion||!commission(v))){fault("FAILED_CUSTODY");return false;}
   ready=reading.ready&&active===v.body&&dry()&&clear()&&!p.jadeHold.isValid();
   share.stock=reading.phase==="closed"&&reading.readings.every(q=>q.ready&&!q.steel)&&Math.abs(v.s-bank.sM)<=.04;
   if(ready)trace.lockedReads++;
   if(!ready||trace.lockedReads%8===0)publish();
   return ready;
 };
 const onPoint=pointWheelWitness(world,lane,northM,hollowM,points);
 const witness=(s:number,heads:Set<R.Collider>)=>{
   const f=railFrame(lane.at(s));
   for(const hand of [-.53,.53]){
     const point=heads===points.heads?onPoint(s,hand):null;
     if(point){
       trace.wheels++;trace.pointCasts++;
       if(!point.supported){trace.gap=point;return false;}
       trace.errorM=Math.max(trace.errorM,point.errorM);continue;
     }
     const from=f.p.clone().addScaledVector(f.right,hand).addScaledVector(up,.38);
     const ray=new R.Ray(from,down),hit=world.castRayAndGetNormal(ray,.29,true,undefined,undefined,undefined,undefined,c=>heads.has(c)&&valid(c));
     trace.wheels++;
     if(!hit||hit.normal.y<.92||Math.abs(hit.timeOfImpact-.174)>.024){
       trace.gap={s,hand,pos:from.toArray(),toi:hit?.timeOfImpact,normal:hit?.normal.y};return false;
     }
     trace.errorM=Math.max(trace.errorM,Math.abs(hit.timeOfImpact-.174));
   }
   return true;
 };
 const gate=(a:number,b:number)=>{
   if(!ready||!active||!valid(active)||!dry()||!clear())return {freeM:0,blockerId:"m02.intertie.not-commissioned"};
   const oldAt=(m:number)=>closed.metres+m-jadeM;
   if(Math.max(a,b)>hollowM-1.7&&Math.min(a,b)<jadeM+1.7){
    for(const q of resident.watchReturning(oldAt(a),oldAt(b))){
      if(!q.proved||!q.negativeWhenMissingMate)return fault("BAD_JOINT:"+q.from);
      trace.oldJoints++;
    }
   }
   if(Math.max(a,b)>=jadeM-1.7&&Math.min(a,b)<=jadeM+1.7){
     const q=p.checkJade(false);trace.pins++;
     if(!q.native.proved||q.held||!q.missingOld||!q.missingNew)return fault("UNPROVED_JADE_RECEIVER");
   }
   let old=false;
   for(const axle of bogieOffsets){
     const s=b+axle;
     if(s>hollowM&&s<jadeM){old=true;continue;}
     if(!witness(s,s<northM?n.heads:s>=jadeM?jadeHeads:points.heads))return fault("MISSING_INTERTIE_HEAD");
   }
   if(old){
     const read=resident.witnessReturningWheels(oldAt(b));
     if(!read.ready){trace.gap=read;return fault("MISSING_RETURN_HEAD");}
     trace.wheels+=read.samples;trace.errorM=Math.max(trace.errorM,read.maxM);
   }
   return null;
 };
 const drive={
   gate,step,select,
   button:(s:number)=>{
     if(!here(s))return "";
     const q=points.view().phase;
     if(q==="open")return Math.abs(s-bank.sM)<=.04?"恢复原线":"";
     return q==="closed"?"接通双岔":q==="fault"?"闭锁":"转辙中";
   },
   encounter:(c:R.Collider)=>{
    const m=c.translation();d.m02IntertieObstruction=JSON.stringify({name:resident.name(c),kind:c.shapeType(),position:[m.x,m.y,m.z],at:trace.s});
   }
 };
 const runtime=await mountWorldRail({...host,spec,pointDrive:drive,combined:true,
   infrastructure:{platforms:platforms.map((p,i)=>{
     if(!p||!floors.has(p.id))throw Error("Missing physical berth");
     return {...p,sM:spec.stops[i].sM};
   }),floors}});
 const inbound=runtime.map(),old=lake.map(),guest=inbound.index.regions.find(r=>r.id===spec.id);
 if(!guest)throw Error("Intertie station ownership missing");
 const shared=shareRegisteredBerths(guest,[...old.index.regions,...west.service.index.regions],[old.atlas]);
 d.m02SharedBerths=JSON.stringify(shared.ownership);
 publish();return {...runtime,map:()=>({...runtime.map(),atlas:shared.atlas})};
}

export async function openJadeMirrorWorld(host:Host,unified=false){
 if((unified?import.meta.env.VITE_WS_M02_UNIFIED!=="1"||!import.meta.env.VITE_WS_M02_SHAFT_PIN:import.meta.env.VITE_WS_M02_JADE_MIRROR!=="1")||import.meta.env.VITE_WS_U01_G!=="1"||
   import.meta.env.VITE_WS_U01_G_MANUAL_LIFT!=="1"||import.meta.env.VITE_WS_U01_RETURN_MOUTH_PILOT!=="lap"||
   import.meta.env.VITE_WS_U01_RETURN_AUTOMATIC==="1"||import.meta.env.VITE_WS_U01_V2_COPY!=="1"||
   import.meta.env.VITE_WS_M02_MIRROR_TRUNK_POCKET==="1"||import.meta.env.VITE_WS_M02_SILVER_WEST_POCKET==="1")
    throw Error("Jade–Mirror requires exclusive welded G world candidate");
 const world=host.phys.world,pins:LakePin[]=[],share={stock:true},services:Train[]=[];
 // Same physical through service, four donor stops and the original Float Bay berth.
 const lake=await openLake({...host,combined:true,claimBlocked:()=>!share.stock||services.some((s,i)=>i>0&&s.busy()),
  intertieCapture:(i,line,parts,body)=>{
    if(pins.length)throw Error("Duplicate physical source");
    const old=new Set<number>();world.forEachCollider(c=>old.add(c.handle));
    mountMeasuredRunningHeads(world,line,parts);
    const heads=new Set<R.Collider>();world.forEachCollider(c=>{if(!old.has(c.handle))heads.add(c);});
    const near=i.platforms.find(q=>q.id==="m02.mirror-lake.north-bank");
    if(!near||!i.floors.has("m02.mirror-lake.east-bank")||heads.size!==line.routes.main.edges.length)throw Error("Lake berth or track missing");
    pins.push({i,body,heads,stockOffsetM:near.sM});
  }},false);
 if(pins.length!==1||lake.map().index.links.length!==2)throw Error("Lake physical service missing");
 services.push(lake);
 const data=host.canvas.dataset;
 data.m02LakeProtectedWater=data.m02ProtectedWater!;
 const combined={...host,combined:true,claimBlocked:()=>services.some((s,i)=>i!==1&&s.busy())};
 const service=await openManualLiftWorldRail(combined,p=>mountPassage(combined,p,pins[0],lake,share));
 if(!data.m02JadeMirror||!data.m02JadeReturnProtectedWater||!data.m02LakeProtectedWater||!data.m02FoothillsProtected)
    throw Error("Incomplete physical host receipts");
 services.push(service);
 if(unified){
   const {openTideShaft}=await import("./m02-shaft-entry");
   const mine:Train=await openTideShaft({...host,combined:true,claimBlocked:()=>services.some(s=>s!==mine&&s.busy())});
   services.push(mine);
   data.m02Unified=JSON.stringify((await import("./m02-unified-contract")).validateUnifiedRail(services.map(s=>s.map())));
 }else{
 const {openM02WorldRail:ridge}=await import("./m02-silver-ridge-entry"),{openM02WorldRail:tide}=await import("./m02-tide-ledge-entry");
 for(const boot of [ridge,tide]){
   const here=services.length;
   services.push(await boot({...host,combined:true,claimBlocked:()=>services.some((s,i)=>i!==here&&s.busy())},false));
 }
 }
 if(new Set(services.map(s=>s.map().dynamic.vehicles?.[0]?.id)).size!==services.length)throw Error("Duplicate active vehicle");
 bindM02Maps(services);
 const occupied=()=>{
   const busy=services.filter(s=>s.busy());if(busy.length>1)throw Error("Multiple simultaneous passenger authorities");return busy[0];
 };
 const candidate=()=>{const q=services.filter(s=>s.canBoard());return q.length===1?q[0]:undefined;};
 data.u01RailVehicleOwners=String(services.length);
 return {
    liveLayer:()=>occupied()?.liveLayer()??null,
    board:()=>!occupied()&&(candidate()?.board()??false),busy:()=>!!occupied(),mounted:()=>occupied()?.mounted()??false,
    tick:(dt:number)=>occupied()?.tick(dt)??false,keyEvent:(e:KeyboardEvent,down:boolean)=>occupied()?.keyEvent(e,down)??false,
    draw:(a:number)=>{for(const s of services)s.draw(a);},restoreHero:()=>{for(const s of services)s.restoreHero();},
    clear:()=>{for(const s of services)s.clear();},pauseManual:()=>occupied()?.pauseManual(),
    updateUI:()=>{
      const chosen=occupied()??candidate();
      for(const s of services)if(s!==chosen)s.updateUI(false);
      (chosen??service).updateUI(true,!chosen);
      data.m02DualActive=chosen?.map().atlas.id??"";
      data.m02DualTrains=JSON.stringify(services.map(s=>{const m=s.map(),q=s.state();return [m.atlas.id,q.s,q.v,m.dynamic.selected?.length??0];}));
    }
 };
}
