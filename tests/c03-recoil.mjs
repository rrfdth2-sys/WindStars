// Compare 60 Hz ticks from the R10 and R11 fixed walk/run/jump route.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const [before, after] = process.argv
  .slice(2)
  .map((path) => JSON.parse(readFileSync(path, "utf8")));
assert.equal(before.length, 252);
assert.equal(after.length, before.length);
for (const [i, row] of after.entries()) {
  assert.deepEqual(row.p, before[i].p);
  assert.equal(row.vy, before[i].vy);
  assert.equal(row.action, before[i].action);
  assert(row.chain.flat().every(Number.isFinite));
}

const range = (xs) => [Math.min(...xs), Math.max(...xs)];
function metrics(rows) {
  const select = (name) => rows.filter((r) => r.action === name);
  const walk = select("walk");
  const land = select("land");
  const peak = (values) => values.indexOf(Math.max(...values));
  const [low, high] = range(land.map((r) => r.pelvis[1]));
  return {
    jumpLow: Math.min(...select("jump").map((r) => r.pelvis[1])),
    travel: high - low,
    knee: Math.max(...land.flatMap((r) => [-r.legs[1], -r.legs[4]])),
    chest: Math.min(...land.map((r) => r.chest[0])),
    // Test deck top is y=160. Toes are relative to the controller.
    toe: Math.min(
      ...land.flatMap((r) => r.toes.map((p) => p[1] + r.p[1] - 160)),
    ),
    walk: range(walk.map((r) => r.tip[0])),
    run: range(select("run").map((r) => r.tip[0])),
    lag: peak(walk.map((r) => r.tip[0])) - peak(walk.map((r) => r.chain[1][0])),
  };
}
const old = metrics(before);
const next = metrics(after);
console.log("R10", old, "R11", next);
assert(next.jumpLow < old.jumpLow - 0.06 && next.jumpLow > 0.7);
assert(
  next.travel > 1.4 * old.travel && next.travel > 0.22 && next.travel < 0.3,
);
assert(next.knee > 1.3 && next.knee < 1.9 && next.chest < -0.4);
assert(next.toe > -0.005 && next.toe < 0.005);
for (const [min, max] of [next.walk, next.run]) {
  assert(min < -0.15 && max > 0.15 && min > -0.7 && max < 0.7);
}
assert(next.lag >= 2 && next.lag <= 18);
console.log(
  "PASS 252 matching physics ticks, push-off, landing flexion, toe height and delayed lateral tail sweep",
);
