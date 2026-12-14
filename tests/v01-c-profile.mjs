// Retain the original failed centreline, or resample a fresh A build from both inputs.
// B24's exact triangle interpolation is used. No fallback/extrapolation into gaps.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { loadForge } from "../tools/forge-loader.mjs";

const { waters } = await loadForge("/src/cartography/water/map.ts");
const { sample } = await loadForge("/src/cartography/region.ts");
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const [recipe, generated] = process.argv.slice(2);
assert.equal(
  !!recipe,
  !!generated,
  "Supply both Forge recipe and compiled districts",
);
function measure() {
  const design = readFileSync(recipe),
    raw = readFileSync(generated);
  const area = JSON.parse(design).areas.find((a) => a.exterior?.channel);
  const field = JSON.parse(raw).find((d) => d.id === area.id).field;
  const channel = area.exterior.channel;
  const samples = channel.points.slice(1).map(([x, , z], i) => {
    const [a, , b] = channel.points[i],
      n = Math.ceil(Math.hypot(x - a, z - b) * 4);
    return Array.from({ length: n + 1 }, (_, j) => {
      const t = j / n;
      const y = sample(field, a + (x - a) * t, b + (z - b) * t, () => NaN);
      assert.ok(Number.isFinite(y), "missing bed sample");
      return +y.toFixed(9);
    });
  });
  return {
    design_sha256: sha(design),
    district_sha256: sha(raw),
    channel,
    samples,
  };
}
const data = recipe
  ? measure()
  : JSON.parse(readFileSync("checks/v01-c/first-profile.json"));
const { points, sections, flowTo } = data.channel;
const segments = points.slice(1).map(([x, y, z], i) => {
  const [a, b, e] = points[i],
    l = Math.hypot(x - a, z - e),
    N = Math.ceil(l * 4),
    line = data.samples[i];
  assert.equal(line.length, N + 1);
  let up = 0,
    maxRise = 0,
    minWet = Infinity,
    maxError = 0;
  for (const [j, h] of line.entries()) {
    assert.ok(Number.isFinite(h));
    const t = j / N,
      design = sections[i].bedY + (sections[i + 1].bedY - sections[i].bedY) * t;
    if (j && h - line[j - 1] > 0.001) {
      up++;
      maxRise = Math.max(maxRise, h - line[j - 1]);
    }
    minWet = Math.min(minWet, b + (y - b) * t - h);
    maxError = Math.max(maxError, Math.abs(h - design));
  }
  assert.ok(y <= b);
  return {
    segment: i + 1,
    intervals: N,
    length_m: l,
    upOver1mm: up,
    maxRise_m: maxRise,
    minDepth_m: minWet,
    maxBedError_m: maxError,
    measuredStart_m: line[0],
    measuredEnd_m: line.at(-1),
  };
});
const [x, y, z] = points.at(-1),
  [a, , b] = points.at(-2);
const old = waters.sample({ x, y, z });
assert.ok(old && old.body.id === flowTo && old.body.kind === "river");
const [px, py, pz] = old.body.points[0];
const port = {
  target: flowTo,
  pointGap_m: Math.hypot(x - px, z - pz, y - py),
  surfaceGap_m: Math.abs(old.surfaceY - y),
  bedGap_m: Math.abs(old.bedY - segments.at(-1).measuredEnd_m),
  downstreamCos:
    ((x - a) * old.current.x + (z - b) * old.current.z) /
    Math.hypot(x - a, z - b) /
    Math.hypot(old.current.x, old.current.z),
};
const faults = [];
if (
  port.pointGap_m > 1e-6 ||
  port.surfaceGap_m > 1e-6 ||
  port.bedGap_m > 0.01 ||
  port.downstreamCos <= 0
)
  faults.push("port");
if (segments.some((s) => s.upOver1mm > 0 || s.maxBedError_m > 0.01))
  faults.push("bed");
if (segments.some((s) => s.minDepth_m <= 0.009)) faults.push("dry");
if (!recipe)
  assert.deepEqual(
    faults,
    ["port", "bed"],
    "negative fixture must remain a rejection",
  );
const result = {
  test: "tests/v01-c-profile.mjs",
  design_sha256: data.design_sha256,
  district_sha256: data.district_sha256,
  mode: recipe ? "Forge field survey" : "archived rejected survey",
  result: faults.length ? "HOLD" : "PASS",
  points: 1 + segments.reduce((a, s) => a + s.intervals, 0),
  segments,
  port,
  faults,
  scope:
    "Geometric centreline only. 1mm sampling tolerance, 10mm vertical budget, wet >9mm. No player, rendering or dynamic coupling.",
};
console.log(
  JSON.stringify(
    result,
    (_, v) => (typeof v === "number" ? +v.toFixed(9) : v),
    2,
  ),
);
if (recipe && faults.length) process.exitCode = 1;
