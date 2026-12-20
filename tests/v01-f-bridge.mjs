import { loadForge } from "../tools/forge-loader.mjs";
import { createHash } from "node:crypto";
import fs from "node:fs";
import assert from "node:assert/strict";
export const out = process.env.V01_OUTPUT || ".studio-build/f/bridge";
fs.mkdirSync(out, { recursive: true });
export const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
export const sha = (o) =>
  createHash("sha256").update(JSON.stringify(o)).digest("hex");
export const save = (p, x) =>
  fs.writeFileSync(out + "/" + p + ".json", JSON.stringify(x, null, 2) + "\n");
export const roads = read(
  process.env.V01_ROADS || ".studio-build/f/roads/project.json",
);
export const way = read("studio/examples/creekwind-bridge.json");
export const base = read(
  process.env.V01_B24 || ".studio-build/production-probe/districts.json",
);
export const project = structuredClone(roads);
project.areas[0].ways.push(way);
const { compile, assertReady } = await loadForge();
const r = compile(project);
export const [d] = assertReady(r);
const old = structuredClone(d);
const w = old.ways.pop();
const baseline =
  "f236ca4a67662e64a5057cbcf65d262c5f536817cc6501b1ecb51dbb3f6b2cb0";
assert.equal(
  sha(base),
  "928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080",
);
assert.equal(w.id, way.id);
assert.equal(sha([old]), baseline);
export const start = [339, r.results[0].terrain.y(339, 84), 84, "L0"];
export const cfg = {
  id: "windstars-underground-review",
  districts: [...base, d],
  start,
  weather: 0,
  hour: 10.5,
};
if (import.meta.main) {
  const { checkBankSpan, inspectSeats } = await loadForge(
    "/studio/forge/bank-clearance.ts",
  );
  const { bankTimber, spanAxes } = await loadForge(
    "/src/cartography/bank-span.ts",
  );
  const t = r.results[0].terrain,
    channel = project.areas[0].exterior.channel;
  const metrics = checkBankSpan(w, t, channel, []);
  const data = bankTimber(w, t.y),
    { length } = spanAxes(w);
  assert.equal(sha(assertReady(compile(structuredClone(project)))), sha([d]));
  assert.equal(sha(assertReady(compile(roads))), baseline);
  const report = {
    kind: "F03 DEV static geometry. Not a physical trial.",
    status: "HOLD",
    b24: sha(base),
    roads: baseline,
    project: sha(project),
    districts: sha([d]),
    way: sha(w),
    sameSeed: true,
    unchangedWithoutSpan: true,
    metrics,
    length,
    findings: r.findings,
    negative: [],
    parts: {},
  };
  for (const p of data.parts)
    report.parts[p.role] = (report.parts[p.role] || 0) + 1;
  for (const [name, target, edit] of [
    ["over allowed span", "SPAN_BAY", (w) => (w.support = 12)],
    [
      "pier in floodway",
      "SPAN_FLOODWAY",
      (w) => (w.nodes[1] = [347.6, 18.12, 77.8, "L0"]),
    ],
    ["bent beam", "SPAN_AXIS", (w) => (w.nodes[1][0] += 0.24)],
    ["lifted landing", "SPAN_LANDING", (w) => (w.nodes[0][1] += 0.18)],
    [
      "low chord",
      "SPAN_HEAD",
      (w) => {
        w.nodes[1][1] -= 0.65;
        w.nodes[2][1] -= 0.65;
      },
    ],
    [
      "wrong side",
      "SPAN_WRONG_SIDE",
      (w) => w.nodes.forEach((n) => (n[2] += 19)),
    ],
    ["invalid profile", "parse", (w) => (w.profile = "bank-truss-v2")],
    ["wrong material", "parse", (w) => (w.kind = "dirt")],
    ["draped proxy", "parse", (w) => (w.drape = true)],
    ["no tributary", "parse", (_, a) => delete a.exterior.s4],
    [
      "out of order",
      "parse",
      (w) => w.nodes.splice(1, 2, w.nodes[2], w.nodes[1]),
    ],
    ["zero axis", "parse", (w) => (w.nodes[3] = w.nodes[0])],
  ]) {
    const test = structuredClone(project),
      a = test.areas[0];
    edit(a.ways.at(-1), a);
    let codes = [];
    try {
      const q = compile(test);
      codes = q.findings.filter((f) => f.level === "error").map((f) => f.code);
    } catch (e) {
      if (target !== "parse") throw e;
      codes = ["parse", String(e.message).slice(0, 100)];
    }
    console.log(name, codes);
    assert.ok(codes.includes(target), name);
    report.negative.push({ name, target, codes });
  }
  assert.equal(metrics.seats.count, 72);
  assert.equal(metrics.seats.missed.length, 0);
  assert.ok(metrics.seats.maxGap <= 0.002);
  for (const type of ["sill", "foot", "pier", "crosshead", "stringer"]) {
    const broken = structuredClone(data);
    const p = broken.parts.find((p) => p.role === type);
    for (let i = p.first; i < p.last; i++) broken.indices[i] = 0;
    const probe = inspectSeats(w, t, broken);
    assert.ok(
      probe.missed.some((s) => s.role === type),
      type,
    );
    report.negative.push({
      name: "remove indexed " + type,
      probesMissed: probe.missed.length,
    });
  }
  const lifted = structuredClone(data);
  const pier = lifted.parts.find((p) => p.role === "pier");
  for (const index of new Set(lifted.indices.slice(pier.first, pier.last)))
    lifted.positions[3 * index + 1] += 0.047;
  const probe = inspectSeats(w, t, lifted);
  assert.ok(Math.abs(probe.maxGap - 0.047) < 1e-6);
  report.negative.push({ name: "lift visible pier", gap: probe.maxGap });
  report.status = "PASS geometry only";
  save("project", project);
  save("geometry", report);
  console.log(report.districts, report.metrics);
}
