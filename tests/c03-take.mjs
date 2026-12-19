// Verify the actual capture log from tests/c06-capture.mjs, in order.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const rows = readFileSync(process.argv[2], "utf8")
  .trim()
  .split(/\r?\n/)
  .map((row) => row.split(" "));
assert.equal(rows.length, 272);
const swings = "idle slash1 slash2 slash3 slash4 idle";
let frame = 0;
for (const [camera, count, sequence] of [
  ["front", 56, swings],
  ["side", 56, swings],
  ["back", 56, swings],
  ["charge", 50, "idle charge heavy idle"],
  ["drop", 54, "idle jump air fall plungePrep plunge plungeLand idle"],
]) {
  const states = [];
  for (let i = 0; i < count; i++) {
    const [n, view, local, action, pose, , , height, wrist, hilt, tip] =
      rows[frame];
    assert.equal(Number(n), frame++);
    assert.equal(view, camera);
    assert.equal(Number(local), i);
    assert.equal(action, pose);
    const xyz = (value) => value.split(",").map(Number);
    const points = [wrist, hilt, tip].map(xyz);
    assert(points.every((p) => p.length === 3 && p.every(Number.isFinite)));
    if (action === "plunge") assert(points[2][1] < points[1][1]);
    if (action === "plungeLand") assert(Math.abs(Number(height) - 18.3) < 0.03);
    if (states.at(-1) !== action) states.push(action);
  }
  assert.equal(states.join(" "), sequence);
  console.log("PASS", camera, count, sequence);
}
