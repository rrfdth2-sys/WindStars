// Receipt cross-check only. This does not launch the game or approve a build.
// Run after the commands in docs/V01_F_JOINT.md or inspect committed receipts.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const live = process.argv[2] === "--from-run";
assert(process.argv.length === (live ? 3 : 2), "Use no flag or --from-run");
const root = live ? ".studio-build/f/" : "checks/v01-f/";
const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const get = (name, actual = name + ".json") =>
  read(root + (live ? actual : name + ".json"));
const digest = (b) => createHash("sha256").update(b).digest("hex");
const reference = read("docs/V01_D_B24_CANVAS.json");
const compile = get("compile"),
  protection = get("protection"),
  water = get("water"),
  view = get("view"),
  restore = get("restore", "route/walk.json"),
  crossing = get("crossing", "crossing/crossing.json"),
  canvas = get("canvas", "v01-d-baseline-joint.log"),
  chart = get("chart", "v01-d-chart-joint.log");
const b24 = reference.inputNormalizedSHA256;
assert.equal(compile.result, "PASS");
assert.equal(compile.rejected.length, 8);
assert.notEqual(compile.dry, compile.wet);
for (const h of [
  protection.b24,
  water.b24,
  view.orig,
  restore.b24,
  crossing.base,
  chart.productionDistricts,
])
  assert.equal(h, b24, "B24 fingerprint mismatch");
for (const h of [
  protection.exterior,
  water.district,
  view.fixture,
  restore.exterior,
  crossing.districts,
  chart.extra,
])
  assert.equal(h, compile.wet, "wrong trial: dry or stale result");
assert.equal(protection.status, "PASS");
assert.deepEqual(protection.differ, []);
assert.equal(protection.after.renderSeamMaxHeightDelta, 0);
assert.equal(protection.before.canRestoreOuter, false);
assert.equal(protection.after.canRestoreOuter, true);
assert.equal(Object.keys(reference.b24.maps).length, 11);
assert.deepEqual(canvas.maps, reference.b24.maps);
assert.equal(canvas.body.markers, reference.b24.body.markers);
assert.equal(chart.markers, canvas.body.markers);
assert.equal(chart.cache.before.builds, chart.cache.warm.builds);
assert.equal(chart.cache.dirty.builds, chart.cache.before.builds + 1);
assert.equal(chart.probe.blank + chart.probe.leaked + chart.probe.outside, 0);
assert.deepEqual(water.oldWorld, water.control);
assert.equal(water.result, "PASS");
const t = water.journey.trace;
assert(
  t.steps > 0 &&
    t.swim === t.steps &&
    t.moves === t.steps &&
    !t.warps &&
    !t.fail.length,
);
assert.deepEqual(
  t.ids.map((s) => s.id),
  ["creekwind-brook", "ravine", "creekwind-brook"],
);
assert.equal(view.result, "PASS");
assert(
  view.rays.drawOwner === 1 &&
    view.rays.wetLines === view.rays.bedRays &&
    view.rays.bedRays > 0,
);
assert.equal(view.rays.misses + view.rays.stacked + view.rays.dryHits, 0);
assert(water.saveGuard && restore.saveGuard && crossing.slotIntact);
assert.equal(restore.status, "PASS");
assert(
  restore.cold.grounded &&
    restore.cold.distance < 0.05 &&
    restore.cold.progressEqual,
);
assert.equal(restore.cold.id, "windstars.base.network.creekwind");
assert.equal(
  restore.trace.borderViolation +
    restore.trace.air +
    restore.trace.climb +
    restore.trace.forcedMoves,
  0,
);
assert.match(crossing.status, /^PASS: A R4\+C\+D/);
assert.equal(crossing.trace.warps + crossing.trace.air + crossing.trace.bad, 0);
assert.equal(crossing.stops.length, 19);
assert(
  crossing.stops.every(
    (s) => s.ground && Number.isFinite(s.delta) && s.delta < 0.05,
  ),
);
for (const run of [crossing, restore])
  assert.deepEqual(
    run.trace.crossings.map((s) => s.id),
    ["windstars.base.network.creekwind", "windstars.base.site.meadow"],
  );
assert(crossing.newRiver.resetMatch);
for (const zoom of ["full", "panned"]) {
  const j = crossing.newRiver[zoom];
  assert(j.pin.pixels > 10 && j.pin.errorPx < 1);
  for (const segment of ["old", "apron", "brook"]) {
    const s = j[segment];
    assert(
      s.count > 0 &&
        s.chartMiss === 0 &&
        s.fieldMiss === 0 &&
        s.maxHeadError < 0.001,
    );
  }
  assert.equal(j.old.count + j.apron.count + j.brook.count, 554);
  assert(j.radar.count > 0 && j.radar.chartMiss === 0);
  assert(j.dry.length === 3 && j.dry.every((d) => d.dry && !d.blue));
}
const negative = read("checks/v01-f/tile-boundary-negative.json");
assert.equal(negative.districts, compile.wet);
assert.equal(negative.status, "HOLD");
for (const zoom of ["full", "panned"]) {
  const n = negative.newRiver[zoom].brook;
  assert(
    n.count === crossing.newRiver[zoom].brook.count &&
      n.fieldMiss === 0 &&
      n.chartMiss > 0,
  );
}
if (live) {
  for (const [file, h] of Object.entries(crossing.files))
    assert.equal(
      digest(readFileSync(root + "crossing/" + file + ".png")),
      h,
      file,
    );
  for (const row of view.views)
    assert.equal(digest(readFileSync(row.path)), row.sha256, row.path);
  for (const [file, h] of Object.entries(view.runtime))
    assert.equal(digest(readFileSync(file)), h, file);
  for (const [file, expected] of [
    ["dry", compile.dry],
    ["wet", compile.wet],
  ]) {
    const districts = read(root + file + "/districts.json");
    assert.equal(digest(JSON.stringify(districts)), expected);
    assert.equal(
      digest(JSON.stringify(districts[0].field)),
      compile.immutableTerrain,
    );
  }
}
console.log(
  JSON.stringify({
    receiptCheck: "PASS",
    from: root,
    hostReexecutedByThisCommand: false,
    crossingTicks: crossing.trace.steps,
    swimTicks: t.steps,
    coldErrorMm: restore.cold.distance * 1000,
    art: view.art,
    android: crossing.android,
    w11: view.W11,
  }),
);
