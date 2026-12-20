import r from "../../studio/examples/m02/jade-south.route.json";
import e from "../../studio/examples/m02/jade-south.earthwork.json";
import {mountM02Earthwork,type EarthStrip} from "./m02-earthwork-mount";
import {bindM02Map} from "./m02-atlas-mount";
import {mountWorldRail,type WorldRailPlatform} from "./m02-world-ride";
import type {RailRegionSpec} from "./rail-region";
import {compileFixedRailLane} from "./rail-line";
import {height} from "../land";
import {waters} from "./water/map";
import {hash} from "../core/protocol";
export function mountM02Landscape(){} // no ground patch
export function originalJadeWater(){
   const rows:unknown[]=[];
   for(let x=162;x<=204;x+=.5)for(let z=194;z<=207;z+=.5){
     const y=height(x,z),w=waters.surface(x,z,10.35);rows.push([y,w?.body.id,w?.depth,w?.bedY,w?.surfaceY]);
   }
   return JSON.stringify(rows);
 }
type Host=Omit<Parameters<typeof mountWorldRail>[0],"spec"|"infrastructure">;
export async function openM02WorldRail(o:Host, bind=true){
 const spec=r.map as unknown as RailRegionSpec,run=spec.runs[0];
 if((import.meta.env.VITE_WS_M02_JADE!=="1"&&import.meta.env.VITE_WS_M02_DUAL!=="1")||spec.id!=="m02.jade-south"||spec.runs.length!==1||
   spec.links.length||spec.devices.length||e.benches.length||e.strips.length!==5||
   e.fixtureSha256!=="237d6e3c65f05d909bd05c1368dfd6e29682e9cdbc2180e6f21c576946f86f9a")
   throw Error("Jade line requires independently closed pinned route");
 if(Math.abs(compileFixedRailLane("main",run.edges,run.maxGrade,run.minRadiusM,0).lengthM-31.5)>1e-7)
   throw Error("Incorrect Jade geometry");
 const floors=r.construction.stops.map(p=>({id:p.id,title:spec.stops.find(s=>s.id===p.id)!.title,
    sM:p.sM,side:p.platform.side,center:p.platform.center})) as unknown as WorldRailPlatform[];
 const protect=originalJadeWater;
 const old=new Map<number,string>(),finger=(c:Parameters<Parameters<typeof o.phys.world.forEachCollider>[0]>[0])=>
   JSON.stringify([c.translation(),c.rotation(),c.isEnabled(),c.isSensor()]);
 o.phys.world.forEachCollider(c=>old.set(c.handle,finger(c)));
 const before=protect(), i=mountM02Earthwork(o.scene,o.phys,e.strips as unknown as EarthStrip[],floors);
 const rail=await mountWorldRail({...o,spec,infrastructure:i});
 for(const [handle,value] of old){
   const c=o.phys.world.getCollider(handle);
   if(!c||finger(c)!==value)throw Error("Jade mounting displaced a pre-existing world collider");
 }
 o.canvas.dataset.m02JadeOldColliders=String(old.size);
 if(protect()!==before)throw Error("Jade terrain/water changed on mounting");
 o.canvas.dataset.m02ProtectedWater=await hash(before);
 o.canvas.dataset.m02JadeLine=run.id;
 if(bind)bindM02Map(rail);return rail;
}
