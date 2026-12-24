// Usage: node compare-pose.mjs before.json after.json
// Compare the complete ordered set. Fail closed on missing lanes or changed observations.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const [a, b] = process.argv.slice(2).map((p) => JSON.parse(readFileSync(p, 'utf8')));
const invariant = ['rays', 'surfaces', 'tailSweeps', 'inversions'];
const cheaper = ['worldRefresh', 'localRefresh', 'matrixProducts', 'vectorCopies'];
const allowed = invariant.concat(cheaper).sort();
const expected = [60, 20, 10].flatMap((n) =>
  ['ground', 'attack', 'air', 'seat', 'water'].map(
    (mode) => mode + ' / ' + n + ' Hz pose samples, 60 Hz simulation',
  ),
);
const number = (x) => assert(Number.isSafeInteger(x) && x >= 0);
function compare(a, b) {
  for (const k of [
    'webManifest',
    'webFiles',
    'node',
    'versions',
    'model',
    'entry',
    'game',
    'physics',
    'tests',
    'rig',
    'suite',
  ]) {
    assert(Object.hasOwn(a, k) && Object.hasOwn(b, k), k);
    assert.deepEqual(a[k], b[k], k);
  }
  assert.equal(a.suite, 'pose');
  assert.notEqual(a.sourceTree, b.sourceTree, 'need different source implementations');
  const sums = [];
  for (const q of [a, b]) {
    assert.equal(q.rig.bones, 65);
    assert.equal(q.rig.clips, 28);
    assert.equal(q.total, expected.length);
    assert.equal(q.pass, q.total);
    assert.equal(q.state, 'PASS_NATIVE');
    assert.deepEqual(
      q.cases.map((x) => x.name),
      expected,
    );
    const sum = Object.fromEntries(allowed.map((k) => [k, 0]));
    sum.ticks = sum.matrices = sum.frames = 0;
    for (const c of q.cases) {
      assert(c.ok);
      const r = c.result;
      assert.match(r.matrices64, /^[a-f0-9]{64}$/);
      assert.match(r.motion, /^[a-f0-9]{64}$/);
      assert.deepEqual(Object.keys(r.counters).sort(), allowed);
      assert(r.frames > 0 && r.ticks > 0 && r.frames === (r.ticks * r.hz) / 60);
      assert.equal(r.matrices, r.frames * 65);
      for (const k of Object.keys(sum)) {
        const value = r[k] ?? r.counters[k];
        number(value);
        sum[k] += value;
      }
    }
    sums.push(sum);
  }
  for (const [i, c] of a.cases.entries()) {
    const { counters: left, ...r } = c.result,
      { counters: right, ...s } = b.cases[i].result;
    assert.deepEqual(s, r, c.name + ' pose or movement changed');
    for (const k of invariant) assert.equal(left[k], right[k], c.name + ' ' + k);
    for (const k of cheaper) assert(right[k] <= left[k], c.name + ' ' + k);
  }
  const [x, y] = sums;
  const output = {
    groups: expected.length,
    tests: a.tests,
    source: [a.sourceTree, b.sourceTree],
    ticks: x.ticks,
    frames: x.frames,
    worldBoneMatrices: x.matrices,
    transformsAndMotionIdentical: true,
    unchanged: Object.fromEntries(invariant.map((k) => [k, x[k]])),
    work: {},
    scope: 'Calls inside Character.update; not elapsed time, GPU performance or frame rate.',
  };
  for (const k of cheaper) {
    assert(y[k] < x[k]);
    output.work[k] = {
      before: x[k],
      after: y[k],
      saved: x[k] - y[k],
      percentSaved: +((1 - y[k] / x[k]) * 100).toFixed(3),
    };
  }
  return output;
}
const result = compare(a, b);
const bad = [
  (c) => c.cases.pop(),
  (c) => c.cases.reverse(),
  (c) => (c.cases[2].result.matrices64 = '0'.repeat(64)),
  (c) => (c.cases[3].result.motion = '1'.repeat(64)),
  (c) => c.cases[7].result.counters.rays--,
  (c) => (c.cases[6].result.counters.vectorCopies = a.cases[6].result.counters.vectorCopies + 1),
  (c) => (c.cases[5].result.counters.localRefresh = NaN),
];
for (const mutate of bad) {
  const c = structuredClone(b);
  mutate(c);
  assert.throws(() => compare(a, c));
}
console.log(JSON.stringify({ ...result, negativeControls: bad.length }, null, 2));
