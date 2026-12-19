// Recheck captures without booting a renderer. Compare corresponding steps,
// not an arbitrary time offset in the two takes.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const dir = process.argv[2] || "checks/c03-tail";
const read = (file) => readFileSync(dir + "/" + file, "utf8").trim();
const frames = read("logs/take-after.txt");
assert.equal(frames.split("\n").length, 120);
assert.equal(frames, read("logs/take-before.txt"));
console.log("PASS 120 matching frame IDs, movement states and Z coordinates");
function strideError(label) {
  const data = JSON.parse(read(label + "/samples.json"));
  const walk = data.walk;
  assert.equal(walk.length, 112);
  const distances = walk.slice(0, 48).map((row, i) => {
    const offset = (r) => Math.abs(r.phase - row.phase);
    const next = walk
      .slice(i + 50, i + 69)
      .sort((a, b) => offset(a) - offset(b))[0];
    assert(offset(next) < 0.02);
    return Math.hypot(...row.tip.map((x, k) => x - next.tip[k]));
  });
  const mean = distances.reduce((a, b) => a + b, 0) / distances.length;
  console.log(
    label,
    "mean sampled tip distance at matching stride phase (m)",
    mean,
  );
  return mean;
}
const before = strideError("before"),
  after = strideError("after");
assert(after < before && after < 0.08);
console.log("PASS stride tracking");
