// Compare archived F04d and F04f, or supply a fresh decode + walk directory.
// No Chromium launch here; the private frame contents are gated separately.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
const live = process.argv[2] === "--from-run";
assert.equal(process.argv.length, live ? 3 : 2);
const dir = "checks/v01-f/lots";
const run = live ? process.env.V01_OUTPUT : dir;
const read = (file) => JSON.parse(readFileSync(file));
const bytes = (o) => JSON.stringify(o, null, 2) + "\n";
const hash = (o) => createHash("sha256").update(bytes(o)).digest("hex");
const d = read(run + "/decode.json");
const b = read(dir + "/settlement.json");
assert.equal(
  hash(b),
  "9b93fdb5421a8f21d0de3aa34aeb4318fde8d2a0e76f2dfe695df78112fa4bae",
);
function check(r) {
  assert.equal(r.status, "PASS isolated comparison only");
  assert.equal(r.admission, "HOLD");
  assert.equal(r.android, "NOT RUN");
  assert.equal(r.district, b.pair);
  assert.equal(r.batch, read(dir + "/garden-layout.json").sha256);
  const {
    proof: { before, after, broken, alias },
    first,
    old,
    a,
    b: again,
    retired,
    open,
    saved,
    same,
    overlap,
    after: final,
    baseline,
  } = r.result;
  assert(saved && same && retired === 5 && open === 0 && overlap === 0);
  assert.deepEqual(final, baseline);
  assert.equal(before.closure, after.closure);
  assert.equal(
    before.closure,
    "422a86609c9131df711f2f28de4f43d002878ef91902d6c90075c8bb95b35d13",
  );
  assert(
    before.refs === 27 &&
      after.refs === 27 &&
      before.observedPng === 21 &&
      after.observedPng === 5 &&
      before.rgbaBytes - after.rgbaBytes === 1048576,
  );
  assert(alias.sameImage && alias.independentSampler);
  assert.deepEqual(broken, ["asset or texture hash", "cache texture closure"]);
  assert.equal(r.invalidated.touched, 1);
  assert.equal(r.invalidated.why, "changed G trial resource");
  assert.deepEqual(r.invalidated.before, r.invalidated.after);
  assert.equal(r.invalidated.after.at(-1), false);
  assert.deepEqual(
    old.views.map((t) => t.triangles),
    [1132, 808, 1132],
  );
  assert.equal(new Set(old.views.map((v) => v.fingerprint)).size, 2);
  assert.deepEqual(old.views[0], old.views[2]);
  for (const v of old.views)
    assert(
      v.bytes === v.w * v.h * 4 &&
        v.w > 0 &&
        v.h > 0 &&
        v.calls > 0 &&
        /^[a-f0-9]{64}$/.test(v.fingerprint),
    );
  for (const x of [first, old, a, again]) {
    assert.deepEqual(x.views, old.views);
    assert.deepEqual(x.retired, baseline);
    assert(
      x.contacts === 76 &&
        x.remaining === 0 &&
        x.status === 0 &&
        x.homeSources === 11,
    );
    assert.equal(x.ground, old.ground);
    assert.deepEqual(x.atlas, (x === old ? before : after).atlas);
    if (x === first) continue;
    assert(
      x.otherPng === x.homeSources &&
        x.totalPNG === x.otherPng + x.activeBeforeRetire,
    );
    assert.equal(x.activeBeforeRetire, x === old ? 21 : 5);
    if (x !== old) assert.equal(x.openAfterRetire, 0);
  }
}
check(d);
const rejects = [
  (q) => (q.result.b.views[0].fingerprint = "wrong"),
  (q) => q.result.a.openAfterRetire++,
  (q) => q.result.a.otherPng--,
  (q) => (q.result.b.ground = "wrong"),
  (q) => (q.result.proof.alias.independentSampler = false),
  (q) => (q.result.proof.after.closure = "different"),
  (q) => (q.result.proof.after.observedPng = 4),
  (q) => q.result.overlap++,
  (q) => q.invalidated.after[0]++,
  (q) => (q.invalidated.touched = 0),
  (q) => q.result.proof.broken.pop(),
  (q) => (q.result.old.views[1].triangles = 1132),
];
for (const mutate of rejects) {
  const q = structuredClone(d);
  mutate(q);
  assert.throws(() => check(q));
}
const deltaFile = run + "/replay.json";
if (live) {
  const replay = read(run + "/settlement.json");
  const delta = {
    schema: "windstars.settlement.delta/1",
    scope:
      "Archived F04d + G9 run; only new PNG hashes and decode counters differ.",
    prior: hash(b),
    receipt: hash(replay),
    plotDecodes: replay.plotDecodes,
    frames: Object.fromEntries(
      Object.entries(replay.shots).map(([k, v]) => [k, v.sha256]),
    ),
  };
  delete replay.plotDecodes;
  for (const [n, s] of Object.entries(replay.shots))
    s.sha256 = b.shots[n].sha256;
  assert.deepEqual(replay, b);
  writeFileSync(deltaFile, bytes(delta));
}
const delta = read(deltaFile);
assert.equal(delta.prior, hash(b));
assert.deepEqual(delta.plotDecodes, d.result.first.atlas);
assert.deepEqual(Object.keys(delta.frames), Object.keys(b.shots));
const replay = {};
for (const [k, x] of Object.entries(b)) {
  replay[k] = structuredClone(x);
  if (k === "homes") replay.plotDecodes = delta.plotDecodes;
}
for (const [key, digest] of Object.entries(delta.frames)) {
  assert(/^[a-f0-9]{64}$/.test(digest));
  replay.shots[key].sha256 = digest;
}
assert.equal(hash(replay), delta.receipt);
console.log(
  "F04f receipt only",
  delta.receipt,
  rejects.length,
  "corruptions rejected",
);
