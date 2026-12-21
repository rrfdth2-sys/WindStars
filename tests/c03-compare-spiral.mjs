// Compare the two drop.json captures from c03-spiral.mjs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const [before, after] = process.argv
  .slice(2)
  .map((path) => JSON.parse(readFileSync(path, "utf8")));
assert.equal(before.length, after.length);
assert.deepEqual(
  before.map((row) => row.slice(0, 4)),
  after.map((row) => row.slice(0, 4)),
);
const dive = after.filter((r) => r[1] === "plunge");
const inverted = dive.filter((r) => r[4] === 1);
assert.equal(after[dive[0][0] - 1][1], "glide");
assert(inverted.length >= 45);
for (const row of inverted) {
  const [, , , , , , tip, grip, head, boot] = row;
  assert(grip - tip > 1.06 && head - tip > 1.3 && boot - head > 1);
}
for (const row of dive) assert(row[2] + row[6] > 0);
assert.equal(dive.at(-1)[4], 0);
assert.equal(dive.at(-1)[5], 3);
assert.equal(after[dive.at(-1)[0] + 1][1], "plungeLand");
assert.equal(after.at(-1)[1], "idle");
console.log(
  "PASS unchanged physics, inversion, blade leading, recovery",
  JSON.stringify({
    samples: after.length,
    startHeight: after[dive[0][0] - 1][2],
    start: dive[0][0],
    invertedFrames: inverted.length,
    turns: dive.at(-1)[5],
    minTipToHead: Math.min(...inverted.map((r) => r[8] - r[6])),
    impact: dive.at(-1)[0] + 1,
    speedBeforeContact: -dive.at(-1)[3],
  }),
);
