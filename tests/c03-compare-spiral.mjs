// Compare the R16 and R17 drop.json captures from c03-spiral.mjs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const [before, after] = process.argv
  .slice(2)
  .map((path) => JSON.parse(readFileSync(path, "utf8")));
const dive = after.filter((r) => r[1] === "plunge");
const first = dive.find((r) => r[12]);
assert(first && first[14] && first[13] === 1);
const contact = first[0],
  land = after.find((r) => r[1] === "plungeLand")[0];
const oldLand = before.find((r) => r[1] === "plungeLand")[0];
const pull = after.find((r) => r[0] > land && r[6] + r[2] > 0.01)[0];
assert.deepEqual(
  before.slice(0, contact).map((r) => r.slice(0, 4)),
  after.slice(0, contact).map((r) => r.slice(0, 4)),
);
assert.equal(after[dive[0][0] - 1][1], "glide");
const inverted = dive.filter((r) => r[4] === 1 && !r[12]);
assert(inverted.length >= 45);
for (const r of inverted)
  assert(r[7] - r[6] > 1.06 && r[8] - r[6] > 1.3 && r[9] - r[8] > 1);
assert(first[4] === 1 && first[5] === 3 && first[15] > 2 && first[16] > 2);
assert(Math.abs(first[6] + first[2]) < 0.003);
assert(land - contact >= 10 && pull - land >= 8);
assert(after.every((r) => r[13] === (r[0] < contact ? 0 : 1)));
const pinned = after.slice(contact, pull);
const drift = Math.max(
  ...pinned.map((r) => Math.hypot(first[17] - r[17], first[18] - r[18])),
);
assert(
  drift < 0.004 && pinned.every((r) => r[19] < 0.6 && r[2] + r[6] <= 0.011),
);
assert(
  after
    .slice(contact, land)
    .every((r) => r[14] && r[15] > -0.01 && r[16] > -0.01),
);
assert(after.slice(pull).every((r) => r[2] + r[6] >= -0.005));
assert.equal(after.at(-1)[1], "idle");
console.log(
  "PASS blade first, pin, boot contact, withdrawal, one hit",
  JSON.stringify({
    oldLand,
    contact,
    land,
    pull,
    secondsToFeet: (land - contact) / 60,
    turns: first[5],
    maxDepth: -Math.min(...pinned.map((r) => r[6] + r[2])),
    drift,
    bootsAtImpact: first.slice(15, 17),
    minTipToHead: Math.min(...inverted.map((r) => r[8] - r[6])),
  }),
);
