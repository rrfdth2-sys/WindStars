import { validate, layout } from "../../src/cartography/layout";
import { check } from "../../src/core/protocol";
import { nookAsset } from "../../src/cartography/dry-nooks";
import { checkBankSpan } from "./bank-clearance";
import { inspectRegional } from "../../src/cartography/regional-rock";
import { auditSelection } from "../../src/resources/registry";
import type { District } from "../../src/cartography/region";
import { geology } from "./geology";
import { parseProject } from "./validate";
import { waterReview } from "./water-review";
import { compileTributary } from "./tributary";
import { sculpt } from "./terrain";
import { distribute } from "./scatter";
import { inspectArea } from "./check";
import { survey, earthTrail } from "./roads";
import type { Area, Finding, Project } from "./spec";
export * from "./spec";
export { parseProject, sculpt, layout };
export {
  queryAssets,
  selectAssets,
  auditSelection,
} from "../../src/resources/registry";
function buildTogether(a:Area,parts:Area[]):ReturnType<typeof buildArea> {
  const seen=new Set();
  const from=parts.map(raw=>{
    const [x]=parseProject({world:"windstars",schema:2,areas:[raw],prefabs:[]}).areas;
    check(!seen.has(x.id)&&!x.caveStudy?.production&&x.caveStudy, "不能嵌套或重复子洞穴");
    seen.add(x.id);
    const b=buildArea(x);
    check(b.district.caveStudy&&!b.district.structures.length&&!b.district.ways.length&&
      b.district.features.every(f=>f.kind==="model"),"只允许受控洞穴试样及既有已批模型");
    return b;
  });
  const studies=from.map(x=>x.district.caveStudy!);
  const old=studies.filter(s=>s.beds.length), west=studies.filter(s=>s.westBands), regions=studies.filter(s=>s.regional);
  check(old.length===1&&west.length===1&&regions.length===3&&west[0].westRim&&west[0].west&&
    regions.filter(s=>s.galleryFall).length===1,"需要保留原位矿脉、同源三片岩壳、西侧和独立的视觉水线");
  const targets=new Set(old[0].beds.map(b=>b.target));
  if(a.dryNooks!==undefined){
    check(Array.isArray(a.dryNooks)&&a.dryNooks.length>=1&&a.dryNooks.length<=4,"边龛增量只允许 1–4 件");
    const ids=new Set(), occupied:{x:number;z:number;radius:number}[]=[];
    for(const n of a.dryNooks){
      const row=nookAsset(n,targets,a.bounds);
      check(!ids.has(n.id),"重复边龛标识");
      ids.add(n.id);
      const [x,,z]=n.at,[w,,l]=row.dimensions.size;
      const radius=Math.hypot(w,l)/2;
      check(occupied.every(p=>Math.hypot(x-p.x,z-p.z)>=radius+p.radius+.020),"原边龛内陈设不能互相遮挡或穿模");
      occupied.push({x,z,radius});
    }
  }
  const cuts=regions.flatMap(s=>s.regional!.cuts.map(c=>{
    check(!targets.has(c.target), "合立范围重复覆盖原通道");
    targets.add(c.target);
    return {...c,seed:c.seed??s.seed,localKeep:s.regional!.keep};
  }));
  const region={cuts,keep:[]};
  inspectRegional(region);
  const originalWestInput=parts.find(p=>p.caveStudy?.westBands)!.caveStudy;
  const result=buildArea({...a,caveStudy:originalWestInput});
  result.district.caveStudy={
    ...old[0],west:west[0].west,westRim:west[0].westRim,westSeed:west[0].seed,
    westBands:west[0].westBands,westDress:west[0].westDress,regional:region,galleryFall:"cliff-seep-v1",
    ...(west[0].extraWestLamps?{extraWestLamps:west[0].extraWestLamps}:{}),
    ...(a.caveStudy?.tidalFinish?{tidalFinish:a.caveStudy.tidalFinish}:{}),
    ...(a.dryNooks?{dryNooks:a.dryNooks}:{}),
  };
  result.district.features=from.flatMap(p=>p.district.features);
  result.district.atmosphere=old[0].beds.length?from.find(p=>p.district.caveStudy===old[0])!.district.atmosphere:[];
  result.audit=auditSelection(result.district.features.filter(f=>f.kind==="model").map(f=>f.model!));
  result.findings.push(...from.flatMap(p=>p.findings),{level:"warning",code:"LAYER_REVIEW",item:a.id,msg:"子工程已保持各自种子、保护圈与原通道 ID；需要组合后的真实跨层试玩",at:a.start});
  return result;
}
function buildArea(a: Area):{
  district:District;terrain:ReturnType<typeof sculpt>;selected:ReturnType<typeof distribute>["selected"];
  findings:Finding[];audit:ReturnType<typeof auditSelection>;water?:ReturnType<typeof waterReview>
} {
  if(a.caveStudy?.production)return buildTogether(a,a.caveStudy.production);
  const findings: Finding[] = [],
    terrain = sculpt(a);
  const ways = a.ways.map((w) => survey(w, terrain, findings));
  for (const way of ways) {
    earthTrail(way, terrain, findings);
    if (way.span) checkBankSpan(way, terrain, a.exterior!.channel!, findings);
  }
  const { features, structures, selected } = distribute(
    a,
    terrain,
    ways,
    findings,
  );
  const district: District = {
    id: a.id,
    title: a.title,
    start: a.start,
    field: terrain.field,
    ...(a.exterior ? { exterior: {
      version: a.exterior.version, ring: a.exterior.ring, seam: a.exterior.seam,
      ...(a.exterior.s4 ? { tributary: compileTributary(a.exterior, terrain.field) } : {}),
    } } : {}),
    features,
    ways,
    structures,
    atmosphere: a.atmosphere,
    ...(a.caveStudy?{caveStudy:geology(a)}:{}),
  };
  inspectArea(a, district, terrain, findings);
  const audit = auditSelection(
    features.filter((f) => f.kind === "model").map((f) => f.model!),
  );
  if (audit.triangles > (a.budget ?? 2000000))
    findings.push({
      level: "error",
      code: "BUDGET",
      item: a.id,
      msg: "模型三角面数超过预算",
      at: a.start,
    });
  if (
    a.sourceByteBudget !== undefined &&
    audit.sourceBytes > a.sourceByteBudget
  )
    findings.push({
      level: "error",
      code: "SOURCE_BYTES",
      item: a.id,
      msg: "去重源资源字节超过预算",
      at: a.start,
    });
  // Editor evidence only. Never append water data to a published District.
  const water = a.previewWater ? waterReview(a.previewWater, terrain.y) : undefined;
  for (const msg of water?.warnings ?? [])
    findings.push({ level: "warning", code: "DRAFT_WATER", item: a.id, msg });
  return { district, terrain, selected, findings, audit, water };
}
export function compiler() {
  // One cache entry per stable region. Never re-run unaffected generators.
  const memo = new Map<
    string,
    { key: string; result: ReturnType<typeof buildArea> }
  >();
  return (input: unknown) => {
    const project = parseProject(input),
      rebuilt: string[] = [];
    for (const id of memo.keys())
      if (!project.areas.some((a) => a.id === id)) memo.delete(id);
    const results = project.areas.map((a) => {
      const key = JSON.stringify(a),
        cached = memo.get(a.id);
      if (cached?.key === key) return cached.result;
      const result = buildArea(structuredClone(a));
      memo.set(a.id, { key, result });
      rebuilt.push(a.id);
      return result;
    });
    const districts = results.map((r) => r.district),
      findings = results.flatMap((r) => r.findings);
    const all = [...layout.features, ...districts.flatMap((d) => d.features)];
    validate({ ...layout, features: all }, districts.flatMap(d=>d.exterior ? [d.exterior] : []));
    const ids = new Set(all.map((f) => f.id));
    for (const d of districts)
      for (const s of [d, ...d.structures]) {
        if (ids.has(s.id)) throw Error("重复区域或建筑稳定 ID：" + s.id);
        ids.add(s.id);
      }
    const summary = results.map(({ district: d, audit }) => ({
      id: d.id,
      title: d.title,
      ...(d.caveStudy?{study:[...d.caveStudy.beds.map(b=>b.target),...(d.caveStudy.west??[]).map(w=>w.id),...(d.caveStudy.regional?.cuts??[]).map(c=>c.target),...(d.caveStudy.westBands??[]).map(b=>b.id)]}:{}),
      editedMeters: d.field.heights.filter((y) => y !== null).length,
      ways: d.ways.length,
      structures: d.structures.length,
      features: d.features.length,
      models: audit.instances,
      distinct: audit.distinct,
      triangles: audit.triangles,
    }));
    return {
      project,
      results,
      districts,
      summary,
      findings,
      rebuilt,
      ok: !findings.some((f) => f.level === "error"),
    };
  };
}
export const compile = compiler();
export type Built = ReturnType<typeof compile>;
export function assertReady(result: Built) {
  if (!result.ok)
    throw Error(
      result.findings
        .filter((f) => f.level === "error")
        .map((f) => f.item + " " + f.code + ": " + f.msg)
        .join("\n"),
    );
  return result.districts;
}

// Read-only projection of the existing compiled survey. No new pack or save fields.
export { districtAtlas, indexAtlas } from "../../src/cartography/atlas-catalog";
