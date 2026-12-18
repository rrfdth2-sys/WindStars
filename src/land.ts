import { ravineTransition } from "./cartography/valley-pass";
import { ravineGeology } from "./cartography/ravine-geology";
import { cleared, pigment, raised, exteriorCell, exteriorDistricts, withinWorld } from "./cartography/active";
import { sculptBed } from "./cartography/water/bed";
import { cablePlaza, earthwork, perforated, cellAt } from "./cartography/cells";
import { lodge, mouth, lane } from "./world/strata";
import { plots } from "./core/protocol";
import * as T from "three";
export const { sin, cos, exp, hypot, abs, max, min, PI } = Math;
let seed = 287;
// Downstream landmarks retain the stream position after the original S2 canopy pass.
export function beginLandmarks() {
  seed = 644850898;
}
export const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
export const clamp = (n: number, l = 0, h = 1) => min(h, max(l, n));
export const dist = (x: number, z: number) =>
  hypot(x, z * 1.06) + 4 * sin(x * 0.08) + 3 * cos(z * 0.12);
export const trail = (z: number) =>
  0.55 * (z - 115) + 3 * sin((z - 115) * 0.15);
export function path(x: number, z: number) {
  return min(
    riverPass?.dry(x,z) ?? 999,
    abs(dist(x, z) - 91),
    z > 95 && z < 115 ? abs(x - 17 + max(0, z - 100) * 1.13) : 999,
    z > 59 && z < 110 ? abs(x + 1.15 * (z - 109)) : 999,
    z > 86 ? abs(x - trail(z)) : 999,
    x < -84 ? abs(z - 20 * sin(x * 0.06)) : 999,
    hypot(x - 130, z + 142) * 0.18,
  );
}
export const river = (x: number) =>
  8 + 12 * sin((x - 68) * 0.043) + 5 * sin(x * 0.094);
export const streamDist = (x: number, z: number) =>
  x < 42 ? 999 : abs(z - river(x));
function rawHeight(x: number, z: number) {
  const d = dist(x, z),
    g = (a: number, b: number, s: number, t = s) =>
      exp(-(((x - a) / s) ** 2 + ((z - b) / t) ** 2));
  const hills =
    6 +
    3 * sin(x * 0.067 + z * 0.032) +
    2.6 * cos(z * 0.094 - x * 0.013) +
    1.1 * sin(x * 0.18) * cos(z * 0.107) +
    0.4 * cos(z * 0.31 + x * 0.23);
  const ridge =
    72 * g(130, -142, 49, 57) +
    45 * g(172, -93, 36) +
    34 * g(62, -164, 30) +
    25 * g(-84, -170, 60) +
    22 * g(-194, 120, 46);
  return (
    max(-9, min(0, (d - 71) * 0.54)) +
    clamp((d - 71) / 26) *
      (hills +
        2.65 * g(0, 112, 10, 7) +
        13 * g(0, 121, 45, 25) +
        10 * g(-37, 81, 18) +
        ridge * (1 + 0.045 * sin(x * 0.29) * cos(z * 0.16)) +
        max(0, d - 210) * 0.23)
  );
}
// Permanent surveyed plots. The same footprint remains when an inn is uninstalled.
const lots = [...plots.values(), lodge];
export function reserved(x: number, z: number, pad = 0, legacy = false) {
  if (!legacy && riverPass?.clear(x,z,pad)) return true;
  if (!legacy && exteriorDistricts.length && !withinWorld(x,z)) return true;
  if (!legacy && (cablePlaza(x, z, pad) || cellAt(x, z)?.open || cleared(x, z))) return true;
  if (!legacy && lane(x, z) < 1.52 + pad) return true;
  if (!legacy && abs(x + 144) < 3.5 + pad && z < -21 && z > -57) return true;
  for (const lot of lots)
    if (
      (lot !== lodge || !legacy) &&
      abs(x - lot.x) < 7.4 + pad &&
      abs(z - lot.z - 0.8) < 7.1 + pad
    )
      return true;
  return false;
}
const peak = rawHeight(130, -142) + 2;
function baseline(x: number, z: number, legacy = false) {
  const d = hypot(x - 130, z + 142),
    u = clamp((d - 8) / 7);
  let h = rawHeight(x, z) * u + (peak - 0.025) * (1 - u);
  let bank = streamDist(x, z);
  if (x > 46) {
    const crag = clamp((x - 125) / 60) * clamp((bank - 8) / 6);
    h +=
      crag *
      (28 + 7 * sin(x * 0.28) + 5 * cos(z * 0.14)) *
      clamp((70 - bank) / 25);
    const mask = clamp((bank - 5) / 12);
    h = Math.min(h, -2.45 + mask * (h + 2.45));
  }
  const plaza = clamp((hypot(x - 38, z - 76) - 15) / 9);
  h = plaza * h + (1 - plaza) * 3.2;
  const cross = clamp((abs(x - 107) - 5) / 9);
  if (bank < 26)
    h = h * cross + (1 - cross) * (-2.45 + 6.55 * clamp((bank - 5) / 11));
  const grotto = clamp((hypot(x + 144, z + 25) - 7) / 7);
  h = grotto * h + (1 - grotto) * 8.3;
  const rim = clamp(max(abs(x + 144) - 4, abs(z + 47) - 10) / 3);
  if (!legacy) h = rim * h + (1 - rim) * 8.3;
  if (z > 76 && x > 3)
    for (const lot of lots) {
      if (legacy && lot === lodge) continue;
      const d = max(abs(x - lot.x) - 7, abs(z - lot.z - 1) - 7);
      if (d < 5) {
        const k = clamp(d / 5);
        return lot.y - 0.14 + (h - lot.y + 0.14) * k * k * (3 - 2 * k);
      }
    }
  return h;
}
export const priorSurvey = (x:number,z:number) =>
  sculptBed(x, z, earthwork(x, z, raised(x, z, baseline)));
// Only the exact extended corridor owns this field. No editor/old-world
// survey change and no mutation of a frozen district, source asset or save.
const valleyDistrict=(import.meta.env.DEV || __WS_PRIVATE_CREEK__) &&
  exteriorDistricts.find(d=>d.id==="creekwind" && d.exterior?.tributary?.flowTo==="ravine" && d.ways.some(w=>w.id==="cw-main"));
export const riverPass=valleyDistrict ? ravineTransition(valleyDistrict,river,priorSurvey) : undefined;
const presentTerrain=(x:number,z:number)=>riverPass ? riverPass.height(x,z) : priorSurvey(x,z);
let scopedTerrain=presentTerrain;
/** Opt-in before both render mesh and physical terrain are sampled. The
 * ordinary world has no caller, and legacy archaeology still bypasses it. */
export function mountLocalGroundCandidate(apply:(base:typeof presentTerrain)=>typeof presentTerrain) {
  if(import.meta.env.VITE_WS_M02_WORLD!=="1"||scopedTerrain!==presentTerrain)
    throw Error("Local ground can be registered once, in an isolated candidate");
  scopedTerrain=apply(presentTerrain);
}
// Exact 1m cells share canonical x/z coordinates across base/exterior render
// tiles and 32m streaming Rapier chunks. Only an isolated build may install
// them, before the first terrain mesh/collider exists.
type HalfCell=readonly [number,number,0|1];
let cutCells: ReadonlySet<string> | undefined;
let cutRows:readonly HalfCell[]=[];
let cutMinX=0,cutMaxX=0,cutMinZ=0,cutMaxZ=0;
function registerTerrainCut(patches:readonly (readonly HalfCell[])[],siteLimit=3,extend=false){
  if(cutCells&&!extend||!patches.length||patches.length>siteLimit)throw Error("isolated bounded M02 terrain openings required");
  const keys=new Set<string>(extend?cutCells:undefined),rows:HalfCell[]=extend?[...cutRows]:[];
  for(const cells of patches){
    if(!Array.isArray(cells)||cells.length<1||cells.length>1024)throw Error("invalid controlled patch size");
    let loX=Infinity,loZ=Infinity,hiX=-Infinity,hiZ=-Infinity;
    for(const [x,z,k] of cells){
      if(!Number.isSafeInteger(x)||!Number.isSafeInteger(z)||!withinWorld(x+.5,z+.5)||
         mouth(x+.5,z+.5)||(k!==0&&k!==1)||keys.has(x+","+z+","+k))
        throw Error("M02 opening is outside its unique eligible world cell");
      keys.add(x+","+z+","+k);rows.push([x,z,k]);
      loX=Math.min(loX,x);hiX=Math.max(hiX,x+1);loZ=Math.min(loZ,z);hiZ=Math.max(hiZ,z+1);
    }
    if(hiX-loX>64||hiZ-loZ>64)throw Error("M02 opening exceeds the sample footprint");
  }
  cutMinX=Math.min(...rows.map(r=>r[0]));cutMaxX=Math.max(...rows.map(r=>r[0]+1));
  cutMinZ=Math.min(...rows.map(r=>r[1]));cutMaxZ=Math.max(...rows.map(r=>r[1]+1));cutCells=keys;cutRows=rows;
}
export function mountLocalTerrainOpenings(cells:readonly HalfCell[]){
  if(import.meta.env.VITE_WS_M02_RETURN_SAMPLE!=="1"&&(import.meta.env.VITE_WS_M02_NORTH_BORE!=="1"||cells.length!==44))throw Error("isolated sample required");
  registerTerrainCut([cells]);
}
export function mountNorthAssemblyOpenings(core:readonly HalfCell[],predecessor:readonly HalfCell[]){
  if(import.meta.env.VITE_WS_M02_NORTH_SPLICE_SHA!=="5e70841957b272c2a191ffabfc5bca8f6ae98b054458065c30365a70b8138a93"||
     core.length!==44||predecessor.length!==22)
     throw Error("North assembly may only mount the exact scoped existing surface cuts");
  registerTerrainCut([core,predecessor]);
}
export function mountWestChainTerrainOpenings(patches:readonly (readonly HalfCell[])[]){
  if(import.meta.env.VITE_WS_U01_WEST_CHAIN!=="cut"||patches.length!==3)throw Error("isolated western construction required");
  registerTerrainCut(patches);
}
export function mountUnifiedReturnOpenings(patches:readonly (readonly HalfCell[])[]){
  if(import.meta.env.VITE_WS_U01_RETURN_COLD!==(import.meta.env.VITE_WS_U01_RETURN_MOUTH_PILOT==="lap"?
    "33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868":
    "ece9a83632874055b21f231c16c3babc636973ab26e451ef5a2c4ce927c5c70c")||
     patches.length!==7||patches.reduce((n,p)=>n+p.length,0)!==445)
    throw Error("Closed return requires all exact original half-cell owners before changing a candidate");
  registerTerrainCut(patches,7);
}
/** Opt-in, exact ridge shaft: no old cave mouth or further ground owner may be replaced. */
export function mountTideShaftTerrain(nodes:readonly [number,number,number,number][],halves:readonly HalfCell[]){
  if(!import.meta.env.VITE_WS_M02_SHAFT_PIN||scopedTerrain===presentTerrain||nodes.length!==137||halves.length!==84)
    throw Error("M02 shaft requires the sealed G terrain");
  const base=scopedTerrain,grades=new Map<string,number>();
  for(const [x,z,before,y] of nodes){
    if(!Number.isSafeInteger(x)||!Number.isSafeInteger(z)||!Number.isFinite(before)||!Number.isFinite(y)||
       grades.has(x+","+z)||!withinWorld(x,z)||Math.abs(base(x,z)-before)>.00005||!(before-y>0&&before-y<=.90))
       throw Error("M02 shaft local relief no longer fits its original survey");
    grades.set(x+","+z,y);
  }
  if(import.meta.env.VITE_WS_M02_UNIFIED==="1"){
    // Two byte-pinned sources in one private candidate, not a general bypass.
    // Recheck complete half-cell ownership; a failed overlap leaves the prior
    // footprint intact. Grade changes are forbidden even at its four corners.
    if(!cutCells||cutRows.length!==445||cutRows.some(([x,z])=>
      [grades.has(x+","+z),grades.has((x+1)+","+z),grades.has(x+","+(z+1)),grades.has((x+1)+","+(z+1))].some(Boolean)))
      throw Error("M02 combine requires disjoint original terrain owners");
    registerTerrainCut([halves],1,true);
  }else registerTerrainCut([halves]);
  scopedTerrain=(x,z)=>grades.get(x+","+z)??base(x,z);
}
/** Civil-only native commissioning; this never releases the existing caps
 * or acquires another route or seat. Only the pinned donor may add its halves. */
export function mountUnifiedSaddleCivilOpenings(rows:readonly HalfCell[],verifiedSha:string){
  if(import.meta.env.VITE_WS_M02_SADDLE_COMMISSION!=="5d8f631dd74b1c8e2cc9dc75cd6946565e6582fe6f1ba1cdfd0d74589fac64cd"||
     verifiedSha!==import.meta.env.VITE_WS_M02_SADDLE_COMMISSION||
     import.meta.env.VITE_WS_M02_UNIFIED!=="1"||!import.meta.env.VITE_WS_M02_SHAFT_PIN||
     !cutCells||cutRows.length!==529||rows.length!==236)
    throw Error("M02 Saddle civil witness requires one exact unmodified combined owner");
  registerTerrainCut([rows],1,true);
}
export const localOpenTriangle=(x:number,z:number,k:number)=>!!cutCells?.has(x+","+z+","+k);
export const localOpenIntersects=(x:number,z:number,size:number)=>
  !!cutCells&&x<cutMaxX&&x+size>cutMinX&&z<cutMaxZ&&z+size>cutMinZ&&cutRows.some(([a,b])=>a>=x&&a<x+size&&b>=z&&b<z+size);
export function height(x: number, z: number, legacy = false) {
  return legacy ? baseline(x,z,true) : scopedTerrain(x,z);
}
export const sites = [
  ["风语草原", 0, 115],
  ["镜月湖泊", -15, 72],
  ["浮空遗迹", 34, -10],
  ["星落山峰", 130, -142],
  ["银月森林", -144, -12],
  ["流灯古镇", 38, 86],
  ["碧峡栈道", 107, river(107) + 18],
] as const;
export const islands = [
  [34, -10, 36, 15],
  [67, -34, 48, 8],
  [12, 1, 28, 5],
  [49, -5, 22, 3],
  [-72, -86, 40, 9],
  [-90, -70, 34, 3],
];
export const ground = (x: number, z: number) => max(height(x, z), -0.82);
export function floor(x: number, z: number, y: number) {
  let h = ground(x, z);
  for (const [a, b, c, r] of islands)
    if (y >= c - 0.35 && hypot(x - a, z - b) < r) h = max(h, c);
  return h;
}
export function area(x: number, z: number, y: number) {
  if (hypot(x - 38, z - 76) < 22) return 5;
  if (x > 85 && streamDist(x, z) < 36) return 6;
  return y > 20 && hypot(x - 34, z + 10) < 57
    ? 2
    : dist(x, z) < 82
      ? 1
      : x < -87 && z < 87
        ? 4
        : x > 44 && z < -68
          ? 3
          : 0;
}
export const color = (x: number, z: number, y: number,noise=rand()) => {
  let c = new T.Color(
    y > 57 ? 0xa9bca9 : x < -87 && z < 87 ? 0x469686 : 0x589d67,
  );
  c.lerp(
    new T.Color(0xc5db69),
    clamp(
      0.27 + 0.24 * sin(z * 0.23 + x * 0.11) + 0.17 * cos(x * 0.38 - z * 0.19),
    ),
  );
  return c
    .lerp(
      new T.Color(0xe4be87),
      clamp(
        max(
          1.4 - y * 0.58,
          (1.62 + 0.21 * sin(x * 3.7 + z) - min(lane(x, z), path(x, z))) * 1.05,
        ),
      ),
    )
    .multiplyScalar(0.91 + noise * 0.15);
};
function baked(x:number,z:number,y:number,noise?:number) {
  let c = color(x, z, y, noise);
  const tint = pigment(x, z);
  if (tint !== undefined) c.lerp(new T.Color(tint), 0.86);
  if (abs(height(x + 1, z) - y) + abs(height(x, z + 1) - y) > 1.4)
    c.lerp(new T.Color(0x767f89), 0.7);
  const habitat = riverPass?.habitatAt(x, z);
  if (habitat)
    c.lerp(new T.Color(0x57724f).lerp(new T.Color(0x99ab6f), habitat.sun),
      habitat.soil * 0.68);
  // Heightfield cavity occlusion, baked once at build-up.
  let cavity =
    height(x + 2, z) +
    height(x - 2, z) +
    height(x, z + 2) +
    height(x, z - 2) -
    4 * y;
  c.multiplyScalar(1 - clamp(cavity * 0.095, 0, 0.35));
  return c;
}
// Same metre vertices, SE/SW diagonal and cell filter as Physics.stream.
// Only the part beyond the existing terrain apron adds geometry. Independent
// stable colour jitter cannot advance the seeded B24 landscape stream.
function lithology(g: T.BufferGeometry, enabled: boolean) {
  if (!enabled || !riverPass) return false;
  const p=g.getAttribute("position"), code=new Uint8Array(p.count*2);
  let present=false;
  for(let i=0;i<p.count;i++){
    const [rock,sediment]=ravineGeology(p.getX(i),p.getY(i),p.getZ(i),height,river,riverPass.dry);
    code[2*i]=rock;
    code[2*i+1]=sediment;
    present ||= rock > 0;
  }
  if(present)g.setAttribute("ravineLithology",new T.Uint8BufferAttribute(code,2,true));
  return present;
}
function exteriorTerrain(scene:T.Scene, withRock:boolean) {
  const material=new T.MeshLambertMaterial({vertexColors:true});
  material.name="valley-floor";
  const detailed=material.clone();
  detailed.userData.ravineGeology=true;
  const chunks=new Set<string>();
  for(const d of exteriorDistricts) {
    const [x0,z0,x1,z1]=d.field.bounds;
    for(let x=Math.floor(x0/32)*32;x<x1;x+=32)
      for(let z=Math.floor(z0/32)*32;z<z1;z+=32){
        const key=x+","+z;
        if(chunks.has(key)) continue;
        chunks.add(key);
        const vertices:number[]=[],colors:number[]=[],faces:number[]=[];
        const seen=new Map<number,number>();
        function vertex(i:number,j:number) {
          const key=i*33+j;
          if(seen.has(key))return seen.get(key)!;
          const index=vertices.length/3;
          const u=x+i,v=z+j,y=height(u,v);
          const noise=(Math.imul(u,73856093)^Math.imul(v,19349663))>>>0;
          const tint=baked(u,v,y,noise/0x100000000);
          seen.set(key,index);
          vertices.push(u,y,v);
          colors.push(tint.r,tint.g,tint.b);
          return index;
        }
        for(let u=0;u<32;u++)for(let v=0;v<32;v++){
          if(!exteriorCell(x+u,z+v))continue;
          const a=vertex(u,v),b=vertex(u,v+1),c=vertex(u+1,v),e=vertex(u+1,v+1);
          if(!localOpenTriangle(x+u,z+v,0))faces.push(a,b,c);
          if(!localOpenTriangle(x+u,z+v,1))faces.push(b,e,c);
        }
        if(!faces.length)continue;
        const g=new T.BufferGeometry();
        g.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
        g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
        g.setIndex(faces);
        g.computeVertexNormals();
        const m=new T.Mesh(g,lithology(g,withRock)?detailed:material);
        m.name="forge-exterior:"+key;
        m.receiveShadow=true;
        scene.add(m);
      }
  }
}

export function terrain(scene: T.Scene, withRock=true) {
  const tiles: T.LOD[] = [];
  for (let i = -5; i < 5; i++)
    for (let j = -5; j < 5; j++) {
      const g = new T.PlaneGeometry(52, 52, 52, 52)
          .rotateX(-PI / 2)
          .translate(i * 52 + 26, 0, j * 52 + 26),
        p = g.attributes.position,
        cols = [];
      for (let k = 0; k < p.count; k++) {
        const x = p.getX(k),
          z = p.getZ(k),
          y = height(x, z);
        p.setY(k, y);
        const c = baked(x,z,y);
        cols.push(...c.toArray());
      }
      g.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
      const legacyCut = perforated(i * 52, j * 52, 52);
      const cut = legacyCut||localOpenIntersects(i*52,j*52,52);
      if (cut) {
        const faces: number[] = [];
        for (let k = 0; k < g.index!.count; k += 6) {
          const a = g.index!.getX(k);
          if (!legacyCut||!mouth(p.getX(a) + 0.5, p.getZ(a) + 0.5))
            for(let j=0;j<2;j++)if(!localOpenTriangle(p.getX(a),p.getZ(a),j))
              for(let n=0;n<3;n++)faces.push(g.index!.getX(k+3*j+n));
        }
        g.setIndex(faces);
      }
      g.computeVertexNormals();
      let m = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true }));
      m.material.name = "valley-floor";
      if(lithology(g,withRock))m.material.userData.ravineGeology=true;
      m.receiveShadow = true;
      // Keep each edge at full resolution. Fan the outer row into a coarser interior.
      const indices: number[] = [];
      for (let z = 0; z < 52; z += 4)
        for (let x = 0; x < 52; x += 4) {
          const corners = [
            z * 53 + x,
            z * 53 + x + 4,
            (z + 4) * 53 + x + 4,
            (z + 4) * 53 + x,
          ];
          const detail = [z === 0, x === 48, z === 48, x === 0];
          if (!detail.includes(true)) {
            indices.push(
              corners[0],
              corners[3],
              corners[1],
              corners[1],
              corners[3],
              corners[2],
            );
            continue;
          }
          const center = corners[0] + 108;
          for (let edge = 0; edge < 4; edge++) {
            let n = detail[edge] ? 4 : 1,
              start = corners[edge],
              step = (corners[(edge + 1) % 4] - start) / n;
            for (let k = 0; k < n; k++)
              indices.push(center, start + (k + 1) * step, start + k * step);
          }
        }
      const far = new T.BufferGeometry();
      for (let key of ["position", "normal", "color"])
        far.setAttribute(key, g.getAttribute(key));
      if(g.hasAttribute("ravineLithology"))far.setAttribute("ravineLithology",g.getAttribute("ravineLithology"));
      far.setIndex(cut ? g.index : indices);
      const tile = new T.LOD();
      tile.position.set(i * 52 + 26, 0, j * 52 + 26);
      let simple = new T.Mesh(far, m.material);
      simple.position.copy(tile.position).negate();
      m.position.copy(simple.position);
      tile.addLevel(m, 0);
      tile.addLevel(simple, 107);
      scene.add(tile);
      tiles.push(tile);
    }
  if(exteriorDistricts.length)exteriorTerrain(scene,withRock);
  return (quality: number) => {
    for (const t of tiles) t.levels[1].distance = [60, 107, 142, 190][quality];
  };
}
