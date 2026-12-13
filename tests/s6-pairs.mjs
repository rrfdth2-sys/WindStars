// Compare the actual game's captures, independently of observation order.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const dir = process.argv[2] || "v03-shots/s6";
const data = (k, f) => readFileSync(dir + "/" + k + "/" + f);
const sha = (x) => createHash("sha256").update(x).digest("hex");
const a = data("original", "cameras.json"),
  b = data("final", "cameras.json");
assert.equal(
  sha(a),
  sha(b),
  "views changed: repeat full run in the fixed order",
);
assert.equal(sha(a), sha(readFileSync("checks/s6/G6-original.json")));
const rows = JSON.parse(a);
assert.equal(rows.length, 11);
for (const shot of rows) {
  assert.deepEqual(shot.dimensions, [1280, 720]);
  const sums = [];
  for (const version of ["original", "final"]) {
    const image = data(version, shot.name + ".png");
    assert.equal(image.subarray(1, 4).toString(), "PNG");
    assert.deepEqual(
      [image.readUInt32BE(16), image.readUInt32BE(20)],
      shot.dimensions,
    );
    const hash = sha(image);
    if (version === "original")
      assert(readFileSync("checks/s6/G6-photos.sha256", "utf8").includes(hash));
    sums.push(hash);
  }
  assert.notEqual(sums[0], sums[1], "missing visual change " + shot.name);
  console.log(shot.name, sums.join(" → "));
}
console.log(
  "PASS",
  rows.length,
  "identical actor, pose, lens, target, quality and output size; original and new camera metadata SHA",
  sha(a),
);
