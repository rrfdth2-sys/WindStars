import { loadForge } from "../tools/forge-loader.mjs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import fs from "node:fs";
const read = (path) => JSON.parse(fs.readFileSync(path, "utf8"));
const digest = (o) =>
  createHash("sha256").update(JSON.stringify(o)).digest("hex");
const q = read("studio/examples/creekwind-boundary.json"),
  jade = read("studio/examples/jade-valley.json");
const { compiler, assertReady } = await loadForge();
const { height } = await loadForge("/src/land.ts");
const {
  areaM2,
  insideWorld,
  insideRing,
  oldWorld,
  allowedStep,
  LEGACY_EDGE,
  RENDER_EDGE,
} = await loadForge("/src/cartography/exterior.ts");
const { sample } = await loadForge("/src/cartography/region.ts");
const build = (p) => {
  const a = compiler()(p);
  return assertReady(a);
};
const seed = structuredClone(q);
seed.areas[0].seed = 2032450071;
const second = structuredClone(seed),
  s = second.areas[0];
s.exterior.relief.amplitudeM = 0.85;
s.exterior.relief.ridgeHeightM = 10.8;
s.exterior.relief.levelY = 18.15;
s.exterior.ring[8] = [370, 45];
s.exterior.ring[12] = [356, 121];
s.exterior.ring[14] = [309, 147];
const original = build(q),
  [d] = original,
  changed = build(second);
assert.equal(digest(original), digest(build(q)));
assert.notEqual(digest(original), digest(build(seed)));
assert.notEqual(digest(original), digest(changed));
const report = {
  stage: "V01-A Forge 2 / exterior 1, static only",
  units:
    "XZ and height in m. Areas are geometric world masks, not measured walkable area.",
  old: {
    bounds: [-LEGACY_EDGE, -LEGACY_EDGE, LEGACY_EDGE, LEGACY_EDGE],
    areaM2: (2 * LEGACY_EDGE) ** 2,
    renderedApron: RENDER_EDGE,
  },
  first: digest(original),
  newSeedOnly: digest(build(seed)),
  second: digest(changed),
  cases: [],
  negative: [],
};
const compile = compiler(),
  together = { ...q, areas: [...jade.areas, ...q.areas] };
const a = compile(together),
  b = compile(together),
  c = compile({ ...together, areas: [...jade.areas, ...second.areas] });
assertReady(a);
assertReady(b);
assertReady(c);
assert.deepEqual(a.rebuilt, ["jade-valley", "creekwind"]);
assert.deepEqual(b.rebuilt, []);
assert.deepEqual(c.rebuilt, ["creekwind"]);
assert.strictEqual(a.results[0], b.results[0]);
assert.strictEqual(b.results[0], c.results[0]);
assert.equal(digest(a.districts[1]), digest(original[0]));
report.cache = { first: a.rebuilt, same: b.rebuilt, change: c.rebuilt };
for (const district of [d, changed[0]]) {
  const { field, exterior: e } = district;
  const [x0, z0, x1, z1] = field.bounds,
    r = e.ring;
  const area = areaM2(r),
    box = (x1 - x0) * (z1 - z0);
  const beyond = [];
  for (let j = 0; j < r.length; j++) {
    const [x, z] = r[j],
      [X, Z] = r[(j + 1) % r.length];
    if (x > RENDER_EDGE) beyond.push([x, z]);
    if (x > RENDER_EDGE !== X > RENDER_EDGE)
      beyond.push([RENDER_EDGE, z + ((Z - z) * (RENDER_EDGE - x)) / (X - x)]);
  }
  const fresh = areaM2(beyond),
    h = (x, z) => sample(field, x, z, height);
  assert(area > 17000 && area < 19500 && fresh > 16000 && area / box < 0.9);
  let masked = 0,
    inside = 0,
    gutter = 0,
    fails = 0,
    edgeError = 0,
    firstRowError = 0,
    wrongInside = 0;
  for (let z = z0; z <= z1; z++)
    for (let x = x0; x <= x1; x++) {
      const index = (z - z0) * (x1 - x0 + 1) + x - x0;
      if (insideRing(r, x, z)) {
        inside++;
        if (!Number.isFinite(field.heights[index])) fails++;
        if (x === LEGACY_EDGE)
          edgeError = Math.max(edgeError, Math.abs(h(x, z) - height(x, z)));
        if (x === LEGACY_EDGE + 1)
          firstRowError = Math.max(
            firstRowError,
            Math.abs(h(x, z) - height(x, z)),
          );
      } else {
        masked++;
        if (field.heights[index] !== null) gutter++;
        if (!oldWorld(x, z) && insideWorld(x, z, [e])) wrongInside++;
      }
    }
  assert(
    masked > 3000 &&
      fails === 0 &&
      wrongInside === 0 &&
      edgeError <= 0.00050001 &&
      firstRowError <= 0.00050001,
  );
  let landings = 0;
  for (let i = 0; i < r.length - 1; i++) {
    const [x, z] = r[i],
      [X, Z] = r[i + 1];
    const mx = (x + X) / 2,
      mz = (z + Z) / 2,
      k = Math.hypot(Z - z, X - x);
    const u = ((Z - z) * 0.12) / k,
      v = ((x - X) * 0.12) / k;
    const [dx, dz] = allowedStep(mx - u, mz - v, 2 * u, 2 * v, [e]);
    assert(insideWorld(mx - u + dx, mz - v + dz, [e]));
    assert(Math.hypot(dx - 2 * u, dz - 2 * v) > 1e-6);
    landings++;
  }
  assert.deepEqual(allowedStep(247.97, 132, 0.074, 0, [e]), [0.074, 0]);
  assert(allowedStep(247.97, 132, 0.074, 0, [])[0] < 0.031);
  report.cases.push({
    id: district.id,
    ringPosts: r.length,
    storage: field.bounds,
    areaM2: area,
    worldAreaM2: report.old.areaM2 + area,
    beyondRenderedApronM2: fresh,
    reclaimedApronM2: area - fresh,
    polygonBoxRatio: area / box,
    inside,
    masked,
    gutterSamplesNotPlayable: gutter,
    missingHeights: fails,
    spuriousMovement: wrongInside,
    protectedEdges: landings,
    gridMaxSeamQuantization: edgeError,
    gridMaxFirstRowQuantization: firstRowError,
  });
}
const west = structuredClone(q),
  w = west.areas[0];
w.id = "windward-test";
w.bounds = [-380, -20, -248, 152];
w.start = [-252, Math.round(height(-252, 132) * 1000) / 1000, 132, "L0"];
delete w.exterior.channel;
for (const key of ["ring", "seam"])
  w.exterior[key] = w.exterior[key].map(([x, z]) => [-x, z]);
const [wd] = build(west);
assert(
  insideWorld(-315, 94, [wd.exterior]) && !insideWorld(315, 94, [wd.exterior]),
);
report.reflection = {
  direction: "west, dry, compiler and mask only",
  id: wd.id,
  sha: digest(wd),
  game: "NOT RUN",
};
function reject(name, edit) {
  const p = structuredClone(q),
    a = p.areas[0],
    e = a.exterior;
  edit(e, a, p, e.channel);
  let error;
  try {
    build(p);
  } catch (ex) {
    error = ex.message;
  }
  assert(error, name + " should reject");
  report.negative.push([name, error.slice(0, 150)]);
}
reject("next schema", (e) => (e.version = 2));
reject("unrecognised field", (e) => (e.bypass = true));
reject("detached seam", (e) => e.seam[1][0]++);
reject("intrude old world", (e) => (e.ring[4][0] = 200));
reject(
  "apron-only fake expansion",
  (e) => (e.ring = e.ring.map(([x, z]) => [Math.min(x, 260), z])),
);
reject(
  "self intersection",
  (e) => ([e.ring[4], e.ring[8]] = [e.ring[8], e.ring[4]]),
);
reject("rectangle", (e, a) => {
  e.ring = [
    [248, -20],
    [282, -20],
    [380, -20],
    [380, 152],
    [313, 152],
    [248, 152],
  ];
  e.seam = [e.ring[0], e.ring.at(-1)];
});
reject("out-of-mask spawn", (_, a) => (a.start = [378, 10, 128, "L0"]));
reject("invalid layer", (_, a) => (a.start[3] = "L-1"));
reject("padded bounds", (_, a) => a.bounds[2]++);
reject("duplicate identity", (_, a, p) => p.areas.push(structuredClone(a)));
reject("overlap", (_, a, p) =>
  p.areas.push({ ...structuredClone(a), id: "test-district" }),
);
reject("missing mask", (_, a) => delete a.exterior);
reject("flat terrain", (e) => (e.relief.amplitudeM = 0));
reject("overextended grid", (_, a) => (a.bounds[2] = 480));
reject("upstream reversal", (_, a, p, c) => (c.points[3][1] = 14.5));
reject("disconnected mouth", (_, a, p, c) => (c.sections.at(-1).bedY = -2.56));
reject("dry section", (_, a, p, c) => (c.sections[0].bedY = 16.5));
reject("collapsed channel", (_, a, p, c) => (c.points[2] = c.points[1]));
reject("wrong section arc length", (_, a, p, c) => (c.sections[1].t = 0.3));
reject("self-connecting channel", (_, a, p, c) => (c.flowTo = c.id));
reject("section array mismatch", (_, a, p, c) => c.sections.pop());
const out = ".studio-build";
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(
  out + "/v01-a-second.json",
  JSON.stringify(second, null, 2) + "\n",
);
fs.writeFileSync(
  out + "/v01-a-boundary.json",
  JSON.stringify(report, null, 2) + "\n",
);
console.log(
  JSON.stringify({
    ok: true,
    areas: report.cases.map((c) => c.areaM2),
    negatives: report.negative.length,
    cache: report.cache,
  }),
);
