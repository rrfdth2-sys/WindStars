// Exact surveyed field assembly. Defaults to the sealed preflight; the
// separately compiled manual touch trial has no world routing edge.
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import raw from "../../studio/examples/m02/meadow-jade-lift.geometry.json";
import {mountM02Landscape as baseLandscape,type CandidateGroundBake} from "./m02-world-entry";
import {mountM02LoadedLiftDevice} from "./m02-loaded-lift-device";
import {compileFixedRailLane,type RailEdge,type RailLine,type RailVec} from "./rail-line";
import {railFrame} from "./rail-volume";
import {mountRailTrack,type RailPart} from "./rail-fixed-track";
import {mountClosedBeam} from "./m02-template-structures";
import {mountM02Earthwork,type EarthStrip,type EarthRow} from "./m02-earthwork-mount";
import {loadedThroughRail} from "./m02-lift-through";
import {mountWorldRail,type JadeMouthWitness,type WorldRailPlatform} from "./m02-world-ride";
import type {RailRegionSpec} from "./rail-region";
import {firstWorldRailInput} from "./m02-world-entry";
import {compileM02ThroughService} from "./m02-through-service";
import {composeRailServiceAtlas} from "./rail-service-atlas";
import {mountJadeReturnInfrastructure} from "./m02-jade-west-return-entry";
import farmRoute from "../../studio/examples/m02/village-south-extension.route.json";
import farmGround from "../../studio/examples/m02/village-south-extension.earthwork.json";
import {s43Requested,mountS43InG} from "./m02-s43-install";
import portal from "../../studio/examples/m02/jade-s43-return-bridge-portal.candidate.json";
import originalS43 from "../../studio/examples/m02/creekwind-return-foothill-s43.candidate.json";
import {compileMeasuredReturnCircuit} from "./m02-return-circuit-shape";
import type {S43Observation} from "./m02-s43-scoped-route";
import type {Bench} from "../../studio/forge/m02-earthwork";

const g=raw.lift,Y=new T.Vector3(0,1,0);
const vec=(p:readonly number[])=>new T.Vector3(p[0],p[1],p[2]);
const returnCold=import.meta.env.VITE_WS_U01_RETURN_COLD,pilot=!!import.meta.env.VITE_WS_U01_RETURN_MOUTH_PILOT,
  both=import.meta.env.VITE_WS_U01_RETURN_MOUTH_PILOT==="both",lapMode=import.meta.env.VITE_WS_U01_RETURN_MOUTH_PILOT==="lap";
let closedAsset:Awaited<ReturnType<typeof import("./m02-return-unified-closed").prepareUnifiedReturn>>|null=null;
export async function mountM02Landscape(isolatedBake?:CandidateGroundBake){
 if(import.meta.env.VITE_WS_U01_G_MANUAL_LIFT!=="1"||raw.stage!=="RAPIER_STATIC_SITE_GEOMETRY"||
   raw.benches.length!==1||raw.benches[0].stopId!=="m02.meadow-jade.upper-cut"||raw.benches[0].maxCutM>.8)
   throw Error("M02 loaded field preflight requires sealed isolated geography");
 if(returnCold){
   const {prepareUnifiedReturn,closedReturnSourceSHA,closedReturnWeldSHA}=await import("./m02-return-unified-closed");
   const {height,mountUnifiedReturnOpenings}=await import("../land");
   if(returnCold!==(lapMode?closedReturnWeldSHA:closedReturnSourceSHA))throw Error("Invalid closed commissioned source");
   const response=await fetch("./v01f/return-closed.json",{redirect:"error",mode:"same-origin"});
   if(!response.ok)throw Error("Missing exact compiled return construction");
   closedAsset=await prepareUnifiedReturn(await response.arrayBuffer(),height);
   mountUnifiedReturnOpenings(closedAsset.cuts.groups.map(q=>q.cells));
   if(lapMode){
     // The exact two previous local scenery adjustments are candidate-only.
     // The Pine_2 north reserve, existing world layout and old S4 stay source-owned.
     const {mountSampleStoneRelocation}=await import("../world/scenery");
     mountSampleStoneRelocation(portal.cut.sceneryMove[0]);
   }
 }
 baseLandscape(raw.benches as unknown as readonly Bench[],isolatedBake);
}
type Host=Omit<Parameters<typeof mountWorldRail>[0],"spec"|"infrastructure">;
export async function openManualLiftWorldRail(host:Host,intertie?:(input:import("./m02-jade-mirror-entry").WestPin)=>Promise<Awaited<ReturnType<typeof mountWorldRail>>>){
 if(import.meta.env.VITE_WS_U01_G_MANUAL_LIFT!=="1")throw Error("Unapproved manual elevator entry");
 const geometry=new T.Group();geometry.name="m02.lift-field.manual";host.scene.add(geometry);
 const world=host.phys.world,box=new T.BoxGeometry(1,1,1),tone=new Map<number,T.MeshLambertMaterial>();
 const solids=new Map<number,string>();
 function material(c:number){
  if(!tone.has(c))tone.set(c,new T.MeshLambertMaterial({color:c}));
  return tone.get(c)!;
 }
 function solid(id:string,pt:T.Vector3,q:T.Quaternion,size:readonly number[],color:number,draw=true){
  if(draw){const m=new T.Mesh(box,material(color));m.position.copy(pt);m.quaternion.copy(q);m.scale.set(size[0],size[1],size[2]);m.name=id;geometry.add(m);}
  const c=world.createCollider(R.ColliderDesc.cuboid(size[0]/2,size[1]/2,size[2]/2)
    .setTranslation(pt.x,pt.y,pt.z).setRotation(q));solids.set(c.handle,id);return c;
 }
 const civil=new Map<number,{pt:T.Vector3;q:T.Quaternion;s:T.Vector3}[]>();
 for(const p of raw.parts){
   const a=vec(p.from),b=vec(p.to),length=a.distanceTo(b),q=new T.Quaternion().setFromUnitVectors(Y,b.clone().sub(a).normalize());
   const pt=a.clone().lerp(b,.5),size:[number,number,number]=[p.widthM,length,p.zAxisDepthM],
    color=p.role==="foundation"?0x555a57:0x625d56;
   solid(p.id,pt,q,size,color,false);
   const batch=civil.get(color)??[];batch.push({pt,q,s:vec(size)});civil.set(color,batch);
 }
 for(const [color,batch] of civil){
   const mesh=new T.InstancedMesh(box,material(color),batch.length),m=new T.Matrix4();mesh.name="survey-civil";
   for(const [i,p] of batch.entries())mesh.setMatrixAt(i,m.compose(p.pt,p.q,p.s));
   mesh.computeBoundingSphere();geometry.add(mesh);
 }
 const top=raw.strips[0],bottom=raw.strips[1];
 const topBridge=mountClosedBeam(geometry,host.phys,top.id,top.rows as unknown as readonly EarthRow[],.30);
 solids.set(topBridge.handle,top.id);
 const base=mountM02Earthwork(host.scene,host.phys,[bottom] as unknown as readonly EarthStrip[],[],true);
 for(const c of base.supports??[])solids.set(c.handle,bottom.id);
 const approachSteel=new Map<string,Set<number>>(),oldJadeHeads:R.Collider[]=[];
 function fixed(edges:readonly RailEdge[],id:string,steelOwnedByReplacement?:string){
  const running=new Set<number>();approachSteel.set(id,running);
  const lane=compileFixedRailLane("main",edges,.16,6,0);
  const route:RailLine={schema:"windstars.rail.gameplay.v1",id,gaugeM:1.06,maxGrade:.16,
   routes:{main:lane,siding:lane},switchM:lane.lengthM,homeM:0};
  const list=new Map<number,RailPart[]>();
  mountRailTrack(route,[],()=>false,true,null,p=>{
    if(p.kind==="support"||p.kind==="bed"||p.kind==="steel"&&p.id===steelOwnedByReplacement)return;
    const q=list.get(p.color)??[];q.push(p);list.set(p.color,q);
    if(p.kind==="steel"&&Math.abs(p.size[1]-.032)<.001){
     if(id.includes("scope.geometry"))running.add(solid(p.id+".running-head",p.position,p.rotation,p.size,p.color,false).handle);
     if(returnCold&&id==="m02.jade.running"&&closedAsset&&(!!intertie||
       p.position.distanceTo(new T.Vector3(...closedAsset.endpoints.west))<.96))
       oldJadeHeads.push(solid(p.id+".cold-native-head-mate",p.position,p.rotation,p.size,p.color,false));
    }
  },geometry);
  for(const [color,parts] of list){
    const i=new T.InstancedMesh(box,material(color),parts.length),m=new T.Matrix4();
    for(const [n,p] of parts.entries())i.setMatrixAt(n,m.compose(p.position,p.rotation,vec(p.size)));
    i.computeBoundingSphere();geometry.add(i);
  }
 }
 const upper=raw.upper.edges as unknown as readonly RailEdge[],lower=raw.lower.edges as unknown as readonly RailEdge[];
 fixed(upper,"m02.scope.geometry.upper");
 fixed(lower,"m02.scope.geometry.lower");
 const lift=mountM02LoadedLiftDevice(geometry,world,{
   id:"m02.lift.meadow-jade.engineering",measuredRiseM:g.verticalTravelM,deckLengthM:g.alternativeMovingDeck.lengthM,
   deckWidthM:g.alternativeMovingDeck.widthM,sweptHeadroomM:2.80,maxSpeedMps:1.2,accelerationMps2:.65,emergencyDecelMps2:1.05,
 },{
   center:[g.axisXZ[0],g.lowerOutsidePort[1],g.axisXZ[1]],forward:[1,0,0],
   low:{position:g.lowerOutsidePort as unknown as RailVec,tangent:[1,0,0],gaugeM:g.gaugeM},
   high:{position:g.upperOutsidePort as unknown as RailVec,tangent:[1,0,0],gaugeM:g.gaugeM},
 });
 // Force terrain tiles for an actual shaft sweep before the player arrives.
 // Initial normal movement uses the unchanged game streaming rules.
 host.phys.stream(new T.Vector3(g.axisXZ[0],0,g.axisXZ[1]));
 world.updateSceneQueries();
 const check=lift.auditExternalStroke(),names=check.hits.map(x=>{
  const handle=Number(x[x.length-2]);return [...x,solids.get(handle)??"old world / terrain"];
 });
 host.canvas.dataset.m02LiftField=JSON.stringify({
  status:"HOLD_NO_RAIL_CUSTODY",signedGeometry:"3b64e773737e9a921d35b6c9a8f1cc0547e029fc",
  parts:raw.parts.length,gaugeM:g.gaugeM,riseM:g.verticalTravelM,physicalSweep:check.physicallySwept,hits:names,
  pinState:lift.fixtures().berthLock,activeRailEdges:0
 });
 {
  if(check.hits.length)throw Error("Loaded route has physical stroke obstructions");
  const resident=closedAsset?await (async()=>{
   const {mountUnifiedReturnClosed}=await import("./m02-return-unified-closed");
   const {mountReturnMeshes}=await import("./m02-return-shared-mesh");
   const {localOpenTriangle,height}=await import("../land");
   const road=Array.from({length:13},(_,j)=>{
      const x=251.5+j*.75,z=132.006+Math.max(0,(x-251.5))*.0495;
      return new T.Vector3(x,height(x,z)+.52,z);
   });
   const probeRoad=()=>road.map(p=>world.castRay(new R.Ray(p,new T.Vector3(0,-1,0)),.82,true,undefined,undefined,host.phys.capsule)?.timeOfImpact??null);
   host.phys.stream(new T.Vector3(255.9,24.6,132.2));world.updateSceneQueries();
   const oldRoad=probeRoad();
   for(const group of closedAsset.cuts.groups){
     if(!group.cells.every(([x,z,k])=>localOpenTriangle(x,z,k)))throw Error("Closed terrain patch failed real installation");
     const source=group.mesh.map(m=>({...m,id:group.owner+"."+m.id}));
     if(source.length)mountReturnMeshes(host.scene,world,source,true);
   }
   const resident=mountUnifiedReturnClosed(host.scene,world,closedAsset);
   if(resident.seams.some(q=>!q.proved||!q.negativeWhenMissingMate))throw Error("Actual impacted scene has a failed matched steel seam");
   const roadAfter=probeRoad();
   if(roadAfter.some((d,j)=>d===null||oldRoad[j]===null||Math.abs(d-oldRoad[j]!)>.00005))
     throw Error("Cold return construction intersects the preserved actual cw-main surface");
   host.phys.stream(new T.Vector3(g.axisXZ[0],0,g.axisXZ[1]));world.updateSceneQueries();
   if(lift.auditExternalStroke().hits.length)throw Error("Cold return placed an obstruction in the original loaded lift stroke");
   return {...resident,terrainApplied:true,installed:true,cutHalves:closedAsset.cuts.cells,
      oldRoadRays:road.length,oldRoadMaxM:Math.max(...roadAfter.map((v,j)=>Math.abs(v!-oldRoad[j]!)))};
  })():null;
  const west=await mountJadeReturnInfrastructure(host),old=firstWorldRailInput(),farm=farmRoute.map as unknown as RailRegionSpec;
  const chart=await compileM02ThroughService([old.spec,farm]),atlas=composeRailServiceAtlas(chart.index,chart.order);
  const jade=[...west.extension.runs[0].edges,...west.original.runs[0].edges];
  const lowAtlas=composeRailServiceAtlas(west.service.index,west.service.order).atlas;
  const upperReversed=[...upper].reverse().map(e=>({...e,points:[...e.points].reverse() as unknown as RailEdge["points"]}));
  const upperDistance=compileFixedRailLane("main",upperReversed,.16,6,0).lengthM;
  const stockLow=compileFixedRailLane("main",[...jade,...lower],.16,6,0);
  const front=both?resident?.commissionedSpan("jade").after:null,jadeShift=front?5.20:0;
  if(both&&(!front||front.lengthM<jadeShift))throw Error("Missing exact Jade receiving head beyond old stop");
  const low=front?{...stockLow,lengthM:jadeShift+stockLow.lengthM,at:(s:number)=>{
     if(s>=jadeShift)return stockLow.at(s-jadeShift);
     const q=front.at(jadeShift-s);
     return {...q,tangent:[-q.tangent[0],-q.tangent[1],-q.tangent[2]] as RailVec,bankRad:-q.bankRad};
  }}:stockLow;
  const high=compileFixedRailLane("main",[...upperReversed,...old.spec.runs[0].edges,...farm.runs[0].edges],.16,6,0);
  const jF=west.infrastructure.platforms.map(p=>({...p,sM:p.sM+jadeShift}));
  const start=jF.find(p=>p.id===(both||lapMode?"m02.jade-west-return.bank":"m02.jade-south.east"));
  if(!start||west.infrastructure.supports.size<1||Math.abs(stockLow.lengthM-(west.service.line.routes.main.lengthM+compileFixedRailLane("main",lower,.16,6,0).lengthM))>1e-7)
    throw Error("G Jade extension changed native coordinate basis");
  const oldShift=low.lengthM+g.alternativeMovingDeck.lengthM+upperDistance;
  const f=chart.berths.at(-1)!;
  const floors=[...jF,...old.floors.map(x=>({...x,sM:x.sM+oldShift})),
    {id:f.id,title:f.title,sM:f.sM+oldShift,side:farmRoute.construction.stop.platform.side as 1|-1,
      center:farmRoute.construction.stop.platform.center as unknown as RailVec}];
  const upperInfrastructure=mountM02Earthwork(host.scene,host.phys,
    [...old.strips,...farmGround.strips as unknown as EarthStrip[]],floors.slice(jF.length));
  const infra={platforms:floors,floors:new Map([...west.infrastructure.floors,...upperInfrastructure.floors]),
    supports:new Set([...west.infrastructure.supports,...upperInfrastructure.supports??[]])};
  fixed(jade,"m02.jade.running");

  fixed(farm.runs[0].edges,"m02.farm.running");
  // The gauged fixed running surfaces are independent positive inputs.
  // Deck alignment/live bolts/gates are separately sampled on every tick.
  const ports=[g.lowerOutsidePort,g.upperOutsidePort];
  const portOwner=[approachSteel.get("m02.scope.geometry.lower")!,approachSteel.get("m02.scope.geometry.upper")!];
  function installed(){
    const fixtures=lift.fixtures(),state=lift.view();
    // A 9 mm rail-head match only makes sense at a stationary dock.
    // The separate mechanism still checks closure, locks, chocks, whole
    // cart custody and real clear sweep throughout travel. The fixed rails
    // stay verified but do not impersonate an open moving landing.
    const docking=state.phase==="dock"?state.side:state.phase==="landing"?state.goal:null;
    return ports.map((p,i)=>{
      const actual=lift.railEnds(i===0?"low":"high");
      return [-.53,.53].every(z=>{
        const at=new T.Vector3(p[0]+(i===0?-.08:.08),p[1]+.32,p[2]+z);
        const hit=world.castRay(new R.Ray(at,new T.Vector3(0,-1,0)),.16,true,undefined,undefined,undefined,undefined,c=>portOwner[i].has(c.handle));
        if(!hit||Math.abs(hit.timeOfImpact-.114)>=.025)return false;
        if(docking!==(i===0?"low":"high"))return true;
        if(!fixtures.aligned[i])return false;
        const end=actual.find(e=>Math.abs(e[2]-at.z)<.003);
        return !!end&&Math.abs(end[1]-(at.y-hit.timeOfImpact))<.009&&
          Math.abs(end[0]-p[0])<.016;
      });
    }) as [boolean,boolean];
  }
  const ride=loadedThroughRail({low,high,lift,world,installed,canvas:host.canvas,
    center:[g.axisXZ[0],g.lowerOutsidePort[1],g.axisXZ[1]],deckLength:g.alternativeMovingDeck.lengthM,
    startM:s43Requested&&!both&&!lapMode?oldShift+old.floors[0].sM:start.sM,finishM:upperDistance+f.sM,commissionedUpperM:upperDistance+f.sM});
  type Driver={s:number;v:number;arm:string;body:R.Collider};
  const circuit=lapMode&&resident&&closedAsset?compileMeasuredReturnCircuit({
    loaded:ride.line.routes.main,footing:stockLow,homeM:start.sM,liftDockM:ride.seam,
    westThroat:compileFixedRailLane("main",[{id:"m02.return.course.actual-s43",points:originalS43.candidate.controls} as unknown as RailEdge],.16,6,0),
    returning:compileFixedRailLane("main",closedAsset.compiled.flatMap(s=>s.run.edges),.16,6,0),
    switchM:oldShift+originalS43.candidate.start,westNativeM:9,
  }):null;
  const returnAt=oldShift+originalS43.candidate.start+9,homeEnd=circuit?start.sM+circuit.metres:-1;
  const runout=circuit?{...stockLow,lengthM:homeEnd-returnAt,berthM:homeEnd-returnAt,at:(s:number)=>circuit.at(start.sM<=returnAt+s
    ?Math.min(circuit.metres,returnAt+s-start.sM):0)}:null;
  let authorizeLap:(q:Driver,n:S43Observation)=>boolean=()=>false,probeLap:(a:number,b:number)=>string|null=()=>"m02.return.awaiting-lap-permit";
  const canIssue=(q:Driver,n:S43Observation)=>host.dryRail?.()===true&&q.body.isValid()&&q.body.isEnabled()&&!q.body.isSensor()&&
    n.vehicleId===ride.line.id&&n.tick>0&&n.locked==="west"&&n.seated==="west"&&n.railProved&&!n.moving&&!n.occupied&&
    q.s===n.cartM&&q.v===0&&n.speedMps===0&&q.arm==="brake"&&n.brakeHeld&&q.s<=returnAt-10.7;
  const turnout=s43Requested?mountS43InG({world,scene:host.scene,stock:ride.line.routes.main,
    old:compileFixedRailLane("main",old.spec.runs[0].edges,.16,6,0),offsetM:oldShift,vehicleId:ride.line.id,canvas:host.canvas,
    ...(pilot&&resident?{pilot:{lane:runout??resident.commissionedSpan("s43").after,isDry:()=>host.dryRail?.()===true,
      read:(old:Omit<Parameters<typeof resident.inspectOldMouth>[1],"oldDirection">,closing:boolean)=>resident.inspectOldMouth("s43",{...old,oldDirection:1},closing),
      ...(runout?{lap:{ready:canIssue,authorize:(q:Driver,n:S43Observation)=>authorizeLap(q,n),probe:(a:number,b:number)=>probeLap(a,b),name:resident.name}}:{})}}:{})}):undefined;
  fixed(old.spec.runs[0].edges,"m02.meadow.running",turnout?.cutEdge);
  let jadeMouthPilot:JadeMouthWitness|undefined;
  if(resident&&closedAsset){
   if(!turnout||turnout.extended!==pilot||!world.getCollider(turnout.endBuffer)?.isValid())
     throw Error("Closed return must retain the true S43 active mouth");
   const f=railFrame(stockLow.at(.19)),point=f.p.clone().addScaledVector(f.u,.65);
   if(f.p.distanceTo(new T.Vector3(...closedAsset.endpoints.west))>.22)throw Error("Closed return must use original Jade terminal");
   const jadeHold=solid("m02.jade-bank.old-closed-receiver",point,f.q,[.18,.95,1.58],0xaf613b);
   if(!jadeHold.isEnabled()||jadeHold.isSensor())throw Error("Actual Jade closing collider missing");
   world.updateSceneQueries();
   const nativeWest=turnout.observeClosedWestMouth();
   const jadeMouth=resident.inspectOldMouth("jade",{lane:stockLow,positionM:0,oldDirection:-1,heads:oldJadeHeads,cap:jadeHold});
   const s43Mouth=resident.inspectOldMouth("s43",{...nativeWest,oldDirection:1});
   if([jadeMouth,s43Mouth].some(q=>!q.native.proved||!q.missingOld||!q.missingNew||!q.nearCap)||
       nativeWest.reading.locked!=="main"||!nativeWest.reading.railProved)throw Error("Actual old railway mouth or cap is still HOLD "+JSON.stringify([jadeMouth,s43Mouth,nativeWest.reading]));
   if(circuit){
     const checkJade=(held:boolean)=>resident.inspectOldMouth("jade",{lane:stockLow,positionM:0,oldDirection:-1,heads:oldJadeHeads,cap:jadeHold},held);
     const westHold=geometry.getObjectByName("m02.jade-bank.old-closed-receiver")!;
     if(intertie){
       if((!import.meta.env.VITE_WS_M02_UNIFIED&&import.meta.env.VITE_WS_M02_JADE_MIRROR!=="1")||!lapMode||!westHold.parent||
          host.dryRail===undefined||import.meta.env.VITE_WS_U01_RETURN_AUTOMATIC==="1")throw Error("Exclusive Intertie candidate required");
       await west.attest();
       const runtime=await intertie({closed:closedAsset,resident,west,oldJadeHeads,checkJade,westHold,jadeHold,
         s43Held:()=>world.getCollider(turnout.endBuffer)?.isValid()===true&&turnout.observeClosedWestMouth().reading.locked==="main"});
       return {...runtime,maps:[{map:()=>runtime.map()}]};
     }
     let live:R.Collider|null=null,lastTick=0,retired:string[]=[];
     const trace:{s:number;n:number;wheels:number;maxHeadM:number;passes:Record<string,number>}={s:0,n:0,wheels:0,maxHeadM:0,passes:{}};
     const publish=()=>{host.canvas.dataset.m02ReturnLap=JSON.stringify({
       scope:"isolated-dry",homeM:start.sM,homeEnd,identity:ride.line.id,mouthM:returnAt,firstLagValid:!!live?.isValid(),
       interval:trace.s,nativeBatches:trace.n,nativeChecks:trace.passes,wheels:trace.wheels,maxHeadM:trace.maxHeadM,retired,served:false,
       routeGranted:false,inspectOnly:false,weather:host.dryRail?.()===true?"dry":"HOLD"
     });};
     publish();
     authorizeLap=(q,n)=>{
       if(live||n.tick<=lastTick||!canIssue(q,n)||!checkJade(true).native.proved||!checkJade(true).nearCap||
         !westHold.parent||!jadeHold.isValid()||!jadeHold.isEnabled()||jadeHold.isSensor())return false;
       const x=resident.releaseIsolatedInterior(()=>canIssue(q,n));
       if(x?.length!==22)return false;
       world.removeCollider(jadeHold,false);westHold.removeFromParent();world.updateSceneQueries();
       retired=x.concat(westHold.name);lastTick=n.tick;live=q.body;publish();
       return true;
     };
     probeLap=(a,b)=>{
       if(!live?.isValid()||!live.isEnabled()||!host.dryRail?.()||b<a)return "m02.return.dry-direction-or-custody-rejected";
       for(const q of resident.watchReturning(a-returnAt,b-returnAt)){
         if(!q.proved||!q.negativeWhenMissingMate)return "m02.return.unproved-work-joint:"+q.from;
         const key=q.from+">"+q.to;
         trace.passes[key]=(trace.passes[key]??0)+1;
       }
       const wheels=resident.witnessReturningWheels(b-returnAt);
       if(!wheels.ready){host.canvas.dataset.m02ReturnFirstWheelHold=JSON.stringify(wheels);return "m02.return.physical-wheel-support";}
       trace.wheels+=wheels.samples;trace.maxHeadM=Math.max(trace.maxHeadM,wheels.maxM);
       const exits=returnAt+resident.metres;
       if(a<=exits+1.7&&b>=exits-1.7&&!checkJade(false).native.proved)return "m02.return.jade-old-head-invalid";
       trace.s=Math.max(trace.s,a);trace.n++;if(trace.n%40===0)publish();return null;
     };
   }
   if(front){
     const dst=railFrame(low.at(.19)),newP=dst.p.clone().addScaledVector(dst.u,.65);
     const relevant=(id:string,center:T.Vector3,orientation:T.Quaternion)=>{
       const newVisible=new T.Mesh(new T.BoxGeometry(.18,.95,1.58),material(0xaf613b));
       newVisible.position.copy(center);newVisible.quaternion.copy(orientation);newVisible.name=id;geometry.add(newVisible);
       const collider=solid(id,center,orientation,[.18,.95,1.58],0xaf613b,false);
       world.updateSceneQueries();return {collider,newVisible};
     };
     // The positive native old body is the same one already observed above.
     // Retain the original visible component from the old cap, not a new proxy.
     const oldMesh=geometry.getObjectByName("m02.jade-bank.old-closed-receiver")!;
     let old:{collider:R.Collider;newVisible:T.Object3D}={collider:jadeHold,newVisible:oldMesh},released=false,tracked:R.Collider|null=null,poisoned=false;
     const inner=relevant("m02.return.jade-mouth.new-closed-stop",newP,dst.q),moves={in:0,out:0};
     const dry=()=>host.dryRail?.()===true;
     const proof=(closed:boolean)=>{
       try{return resident.inspectOldMouth("jade",{lane:stockLow,positionM:0,oldDirection:-1,heads:oldJadeHeads,cap:old.collider},closed).native.proved;}
       catch{return false;}
     };
     jadeMouthPilot={boundary:jadeShift,limitM:.72,buffer:inner.collider,
       update(q){
         if(tracked&&tracked.handle!==q.body.handle)poisoned=true;
         if(poisoned)return;
         if(!tracked&&q.body.isValid())tracked=q.body;
         if(!released&&dry()&&q.v===0&&q.arm==="brake"&&q.s>=jadeShift+1.20&&q.s<=jadeShift+3.10&&
           inner.collider.isValid()&&proof(true)){
           world.removeCollider(old.collider,false);old.newVisible.removeFromParent();world.updateSceneQueries();released=true;
         }else if(released&&!dry()&&q.v===0&&q.s>=jadeShift+3.1){
           old=relevant("m02.jade-bank.old-closed-receiver",point,f.q);released=false;
         }
         host.canvas.dataset.m02JadeMouth=JSON.stringify({boundary:jadeShift,moves,released,dry:dry(),oldCap:old.collider.isValid(),
            newCap:inner.collider.isValid(),public:false});
       },
       gate(a,b){
        if(Math.min(a,b)>jadeShift+1.7)return null;
        if(poisoned||!dry()||!tracked?.isValid()||!inner.collider.isValid())return {freeM:0,blockerId:"jade.mouth.closed-no-dry-current-owner"};
        if(!released)return null; // the actual old solid restricts approach until safely acquired
        if(!proof(false))return {freeM:0,blockerId:"jade.mouth.unproved-running-head"};
        if(Math.min(a,b)<=jadeShift&&Math.max(a,b)>=jadeShift)moves[b<a?"in":"out"]++;
        return null;
       }};
   }
   const {inspectOldMouth,commissionedSpan,releaseIsolatedInterior,watchReturning,witnessReturningWheels,name,...evidence}=resident;
   host.canvas.dataset.m02ReturnClosed=JSON.stringify({...evidence,mouths:{jade:jadeMouth,s43:s43Mouth,mechanical:nativeWest.reading},jadeHold:jadeHold.isValid(),
     oldS43Hold:world.getCollider(turnout.endBuffer)?.isValid()===true,railsMapped:false,movementGranted:false});
  }
  const runtime=await mountWorldRail({...host,spec:west.extension,infrastructure:infra,turnout,jadeMouth:jadeMouthPilot,lap:circuit?{homeId:start.id,endM:homeEnd,automatic:import.meta.env.VITE_WS_U01_RETURN_AUTOMATIC==='1'&&closedAsset?{route:closedAsset.sha,vehicle:ride.line.id,originM:start.sM}:undefined}:undefined,liftRide:{...ride,stops:floors,
    fixedSurfaces:[{service:west.service,offsetM:jadeShift},{service:chart,offsetM:oldShift}],
    auditScope:import.meta.env.VITE_WS_M02_LIFT_APPROACH_AUDIT==="1"?[ride.out+2.2,oldShift+old.floors[0].sM]:undefined,
    obstacleName:c=>solids.get(c.handle)}});
  // Keep old registered maps readable. No fabricated centerline or link is
  // authorized: the independent candidate can only move by live custody.
  const meadowMap={map:()=>{const m=runtime.map(),a=atlas.atlas;
    return {index:chart.index,atlas:a,dynamic:{...m.dynamic,id:a.id,revision:a.revision,
      vehicles:runtime.state().s>ride.seam?m.dynamic.vehicles:[]}};}};
  await west.attest();
  const maps=[{map:()=>{const m=runtime.map();return {index:west.service.index,atlas:lowAtlas,dynamic:{...m.dynamic,
    id:lowAtlas.id,revision:lowAtlas.revision,vehicles:runtime.state().s<=ride.seam?m.dynamic.vehicles:[]}};}},meadowMap];
  host.canvas.dataset.m02LiftField=JSON.stringify({status:"ISOLATED_TOUCH_TRIAL",physicalSweep:check.physicallySwept,hits:check.hits,
    physicalPorts:installed(),activeRailEdges:0,cartId:ride.line.id,commissionedHigh:"full-existing-three-stations",nativeLowHomeM:start.sM,outerPorts:"closed"});
  return {...runtime,maps};
 }
}
