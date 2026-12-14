import { createServer } from "vite";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
const digest = (o) =>
  createHash("sha256").update(JSON.stringify(o)).digest("hex");
const out = process.env.V01_OUTPUT || ".studio-build/v01-e";
fs.mkdirSync(out, { recursive: true });
const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const base = read("studio/examples/creekwind-boundary.json");
const layout = read("studio/examples/creekwind-layout.json");
const last = digest(base),
  recipeHash = digest(layout);
const s = await createServer({
  appType: "custom",
  logLevel: "error",
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});
try {
  const { previewExterior } = await s.ssrLoadModule(
    "/studio/forge/exterior-layout.ts",
  );
  const { compile, assertReady } = await s.ssrLoadModule(
    "/studio/forge/compile.ts",
  );
  const { survey } = await s.ssrLoadModule("/studio/forge/roads.ts");
  const { assessSeat, bankDistance } = await s.ssrLoadModule(
    "/studio/forge/exterior-siting.ts",
  );
  const a = compile(base),
    raw = assertReady(a);
  assert.equal(
    digest(raw),
    "c747aec5fa5d5047bc411b9e68bf86057fa88ca18647a5afe61301dd869cefa8",
  );
  const r0 = performance.now();
  const { project, district, ways, patches, plots, findings, audit } =
    previewExterior(base, layout);
  const elapsedMs = +(performance.now() - r0).toFixed(2);
  assert.equal(digest(base), last);
  assert.equal(digest(layout), recipeHash);
  for (const field of [
    "field",
    "start",
    "exterior",
    "id",
    "title",
    "structures",
  ])
    assert.deepEqual(district[field], raw[0][field]);
  assert.deepEqual(project.areas[0].exterior, base.areas[0].exterior);
  assert.equal(district.structures.length, 0);
  assert.equal(district.ways.length, 4);
  assert(district.features.every((f) => f.kind === "model"));
  assert.deepEqual(
    plots.map((p) => p.id),
    layout.plots.map((p) => p.id),
  );
  assert.equal(plots.length, 5);
  assert.equal(audit.instances, district.features.length);
  assert(
    audit.records.every(
      (r) => r.license === "CC0-1.0" && r.sourcePack === "nature",
    ),
  );
  assert(
    audit.triangles <= layout.plantTriangles &&
      audit.sourceBytes <= layout.sourceBytes,
  );
  assert(
    findings.every((f) => f.code === "RAPIER_REQUIRED" || f.code === "DENSITY"),
  );
  const repeat = compile(project);
  assert.deepEqual(repeat.rebuilt, []);
  assert.deepEqual(assertReady(repeat), [district]);
  const terrain = a.results[0].terrain;
  assert.equal(terrain.field.heights.filter((n) => n !== null).length, 19007);
  const negative = [];
  function reject(name, mutate, pattern) {
    const tmp = structuredClone(layout);
    mutate(tmp);
    assert.throws(() => previewExterior(base, tmp), pattern);
    negative.push(name);
  }
  reject("masked notch", (d) => (d.ways[0].xz[1] = [376, 123]), /outside/);
  reject(
    "old scatter bleed",
    (d) => (d.ways[0].xz[0] = [250, 132]),
    /old scatter/,
  );
  reject("open loop", (d) => d.ways[1].xz.pop(), /open loop/);
  reject("orphan spur", (d) => (d.ways[2].xz[0] = [303, 108]), /disconnected/);
  reject(
    "bank descent too steep",
    (d) => {
      d.ways[3].xz = [
        [332, 86],
        [333, 81],
        [334, 76],
        [335, 72],
      ];
      d.landing = [335, 72];
    },
    /GRADE/,
  );
  reject(
    "unapproved tree",
    (d) => (d.patches[0].models = ["CommonTree_2"]),
    /未审核/,
  );
  reject(
    "false foundation undersized",
    (d) => (d.envelopes.timber_barn.bottom = 0.16),
    /foundation or step/,
  );
  reject(
    "overlapping plot",
    (d) => (d.plots[0].center = d.plots[2].center),
    /overlap/,
  );
  reject(
    "public ground in channel",
    (d) => (d.reserves[0].center = [334, 64]),
    /setback/,
  );
  reject(
    "triangle overspend",
    (d) => (d.plantTriangles = 100),
    /empty habitat|BUDGET/,
  );
  const straight = [
    project.areas[0].ways[0].nodes[0],
    project.areas[0].ways[0].nodes.at(-1),
  ];
  const findingsStraight = [];
  survey(
    { ...project.areas[0].ways[0], nodes: straight },
    terrain,
    findingsStraight,
  );
  assert(findingsStraight.some((f) => f.level === "error"));
  negative.push("rejected 2-point main shortcut");
  const chamber = base.areas[0].exterior.channel;
  assert(bankDistance(chamber, 334, 64).outside < 0);
  const first = digest(district),
    second = digest(previewExterior(base, layout).district);
  assert.equal(first, second);
  const result = {
    scope:
      "V01-E 1 · measured L0 proposal only; no buildings, bridge, mill, published world or water written",
    coordinates:
      "absolute m, X east +Z south, Y up; rotations in degrees +Z toward +X",
    source: {
      b24: "9f32f9c7f71ad661cac8a64403fdf3426cf46636",
      a: "04bf5f0ad0c2c0f8a25b253f3e284dd22ec0c5a0",
      districtBare: digest(raw),
      fieldSha: digest(district.field),
      recipeHash,
      compiledLayout: first,
    },
    gates: {
      profile: "PASS",
      sameSeed: "PASS",
      unchangedFieldStartRing: "PASS",
      sameProjectCacheHit: "PASS",
      realHost: "separate tests/v01-e-walk.mjs",
      bridge: "HOLD",
      water: "NOT RUN",
      buildingAdmission: "NOT RUN",
      android: "NOT RUN",
      tokenCost: "UNKNOWN",
    },
    measured: {
      node: process.version,
      layoutMs: elapsedMs,
      scope:
        "process.hrtime-based performance.now around previewExterior; A bare field already compiled, no I/O",
      configuredSites: layout.plots.length,
      screeningPosts: plots.reduce((n, p) => n + p.samples, 0),
      sourceRecipeBytes: fs.statSync("studio/examples/creekwind-layout.json")
        .size,
    },
    ways,
    plots,
    patches,
    findings,
    negative,
    rejectedShortcut: findingsStraight.map((f) => f.code),
    assetBudget: {
      sourcedBytes: audit.sourceBytes,
      configuredBytes: layout.sourceBytes,
      triangles: audit.triangles,
      configuredTriangles: layout.plantTriangles,
      sourceFiles: audit.sourceFiles,
      instances: audit.instances,
      distinct: audit.distinct,
      records: audit.records.map(({ dependencies, ...rest }) => rest),
    },
  };
  fs.writeFileSync(
    out + "/project.json",
    JSON.stringify(project, null, 2) + "\n",
  );
  fs.writeFileSync(
    out + "/layout.json",
    JSON.stringify(result, null, 2) + "\n",
  );
  console.log(
    "PASS",
    result.measured,
    negative.length,
    "negative cases; hash",
    first,
  );
} finally {
  await s.close();
}
