// One-way C4 telemetry | Node shadow. No imports from the physics host,
// browser, force dispatcher or player save tree. No writable return channel.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { join } from "node:path";
import {
  sha,
  intake,
  configSHA,
  controller,
  createObserver,
  forecast,
  adapt,
} from "./m01ab-r1.mjs";
const out = process.env.M01AB_RESULTS;
const replay = process.argv.includes("--replay");
const baseline = JSON.parse(readFileSync("checks/m01ab/c4-initial.json"));
const captureSHA = sha(readFileSync("tests/m01ab-c4-capture.mjs"));
const scenario = ["drive", "emergency", "rail-loss"];
const read = (name) => JSON.parse(readFileSync(join(out, name + ".json")));
async function* stream() {
  if (!replay) {
    for await (const line of createInterface({ input: process.stdin }))
      yield JSON.parse(line);
  } else {
    const { runs, environment } = read("capture");
    for (const name of scenario) {
      yield { name, rows: read(name) };
      yield { name, receipt: runs[name] };
    }
    yield { environment };
  }
}
const runs = {},
  bind = {};
let environment;
function consume(name, r) {
  const state = (bind[name] ??= {
    observer: createObserver(),
    rows: [],
    samples: [],
    cost: [],
  });
  const previous = state.rows.at(-1);
  assert.equal(r.tick, state.rows.length);
  if (previous) {
    assert.equal(r.s, previous.s1);
    assert.equal(r.v, previous.v1);
    assert.deepEqual(r.preImpulse, previous.impulse);
  }
  const start = performance.now();
  const x = adapt(r);
  // The reference A2 integration is undefined without real support.
  // Never predict phantom rail reactions after a rail/contact disappears.
  if (x.contactOK && x.valid) state.observer.observe(x.sample);
  state.cost.push(performance.now() - start);
  state.rows.push(r);
  state.samples.push(x);
}
function probe({ feedback: f, authority: a, request: r }, next, lost) {
  const stops = {};
  const step = (pair, key, code) => {
    const loop = controller();
    loop.step(f, a, r);
    const result = loop.step(...pair);
    assert.equal(result.fault, code, key);
    assert(
      result.command.driveForceN === 0 && result.command.brakeForceN > 0,
      key,
    );
    stops[key] = result.fault;
  };
  const fb = next.sample.feedback,
    auth = next.sample.authority;
  step([null, auth, r], "missingFeedback", "INVALID_INPUT");
  step([f, a, r], "duplicateFeedback", "STALE_FEEDBACK");
  step([fb, a, r], "expiredGrant", "AUTHORITY_EXPIRED");
  step(
    [fb, { ...auth, tractionPermitted: false }, r],
    "revokedGrant",
    "AUTHORITY_REVOKED",
  );
  step(
    [fb, { ...auth, revision: a.revision }, r],
    "sameRevisionContentChange",
    "AUTHORITY_CONFLICT",
  );
  const loss = controller().step(lost.feedback, lost.authority, lost.request);
  assert.equal(loss.fault, "CONTACT_LOST");
  assert.equal(loss.command.driveForceN, 0);
  // Diagnostic mismatch only: a braking request versus continued measured
  // motion replay. The real steering and brakes are not sabotaged.
  const ctrl = controller();
  let answer;
  for (const x of bind.drive.samples.slice(f.tick, f.tick + 44)) {
    answer = ctrl.step(x.sample.feedback, x.sample.authority, {
      ...r,
      throttle: 0,
      brake: 1,
    });
    if (answer.fault) break;
  }
  assert.equal(answer.fault, "BRAKE_INEFFECTIVE");
  assert.equal(answer.command.driveForceN, 0);
  stops.mismatchedBrakeRequest = answer.fault;
  return { copiedFeedbackOnly: stops, realLossCandidate: loss.fault };
}
function braking(rows, first, kind) {
  const idx = rows.findIndex(first);
  assert(idx >= 0);
  const start = rows[idx],
    stop = rows
      .slice(idx)
      .find((x) => x.rest >= 12 && x.speed <= 0.001 && x.omega <= 0.001);
  assert(stop && stop.tick - start.tick >= 12);
  const actualM = Math.abs(stop.s1 - start.s),
    pred = forecast(start.v, kind);
  const applied = rows.slice(idx, stop.tick + 1);
  const resumeTicks = applied.filter(
    (r) => r.forceX * Math.sign(start.v) > 1,
  ).length;
  assert.equal(resumeTicks, 0);
  return {
    from: start.tick,
    at: stop.tick,
    v0: start.v,
    actualM,
    ...pred,
    a2ErrorM: pred.a2M - actualM,
    b2ErrorM: pred.b2M - actualM,
  };
}
function summary(name, receipt) {
  const { observer, rows, samples, cost } = bind[name];
  assert.equal(receipt.rows, rows.length);
  assert.equal(receipt.traceSHA, sha(JSON.stringify(rows) + "\n"));
  assert(receipt.worldAndStorageUnchanged);
  const report = observer.report();
  assert(report.every((p) => p.predictionExceptions === 0));
  const a2 = report[0];
  assert(
    a2.compared > 0 &&
      [a2.vRmse, a2.vMaxError, a2.sMaxError].every(Number.isFinite),
  );
  assert(
    rows.every(
      (x) =>
        !x.unintended &&
        Math.abs(x.cameraM) <= 0.016 &&
        x.s1 >= 2.5 &&
        x.s1 <= 7.55,
    ),
  );
  if (name !== "rail-loss")
    assert(
      rows.every(
        (r, i) =>
          samples[i].contactOK &&
          r.support === 4 &&
          r.impulse.every((z) => z > 0),
      ),
    );
  const unrated = rows.filter(
    (r, i) =>
      r.mode === "signed-measured-power" &&
      r.forceX * r.grant.direction > 1 &&
      !samples[i].grantOK,
  );
  const byVelocity = rows.filter((r) => Math.abs(r.v) > 0.2);
  const peak = (xs, key) => Math.max(...xs.map(key));
  const min = (xs, key) => Math.min(...xs.map(key));
  const p95 = (xs) => xs.sort((a, b) => a - b)[Math.floor(xs.length * 0.95)];
  const diagnostic = {
    ...receipt,
    minImpulseNs: min(rows, (r) => Math.min(...r.impulse)),
    vxRange: [min(rows, (r) => r.v), peak(rows, (r) => r.v)],
    bodyForceN: [min(rows, (r) => r.forceX), peak(rows, (r) => r.forceX)],
    peakGrantM: peak(rows, (r) => r.grant?.moveGrantM ?? 0),
    invalidOrLatchedAck: samples.filter((x) => !x.valid).length,
    missingSupport: samples.filter((x) => !x.contactOK).length,
    unsupportedOrUnverifiedPowerTicks: unrated.map((x) => x.tick),
    calls: {
      rapierSteps: rows.reduce((n, r) => n + r.steps, 0),
      chassisForceWrites: rows.reduce((n, r) => n + r.forceCalls, 0),
    },
    hostP95ms: p95(rows.map((x) => x.stepMs)),
    shadowNodeP95ms: p95(cost),
    a2: {
      compared: a2.compared,
      vRmseMps: a2.vRmse,
      vMaxErrorMps: a2.vMaxError,
      sMaxErrorM: a2.sMaxError,
    },
    b2: {
      stopEnvelopeObservations: report[1].steps,
      actualMotorOverModelCapacity: samples.filter(
        (x) =>
          Math.abs(x.sample.actuator.driveForceN) >
            Math.abs(x.capacity.tractionN) + 0.01 && x.grantOK,
      ).length,
      actualBrakeOverModelCapacity: samples.filter(
        (x) =>
          x.sample.actuator.brakeForceN > x.capacity.brakeCapacityN + 0.01 &&
          x.contactOK,
      ).length,
    },
  };
  assert(byVelocity.length > 0);
  if (name === "drive") {
    assert(
      Math.abs(receipt.farM - 7.5) <= 0.05 &&
        Math.abs(receipt.homeM - 2.55) <= 0.05,
    );
    assert.equal(rows.at(-1).role, "walk");
    assert(rows.at(-1).kcc && rows.at(-1).ground && !rows.at(-1).sensor);
    assert.equal(rows.filter((r) => r.phase === "transition").length, 1);
    assert(diagnostic.vxRange[0] < -1 && diagnostic.vxRange[1] > 1);
    assert(
      rows.some(
        (x) =>
          x.mode === "manual-measured-progressive" &&
          x.engagement > 0 &&
          x.engagement < 1 &&
          x.v > 0.2,
      ),
    );
    assert(
      rows.some((x) => x.mode === "unpowered-coast" && x.v > 0.2 && x.v1 < x.v),
    );
    assert.equal(unrated.length, 0);
    diagnostic.progressive = braking(
      rows,
      (r) => r.serviceRequested && r.v > 0.2,
      "service",
    );
    // Only uninterrupted final braking intervals, not station approaches
    // interspersed with pulse power, may be compared to full service stops.
    for (const [phase, key] of [
      ["outbound", "forward"],
      ["returning", "reverse"],
    ]) {
      const lastPower = rows.findLastIndex(
        (r) =>
          r.phase === phase &&
          r.mode === "signed-measured-power" &&
          r.forceX * r.grant.direction > 1,
      );
      assert(lastPower >= 0);
      diagnostic[key] = braking(
        rows,
        (r) =>
          r.tick > lastPower &&
          r.phase === phase &&
          Math.abs(r.v) > 0.2 &&
          r.forceX * r.v < 0,
        "service",
      );
    }
  } else if (name === "emergency") {
    diagnostic.stop = braking(rows, (r) => r.emergency, "emergency");
    assert.equal(unrated.length, 0);
  } else {
    const i = receipt.missing.tick,
      first = rows[i],
      x = samples[i];
    assert(
      x.sample.feedback.wheelsInContact === 2 &&
        !x.grantOK &&
        x.capacity.tractionN === 0,
    );
    assert(first.preImpulse.every((v) => v > 0) && first.support === 2);
    diagnostic.firstLoss = {
      tick: i,
      priorImpulses: first.preImpulse,
      verifiedRails: first.connected,
      postImpulses: first.impulse,
      hostForceX: first.forceX,
      hostMode: first.mode,
      b2TractionN: x.capacity.tractionN,
      firstEmergencyTick: rows.find((r) => r.emergency)?.tick,
    };
    assert.equal(rows[i + 1].mode, "bypass-emergency");
    assert(
      rows.slice(i + 1).every((x) => x.emergency && x.forceX * x.v <= 0.0001),
    );
  }
  return diagnostic;
}
for await (const msg of stream()) {
  if (msg.environment) {
    environment = msg.environment;
    continue;
  }
  assert.equal(msg.name, scenario[Object.keys(runs).length]);
  if (msg.rows) for (const row of msg.rows) consume(msg.name, row);
  else runs[msg.name] = summary(msg.name, msg.receipt);
}
assert.equal(environment.host, baseline.environment.host);
assert.equal(environment.captureSHA, captureSHA);
assert.deepEqual(Object.keys(runs), scenario);
const { rows, samples } = bind.drive;
const idx = rows.findIndex(
  (r, i) => r.v > 0.5 && r.forceX > 100 && samples[i].grantOK,
);
assert(idx > 0 && samples[idx + 1].grantOK);
const row = rows[idx];
const lost = bind["rail-loss"].samples[runs["rail-loss"].missing.tick].sample;
const negatives = probe(samples[idx].sample, samples[idx + 1], lost);
negatives.rejectedMechanicalOrStaleCopies = [];
for (const delta of [
  { gear: [false, false] },
  { power: [true, false] },
  { brake: [false, true] },
  { accepted: 2 },
  { grant: { ...row.grant, tick: row.tick - 1 } },
  { preImpulse: [0, ...row.preImpulse.slice(1)] },
]) {
  const trial = adapt({ ...row, ...delta });
  assert(!trial.grantOK && trial.capacity.tractionN === 0);
  negatives.rejectedMechanicalOrStaleCopies.push(Object.keys(delta)[0]);
}
const report = {
  mode: "SHADOW_ONLY",
  source: baseline.source,
  environment,
  configSHA,
  intake,
  observerSHA: sha(readFileSync(new URL(import.meta.url))),
  adapterSHA: sha(readFileSync("tests/m01ab-r1.mjs")),
  observation: replay
    ? "offline replay of private C4 traces"
    : "one-way batches during C4 drive / no browser return channel",
  runs,
  negatives,
  status:
    "HOLD: stale support on C4 rail loss, candidate not an actuator; no route-horizon lease",
  notRun: [
    "real brake impairment / missing telemetry / lease withdrawal / power loss",
    "physical hill hold",
    "A2/B2 actuator integration",
    "Android",
    "release/save migration",
  ],
};
console.log(JSON.stringify(report, null, 2));
