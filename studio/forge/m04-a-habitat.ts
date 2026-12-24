// A measured extension to the existing Forge scatter checks, for L0 only.
// Deliberately consumes the mounted R8 scene instead of replacing frozen plots or a district.
import * as T from "three";
import { clearance } from "./scatter";
import { layout, type Point } from "../../src/cartography/layout";
import { districts } from "../../src/cartography/active";
import { onSpan } from "../../src/cartography/paths";
import { area, path, reserved } from "../../src/land";
import { auditSelection, requireApproved } from "../../src/resources/registry";
import type { Habitat, Island, Plant, Stamp, Triple } from "../../src/cartography/m04-a-surface";

type Pair = [number,number];
type Tier = Stamp["through"];
type Swath = [number,number,number,number,number,number,number];
export type Survey = {
  site: Island["site"]; bounds: Island["bounds"]; roots: [Triple,Triple,Triple];
  cameras: Triple[]; path: Pair[]; blockers: number[][]; neighbours: Triple[];
  height: (x:number,z:number)=>number;
  wet: (x:number,y:number,z:number)=>boolean;
  confirm: (x:number,z:number,stem:number)=>string | undefined;
};
// A closed list of measured sites. No arbitrary coordinates, model substitution or route edits.
type Options = { site:Island["site"]; seed:number; flowerDensity:number; ribbonWidth:number };
export type MeadowRecipe = {
  schema:1; id:"windstars.forge.surface.m04-a.v1"; world:"windstars"; lane:"M04-A"; layer:"L0"; sites:Options[];
};
export const windcombSample:MeadowRecipe = {"schema":1,"id":"windstars.forge.surface.m04-a.v1","world":"windstars","lane":"M04-A","layer":"L0","sites":[{"site":"windcomb","seed":296364,"flowerDensity":1,"ribbonWidth":1}]};
function knownKeys(obj:unknown,keys:string[]) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj) ||
      Object.keys(obj).sort().join("|")!==[...keys].sort().join("|")) throw Error("Unexpected habitat fields");
}
export function validateMeadow(value:unknown):MeadowRecipe {
  knownKeys(value,["schema","id","world","lane","layer","sites"]);
  const r=value as MeadowRecipe;
  if (r.schema!==1||r.id!==windcombSample.id||r.world!=="windstars"||r.lane!=="M04-A"||r.layer!=="L0"||
      !Array.isArray(r.sites)||!r.sites.length||r.sites.length>2) throw Error("Not a measured dry L0 recipe");
  if (new Set(r.sites.map(o=>o?.site)).size!==r.sites.length) throw Error("Duplicate habitat");
  for (const o of r.sites) {
    knownKeys(o,["site","seed","flowerDensity","ribbonWidth"]);
    if ((o.site!=="windcomb"&&o.site!=="petalshade")||!Number.isSafeInteger(o.seed)||o.seed<0||o.seed>0x7fffffff||
        !Number.isFinite(o.flowerDensity)||o.flowerDensity<.55||o.flowerDensity>1.25||
        !Number.isFinite(o.ribbonWidth)||o.ribbonWidth<.65||o.ribbonWidth>1.25)
      throw Error("Unsupported site or habitat range");
  }
  return r;
}
const up = new T.Vector3(0,1,0);
const round = (x: number) => Math.round(x*100000)/100000;
const point = ([x,z]: Pair): Point => [x,0,z,"L0"];
const flora: Plant[] = ["Fern_1","Bush_Common_Flowers","Flower_3_Group"];
const extent: Record<Plant,number> = {
  bloom5:.49, bloom9:.49, Fern_1:1.47, Bush_Common_Flowers:1.15, Flower_3_Group:1.24
};
function pinnedAssets() {
  const assets = [...flora,"CommonTree_1","CommonTree_5","Rock_Medium_1","Rock_Medium_3"].map(name => {
    const a = requireApproved(name);
    const rock = name.startsWith("Rock"), tree = name.startsWith("CommonTree");
    if (a.sourcePack !== "nature" || a.id !== "qtn:nature:"+name ||
        a.category !== (rock?"岩石":"植被") || !a.tags.includes("地表") ||
        a.collision !== (rock?"box":tree?"trunk":"none")) throw Error("Ineligible L0 asset "+name);
    return {id:a.id,sha256:a.sha256,role:rock?"retained rock":tree?"retained crown":"herb/shrub",
      collision:a.collision,license:a.license,triangles:a.triangles};
  });
  return assets;
}
function gardener(site: Survey, options:Options) {
  const { height, wet, bounds:[x0,z0,x1,z1] } = site;
  const plants: Stamp[] = [], groups = new Map<string,number>();
  const ways = districts.flatMap(d=>d.ways), walk = site.path.map(point);
  const corridor = (x:number,z:number) => {
    let nearest=Infinity;
    for (let i=1; i<walk.length; i++) nearest=Math.min(nearest,onSpan(x,z,walk[i-1],walk[i]).d);
    return nearest;
  };
  let state=options.seed;
  const rng = () => (state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
  const symmetric = () => rng()+rng()-1;
  const skip = (name: string) => (groups.set(name,(groups.get(name)??0)+1),false);
  const spots: [number,number,number][]=[];
  const place=(kind:Plant,x:number,z:number,size:number,tint:number,through:Tier,heading:number)=>{
    x=Math.fround(round(x)); z=Math.fround(round(z));
    const s=round(size), radius=extent[kind]*s;
    const blossom=kind.startsWith("bloom");
    const sweep=blossom?1.8*s : radius+.28*s;
    const stem=blossom?.275*s : radius*.62;
    if (Math.min(x-x0,x1-x,z-z0,z1-z)<sweep+.05) return skip("edge");
    if (corridor(x,z)<.79+sweep) return skip("walk");
    if (site.cameras.some(([u,v])=>Math.hypot(u-x,v-z)<1.05+radius)) return skip("lens");
    if (site.blockers.some(([u,v,r])=>Math.hypot(u-x,v-z)<r+.17+stem)) return skip("proxy");
    if (site.neighbours.some(([u,v,r])=>Math.hypot(u-x,v-z)<r+stem)) return skip("existing");
    if (spots.some(([u,v,r])=>Math.hypot(u-x,v-z)<r+stem)) return skip("cluster");
    const y=height(x,z);
    if (area(x,z,y)!==0 || reserved(x,z,sweep) || path(x,z)<sweep+2.1 ||
        wet(x,y,z)) return skip("surface");
    const normal=new T.Vector3(height(x-.2,z)-height(x+.2,z),.4,
                               height(x,z-.2)-height(x,z+.2)).normalize();
    if (normal.y < .88) return skip("grade");
    if (clearance([x,y,z,"L0"],sweep,layout.features,ways)) return skip("forge");
    for (const w of ways) for (let i=1;i<w.points.length;i++) {
      const a=w.points[i-1], b=w.points[i];
      if (a[3] !== "L0" || b[3] !== "L0") continue;
      if (onSpan(x,z,a,b).d < w.width*.5+sweep+.48) return skip("way");
    }
    const reason=site.confirm(x,z,stem);
    if (reason) return skip(reason);
    // The fern and bush sit on the local tangent. Flowers grow towards light.
    normal.lerp(up,blossom?.73:kind==="Flower_3_Group"?.27:.07).normalize();
    const q=new T.Quaternion().setFromUnitVectors(up,normal)
      .multiply(new T.Quaternion().setFromAxisAngle(up,heading));
    const embed=blossom?.014:kind==="Flower_3_Group"?.036:.024;
    plants.push({kind,xyz:[x,Math.fround(y-embed),z],q:q.toArray(),s,tint,through});
    spots.push([x,z,stem]); return true;
  };
  // Individually drawn compositions. Long swaths contain small, offset families
  // with shared petal tones. Keep the open gaps and feather the outside tips.
  function drifts(rows:Swath[],kind:Plant,palette:number[],slope:number) {
    for (const [cx,cz,dx,dz,baseWidth,baseCount,tone] of rows) {
      const width=baseWidth*options.ribbonWidth, count=Math.round(baseCount*options.flowerDensity);
      const length=Math.hypot(dx,dz);
      let n=0;
      for (let i=0;i<count*10 && n<count;i++) {
        const u=symmetric(),v=symmetric()*width + slope*(u*u-.24);
        const x=cx+dx*u-v*dz/length,z=cz+dz*u+v*dx/length;
        const size=.30+.34*rng()-.065*Math.abs(u);
        const far=n%7===1&&size>.47?2:n%3===0?1:0;
        if (place(kind,x,z,size,palette[rng()>.78?(tone+1)%palette.length:tone],
            far,rng()*2.8+Math.atan2(dx,dz))) n++;
      }
    }
  }
  // Arcs follow the under-canopy drip line and step down around the tall west slab.
  // This layout deliberately leaves an uneven crescent of bare ground on the uphill side.
  function halos(rows:[number,number,number,number,number,number,number,number][]) {
    const colors = [0xffd7db,0xff8a9f,0xffefbc,0xe1d2ff,0x9ac4ff];
    for (const [cx,cz,rx,rz,start,end,baseCount,tone] of rows) {
      const count = Math.round(baseCount*options.flowerDensity);
      let n = 0;
      for (let i=0;i<14*count && n<count;i++) {
        const a=start+(end-start)*rng();
        const d=1+.38*options.ribbonWidth*symmetric()+.065*Math.sin(5*a+cx);
        const x=cx+rx*d*Math.cos(a),z=cz+rz*d*Math.sin(a);
        const size=.27+.25*rng()+.065*Math.cos(a*2);
        const color=rng()>.32?colors[tone]:colors[(tone+1)%colors.length];
        const through=n%6===2?2:n%3===1?1:0;
        if (place("bloom9",x,z,size,color,through,Math.PI*.6-a+.8*symmetric())) n++;
      }
    }
  }
  function clumps(kind:Plant,points:[number,number,number,number,Tier][]) {
    for(const [x,z,s,tint,tier] of points)
      for(let i=0;i<12;i++) {
        const u=i?symmetric()*.76:0,v=i?symmetric()*.64:0;
        if (place(kind,x+u,z+v,s,tint,tier,rng()*Math.PI*2)) break;
      }
  }
  return { plants, clumps, drifts, halos, corridor, rejected:()=>Object.fromEntries(groups) };
}
function comb(g: ReturnType<typeof gardener>) {
  // Small cool fronds shadow the split, higher chartreuse foliage faces the sun.
  g.clumps("Bush_Common_Flowers",[
    [-25.53,121.51,.66,0xaad55d,2],[-27.98,128.98,.65,0x74ab78,2],
    [-33.39,120.06,.46,0x508a79,1],[-25.55,126.6,.49,0xb1ca6c,1],
  ]);
  g.clumps("Fern_1",[
    [-25.93,122.37,.44,0x99dcb7,1],[-26.31,119.54,.32,0xd5ec92,0],
    [-27.8,126.4,.36,0x86bf93,1],[-28.67,127.41,.34,0xc6e39a,0],
    [-27.15,129.5,.47,0xb9edb8,1],[-23.52,121.55,.31,0xacedac,0],
    [-32.46,120.55,.35,0x7bd5bc,0],[-35.49,125.81,.39,0xafe5cd,0],
    [-30.19,125.96,.32,0x81c9b9,0],
  ]);
  g.clumps("Flower_3_Group",[
    [-25.10,120.43,.45,0xffe9a7,2],[-26.67,122.94,.39,0xbacbff,1],
    [-28.09,130.14,.40,0xffcc89,2],[-26.84,126.37,.36,0xe1ecff,1],
    [-32.64,121.56,.32,0xcee2ff,0],
  ]);
  g.drifts([
    [-23.64,121.71,2.8,.84,.93,19,1],[-26.82,123.01,1.42,-.71,.56,8,2],
    [-26.46,127.88,3.1,-.82,.88,21,0],[-24.16,129.4,2.54,-.58,1.17,13,1],
    [-27.43,130.74,1.46,.58,.83,11,0],[-32.75,120.76,1.41,1.82,.95,12,3],
    [-35.52,126.45,1.08,-1.43,.88,7,3],[-21.63,125.75,.53,.91,.62,6,2],
  ],"bloom5",[0xffdb71,0xfff0cf,0x92cfff,0x9891ff],.52);
}
function grove(g:ReturnType<typeof gardener>) {
  // A silver-green collar around tree 141 opens towards the saddle.
  // Smaller fern fans and taller pink/ivory spires bridge the shade to open ground.
  g.clumps("Fern_1",[
    [-49.27,118.4,.55,0x84d8c7,2],[-48.18,119.71,.40,0x8fd8b9,1],
    [-47.07,119.83,.34,0xc9ec9d,0],[-50.06,119.44,.29,0x97dbc1,0],
    [-47.89,117.96,.38,0xfbf6b1,1],[-49.16,121.76,.37,0x89b49c,0],
    [-53.62,118.78,.40,0x85d2ca,1],[-52.5,126.93,.52,0xa9c5aa,2],
    [-55.44,127.75,.44,0xb9d991,0],[-59.31,119.04,.31,0x9bd5c5,0],
  ]);
  g.clumps("Flower_3_Group",[
    [-48.82,119.43,.34,0xffc7bc,1],[-47.56,121.53,.44,0xffd7db,2],
    [-53.06,127.85,.42,0xffc79c,2],[-58.37,117.85,.33,0xc5ddff,1],
  ]);
  g.clumps("Bush_Common_Flowers",[
    [-56.42,128.08,.72,0x539498,2],[-55.17,117.93,.51,0x719594,1],
  ]);
  g.halos([
    [-48.08,118.85,1.87,1.81,.20,3.83,24,0],
    [-48.08,118.85,2.43,3.43,.69,2.18,16,1],
    [-53.76,124.61,3.13,3.89,.96,2.97,18,2],
    [-53.76,124.61,4.72,5.34,.59,1.89,17,1],
    [-56.5,121.76,4.41,4.19,3.12,5.72,20,3],
    [-56.5,121.76,5.86,5.21,2.07,3.19,9,4],
  ]);
}
function wash(site:Survey,g:ReturnType<typeof gardener>) {
  const rows:Island["washes"]=[], [x0,z0,x1,z1]=site.bounds;
  // Cool leaf shade meets warm bands on the dry windward shoulder.
  for (let z=z0+1;z<z1;z++) for (let x=x0+1;x<x1;x++) {
    const mask=Math.min(1,Math.min(x-x0,x1-x,z-z0,z1-z)/2.4,
      Math.max(0,(g.corridor(x,z)-.54)*1.25));
    if (!mask) continue;
    let shade=0,sun=0;
    for (const [u,,v] of site.roots) {
      const du=x-u-1.46,dv=z-v+.71;
      shade=Math.max(shade,Math.exp(-.12*du*du-.2*dv*dv));
    }
    for (const p of g.plants) {
      const du=x-p.xyz[0],dv=z-p.xyz[2];
      const d=Math.exp(-.42*du*du-1.33*(dv+.29*du)**2);
      if (p.kind.startsWith("bloom")) sun=Math.max(sun,d);
      else shade=Math.max(shade,d*.75);
    }
    const grove=site.site==="petalshade";
    const c=grove?.12*Math.sin(x*.65+z*.57):0;
    if (grove) {
      // The warm carpet breaks into cooler violet flecks behind the elder tree.
      const root=site.roots[2];
      const u=(x-root[0])/4.22,v=(z-root[2])/3.6;
      shade=Math.max(shade,.92*Math.exp(-u*u-v*v));
      sun=Math.max(sun,.47*Math.exp(-6*(Math.hypot(u,v)-.68-c)**2));
    }
    const m=mask*(.84+.12*Math.cos(1.41*x+z*.38)+.10*Math.sin(1.72*z));
    if (m*Math.max(sun,shade)<.07) continue;
    const f=(u:number)=>Math.round((1+u*m)*1000)/1000;
    if (grove) rows.push([x,z,f((.46+c)*sun-.18*shade),f(-.12*sun-.29*shade),f(.37*sun+.62*shade)]);
    else rows.push([x,z,f(.39*sun-.36*shade),f(.10*sun-.23*shade),f(-.09*sun+.26*shade)]);
  }
  return rows;
}

export function meadowHabitats(value:unknown,surveys:Survey[]) {
  const recipe=validateMeadow(value),assets=pinnedAssets();
  const rejected:Record<string,Record<string,number>>={};
  if (surveys.length!==recipe.sites.length) throw Error("Missing R8 survey");
  const islands=recipe.sites.map((options,i)=>{
    const site=surveys[i];
    if (site.site!==options.site || site.roots.length!==3) throw Error("Missing R8 anchor");
    const g=gardener(site,options);
    if (site.site==="windcomb") comb(g); else grove(g);
    rejected[site.site]=g.rejected();
    if (g.plants.length<25||g.plants.length>160) throw Error("Trial outside composition envelope");
    const island:Island={site:site.site,bounds:site.bounds,rocks:site.roots.slice(0,2),
      crown:{root:site.roots[2],tint:site.site==="windcomb"?0xe7bf57:0xff8b9d},washes:wash(site,g),plants:g.plants};
    return island;
  });
  const rows=islands.flatMap(p=>p.plants);
  const selected=rows.filter(p=>flora.includes(p.kind)).map(p=>p.kind);
  const budget=auditSelection(selected,flora);
  if (budget.sourceDeltaBytes || budget.sourceDeltaFiles) throw Error("Unbundled asset");
  const plan:Habitat={schema:1,lane:"M04-A",world:"windstars",islands};
  const triangles=budget.triangles+rows.reduce((n,p)=>n+(p.kind==="bloom5"?86:p.kind==="bloom9"?110:0),0);
  if (triangles>24500*islands.length) throw Error("Plant mesh budget exceeded");
  return {plan,recipe,assets,rejected,triangles,bundled:budget.distinct,sourceDeltaBytes:budget.sourceDeltaBytes};
}

export function meadowProof(site:Survey) {
  return meadowHabitats(windcombSample,[site]);
}
