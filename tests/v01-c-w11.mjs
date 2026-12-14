// Isolated private W11 candidate + V01-A's archived upper cross-sections.
// The old river, storage curve and player are never fed data from this trial.
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import assert from "node:assert/strict";
import { loadForge } from "../tools/forge-loader.mjs";
const dir = process.env.W11_DIST;
if (!dir)
  throw Error(
    "NOT RUN: W11_DIST must locate the authorized Snapshot V2 candidate",
  );
const sha = createHash("sha256");
for (const f of readdirSync(dir)
  .filter((f) => f.endsWith(".js"))
  .sort())
  sha
    .update(f)
    .update("\0")
    .update(readFileSync(join(dir, f)))
    .update("\0");
const digest = sha.digest("hex");
assert.equal(
  digest,
  "98cf6e97553d814eaaaefb0ad75436e6bde567b79d23b6a2f264e7e3ace7dff3",
  "unreviewed W11 build",
);
const w = await import(pathToFileURL(join(dir, "index.js")));
const { readHydroReach } = await loadForge("/studio/forge/hydro-preview.ts");
const { channel, design_sha256 } = JSON.parse(
  readFileSync("checks/v01-c/first-profile.json"),
);
const { points, sections } = channel;
const length = (i) =>
  Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][2] - points[i][2]);
const n = 0.05,
  sourceFlow = 2;
const designFlux = sections
  .slice(0, -1)
  .map((s, i) =>
    w.discharge(
      s,
      points[i][1] - s.bedY,
      s.bedY - sections[i + 1].bedY,
      length(i),
      n,
    ),
  );
// Use the four sections upstream of the failed tail only. An isolated outfall
// records the discharged volume, not a claim that the old map received it.
const count = 4;
const doc = {
  sources: [{ id: "inlet", elevation_m: sections[0].bedY }],
  flows: { inlet: sourceFlow },
  points: Array.from({ length: count }, (_, i) => ({
    kind: i + 1 === count ? "outfall" : "junction",
    id: "node-" + (i + 1),
    elevation_m: sections[i + 1].bedY,
  })),
  crossSections: Object.fromEntries(
    sections
      .slice(0, count + 1)
      .map(({ bottomWidth_m, sideSlope, bankfullDepth_m }, i) => [
        "cs-" + i,
        { bottomWidth_m, sideSlope, bankfullDepth_m, manningN: n },
      ]),
  ),
  lakes: [],
  structures: [],
  channels: Array.from({ length: count }, (_, i) => ({
    id: "segment-" + (i + 1),
    from: i ? "node-" + i : "inlet",
    to: "node-" + (i + 1),
    section: "cs-" + i,
    sectionDown: "cs-" + (i + 1),
    cells: 4,
    length_m: length(i),
    bedUp_m: sections[i].bedY,
    bedDown_m: sections[i + 1].bedY,
  })),
};
const { network, issues } = w.compileWorkshop(doc);
assert.ok(network, JSON.stringify(issues));
const flat = structuredClone(doc);
flat.channels[0].bedDown_m = flat.channels[0].bedUp_m;
const blocked = w.compileWorkshop(flat);
assert.equal(blocked.network, null);
assert.ok(blocked.issues.some((x) => x.code === "E_SLOPE"));
const options = { fixedStep_s: 0.25, maxSubsteps: 4 };
const sim = new w.HydroSim(network, options);
const lower = doc.channels.at(-1).id;
const reader = {
  sampleReach: sim.sampleReach.bind(sim),
  linkState: sim.linkState.bind(sim),
  area: w.area,
};
const read = (i, t) => readHydroReach(reader, doc.channels[i].id, t);
const wheel = {
  id: "lab-shaft",
  linkId: lower,
  netHead_m: 1,
  efficiency: 0.6,
  ratedFlow_m3s: 2,
};
assert.equal(w.turbinePower(wheel, sim.linkState(lower).flow_m3s), 0);
let discharge = 0,
  maxResidual = 0,
  steps = 0;
function advance(n) {
  for (let k = 0; k < n; k++) {
    const status = sim.advance(options.fixedStep_s);
    assert.equal(status.dropped_s, 0);
    assert.equal(status.steps, 1);
    steps++;
    const out = sim.linkState(lower).flow_m3s;
    assert.ok(Number.isFinite(out) && out >= 0);
    discharge += out * options.fixedStep_s;
    const ledger = sim.ledger();
    maxResidual = Math.max(maxResidual, Math.abs(ledger.residual_m3));
    assert.ok(
      Math.abs(discharge - ledger.externalOut_m3) < 1e-8,
      "receiver mismatch",
    );
    assert.equal(ledger.overtop_m3, 0);
  }
}
advance(480);
const snap = JSON.parse(JSON.stringify(sim.snapshot()));
assert.equal(snap.version, "w11-snapshot/2");
advance(480);
const final = sim.snapshot(),
  ledger = sim.ledger(),
  beforeRead = JSON.stringify(final);
const observation = doc.channels.map((c, i) => {
  const q = read(i, 0.5);
  assert.equal(q.mode, "w11-shadow");
  assert.ok(q.area_m2 > 0 && q.meanVelocity_ms > 0);
  const link = sim.linkState(c.id);
  return {
    id: c.id,
    length_m: c.length_m,
    bedGrade: (c.bedUp_m - c.bedDown_m) / c.length_m,
    outletFroude: link.froude,
    midpoint: q,
    staticMidpointMinusDynamic_m:
      (points[i][1] + points[i + 1][1]) / 2 - q.surfaceElevation_m,
  };
});
assert.equal(
  JSON.stringify(sim.snapshot()),
  beforeRead,
  "observer mutated solver",
);
assert.ok(maxResidual < 1e-8);
assert.ok(ledger.externalOut_m3 > 0 && ledger.stored_m3 > 0);
assert.ok(Math.abs(ledger.externalIn_m3 - sourceFlow * sim.time_s) < 1e-8);
const endFlow = sim.linkState(lower).flow_m3s;
assert.ok(Math.abs(endFlow - sourceFlow) < 1e-5);
assert.ok(w.turbinePower(wheel, endFlow) > 0);
const replay = new w.HydroSim(network, options);
replay.restore(snap);
for (let i = 0; i < 480; i++) replay.advance(options.fixedStep_s);
assert.deepEqual(replay.snapshot(), final);
const changed = structuredClone(network);
changed.links[0].section.bottomWidth_m += 0.1;
const other = new w.HydroSim(changed, options);
const prior = other.snapshot();
assert.throws(() => other.restore(snap), /配置/);
assert.deepEqual(other.snapshot(), prior);
console.log(
  JSON.stringify(
    {
      test: "tests/v01-c-w11.mjs",
      design_sha256,
      w11BuildSha256: digest,
      mode: "Node, genuine W11 candidate, first four generated cross-sections only; synthetic input and outlet",
      assumptions: {
        sourceFlow_m3s: sourceFlow,
        manningN: n,
        cellsPerReach: 4,
        ...options,
        calibrated: false,
      },
      result: "PASS isolated transfer and conservation",
      steps,
      time_s: sim.time_s,
      maxResidual_m3: maxResidual,
      ledger,
      outfall_m3: discharge,
      outletFlow_m3s: endFlow,
      issues: issues.map((q) => q.code),
      replay: "exact same-config restore + 480 steps",
      negative: "changed width rejected before mutation; flat reach rejected",
      reader: "detached, no model mutation",
      observation,
      uniformFlowAtProposedDepth_m3s: designFlux,
      dynamicCoupling:
        "HOLD: proposed levels do not represent a single steady discharge. No backwater or hydraulic jump model.",
      host: "NOT RUN: no S4 injection, no old river transfer, no mechanical wheel or Android.",
    },
    null,
    2,
  ),
);
