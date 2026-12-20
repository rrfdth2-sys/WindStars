import { createServer } from "vite";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
const digest = (o) =>
  createHash("sha256").update(JSON.stringify(o)).digest("hex");
const out = process.env.V01_OUTPUT || ".studio-build/v01-e";
fs.mkdirSync(out, { recursive: true });
const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const base = read(
  process.env.V01_RECIPE || "studio/examples/creekwind-boundary.json",
);
const layout = read("studio/examples/creekwind-layout.json");
const wet = !!base.areas[0].exterior.s4;
const firstBatch = read("checks/v01-f/compile.json");
const dryReference = read("checks/v01-f/e/legacy-earth-walk.json");
const overlayReference = read("checks/v01-f/e/legacy-drape-hold.json");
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
  const { paints, indexOf } = await s.ssrLoadModule(
    "/src/cartography/region.ts",
  );
  const { onSpan } = await s.ssrLoadModule("/src/cartography/paths.ts");
  const { LEGACY_EDGE } = await s.ssrLoadModule("/src/cartography/exterior.ts");
  const { survey, earthTrail } = await s.ssrLoadModule(
    "/studio/forge/roads.ts",
  );
  const { assessSeat, bankDistance } = await s.ssrLoadModule(
    "/studio/forge/exterior-siting.ts",
  );
  const a = compile(base),
    raw = assertReady(a);
  assert.equal(digest(raw), wet ? firstBatch.wet : firstBatch.dry);
  const r0 = performance.now();
  const { project, district, ways, patches, plots, findings, audit } =
    previewExterior(base, layout);
  const elapsedMs = +(performance.now() - r0).toFixed(2);
  assert.equal(digest(base), last);
  assert.equal(digest(layout), recipeHash);
  for (const field of ["start", "exterior", "id", "title", "structures"])
    assert.deepEqual(district[field], raw[0][field]);
  const { bounds, heights, tints } = district.field;
  assert.deepEqual(
    { bounds, heights },
    { bounds: raw[0].field.bounds, heights: raw[0].field.heights },
  );
  const stampCount = Object.keys(tints).length;
  assert(stampCount > 0);
  for (let x = bounds[0]; x <= bounds[2]; x++)
    for (let z = bounds[1]; z <= bounds[3]; z++) {
      const j = indexOf(bounds, x, z);
      const hit =
        Math.max(Math.abs(x), Math.abs(z)) > LEGACY_EDGE + 2 &&
        district.ways.some((w) =>
          w.points.some(
            (p, i) =>
              i > 0 && onSpan(x, z, w.points[i - 1], p).d <= w.width / 2,
          ),
        );
      assert.equal(
        tints[j],
        hit ? paints.earth : raw[0].field.tints[j],
        "stamp " + x + "," + z,
      );
    }
  for (const w of district.ways) {
    assert.equal(w.surface, "earth-v1");
    for (const [x, y, z] of w.points) {
      assert.equal(
        tints[indexOf(bounds, Math.round(x), Math.round(z))],
        paints.earth,
      );
      assert(Math.abs(y - a.results[0].terrain.y(x, z)) < 0.00051);
    }
  }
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
  reject(
    "unknown ground recipe",
    (d) => (d.surface = "unsupported"),
    /贴地土路/,
  );
  reject("sub-grid path", (d) => (d.ways[2].width = 1.3), /贴地土路/);
  const invalid = structuredClone(project);
  invalid.areas[0].ways[0].kind = "timber";
  assert.throws(() => compile(invalid), /贴地土路/);
  negative.push("earth mode forbidden on bridge");
  const sandbox = { ...terrain, field: structuredClone(terrain.field) };
  sandbox.field.tints[indexOf(bounds, 265, 132)] = paints.rock;
  const original = digest(sandbox.field),
    reports = [];
  earthTrail(district.ways[0], sandbox, reports);
  assert.equal(reports[0].code, "TRAIL_CONFLICT");
  assert.equal(digest(sandbox.field), original);
  negative.push("reserved rock (no partial paint)");
  reject("masked notch", (d) => (d.ways[0].xz[1] = [376, 123]), /outside/);
  reject(
    "old scatter bleed",
    (d) => (d.ways[0].xz[0] = [250, 132]),
    /TRAIL_GAP|old scatter/,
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
  const legacy = structuredClone(layout);
  delete legacy.surface;
  const overlay = previewExterior(base, legacy).district;
  // Use both E receipts as controls. The old elevated overlay must remain
  // distinguishable. Removing only S4 must recover the known dry trial exactly.
  const dryHash = (d) => {
    const copy = structuredClone(d);
    delete copy.exterior.tributary;
    return digest(copy);
  };
  assert.equal(dryHash(overlay), overlayReference.district);
  assert.equal(overlayReference.trace.air, 21);
  assert.equal(overlayReference.status, "HOLD");
  assert.equal(dryHash(district), dryReference.district);
  assert.equal(dryReference.status, "PASS");
  const oldSha = digest(overlay);
  if (wet) {
    const water = read("checks/v01-f/water.json");
    assert.equal(digest(raw), water.district);
    assert.equal(district.exterior.tributary.id, water.journey.trace.ids[0].id);
    assert.equal(
      district.exterior.tributary.flowTo,
      water.journey.trace.ids[1].id,
    );
    assert.deepEqual(district.exterior.tributary, overlay.exterior.tributary);
  }
  const result = {
    scope:
      "V01-F 02 / E earth-v1, L0 screening only; no buildings, bridge, mill or production changes.",
    coordinates:
      "absolute m, X east +Z south, Y up; rotations in degrees +Z toward +X",
    source: {
      b24: "9f32f9c7f71ad661cac8a64403fdf3426cf46636",
      a: "896c685d7cd21e0e18a7f3b5e6c57775646b15ab",
      f: "f0fc793631427cb8b569c836686cd9755028e633",
      s4: wet ? "parameterized" : "off",
      districts: digest([district]),
      legacyDry: dryHash(district),
      legacyElevatedDry: dryHash(overlay),
      project: digest(project),
      districtBare: digest(raw),
      fieldSha: digest(district.field),
      recipeHash,
      compiledLayout: first,
      legacyDrape: oldSha,
    },
    gates: {
      profile: "PASS",
      sameSeed: "PASS",
      unchangedHeightsStartRing: "PASS",
      exactPaintMask: "PASS",
      legacyDrapeDryUnchanged: "PASS",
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
      paintedVertices: stampCount,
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
