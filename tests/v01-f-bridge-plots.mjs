// F03 coordination only: test the actual generated timber triangle extent
// against E's pre-audited plot envelopes. Not a rendered building test.
import assert from "node:assert/strict";
import { loadForge } from "../tools/forge-loader.mjs";
import { project, d, sha, read, save } from "./v01-f-bridge.mjs";
const { localXZ, assessSeat } = await loadForge(
  "/studio/forge/exterior-siting.ts",
);
const { bankTimber, spanAxes } = await loadForge(
  "/src/cartography/bank-span.ts",
);
const { compile } = await loadForge();
const { terrain } = compile(project).results[0],
  w = d.ways.at(-1);
const { ix, iz } = spanAxes(w),
  v = new Float32Array(bankTimber(w, terrain.y).positions);
const wood = [];
for (let i = 0; i < v.length; i += 3) wood.push([v[i], v[i + 2]]);
const plan = read("studio/examples/creekwind-layout.json"),
  before = read("checks/v01-f/e/layout.json");
// Largest separation along the world, bridge and plot axes is a lower bound
// on Euclidean clearance. Include the furthest cap/toe extents and all piers.
function separate(points, yaw = 0, margin = 0) {
  const a = (yaw * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a);
  return Math.max(
    ...[
      [1, 0],
      [0, 1],
      [ix, iz],
      [-iz, ix],
      [c, -s],
      [s, c],
    ].map(([ux, uz]) => {
      const dot = ([x, z]) => ux * x + uz * z,
        A = wood.map(dot),
        B = points.map(dot);
      return (
        Math.max(
          Math.min(...A) - Math.max(...B),
          Math.min(...B) - Math.max(...A),
        ) - margin
      );
    }),
  );
}
const receipts = [];
for (const lot of plan.plots) {
  const old = before.plots.find((p) => p.id === lot.id),
    shape = plan.envelopes[lot.model];
  assert.equal(old.yaw, lot.yaw);
  assert.equal(old.model, lot.model);
  assert.deepEqual(lot.center, [old.x, old.z]);
  const seat = assessSeat(terrain, lot, shape),
    to = localXZ(lot.center, lot.yaw);
  assert(seat.fit && Math.abs(seat.anchorY - old.anchorY) < 0.00001);
  const box = [-1, 1].flatMap((u) =>
    [-1, 1].map((h) => to(u * shape.visibleX, h * shape.visibleZ)),
  );
  const outline = separate(box, lot.yaw),
    approach = separate([seat.foot, old.laneXZ], lot.yaw, 2.25);
  assert(
    outline > 0.6 && approach > 0.6,
    lot.id + " cannot share this envelope",
  );
  receipts.push({ id: lot.id, anchorY: seat.anchorY, outline, approach });
}
assert.equal(receipts.length, 5);
const bad = separate(
  w.points.slice(0, 1).map(([x, , z]) => [x, z]),
  0,
  2.25,
);
assert(bad < 0);
save("clearance", {
  status: "PASS static separation only",
  districts: sha([d]),
  source: sha(plan),
  entryRadius: 2.25,
  negativeLanding: bad,
  plots: receipts,
  buildings: "NOT RUN",
});
console.log(receipts);
