// V01-F/02: authenticate a single selected wet build across independent
// receipts. Neither this command nor a passing compile simulates a game run.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const live = process.argv[2] === "--from-run";
assert(process.argv.length === (live ? 3 : 2), "Use no flag or --from-run");
const root = "checks/v01-f/e/",
  out = ".studio-build/f/roads/";
const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const old = (name) => read(root + name + ".json");
const get = (name, f = name) => (live ? read(out + f + ".json") : old(name));
const sha = (buffer) => createHash("sha256").update(buffer).digest("hex");
const normalized = (o) => sha(JSON.stringify(o));
const dry = old("legacy-earth-walk"),
  legacy = old("legacy-drape-hold"),
  first = get("dry", "dry/layout"),
  failed = old("first-touch-failure");
const layout = get("layout"),
  build = get("forge", "paired/report"),
  walk = get("walk"),
  restore = get("restore", "cold/walk"),
  protection = get("protection");
const compiler = read("checks/v01-f/compile.json");
const b24 = read("docs/V01_D_B24_CANVAS.json").inputNormalizedSHA256;
assert.equal(dry.status, "PASS");
assert.equal(dry.district, old("legacy-sources").dryDistrictSha256);
assert.equal(legacy.status, "HOLD");
assert.equal(legacy.trace.air, 21);
assert.notEqual(dry.district, legacy.district);
assert.equal(first.source.compiledLayout, dry.district);
assert.equal(first.source.districtBare, compiler.dry);
assert.equal(layout.source.districtBare, compiler.wet);
assert.notEqual(layout.source.compiledLayout, dry.district);
for (const q of [layout, first]) {
  assert.equal(q.source.legacyDry, dry.district);
  assert.equal(q.source.legacyElevatedDry, legacy.district);
  assert.equal(q.measured.paintedVertices, 413);
  assert.equal(q.gates.sameSeed, "PASS");
  assert.equal(q.gates.sameProjectCacheHit, "PASS");
  assert.equal(new Set(q.negative).size, 15);
  assert.deepEqual(
    q.ways.map((w) => w.id),
    ["cw-main", "cw-ring", "cw-west", "cw-east"],
  );
  for (const w of q.ways)
    assert(
      w.n > 0 &&
        w.maxGrade <= 0.22 &&
        w.maxCrossGrade <= 0.2 &&
        w.bankSetbackM > 0,
    );
  const a = q.assetBudget;
  assert(a.instances === 28 && a.records.length === 5);
  assert(
    a.triangles <= a.configuredTriangles && a.sourcedBytes <= a.configuredBytes,
  );
  assert(a.records.every((a) => a.license === "CC0-1.0"));
}
assert.equal(failed.status, "HOLD");
assert.match(failed.failure, /zoom reset/);
assert.equal(failed.districts, walk.districts);
for (const rec of [walk, restore, protection]) {
  assert.equal(rec.status, "PASS");
  assert.equal(rec.b24, b24);
  assert.equal(rec.exterior ?? rec.districts, layout.source.districts);
}
assert.equal(layout.source.compiledLayout, walk.district);
assert.equal(walk.matchedDryReference, dry.district);
assert.equal(build.ok, true);
assert.equal(build.districts, walk.districts);
assert.equal(build.project, layout.source.project);
assert.equal(build.summary[0].ways, 4);
assert.equal(build.summary[0].structures, 0);
assert.equal(build.summary[0].triangles, layout.assetBudget.triangles);
assert.equal(protection.before.canRestoreOuter, false);
assert.equal(protection.after.canRestoreOuter, true);
assert.deepEqual(protection.differ, []);
assert.equal(protection.after.renderSeamMaxHeightDelta, 0);
assert(
  protection.after.heightPosts === 247009 &&
    protection.after.renderSeamPosts === 159,
);
assert.equal(restore.cold.id, "windstars.base.network.creekwind");
assert(
  restore.cold.grounded &&
    restore.cold.progressEqual &&
    restore.cold.distance < 0.05,
);
assert(
  restore.saveGuard &&
    walk.guard &&
    Object.values(restore.negative).every(Boolean),
);
assert.equal(
  restore.trace.borderViolation +
    restore.trace.air +
    restore.trace.climb +
    restore.trace.forcedMoves,
  0,
);
const t = walk.trace,
  scene = walk.scene;
assert.deepEqual(walk.start, dry.start);
assert.equal(t.crossings, 2);
assert.equal(
  t.forbidden +
    t.flight +
    t.air +
    t.swim +
    t.aboveWater +
    t.warp +
    t.climb +
    (t.offWay || 0),
  0,
);
assert(
  t.maxStep < 0.25 &&
    t.maxSurfaceError <= 0.05 &&
    t.maxChunks <= 9 &&
    t.maxRenderRapier < 0.001 &&
    t.readbacks > 5000,
);
assert.equal(t.firstProblem, null);
assert.deepEqual(
  walk.legs.map((s) => s.tag),
  dry.legs.map((s) => s.tag),
);
assert(
  walk.legs.every(
    (s) =>
      s.ready &&
      s.errorMm !== null &&
      s.errorMm <= 50 &&
      s.previousRender.frame > 0 &&
      s.previousRender.calls > 0,
  ),
);
assert.equal(scene.paintCount, scene.stamps);
assert.equal(scene.paintCount, 413);
assert(scene.stationGap <= 0.00051);
assert.equal(scene.features, scene.dryPlantCount);
assert.equal(scene.features, 28);
assert.deepEqual(scene.registration, [
  ...Array(6).fill("creekwind-brook"),
  "ravine",
]);
assert.deepEqual(
  scene.ways,
  layout.ways.map((w) => ({
    id: w.id,
    stations: w.n,
    render: "terrain",
    duplicateRapier: false,
  })),
);
assert.deepEqual(
  walk.trailPixels.map((w) => w.id),
  scene.ways.map((w) => w.id),
);
assert(
  walk.trailPixels.every(
    (w) =>
      w.probes.length === 6 && w.probes.every((s) => s.dry && s.map && s.radar),
  ),
);
assert(walk.waterMap.resetMatch);
for (const x of [walk.waterMap.full, walk.waterMap.panned]) {
  assert.equal(x.old.count + x.apron.count + x.brook.count, 554);
  for (const v of [x.old, x.apron, x.brook])
    assert(
      v.count > 0 &&
        v.chartMiss === 0 &&
        v.fieldMiss === 0 &&
        v.maxHeadError < 0.001,
    );
  assert(x.pin.pixels > 10 && x.pin.errorPx < 1);
  assert(x.dry.length === 3 && x.dry.every((q) => q.dry && !q.blue));
  assert(x.radar.count > 0 && !x.radar.chartMiss);
}
const baseTrial = get("base-canvas"),
  startup = get("startup");
const baseReference = read("docs/V01_D_B24_CANVAS.json").b24;
assert.deepEqual(baseTrial.maps, baseReference.maps);
assert.deepEqual(
  { ...baseTrial.body, p: undefined },
  { ...baseReference.body, p: undefined },
);
assert.equal(startup.b24, b24);
assert.equal(startup.canvasMatches, 11);
for (const [trial, idx] of [
  [baseTrial, startup.actualIndex],
  [baseReference, startup.referenceIndex],
]) {
  assert(Number.isInteger(idx) && idx >= 0 && idx < 7);
  assert.deepEqual(trial.body.p, startup.samples[idx].xyz);
}
assert(startup.settled.grounded && Math.abs(startup.settled.floorDelta) < 0.05);
assert(
  walk.waterMap.touch.some(
    ([, kind, id]) => kind === "lostpointercapture" && id === "atlas",
  ),
);
assert.equal(
  walk.waterMap.touch.filter(
    ([, kind, id]) => kind === "click" && id === "chartAll",
  ).length,
  2,
);
if (!live) {
  const screens = old("screens");
  assert.equal(screens.districts, walk.districts);
  assert.equal(Object.keys(screens.frames).length, 6);
  for (const [key, hash] of Object.entries(walk.frames))
    assert.equal(screens.frames[key], hash);
}
if (live) {
  const d = read(out + "paired/districts.json");
  assert.equal(normalized(d), build.districts);
  assert.equal(normalized(d[0]), walk.district);
  assert.equal(normalized(read(out + "project.json")), build.project);
  for (const [key, hash] of Object.entries(walk.frames))
    assert.equal(sha(readFileSync(out + key + ".png")), hash);
}
console.log(
  "PASS: selected wet field + 4 draped trails, two map levels, old-world protection and separate cold fixture",
  walk.districts,
);
