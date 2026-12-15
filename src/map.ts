import { bindChartInput } from "./cartography/chart-input";
import type { Bounds } from "./cartography/region";
import {drawGroundTraces} from "./cartography/ground-trace";
import { wayEdges, wayMarks, wayNodes, waySlice, type WayGoal, type WayPlan } from "./cartography/wayfinding";
import { districts } from "./cartography/active";
import { isBridge, edges } from "./cartography/paths";
import { waters } from "./cartography/water/map";
import { surfaceChart, project, type Frame } from "./cartography/surface-chart";
import { surfaceScale, surfaceView } from "./cartography/surface-view";
import {diveSites,sitePrefix} from "./cartography/water/discovery";
import { stations, terraces, stationById } from "./cartography/stations";
import { routes } from "./cartography/layout";
import { hasWestSpur } from "./cartography/skyways";
import { cells } from "./cartography/cells";
import type { Pilgrimage } from "./exploration/pilgrimage";
import { courtIsles } from "./world/starCourt";
import { height, path, sites, PI, islands } from "./land";
export const el = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
// Cache excavation geometry once. The atlas and small radar consume the same
// layer masks that drive collision and save lookup, including ramp splits.
const survey = new Map<string, HTMLCanvasElement>();
for (const layer of ["L-1", "L-2"]) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 510;
  const pen = tile.getContext("2d")!;
  for (const c of cells.values())
    if (c.layer === layer) {
      pen.fillStyle = c.shaft
        ? "#fec878"
        : c.exit
          ? "#7df6ab"
          : c.id === "drowned-river"
            ? "#39cce3"
            : c.open
              ? "#c9a776"
              : "#7587ac";
      pen.fillRect(255 + c.x, 255 + c.z, 1, 1);
    }
  survey.set(layer, tile);
}
const map = document.createElement("canvas");
map.width = map.height = 510;
const g = map.getContext("2d")!;
for (let i = 0; i < 510; i++)
  for (let j = 0; j < 510; j++) {
    let x = i - 255,
      z = j - 255,
      h = height(x, z);
    g.fillStyle =
      h < 0
        ? h < -5
          ? "#45a3c7"
          : "#81d6dd"
        : Math.min(lane(x, z), path(x, z)) < 1.9
          ? "#fff0b7"
          : h < 2
            ? "#ebdca5"
            : h > 51
              ? "#e0d6c1"
              : h > 27
                ? "#9da37a"
                : x < -87 && z < 87
                  ? "#39826a"
                  : h > 11
                    ? "#85b665"
                    : "#add27b";
    g.fillRect(i, j, 1, 1);
  }
g.fillStyle = "#c59561";
g.fillRect(360, 255, 5, 32);
for (let [x, z] of [
  [30, 71],
  [43, 68],
  [49, 79],
  [29, 84],
])
  g.fillRect(x + 251, z + 251, 8, 8);
import type { Layer } from "./core/protocol";
import { sections, mineX, lane } from "./world/strata";
import type { WorldCore } from "./world/world";
export const siteLayers: Layer[] = ["L0", "L0", "L+2", "L+1", "L0", "L0", "L0"];
export const layerNames = {
  "L-2": "地湖",
  "L-1": "矿脉",
  L0: "地表",
  "L+1": "云巅",
  "L+2": "星空",
};
const starLayer = ([x, z, y]: number[]) =>
  y && x > 0 ? "L+2" : (y ?? height(x, z)) > 30 ? "L+1" : "L0";
const active = (layer: Layer, w: WorldCore) =>
  [...w.markers, ...w.points].filter((m) => m.layer === layer);
const lit = (w: WorldCore, m: { id: string }) =>
  "region" in m || w.save.visits.includes(m.id);
// Survey the registered L0 field, including tributaries outside the original
// vertical envelope. This is a read-only tile bake, not another water step.
export const surfaceSurvey = surfaceChart(districts, (x,z) => {
  const h = height(x,z);
  const col = waters.surface(x,z,0);
  return { h, depth: col?.body.layer==="L0" && col.surfaceY>h ? col.depth : 0 };
});
const exteriorWays = new Map<Parameters<typeof edges>[0], Path2D>();
for(const {d} of surfaceSurvey?.entries ?? []) {
  for(const way of d.ways) {
    if(!way.points.every(p=>p[3]==="L0")) continue;
    // Use the same two strip edges as roads.ribbon, including bridge widths.
    const sides=edges(way), footprint=new Path2D();
    for(const [a] of sides) footprint.lineTo(a[0],a[2]);
    for(const [,b] of sides.reverse()) footprint.lineTo(b[0],b[2]);
    footprint.closePath();
    exteriorWays.set(way, footprint);
  }
}

function backdrop(c: CanvasRenderingContext2D, l: Layer, w: WorldCore) {
  c.save();
  if (l === "L0") {
    if(surfaceSurvey) surfaceSurvey.draw(c,map);
    else c.drawImage(map, -255, -255);
  }
  else {
    const deep = l.startsWith("L-");
    c.fillStyle = deep ? "#15263e" : l === "L+1" ? "#437593" : "#25395d";
    c.fillRect(-600, -600, 1200, 1200);
    c.fillStyle = "#d7ffff47";
    for (let j = 0; j < 380; j++)
      c.fillRect(260 * Math.sin(j * 7), 260 * Math.cos(j * 0.422), 1.6, 1.6);
    if (deep) {
      c.beginPath();
      for (const [d, , b] of sections) c.lineTo(mineX - b, -d);
      for (const [d, , b] of [...sections].reverse()) c.lineTo(mineX + b, -d);
      c.closePath();
      c.fillStyle = "#53658c";
      c.fill();
      c.lineWidth = 0.5;
      c.strokeStyle = "#99cbd7";
      c.stroke();
      c.fillStyle = "#1993b1";
      c.fillRect(-154, -187, 20, 38);
      c.fillStyle = "#1f426c";
      c.fillRect(-154, -169.25, 20, 2.5);
      c.setLineDash([1.1, 1.1]);
      c.strokeStyle = "#ffe6ad";
      c.beginPath();
      c.moveTo(mineX, -38);
      c.lineTo(mineX, -198);
      c.stroke();
      c.fillStyle = "#132038be";
      c.fillRect(-156, l === "L-1" ? -209 : -126, 24, l === "L-1" ? 83 : 91);
      c.drawImage(survey.get(l)!, -255, -255);
    } else {
      const lower = l === "L+1";
      if (lower) {
        c.globalAlpha = 0.28;
        c.drawImage(map, -255, -255);
        c.globalAlpha = 1;
      }
      c.fillStyle = "#ffe5ae";
      if (lower) c.fillRect(130, -142, 24, 4);
      else {
        c.fillRect(128, -233, 4, 25);
        for (let x = 137; x < 163; x += 5) c.fillRect(x, -209, 3, 2);
      }
      const perLayer = lower
        ? [
            [130, -142, 78, 8],
            [154, -140, 78, 5.5],
          ]
        : [...courtIsles, [171, -208, 112, 9]];
      if (!lower) {
        for (const f of terraces) {
          const [x, y, z, L] = f.points[0];
          if (L === l) perLayer.push([x, z, y, f.width ?? 9]);
        }
        c.fillRect(155, -134, 30, 4);
        if (hasWestSpur(w.points.map((a) => a.region)))
          c.fillRect(105, -134, 30, 4);
      }
      for (const {
        region: { body },
      } of w.points)
        if (!lower && body.kind === "sky-terrace")
          perLayer.push([body.x, body.z, body.y, body.r]);
      for (const [x, z, , r] of [
        ...islands.filter(([x]) => lower === x < 0),
        ...perLayer,
      ]) {
        c.beginPath();
        c.arc(x, z, r, 0, 2 * PI);
        c.fillStyle = "#85ae82";
        c.fill();
        c.strokeStyle = "#fae6ac";
        c.stroke();
      }
    }
  }
  for (const area of districts) {
    const patch = l==="L0" && surfaceSurvey?.entries.find(entry=>entry.d===area);
    if(patch) { c.save(); c.clip(patch.mask); }
    for (const w of area.ways)
      if (w.points.some((p) => p[3] === l)) {
        if(patch && exteriorWays.has(w)){
          c.fillStyle = isBridge(w) ? "#bb6637" : "#f8e1ad";
          c.fill(exteriorWays.get(w)!);
          continue;
        }
        c.strokeStyle = isBridge(w) ? "#bb6637" : "#f8e1ad";
        c.lineWidth = w.width;
        c.beginPath();
        for (const [x, , z] of w.points) c.lineTo(x, z);
        c.stroke();
      }
    for (const o of area.structures)
      if (o.at[3] === l && o.kind === "inn") {
        c.fillStyle = "#b86951";
        c.fillRect(o.at[0] - 6.2, o.at[2] - 5.4, 12.4, 10.8);
      } else if(patch && o.at[3]===l && (o.kind==="hall" || o.kind==="platform")){
        // Dimensions and orientation of the existing roads.ts collision boxes.
        const [width,depth]=o.kind==="hall"?[7.3,7.3]:[5.8,3.3];
        c.save();
        c.translate(o.at[0],o.at[2]); c.rotate(-o.yaw*PI/180); c.scale(o.scale,o.scale);
        c.fillStyle = o.kind==="hall" ? "#b86951" : "#be9457";
        c.fillRect(-width/2,-depth/2,width,depth);
        c.restore();
      }
    if((import.meta.env.DEV || __WS_PRIVATE_CREEK__) && patch) drawGroundTraces(c,w,area);
    if(patch) c.restore();
  }
  // Always show the complete alignment of a route touching this layer.
  // Reached stops have separate hit targets; a route is never a warp.
  for (const route of routes) {
    if (!route.points.some((p) => p[3] === l)) continue;
    const line = route.points;
    c.save();
    c.setLineDash(route.kind === "boat" ? [3, 2] : [5, 3]);
    c.lineWidth = 2.4;
    c.strokeStyle = route.kind === "boat" ? "#8eeaff" : "#8b3b3b";
    c.beginPath();
    for (const [x, , z] of line) c.lineTo(x, z);
    c.stroke();
    c.restore();
  }
  for (const stop of stations)
    if (stop.layer === l) {
      c.fillStyle = "#ffe4ab";
      c.fillRect(stop.x - 2.9, stop.z - 1.4, 5.8, 2.8);
    }
  c.restore();
}
function guideStroke(c:CanvasRenderingContext2D, line:{x:number;z:number}[], width:number, color:string){
  if(line.length<2) return;
  c.save(); c.lineCap=c.lineJoin="round";
  c.beginPath();
  for(const p of line) c.lineTo(p.x,p.z);
  c.lineWidth=width+1.4;c.strokeStyle="#132333";c.stroke();
  c.lineWidth=width;c.strokeStyle=color;c.stroke();c.restore();
}
// Retain the last view only during this map session. Browsing never writes
// player position or discovered IDs and is not part of the save schema.
const shown = new Map<Layer, Frame>();
let view: ReturnType<typeof surfaceView> | undefined;
export function closeChart() {
  view?.cancel();
  view = undefined;
  shown.clear();
}
export function forgetChartFrame(layer: Layer) { shown.delete(layer); }
function layerFrame(layer: Layer, w: WorldCore): Frame | undefined {
  if (layer==="L0") return;
  if (layer.startsWith("L-")) return {ox:-118,oz:layer==="L-1"?-96:-170,zoom:3.65};
  if (layer==="L+1") return {ox:58,oz:-93,zoom:1.38};
  const pins=w.points.filter(m=>m.layer===layer);
  const xmin=Math.min(-18,...pins.map(m=>m.at.x-72)),xmax=275;
  const zmin=-263,zmax=Math.max(35,...pins.map(m=>m.at.z+50));
  return {ox:(xmax+xmin)/2,oz:(zmax+zmin)/2,zoom:498/Math.max(xmax-xmin,zmax-zmin)};
}
function limits(layer: Layer, w: WorldCore): Bounds {
  if (layer==="L0" && surfaceSurvey) return surfaceSurvey.bounds;
  const base=layerFrame(layer,w);
  if (!base) return [-248,-248,248,248];
  const radius=255/base.zoom;
  const bounds:Bounds=[base.ox-radius,base.oz-radius,base.ox+radius,base.oz+radius];
  for (const {at} of active(layer,w)) {
    bounds[0]=Math.min(bounds[0],at.x);
    bounds[1]=Math.min(bounds[1],at.z);
    bounds[2]=Math.max(bounds[2],at.x);
    bounds[3]=Math.max(bounds[3],at.z);
  }
  return bounds;
}
const radarCanvas = el<HTMLCanvasElement>("radar");
const r = radarCanvas.getContext("2d")!;
const mapButton=el("map"), recenter=el<HTMLButtonElement>("radarCenter");
let follow:Frame={ox:0,oz:0,zoom:1.75}, browse:Frame|undefined;
let radarLayer: Layer | undefined, radarBounds:Bounds=[-248,-248,248,248];
let paintRadar:(()=>void)|undefined;
function setRadar(frame?:Frame) {
  browse=frame;
  recenter.hidden=!browse;
  mapButton.classList.toggle("detached",!!browse);
  paintRadar?.();
}
const cancelRadar=bindChartInput(mapButton,radarCanvas,280,()=>browse??follow,
  ()=>({bounds:radarBounds,min:follow.zoom*.45,max:follow.zoom*4}),setRadar);
recenter.onclick=()=>{cancelRadar();setRadar()};
export function radar(
  x: number,
  z: number,
  yaw: number,
  stars: (number[] | null)[],
  open: number[],
  route: Pilgrimage,
  layer: Layer,
  world: WorldCore,
  guidance?:WayPlan,
) {
  if (radarLayer!==layer) {
    cancelRadar();
    browse=undefined;
    recenter.hidden=true;
    mapButton.classList.remove("detached");
    radarLayer=layer;
    radarBounds=limits(layer,world);
  }
  follow={ox:x,oz:z,zoom:layer.startsWith("L-")?4:1.75};
  paintRadar=()=>paintRadarFrame(x,z,yaw,stars,open,route,layer,world,guidance);
  paintRadar();
}
function paintRadarFrame(
  x:number,z:number,yaw:number,stars:(number[]|null)[],open:number[],
  route:Pilgrimage,layer:Layer,world:WorldCore,guidance?:WayPlan,
){
  r.fillStyle = "#294658";
  r.fillRect(0,0,280,280);
  const f=browse??follow;
  const {ox,oz,zoom}=f;
  r.save();
  r.translate(140, 140);
  r.scale(zoom, zoom);
  r.translate(-ox, -oz);
  backdrop(r, layer, world);
  if(guidance?.line.length) guideStroke(r,waySlice(guidance.line,layer),1.04,"#ffd89a");
  r.restore();
  r.save();
  r.translate(140, 140);
  function icon(a: number, b: number, c: string, s: number) {
    let [u,v]=project(browse??follow,a,b);
    let f = Math.max(1, Math.hypot(u, v) / 124);
    if (f > 1 && s < 18) return;
    r.save();
    r.translate(u / f, v / f);
    r.rotate(PI / 4);
    r.fillStyle = c;
    r.strokeStyle = "#314965";
    r.lineWidth = 2;
    r.fillRect(-s / 2, -s / 2, s, s);
    r.strokeRect(-s / 2, -s / 2, s, s);
    r.restore();
  }
  for (const m of active(layer, world))
    icon(m.at.x, m.at.z, lit(world, m) ? "#71ffdc" : "#e4d9fe", 11);
  stars.forEach(
    (p) => p && starLayer(p) === layer && icon(p[0], p[1], "#ffe380", 7),
  );
  sites.forEach(
    ([, a, b], i) =>
      siteLayers[i] === layer &&
      icon(i ? a + 3 : 6.3, b, open.includes(i) ? "#87ffff" : "white", 14),
  );
  const target = route.next;
  if (target?.at.layer === layer && !guidance) icon(target.x, target.z, "#ff9870", 19);
  const next=guidance?.next;
  if(next&&guidance?.state!=="arrived") icon(next.x,next.z,"#ffcc79",18);
  const [px,pz]=project(f,x,z), length=Math.hypot(px,pz);
  const edge=length>114;
  const scale=edge?114/length:1;
  r.translate(px*scale,pz*scale);
  r.rotate(edge?Math.atan2(px,-pz):yaw);
  r.fillStyle = edge ? "#ab5826" : "#244566";
  r.strokeStyle = "white";
  r.lineWidth = 4;
  r.beginPath();
  r.moveTo(0, -23);
  r.lineTo(15, 15);
  r.lineTo(0, 9);
  r.lineTo(-15, 15);
  r.closePath();
  r.fill();
  r.stroke();
  r.restore();
}
export type GuideAtlas = {
  goals: WayGoal[];
  plan?: WayPlan;
  selected?: string;
  choose: (id: string) => void;
  ambiguous: (ids:string[]) => void;
};
export function atlas(
  x: number,
  z: number,
  stars: (number[] | null)[],
  open: number[],
  route: Pilgrimage,
  layer: Layer,
  world: WorldCore,
  current: Layer,
  guide?: GuideAtlas,
) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1020;
  canvas.id = "atlas";
  canvas.setAttribute(
    "aria-label",
    layerNames[layer] + (guide ? "地图，点标记设置步行导航" : "地图，点标记可查看传送项目"),
  );
  const draw = (frame: Frame) => {
    const c = canvas.getContext("2d")!;
    c.save();
    c.clearRect(0, 0, canvas.width, canvas.height);
    drawAtlas(canvas,c,x,z,stars,open,route,layer,world,current,guide,frame);
    c.restore();
  };
  view?.cancel();
  view=surfaceView(canvas,limits(layer,world),x,z,draw,{
    base:layerFrame(layer,world), initial:shown.get(layer),
    onPlayerLayer:layer===current,onFrame:f=>shown.set(layer,f),
  });
  return canvas;
}
function drawAtlas(
  canvas: HTMLCanvasElement, c: CanvasRenderingContext2D,
  x:number, z:number, stars:(number[]|null)[], open:number[],
  route:Pilgrimage, layer:Layer, world: WorldCore, current:Layer,
  guide:GuideAtlas|undefined, frame:Frame,
){
  const deep = layer.startsWith("L-");
  const {ox,oz,zoom}=frame;
  c.scale(2, 2);
  c.translate(255, 255);
  c.save();
  c.scale(zoom, zoom);
  c.translate(-ox, -oz);
  backdrop(c, layer, world);
  if(guide){
    for(const edge of wayEdges){
      const a=wayNodes[edge.a],b=wayNodes[edge.b], mark=wayMarks[edge.kind];
      if(edge.kind==="lift")continue;
      if(a.layer!==layer||b.layer!==layer)continue;
      c.save();c.globalAlpha=edge.kind==="main"?.9:.58;
      if(edge.kind!=="main") c.setLineDash([1.3,1.0]);
      guideStroke(c,[a,b],edge.kind==="main"?1.35:.88,mark.color);
      c.restore();
    }
    if(guide.plan) guideStroke(c,waySlice(guide.plan.line,layer),2,"#ffdc9c");
  }
  c.restore();
  c.strokeStyle = "#ffffff23";
  {
    // 50m world grid; only the visible lines, at the same scale on both axes.
    const size=50*zoom;
    c.beginPath();
    for(let a=(-ox*zoom)%size - Math.ceil(255/size)*size; a<=255; a+=size){
      c.moveTo(a,-255);c.lineTo(a,255);
    }
    for(let b=(-oz*zoom)%size - Math.ceil(255/size)*size; b<=255; b+=size){
      c.moveTo(-255,b);c.lineTo(255,b);
    }
    c.stroke();
    surfaceScale(c,zoom);
  }
  const hit: { a: number; b: number; id: string }[] = [];
  function dot(u: number, v: number, r: number, color: string, id?: string) {
    const a = (u - ox) * zoom,
      b = (v - oz) * zoom;
    c.beginPath();
    c.arc(a, b, r, 0, PI * 2);
    c.fillStyle = color;
    c.fill();
    c.strokeStyle = "#253850";
    c.lineWidth = 1.5;
    c.stroke();
    if (id && Math.abs(a)<255 && Math.abs(b)<255) hit.push({ a, b, id });
  }
  function label(name: string, u: number, v: number, dx = 0, dy = -18) {
    const a = (u - ox) * zoom + dx,
      b = (v - oz) * zoom + dy;
    c.lineJoin = "round";
    c.textAlign = "center";
    c.font = deep ? "bold 22px serif" : "bold 18px serif";
    c.strokeStyle = "#203750";
    c.lineWidth = 4;
    c.fillStyle = "#fff4d9";
    c.strokeText(name, a, b);
    c.fillText(name, a, b);
  }
  if(layer==="L0" && surfaceSurvey) {
    for(const {d,mask,bounds:[a,b,A,B]} of surfaceSurvey.entries){
      const [u,,v,l] = d.start;
      // A district title is not a travel point. Only real registry entries
      // retain hit targets, discovery state and itinerary permissions.
      if(l!=="L0" || !g.isPointInPath(mask,u,v)) continue;
      dot(u,v,4.5,"#ffe2a5");
      // Keep a district name off the surveyed roads and notch when overviewed.
      // If neither outer margin fits, suppress the title rather than clip text.
      const center=(a+A)/2, w=c.measureText(d.title).width;
      const cx=(center-ox)*zoom;
      if(Math.abs(cx)+Math.max(w,18*d.title.length)/2>246) continue;
      const below=(B-oz)*zoom+24, above=(b-oz)*zoom-12;
      if(below<=242 && below>=-226) label(d.title,center,B,0,24);
      else if(above>=-226 && above<=242) label(d.title,center,b,0,-12);
    }
  }
  if(guide){
    canvas.dataset.navigation="true";
    const mapped=guide.goals.filter(a=>wayNodes[a.node].layer===layer);
    const spread:Record<string, [number,number]> = {"1":[-8,18],"2":[-5,-19],"3":[48,11],
      "4":[8,-28],"5":[23,-10],"6":[21,16],"7":[-11,14],"A":[16,-10],"B":[-16,7],
      "C":[-12,-14],"D":[23,10],"E":[20,-7]};
    for(const goal of mapped){
      const a=wayNodes[goal.node], mark=wayMarks[goal.kind], [u,v]=spread[goal.code]??[0,0];
      const tx=a.x+u/zoom,tz=a.z+v/zoom;
      const dx=(tx-ox)*zoom,dy=(tz-oz)*zoom;
      c.strokeStyle=mark.color;c.lineWidth=1.25;
      c.beginPath();c.moveTo((a.x-ox)*zoom,(a.z-oz)*zoom);c.lineTo(dx,dy);c.stroke();
      dot(tx,tz,guide.selected===goal.id?24:19,mark.color,goal.id);
      c.textAlign="center";c.textBaseline="middle";c.font="700 24px sans-serif";c.fillStyle="#1a2e42";
      c.fillText(goal.code,dx,dy+.4);
    }
    if(layer==="L-2") label("↑",wayNodes["ramp-lo"].x,wayNodes["ramp-lo"].z,-12,2);
    if(layer==="L-1") label("↓",wayNodes["ramp-hi"].x,wayNodes["ramp-hi"].z,-12,2);
    if(current===layer) dot(x,z,7,"#ff826e");
    label("N",ox,oz,-231,-218);
    canvas.onclick=(e)=>{
      const rect=canvas.getBoundingClientRect();
      const dist=(p:(typeof hit)[number])=>Math.hypot(
        (p.a+255)*rect.width/510-(e.clientX-rect.left),
        (p.b+255)*rect.height/510-(e.clientY-rect.top));
      const near=hit.filter(p=>dist(p)<=23).sort((a,b)=>dist(a)-dist(b));
      if(!near.length)return;
      if(near.length>1&&dist(near[0])>9&&dist(near[1])-dist(near[0])<7)
        guide.ambiguous(near.filter(q=>dist(q)-dist(near[0])<7).map(q=>q.id));
      else guide.choose(near[0].id);
    };
    return canvas;
  }
  const here = route.sites.filter((s) => s.at.layer === layer);
  c.save();
  c.setLineDash([5, 4]);
  c.lineWidth = 2.5;
  c.strokeStyle = layer === "L0" ? "#764144b0" : "#ffda8e";
  c.beginPath();
  for (const s of here) {
    c.lineTo(...project(frame,s.x,s.z));
  }
  c.stroke();
  c.restore();
  stars.forEach(
    (p) => p && starLayer(p) === layer && dot(p[0], p[1], 3.5, "#ffe57c"),
  );
  for (const s of here)
    dot(
      s.x,
      s.z,
      s === route.next ? 7 : 4,
      route.seen(s) ? "#74ffec" : "#ff9976",
      s === route.sites.at(-1) ? "toCourt" : undefined,
    );
  sites.forEach(([name, a, b], i) => {
    if (siteLayers[i] !== layer) return;
    dot(a, b, 8, open.includes(i) ? "#79f6fc" : "white", "site-" + i);
    const [dx, dy] = [
      [-56, 42],
      [-53, -26],
      [0, -18],
      [-51, -12],
      [0, 24],
      [67, 10],
      [37, 26],
    ][i];
    label(name, a, b, dx, dy);
  });
  const dive=diveSites.filter(a=>a.layer===layer);
  if(dive.length){
    c.save();c.strokeStyle="#a3fbf4";c.lineWidth=2.2;c.setLineDash([3,2]);c.beginPath();
    for(const s of dive)c.lineTo((s.at[0]-ox)*zoom,(s.at[2]-oz)*zoom);
    c.stroke();c.restore();
    if(layer==="L0")label("潜水 · 镜潮岩廊",20,32,84,-4);
    if(layer==="L-2")label("蓝萤庭", -64,-178,-12,-22);
  }
  for (const m of active(layer, world)) {
    if(m.id.startsWith(sitePrefix)){
      dot(m.at.x,m.at.z,4.6,lit(world,m)?"#8affee":"#94cbfb",m.id);
      continue;
    }
    const stop = stationById(m.id);
    if (stop) {
      // Close transfer stops require independent, fingertip-sized hit targets.
      const offsets: Record<number, number[]> = {
        1: [36, 30],
        2: [38, -19],
        3: [-13, -43],
        4: [19, 41],
        5: [18, -37],
        6: [-30, 25],
        7: [25, 19],
        8: [36, -5],
        9: [32, -24],
      };
      const [dx, dy] = offsets[stop.number] ?? [16, 16];
      const a = (stop.x - ox) * zoom,
        b = (stop.z - oz) * zoom;
      c.save();
      c.strokeStyle = "#ffebae";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(a, b);
      c.lineTo(a + dx, b + dy);
      c.stroke();
      dot(stop.x, stop.z, 3, "#ffcd6d");
      dot(
        stop.x + dx / zoom,
        stop.z + dy / zoom,
        12,
        lit(world, m) ? "#7cffde" : "#ffcf88",
        m.id,
      );
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = "bold 16px sans-serif";
      c.fillStyle = "#183855";
      c.fillText(String(stop.number), a + dx, b + dy + 0.8);
      c.restore();
      continue;
    }
    dot(m.at.x, m.at.z, 7, lit(world, m) ? "#56ffe6" : "#dac6f4", m.id);
    const right =
      m.at.x > 140 || deep || m.at.x === -144 || (m.at.x > 65 && m.at.x < 120);
    if (m.id.endsWith(".fern-mouth")) label(m.title, m.at.x, m.at.z, 54, 4);
    else if (m.id.endsWith(".pine") || m.id.endsWith(".adit"))
      label(m.title, m.at.x, m.at.z, -57, 6);
    else if (m.id.endsWith(".hearth")) label(m.title, m.at.x, m.at.z, 47, 25);
    else if (m.id.endsWith(".meadow-way"))
      label(m.title, m.at.x, m.at.z, -67, 6);
    else if (m.id.endsWith(".dew.entry"))
      label(m.title, m.at.x, m.at.z, -45, 24);
    else if (deep && m.id.includes(".network."))
      label(m.title, m.at.x, m.at.z, 55, m.id.endsWith(".fork") ? 22 : -13);
    else if (m.id.endsWith(".zenith")) label(m.title, m.at.x, m.at.z, 38, 26);
    else if (m.id.endsWith(".pier")) label(m.title, m.at.x, m.at.z, -56, 8);
    else
      label(
        m.title,
        m.at.x,
        m.at.z,
        deep ? -65 : right ? 53 : -50,
        deep ? 6 : m.at.z > 95 ? 24 : 6,
      );
  }
  if (layer === "L+2") {
    label("天弦星庭", 130, -233, -52, 5);
    label("云舟", 149, -208, -44, 37);
    label("流芳花园", 145, -132, -57, 45);
    label("观澜天台", 196, -132, 2, 54);
  }
  if (layer === "L+1") label("渡风台", -72, -86);
  if (layer === "L-1") {
    label("南 · 银月林", mineX, -40, -80, 4);
    if (cells.size) label("蕨林东口", -113, -50, 64, 3);
    label("沉钟遗迹", mineX, -101, -78, 5);
    label("北 · 夜镜地湖", mineX, -123, -76, 4);
  }
  if (layer === "L-2") {
    label("水下石幕", mineX, -168, -80, 4);
    if (cells.size) label("暗河石门", -84, -178, 57, 4);
    label("南 · 回矿道", mineX, -129, -77, 5);
  }
  if (current === layer) dot(x, z, 5, "#ff623f");
  label("N", ox, oz, -231, -218);
  canvas.onclick = (e) => {
    const b = canvas.getBoundingClientRect(),
      a = ((e.clientX - b.x) * 510) / b.width - 255,
      v = ((e.clientY - b.y) * 510) / b.height - 255;
    const dist = (t: (typeof hit)[number]) => Math.hypot(t.a - a, t.b - v);
    const nearest = hit.sort((q, t) => dist(q) - dist(t))[0];
    if (nearest && dist(nearest) < 21) {
      const e=document.getElementById(nearest.id);
      e?.scrollIntoView({block:"nearest"});
      if(e instanceof HTMLButtonElement&&!e.disabled) e.focus({preventScroll:true});
    }
  };
  return canvas;
}
