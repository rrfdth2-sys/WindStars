import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadForge } from "../tools/forge-loader.mjs";
import { example, digest } from "../tools/forge.mjs";
const f = await loadForge(),
  { compareBuild, previewSvg } = await loadForge("/studio/forge/report.ts");
const src = readFileSync(example, "utf8"),
  doc = JSON.parse(src),
  area = doc.areas[0];
console.time("首次生成");
const out = f.compile(doc);
console.timeEnd("首次生成");
assert(out.ok, JSON.stringify(out.findings));
console.log(
  "静态结果",
  JSON.stringify(out.summary),
  "warnings",
  out.findings.map((w) => w.code),
);
assert.equal(
  out.results[0].district.structures.filter((o) => o.kind === "inn").length,
  2,
);
assert(out.results[0].audit.records.some((r) => r.sourcePack === "nature"));
assert(out.results[0].audit.records.some((r) => r.sourcePack === "village"));
assert.equal(f.compile(JSON.parse(src)).rebuilt.length, 0);
console.time("独立复现");
const again = f.compiler()(JSON.parse(src));
console.timeEnd("独立复现");
assert.equal(digest(again.districts), digest(out.districts));
assert.equal(JSON.stringify(doc), JSON.stringify(JSON.parse(src)));
const extra = f.blank(
  "isle",
  "远处",
  [-235, 95, -215, 125],
  [-227, 0, 108, "L0"],
);
const two = { ...doc, areas: [area, extra] };
assert.deepEqual(f.compile(two).rebuilt, ["isle"]);
const different = f.compile(f.patch(two, "isle", { seed: 787 }));
assert.deepEqual(different.rebuilt, ["isle"]);
assert.equal(different.districts[0], out.districts[0]);
const [one, twoItem] = out.results[0].selected;
const { source, triangles, ...placement } = one;
placement.lock = true;
const rerolled = f.compile(
  f.patch(doc, area.id, {
    seed: 86730,
    objects: [placement],
    removed: [twoItem.id],
  }),
);
assert.deepEqual(
  rerolled.districts[0].features.find((o) => o.id === one.id),
  out.districts[0].features.find((o) => o.id === one.id),
);
assert(!rerolled.districts[0].features.some((o) => o.id === twoItem.id));
assert(compareBuild(out, rerolled).changed.length > 3);
assert.equal(compareBuild(out, rerolled).terrain[0].samples, 0);
const modify = (p) => {
  const copy = JSON.parse(src);
  p(copy.areas[0]);
  return f.compiler()(copy);
};
for (const [code, change] of Object.entries({
  GRADE: (a) => (a.ways[2].nodes[1][1] = 42),
  OVERLAP: (a) => a.structures.push({ ...a.structures[0], id: "duplicate" }),
  BERTH_GAP: (a) =>
    a.features
      .find((x) => x.kind === "lift")
      .points.forEach((p) => (p[0] += 13)),
  UNREACHABLE: (a) =>
    a.features.push({
      id: "trapped",
      kind: "tunnel",
      title: "孤立洞",
      points: [
        [111, -5, 122, "L-1"],
        [118, -5, 122, "L-1"],
      ],
    }),
  BUDGET: (a) => {
    a.budget = 100;
    a.objects = [placement];
  },
  POINT_HEIGHT: (a) => (a.start[1] = 45),
  FLOAT: (a) => (a.structures[0].at[1] = 55),
  CLEARANCE: (a) => (a.structures[0].at = [174, 8, 196, "L0"]),
  SPAWN: (a) => (a.structures[0].at = [110, 8, 196, "L0"]),
  BRIDGE_END: (a) => a.ways[2].nodes.forEach((p) => (p[1] += 10)),
})) {
  const r = modify(change);
  assert(
    r.findings.some((w) => w.code === code && w.level === "error" && w.at),
    code + " " + JSON.stringify(r.findings),
  );
  assert.throws(() => f.assertReady(r));
}
assert.throws(() => modify((a) => (a.templates[0].models = ["Unreviewed"])));
assert.throws(() =>
  modify((a) => a.features.push({ ...a.features[0], id: "ore-lift" })),
);
assert(previewSvg(out).startsWith("<svg"));
console.log(
  "PASS repeat",
  digest(out.districts),
  "· delta compile · pin/delete · selection · 12 negative cases · real playtest pending",
);
const water = {
  world: "windstars",
  schema: 1,
  bounds: area.bounds,
  seed: 123,
  bodies: [
    {
      id: "preview-stream",
      title: "测试河",
      kind: "river",
      layer: "L0",
      points: [
        [153, 6, 166],
        [153, 5, 205],
      ],
      width: 5,
      depth: 2,
      bed: "terrain",
      speed: 1,
      direction: [0, 1],
      clarity: 0.5,
      turbidity: 0.2,
      wave: 0.1,
      ecology: "shoal",
    },
  ],
};
const wet = f.patch(doc, area.id, { previewWater: water });
assert.equal(digest(f.compile(wet).districts), digest(out.districts));
for (const bad of [
  { bounds: [0, 0, 1, 1] },
  { bodies: [{ ...water.bodies[0], next: "absent" }] },
  {
    bodies: [
      { ...water.bodies[0], points: water.bodies[0].points.toReversed() },
    ],
  },
])
  assert.throws(() =>
    f.compile(f.patch(doc, area.id, { previewWater: { ...water, ...bad } })),
  );
assert(
  f
    .compile(f.patch(doc, area.id, { sourceByteBudget: 1 }))
    .findings.some((x) => x.code === "SOURCE_BYTES"),
);
console.log(
  "PASS water API 1 preview isolation, bounds, links, slope and source budget",
);
