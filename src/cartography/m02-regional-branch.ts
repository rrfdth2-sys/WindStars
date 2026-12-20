import {mountM02Earthwork,type EarthStrip} from "./m02-earthwork-mount";
import {mountWorldRail,type WorldRailPlatform} from "./m02-world-ride";
import {bindM02Map} from "./m02-atlas-mount";
import {cellAt} from "./cells";
import {height} from "../land";
import {waters} from "./water/map";
import type {RailRegionSpec} from "./rail-region";

export type BranchHost=Omit<Parameters<typeof mountWorldRail>[0],"spec"|"infrastructure"|"through">;
type Output={fixtureSha256:string;terrain:string;benches:unknown[];strips:unknown[]};
type Shape={map:unknown;construction:{stops:{id:string;title:string;sM:number;platform:{side:number;center:number[]}}[]}};
export async function openSurveyedBranch(host:BranchHost,route:Shape,works:Output,id:string,pin:string,bind=false,extension?:{
 arm?:Awaited<ReturnType<typeof import("./m02-ridge-link-entry").receiveRidgeLink>>;
 platform:WorldRailPlatform;strips:EarthStrip[];through:NonNullable<Parameters<typeof mountWorldRail>[0]["through"]>
}){
 const spec=route.map as RailRegionSpec,layer=spec.runs[0].layer;
 if(import.meta.env.VITE_WS_M02_UPLAND!=="1"||spec.id!==id||works.fixtureSha256!==pin||
    works.terrain!=="5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4"||
    spec.runs.length!==1||spec.links.length||spec.devices.length||spec.ports.length!==2||
    works.benches.length||works.strips.length!==5||spec.runs[0].gaugeM!==1.06)
   throw Error("Unverified or connected M02 branch "+id);
 const floors=route.construction.stops.map(p=>({id:p.id,title:p.title,sM:p.sM,side:p.platform.side,
   center:p.platform.center})) as unknown as WorldRailPlatform[];
 const strips=[...works.strips as EarthStrip[]];
 if(extension){
   if(import.meta.env.VITE_WS_M02_RIDGE_WEST!=="1"||bind||layer!=="L0"||id!=="m02.silver-ridge"||
      extension.strips.length!==3||!host.measuredHeads||extension.through.service.seams[0].link.id!=="m02.ridge-west.join")
     throw Error("M02 extension lacks private registration or running surfaces");
   floors.push(extension.platform);strips.push(...extension.strips);
   if(import.meta.env.VITE_WS_M02_RIDGE_LINK==="1"){
     if(!extension.arm||extension.through.service.seams.length!==2)throw Error("Missing ridge arm");
     floors.push(extension.arm.platform);strips.push(...extension.arm.strips);
   }
 }
 let contacts=0,drift=0;
 for(const s of strips)for(const [rowIndex,row] of s.rows.entries())for(const side of ["left","right"] as const){
  const [x,,z]=row[side];
  const cell=cellAt(x,z);
  if(layer==="L-2"&&(cell?.id!=="tide-hall"||cell?.layer!==layer||cell.open||cell.shaft||cell.exit))
    throw Error("M02 mine footprint escaped its dry old corridor");
  const y=layer==="L-2"?cell!.floor(x,z):height(x,z);
  if(waters.sample({x,y:y+.05,z},10.35,.035))throw Error("old water overlaps M02 branch");
  const cap=import.meta.env.VITE_WS_M02_RIDGE_LINK==="1"?extension?.arm?.seat(s.id,rowIndex):undefined;
  drift=Math.max(drift,Math.abs((cap??y)-row[side==="left"?"leftGroundY":"rightGroundY"]));contacts++;
 }
 if(!Number.isFinite(drift)||drift>.013)throw Error("M02 branch detached from surveyed ground: "+drift);
 const world=host.phys.world,old=new Map<number,string>();
 const finger=(c:Parameters<Parameters<typeof world.forEachCollider>[0]>[0])=>
  JSON.stringify([c.translation(),c.rotation(),c.isEnabled(),c.isSensor()]);
 world.forEachCollider(c=>old.set(c.handle,finger(c)));
 const infrastructure=mountM02Earthwork(host.scene,host.phys,strips,floors);
 const service=await mountWorldRail({...host,spec,infrastructure,through:extension?.through});
 if(import.meta.env.VITE_WS_M02_RIDGE_LINK==="1"&&extension?.arm)
   extension.arm.verify(extension.through.service,strips,infrastructure.supports!);
 for(const [h,v] of old){
   const c=world.getCollider(h);
   if(!c||finger(c)!==v)throw Error("M02 branch altered an old collider");
 }
 const evidence=JSON.parse(host.canvas.dataset.m02Branches??"{}");
 evidence[id]={layer,oldCollidersUnchanged:old.size,contacts,maxGroundErrorM:drift,
   newFloorAndSupportBodies:infrastructure.supports?.size};
 host.canvas.dataset.m02Branches=JSON.stringify(evidence);
 if(bind)bindM02Map(service);
 return service;
}
