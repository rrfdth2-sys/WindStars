// Analytic preflight. Exercise the shared shell builder headlessly for the
// exact approved study and perturbed seeds/presets. s6-contact verifies that
// the full game's live buffers agree, not just this construction exercise.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { loadForge } from "../tools/forge-loader.mjs";
import { digest } from "../tools/forge.mjs";
const { shapeRock } = await loadForge("/src/cartography/karst.ts");
const { cellAt, cells, openJoin } = await loadForge(
  "/src/cartography/cells.ts",
);
const { strata } = await loadForge("/studio/forge/geology.ts");
export function modelTrial(d, plan = d.caveStudy) {
  const shape = shapeRock(plan, d.features);
  for (const c of cells.values()) {
    const bed = shape.own(c),
      tie = shape.tieback(c);
    if (!bed && !tie) continue;
    const { x, z, floor } = c;
    const corners = [
      [x, z],
      [x, z + 1],
      [x + 1, z + 1],
      [x + 1, z],
    ];
    const bottom = corners.map(([u, v]) => [u, floor(u, v), v]);
    const top = bed
      ? shape.surface(c, corners, bottom)
      : bottom.map(([u, y, v]) => [u, y + c.height, v]);
    if (tie) {
      shape.patch(bottom, tie, 0, 1.07);
      shape.patch([...top].reverse(), tie, 2, 0.9);
    }
    const dir = [
      [-1, 0],
      [0, 1],
      [1, 0],
      [0, -1],
    ];
    for (const [i, [dx, dz]] of dir.entries()) {
      const n = cellAt(x + dx, z + dz),
        j = (i + 1) % 4;
      if (n) {
        if (bed && shape.own(n))
          for (const k of [i, j])
            assert.deepEqual(
              shape.roof(n, ...corners[k]),
              top[k],
              "roof corner mismatch",
            );
        continue;
      }
      if (openJoin(c, dx)) continue;
      if (bed) shape.wall(c, bottom[i], bottom[j], dx, dz);
      else shape.patch([bottom[i], bottom[j], top[j], top[i]], tie, 1, 0.91);
    }
  }
  const data = shape.finish();
  return data;
}
const sha = (x) => createHash("sha256").update(x).digest("hex");
export function signatures(data) {
  return {
    positions: sha(new Float32Array(data.pos)),
    indices: sha(new Uint32Array(data.indices)),
    colors: sha(new Float32Array(data.colors)),
    strata: sha(new Float32Array(data.traits)),
    sources: digest([data.gems, data.droplets]),
  };
}
function check(data) {
  const { stats: s, pos: p, indices: ix } = data;
  assert(
    s.cells <= 1400 &&
      s.minSpan >= 3 &&
      s.maxSpan - s.minSpan > 1.5 &&
      s.facets > 0 &&
      s.facets <= 74000,
  );
  assert(
    s.lowpoint >= 2.8 &&
      s.stalactites <= 195 &&
      s.geodes <= 64 &&
      s.skerries <= 236 &&
      data.droplets.length <= 18,
  );
  assert.equal(s.braces, 5);
  assert.equal(s.sidings, 1);
  assert.equal(s.lamps, 6);
  for (const array of [p, ix, data.traits, data.colors])
    assert(array.every(Number.isFinite));
  assert(
    p.length / 3 === data.colors.length / 3 &&
      p.length / 3 === data.traits.length / 2,
  );
  assert(ix.every((j) => Number.isInteger(j) && j >= 0 && j < p.length / 3));
  let tiny = 0,
    minArea = Infinity;
  const fp = new Float32Array(p);
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [ix[i], ix[i + 1], ix[i + 2]].map((n) => n * 3);
    const [x, y, z] = [0, 1, 2].map((n) => fp[b + n] - fp[a + n]);
    const [u, v, w] = [0, 1, 2].map((n) => fp[c + n] - fp[a + n]);
    const area = Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) / 2;
    if (area < 1e-11) tiny++;
    minArea = Math.min(minArea, area);
  }
  assert.equal(tiny, 0, "zero-area float32 triangle");
  return minArea;
}
if (import.meta.main) {
  const districts = JSON.parse(readFileSync(process.argv[2]));
  const d = districts.find((o) => o.caveStudy);
  const original = digest(d);
  const one = modelTrial(d);
  const minimum = check(one);
  const key = signatures(one);
  console.log(
    "Sample",
    digest(districts),
    JSON.stringify(one.stats),
    "minArea",
    minimum,
    "drips",
    one.droplets.length,
    "sha",
    JSON.stringify(key),
  );
  assert.deepEqual(signatures(modelTrial(d)), key);
  const changed = modelTrial(d, { ...d.caveStudy, seed: d.caveStudy.seed + 1 });
  assert.notEqual(signatures(changed).positions, key.positions);
  check(changed);
  const alternate = new Set();
  for (const preset of Object.keys(strata)) {
    const p = structuredClone(d.caveStudy);
    const { label, ...config } = strata[preset];
    p.beds = p.beds.map(({ target }) => ({ target, preset, ...config }));
    const shape = modelTrial(d, p),
      minimum = check(shape);
    const sig = signatures(shape).positions;
    alternate.add(sig);
    console.log(
      preset,
      sig,
      "facets",
      shape.stats.facets,
      "low",
      shape.stats.lowpoint,
      "minArea",
      minimum,
    );
  }
  assert.equal(alternate.size, 4);
  assert.equal(digest(d), original);
  console.log(
    "PASS shared deterministic shell; varied seed; all four presets; matching shared corners, bounded and nondegenerate float32 facets.",
  );
}
