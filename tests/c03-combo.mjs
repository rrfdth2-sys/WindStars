// Run COMBO=1 in tests/c03-liyue.mjs in each build with the same inputs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const [old, current] = process.argv
  .slice(2)
  .map((path) => JSON.parse(readFileSync(path, "utf8")));
assert.equal(old.length, 156);
assert.equal(current.length, old.length);
const height = (r, i) => r.toes[i][1] + r.p[1] - 160;
const gap = (r) => Math.abs(r.feet[0][2] - r.feet[1][2]);
const strikes = [];
for (const [i, r] of current.entries()) {
  assert.deepEqual(r.p, old[i].p);
  assert.equal(r.action, old[i].action);
  assert.equal(r.strike, old[i].strike);
  if (!r.action.startsWith("slash")) continue;
  assert(r.wrist < 1.08);
  if (r.strike <= 0 && current[i - 1].strike > 0) strikes.push(r.action);
}
assert.deepEqual(strikes, ["slash1", "slash2", "slash3", "slash4"]);
for (const [i, action] of strikes.entries()) {
  const rows = current.filter((r) => r.action === action);
  const previous = old.filter((r) => r.action === action);
  const now = rows.find((r) => r.strike <= 0);
  const then = previous.find((r) => r.strike <= 0);
  const lead = i === 1 ? 0 : 1;
  const support = rows.map((r) => Math.min(height(r, 0), height(r, 1)));
  const peak = Math.max(...rows.map((r) => height(r, lead)));
  const delta = (f) => [f(then), f(now)].map((x) => +x.toFixed(4));
  console.log(action, {
    time: now.age,
    ankleGap: delta(gap),
    pelvisHeight: delta((r) => r.pelvis[1]),
    advance: delta((r) => -r.pelvis[2]),
    chestPitch: delta((r) => -r.chest[0]),
    bladeReach: delta((r) => -r.blade[2]),
    lift: peak,
    supportRange: [Math.min(...support), Math.max(...support)],
  });
  assert(now.feet[lead][2] < now.feet[1 - lead][2]);
  assert(gap(now) > 2 * gap(then) && gap(now) < 0.89);
  assert(now.pelvis[2] < -0.16 && now.pelvis[1] < then.pelvis[1] - 0.045);
  assert(now.chest[0] < then.chest[0] - 0.05);
  assert(now.blade[2] < -1.55 && Math.abs(now.blade[0]) < 0.3);
  assert(peak > 0.14 && peak < 0.28);
  assert(support.every((h) => h > -0.003 && h < 0.005));
  assert([0, 1].every((foot) => Math.abs(height(now, foot)) < 0.005));
}
console.log(
  "PASS 156 matching physics ticks, planted contacts and four ordered cuts",
);
