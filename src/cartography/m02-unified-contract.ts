import type { RailAtlas,RailAtlasLive } from "./rail-atlas";
import type { RegionalRailIndex } from "./rail-region";
type Mounted={atlas:RailAtlas;dynamic:RailAtlasLive;index:RegionalRailIndex};
/** A station touched by two services has one chart owner. This assertion
 * does not issue an onward movement grant or stand in for a mechanical read. */
export function validateUnifiedRail(maps:readonly Mounted[]){
 const ids=new Map<string,string>(),berths=new Map<string,{layer:string;position:readonly number[]}>();
 const record=(kind:string,id:string,owner:string)=>{
    if(!id||ids.has(kind+"/"+id))throw Error("M02 unified duplicate "+kind+" "+id);
    ids.set(kind+"/"+id,owner);
 };
 const expected=["m02.jade-mirror.intertie.passage","m02.ridge-tide","m02.silver-foothills"];
 if(maps.length!==expected.length||expected.some(id=>!maps.some(s=>s.atlas.id===id)))
    throw Error("M02 unified must contain the lake, Jade borrower and loaded ridge shaft only: "+maps.map(s=>s.atlas.id));
 const mine=maps.find(s=>s.atlas.id==="m02.ridge-tide")!;
 if(mine.index.links.length!==3||mine.dynamic.vehicles[0]?.id!=="m02.ridge-tide.loaded")
    throw Error("M02 unified lost the three real shaft seams or the original cart ID");
 for(const m of maps){
   const a=m.atlas,d=m.dynamic;
   if(a.scope!=="world"||d.scope!=="world"||m.index.scope!=="world"||
       a.id!==d.id||a.revision!==d.revision||d.vehicles.length!==1)
      throw Error("M02 unified invalid live atlas "+a.id);
   record("service",a.id,a.id);record("cart",d.vehicles[0].id,a.id);
   for(const run of a.runs)record("run",run.id,a.id);
   for(const mark of a.stops)record("marker",mark.id,a.id);
   for(const boundary of m.index.links)record("seam",boundary.id,a.id);
   for(const r of m.index.regions){
     record("region",r.id,a.id);
     for(const sw of r.devices)record("device",sw.id,a.id);
     for(const stop of r.stopAnchors){
       const old=berths.get(stop.id);
       if(old&&(old.layer!==stop.layer||Math.hypot(...old.position.map((x,i)=>x-stop.position[i]))>.001))
         throw Error("M02 unified original station shifted "+stop.id);
       berths.set(stop.id,stop);
     }
   }
 }
 if(!maps.some(m=>m.atlas.stops.some(stop=>stop.id.endsWith("/m02.tide-ledge.b")&&stop.layer==="L-2"))||
    !maps.some(m=>m.atlas.stops.some(stop=>stop.id.endsWith("/m02.silver-ridge.a")&&stop.layer==="L0")))
    throw Error("M02 unified original world layers/station markers missing");
 return {scope:"private-single-world",owners:maps.map(s=>s.atlas.id),records:ids.size,
   berthCount:berths.size,markersByLayer:Object.fromEntries(["L0","L-1","L-2"].map(layer=>
     [layer,maps.flatMap(s=>s.atlas.stops).filter(p=>p.layer===layer).map(p=>p.id)])),
   authority:"native-services-only"};
}
