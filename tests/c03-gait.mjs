// Compare the unmodified game lane trajectory with the rendered R10 pose.
// Generate gait.json in each version via GAIT=1 node tests/c03-liyue.mjs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const [old, current] = process.argv
  .slice(2)
  .map((path) => JSON.parse(readFileSync(path, "utf8")));
assert.equal(old.length, 84);
assert.equal(current.length, 84);
const span = (values) => Math.max(...values) - Math.min(...values);
const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;
for (const [i, row] of current.entries()) {
  assert.equal(row.action, old[i].action);
  assert.deepEqual(row.p, old[i].p);
  assert.equal(row.vy, old[i].vy);
  assert(row.tip.every(Number.isFinite));
}
function summary(rows) {
  const walk = rows.slice(7, 26),
    run = rows.slice(32, 48),
    air = rows.slice(51, 72);
  const pitch = (r) => (-(r.hip[0] + r.chest[0]) * 180) / Math.PI;
  const swings = (set) => span(set.map((r) => r.tip[0]));
  return {
    walkPitch: mean(walk.map(pitch)),
    runPitch: mean(run.map(pitch)),
    hipAdvance: mean(run.map((r) => -r.pelvis[2])),
    walkKnee: Math.max(...walk.map((r) => -r.legs[1])),
    walkTail: swings(walk),
    airborneTail: swings(air),
    extended: [0, 1].map(
      (k) =>
        run.filter(
          (r) => r.feet[k][2] - r.pelvis[2] > 0.32 && r.legs[3 * k + 1] > -0.3,
        ).length,
    ),
  };
}
console.log("before", summary(old));
const data = summary(current);
console.log("after", data);
assert(data.walkPitch < 9 && data.runPitch > 22 && data.runPitch < 39);
assert(data.hipAdvance > 0.04 && data.extended.every((count) => count > 0));
assert(data.walkKnee < 1.2 && data.walkTail > 0.16 && data.airborneTail > 0.1);
const run = current.slice(32, 48);
const shoulder = mean(
  run.map((r) => {
    const centre = (r.shoulders[0][2] + r.shoulders[1][2]) / 2;
    return r.pelvis[2] - centre;
  }),
);
const land = current.filter((r) => r.action === "land");
const sink = span(land.map((r) => r.pelvis[1]));
console.log({ shoulderAdvance: shoulder, landingTravel: sink });
assert(shoulder > 0.13 && sink > 0.08 && sink < 0.28);
console.log(
  "PASS identical physical trajectory and states, alternating extension, forward lean, tail travel and landing",
);
