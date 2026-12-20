// V01-F04d receipt gate; no claim that this command runs Chromium.
import fs from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const actual = process.argv[2] === "--from-run";
assert.equal(process.argv.length, actual ? 3 : 2);
const dir = "checks/v01-f/lots";
const pilot = actual ? process.env.V01_OUTPUT : dir;
const read = (name) => JSON.parse(fs.readFileSync(name));
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const T = read(pilot + "/settlement.json"),
  C = read(dir + "/mount.json");
const B = read("checks/v01-f/bridge/crossing.json");
const ids = ["cw-home", "cw-loft"];
const shots = Object.keys(T.shots).sort();
assert.deepEqual(shots, [
  "bridge",
  "cw-home-facade",
  "cw-home-room",
  "cw-loft-facade",
  "cw-loft-room",
  "garden-beds",
  "garden-gate",
  "map-detail",
]);
if (actual)
  for (const n of shots)
    assert.equal(
      hash(fs.readFileSync(pilot + "/" + n + ".png")),
      T.shots[n].sha256,
    );
function verify(q) {
  assert.equal(q.status, "PASS scoped only");
  assert.equal(q.admission, "HOLD");
  assert.equal(q.android, "NOT RUN");
  assert(q.oldSlot && q.water === q.waterEnd && q.stationCount > 0);
  assert(q.fileCount === 38 && q.fileCount === C.files);
  assert.equal(q.base, B.b24);
  assert.equal(q.pair, B.districts);
  assert.equal(q.pair, C.districts);
  assert.equal(q.homes.length, 2);
  const query = (tag) => {
    const matches = q.stops.filter((s) => s.tag === tag);
    assert.equal(matches.length, 1, tag);
    return matches[0];
  };
  for (const id of ids) {
    const home = q.homes.find((h) => h.id === id);
    assert(
      home.colliders === 38 &&
        home.finish.envelopeUnchanged &&
        home.finish.removedTriangles === 16 &&
        home.finish.sides.length === 4,
    );
    assert.equal(home.tris, id === ids[0] ? 1248 : 1488);
    assert(q.shots[id + "-room"].vegetation.some((t) => t.removed > 0));
    assert(q.shots[id + "-facade"].vegetation.some((t) => t.removed > 0));
    const closed = query(id + " inside closed");
    assert.deepEqual(closed.member, [id]);
    assert(closed.phase === 0 && closed.inside);
    assert.equal(query(id + " sweep blocked").prompt, "退后开门");
    assert.equal(query(id + " sweep rejected").phase, 0);
    assert.equal(query(id + " left").inside, false);
    assert.deepEqual(
      q.stops
        .filter((s) => s.tag.startsWith(id + " touch "))
        .map((s) => s.phase),
      [1, 0, 1, 0],
    );
    const cold = q.cold.find((r) => r.id === id);
    assert(
      cold.guard &&
        cold.sameProgress &&
        cold.errMm >= 0 &&
        cold.errMm <= 50 &&
        cold.inside &&
        cold.phase === 0,
    );
    assert.deepEqual(cold.member, [id]);
    assert(
      cold.exit.phase === 1 && !cold.exit.inside && cold.exit.rel[2] > 1.2,
    );
  }
  assert(q.map.checked && q.map.reset);
  for (const rows of [
    q.map.overview.atlas,
    q.map.overview.radar,
    q.map.zoom.atlas,
  ]) {
    assert.equal(rows.length, 5);
    assert.deepEqual(
      rows
        .filter((x) => x.hit)
        .map((x) => x.id)
        .sort(),
      ids,
    );
    assert(
      rows.every((x) =>
        x.reserve ? !x.hit : x.inside === 9 && x.outside === 0,
      ),
    );
  }
  assert(
    Math.abs(q.map.zoom.matrix[0] / q.map.overview.matrix[0] - 1.5 ** 4) <
      0.001,
  );
  const front = query("garden physical stop"),
    far = query("garden beyond beds"),
    back = query("garden closed");
  assert(front.phase === 0 && front.local[2] > 0.25 && front.local[2] < 0.5);
  assert(far.phase === 1 && far.local[2] <= -5 && !far.inside);
  assert(back.phase === 0 && back.toggles === 2);
  assert(
    q.fieldMask.filter((t) => t.layer === "meadow" && t.removed > 0).length >=
      2,
  );
  assert(
    q.stops.every(
      (s) =>
        s.grounded &&
        s.layer === "L0" &&
        Number.isFinite(s.restoreMm) &&
        s.restoreMm <= 50,
    ),
  );
  const t = q.trace;
  for (const a of [t, ...q.cold.map((c) => c.trace)]) {
    assert(a.steps > 0 && a.steps === a.moves && a.maxChunks <= 9);
    for (const k of ["air", "climb", "fly", "swim", "forced", "wet", "out"])
      assert.equal(a[k], 0, k);
    assert(
      a.maxStep < 0.25 &&
        a.maxPlainFloor <= 0.05 &&
        a.maxStepSupportError <= 0.05 &&
        a.stepSamples > 0,
    );
    assert(
      a.maxDoorMm < 0.05 &&
        a.maxAngle < 0.000001 &&
        a.maxGateMm < 0.1 &&
        a.maxGateAngle < 0.0001,
    );
  }
  assert.deepEqual(
    t.seam.map((x) => x.to),
    ["new", "old"],
  );
  assert.deepEqual(
    t.deck.map((x) => x.to),
    ["far", "near"],
  );
  assert(
    t.deck.every((d) => d.over && d.ground) &&
      t.wetBelow > 0 &&
      t.minWetDeck > 1,
  );
  const order = [
    t.seam[0],
    query("cw-home room"),
    query("cw-loft room"),
    front,
    far,
    back,
    t.deck[0],
    query("beyond bridge"),
    t.deck[1],
    query("back via loop"),
    t.seam[1],
    query("B24 returned"),
  ].map((s) => s.step);
  for (let j = 1; j < order.length; j++) assert(order[j] > order[j - 1]);
}
verify(T);
const rejects = [
  (q) => q.trace.moves--,
  (q) => q.trace.forced++,
  (q) => q.trace.deck.pop(),
  (q) => q.trace.seam.pop(),
  (q) => (q.trace.maxStepSupportError = 0.051),
  (q) => (q.trace.maxPlainFloor = 0.051),
  (q) => q.trace.wet++,
  (q) => (q.stops.find((s) => s.tag === "garden physical stop").local[2] = 0),
  (q) => (q.stops.find((s) => s.tag === "cw-loft sweep rejected").phase = 1),
  (q) => (q.map.overview.radar.find((t) => t.reserve).hit = true),
  (q) => (q.map.zoom.atlas.find((t) => t.hit).inside = 8),
  (q) => (q.cold[0].errMm = 51),
  (q) => (q.homes[0].finish.envelopeUnchanged = false),
  (q) => (q.waterEnd = "other"),
  (q) => (q.oldSlot = false),
];
for (const mutate of rejects) {
  const bad = structuredClone(T);
  mutate(bad);
  assert.throws(() => verify(bad));
}
console.log({
  scope: "F04 joint DEV receipt only; not execution or admission",
  steps: T.trace.steps,
  negatives: rejects.length,
  privateImagesVerified: actual ? shots.length : 0,
});
