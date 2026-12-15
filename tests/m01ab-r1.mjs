// Read-only intake. No archived source, executable or vendor asset belongs in public/.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, realpathSync } from "node:fs";
import { join, sep } from "node:path";
import { pathToFileURL } from "node:url";
export const sha = (b) => createHash("sha256").update(b).digest("hex");
const folder = realpathSync(process.env.M01AB_UNIFIED);
const vendor = "vendor/WindStars_M01_B2_Longitudinal_Dynamics";
function check(root, digest, n) {
  const list = readFileSync(join(root, "SHA256SUMS"));
  assert.equal(
    sha(list),
    digest,
    "different private manifest: review rather than auto accepting",
  );
  const seen = new Set();
  for (const line of list.toString().trim().split("\n")) {
    const [, pin, name] = /^([0-9a-f]{64})  \.\/(.*)$/.exec(line);
    const path = realpathSync(join(root, name));
    assert(path.startsWith(root + sep) && !seen.has(path));
    assert.equal(sha(readFileSync(path)), pin, name);
    seen.add(path);
  }
  assert.equal(seen.size, n);
  return { sha256: digest, entries: seen.size };
}
const file = (path) => readFileSync(join(folder, path));
const archive = sha(readFileSync(process.env.M01AB_COMPLETE));
assert.equal(
  archive,
  "5e7989fd25a09b4cb1d05abf1ca3bef063cdee763086f2ca261c95612cf35484",
);
const zip = sha(readFileSync(folder + ".zip"));
assert.equal(
  zip,
  "5977bc0384ec94c34262e49cf65d2f9bcf84ea0abfd96a57b4af9a9ac37bd92c",
);
function reused(filename, n) {
  const raw = file("evidence/unified/" + filename);
  for (const value of ["tests " + n, "pass " + n, "fail 0", "skipped 0"])
    assert(
      raw
        .toString()
        .split("\n")
        .includes("# " + value),
    );
  return {
    passed: n,
    total: n,
    logSHA: sha(raw),
    scope: "prior independent test log only",
  };
}
export const intake = {
  archive,
  zip,
  unified: check(
    folder,
    "aa829498a2d70342656e5f89088de5ae3efc8a75804ed6bb03d2698dbd482f16",
    109,
  ),
  vendor: check(
    join(folder, vendor),
    "b003e464f92d1cde7ab6f5adcee8b088558caa6f86b347f1dacfff1d60058bad",
    33,
  ),
  a2: reused("test-final.log", 116),
  b2: reused("b2-test-final.log", 55),
};
assert.equal(file("evidence/unified/tsc.log").toString().trim(), "exit=0");
const source = (name) => import(pathToFileURL(join(folder, name)));
const { ShadowRunner, a2Predictor } = await source("physics/shadow.ts");
const { b2Config, b2StopPredictor } = await source("physics/b2-comparison.ts");
const { predictStop, budget } = await source(vendor + "/dist/model.js");
const { HostControlLoop } = await source("physics/host-loop.ts");
const { massProperties } = await source("physics/config.ts");
const { stoppingDistance } = await source("physics/longitudinal.ts");
// C4 fixed 220 + 60 kg. B2 requires a lumped 280 kg base, no second payload.
// No rolling inertia: chassis rotation locked, massless treads. No C4 ratchet.
const c = JSON.parse(file("config/vehicles/dot-cart-280.candidate.json"));
Object.assign(c.body, {
  tareMassKg: 280,
  maxPayloadKg: 0,
  length: 2.4,
  width: 1.24,
  height: 1.163,
});
Object.assign(c.wheel, {
  radius: 0.16,
  wheelbase: 1.56,
  count: 4,
  gauge: 1.06,
  inertiaKgM2: 0,
});
Object.assign(c.drive, {
  maxSpeed: 2.5,
  maxReverseSpeed: 2.5,
  maxAccel: 1.5,
  maxTractionN: 640,
  serviceBrakeN: 280 * 2.6,
  emergencyBrakeN: 280 * 3.2,
  serviceDecel: 2.6,
  antiRollback: false,
  antiRollbackCapacityN: 0,
});
c.control.stopSpeed = 0.001;
c.resistance.rollingCoefficient = 108 / (280 * c.gravity);
const m = massProperties(c, 0),
  b = b2Config(c, 0);
assert(
  m.mass === 280 &&
    m.effectiveMass === 280 &&
    b.baseKg + b.additionalPayloadKg === 280,
);
export const configSHA = sha(JSON.stringify(c));
export const createObserver = () =>
  new ShadowRunner([a2Predictor(c, 0), b2StopPredictor(c, 0)]);
export const controller = () => new HostControlLoop(c, 0);
export const forecast = (v, kind) => ({
  a2M: stoppingDistance(c, m, v, 0, kind),
  b2M: predictStop(b, v, 0, kind).distanceM,
});
const detent = (seats, index) =>
  seats?.[index] === true && seats[1 - index] === false;
export function adapt(r) {
  const { tick, v, s, grant: g } = r;
  assert(
    Number.isSafeInteger(tick) &&
      tick >= 0 &&
      r.mass === 280 &&
      r.steps === 1 &&
      r.forceCalls === 1,
  );
  assert(
    [v, s, r.s1, r.v1, r.forceX, r.net, r.speed, r.omega].every(
      Number.isFinite,
    ) && Math.abs(r.dt - 1 / 60) < 1e-8,
  );
  assert(
    r.preImpulse.length === 4 &&
      r.connected.length === 2 &&
      r.preImpulse.every((n) => Number.isFinite(n) && n >= 0),
  );
  // Tread order is rear -Z/+Z, front -Z/+Z in the pinned fixture. Never
  // let an old manifold imply support when its real rail has vanished.
  const impulses = r.preImpulse.map((n, i) =>
    r.connected[i % 2] === true ? n : 0,
  );
  const supported = impulses.filter((n) => n > 0).length,
    contactOK = supported === 4;
  const normalN = impulses.reduce((a, n) => a + n, 0) / r.dt;
  const valid =
    g?.tick === tick &&
    [1, -1].includes(g.direction) &&
    g.turnout === "main" &&
    Number.isFinite(g.moveGrantM) &&
    g.moveGrantM >= 0 &&
    Number.isFinite(g.targetSpeedMps) &&
    g.targetSpeedMps >= 0 &&
    g.targetSpeedMps <= 2.5;
  const dir = valid ? g.direction : 0;
  const interlock =
    contactOK &&
    valid &&
    detent(r.gear, dir === 1 ? 0 : 1) &&
    detent(r.brake, 0) &&
    detent(r.power, 1) &&
    r.accepted >= 3 &&
    !r.emergency &&
    !r.fault &&
    !r.unintended &&
    r.role === "driving";
  const grantOK =
    interlock &&
    g.stopReason === null &&
    g.moveGrantM > 0 &&
    g.targetSpeedMps > 0;
  // This is only a projection of A-v3's observed single-tick displacement.
  // Never enlarge it into a route lease or allow the candidate to drive.
  const ds = valid ? g.direction * g.moveGrantM : 0;
  const authority = {
    revision: valid ? g.tick + 1 : 0,
    minS: Math.max(2.5, s + Math.min(0, ds)),
    maxS: Math.min(7.55, s + Math.max(0, ds)),
    tractionPermitted: grantOK,
    validUntilTick: valid ? g.tick : -1,
  };
  const feedback = {
    tick,
    dt: 1 / 60,
    s,
    v,
    sinGrade: 0,
    wheelsInContact: supported,
    wheelCount: 4,
  };
  // Reconstruct the motor component from the observed net force and exact
  // fixture drag. Positive/negative capacities are NOT symmetric in C4.
  const drag =
    Math.sign(v) * Math.min(Math.abs(v) * 280 * 60, 108 + 34 * Math.abs(v));
  const motor = Math.max(-900, Math.min(640, 280 * r.net + drag));
  assert(
    Math.abs(r.forceX - (motor - drag)) < 0.0001,
    "C4 force contract changed",
  );
  const braking =
    motor * v < 0 &&
    r.forceX * v < 0 &&
    r.mode !== "unpowered-coast" &&
    !(r.mode === "signed-measured-power" && dir * motor > 0);
  const driveForceN =
    !braking && r.mode === "signed-measured-power" ? motor : 0;
  const brakeForceN = braking ? Math.abs(motor) : 0;
  const actuator = {
    driveForceN,
    brakeForceN,
    allowedDirection: 0,
    driveFraction: Math.abs(driveForceN) / (driveForceN < 0 ? 900 : 640),
    brakeFraction: brakeForceN / 900,
  };
  const request = {
    mode: "MANUAL",
    throttle: r.mode === "signed-measured-power" ? 1 : 0,
    brake: r.serviceRequested ? 1 : 0,
    reverser: detent(r.gear, 0) ? "F" : detent(r.gear, 1) ? "R" : "N",
  };
  // The B2 budget sees real pre-step impulses, not a fabricated mg. No
  // force dispatch: both candidate commands terminate as comparison data.
  const effort = {
    gear: dir,
    throttle: grantOK ? 1 : 0,
    brake: r.emergency ? "emergency" : braking ? "service" : "none",
    brakeFraction: braking || r.emergency ? 1 : 0,
    antiRollback: false,
    supported: contactOK,
  };
  const capacity = budget(b, v, 0, effort, normalN);
  return {
    sample: {
      feedback,
      authority,
      request,
      actuator,
      primaryState: r.emergency
        ? "PROTECT"
        : r.mode === "signed-measured-power"
          ? "DRIVE"
          : "HOLD",
    },
    grantOK,
    valid,
    contactOK,
    normalN,
    capacity,
    interlock,
  };
}
