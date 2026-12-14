// F04g local bootstrap audit, no private binary inputs or runtime imports.
// Archive-only unless passed a fresh --from-run receipt.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const read = (p) => JSON.parse(readFileSync(p));
const dir = "checks/v01-f/lots";
const current = process.argv[2] === "--from-run";
assert.equal(process.argv.length, current ? 3 : 2);
const route = read(dir + "/settlement.json");
const old = read(dir + "/launch-before.json");
const data = read((current ? process.env.V01_OUTPUT : dir) + "/launch.json");
const home = ({ trace: { legs } }) =>
  Math.hypot(legs.at(-1).xyz[0] - 240, legs.at(-1).xyz[2] - 132);
function check(r) {
  assert.equal(r.schema, "windstars.v01.preview/1");
  assert.equal(r.admission, "HOLD");
  assert.equal(r.android, "NOT RUN");
  assert.equal(r.base, route.base);
  assert.equal(r.extension, route.pair);
  assert.equal(
    r.assets,
    "75ba009a823151f282af85f02a1ebdf29d5337dc874b6bdc53904e3e1164abc6",
  );
  assert.equal(
    r.snapshot,
    "dd26a46b6ba5ef102331769bb5938ac2e7105a4ce17b1dd653a392968c9e103b",
  );
  assert.equal(r.scene.snapshot, r.snapshot);
  assert.equal(
    r.bootstrap,
    "935609016d3e0a1b1e5fbbd56328305865945addd3ff8a09acbac9e32b236e71",
  );
  assert.deepEqual(r.start, route.start);
  assert.equal(r.conflict, "preserved");
  assert.deepEqual(r.protectedKeys, [
    "windstars.studio.trial.2",
    "windstars.save.2",
    "wind-stars-v1",
    "windstars.backup.pre2",
    "windstars.backup.import",
    "windstars.rollback",
  ]);
  assert(
    r.protected &&
      r.files === 38 &&
      r.localFiles === 38 &&
      r.bytes === 767702 &&
      r.offOrigin === 0,
  );
  const { scene: s, trace: q } = r;
  assert(s.plots === 2 && s.structures === 6 && s.decodes === 5);
  assert(Math.hypot(s.start[0] - 240, s.start[2] - 132) < 0.1);
  assert(q.inputs.length === 6);
  const tap = [
    ["pointerdown", "touch", true],
    ["pointerup", "touch", true],
    ["lostpointercapture", "touch", true],
  ];
  assert.deepEqual(q.inputs, [...tap, ...tap]);
  for (const key of ["air", "climb", "wet", "forced", "fly"])
    assert.equal(q[key], 0);
  assert(
    q.moves === q.ticks &&
      q.maxChunks > 0 &&
      q.maxChunks <= 9 &&
      q.maxDelta > 0 &&
      q.maxDelta < 0.25,
  );
  assert.deepEqual(
    q.edges.map((x) => x.new),
    [true, false],
  );
  assert(
    q.edges[0].xyz[0] > 248 &&
      q.edges[1].xyz[0] <= 248 &&
      q.edges.every((v) => Math.abs(v.xyz[0] - 248) <= q.maxDelta),
  );
  assert.equal(q.legs.length, 4);
  const [a, b, c, d] = q.legs;
  assert(
    q.legs.every(
      (l) =>
        l.layer === "L0" && l.xyz.length === 3 && l.xyz.every(Number.isFinite),
    ),
  );
  assert(
    q.edges[0].tick > 0 &&
      q.edges[0].tick < a.tick &&
      a.tick === 218 &&
      b.tick === 242,
  );
  assert(
    b.tick < q.edges[1].tick &&
      q.edges[1].tick < c.tick &&
      c.tick <= 460 &&
      d.tick === c.tick + 24 &&
      q.ticks === d.tick,
  );
  assert.equal(b.region, "windstars.base.network.creekwind");
  assert.equal(d.region, "windstars.base.site.meadow");
  assert(
    b.xyz[0] > 250 &&
      c.xyz[0] <= 240.3 &&
      c.xyz[0] >= 240.3 - q.maxDelta &&
      home(r) < 0.4,
  );
  assert.equal(
    r.status,
    "PASS local launcher and bilateral joystick seam only",
  );
}
check(data);
assert(
  old.status === "HOLD" &&
    old.trace.ticks === 484 &&
    old.trace.moves === 484 &&
    home(old) > 0.4 &&
    old.extension === data.extension,
);
const bad = [
  (r) => r.trace.forced++,
  (r) => r.trace.air++,
  (r) => r.trace.moves--,
  (r) => (r.trace.inputs[5][2] = false),
  (r) => (r.trace.edges[1].xyz[0] = 250),
  (r) => (r.trace.legs.at(-1).xyz[0] = 239.247),
  (r) => (r.scene.snapshot = "stale"),
  (r) => r.protectedKeys.pop(),
  (r) => r.localFiles--,
  (r) => r.offOrigin++,
  (r) => (r.trace.legs[2].tick = 461),
  (r) => (r.trace.legs[3].region = "wrong"),
];
for (const fault of bad) {
  const item = structuredClone(data);
  fault(item);
  assert.throws(() => check(item));
}
console.log(
  JSON.stringify({
    scope: "F04g receipts only",
    rejected: bad.length,
    fixedHoldErrorM: home(old),
    releasedErrorM: home(data),
    ticks: data.trace.ticks,
  }),
);
