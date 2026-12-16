// Exact surveyed field assembly. Construction is inactive: no world graph
// edge, no station destination, no traction and no passenger transfer.
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import raw from "../../studio/examples/m02/meadow-jade-lift.geometry.json";
import {mountM02Landscape as baseLandscape,openM02WorldRail as oldRail} from "./m02-dual-entry";
import {mountM02LoadedLiftDevice} from "./m02-loaded-lift-device";
import {compileFixedRailLane,type RailEdge,type RailLine,type RailVec} from "./rail-line";
import {mountRailTrack,type RailPart} from "./rail-fixed-track";
import {mountClosedBeam} from "./m02-template-structures";
import {mountM02Earthwork,type EarthStrip,type EarthRow} from "./m02-earthwork-mount";
import type {Bench} from "../../studio/forge/m02-earthwork";

const g=raw.lift,Y=new T.Vector3(0,1,0);
const vec=(p:readonly number[])=>new T.Vector3(p[0],p[1],p[2]);
export function mountM02Landscape(){
 if(import.meta.env.VITE_WS_M02_LIFT_FIELD!=="1"||raw.stage!=="RAPIER_STATIC_SITE_GEOMETRY"||
   raw.benches.length!==1||raw.benches[0].stopId!=="m02.meadow-jade.upper-cut"||raw.benches[0].maxCutM>.8)
   throw Error("M02 loaded field preflight requires sealed isolated geography");
 baseLandscape(raw.benches as unknown as readonly Bench[]);
}
export async function openM02WorldRail(host:Parameters<typeof oldRail>[0]){
 const original=await oldRail(host),geometry=new T.Group();geometry.name="m02.lift-field.HOLD";host.scene.add(geometry);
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
 for(const p of raw.parts){
   const a=vec(p.from),b=vec(p.to),length=a.distanceTo(b),q=new T.Quaternion().setFromUnitVectors(Y,b.clone().sub(a).normalize());
   solid(p.id,a.clone().lerp(b,.5),q,[p.widthM,length,p.zAxisDepthM],p.role==="foundation"?0x555a57:0x625d56);
 }
 const top=raw.strips[0],bottom=raw.strips[1];
 const topBridge=mountClosedBeam(geometry,host.phys,top.id,top.rows as unknown as readonly EarthRow[],.30);
 solids.set(topBridge.handle,top.id);
 const base=mountM02Earthwork(host.scene,host.phys,[bottom] as unknown as readonly EarthStrip[],[],true);
 for(const c of base.supports??[])solids.set(c.handle,bottom.id);
 function fixed(rawSide:typeof raw.upper|typeof raw.lower,id:string){
  const lane=compileFixedRailLane("main",rawSide.edges as unknown as RailEdge[],.16,6,0);
  const route:RailLine={schema:"windstars.rail.gameplay.v1",id,gaugeM:1.06,maxGrade:.16,
   routes:{main:lane,siding:lane},switchM:lane.lengthM,homeM:0};
  const list=new Map<number,RailPart[]>();
  mountRailTrack(route,[],()=>false,true,null,p=>{
    if(p.kind==="support"||p.kind==="bed")return;
    const q=list.get(p.color)??[];q.push(p);list.set(p.color,q);
    if(p.kind==="steel"&&Math.abs(p.size[1]-.032)<.001)
     solid(p.id+".running-head",p.position,p.rotation,p.size,p.color,false);
  },geometry);
  for(const [color,parts] of list){
    const i=new T.InstancedMesh(box,material(color),parts.length),m=new T.Matrix4();
    for(const [n,p] of parts.entries())i.setMatrixAt(n,m.compose(p.position,p.rotation,vec(p.size)));
    i.computeBoundingSphere();geometry.add(i);
  }
 }
 fixed(raw.upper,"m02.scope.geometry.upper");
 fixed(raw.lower,"m02.scope.geometry.lower");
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
 // The actual uphill approach interfaces are fenced while awaiting signed
 // running authority; no tests/shortcuts gain a crossing from this preview.
 for(const [i,at] of [g.lowerOutsidePort,g.upperOutsidePort].entries()){
   const p=vec(at);p.x+=i===0?-.28:.28;p.y+=1.05;
   solid("m02.lift.uncommissioned-stop."+i,p,new T.Quaternion(),[.12,2.1,2.66],0xa75532);
 }
 world.updateSceneQueries();
 return original;
}
