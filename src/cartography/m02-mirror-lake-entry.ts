// Fully reversible; no change to the existing L0 ground, road or S4 field.
// Service and rail physics, map projection and boarding remain host-owned.
import r from "../../studio/examples/m02/mirror-lake.route.json";
import e from "../../studio/examples/m02/mirror-lake.earthwork.json";
import {mountM02Earthwork,type EarthStrip} from "./m02-earthwork-mount";
import {bindM02Map} from "./m02-atlas-mount";
import {mountWorldRail,type WorldRailPlatform} from "./m02-world-ride";
import type {RailRegionSpec} from "./rail-region";
import {compileFixedRailLane} from "./rail-line";
import {height,path} from "../land";
import {waters} from "./water/map";
import {hash} from "../core/protocol";
import {reserveMeadow} from "../scatter-trial";
import {serializeProtectedFootprint as wire,surveyM02TerrainWaterRoad} from "./m02-template-protected";
export function mountM02Landscape(){} // all new surfaces meet natural ground
type Host=Omit<Parameters<typeof mountWorldRail>[0],"spec"|"infrastructure">;
type Prefix={spec:RailRegionSpec;strips:readonly EarthStrip[];floors:readonly WorldRailPlatform[];protections:readonly (typeof e.protectedOld)[];
  through:NonNullable<Parameters<typeof mountWorldRail>[0]["through"]>};
export async function openM02WorldRail(o:Host,bind=true,prefix?:Prefix){
 const spec=r.map as unknown as RailRegionSpec,run=spec.runs[0];
 if(import.meta.env.VITE_WS_M02_WORLD!=="1"||spec.id!=="m02.mirror-lake"||spec.runs.length!==1||
   spec.links.length||spec.devices.length||e.benches.length||e.strips.length!==5||
   run.gaugeM!==1.06||e.fixtureSha256!==await hash(wire(r)))
   throw Error("Mirror Lake requires the approved closed-port candidate");
 const lane=compileFixedRailLane("main",run.edges,run.maxGrade,run.minRadiusM,0);
 if(Math.abs(lane.lengthM-e.measuredLengthM)>1e-6)
   throw Error("Incorrect Mirror Lake geometry");
 const floors=r.construction.stops.map(p=>({id:p.id,title:spec.stops.find(s=>s.id===p.id)!.title,
    sM:p.sM,side:p.platform.side,center:p.platform.center})) as unknown as WorldRailPlatform[];
 const p=e.protectedOld;
 const protect=(p=e.protectedOld)=>{
   const w=surveyM02TerrainWaterRoad(p.grid,p.hour,height,path,(x,z,h)=>waters.surface(x,z,h));
   if(w.wetSamples!==p.wetSamples||w.wetSamples<1||w.totalSamples!==p.totalSamples)throw Error("Protected Mirror Lake shoreline drift");
   return w.canonical;
 };
 const old=new Map<number,string>(),finger=(c:Parameters<Parameters<typeof o.phys.world.forEachCollider>[0]>[0])=>
   JSON.stringify([c.translation(),c.rotation(),c.isEnabled(),c.isSensor()]);
 o.phys.world.forEachCollider(c=>old.set(c.handle,finger(c)));
 const before=protect(),protectedBefore=prefix?.protections.map(protect)??[];
 for(const [k,witness] of (prefix?.protections??[]).entries())
   if(await hash(protectedBefore[k])!==witness.terrainWaterRoadSha256)
     throw Error("Upstream M02 old-world fingerprint drift");
 if(await hash(before)!==p.terrainWaterRoadSha256) throw Error("Mirror Lake terrain/road/field pin changed");
 // Mask only swept groundcover under the new surfaces. Keep the original
 // tree/rock survey, world seed, neighbouring clusters and colliders intact.
 const strips=[...(prefix?.strips??[]),...e.strips as unknown as EarthStrip[]];
 const samples=strips.flatMap(s=>s.rows.map(({left:a,right:b})=>{
   const dx=b[0]-a[0],dz=b[2]-a[2],n=dx*dx+dz*dz;
   return {x:(a[0]+b[0])/2,z:(a[2]+b[2])/2,dx,dz,inv:1/Math.sqrt(n),half:Math.sqrt(n)/2};
 }));
 const xs=samples.map(q=>q.x),zs=samples.map(q=>q.z);
 reserveMeadow(o.scene,{bounds:[Math.min(...xs)-2,Math.min(...zs)-2,Math.max(...xs)+2,Math.max(...zs)+2],
   contains:(x,z)=>samples.some(q=>{
     const a=x-q.x,b=z-q.z;
     return Math.abs(a)<=2&&Math.abs(b)<=2&&Math.abs(a*q.dz-b*q.dx)*q.inv<=.26&&
       Math.abs(a*q.dx+b*q.dz)*q.inv<=q.half+.18;
   })});
 const downstream=prefix?.through.service.order.find(leg=>leg.regionId===spec.id);
 if(prefix&&!downstream)throw Error("Original shore run not present in through service");
 const origin=downstream?.s0??0,seams=prefix?.through.service.seams??[];
 const docks=prefix?[...prefix.floors,...floors.map(q=>({...q,sM:origin+q.sM}))]:floors;
 const i=mountM02Earthwork(o.scene,o.phys,strips,docks);
 const actualLane=prefix?.through.service.line.routes.main??lane;
 i.templateRailSeams=actualLane.edges.slice(0,-1).map(q=>q.s1).filter(t=>!seams.some(s=>Math.abs(t-s.railM)<=1e-6));
 const rail=await mountWorldRail({...o,spec:prefix?.spec??spec,infrastructure:i,through:prefix?.through});
 for(const [k,witness] of (prefix?.protections??[]).entries())
   if(protectedBefore[k]!==protect(witness))throw Error("Upstream M02 old world changed during mount");
 for(const [handle,value] of old){
   const c=o.phys.world.getCollider(handle);
   if(!c||finger(c)!==value)throw Error("Mirror Lake mounting displaced a world collider");
 }
 o.canvas.dataset.m02LakeOldColliders=String(old.size);
 if(protect()!==before)throw Error("Mirror Lake geography changed while mounting");
 o.canvas.dataset.m02ProtectedWater=p.terrainWaterRoadSha256;
 o.canvas.dataset.m02LakeLine=run.id;
 if(bind)bindM02Map(rail);return rail;
}
