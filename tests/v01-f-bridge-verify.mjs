// Fail closed on missing measurements, duplicate lanes, stale hashes or an
// incomplete trip. Validates receipts only; never substitutes for gameplay.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const live = process.argv[2] === "--from-run";
assert.equal(process.argv.length, live ? 3 : 2);
const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const dir = "checks/v01-f/bridge",
  out = process.env.V01_OUTPUT || ".studio-build/f/bridge";
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const previous = (name) => read(dir + "/" + name + ".json"),
  today = (name) => read((live ? out : dir) + "/" + name + ".json");
const f02 = read("checks/v01-f/e/walk.json"),
  g = today("geometry"),
  a = today("run"),
  c = today("crossing"),
  p = today("protection");
assert.equal(f02.status, "PASS");
assert(
  !previous("geometry-00-hold").ok &&
    previous("geometry-00-hold").metrics.toeLip > 0.05,
);
const failed = previous("rail-01-hold");
assert(
  failed.status === "HOLD" &&
    failed.land.air === 345 &&
    failed.land.climb === 16,
);
assert.equal(g.roads, f02.districts);
assert.equal(g.way, previous("geometry-01").way);
assert.equal(g.status, "PASS geometry only");
assert(g.sameSeed && g.unchangedWithoutSpan);
assert.equal(g.negative.length, 18);
assert(
  g.negative.slice(0, 12).every((test) => test.codes.includes(test.target)),
);
assert(
  g.negative.slice(12, 17).every((test) => test.probesMissed > 0) &&
    Math.abs(g.negative.at(-1).gap - 0.047) < 1e-6,
);
const m = g.metrics,
  q = a.scene,
  l = a.land,
  h = a.water,
  r = c.trace;
assert(
  m.bearingProbes === 1014 &&
    m.minSetback >= 0.25 &&
    m.head >= 0.65 &&
    m.wetProbes > 0 &&
    m.toeLip <= 0.05 &&
    m.outerMargin >= 0.025 &&
    m.buried <= 0.02,
);
assert(
  m.seats.count === 72 && !m.seats.missed.length && m.seats.maxGap <= 0.002,
);
for (const item of [a, c, g, p, failed]) {
  assert.equal(item.b24, f02.b24);
  assert.equal(item.districts ?? item.exterior, g.districts);
}
assert.equal(p.status, "PASS");
assert.deepEqual(p.differ, []);
for (const key of [
  "heightPosts",
  "heights",
  "oldPosition",
  "oldColor",
  "oldNormal",
  "surfaceOwnership",
  "nearIndices",
  "farIndices",
  "interiorShading",
]) {
  assert(p.after[key]);
  assert.equal(p.after[key], p.before[key]);
}
assert(
  p.after.heightPosts === 247009 &&
    p.after.renderSeamPosts === 159 &&
    p.after.renderSeamMaxHeightDelta === 0,
);
assert.equal(a.status, "PASS scoped DEV bridge");
assert.equal(a.release, "HOLD");
assert([a.android, c.android, p.android, a.W11].every((t) => t === "NOT RUN"));
assert(
  q.sameIndexedColliders === 1 &&
    q.renderFloats === m.triangles * 9 &&
    q.triangles === m.triangles &&
    m.triangles <= 4200,
);
assert(
  q.pierSamples === 1014 &&
    q.minEmbed >= 0.12 &&
    q.minDryFoot >= 0.02 &&
    q.wetFoot === 0,
);
assert(
  q.maxDeck <= 0.05 &&
    q.deckSamples === 1265 &&
    !q.voids &&
    q.minUnderside >= 0.65 &&
    q.upHits === q.wetUnder &&
    q.wetUnder >= 500,
);
const expected = new Set();
for (const d of [1, -1]) {
  for (const u of [-0.62, -0.4, 0, 0.4, 0.62]) expected.add([d, u, 0].join());
  for (const sign of [-1, 1]) expected.add([d, 0.4 * sign, sign].join());
}
for (const leg of a.steps) {
  assert(expected.delete([leg.dir, leg.offset, leg.press].join()));
  assert(
    leg.complete &&
      leg.contacts > 100 &&
      leg.aboveWater > 50 &&
      leg.dir * (leg.endS - leg.startS) > g.length + 1.2,
  );
  assert(leg.air + leg.climb + leg.flight + leg.swim === 0);
  assert(
    leg.press ? leg.railFrames >= 12 && leg.maxU <= 0.8 : leg.maxError < 0.18,
  );
}
assert.equal(expected.size, 0);
assert(
  l.ticks > 6000 &&
    l.ticks === l.moves &&
    l.climb + l.air + l.swim + l.flight + l.warps === 0 &&
    l.maxFloor <= 0.05 &&
    l.maxStep < 0.25,
);
assert(
  a.map.length === 9 &&
    a.map.every((pin) => pin.pass && (pin.u === 0 || pin.wet)),
);
assert(
  a.cold.grounded &&
    !a.cold.swim &&
    a.cold.overWater === "creekwind-brook" &&
    a.cold.distance < 0.05 &&
    a.cold.progressEqual &&
    a.cold.region === "windstars.base.network.creekwind",
);
assert(
  h.ticks > 0 &&
    h.moves === h.ticks &&
    h.swimSteps === h.ticks &&
    h.swim === h.ticks &&
    h.contacts + h.waterMissing + h.warps === 0 &&
    h.maxStep < 0.25,
);
assert(
  a.waterStops.length === 4 &&
    a.waterStops.every((stop) => stop.settled === 20 && stop.worst < 0.56),
);
assert.equal(c.status, "PASS local B24 crossing");
assert(
  r.moves === r.steps &&
    r.steps > 5000 &&
    r.loads <= 9 &&
    !r.bad &&
    r.maxStep < 0.25 &&
    r.maxError < 0.05 &&
    a.saveGuard &&
    c.guard,
);
assert.equal(r.air + r.swim + r.fly + r.warps + r.rejected + r.climb, 0);
assert.deepEqual(
  r.changes.map((q) => q.region),
  [
    "windstars.base.site.meadow",
    "windstars.base.network.creekwind",
    "windstars.base.site.meadow",
  ],
);
assert.deepEqual(
  r.seam.map((q) => q.to),
  ["new", "old"],
);
assert.deepEqual(
  r.deck.map((q) => q.to),
  ["far", "near"],
);
assert(r.deck.every((q) => q.ground && q.over === "creekwind-brook"));
assert.equal(c.stops.length, 41);
assert(
  Math.hypot(c.stops.at(-1).xyz[0] - 240, c.stops.at(-1).xyz[2] - 132) < 0.56,
);
const frames = { ...a.captures, ...c.captures };
assert.deepEqual(Object.keys(frames).sort(), [
  "atlas",
  "below",
  "cross",
  "deck",
  "landing",
  "trail",
]);
for (const [key, frame] of Object.entries(frames)) {
  assert(
    /^[a-f0-9]{64}$/.test(frame.sha256) &&
      frame.calls > 0 &&
      frame.triangles > 0,
  );
  if (live)
    assert.equal(sha(readFileSync(out + "/" + key + ".png")), frame.sha256);
}
if (live)
  assert.equal(sha(JSON.stringify(read(out + "/project.json"))), g.project);
const cli = today(live ? "paired/report" : "forge"),
  canvases = today("base-canvas"),
  clear = today("clearance");
assert(cli.ok && cli.kind === "core-review" && cli.playtest === "NOT RUN");
assert.equal(cli.project, g.project);
assert.equal(cli.districts, g.districts);
assert.equal(cli.summary[0].ways, 5);
assert.equal(cli.summary[0].features, 28);
assert.equal(cli.summary[0].structures, 0);
assert.deepEqual(canvases.maps, read("checks/v01-f/e/base-canvas.json").maps);
assert.equal(Object.keys(canvases.maps).length, 11);
assert.equal(clear.districts, g.districts);
assert(
  clear.plots.length === 5 &&
    clear.plots.every((p) => p.outline > 0.6 && p.approach > 0.6) &&
    clear.negativeLanding < 0,
);
assert.equal(
  clear.source,
  sha(JSON.stringify(read("studio/examples/creekwind-layout.json"))),
);
console.log(
  "PASS scoped bridge receipts only",
  g.districts,
  r.steps,
  l.ticks,
  h.ticks,
);
