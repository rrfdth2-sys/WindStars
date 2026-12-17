import {cropDiscoveryDoor,mountDiscoveryFootPreview} from "./m02-discovery-foot-shared";
import { bodyById } from "./water/catalog";
import { studies } from "./active";
import { shapeRock } from "./karst";
import { sculptExisting } from "./regional-rock";
import { tidalFinish } from "./tidal-finish";
import { clearDryPortalView } from "./regional-portal-view";
import { mountRock } from "./rock-finish";
import * as T from "three";
import { mineStone } from "../world/caverns";
import { time } from "../sky";
import { cells, cellAt, openJoin } from "./cells";
import { height } from "../land";
import { cyl, glow, mesh, group } from "../art";
import type { Physics } from "../physics";
export function excavation(scene: T.Scene, phys: Physics) {
  if (!cells.size) return;
  const plan = studies[0]?.caveStudy,
    geology = plan?.beds.length ? shapeRock(plan, studies[0].features) : undefined,
    regional = plan?.regional ? sculptExisting(plan.regional,plan.seed) : undefined;
  const patina=plan?.tidalFinish?tidalFinish(plan.tidalFinish):undefined;
  type Cell=NonNullable<ReturnType<typeof cellAt>>;
  const tideMark:number[]=[];
  const echoMark:number[]=[];
  let echoFaces=0;
  const localEcho=(c?:Cell)=>c?.id==="echo-run"&&c.layer==="L-2"&&!c.open&&!c.shaft&&!c.exit;
  function echoWeight(c?:Cell){
    if(localEcho(c))return 1;
    // Narrow colour transition on the immediately touching original faces.
    // No extra face or other material scope; no change to the old floor.
    if(!c||c.layer!=="L-2"||c.open||c.shaft||c.exit)return 0;
    return [[0,1],[1,0],[0,-1],[-1,0]].some(([dx,dz])=>
      localEcho(cellAt(c.x+dx,c.z+dz))) ? .35 : 0;
  }
  const tread:number[]=[];
  let markedFaces=0;
  const pos: number[] = [],
    idx: number[] = [],
    colors: number[] = [],
    marks:number[]=[];
  function face(
    a: number[],
    b: number[],
    c: number[],
    d: number[],
    tint: number,
    survey?: number[][],
    finishCell?:Cell,
    rockWall=false,
    floorTrail?:Cell,
    echoCell?:Cell,
  ) {
    const i = pos.length / 3;
    const color=new T.Color(tint).toArray();
    let marked=false;
    const echo=echoWeight(echoCell);
    if(echo)echoFaces+=2;
    [a,b,c,d].forEach((v,i)=>{
      pos.push(...v);
      echoMark.push(echo);
      colors.push(...color);
      if(regional)marks.push(...(survey?.[i]??[0,0,0]));
      if(patina){
        const val=finishCell?patina(finishCell,v,rockWall):0;
        marked||=val>.005;
        tideMark.push(val);
        const x=floorTrail?.x, z=floorTrail?.z;
        // Wear in the existing floor, not a mesh or HUD line. The dry
        // north/south route is worn; the short viewing spur tapers off
        // before the drop towards the optional submerged route.
        tread.push(plan?.tidalFinish?.balcony&&x!==undefined&&z!==undefined&&
          floorTrail?.layer==="L-2"&&!floorTrail.open&&!floorTrail.shaft&&
          ((floorTrail.id==="dry-descent"&&x>=-108&&x<=-105&&z>=-168&&z<=-155)||
           (floorTrail.id==="river-balcony"&&x>=-105&&x<=-93&&z>=-162&&z<=-159))
          ? 1 : 0);
      }
    });
    if(marked)markedFaces+=2;
    idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  for (const cell of cells.values()) {
    const { x, z, floor, open, shaft } = cell;
    const corners = [
      [x, z],
      [x, z + 1],
      [x + 1, z + 1],
      [x + 1, z],
    ];
    const bottom = corners.map(([u, v]) => [u, floor(u, v), v]);
    const targeted = geology?.own(cell),
      tie = geology?.tieback(cell);
    const crown=regional?.at(cell)? regional.crown(cell,corners):undefined;
    const top = targeted
      ? geology!.surface(cell, corners, bottom)
      : crown?.positions ?? bottom.map(([u, y, v]) => [
          u,
          open ? Math.max(y, height(u, v)) : y + cell.height,
          v,
        ]);
    if (tie) {
      geology!.patch(bottom, tie, 0, 1.07);
      geology!.patch([top[3], top[2], top[1], top[0]], tie, 2, 0.9);
    } else if (!targeted)
      face(
        bottom[0],
        bottom[1],
        bottom[2],
        bottom[3],
        cell.layer === "L-2" ? 0x427c8b : 0x697993,
        undefined,undefined,false,cell,
      );
    if (!open && !targeted && !tie)
      face(top[3], top[2], top[1], top[0], 0x30345a,crown?.finish.slice().reverse(),cell,false,undefined,cell);
    if(crown)for(const {positions:[a,b,c,d],finish} of regional!.pendants(cell))face(a,b,c,d,0x655a63,finish);
    const dirs = [
      [-1, 0],
      [0, 1],
      [1, 0],
      [0, -1],
    ];
    dirs.forEach(([dx, dz], i) => {
      const n = cellAt(x + dx, z + dz),
        j = (i + 1) % 4;
      if (n) {
        // Seal vertical reveals once. Different room heights, a ramp meeting
        // a landing, and a shaft meeting a gallery must not leave a view out
        // of the world or add a full-height wall across the walkable opening.
        if (i === 1 || i === 2) {
          const at = (k: number) => {
            const [a, , b] = bottom[k],
              floor = n.floor(a, b);
            return [
              [a, floor, b],
              geology?.own(n)
                ? geology.roof(n, a, b)
                : regional?.top(n,a,b) ?? [
                    a,
                    n.open ? Math.max(floor, height(a, b)) : floor + n.height,
                    b,
                  ],
            ];
          };
          const [lowA, highA] = at(i),
            [lowB, highB] = at(j);
          if (
            Math.max(
              Math.abs(lowA[1] - bottom[i][1]),
              Math.abs(lowB[1] - bottom[j][1]),
            ) > 0.001
          )
            face(bottom[i], bottom[j], lowB, lowA, 0x445570,undefined,undefined,false,undefined,localEcho(cell)?cell:n);
          if (
            Math.max(
              Math.abs(highA[1] - top[i][1]),
              Math.abs(highB[1] - top[j][1]),
            ) > 0.001
          )
            face(highA, highB, top[j], top[i], 0x394c64,undefined,patina?.(cell,highA)?cell:n,false,undefined,localEcho(cell)?cell:n);
        }
        return;
      }
      if (openJoin(cell, dx)) return;
      if (targeted) {
        geology!.wall(cell, bottom[i], bottom[j], dx, dz);
        return;
      }
      if (tie)
        geology!.patch([bottom[i], bottom[j], top[j], top[i]], tie, 1, 0.91);
      else if(crown)
        for(const {positions:[a,b,c,d],finish} of regional!.wall(cell,bottom[i] as [number,number,number],bottom[j] as [number,number,number]))
          face(a,b,c,d,0x445570,finish,cell,false,undefined,cell);
      else
        face(bottom[i], bottom[j], top[j], top[i], shaft ? 0x533e48 : 0x445570,undefined,cell,true,undefined,cell);
      if (!open && (x + z) % 9 === 0) {
        const [a, y, b] = bottom[i],
          u = a + (bottom[j][0] - a) * 0.5 - dx * 0.12,
          v = b + (bottom[j][2] - b) * 0.5 - dz * 0.12;
        const o = group(scene, u, y, v);
        cyl(o, 0x324963, 0, cell.height * 0.5, 0, 0.17, 0.23, cell.height, 8);
        for (const h of [0.3, 1.58, cell.height - 0.25])
          cyl(o, 0xe3b466, 0, h, 0, 0.26, 0.26, 0.12, 8);
        mesh(
          o,
          new T.OctahedronGeometry(0.18),
          new T.MeshBasicMaterial({
            color: cell.layer === "L-1" ? 0x68faff : 0xffbd75,
          }),
          -dx * 0.22,
          1.9,
          -dz * 0.22,
        ).scale.y = 1.65;
        glow(
          o,
          -dx * 0.3,
          1.9,
          -dz * 0.3,
          2.45,
          cell.layer === "L-1" ? 0x42efff : 0xff9b4c,
          0.76,
        );
      }
    });
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  if(regional)geo.setAttribute("survey",new T.Float32BufferAttribute(marks,3));
  if(patina) {
    geo.setAttribute("tidePatina",new T.Float32BufferAttribute(tideMark,1));
    geo.setAttribute("mineTread",new T.Float32BufferAttribute(tread,1));
  }
  if(echoFaces)geo.setAttribute("echoFace",new T.Float32BufferAttribute(echoMark,1));
  geo.setIndex(idx);
  const foot=import.meta.env.VITE_WS_M02_DISCOVERY_FOOT==="1";
  if(foot&&(!import.meta.env.PROD||typeof location==="undefined"||
    location.href!=="https://appassets.androidplatform.net/index.html"||
    import.meta.env.VITE_WS_M02_DISCOVERY!=="1"||import.meta.env.VITE_WS_U01_V2_COPY!=="1"))
    throw Error("The sealed discovery corridor must never open on an unpinned entry");
  const fitted=foot?cropDiscoveryDoor(geo):null;
  if(!fitted)geo.computeVertexNormals();
  const surfaceY=echoFaces?bodyById("echo-run").points[0][1]:undefined;
  const surface = mesh(scene, geo, mineStone(time,0,undefined,!!regional,!!patina,surfaceY));
  if(echoFaces)surface.userData.echoFinish={triangles:echoFaces,surfaceY};
  if(patina)surface.userData.tidePatina={faces:markedFaces,profile:plan!.tidalFinish!.profile};
  if(regional){
    surface.userData.regionalShell=regional.stats();
    clearDryPortalView(scene,plan!.regional!);
  }
  surface.name = "network/rock";
  phys.shell(fitted?.vertices??pos, fitted?.indices??idx, 0);
  if(fitted)mountDiscoveryFootPreview(scene,phys);
  if (geology && plan) return mountRock(scene, phys, geology.finish(), plan);
}
