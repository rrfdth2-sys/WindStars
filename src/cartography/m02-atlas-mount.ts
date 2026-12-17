import {drawRailAtlas,projectRailAtlas,railAtlasStops,type RailAtlasView,type RailAtlas,type RailAtlasLive} from "./rail-atlas";
import {mountRailWorldPainter} from "../map";
import type {mountWorldRail} from "./m02-world-ride";
type RailService=Awaited<ReturnType<typeof mountWorldRail>>;
export function bindM02Map(service:RailService){return bindM02Maps([service]);}
export function bindM02Maps(services:readonly Pick<RailService,"map">[],sealed:readonly {atlas:RailAtlas;dynamic:RailAtlasLive}[]=[]){
  mountRailWorldPainter((context,layer,w,h,project,full)=>{
    const view:RailAtlasView={scope:"world",layer,w,h,project,circle:!full}, sums=[0,0,0];
    const routeOwners:string[]=[];
    for(const q of [...services.map(s=>s.map()),...sealed]){
      const p=projectRailAtlas(q.atlas,view,q.dynamic);
      drawRailAtlas(context,p,view,false);
      sums[0]+=p.stops.length;sums[1]+=p.network.length;sums[2]+=p.vehicles.length;
      if(p.route.length)routeOwners.push(q.atlas.id);
    }
    if(full&&context.canvas instanceof HTMLCanvasElement){
      context.canvas.dataset.m02Rail=sums.join("/");
      context.canvas.dataset.m02SelectedAtlases=JSON.stringify(routeOwners);
    }
  },services.flatMap(service=>railAtlasStops(service.map().atlas,"world")));
}
