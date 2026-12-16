// Add native instance records to measured, already compiled terrain. Reuse
// Forge's scatter, E09 pins and existing game batches; do not rebuild a field.
import { check } from "../../src/core/protocol";
import { validate, layout } from "../../src/cartography/layout";
import { edgeDistance, insideRing, LEGACY_EDGE, type XZ } from "../../src/cartography/exterior";
import { indexOf, paints, sample, within, type Surface, type District } from "../../src/cartography/region";
import { onSpan } from "../../src/cartography/paths";
import { waters } from "../../src/cartography/water/map";
import { auditSelection, requireApproved } from "../../src/resources/registry";
import { roadNear } from "./exterior-siting";
import { distribute } from "./scatter";
import { blank, type Finding, type Template } from "./spec";
import type { Terrain } from "./terrain";

type LocalKeep = {id: string; center: XZ; radius: number};
type RailRow = {left: [number,number,number]; right: [number,number,number]};
type Grove = Pick<Template,"id"|"kind"|"radius"|"count"|"spacing"|"scale"|"models"|"pattern"|"margin"> & {center: XZ};
type Batch = {
  schema: "windstars.forge.surface-flora-batch/1";
  id: string; units: "metres"; district: string; seed: number; minimumOnGround: number;
  budget: {triangles: number; maxSourceDeltaBytes: number};
  clearance: {waterBankM: number; roadM: number; railM: number; worldEdgeM: number; gradeMax: number};
  groups: Grove[];
};
const seg = (x: number,z: number,a: XZ,b: XZ) =>
  onSpan(x,z,[a[0],0,a[1],"L0"],[b[0],0,b[1],"L0"]);
const finite = (x: unknown) => typeof x === "number" && Number.isFinite(x);
const key = /^[a-z][a-z0-9-]{2,33}$/;
const measure = (v:number) => Math.round(v*100000)/100000;

export function deploySurfaceFlora(base: District[], recipe: Batch, keep: LocalKeep[], rail: RailRow[][]) {
  check(recipe.schema==="windstars.forge.surface-flora-batch/1"&&recipe.units==="metres"&&
    key.test(recipe.id)&&Number.isInteger(recipe.seed)&&
    recipe.groups.length>0&&recipe.groups.length<=10&&
    Number.isInteger(recipe.minimumOnGround)&&recipe.minimumOnGround>0&&recipe.minimumOnGround<=140&&
    Number.isInteger(recipe.budget.triangles)&&recipe.budget.triangles>0&&recipe.budget.triangles<=90000&&
    recipe.budget.maxSourceDeltaBytes===0,"invalid deploy batch contract");
  const d=base.find(q=>q.id===recipe.district);
  check(d&&d.exterior?.tributary&&base.filter(q=>q.id===recipe.district).length===1,"a measured dry district is required");
  const {field,exterior:{ring,tributary}}=d;
  const {waterBankM,roadM,railM,worldEdgeM,gradeMax}=recipe.clearance;
  check([waterBankM,roadM,railM,worldEdgeM,gradeMax].every(finite)&&waterBankM>=1&&roadM>=.55&&
      railM>=2.4&&worldEdgeM>=1.4&&gradeMax>=.05&&gradeMax<=.26,"loosened live-world clearance");
  const y=(x:number,z:number)=>sample(field,x,z,()=>NaN);
  const grade=(x:number,z:number)=>Math.hypot(y(x+.5,z)-y(x-.5,z),y(x,z+.5)-y(x,z-.5));
  const bank=(x:number,z:number)=>Math.min(...tributary.points.slice(1).map((b,i)=>{
    const a=tributary.points[i], s=seg(x,z,[a[0],a[2]],[b[0],b[2]]);
    return s.d-(tributary.sections[i][1]*(1-s.t)+tributary.sections[i+1][1]*s.t)*.5;
  }));
  const occupiedRail=rail.flatMap(rows=>rows.map((r,i)=>{
    const mid=([ax,,az]:RailRow["left"],[bx,,bz]:RailRow["right"]):XZ=>[(ax+bx)/2,(az+bz)/2];
    const other=rows[Math.max(0,i-1)];
    return {a:mid(r.left,r.right),b:mid(other.left,other.right),
      width:Math.max(Math.hypot(r.left[0]-r.right[0],r.left[2]-r.right[2]),
        Math.hypot(other.left[0]-other.right[0],other.left[2]-other.right[2]))/2};
  }));
  check(occupiedRail.length>0&&occupiedRail.every(r=>[...r.a,...r.b,r.width].every(finite))&&
    keep.every(k=>key.test(k.id)&&finite(k.radius)&&k.radius>=.5&&k.center.every(finite)),"missing geographic exclusions");
  const railway=(x:number,z:number)=>Math.min(...occupiedRail.map(r=>seg(x,z,r.a,r.b).d-r.width));
  const reservations=(x:number,z:number)=>Math.min(...keep.map(k=>Math.hypot(x-k.center[0],z-k.center[1])-k.radius));
  const ids = new Set([...layout.features,...base.flatMap(q=>q.features)].map(f=>f.id));
  const initialNames=d.features.filter(f=>f.kind==="model").map(f=>f.model!);
  const protectedArea=(x:number,z:number,pad:number)=>{
    if(!Number.isFinite(y(x,z))||!within(field.bounds,x,z,pad)||!insideRing(ring,x,z)||
      Math.max(Math.abs(x),Math.abs(z))<LEGACY_EDGE+3||
      edgeDistance(ring,x,z)<worldEdgeM+pad||roadNear(d.ways,x,z).edge<roadM+pad||
      bank(x,z)<waterBankM+pad||railway(x,z)<railM+pad||reservations(x,z)<pad) return false;
    const probes=[[x,z],[x-pad,z],[x+pad,z],[x,z-pad],[x,z+pad]];
    return probes.every(([a,b])=>Number.isFinite(y(a,b))&&!waters.sample({x:a,y:y(a,b),z:b},0,.02));
  };
  const sorted=new Set<string>(), findings:Finding[]=[];
  const candidate=blank(d.id,d.title,field.bounds,d.start);
  candidate.seed=recipe.seed;
  candidate.budget=recipe.budget.triangles;
  candidate.structures=d.structures;
  candidate.features=d.features;
  for(const grove of recipe.groups){
    const {center:[x,z],...g}=grove;
    check(key.test(g.id)&&!sorted.has(g.id)&&Number.isInteger(g.count)&&g.count>0&&g.count<=40&&
      (g.kind==="grassland"||g.kind==="flowers")&&g.radius>0&&g.radius<=13&&
      g.spacing!==undefined&&g.spacing>=.85&&g.scale?.length===2&&g.scale[0]>=.15&&g.scale[1]<=.65&&
      g.scale[0]<=g.scale[1]&&g.margin!==undefined&&g.margin>=.55&&Number.isFinite(y(x,z))&&
      !!g.models?.length&&g.models.length<=8,"invalid or duplicate grove");
    sorted.add(g.id);
    for(const model of g.models) {
      const asset=requireApproved(model);
      check(asset.collision==="none"&&asset.category==="植被"&&asset.license==="CC0-1.0"&&
        initialNames.includes(asset.name),"requires already mounted CC0 collision-free palette");
    }
    candidate.templates.push({...g,at:[x,y(x,z),z,"L0"],grade:gradeMax});
  }
  // Pad the entire possible native plant footprint, not just the root point.
  const deepest=Math.max(...candidate.templates.flatMap(t=>t.models!.map(name=>{
    const a=requireApproved(name), x=Math.max(Math.abs(a.origin[0]),Math.abs(a.origin[0]+a.size[0]));
    const z=Math.max(Math.abs(a.origin[2]),Math.abs(a.origin[2]+a.size[2]));
    return Math.hypot(x,z)*t.scale![1];
  })));
  const terrain:Terrain={field,y,grade,inside:(x,z,pad=0)=>protectedArea(x,z,Math.max(deepest,pad)),
    material:(x,z)=>(Object.keys(paints) as Surface[]).find(n=>paints[n]===field.tints[indexOf(field.bounds,Math.round(x),Math.round(z))])??"grass"};
  const out=distribute(candidate,terrain,d.ways,findings);
  const newFeatures=out.features.slice(d.features.length);
  const audits=auditSelection(newFeatures.map(f=>f.model!),initialNames);
  check(newFeatures.length>=recipe.minimumOnGround&&audits.triangles<=recipe.budget.triangles&&
    audits.sourceDeltaBytes===0&&out.structures.length===d.structures.length&&
    newFeatures.length===out.selected.length,`batch under minimum or over marginal cost: placed ${newFeatures.length}/${recipe.minimumOnGround}; ${audits.triangles}/${recipe.budget.triangles} faces; ${audits.sourceDeltaBytes} added bytes`);
  for(const f of newFeatures) {
    const [x,y0,z,l]=f.points[0];
    check(!ids.has(f.id)&&!f.solid&&f.kind==="model"&&l==="L0"&&
      Math.abs(y(x,z)-y0)<=.00051&&protectedArea(x,z,deepest),"unsafe instance / duplicate stable ID");
    ids.add(f.id);
  }
  const assembled=base.map(q=>q===d? {...q,features:[...q.features,...newFeatures]} : q);
  // layout is already the host's merge of world.json and the active districts
  // (layout.ts validates it on load). Re-adding assembled.flatMap(features)
  // repeated every frozen record, e.g. jade-portal. Validate the complete
  // active world exactly once with our additions, like the production load.
  validate({...layout,features:[...layout.features,...newFeatures]},
    assembled.flatMap(q=>q.exterior?[q.exterior]:[]));
  const nativeCells=new Set(newFeatures.map(f=>{
    const [x,y,z]=f.points[0];
    return [f.model,Math.floor(x/48),Math.floor(z/48),Math.floor(y/48)].join("/");
  }));
  const priorCells=new Set(d.features.filter(f=>f.kind==="model").map(f=>{
    const [x,y,z]=f.points[0];
    return [f.model,Math.floor(x/48),Math.floor(z/48),Math.floor(y/48)].join("/");
  }));
  const groups=recipe.groups.map(g=>{
    const placed=out.selected.filter(f=>f.source===g.id);
    return {id:g.id,expected:g.count,placed:placed.length};
  });
  const probes=(f: typeof newFeatures[number])=>{
    const [x,y0,z]=f.points[0];
    return {id:f.id,model:f.model,rootDeltaM:measure(y(x,z)-y0),grade:measure(grade(x,z)),
      roadSetbackM:measure(roadNear(d.ways,x,z).edge-deepest),bankSetbackM:measure(bank(x,z)-deepest),
      railSetbackM:measure(railway(x,z)-deepest),geometryRadiusBudgetM:measure(deepest)};
  };
  // Report cells and material passes, never count an entire staged pack as
  // additional textures. The runtime uses a single level 0 for these three.
  return {districts:assembled,features:newFeatures,report:{
    id:recipe.id,groups,instances:audits.instances,uniqueIds:audits.distinct,triangles:audits.triangles,
    sourceDeltaFiles:audits.sourceDeltaFiles,sourceDeltaBytes:audits.sourceDeltaBytes,
    nativeCells:[...nativeCells].sort(),newDistrictCells:[...nativeCells].filter(n=>!priorCells.has(n)).sort(),
    nativeLOD:"existing single authored level 0 + distance culling; no new LOD file or claim",
    assets:audits.records,findings,probes:newFeatures.map(probes),keepCount:keep.length,railSections:occupiedRail.length,
    geometryPolicy:"instance features only; no structures, collisions, terrain, water, roads or save fields",
  }};
}
