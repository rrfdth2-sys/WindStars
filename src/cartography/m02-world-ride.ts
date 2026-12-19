import {cruiseMinMps,railSpeedEnvelope,speedChoice} from "./m02-speed-choice";
import {composeM02ConstructionPockets} from "./m02-combine-pockets";
import type {MountedSilverWestPocket} from "./m02-silver-west-pocket";
import type {MountedMirrorTrunkPocket} from "./m02-mirror-trunk-pocket";
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {standingSpawnClearanceM,type Adventure} from "../game";
import type {Physics} from "../physics";
import type {Character} from "../character";
import {createRailCart,railCartPreset,type RailProbe} from "./rail-cart";
import {createHoldDriver,holdIntent} from "./rail-hold";
import {compileFixedRailLane,type RailLine,type RailVec} from "./rail-line";
import {railFrame,wheelCenterM,bogieOffsets} from "./rail-volume";
import {mountRailTrack,type RailPart} from "./rail-fixed-track";
import {emptyRailRegions,railRegistry,railBoundarySuccessors,type RailRegionSpec,type RegionalRailIndex} from "./rail-region";
import type {RailAtlas,RailAtlasLive} from "./rail-atlas";
import {createM02NamedStopControl,type M02ThroughService,type StopMode} from "./m02-through-service";
import {withinWorld} from "./active";
import {automaticLapHost} from "./m02-automatic-lap-host";
import {classifyS43AutomaticMarker} from "./m02-s43-scoped-route";
import type {AutoLapSample} from "./m02-automatic-lap-intent";

const V=T.Vector3,Q=T.Quaternion,up=new V(0,1,0),down=new V(0,-1,0),upright=new Q();
const transferS=.52,stationToleranceM=.04,reverseCapMps=1.25;
import type {MountedJadeBank} from "./m02-jade-bank-native-extension";
import type {InstalledS43} from "./m02-s43-install";
type Phase="walk"|"board"|"ride"|"exit";
export type WorldRailPlatform={id:string;title:string;sM:number;side:1|-1;center:RailVec};
export type WorldRailInfrastructure={
  /** The surveyed platform and route installer supplies the visible-matching
   * colliders. Boarding is forbidden until a station has owned support. */
  platforms:readonly WorldRailPlatform[];
  floors:ReadonlyMap<string,ReadonlySet<R.Collider>>;
  supports?:ReadonlySet<R.Collider>;templateRailSeams?:readonly number[];
};
export type M02MapGate={
  indexFingerprint:string;indexGeneration:number;regionReady:(id:string)=>boolean;
  permitsBoundary:(link:RegionalRailIndex["links"][number],direction:1|-1)=>boolean;
};
export type JadeMouthWitness={
 boundary:number;limitM:number;buffer:R.Collider;
 update:(q:{s:number;v:number;arm:string;body:R.Collider})=>void;
 gate:(a:number,b:number)=>ReturnType<RailProbe>|null;
};
type LiftRide = {
 line:RailLine;
 stops:readonly {id:string;sM:number}[];
 limits:(lower:number,upper:number,s:number)=>[number,number];
 step:(dt:number,input:{s:number;v:number;arm:string;position:T.Vector3;actor:T.Vector3;seat:T.Vector3;seated:boolean;body:R.Collider})=>boolean;
 canStop:(fromM:number,toM:number)=>boolean;
 fixedSurfaces?:readonly {service:M02ThroughService;offsetM:number}[];
 auditScope?:readonly [number,number];
 obstacleName?:(c:R.Collider)=>string|undefined;
 request:()=>boolean;
 text:()=>string;
 available:()=>boolean;
 automaticState?:(s:number)=>AutoLapSample["lift"];
};
type ShaftAdapter={
 signal:number;centerM:number;reverse:{stopM:number;confirmed:()=>boolean};available:()=>boolean;request:(side:"main"|"west")=>boolean;publish:()=>void;
 bind:(q:RailProbe,c:()=>ReturnType<typeof createRailCart>,rider:()=>boolean)=>ReturnType<typeof import("./m02-shaft-host").bindShaftHost>;
};
type ReceivingHold = Readonly<{valid:()=>boolean;release:()=>boolean}>;
type ReceivingHoldPort = Readonly<{acquire:(body:R.Collider, approachClear:()=>boolean,
  closedToApproaches:()=>boolean)=>ReceivingHold|null}>;
type Props={scene:T.Scene;phys:Physics;game:Adventure;hero:Character;spec:RailRegionSpec;
  saddleReceivingHold?: (port:ReceivingHoldPort)=>void;
  intertieCapture?:(i:WorldRailInfrastructure,line:RailLine,parts:RailPart[],body:R.Collider)=>void;
  pointDrive?:{
   gate:(a:number,b:number)=>ReturnType<RailProbe>|null;button:(s:number)=>string;
   select:(v:import("./m02-intertie-switch").SwitchDriver)=>void;
   step:(dt:number,v:import("./m02-intertie-switch").SwitchDriver)=>boolean;
   encounter:(c:R.Collider)=>void;
  };
  through?:{service:M02ThroughService;atlas:RailAtlas;selected:(fromM:number,toM:number,gate:M02MapGate)=>NonNullable<RailAtlasLive["selected"]>};
  infrastructure:WorldRailInfrastructure;save:()=>void;uiAvailable:()=>boolean;toast:(text:string)=>void;
  closedSample?:{endM:number;buffer:R.Collider;track:ReadonlySet<R.Collider>;
    west?:{endM:number;buffer:R.Collider};expectedHeads:number;
    observe?:(a:number,b:number,kind:string,c?:R.Collider)=>void;audit?:()=>unknown;seams:readonly {id:string;atM:number;proof:()=>{proved:boolean;checks:number;errorM:number;reason:string}}[]};
  measuredHeads?:typeof import("./m02-measured-heads").mountMeasuredRunningHeads;
  installMirrorTrunk?:(old:RailLine["routes"]["main"],parts:readonly RailPart[])=>MountedMirrorTrunkPocket;
  installSilverWest?:(old:RailLine["routes"]["main"],parts:readonly RailPart[])=>MountedSilverWestPocket;
  installJadeBank?:(old:RailLine["routes"]["main"],parts:readonly RailPart[])=>MountedJadeBank;
  shaft?:ShaftAdapter;dryRail?:()=>boolean;jadeMouth?:JadeMouthWitness;lap?:{homeId:string;endM:number;automatic?:{route:string;vehicle:string;originM:number}};turnout?:InstalledS43;liftRide?:LiftRide; combined?:boolean;claimBlocked?:()=>boolean;vehicleId?:string;
  canvas:HTMLCanvasElement;clearFootInput:()=>void;seatedPhysics:(p:T.Vector3,t:number)=>void;releasePhysics:(p:T.Vector3)=>void};
type PartCal=ReturnType<typeof railFrame>;

/** This adapter never selects an origin, changes region identity, steps a
 * second Rapier world, or installs its own terrain. Its cart's authoritative
 * arc length comes from the same QA10 directed-integration/cart controls. */
export async function mountWorldRail(o:Props){
  const {scene,phys,game,hero,canvas,spec,infrastructure:i}=o,world=phys.world;
  const through=o.through,shaft=import.meta.env.VITE_WS_M02_SHAFT_PIN?o.shaft:undefined;
  if(o.shaft&&(!shaft||!o.combined||spec.id!=="m02.tide-ledge"||!o.liftRide||through||o.turnout||o.closedSample))
    throw Error("M02 shaft needs one private loaded transport owner");
  const registry=railRegistry(await emptyRailRegions("world"));
  const idx=through?.service.index??await registry.register(spec,registry.read().fingerprint);
  const region=idx.regions.find(r=>r.id===spec.id),run=spec.runs[0],compiled=region?.runs[0];
  const northBore=import.meta.env.VITE_WS_M02_NORTH_BORE==="1"&&spec.id==="m02.north.cw-main.underpass.sample";
  const northAssembly=northBore&&import.meta.env.VITE_WS_M02_NORTH_SPLICE_SHA==="5e70841957b272c2a191ffabfc5bca8f6ae98b054458065c30365a70b8138a93";
  const northPine=northAssembly&&import.meta.env.VITE_WS_M02_NORTH_PINE_SHA==="de59faea7ca3807e446881b45f65275c492ad406cc42148949ea82394454fae2";
  const sample=o.closedSample,lift=o.liftRide,berths=lift?.stops??through?.service.berths??spec.stops;
  if(!region||!compiled||spec.runs.length!==1||i.platforms.length<(sample?1:2)||i.platforms.length>12||
    i.platforms.length!==berths.length||new Set(i.platforms.map(p=>p.id)).size!==i.platforms.length||
    spec.devices.length||sample&&(o.combined||lift||through||o.turnout||spec.links.length||i.platforms.length!==1||sample.track.size!==sample.expectedHeads||sample.expectedHeads<2||sample.track.size>(northPine?320:northAssembly?256:northBore?64:36)||(northAssembly?sample.seams.length!==(northPine?7:5):sample.seams.length>2))||!i.platforms.every(p=>i.floors.get(p.id)?.size))
    throw Error("M02 actual route, supported stops and matching world index required");
  const liveRegion=region;
  let platforms=[...i.platforms].sort((a,b)=>a.sM-b.sM),west=platforms[0],east=platforms.at(-1)!;
  const length=lift?.line.routes.main.lengthM??through?.service.line.routes.main.lengthM??compiled.lengthM;
  if(west.sM<railCartPreset.occupiedHalfM||(sample?.endM??east.sM)>length-railCartPreset.occupiedHalfM||
     // The closed engineering pocket needs clearance beyond the stopped
     // vehicle, not a through passenger stop with an 8m departure.
     (northBore?!(sample?.west?.buffer.isValid()&&sample.buffer.isValid()&&
       sample.endM-west.sM>=2.20&&west.sM-sample.west.endM>=8):(sample?.endM??east.sM)-west.sM<8)||platforms.some(p=>!berths.some(m=>m.id===p.id&&Math.abs(m.sM-p.sM)<=1e-7))||
     through&&(through.service.order[0]?.regionId!==spec.id||!i.supports?.size||!through.service.seams.length||
       Math.abs(through.service.line.routes.main.berthM-east.sM)>1e-7))
    throw Error("M02 livery cannot safely berth at the surveyed stations");
  const realLane=through?.service.line.routes.main??
    compileFixedRailLane("main",run.edges,run.maxGrade,run.minRadiusM,compiled.lengthM-(lift?Math.max(...spec.stops.map(x=>x.sM)):(sample?.endM??east.sM)),run.maxBankDeg??9.8);
  const physical:RailLine=through?.service.line??{schema:"windstars.rail.gameplay.v1",id:run.id,gaugeM:run.gaugeM,maxGrade:run.maxGrade,
    routes:{main:realLane,siding:realLane},switchM:realLane.lengthM,homeM:west.sM};
  const root=new T.Group();root.name=spec.id;scene.add(root);
  const parts=new Map<number,RailPart[]>();
  mountRailTrack(physical,[],()=>false,true,null,part=>{
    // The trial's single-datum pillar generator is not safe for real terrain.
    // Keep exact QA10 rails/sleepers; only the survey constructs the support.
    if(o.pointDrive||lift||sample||part.kind==="support")return;
    const q=parts.get(part.color)??[];q.push(part);parts.set(part.color,q);
  },root);
  if(o.installJadeBank&&(!through||sample||lift||o.turnout||spec.id!=="m02.jade-west-return"))throw Error("Jade private terminal cannot overlap another controller");
  if(o.installMirrorTrunk&&(!through||sample||lift||o.turnout||o.installJadeBank||!o.combined))
    throw Error("Mirror trunk requires its unmodified joint through service as the sole cart owner");
  if(o.measuredHeads&&(!through||!o.combined||sample||lift||o.turnout||spec.id!=="m02.silver-ridge"||
    import.meta.env.VITE_WS_M02_RIDGE_WEST!=="1"))throw Error("M02 native ridge inspection requires the through donor");
  const heads=o.measuredHeads?.(world,physical,[...parts.values()].flat());
  const eastPocket=o.installMirrorTrunk?.(realLane,[...parts.values()].flat());
  if(o.installSilverWest&&(!through||o.installJadeBank||sample||lift||o.turnout||spec.id!=="m02.silver-foothills"))
    throw Error("Silver West requires its independent real west port");
  const silver=o.installSilverWest?.(realLane,[...parts.values()].flat());
  const bankTrial=silver??o.installJadeBank?.(realLane,[...parts.values()].flat());
  const westBufferId=silver?"m02.silver-west.true-end-buffer":"m02.jade-bank.physical-buffer";
  const bank=bankTrial?.admitted?bankTrial:undefined;
  const bankShift=bank?.shift??0;
  if(silver&&eastPocket&&(!eastPocket.trial||import.meta.env.VITE_WS_M02_DUAL_END_POCKETS!=="1"))
    throw Error("Opposite engineering pockets require their explicit, verified joint candidate");
  const trunk=eastPocket?{...eastPocket,s:eastPocket.s+bankShift,stopM:eastPocket.stopM+bankShift,
    shoreAtM:eastPocket.shoreAtM+bankShift,donorStockStartM:eastPocket.donorStockStartM+bankShift,
    wheelOwners:(k:number)=>eastPocket.wheelOwners(k-bankShift)}:undefined;
  if(trunk)canvas.dataset.m02MirrorTrunk=JSON.stringify({portM:trunk.s,endM:trunk.stopM,commissioned:false,
    shore:trunk.trial?{m:trunk.shoreAtM,bearings:trunk.trial.bearings,oldCapPhysical:trunk.trial.oldCapPhysical,capPhysical:trunk.trial.capPhysical,oldUnchanged:trunk.trial.oldUnchanged}:null});
  if(bankShift){
    platforms=platforms.map(p=>({...p,sM:p.sM+bankShift}));
    west=platforms[0];east=platforms.at(-1)!;
  }
  const joined=silver&&eastPocket?composeM02ConstructionPockets(realLane,silver.lane,bankShift,eastPocket.lane):null;
  const original=joined?{...physical,homeM:west.sM,switchM:joined.lengthM,routes:{main:joined,siding:joined}}:bank?{...physical,homeM:west.sM,switchM:physical.switchM+bankShift,routes:{main:bank.lane,siding:bank.lane}}:trunk?{...physical,routes:{main:trunk.lane,siding:trunk.lane}}:lift?.line??physical;
  const turnout=o.turnout;
  const routeLane=turnout?{...original.routes.main,
    // The selected test pocket has its own physical end. Its numerical
    // coordinate can exceed the old main terminal without expanding it.
    berthM:turnout.front?Math.max(original.routes.main.berthM,turnout.testEndM):original.routes.main.berthM,
    lengthM:o.lap?.endM??original.routes.main.lengthM,at:turnout.choice.routeAt}:original.routes.main;
  const line=turnout?{...original,routes:{main:routeLane,siding:routeLane}}:original,lane=line.routes.main;
  for(let s=0;s<=lane.lengthM;s+=.25){
    const a=lane.at(s);if(!withinWorld(a.position[0],a.position[2]))throw Error("M02 rail leaves the registered world");
  }
  // Bounded before any rails are visible: an incorrect station index cannot
  // silently register an unlandable passenger stop or adjust a ground datum.
  for(const p of platforms){
    const f=railFrame(lane.at(p.sM)),pad=new V(...p.center),offset=pad.clone().sub(f.p);
    if(Math.abs(offset.dot(f.right)-p.side*2.02)>.21||
      Math.abs(offset.dot(f.u)-.50)>.17||Math.abs(offset.dot(f.f))>.25)throw Error("M02 station/platform pose diverges");
  }
  const geom=new T.BoxGeometry(1,1,1);
  for(const [tone,list] of parts){
    const mesh=new T.InstancedMesh(geom,new T.MeshLambertMaterial({color:tone}),list.length);
    const m=new T.Matrix4();
    for(const [n,p] of list.entries())mesh.setMatrixAt(n,m.compose(p.position,p.rotation,new V(...p.size)));
    mesh.computeBoundingSphere();root.add(mesh);
  }
  const model=new T.Group(),shellMaterial=new Map<number,T.MeshLambertMaterial>();root.add(model);
  const material=(color:number)=>{if(!shellMaterial.has(color))shellMaterial.set(color,new T.MeshLambertMaterial({color}));return shellMaterial.get(color)!;};
  function box(parent:T.Group,color:number,size:RailVec,at:RailVec){
    const m=new T.Mesh(geom,material(color));m.position.set(...at);m.scale.set(...size);parent.add(m);return m;
  }
  const chassisThicknessM=.14,chassisCenterM=.44;
  box(model,0x354855,[2.4,chassisThicknessM,1.15],[0,chassisCenterM,0]);
  box(model,0x986144,[2.24,.19,1.19],[0,.57,0]);
  box(model,0x70543a,[2.0,.038,.93],[0,.686,0]);
  box(model,0x775539,[.39,.10,1.01],[-.18,.83,0]);
  for(const d of [-1,1]){
    box(model,0x76554a,[.09,.38,1.14],[d*1.13,.76,0]);
    box(model,0x91633e,[2.29,.37,.08],[0,.80,d*.58]);
    box(model,0xcd9b59,[2.36,.064,.10],[0,1.01,d*.58]);
    box(model,0x394c55,[.20,.16,1.22],[d*1.10,.46,0]);
  }
  for(const p of platforms){
    // A real surface station remains legible before boarding. The sign and
    // its short post sit entirely on the far edge of the verified deck.
    const f=railFrame(lane.at(p.sM)),pad=new V(...p.center);
    const at=pad.clone().addScaledVector(f.f,p===west?-1.53:1.53).addScaledVector(f.right,p.side*.49);
    const sign=new T.Group();sign.name=p.id+".station-sign";
    sign.position.copy(at);sign.quaternion.copy(f.q);root.add(sign);
    box(sign,0x6e5036,[.12,1.20,.10],[0,.60,0]);
    box(sign,0x715034,[1.16,.35,.07],[0,1.15,0]);
    const ink=document.createElement("canvas");ink.width=256;ink.height=96;
    const c=ink.getContext("2d")!;
    c.fillStyle="#2b3532";c.fillRect(0,0,256,96);
    c.strokeStyle="#dcb979";c.lineWidth=4;c.strokeRect(7,7,242,82);
    c.fillStyle="#fff0ca";c.font="bold 28px system-ui,sans-serif";c.textAlign="center";
    c.textBaseline="middle";c.fillText(p.title,128,49,228);
    const texture=new T.CanvasTexture(ink);texture.colorSpace=T.SRGBColorSpace;
    const pane=new T.Mesh(new T.PlaneGeometry(1.13,.33),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));
    pane.position.set(0,1.15,-p.side*.036);
    if(p.side>0)pane.rotation.y=Math.PI;
    sign.add(pane);
    phys.box(at.x,at.y+.60,at.z,.14,1.20,.14);
  }
  const wheelAxle=new V(0,0,1),wheelUpright=new Q().setFromAxisAngle(new V(1,0,0),Math.PI/2);
  const wheelParts=bogieOffsets.map(x=>{
    const bogie=new T.Group(),spins:T.Mesh[]=[];model.add(bogie);
    for(const z of [-line.gaugeM/2,line.gaugeM/2]){
      const drum=new T.Mesh(new T.CylinderGeometry(.16,.16,.131,16),material(0x526674));
      drum.position.set(0,wheelCenterM,z);bogie.add(drum);spins.push(drum);
    }
    return {x,bogie,spins};
  });
  const lamp=new T.Mesh(new T.SphereGeometry(.108,10,7),new T.MeshBasicMaterial({color:0xffe0ad}));
  lamp.position.set(1.216,.9,0);model.add(lamp);
  for(const z of [-.32,.32]){
    const tail=new T.Mesh(new T.SphereGeometry(.047,8,6),new T.MeshBasicMaterial({color:0xa13d39}));
    tail.position.set(-1.194,.79,z);model.add(tail);
  }
  const obstacle=phys.box(0,-999,0,2.4,.72,1.30);
  if(o.pointDrive&&((!import.meta.env.VITE_WS_M02_UNIFIED&&import.meta.env.VITE_WS_M02_JADE_MIRROR!=="1")||sample||through||lift||o.turnout||o.shaft||o.intertieCapture))
    throw Error("Intertie: mutually exclusive service ownership required");
  o.intertieCapture?.(i,physical,[...parts.values()].flat(),obstacle);
  // The 0.24m prototype bottom filled the wheel-only space with a solid
  // longitudinal box. On concave grades that nonexistent shell hit the
  // front running surface. Keep the full previous width and headroom; base
  // the lower face on the actual visible chassis plus an 18mm shell margin.
  // Normal clearance and every Rapier collider (including all rail heads,
  // gates, terrain and fixed scenery) remain in the same collision query.
  const occupiedEnvelopeBottom=chassisCenterM-chassisThicknessM/2-.018,occupiedEnvelopeTop=2.54;
  const sampleTop=2.775;
  const shape=sample?new R.Cuboid(1.70,(sampleTop-occupiedEnvelopeBottom)/2,1.145):
    lift?new R.Cuboid(1.22,(occupiedEnvelopeTop-occupiedEnvelopeBottom)/2,.66):new R.Cuboid(1.70,1.025,1.145),
    probeCenter=new V(0,sample?(sampleTop+occupiedEnvelopeBottom)/2:lift?(occupiedEnvelopeTop+occupiedEnvelopeBottom)/2:1.23,0);
  const bankBody=new R.Cuboid(1.70,(2.56-occupiedEnvelopeBottom)/2,1.145),
    bankCenter=new V(0,(2.56+occupiedEnvelopeBottom)/2,0);
  const cargo=new R.Capsule(.545,.287);
  // Track steel lies below the vehicle query shape. Boarding infrastructure
  // is never ignored unless it is the designated load-bearing foot surface;
  // the surveyed gate/surface must be outside the frame's swept volume.
  const solid=(c:R.Collider)=>c.handle!==obstacle.handle&&c.handle!==phys.capsule.handle&&!c.isSensor()&&c.isEnabled();
  const sampleBlocker=(c:R.Collider)=>c.handle===sample?.buffer.handle?"m02.sample.physical-end-buffer":
    c.handle===sample?.west?.buffer.handle?"m02.sample.physical-west-buffer":null;
  const pos=(f:PartCal,useBank=false)=>(useBank?bankCenter:probeCenter).clone().applyQuaternion(f.q).add(f.p);
  let shapeQueries=0,lastObstacleS=NaN,lastObstacleY=NaN,seamMeasurements=0,maxSeamErrorM=0,sampleRailChecks=0,sampleRailMaxError=0;
  const floorOwners=new Set([...(i.supports??[])].map(c=>c.handle));
  const seamSupport=(s:number)=>{
    for(const offset of [-.04,0,.04])for(const side of [-.28,.28]){
      const frame=railFrame(lane.at(s+offset));
      const origin=frame.p.clone().addScaledVector(frame.right,side).addScaledVector(up,.24);
      const hit=world.castRayAndGetNormal(new R.Ray(origin,down),.37,true,
       undefined,undefined,undefined,undefined,c=>floorOwners.has(c.handle));
      seamMeasurements++;
      if(!hit||hit.normal.y<.87)return false;
      const error=Math.abs(hit.timeOfImpact-.28);
      maxSeamErrorM=Math.max(maxSeamErrorM,error);
      if(error>.023)return false;
    }
    return true;
  };
  const fixedSurfaces=lift?.fixedSurfaces??(through?[{service:through.service,offsetM:bankShift}]:[]);
  const fixedSeams=fixedSurfaces.flatMap(section=>section.service.seams.map(s=>({
    link:s.link,railM:s.railM+section.offsetM,index:section.service.index,
    ready:new Set(section.service.order.map(o=>o.regionId)),
  })));
  if(lift&&(!i.supports?.size||fixedSeams.length!==(shaft?0:2)||new Set(fixedSeams.map(s=>s.link.id)).size!==(shaft?0:2)||
    fixedSeams.some(s=>!(s.railM>0&&s.railM<length))))throw Error("Expected two verified fixed seams, not a lift link");
  const physicalSeams=new Map<RegionalRailIndex["links"][number],boolean>();
  world.updateSceneQueries();
  for(const s of fixedSeams)physicalSeams.set(s.link,seamSupport(s.railM));
  const mapGate=(boundaryIndex=idx,ready=new Set(through?.service.order.map(o=>o.regionId)??[])):M02MapGate=>({
    indexFingerprint:boundaryIndex.fingerprint,indexGeneration:boundaryIndex.generation,
    regionReady:id=>ready.has(id)&&floorOwners.size>0,
    // The painter only reads the most recent real support witness. It never
    // tests physics or authorizes a new region during a map redraw.
    permitsBoundary:(link,direction)=>(direction===1||direction===-1)&&physicalSeams.get(link)===true
  });
  type AuditCollider={name:string;at:number[];type:number};
  let auditHit:AuditCollider|null=null;
  function encounter(c:R.Collider){
    o.pointDrive?.encounter(c);
    if(!shaft&&!lift?.auditScope&&!sample&&!bankTrial&&!turnout&&!trunk)return;
    let name=bankTrial?.name(c)??turnout?.obstacleName(c)??lift?.obstacleName?.(c);
    if(!name)for(const [id,chunk] of phys.chunks){
      const n=chunk.findIndex(k=>k.handle===c.handle);
      if(n>=0){name=n===0?"terrain."+id:"legacy.nature."+id;break;}
    }
    const pt=c.translation();
    auditHit={name:name??"legacy static collider",at:[pt.x,pt.y,pt.z],type:c.shapeType()};
    if(trunk)canvas.dataset.m02MirrorTrunkObstacle=JSON.stringify(auditHit);
    if(turnout)canvas.dataset.m02S43Obstacle=JSON.stringify(auditHit);
    if(shaft)canvas.dataset.m02TideObstacle=JSON.stringify(auditHit);
    if(sample)canvas.dataset.m02ReturnBlocker=JSON.stringify({name:sampleBlocker(c)?.replace(/^m02\./,"")??auditHit.name,at:auditHit.at,type:auditHit.type});
  }
  const sampleWitness=new Map<string,{railM:number;forward:number;reverse:number;native:{proved:boolean;checks:number;errorM:number;reason:string}}>();
  const bankWindows=(bankTrial?.seams??[]).map(()=>({forward:0,reverse:0}));
  let bankLast=bankTrial?.reads.slice(),bankObstruction:string|undefined;
  let bankContact:{name:string;at:number[];type:number;scope:string;lookahead:[number,number]}|null=null;
  function bankState(){
    if(!bankTrial)return;
    canvas.dataset[silver?"m02SilverWest":"m02JadeBankNext"]=JSON.stringify({admitted:!!bank,oldTerminalRetained:bankTrial.oldTerminalRetained,
      native:bankLast,windows:bankWindows,internalSeams:bankTrial.seams,shift:bank?.shift??0,cap:bank?.cap??null,
      nativeStop:bankTrial.center,...(silver?{bearings:silver.bearings,wheels:silver.wheelReads(),innerPhysical:silver.innerPhysical,farPhysical:silver.farPhysical}:{}),nativeObstruction:bankObstruction,contact:bankContact,externalPort:"CLOSED"});
  }
  bankState();
  function recordBankContact(c:R.Collider,a:number,b:number,bankSweep:boolean){
    if(!bankTrial||!auditHit)return;
    bankContact={...auditHit,scope:bankSweep?"native-car-shell":"legacy-clearance-envelope",lookahead:[a,b]};
    bankObstruction=c.handle===bankTrial.stop.handle?westBufferId:"m02.jade-bank.other-solid";
  }
  let trunkForward=0,trunkReverse=0,trunkWheels=0,trunkBufferReads=0,shoreForward=0,shoreReverse=0;
  function query(a:number,b:number){
    const length=Math.abs(b-a),count=Math.max(1,Math.ceil(length/.26));
    // Stream the actual area using the same neighboring chunk policy even
    // before a seated player reaches the new district.
    const at=railFrame(lane.at(a));
    phys.stream(at.p);
    if(heads&&!heads.supports(b))return {freeM:0,blockerId:"m02.ridge-west.missing-head"};
    const passage=o.pointDrive?.gate(a,b);
    if(passage)return passage;
    const jadeMouth=o.jadeMouth?.gate(a,b);
    if(jadeMouth)return jadeMouth;
    for(const s of fixedSeams){
      // The extension samples use their own real, independently queried
      // seam IDs. A stock seam with the same accumulated s is not on this
      // selected geometry. Stock seams prior to the switch still apply.
      if(turnout?.extended&&turnout.choice.branchOwns(s.railM))continue;
      const margin=railCartPreset.occupiedHalfM+.12;
      if(s.railM>=Math.min(a,b)-margin&&s.railM<=Math.max(a,b)+margin){
        const signed:1|-1=b>=a?1:-1;
        physicalSeams.set(s.link,seamSupport(s.railM));
        const gate=mapGate(s.index,s.ready), allowed=railBoundarySuccessors(s.index,s.link.from.regionId,s.link.from.runId,{
          ...gate,permitsBoundary:link=>link===s.link&&gate.permitsBoundary(link,signed)
        }).includes(s.link);
        if(!allowed)return {freeM:T.MathUtils.clamp(Math.abs(s.railM-a)-margin,0,length),blockerId:"m02.track.unsupported-seam"};
      }
    }
    if(trunk&&Math.max(a,b)>=trunk.s-1.70){
      const inJoin=Math.min(a,b)<=trunk.s+1.70;
      if(inJoin){
        const steel=trunk.proof();
        if(!steel.proved)return {freeM:0,blockerId:"m02.mirror-trunk.unproved-seam"};
        if(b>=a)trunkForward++;else trunkReverse++;
      }
      if(trunk.trial&&Math.min(a,b)<=trunk.shoreAtM+1.70&&Math.max(a,b)>=trunk.shoreAtM-1.70){
        if(!trunk.trial.proof().proved)return {freeM:0,blockerId:"m02.mirror-trunk.shore-unproved-seam"};
        if(b>=a)shoreForward++;else shoreReverse++;
      }
      if(!trunk.buffer.isValid()||!trunk.buffer.isEnabled()||trunk.buffer.isSensor())
        return {freeM:0,blockerId:"m02.mirror-trunk.missing-end-buffer"};
      for(const axle of bogieOffsets)for(const side of [-.53,.53]){
        if(b+axle<=trunk.s)continue;
        const frame=railFrame(lane.at(b+axle)),head=frame.p.clone().addScaledVector(frame.right,side).addScaledVector(up,.38);
        const hit=world.castRayAndGetNormal(new R.Ray(head,down),.29,true,undefined,undefined,undefined,undefined,
          c=>trunk.wheelOwners(b+axle).some(x=>x.handle===c.handle));
        trunkWheels++;
        if(!hit||hit.normal.y<.92||Math.abs(hit.timeOfImpact-.174)>.024)
          return {freeM:0,blockerId:"m02.mirror-trunk.unsupported-head"};
      }
      canvas.dataset.m02MirrorTrunkLive=JSON.stringify({forward:trunkForward,reverse:trunkReverse,wheels:trunkWheels,cap:trunkBufferReads,shoreForward,shoreReverse});
    }
    if(sample){
      for(const seam of sample.seams)if(Math.max(a,b)>=seam.atM-1.7&&Math.min(a,b)<=seam.atM+1.7){
        const q=seam.proof();
        canvas.dataset.m02ReturnJoin=JSON.stringify(q);
        const last=sampleWitness.get(seam.id)??{railM:seam.atM,forward:0,reverse:0,native:q};
        last.native=q;
        if(b>=a)last.forward++;else last.reverse++;
        sampleWitness.set(seam.id,last);
        canvas.dataset.m02ReturnJoins=JSON.stringify(Object.fromEntries(sampleWitness));
        if(!q.proved){
          const front=seam.atM-(b>=a?1:-1)*1.7;
          return {freeM:Math.max(0,Math.min(length,(front-a)*(b>=a?1:-1))),blockerId:"m02.return.uncommissioned-or-unlocked-seam"};
        }
      }
      for(const axle of bogieOffsets)for(const side of [-.53,.53]){
        const at=railFrame(lane.at(b+axle));
        const origin=at.p.clone().addScaledVector(at.right,side).addScaledVector(up,.38);
        const hit=world.castRayAndGetNormal(new R.Ray(origin,down),.29,true,
          undefined,undefined,undefined,undefined,c=>[...sample.track].some(x=>x.handle===c.handle));
        sampleRailChecks++;
        if(!hit||hit.normal.y<.92||Math.abs(hit.timeOfImpact-.174)>.024){
          sample.observe?.(a,b,"steel",hit?.collider);
          return {freeM:0,blockerId:"m02.sample.unsupported-running-head"};
        }
        sampleRailMaxError=Math.max(sampleRailMaxError,Math.abs(hit.timeOfImpact-.174));
      }
    }
    for(const localSeam of i.templateRailSeams??[]){
      // The west engineering route adds an arc prefix; these existing floor
      // witnesses belong to the unchanged old through-service world poses.
      const seam=localSeam+(silver?.shift??0);
      if(seam>=Math.min(a,b)-.08&&seam<=Math.max(a,b)+.08&&!seamSupport(seam))
        return {freeM:T.MathUtils.clamp(Math.abs(seam-a)-.12,0,length),blockerId:"m02.track.unsupported-seam"};
    }
    if(bank)for(const [n,seam] of bank.seams.entries()){
      if(Math.min(a,b)>seam+1.7||Math.max(a,b)<seam-1.7)continue;
      const q=bank.proof(n);bankLast![n]=q;
      if(b>=a)bankWindows[n].forward++;else bankWindows[n].reverse++;
      if(!q.proved){const d=b>=a?1:-1;return {freeM:Math.max(0,Math.min(length,(seam-d*1.70-a)*d)),
        blockerId:"m02.jade-bank.unproved-seam"};}
    }
    if(silver&&Math.min(a,b)<=silver.shift){
      if(!silver.stop.isValid()||!silver.stop.isEnabled()||silver.stop.isSensor())
        return {freeM:0,blockerId:"m02.silver-west.missing-construction-cap"};
      if(!silver.wheels(b))return {freeM:0,blockerId:"m02.silver-west.unsupported-head"};
    }
    // After the old West platform, the stock render steel also has its
    // exact native head mate. Sweep the real loaded shell before reaching
    // it: headroom is larger, width unchanged, and the fictitious slab
    // below the visible chassis is not allowed to hit its own rail.
    // Query the physical chassis once the full longitudinal envelope can
    // reach the newly physical donor stock, not when the cart centre does.
    // The ridge also carries the native rail head geometry. Sweep with
    // the same actual chassis as the already admitted donor steel.
    const bankSweep=!!o.pointDrive||!!o.intertieCapture||!!heads||!!trunk&&Math.max(a,b)+railCartPreset.occupiedHalfM+.022>=trunk.donorStockStartM||!!bank&&Math.min(a,b)<=west.sM+railCartPreset.occupiedHalfM||
      !!o.jadeMouth&&Math.min(a,b)<=o.jadeMouth.boundary+railCartPreset.occupiedHalfM||
      !!o.lap&&!!turnout?.choice.branchOwns(Math.max(a,b));
    const wide=bankSweep||!!shaft&&(Math.min(a,b)>shaft.centerM+6.2||Math.max(a,b)<shaft.centerM-6.2);
    const bodyShape=wide?bankBody:shape;
    const trunkStop=(c:R.Collider)=>{if(c.handle!==trunk?.buffer.handle)return null;
      trunkBufferReads++;return "m02.mirror-trunk.true-end-buffer";};
    let prev=at;
    for(let j=1;j<=count;j++){
      const f=railFrame(lane.at(a+(b-a)*j/count)),start=pos(prev,wide),to=pos(f,wide);
      const hit=world.castShape(start,prev.q,to.clone().sub(start),bodyShape,.022,1,true,
       undefined,undefined,undefined,undefined,solid);
      shapeQueries++;
      if(hit){sample?.observe?.(a,b,"shape-cast",hit.collider);encounter(hit.collider);recordBankContact(hit.collider,a,b,bankSweep);return {freeM:length*(j-1+T.MathUtils.clamp(hit.time_of_impact,0,1))/count,blockerId:trunkStop(hit.collider)??(hit.collider.handle===o.jadeMouth?.buffer.handle?"m02.jade-mouth.physical-buffer":hit.collider.handle===bank?.stop.handle?westBufferId:null)??sampleBlocker(hit.collider)??(hit.collider.handle===turnout?.endBuffer?"s43.physical-end-buffer":"m02.visible.obstruction")};}
      const overlap=world.intersectionWithShape(to,f.q,bodyShape,undefined,undefined,undefined,undefined,solid);
      if(overlap){sample?.observe?.(a,b,"intersection",overlap);encounter(overlap);recordBankContact(overlap,a,b,bankSweep);return {freeM:length*(j-1)/count,blockerId:trunkStop(overlap)??(overlap.handle===o.jadeMouth?.buffer.handle?"m02.jade-mouth.physical-buffer":overlap.handle===bank?.stop.handle?westBufferId:null)??sampleBlocker(overlap)??(overlap.handle===turnout?.endBuffer?"s43.physical-end-buffer":"m02.visible.obstruction")};}
      prev=f;
    }
    sample?.observe?.(a,b,"clear");
    return {freeM:length,blockerId:null};
  }
  if(turnout)turnout.bind(query);
  if(lift?.auditScope){
    const [from,to]=lift.auditScope;
    const steps=Math.ceil((to-from)/.17),hits:Record<string,{hit:AuditCollider|null;count:number;examples:unknown[]}>={};
    for(const sign of [1,-1])for(let i=0;i<steps;i++){
      const a=from+((sign>0?i:steps-i)/steps)*(to-from),b=a+sign*(to-from)/steps;
      auditHit=null;
      const result=query(a,b),hit=auditHit as AuditCollider|null;
      if(!result.blockerId)continue;
      const id=JSON.stringify(hit??result.blockerId),r=hits[id]??={hit,count:0,examples:[]};
      if(r.examples.length<5)r.examples.push({s:a,sign,edge:lane.at(a).edgeId,pose:lane.at(a).position,freeM:result.freeM});
      r.count++;
    }
    auditHit=null;
    const closedReceivingGate=query(from,from-2.15),gateDetails=auditHit;
    canvas.dataset.m02LiftApproachAudit=JSON.stringify({from,to,calls:2*steps,
      occupiedEnvelopeBottom,occupiedEnvelopeTop,hits:Object.values(hits),closedReceivingGate,gateDetails});
  }
  const stopControl=createM02NamedStopControl(platforms,stationToleranceM,!!sample,
    sample?.west?[sample.west.endM,sample.endM]:bank?[bank.cap,trunk?.stopM??east.sM]:trunk?[west.sM,trunk.stopM]:o.jadeMouth?[o.jadeMouth.limitM,east.sM]:undefined);
  let railS=o.pointDrive?east.sM:bankTrial?west.sM:lift?.line.homeM??(o.vehicleId?line.homeM:west.sM);
  let shaftReturnProved=false,shaftReturnStops=0;
  const limit=()=>{const b=stopControl.bounds(),lo=b.lower??sample?.west?.endM??bank?.cap??o.jadeMouth?.limitM??west.sM,hi=b.upper??sample?.endM??trunk?.stopM??east.sM;
    const b0=lift?lift.limits(lo,hi,railS):[lo,hi];
    if(shaft&&shaft.available()&&railS>=shaft.signal-1e-6){
      const reverseGuard=!shaftReturnProved&&railS>=shaft.reverse.stopM-1e-6?shaft.reverse.stopM:shaft.signal;
      b0[0]=Math.max(b0[0],reverseGuard);
    }
    if(shaft&&!shaft.available()&&railS<=shaft.signal+1e-6)b0[1]=Math.min(b0[1],shaft.signal);
    if(turnout?.front&&turnout.choice.view().selected==="west"&&railS>=turnout.joinM-2.7)
      return [b0[0],turnout.testEndM];
    return turnout?[b0[0],turnout.choice.limitFor(railS,b0[1])]:b0;};
  const originalLimitMps=o.pointDrive||shaft||turnout||sample||bank||trunk?1.15:railCartPreset.maxForwardMps;
  // No preferences may override a shaft, lift, automatic lap or dispatcher.
  const riderSpeedEnabled=import.meta.env.VITE_WS_M02_UNIFIED_RIDER_SPEED==="1"&&!shaft&&!lift&&!o.lap?.automatic;
  let riderSpeedSelection:number|null=null;
  const shaftRuntime=shaft?.bind(query,()=>vehicle,()=>busy());
  const vehicle:ReturnType<typeof createRailCart>=createRailCart(line,shaftRuntime?.probe??(turnout?turnout.ask:query),{fixedLane:"main",startM:railS,speedLimitMps:originalLimitMps,
    requestedSpeedMps:riderSpeedEnabled?(s,d,maximum)=>riderSpeedSelection===null||!mounted()?maximum:
      Math.min(riderSpeedSelection,railSpeedEnvelope(lane,s,d,maximum)):undefined,
    scopedStop:()=>lift||sample||trunk?limit()[1]:stopControl.bounds().upper,
    localReverse:{minimum:()=>limit()[0],maxMps:reverseCapMps},endContinuous:true,reverseContinuous:!!o.pointDrive||!!lift||!!sample||!!bank});
  const driver=createHoldDriver(vehicle,shaftRuntime?(v,sign)=>shaftRuntime.probe(v.s,v.s+sign*.12,"main").blockerId===null:sample?(v,sign)=>{
    const lower=sample.west?.endM,armed=sign===-1&&v.direction===1&&v.blockedBy==="m02.sample.physical-end-buffer"&&
        v.s>=sample.endM-.85&&v.s<=sample.endM||
      sign===1&&v.direction===-1&&v.blockedBy==="m02.sample.physical-west-buffer"&&lower!==undefined&&
        v.s>=lower&&v.s<=lower+.85;
    return armed&&query(v.s,v.s+sign*.40).blockerId===null;
  }:trunk||bank?(v,sign)=>{
     if(trunk&&sign===-1&&v.v===0&&v.direction===1&&v.s>=trunk.s&&v.blockedBy==="m02.mirror-trunk.true-end-buffer")
       return query(v.s,v.s-.40).blockerId===null;
     return !!bank&&sign===1&&v.v===0&&v.direction===-1&&v.blockedBy===westBufferId&&
       v.s>=bank.cap&&v.s<=bank.cap+.90&&query(v.s,v.s+.45).blockerId===null;
  }:turnout?.extended||o.jadeMouth?(v,sign)=>
     !!o.jadeMouth&&sign===1&&v.v===0&&v.blockedBy==="m02.jade-mouth.physical-buffer"&&query(v.s,v.s+.40).blockerId===null||
     !!turnout?.extended&&sign===-1&&v.blockedBy==="s43.physical-end-buffer"&&turnout.canRetreat(v.s):undefined,v=>autoLap?.view().status==="running"&&physicalAutomaticMarker(v)==="creep"),intent=holdIntent();
  let phase:Phase="walk",note="",elapsed=0,serial=0,mode:StopMode=lift?"MANUAL":"AUTO",chooseOpen=false;
  let from=new V(),to=new V(),anchor:WorldRailPlatform|null=null,renderWeight=0;
  let maxObservedStepM=0,motionSteps=0;
  const mounted=()=>phase==="ride";
  const busy=()=>phase!=="walk";
  const controls=document.createElement("section");if(o.combined)controls.hidden=true;else controls.id="m02-rail-controls";
  controls.classList.add("m02-transport-panel");
  controls.setAttribute("aria-label","铁路乘车控制");
  controls.innerHTML='<output aria-live="off"></output><div data-m02-actions><button data-m02="board" type="button">上车</button><button data-m02="forward" type="button" aria-label="按住前进">前进</button><button data-m02="back" type="button" aria-label="按住后退">后退</button><button data-m02="auto" type="button">自动前往</button><button data-m02="exit" type="button">下车</button></div>';
  document.body.append(controls);
  const output=controls.querySelector("output")!,key=(s:string)=>controls.querySelector<HTMLButtonElement>(`[data-m02="${s}"]`)!;
  let riderSpeedLabel:HTMLLabelElement|null=null;
  if(riderSpeedEnabled){
    riderSpeedLabel=document.createElement("label");
    riderSpeedLabel.dataset.m02SpeedPanel="1";riderSpeedLabel.hidden=true;
    const slider=document.createElement("input");slider.type="range";slider.min=String(cruiseMinMps);slider.step=".05";
    slider.max=String(originalLimitMps);slider.value=String(originalLimitMps);slider.dataset.m02="speed";
    slider.setAttribute("aria-label","目标车速（米每秒）");
    const read=document.createElement("span");read.textContent=originalLimitMps.toFixed(2)+" m/s";
    riderSpeedLabel.append("目标车速 ",slider,read);output.after(riderSpeedLabel);
    slider.oninput=()=>{
      if(!mounted()||!o.uiAvailable())return;
      riderSpeedSelection=speedChoice(slider.valueAsNumber,originalLimitMps,riderSpeedSelection??originalLimitMps);
      read.textContent=riderSpeedSelection.toFixed(2)+" m/s";
    };
  }
  const chooser=document.createElement("div");chooser.dataset.m02Picker="true";chooser.hidden=true;controls.prepend(chooser);
  const button=(text:string,handler:()=>void)=>{
    const b=document.createElement("button");b.type="button";b.textContent=text;b.onclick=handler;chooser.append(b);return b;
  };
  const liftKey=document.createElement("button");liftKey.type="button";liftKey.dataset.m02="lift";liftKey.textContent="启动升降机";liftKey.hidden=true;
  if(lift)key("exit").before(liftKey);
  const pointsKey=o.pointDrive?document.createElement("button"):null;
  if(pointsKey){
    pointsKey.type="button";pointsKey.dataset.m02="points";key("exit").before(pointsKey);
    pointsKey.onclick=()=>{
      if(!mounted()||!o.uiAvailable()||vehicle.view().v!==0)return;
      intent.clear();stopControl.cancel();driver.park();
      o.pointDrive!.select({...vehicle.view(),body:obstacle});
    };
  }
  const turnoutKeys=turnout?(["main","west"] as const).map(side=>{
    const b=document.createElement("button");b.type="button";b.dataset.s43=side;b.textContent=side==="main"?"直行":"试验支线";b.hidden=true;
    b.onclick=()=>{if(!mounted()||!o.uiAvailable())return;cancelAutomatic();if(turnout.select(side)){intent.clear();driver.park();stopControl.cancel();chooseOpen=false;}};
    key("exit").before(b);return b;
  }):[];
  const shaftKeys=shaft?(["main","west"] as const).map(side=>{
    const b=document.createElement("button");b.type="button";b.dataset.m02Shaft=side;
    b.textContent=side==="main"?"← 潮汐廊原线":"↱ 载车井·银岭";b.hidden=true;
    b.onclick=()=>{
      const v=vehicle.view();
      if(!mounted()||!o.uiAvailable()||v.v!==0||Math.abs(v.s-shaft.signal)>.05)return;
      if(shaft.request(side)){intent.clear();driver.park();stopControl.cancel();chooseOpen=false;}
    };
    key("exit").before(b);return b;
  }):[];
  liftKey.onclick=()=>{cancelAutomatic();if(mounted()&&o.uiAvailable()&&lift?.request()){intent.clear();driver.park();note="";}};
  const autoMode=button("自动驾驶",()=>mode="AUTO"),manualMode=button("手动停靠",()=>mode="MANUAL");
  const destinations=platforms.map(p=>{
    const b=button(p.title,()=>{
      if(!mounted()||!o.uiAvailable()||turnout?.choice.branchOwns(vehicle.view().s)||lift&&!lift.canStop(vehicle.view().s,p.sM))return;
      const result=stopControl.choose(p.id,lift||bank&&vehicle.view().s<bankShift?"MANUAL":mode,vehicle.view());
      if(result==="REJECTED")return;
      note=result==="HERE"?"已在"+p.title:mode==="MANUAL"?"手动停靠已设定 · "+p.title:"";
      chooseOpen=false;intent.clear();driver.park();
    });b.dataset.m02Destination=p.id;return b;
  });
  autoMode.dataset.m02Mode="AUTO";manualMode.dataset.m02Mode="MANUAL";
  let via:string[]=[], final:string|null=null, round=false, list:string[]=[], editOpen=false, trip:"off"|"run"|"pause"="off", dwell=0;
  const editor=button("编辑巡航",()=>{editOpen=!editOpen;});
  editor.hidden=!through;
  const cruise=document.createElement("div");cruise.dataset.m02Cruise="1"; cruise.hidden=true; output.after(cruise);
  const create=(title:string,fn:()=>void)=>{const b=document.createElement("button");b.type="button";b.textContent=title;
    b.onclick=()=>{if(mounted()&&o.uiAvailable())fn();};cruise.append(b);return b;};
  const editable=()=>trip==="off"&&vehicle.view().v===0;
  const viaButtons=platforms.map(p=>create("途经 "+p.title,()=>{if(!editable())return;
    via=via.includes(p.id)?via.filter(x=>x!==p.id):[...via,p.id];}));
  const endButtons=platforms.map(p=>create("终点 "+p.title,()=>{if(editable())final=p.id;}));
  const roundButton=create("往返",()=>{if(editable())round=!round;});
  const loop=create("环线（当前未闭合）",()=>{});loop.disabled=true;
  const info=document.createElement("output");cruise.prepend(info);
  const halt=(keep:boolean)=>{
    if(trip==="off")return;
    trip=keep?"pause":"off";if(!keep)list=[];
    stopControl.cancel();intent.clear();driver.park();dwell=0;
    note=keep?"巡航暂停 · 停稳后重新确认":"巡航已结束";
  };
  const start=create("确认巡航",()=>{
    if(!vehicle.view().v&&trip==="pause"&&list.length){trip="run";note="";dwell=0;return;}
    const home=stationAt();
    if(!editable()||!home||!final||home.id===final||via.includes(home.id)||via.includes(final)){
      note="请在站台停稳，各途经站和终点不得重复";return;
    }
    list=[...via,final,...(round?[...via].reverse().concat(home.id):[])];
    trip="run";dwell=0;chooseOpen=false;editOpen=false;note="";intent.clear();driver.park();
  });
  const pause=create("暂停巡航",()=>halt(true));
  const abandon=create("取消巡航",()=>halt(false));

  for(const [id,sign] of [["forward",1],["back",-1]] as const){
    const b=key(id);b.onpointerdown=e=>{if(!mounted()||e.button!==0||!o.uiAvailable())return;
      e.preventDefault();b.setPointerCapture(e.pointerId);cancelAutomatic();halt(false);stopControl.hand(sign);chooseOpen=false;note="";intent.press("p:"+e.pointerId,sign);};
    const release=(e:PointerEvent)=>intent.release("p:"+e.pointerId);
    b.onpointerup=b.onpointercancel=b.onlostpointercapture=release;
  }
  const floorHandles=new Map([...i.floors].map(([id,s])=>[id,new Set([...s].map(c=>c.handle))]));
  function stationAt(){
    const v=vehicle.view();
    if(v.v===0&&o.lap&&Math.abs(v.s-o.lap.endM)<=stationToleranceM){
      const existing=platforms.find(p=>p.id===o.lap!.homeId);
      return existing?{...existing,sM:o.lap.endM}:null;
    }
    return v.v===0&&(!turnout||turnout.choice.mayExit(v.s))?platforms.find(p=>Math.abs(v.s-p.sM)<=stationToleranceM)??null:null;
  }
  function stationFoot(p:WorldRailPlatform){
    const point=new V(...p.center),start=point.clone().addScaledVector(up,.35),owned=floorHandles.get(p.id);
    const floor=world.castRayAndGetNormal(new R.Ray(start,down),.72,true,undefined,undefined,undefined,undefined,c=>!!owned?.has(c.handle));
    if(!floor||floor.normal.y<.84)return null;
    // This private interlayer service saves the supported passenger stance.
    // Its original station floor and the cold World.restore ray must have
    // the same canonical clearance. Do not touch other service datums.
    point.y=start.y-floor.timeOfImpact+(shaft?standingSpawnClearanceM:.015);
    if(world.intersectionWithShape(point.clone().addScaledVector(up,.907),upright,cargo,undefined,undefined,undefined,undefined,solid))return null;
    return point;
  }
  function seat(alpha=1){
    const f=railFrame(vehicle.at(alpha));
    return new V(-.18,.999,0).applyQuaternion(f.q).add(f.p);
  }
  let receivingHold:ReceivingHold|null=null;
  const available=()=>{
    if(receivingHold||phase!=="walk"||o.claimBlocked?.()||!o.uiAvailable()||!phys.grounded||game.fly||game.climb||game.swim||game.air)return null;
    const p=stationAt();
    if(!p||game.p.distanceTo(new V(...p.center))>1.36)return null;
    // Accept useful room along the platform, not a tiny pixel hunt, but a
    // player outside it or standing on an overlapping surface cannot board.
    const origin=game.p.clone().addScaledVector(up,.30),owned=floorHandles.get(p.id);
    const contact=world.castRayAndGetNormal(new R.Ray(origin,down),.48,true,
      undefined,undefined,undefined,undefined,c=>!!owned?.has(c.handle));
    if(!contact||contact.normal.y<.84||Math.abs(contact.timeOfImpact-.30)>.09)return null;
    const foot=stationFoot(p);
    if(!foot||game.p.distanceTo(foot)>1.36)return null;
    return {p,foot};
  };
  function transferClear(a:T.Vector3,b:T.Vector3,p:WorldRailPlatform){
    const filter=(c:R.Collider)=>solid(c)&&!floorHandles.get(p.id)?.has(c.handle);
    let old=a.clone().addScaledVector(up,.897);
    // Game-grade single-step climb. Sweep physically between neighboring
    // samples; never warp across a collider or accept a horizontal void.
    for(let j=1;j<=8;j++){
      const f=j/8,next=a.clone().lerp(b,f).addScaledVector(up,.897+.20*Math.sin(Math.PI*f));
      if(world.castShape(old,upright,next.clone().sub(old),cargo,.01,1,true,undefined,undefined,undefined,undefined,filter))return false;
      old=next;
    }
    return true;
  }
  function board(){
    const k=available();if(!k)return false;
    const s=seat();
    if(!transferClear(game.p,s,k.p)){o.toast("站台与矿车之间有障碍");return false;}
    o.clearFootInput();o.save();phase="board";serial++;elapsed=0;anchor=k.p;stopControl.cancel();chooseOpen=false;
    from=game.p.clone();to=s;
    intent.clear();driver.park();phys.capsule.setEnabled(false);
    game.queue.length=0;game.hold=-1;game.action="idle";game.anim="idle";game.strike=0;game.v.setScalar(0);
    return true;
  }
  key("board").onclick=board;
  key("exit").onclick=()=>{
    cancelAutomatic();
    if(!mounted()||!o.uiAvailable())return;
    halt(false);
    if(turnout&&!turnout.choice.mayExit(vehicle.view().s)&&!(o.lap&&stationAt()?.id===o.lap.homeId)){note="封闭试验段 · 禁止下车";canvas.dataset.s43ExitRefused="closed-test";return;}
    const p=stationAt();
    if(!p){if(bank&&vehicle.view().s<bankShift)canvas.dataset[silver?"m02SilverWestExitRefused":"m02JadeBankExitRefused"]="closed";if(sample)canvas.dataset.m02SampleExitRefused="closed";note=sample?"封闭施工样段 · 请返航至试车乘降台":"请先在任一站台停稳再下车";stopControl.cancel();chooseOpen=false;intent.clear();driver.park();return;}
    const foot=stationFoot(p),s=seat();
    if(!foot||!transferClear(s,foot,p)){note="站台落点暂不安全";return;}
    phase="exit";serial++;elapsed=0;anchor=p;from=s;to=foot;
    stopControl.cancel();chooseOpen=false;intent.clear();driver.park();
  };
  key("auto").onclick=()=>{
    cancelAutomatic();
    if(!mounted()||!o.uiAvailable())return;
    if(sample){
      if(!sample.west)return;const v=vehicle.view();
      if(v.v!==0||stationAt())return;intent.clear();driver.park();
      stopControl.choose(west.id,"MANUAL",v);return;
    }
    if(trip==="run"){halt(true);return;}
    if(trip==="pause"){chooseOpen=!chooseOpen;return;}
    const active=stopControl.view();
    if(active){stopControl.cancel();chooseOpen=false;editOpen=false;intent.clear();driver.park();note="已取消停靠";return;}
    if(platforms.length>2){chooseOpen=!chooseOpen;if(!chooseOpen)editOpen=false;return;}
    const v=vehicle.view(),target=v.s>(west.sM+east.sM)/2?west:east;
    stopControl.choose(target.id,"AUTO",v);
    note="";intent.clear();driver.park();
  };
  function clear(){
    cancelAutomatic();
    halt(true);
    intent.clear();driver.park();chooseOpen=false;
    if(stopControl.view()){stopControl.cancel();note="已停用到站指令";}
  }
  window.addEventListener("blur",clear);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)clear();});
  function keyEvent(e:KeyboardEvent,down:boolean){
    if(!busy()||!o.uiAvailable())return false;
    // Only the selected riding locomotion commands are owned here.
    const sign=e.code==="ArrowUp"||e.code==="KeyW"?1:e.code==="ArrowDown"||e.code==="KeyS"?-1:0;
    if(sign&&mounted()){
      if(down&&!e.repeat){cancelAutomatic();halt(false);stopControl.hand(sign);chooseOpen=false;intent.press("k:"+e.code,sign);note="";}
      else if(!down)intent.release("k:"+e.code);
      return true;
    }
    if(e.code==="KeyF"&&down&&mounted()){key("exit").click();return true;}
    return /^(Key[WASDZF]|Space|ShiftLeft|ShiftRight|KeyE|KeyQ|KeyR)$/.test(e.code);
  }
  const lap=o.lap;
  const autoLap=lap?.automatic&&turnout&&lift?.automaticState?automaticLapHost(
    {...lap.automatic,finishM:lap.endM},{strictNativeWest:true,requestLift:()=>lift.request(),requestWest:()=>turnout.select("west"),
    recheckWestStop:q=>turnout.ask(q.s,q.s+.4,"main").blockerId===null}):null;
  let hostTick=0;
  function cancelAutomatic(){if(autoLap?.view().status==="running"){autoLap.cancel();driver.park();}}
  function physicalAutomaticMarker(v:ReturnType<typeof vehicle.view>){
    const native=turnout?.automaticState(),pin=lap?.automatic;
    if(!native||!pin||!turnout||!mounted()||native.revoked||native.active||!obstacle.isValid()||!obstacle.isEnabled()||obstacle.isSensor()||
       !lift?.automaticState||lift.automaticState(v.s)!=="rail")return "hold";
    return classifyS43AutomaticMarker({joinM:turnout.joinM,vehicle:pin.vehicle,s:v.s,v:v.v,dry:o.dryRail?.()===true,
      blocker:v.blockedBy??null,selected:native.route.selected,pending:native.route.pending,authorized:native.route.authorized,
      observation:native.read},(a,b)=>{const p=turnout.ask(a,b,"main");return p.blockerId===null&&p.freeM>=b-a-1e-6;});
  }
  function sampleAutomatic():AutoLapSample|null{
    const pin=lap?.automatic,v=vehicle.view(),n=turnout?.automaticState();
    if(!lap||!pin||!n||!lift?.automaticState)return null;
    const p=stationAt(),berth=!!p&&p.id===lap.homeId&&!!stationFoot(p);
    const r=n.read,c=n.route,marker=physicalAutomaticMarker(v);
    const west=n.active&&!n.revoked&&c.authorized&&r?.locked==="west"&&r.seated==="west"&&r.railProved&&!r.moving;
    const turnoutPhase:AutoLapSample["turnout"]=west?"west-verified":n.revoked?"late-or-unproved":
      r?.moving||c.pending==="west"||c.selected==="west"&&!n.active?"moving":
      marker==="request"?
       "stopped-at-main":v.s>=turnout!.joinM?"late-or-unproved":"before";
    return {hostTick,route:pin.route,vehicle:pin.vehicle,controllerRevision:serial,
      seat:mounted()&&obstacle.isValid()&&obstacle.isEnabled()&&!obstacle.isSensor(),dry:o.dryRail?.()===true,
      s:v.s,v:v.v,braking:v.arm==="brake",atOrigin:berth&&Math.abs(v.s-pin.originM)<=stationToleranceM,
      atDestination:berth&&west&&!v.blockedBy&&Math.abs(v.s-lap.endM)<=stationToleranceM,
      lift:lift.automaticState(v.s),turnout:turnoutPhase,blocker:marker==="creep"?null:v.blockedBy??null,
      westRead:{tick:r.tick,vehicle:r.vehicleId,s:r.cartM,v:r.speedMps,braking:r.brakeHeld,occupied:r.occupied,
       stage:n.stage,goal:n.goal,seated:r.seated,locked:r.locked,moving:r.moving,rail:r.railProved,
       selected:c.selected,pending:c.pending,active:n.active,revoked:n.revoked,authorized:c.authorized}};
  }
  if(autoLap){
    const b=document.createElement("button");b.type="button";b.dataset.m02="one-lap";b.textContent="自动一圈（施工测试）";
    b.hidden=true;key("exit").before(b);
    b.onclick=()=>{
      if(!mounted()||!o.uiAvailable())return;
      if(autoLap.view().status==="running"){cancelAutomatic();return;}
      intent.clear();driver.park();stopControl.cancel();halt(false);
      const q=sampleAutomatic();if(q)autoLap.start(q);
    };
  }
  function tick(dt:number){
    if(!busy())return false;
    game.prev.copy(game.p);game.v.setScalar(0);game.anim="idle";game.traversalAnim=undefined;
    game.fly=game.glide=game.swim=game.climb=game.air=false;
    game.time+=dt;
    if(phase==="ride"){
      const moving=vehicle.view();
      if(trip==="run"&&!stopControl.view()){
        if(moving.blockedBy){halt(true);}
        else if(list.length&&moving.v===0){
          dwell=Math.max(0,dwell-dt);
          if(dwell===0){
            const v=stopControl.choose(list[0],"AUTO",moving);
            if(v==="REJECTED")halt(true);
            else if(v==="HERE"){list.shift();dwell=1.1;if(!list.length)trip="off";}
            else note="";
          }
        }
      }
      const sign=stopControl.desired(moving,intent.sign());
      hostTick++;
      const before=moving.s;
      if(shaft&&(sign===1||!shaft.available()))shaftReturnProved=false;
      turnout?.update(dt,{s:before,v:moving.v,arm:moving.arm,body:obstacle});
      o.jadeMouth?.update({s:before,v:moving.v,arm:moving.arm,body:obstacle});
      railS=before;
      const frame=railFrame(vehicle.at(1));
      const pointsHold=o.pointDrive&&!o.pointDrive.step(dt,{...moving,body:obstacle});
      const vertical=(shaftRuntime?.update??lift?.step)?.(dt,{s:before,v:moving.v,arm:moving.arm,position:frame.p,actor:game.p,seat:seat(),seated:true,body:obstacle});
      const running=autoLap?.view().status==="running";
      const proof=running?sampleAutomatic():null;
      const output=running?(proof?autoLap!.tick(proof):autoLap!.cancel()):sign;
      if(running&&output===0)driver.park();
      const reverseBrake=!!shaft&&sign!==1&&shaft.available()&&!shaftReturnProved&&moving.direction<0&&moving.v===0&&
        Math.abs(before-shaft.reverse.stopM)<1e-6;
      if(reverseBrake){
        // Same physical reverse stop as the native proof. Waiting with
        // brake applied cannot lend authority from an earlier journey.
        if(moving.arm==="brake"&&shaft!.reverse.confirmed()){
          shaftReturnProved=true;shaftReturnStops++;
          canvas.dataset.m02TideReverseBrake=JSON.stringify({s:before,brake:moving.arm,v:moving.v,observations:shaftReturnStops});
        }
        driver.park();
      }else if(pointsHold||vertical||autoLap?.view().awaitingWest&&moving.v===0){intent.clear();driver.park();}
      else {driver.apply(output,dt);vehicle.step(dt);}
      if(autoLap)canvas.dataset.m02AutomaticLap=JSON.stringify(autoLap.view());
      railS=vehicle.view().s;
      const v=vehicle.view();
      const d=Math.abs(v.s-before);
      if(d){motionSteps++;maxObservedStepM=Math.max(maxObservedStepM,d);}
      const arrival=stopControl.atRest(v);
      if(arrival){
        note=arrival.title+" · 已到站";intent.clear();driver.park();
        if(trip==="run"&&list[0]===arrival.id){list.shift();dwell=1.1;if(!list.length){trip="off";note=arrival.title+" · 巡航完成";}}
      }else if(trip==="run"&&v.blockedBy&&v.v===0)halt(true);
      game.p.copy(seat());
    }else{
      elapsed=Math.min(transferS,elapsed+dt);
      const u=T.MathUtils.smoothstep(elapsed,0,transferS);
      game.p.copy(from).lerp(to,u).addScaledVector(up,.20*Math.sin(Math.PI*u));
      if(elapsed>=transferS){
        if(phase==="board"){phase="ride";note="";renderWeight=1;}
        else{
          // Recheck footing at the real final phase, rather than retaining a
          // successful result from a previous frame/world chunk.
          const foot=anchor&&stationFoot(anchor);
          if(!foot||foot.distanceTo(to)>.045){phase="ride";game.p.copy(seat());note="站台暂被占用，仍在车上";}
          else{
            game.p.copy(foot);game.prev.copy(foot);phase="walk";renderWeight=0;
            o.clearFootInput();o.releasePhysics(foot);
            if(shaft&&anchor)canvas.dataset.m02ShaftDismount=JSON.stringify({id:anchor.id,xyz:foot.toArray(),
              capsuleEnabled:phys.capsule.isEnabled(),stanceM:standingSpawnClearanceM});
            o.save();return true;
          }
        }
      }
    }
    o.seatedPhysics(game.p,game.time);
    return true;
  }
  const saved:[T.Object3D,T.Quaternion,T.Vector3][]=[];
  const stylize=(n:string,x:number,y=0,z=0,s=1)=>{
    const b=hero.bone(n);saved.push([b,b.quaternion.clone(),b.scale.clone()]);
    b.rotation.set(x,y,z);b.scale.y*=s;
  };
  function restoreHero(){
    for(const [b,q,s] of saved){b.quaternion.copy(q);b.scale.copy(s);}saved.length=0;
  }
  function draw(alpha:number){
    const p=railFrame(vehicle.at(alpha)),inverted=p.q.clone().invert(),v=vehicle.view();
    model.position.copy(p.p);model.quaternion.copy(p.q);
    for(const {x,bogie,spins} of wheelParts){
      const f=railFrame(vehicle.at(alpha,x));
      bogie.position.copy(f.p).sub(p.p).applyQuaternion(inverted);bogie.quaternion.copy(inverted).multiply(f.q);
      for(const w of spins)w.quaternion.setFromAxisAngle(wheelAxle,-(v.travelM-(1-alpha)*(v.s-v.prev))/railCartPreset.wheelRadiusM).multiply(wheelUpright);
    }
    // Use the same world, never an extra stepping body for the cart. The
    // avatar sees its real stationary shell as an obstacle once off-board.
    const renderedS=v.prev+(v.s-v.prev)*alpha;
    if(renderedS!==lastObstacleS||p.p.y!==lastObstacleY){
      const c=p.p.clone().addScaledVector(p.u,.63);
      obstacle.setTranslation(c);obstacle.setRotation(p.q);world.updateSceneQueries();
      lastObstacleS=renderedS;lastObstacleY=p.p.y;
    }
    if(!busy())return;
    renderWeight=phase==="ride"?1:phase==="board"?elapsed/transferS:1-elapsed/transferS;
    if(renderWeight>0){
      const q=new Q().setFromAxisAngle(up,-Math.PI/2);
      q.premultiply(p.q);hero.root.quaternion.slerp(q,renderWeight);
      stylize("chest",-.14);stylize("tail",-1.02,-.21);stylize("tips",-.65,.08);stylize("hem",.055,0,0,.34);
      for(const s of [-1,1]){stylize("thigh"+s,1.52,0,s*.055);stylize("calf"+s,-1.43);stylize("foot"+s,-.09);
        stylize("ribbon"+s,-1.03,0,s*.06);stylize("arm"+s,.63,0,s*.13);stylize("fore"+s,.83);}
      for(const [b,r,scale] of saved){b.quaternion.slerp(r,1-renderWeight);b.scale.lerp(scale,1-renderWeight);}
      const pelvis=hero.bone("pelvis").getWorldPosition(new V());
      hero.root.position.addScaledVector(seat(alpha).sub(pelvis),renderWeight);
    }
  }
  function updateUI(active=true,suppress=false){
    if(o.combined){
      if(!active){controls.hidden=true;controls.removeAttribute("id");return;}
      controls.id="m02-rail-controls";
    }
    const berth=suppress?null:available(),v=vehicle.view();
    const visible=o.uiAvailable()&&(busy()||!!berth);
    controls.hidden=!visible;
    document.body.classList.toggle("m02-riding",busy()&&visible);
    key("board").hidden=!berth;
    if(riderSpeedLabel)riderSpeedLabel.hidden=!mounted()||!visible;
    if(autoLap){const b=controls.querySelector<HTMLButtonElement>('[data-m02="one-lap"]');if(b)b.hidden=!mounted();}
    for(const id of ["forward","back","auto","exit"])key(id).hidden=!mounted()||id==="auto"&&!!sample&&!sample.west;
    if(pointsKey){
      pointsKey.textContent=o.pointDrive!.button(v.s);
      pointsKey.hidden=!mounted()||!pointsKey.textContent;
      pointsKey.disabled=v.v!==0;
    }
    for(const b of turnoutKeys){
      b.hidden=!mounted()||v.s<turnout!.joinM-2.7||v.s>turnout!.joinM-1.7;
      b.disabled=v.v!==0;
    }
    for(const b of shaftKeys){
      b.hidden=!mounted()||Math.abs(v.s-shaft!.signal)>.36;
      b.disabled=v.v!==0||Math.abs(v.s-shaft!.signal)>.05;
      b.setAttribute("aria-pressed",String((b.dataset.m02Shaft==="west")===shaft!.available()));
    }
    shaft?.publish();
    if(lift){
      key("auto").hidden=!mounted()||!platforms.some(p=>lift.canStop(v.s,p.sM));
      liftKey.hidden=!mounted()||!lift.available();
      autoMode.hidden=manualMode.hidden=true;
      if(turnout&&turnout.choice.view().selected==="west")key("auto").hidden=true;
    }
    const request=stopControl.view(),target=request?.station;
    chooser.hidden=!mounted()||!chooseOpen||trip!=="off";
    cruise.hidden=!through||!mounted()||(trip==="off"&&!(chooseOpen&&editOpen));
    const can=editable();
    for(const [j,p] of platforms.entries()){
      viaButtons[j].hidden=!can;viaButtons[j].disabled=!can;viaButtons[j].setAttribute("aria-pressed",String(via.includes(p.id)));
      endButtons[j].hidden=!can;endButtons[j].disabled=!can;endButtons[j].setAttribute("aria-pressed",String(final===p.id));
    }
    roundButton.hidden=!can;loop.hidden=!can;roundButton.disabled=!can;roundButton.setAttribute("aria-pressed",String(round));
    start.hidden=trip==="run";start.disabled=v.v!==0;pause.hidden=trip!=="run";abandon.hidden=trip==="off";
    info.textContent=(trip!=="off"?list:[...via,...(final?[final]:[])]).map(x=>platforms.find(p=>p.id===x)?.title).join(" → ");
    if(through)canvas.dataset.m02Cruise=trip;
    autoMode.setAttribute("aria-pressed",String(mode==="AUTO"));manualMode.setAttribute("aria-pressed",String(mode==="MANUAL"));
    for(const [j,p] of platforms.entries()){
      destinations[j].hidden=!!lift&&!lift.canStop(v.s,p.sM);
      destinations[j].disabled=v.v===0&&Math.abs(v.s-p.sM)<=stationToleranceM;
    }
    key("auto").textContent=sample?.west?"设试车台为停车点":trip==="run"?"暂停巡航":trip==="pause"?"查看巡航":request?(request.mode==="AUTO"?"退出自动":"取消手动停靠"):
      lift?"手动停靠":platforms.length>2?"选择站点":"自动到"+(v.s>(west.sM+east.sM)/2?west.title:east.title);
    output.textContent=busy()?(phase==="ride"?Math.abs(v.v).toFixed(2)+" m/s · "+(v.blockedBy
      ?v.blockedBy==="s43.physical-end-buffer"?"已到实体试验限位 · 禁止下车":v.blockedBy==="m02.track.unsupported-seam"?"接缝承托异常 · 已制动":"路线上有实体障碍 · 已制动"
      :request?.phase==="settle"?"正在制动 · 停稳后前往 "+request.station.title:
        (shaft&&Math.abs(v.s-shaft.reverse.stopM)<.001&&!shaftReturnProved&&v.direction<0?
          "回程岔口 · 停稳验锁":lift?.text()||note||(turnout&&turnout.choice.view().selected==="west"&&v.s>turnout.testEndM-.85?"封闭试验限位 · 禁止下车":""))||(target?(request?.mode==="MANUAL"?"手动停靠 ":"自动前往 ")+target.title:v.direction<0?"后退":"前进")):phase==="board"?"正在上车":"正在下车"):
      berth?berth.p.title+" · 矿车已停稳":"";
    bankState();
    const currentFrame=vehicle.at(1),d=canvas.dataset;
    d.m02RidePhase=phase;d.m02Cart=currentFrame.position.map(x=>x.toFixed(5)).join(",");
    d.m02RailS=v.s.toFixed(5);d.m02Speed=v.v.toFixed(5);
    if(sample?.audit)d.m02NorthBoreClearance=JSON.stringify(sample.audit());
    if(sample)d.m02ReturnPhysical=JSON.stringify({railChecks:sampleRailChecks,maxHeadError:sampleRailMaxError});
    if(heads)d.m02RidgeHeads=JSON.stringify(heads.measurements());
    d.m02RailMotion=[motionSteps,maxObservedStepM.toFixed(8)].join(",");d.m02Station=stationAt()?.id??"";
    d.m02Player=game.p.toArray().map(x=>x.toFixed(5)).join(",");
    d.m02Feet=String(phys.grounded);d.m02AvatarCollider=String(phys.capsule.isEnabled());
    d.m02CanBoard=String(!!berth);d.m02Queries=String(shapeQueries);d.m02RideRevision=String(serial);
    if(i.templateRailSeams||fixedSeams.length)d.m02SeamWitness=[seamMeasurements,maxSeamErrorM.toFixed(7)].join(",");
    if(request)d.m02StopMode=request.mode;else delete d.m02StopMode;
    if(v.blockedBy)d.m02Blocker=v.blockedBy;else delete d.m02Blocker;
    if(target)d.m02Target=target.id;else delete d.m02Target;
  }
  function map():{index:typeof idx;atlas:typeof liveRegion.atlas;dynamic:RailAtlasLive}{
    if(shaftRuntime)return shaftRuntime.map();
    const v=vehicle.view(),a=vehicle.at(1),state=stopControl.view();
    const target=state?.phase==="armed"?state.station:null, atlas=through?.atlas??liveRegion.atlas;
    const selected=!lift&&v.s>=bankShift&&target&&Math.abs(target.sM-v.s)>.001
      ?through?through.selected(v.s-bankShift,target.sM-bankShift,mapGate()):[{runId:run.id,fromM:v.s,toM:target.sM}]:[];
    return {index:idx,atlas,dynamic:{id:atlas.id,revision:atlas.revision,scope:"world",
      vehicles:[{id:lift?.line.id??o.vehicleId??spec.id+".cart",layer:run.layer,position:a.position,forwardXZ:[a.tangent[0],a.tangent[2]]}],selected}};
  }
  // The native map pauses simulation. Keep any accepted destination but
  // never carry a manual contact across the pause/open overlay.
  const pauseManual=()=>{cancelAutomatic();intent.clear();chooseOpen=false;if(stopControl.view()?.mode!=="AUTO")driver.park();};
  // A parked receiver is a native cart with its original controller and
  // body. This port does not open a cap, give a route, or make a new cart.
  if(o.saddleReceivingHold&&o.combined&&spec.id==="m02.silver-foothills"&&
     import.meta.env.VITE_WS_M02_UNIFIED==="1"&&
     import.meta.env.VITE_WS_M02_SADDLE_COMMISSION==="5d8f631dd74b1c8e2cc9dc75cd6946565e6582fe6f1ba1cdfd0d74589fac64cd"){
    const site=platforms.find(p=>p.id==="m02.north-ring.pine");
    if(!site)throw Error("Saddle receiver's approved parking berth is missing");
    const sealed=(w:()=>boolean)=>{try{return w()===true;}catch{return false;}};
    o.saddleReceivingHold(Object.freeze({acquire:(body,approachClear,closedToApproaches)=>{
      if(receivingHold||body!==obstacle||!sealed(closedToApproaches))return null;
      const parked=()=>{
        const v=vehicle.view(),f=railFrame(vehicle.at(1)),p=body.translation();
        const center=f.p.clone().addScaledVector(f.u,.63),q=body.rotation();
        return !busy()&&v.v===0&&v.arm==="brake"&&Math.abs(v.s-site.sM)<=.004&&
          !stopControl.view()&&trip==="off"&&body.isValid()&&body.isEnabled()&&!body.isSensor()&&
          center.distanceTo(new V(p.x,p.y,p.z))<=.004&&Math.abs(f.q.dot(new Q(q.x,q.y,q.z,q.w)))>.99999;
      };
      if(!body.isValid()||!parked()||!sealed(approachClear))return null;
      const ticket:ReceivingHold=Object.freeze({
        valid:()=>receivingHold===ticket&&body.isValid()&&parked()&&sealed(approachClear),
        release:()=>{
          if(receivingHold!==ticket||!sealed(closedToApproaches))return false;
          receivingHold=null;return true;
        },
      });
      receivingHold=ticket;
      return ticket;
    }}));
  }
  return {board,tick,draw,updateUI,keyEvent,mounted,busy,restoreHero,map,clear,pauseManual,canBoard:()=>!!available(),state:()=>vehicle.view(),
    liveLayer:()=>mounted()?shaftRuntime?.layer()??null:null};
}
