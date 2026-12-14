// Private upstream geometry only ever transits the child-process pipe. stdout is
// an asset-free receipt. This is a Rapier narrow-phase bench, not a running mill.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import R from "@dimforge/rapier3d-compat/rapier.es.js";

const archive = process.argv[2];
assert(archive, "pass the private pinned V01-B zip");
const source = spawnSync(
  "python3",
  ["-B", "tools/v01b_mill.py", archive, "--bench"],
  { encoding: "utf8", maxBuffer: 4 * 1024 * 1024 },
);
assert.equal(source.status, 0, source.stderr);
const report = JSON.parse(source.stdout);
const pkg = JSON.parse(
  readFileSync(
    new URL(
      "../node_modules/@dimforge/rapier3d-compat/package.json",
      import.meta.url,
    ),
  ),
);
const V = ([x, y, z]) => ({ x, y, z });
const Q = { x: 0, y: 0, z: 0, w: 1 };
const X = (a) => ({ x: Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) });
const Z = (a) => ({ x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) });
const at = (a, b, s) => a.map((x, i) => x + (b[i] - x) * s);
const cube = (b) => ({
  shape: new R.Cuboid(...b.max.map((x, i) => (x - b.min[i]) / 2)),
  center: V(at(b.min, b.max, 0.5)),
});
const test = (lhs, p, rot, rhs) =>
  lhs.intersectsShape(p, rot, rhs.shape, rhs.center, Q);
function collar(center, inradius, count, clear) {
  // Temporary solid sectors; a hollow annulus has no invisible blocking plug.
  // Compress the inner circumference for the undersized bore negative.
  const pieces = [];
  const inner = (clear ? inradius : 0.086) / Math.cos(Math.PI / count);
  const outer = 0.15 / Math.cos(Math.PI / count);
  for (let j = 0; j < count; j++) {
    const a = (j * 2 * Math.PI) / count,
      b = ((j + 1) * 2 * Math.PI) / count;
    const points = [];
    for (const x of [-0.1, 0.1])
      for (const t of [a, b])
        for (const r of [inner, outer])
          points.push(x, r * Math.cos(t), r * Math.sin(t));
    pieces.push({
      shape: new R.ConvexPolyhedron(new Float32Array(points)),
      center: V(center),
    });
  }
  return pieces;
}
await R.init();
const angles = 720,
  summaries = [];
for (const p of report.variants) {
  const wb = p.privateBench;
  const wheel = new R.TriMesh(
    new Float32Array(wb.wheelPoints),
    new Uint32Array(wb.wheelIndices),
  );
  const center = V(p.wheel.center),
    before = cube(wb.original),
    after = cube(wb.candidate),
    lip = cube(wb.falsePositiveLip),
    oldPile = cube(wb.originalWoodpile),
    movedPile = cube(wb.relocatedWoodpile);
  const hits = {
    original: 0,
    corrected: 0,
    nominalRadiusLip: 0,
    oldWoodpile: 0,
    movedWoodpile: 0,
  };
  for (let a = 0; a < angles; a++) {
    const q = X((a * 2 * Math.PI) / angles);
    hits.original += test(wheel, center, q, before);
    hits.corrected += test(wheel, center, q, after);
    hits.nominalRadiusLip += test(wheel, center, q, lip);
    hits.oldWoodpile += test(wheel, center, q, oldPile);
    hits.movedWoodpile += test(wheel, center, q, movedPile);
  }
  assert.equal(hits.original, angles, "negative: original pier");
  assert.equal(hits.corrected, 0, "corrected candidate still collides");
  assert(
    hits.nominalRadiusLip > 0,
    "negative: author radius misses actual paddles",
  );
  assert(
    hits.oldWoodpile > 0 && hits.movedWoodpile === 0,
    "LOD0 woodpile needs real relocation",
  );
  const {
    shaft: s,
    bearingCenters,
    wallPortBoxes,
    boreClearRadiusM,
  } = p.candidate;
  const spool = new R.Cylinder(s.lengthM / 2, s.radiusM);
  const axis = Z(-Math.PI / 2),
    loc = V(at(s.start, s.end, 0.5));
  const sealed = test(spool, loc, axis, cube(wb.originalWall));
  const split = wallPortBoxes.filter((b) =>
    test(spool, loc, axis, cube(b)),
  ).length;
  assert(sealed && split === 0, "wall must have an actual opening");
  const bore = [];
  for (const bp of bearingCenters) {
    const pass = collar(bp, boreClearRadiusM, 16, true).filter((c) =>
      test(spool, loc, axis, c),
    );
    const fail = collar(bp, boreClearRadiusM, 16, false).filter((c) =>
      test(spool, loc, axis, c),
    );
    assert(
      !pass.length && fail.length > 0,
      "real bore must enclose shaft, not collide",
    );
    // Translation of only the pier without making the shaft span is not a valid fix.
    const stockStart = s.end[0] - s.stockLengthM;
    const realReach = s.start[0] < bp[0] - 0.1 && s.end[0] > bp[0] + 0.1;
    assert(realReach, "positive shaft span");
    bore.push({
      realReach,
      stockReach: stockStart < bp[0] - 0.1,
      hitsClear: pass.length,
      hitsTight: fail.length,
    });
  }
  assert(
    !bore[0].stockReach && bore[1].stockReach,
    "negative: stock axle only reaches inner seat",
  );
  summaries.push({
    asset: p.asset,
    actualSourceTriangles: wb.wheelIndices.length / 3,
    hits,
    sealedWallShaftHit: sealed,
    splitWallShaftContacts: split,
    bore,
  });
}
console.log(
  JSON.stringify(
    {
      schema: "windstars.v01b.rapier-static-wheel/1",
      evidence:
        "Rapier WASM shape intersections; mesh from the pinned ZIP; no dynamic response, game host or W11",
      rapier: pkg.version,
      angleSamplesPerVariant: angles,
      stepDeg: 360 / angles,
      variants: summaries,
      admission: "HOLD",
      game: "NOT RUN",
      android: "NOT RUN",
    },
    null,
    2,
  ),
);
