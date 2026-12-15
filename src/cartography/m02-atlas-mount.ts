import {drawRailAtlas,projectRailAtlas,railAtlasStops,type RailAtlasView} from "./rail-atlas";
import {mountRailWorldPainter} from "../map";
import type {mountWorldRail} from "./m02-world-ride";
export function bindM02Map(service:Awaited<ReturnType<typeof mountWorldRail>>){
  mountRailWorldPainter((context,layer,w,h,project,full)=>{
    const q=service.map(),view:RailAtlasView={scope:"world",layer,w,h,project,circle:!full};
    const p=projectRailAtlas(q.atlas,view,q.dynamic);
    drawRailAtlas(context,p,view,false);
    if(full&&context.canvas instanceof HTMLCanvasElement)
      context.canvas.dataset.m02Rail=[p.stops.length,p.network.length,p.vehicles.length].join("/");
  },railAtlasStops(service.map().atlas,"world"));
}
