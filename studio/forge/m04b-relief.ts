import {sceneArgs,sceneArea} from "./scenes"
import {strata} from "./geology"
import {cellAt} from "../../src/cartography/cells"
import {wallMount} from "../../src/cartography/wall-mount"
import {walkingBand} from "../../src/cartography/geology"
import {waters} from "../../src/cartography/water/map"
import type {District} from "../../src/cartography/region"
import {check} from "../../src/core/protocol"

export type WallSite={
 id:string;target:string;layer:"L-1";profile:"karst"|"adit";seed:number;scale:number;density:number;relief:number;
 pivot:[number,number,number];along:[number,number];halfSpan:number;minPathClearance:number;walkingBand:number;lod:[number,number];
 sourceBed:string;held:string[]
}
type Recipe={schema:string;world:string;district:string;sites:unknown[]}
const mm=(x:number)=>Math.round(x*1000)/1000
/** Read G04's survey/profile and the pinned Study. Never merge a new cut into the physical district. */
export function compileRelief(raw:unknown,districts:District[]){
 const a=raw as Recipe
 check(a&&a.schema==="windstars.forge.m04b.wall.1"&&a.world==="windstars"&&a.district==="windstars-underground-review"&&
   Object.keys(a).sort().join()==="district,schema,sites,world"&&Array.isArray(a.sites)&&a.sites.length>0&&a.sites.length<=2,"M04-B private plan schema")
 const hosts=districts.filter(d=>d.id===a.district&&d.caveStudy)
 const study=hosts[0]?.caveStudy
 check(hosts.length===1&&study?.preserveLegacy&&study.seed===281191,"M04-B requires the retained original shell")
 const seen=new Set<string>(),sites:WallSite[]=[]
 for(const row of a.sites){
   const spec=sceneArgs(row),{template,prefix,center,scale,seed,density,target}=spec
   const host=cellAt(center[0],center[2]), [x,y,z]=center
   const goal=target==="prism-atrium"&&template==="natural_cave"&&prefix==="mica-brow"?"crystal":
     target==="miners-loop"&&template==="mine_corridor"&&prefix==="copper-slit"?"abandoned":null
   check(goal&&!seen.has(prefix)&&host?.id===target&&host?.layer==="L-1"&&spec.layer==="L-1"&&
     !host.open&&!host.exit&&!host.shaft&&Math.abs(y-host.floor(x,z))<.001,"M04-B unknown or displaced wall")
   const bed=study!.beds.find(b=>b.target===target&&b.preset===goal)
   check(bed&&strata[bed.preset]&&spec.roadClearance.margin>=1&&scale>=.48&&scale<=1.08&&density<=1.15,"M04-B unreviewed bed or clearance")
   const {area,held}=sceneArea(spec),cut=area.caveStudy!.regional!.cuts[0]
   const hit=wallMount(x,z,c=>c.id===target&&!c.exit&&!c.shaft)
   check(hit&&hit.distance<.36&&hit.distance>.04,"M04-B centre must touch a closed wall")
   const {dx,dz,distance}=hit!,px=mm(x+distance*dx),pz=mm(z+distance*dz)
   const halfSpan=mm(scale*5.8)
   // Both ends, corners and intermediate metre cells must share the surveyed support.
   const long=goal==="crystal"
   check(long?dx===0&&dz===-1&&pz===-100&&Math.abs(px+111.85)<.01:
     dx===1&&dz===0&&px===-89&&Math.abs(pz+100.94)<.01,"M04-B wrong bearing or host")
   for(let i=0;i<=64;i++){
     const s=halfSpan*(i/32-1),u=px-s*dz-.05*dx,v=pz+s*dx-.05*dz,c=cellAt(u,v)
     check(c&&c.id===target&&c.layer===spec.layer&&!c.exit&&!c.shaft&&!c.open&&
       !cellAt(u+.1*dx,v+.1*dz)&&Math.abs(c.floor(u,v)-y)<.001&&
       !waters.sample({x:u,y:y+.05,z:v},0,.1),"M04-B aperture, seam, wet or moving floor")
   }
   sites.push({id:prefix,target:target!,layer:"L-1",profile:cut.profile as "karst"|"adit",seed,scale,density,
     relief:mm(cut.relief*bed!.relief),pivot:[px,y,pz],along:[-dz,dx],halfSpan,minPathClearance:spec.roadClearance.margin,
     walkingBand,lod:long?[17,38]:[11,25],sourceBed:strata[bed!.preset].label,held:held.map(h=>h.asset)})
   seen.add(prefix)
 }
 return {schema:"windstars.m04b.visual-only.1",world:a.world,district:a.district,sites}
}
