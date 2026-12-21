// Same 60 Hz simulation and camera for both runs. RMS of the second
// position difference measures changes in the per-tick displacement vector.
// Include both heading and speed changes, not just the length of the arc.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const [before, after] = process.argv
  .slice(2)
  .map((path) => JSON.parse(readFileSync(path, "utf8")));
assert.equal(before.length, 156);
assert.equal(after.length, before.length);

function variation(rows, key, start, end) {
  let sum = 0;
  for (let i = start; i <= end; i++) {
    const a = rows[i - 1][key].flat();
    const b = rows[i][key].flat();
    const c = rows[i + 1][key].flat();
    for (let j = 0; j < a.length; j++) sum += (a[j] - 2 * b[j] + c[j]) ** 2;
  }
  return Math.sqrt(sum / (end - start + 1));
}
function compare(key, start, end) {
  const old = variation(before, key, start, end);
  const value = variation(after, key, start, end);
  console.log(key, start, end, { old, value, reduction: 1 - value / old });
  assert(value < old * 0.85, key + " at ticks " + start + "-" + end);
}
const links = [],
  contacts = [];
for (const [i, row] of after.entries()) {
  assert.equal(row.action, before[i].action);
  assert.equal(row.strike, before[i].strike);
  assert.deepEqual(row.p, before[i].p);
  if (!row.action.startsWith("slash")) continue;
  if (
    before[i - 1].action.startsWith("slash") &&
    before[i - 1].action !== row.action
  )
    links.push(i);
  if (row.strike <= 0 && before[i - 1].strike > 0) {
    const gap = (r) => Math.abs(r.feet[0][2] - r.feet[1][2]);
    assert(Math.abs(gap(row) - gap(before[i])) < 0.005);
    assert(Math.abs(row.pelvis[2] - before[i].pelvis[2]) < 0.005);
    assert(row.blade[2] < -1.65);
    contacts.push(i);
  }
}
assert.deepEqual(links, [29, 54, 81]);
assert.deepEqual(contacts, [19, 42, 69, 106]);
compare("blade", 5, 12);
for (const i of links) {
  for (const key of ["blade", "pelvis", "feet"]) compare(key, i - 3, i + 3);
}
compare("blade", links.at(-1), contacts.at(-1));
compare("blade", contacts.at(-1) + 9, 140);
console.log(
  "PASS 156 matching ticks, retained lunges, smoother links and recovery",
);
