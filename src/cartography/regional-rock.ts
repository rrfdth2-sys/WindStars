// Data-driven upper-shell survey clipped to immutable, already existing metre
// cells. The result is passed to the SAME renderer/Physics.shell as before.
// No terrain grid, navigation graph, occupancy, or save point gets rewritten.
import { cellAt, cells } from "./cells";
import { onSpan } from "./paths";
import { baseWater,waters } from "./water/map";
import builtIn from "./world.json";
import type { Feature } from "./layout";

type Cell = NonNullable<ReturnType<typeof cellAt>>;
type XYZ = [number,number,number];
type Mark = [number,number,number];
type Bound = [number,number,number,number]; // minX,maxX,minZ,maxZ
export const profiles = { adit: 1, vault: 2, karst: 3, erosion: 4 } as const;
export type RockProfile = keyof typeof profiles;
export type RockPocket = { id:string; box:Bound; relief:number; seed:number };
export type RegionalPlan = {
  cuts: { target:string; box:Bound; profile:RockProfile; relief:number; seed?:number; localKeep?:[number,number,number][]; pockets?:RockPocket[] }[];
  keep: [number,number,number][]; // protect measured joins, fixtures and openings
};
type Cut = RegionalPlan["cuts"][number];
type Zone = { f:Feature; span:number; cut:Cut; alongX:boolean; waterline:number|null };
const featureMap=new Map((builtIn.features as Feature[]).map(f=>[f.id,f]));
const clamp=(x:number,a=0,b=1)=>Math.min(b,Math.max(a,x));
const blend=(a:number,b:number,t:number)=>a+(b-a)*t;
const ease=(n:number)=>{const t=clamp(n);return t*t*(3-2*t)};
const fract=(n:number)=>n-Math.floor(n);
function hash(a:number,b:number,seed:number) {
  let n=Math.imul(a,1597334677)^Math.imul(b,3812015801)^seed;
  n=Math.imul(n^(n>>>16),2246822519);
  return ((n^(n>>>13))>>>0)/4294967295;
}
function noise(x:number,z:number,seed:number) {
  const a=Math.floor(x),b=Math.floor(z),u=ease(x-a),v=ease(z-b);
  return blend(blend(hash(a,b,seed),hash(a+1,b,seed),u),
    blend(hash(a,b+1,seed),hash(a+1,b+1,seed),u),v);
}
const margin=2.73; // normal capsule, old floor projection and side slope slack
const tiers=[0,.20,.49,.67,.84,1] as const;
const sides=[[-.5,-.5],[-.5,.5],[.5,-.5],[.5,.5]] as const;

// A conservative dry mask must pass against the actual S4 field, not just
// its labels. Water points and floors are never relaxed to fit a new style.
function readyCells(plan:RegionalPlan) {
  const field=waters, rows:Record<string,{cells:number;minHeight:number;excluded:number}>={};
  const selected=new Map<Cell,Cut>(),water=new Map<Cell,string>();
  for(const c of cells.values()){
    const cut=plan.cuts.find(o=>{
      const [a,b,u,v]=o.box;
      return c.id===o.target && c.x>=a && c.x+1<=b && c.z>=u && c.z+1<=v;
    });
    if(!cut)continue;
    if(c.open||c.shaft||c.exit||c.height<4.7)throw Error(c.id+" 覆盖开放口、竖井或低净空");
    const row=rows[c.id]??(rows[c.id]={cells:0,minHeight:Infinity,excluded:0});
    for(const [a,b] of [[.002,.002],[.002,.998],[.5,.5],[.998,.002],[.998,.998]]){
      const x=c.x+a,z=c.z+b,y=c.floor(x,z);
      for(const h of [-.33,0,.52,1.27,2.36,4.5,c.height]){
        const wet=field.sample({x,y:y+h,z},0,.1);
        if(wet)water.set(c,wet.body.id);
      }
    }
    selected.set(c,cut);
    row.minHeight=Math.min(row.minHeight,c.height);
  }
  // A surveyed dry passage can touch an existing waterfall across a corner.
  // Keep that intersection and its entire one-cell rim as literal host
  // geometry. Do not count those cells as generated or adjust the water.
  const avoided:Record<string,number>={};
  for(const [c,cut] of selected){
    const wet=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,0],[0,1],[1,-1],[1,0],[1,1]]
      .map(([x,z])=>cellAt(c.x+x+.5,c.z+z+.5)).flatMap(c=>c&&water.has(c)?[water.get(c)!]:[])[0];
    if(wet && cut.profile!=="erosion"){
      selected.delete(c);
      rows[cut.target].excluded++;
      avoided[wet]=(avoided[wet]??0)+1;
    }else rows[cut.target].cells++;
  }
  const count=selected.size;
  if(!count||count>2200||plan.cuts.some(c=>!rows[c.target]?.cells||rows[c.target].excluded>(rows[c.target].cells+rows[c.target].excluded)*.35))
    throw Error("原岩面范围超预算、过湿或不存在: "+JSON.stringify({rows,count,avoided}));
  return {selected,survey:{rows,count,avoided}};
}
export const inspectRegional=(plan:RegionalPlan)=>readyCells(plan).survey;

export function sculptExisting(plan:RegionalPlan,seed:number) {
  const zones=new Map<string,Zone>();
  for(const cut of plan.cuts){
    const f=featureMap.get(cut.target);
    if(!f)throw Error("Unknown base passage "+cut.target);
    const [a,b,u,v]=cut.box;
    const body=cut.profile==="erosion"?baseWater.bodies.find(w=>w.id===cut.target&&w.bed==="gallery"&&w.layer==="L-2"):undefined;
    if(cut.profile==="erosion"&&!body)throw Error("Only surveyed natural wet passages can use water erosion");
    const waterline=body?Math.max(...body.points.map(p=>p[1])):null;
    zones.set(cut.target,{f,span:(f.width??4)*.5,cut,alongX:b-a>v-u,waterline});
  }
  const windows=new Map<Cell,Zone>();
  const counts:Record<string,number>={};
  const {selected,survey}=readyCells(plan);
  for(const [c] of selected){
    windows.set(c,zones.get(c.id)!);
    counts[c.id]=(counts[c.id]??0)+1;
  }
  type Corner={top:XYZ;bottom:XYZ;push:number;shade:number;kind:number;nx:number;nz:number;grain:number;band:number;waterline:number};
  const seen=new Map<string,Corner>();
  const witness={cells:windows.size,byId:counts,faces:0,minVault:Infinity,maxRib:0,roofPendants:0,pendantClearance:Infinity,wetFreeboard:Infinity,erosionStandingFaces:0,avoidedWet:survey.avoided};
  function joint(c:Cell,x:number,z:number) {
    const key=c.id+":"+c.layer+":"+x+":"+z+":"+c.floor(x,z);
    const s=windows.get(c)!;
    const old=seen.get(key);
    if(old)return old;
    let tx=0,tz=0,wetGap=1;
    for(const [dx,dz] of sides){
      const neighbor=cellAt(x+dx,z+dz);
      if(!neighbor){tx+=dx;tz+=dz}
      else if(windows.get(neighbor)!==s||neighbor.layer!==c.layer)wetGap=0;
    }
    const len=Math.hypot(tx,tz)||1;
    const [a,b,u,v]=s.cut.box;
    const along=s.alongX?x:z,edge=s.alongX?Math.min(x-a,b-x):Math.min(z-u,v-z);
    let fade=ease(edge/2.8)*wetGap;
    for(const [kx,kz,r] of s.cut.localKeep??plan.keep)
      fade=Math.min(fade,ease((Math.hypot(x-kx,z-kz)-r)/1.85));
    let distance=Infinity;
    for(let i=1;i<s.f.points.length;i++)
      distance=Math.min(distance,onSpan(x,z,s.f.points[i-1],s.f.points[i]).d);
    const local=s.cut.seed??seed;
    const across=clamp(distance/s.span),broad=noise(x*.193,z*.19,local+24),
      splinter=noise(x*.93,z*.92,local+31);
    const vault=s.cut.profile==="vault", natural=s.cut.profile==="karst", water=s.waterline!==null;
    const masonry=1-ease(Math.abs(fract((along+240)/4.85)-.5)*4.7);
    // Keep the old full swim-body envelope above the actual surveyed waterline.
    // When the original roof is already too low, do not move it at all.
    const floor=c.floor(x,z), protectedRise=water?Math.max(margin,s.waterline!-floor+2.24):margin;
    const open=water?ease((c.height-protectedRise-.36)/.72):1;
    // Pockets alter relief through the same host profile; zero at every
    // boundary and subject to the same wet rim, clearance and seam masks.
    let relief=s.cut.relief;
    for(const p of s.cut.pockets??[]){
      const [x0,x1,z0,z1]=p.box;
      const edge=Math.min(x-x0,x1-x,z-z0,z1-z);
      if(edge<=0)continue;
      const grain=noise(x*.61,z*.67,p.seed)*.28+.72;
      relief=blend(relief,p.relief,ease(edge/2.1)*grain);
    }
    const strata=Math.pow(across,vault?2.35:natural?2.05:2.70), strength=fade*relief*open;
    const drop=(vault
      ? .12+broad*.19+strata*(.73+c.height*.122)+.42*masonry
      : natural ? .17+.55*broad+.30*splinter+strata*(.67+1.17*broad)+.21*Math.sin(along*.61)**2
        : water ? .12+.22*broad+.25*splinter+strata*(.42+.81*broad)
          : .13+.41*broad+.20*splinter+strata*.91+.19*Math.sin(along*.677)**2)*strength;
    const guard=water?protectedRise+.36:margin+.75;
    const y=floor+Math.min(c.height,Math.max(guard,c.height-drop));
    const push=Math.min(.65,(vault?.34+.28*masonry:natural?.29+.53*broad+.19*splinter:water?.12+.49*broad:.31+.34*broad+.14*splinter)*strength);
    const j:Corner={top:[x,y,z],bottom:[x,floor,z],push,shade:fade,kind:profiles[s.cut.profile],
      nx:tx/len,nz:tz/len,grain:splinter,band:Math.min(y-floor,protectedRise),waterline:s.waterline??0};
    seen.set(key,j);
    if(fade>.05)witness.minVault=Math.min(witness.minVault,y-floor);
    witness.maxRib=Math.max(witness.maxRib,push);
    if(water&&fade>.05&&drop>1e-7)witness.wetFreeboard=Math.min(witness.wetFreeboard,y-s.waterline!);
    return j;
  }
  const mark=(j:Corner):Mark=>[j.shade,j.kind,j.waterline];
  function crown(c:Cell,corners:number[][]) {
    const zones=corners.map(([x,z])=>joint(c,x,z));
    return {positions:zones.map(j=>j.top),finish:zones.map(mark)};
  }
  function wall(c:Cell,l:XYZ,r:XYZ) {
    const A=joint(c,l[0],l[2]),B=joint(c,r[0],r[2]);
    if(A.kind===profiles.erosion && A.push<1e-7 && B.push<1e-7) {
      witness.faces+=2;
      witness.erosionStandingFaces+=2;
      return [{positions:[A.bottom,B.bottom,B.top,A.top],finish:[mark(A),mark(B),mark(B),mark(A)]}];
    }
    const step=(j:Corner,t:number):XYZ=>{
      if(t===0)return j.bottom;
      if(t===1)return j.top;
      const [x,y,z]=j.bottom;
      // Exact unchanged xz and original slope for the entire lower band.
      const band=A.kind===profiles.erosion?Math.min(j.band,j.top[1]-y-.006):j.band;
      if(t===tiers[1])return [x,y+band,z];
      const h=(t-tiers[1])/(1-tiers[1]);
      const swell=j.push*Math.sin(Math.PI*h)*(.77+.35*j.grain);
      return [x-j.nx*swell,blend(y+band,j.top[1],h),z-j.nz*swell];
    };
    const panels:{positions:XYZ[];finish:Mark[]}[]=[];
    for(let i=1;i<tiers.length;i++){
      const a=tiers[i-1],b=tiers[i];
      panels.push({positions:[step(A,a),step(B,a),step(B,b),step(A,b)],finish:[mark(A),mark(B),mark(B),mark(A)]});
    }
    witness.faces+=2*panels.length;
    return panels;
  }
    // High, anchored flowstone. The ceiling phase and the same packed
  // triangles feed the renderer and existing Rapier shell. Its tips can
  // never enter the original floor or a standing/jumping seam capsule.
  function pendants(c:Cell){
    const zone=windows.get(c),panels:{positions:XYZ[];finish:Mark[]}[]=[];
    if(zone?.cut.profile!=="karst")return panels;
    const {x,z}=c,local=zone.cut.seed??seed,salt=hash(x,z,local+74);
    const open=noise(x*.49,z*.57,local+42);
    if(salt>.07+.35*open||witness.roofPendants>=126)return panels;
    const j=[joint(c,x,z),joint(c,x,z+1),joint(c,x+1,z+1),joint(c,x+1,z)];
    if(j.some(a=>a.shade<.74))return panels;
    const root=(j[1].top[1]+j[3].top[1])*.5, f=c.floor(x+.5,z+.5);
    const depth=Math.min(root-f-3.15,.71+.74*open+.46*hash(x,z,local+45));
    if(depth<.37)return panels;
    const angle=hash(x,z,local+8)*6.2831853;
    const form=[[0,.88],[.22,1],[.50,.69],[.86,.30],[1,.04]];
    const size=Math.min(.345,.16+.12*open+.037*salt), levels:XYZ[][]=[];
    for(const [t,r] of form){
      const ring:XYZ[]=[];
      for(let i=0;i<6;i++){
        const a=angle+i/6*6.2831853+.16*t;
        const m=r*size*(.84+.28*hash(x+11*i,z+3*i,local+12));
        ring.push([x+.5+Math.cos(a)*m+.105*t*(open-.5),root+.075-t*(depth+.075),
          z+.5+Math.sin(a)*m+.095*t*(salt-.5)]);
      }
      levels.push(ring);
    }
    const crop=3.04;
    if(levels.some(r=>r.some(([a,y,b])=>y-c.floor(a,b)<crop)))return panels;
    const mark:Mark=[Math.min(...j.map(a=>a.shade)),profiles.karst,0];
    for(let k=1;k<levels.length;k++)for(let i=0;i<6;i++){
      const n=(i+1)%6;
      panels.push({positions:[levels[k-1][i],levels[k-1][n],levels[k][n],levels[k][i]],finish:[mark,mark,mark,mark]});
    }
    // Cap the tiny end with two consistently wound quads, no invalid index.
    const tip=levels.at(-1)!;
    for(const [a,b,d,e] of [[0,1,2,3],[0,3,4,5]])panels.push({positions:[tip[a],tip[b],tip[d],tip[e]],finish:[mark,mark,mark,mark]});
    witness.roofPendants++;
    witness.faces+=panels.length*2;
    witness.pendantClearance=Math.min(witness.pendantClearance,...tip.map(([a,y,b])=>y-c.floor(a,b)));
    return panels;
  }
  const at=(c:Cell)=>windows.has(c);
  return {
    at,crown,wall,pendants,
    top:(c:Cell,x:number,z:number)=>at(c)?joint(c,x,z).top:undefined,
    stats:()=>({...witness,minVault:Number.isFinite(witness.minVault)?witness.minVault:null,
      pendantClearance:Number.isFinite(witness.pendantClearance)?witness.pendantClearance:null,
      wetFreeboard:Number.isFinite(witness.wetFreeboard)?witness.wetFreeboard:null}),
  };
}
