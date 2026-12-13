import { validate, layout } from "../../src/cartography/layout";
import { auditSelection } from "../../src/resources/registry";
import type { District } from "../../src/cartography/region";
import { geology } from "./geology";
import { parseProject } from "./validate";
import { waterReview } from "./water-review";
import { sculpt } from "./terrain";
import { distribute } from "./scatter";
import { inspectArea } from "./check";
import { survey } from "./roads";
import type { Area, Finding, Project } from "./spec";
export * from "./spec";
export { parseProject, sculpt, layout };
export {
  queryAssets,
  selectAssets,
  auditSelection,
} from "../../src/resources/registry";
function buildArea(a: Area) {
  const findings: Finding[] = [],
    terrain = sculpt(a);
  const ways = a.ways.map((w) => survey(w, terrain, findings));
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
    validate({ ...layout, features: all });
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
