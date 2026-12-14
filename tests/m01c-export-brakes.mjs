// Make compact, lossless *selected columns* of each actual brake window.
// The full tracks remain hash-pinned by the associated machine receipt.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const folder = process.argv[2];
const read = (p) => readFileSync(join(folder, p));
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const run = JSON.parse(read("receipt.json"));
const rig = readFileSync("tests/m01m-three-shaft-fixture.mjs");
assert.equal(hash(rig), run.sha["tests/m01m-three-shaft-fixture.mjs"]);
const emit = (x) => process.stdout.write(JSON.stringify(x) + "\n");
emit({
  schema: "windstars.m01c.gauge-braking.v1",
  clockHz: 60,
  host: run.pin.host,
  fixtureSHA: hash(rig),
  evidence:
    "Real Chromium/Rapier; each row sampled after the named step; x increases outbound. net is a request, not measured acceleration.",
  columns: [
    "tick",
    "sAfterM",
    "vxBeforeMps",
    "vxAfterMps",
    "requestedNetMps2",
    "deltaXM",
    "T0Ns",
    "T1Ns",
    "T2Ns",
    "T3Ns",
  ],
});
const used = new Set();
for (const sample of run.hazardChecks) {
  const { direction, tick, atMps, atM, hitM } = sample.hit;
  const id =
    "gauge-" +
    (direction === 1 ? "forward" : "reverse") +
    "-" +
    (atMps > 2.4 ? "cap" : "fast");
  assert(!used.has(id));
  used.add(id);
  const bytes = read(id + ".json");
  assert.equal(hash(bytes), sample.rawSHA);
  const all = JSON.parse(bytes),
    start = all.findIndex((r) => r.tick === tick);
  assert(start > 0);
  const stop = all.findIndex(
    (r, i) => i >= start && Math.abs(r.vxAfter) <= 0.001,
  );
  const series = all.slice(start, stop + 12);
  assert.equal(series.length, sample.brake.ticksToStill + 11);
  assert.equal(all[start - 1].s, atM);
  const deceleration = [];
  // Offline diagnosis only. Reconstruct the existing limit to check causality;
  // this code never enters the game, simulation loop or authorization path.
  const model = {
    positiveLimitSteps: 0,
    negativeLimitSteps: 0,
    maxResidualMps2: 0,
  };
  const lines = series.map((r, i) => {
    assert.equal(r.tick, tick + i);
    assert.equal(r.mode, "bypass-emergency");
    assert(
      r.emergency &&
        !r.movingPower &&
        r.support === 4 &&
        r.mass === 280 &&
        r.impulses.every((q) => q > 0),
    );
    if (i) assert.equal(r.vxBefore, series[i - 1].vxAfter);
    if (Math.abs(r.vxAfter) > 0.01) {
      deceleration.push((Math.abs(r.vxBefore) - Math.abs(r.vxAfter)) * 60);
      const vx = r.vxBefore,
        m = r.mass;
      const drag =
        Math.sign(vx) *
        Math.min(Math.abs(vx) * m * 60, 108 + 34 * Math.abs(vx));
      const demand = r.net * m + drag;
      const bounded = Math.max(-900, Math.min(640, demand));
      if (demand > 640) model.positiveLimitSteps++;
      if (demand < -900) model.negativeLimitSteps++;
      const residual = Math.abs((r.vxAfter - vx) * 60 - (bounded - drag) / m);
      model.maxResidualMps2 = Math.max(model.maxResidualMps2, residual);
    }
    return [r.tick, r.s, r.vxBefore, r.vxAfter, r.net, r.delta, ...r.impulses];
  });
  assert(model.maxResidualMps2 < 0.0001);
  assert.equal(Math.min(...deceleration), sample.brake.minMps2);
  assert.equal(
    deceleration.filter((x) => x < 2.8).length,
    sample.brake.below2p8,
  );
  assert(series.slice(-12).every((r) => r.v <= 0.001));
  assert(
    Math.abs((series.at(-1).s - atM) * direction - sample.travelAfterTriggerM) <
      0.000001,
  );
  assert(
    Math.abs(hitM - sample.travelAfterTriggerM - sample.finalClearanceM) <
      0.002,
  );
  emit({
    id,
    rawSHA: sample.rawSHA,
    fromM: atM,
    direction,
    speedMps: atMps,
    hitM,
    travelM: sample.travelAfterTriggerM,
    finalClearanceM: sample.finalClearanceM,
    brake: sample.brake,
    offlineLimitReconstruction: model,
    rows: series.length,
  });
  for (const r of lines) emit(r);
}
assert.equal(used.size, 4);
