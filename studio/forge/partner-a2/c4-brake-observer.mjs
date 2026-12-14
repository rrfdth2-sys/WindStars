// Offline C4 history only. No body/engine handle, command, control grant, or simulated step.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const sha = (text) => createHash('sha256').update(text).digest('hex');
const c4 = '52602187a8b85ab29476321dade517784a1d471f';
const v3 = '343caa8f7f94ba859f5dc2da11b77b8add36565c';
const ownerBase = 'e6e901f36c60e9f785259fafe06417b4113f2365';
const traceHash = '24613530864786c6de1212ccb266c2682432f6beaece091e34b336c000951c15';
const receiptHash = '6064af0aac2f24e96d425974fc42bd03d0771f0130acdbe73404df75b7889ea3';
const ownership = Object.freeze({
  actuator: 'host/P',
  rollingResistance: 'host/P',
  contacts: 'Rapier',
  authority: 'A-v3/M',
  a2: 'none',
  observer: 'read-only',
  forceClampN: Object.freeze([-900, 640]),
});
const read = (rev, path) =>
  execFileSync('git', ['--no-replace-objects', 'cat-file', 'blob', rev + ':' + path], {
    encoding: 'utf8',
    cwd: new URL('../../../', import.meta.url),
    stdio: ['ignore', 'pipe', 'pipe'],
  });
function pin(bytes, digest, path) {
  assert.equal(sha(bytes), digest, 'unverified input: ' + path);
  return bytes;
}

// Load the original bytes from pinned commits, never the latest branch or a mutable temp file.
export function readC4() {
  const fixture = 'tests/m01m-three-shaft-fixture.mjs';
  const partner = 'studio/forge/partner-a/';
  pin(
    readFileSync(new URL('a2-host-ownership.patch', import.meta.url)),
    '8b7fdfb7c457b988b80590c2b1ef2bfc658fc4d886b85b21bb088c05295f38f9',
    'A2 ownership',
  );
  pin(
    read(v3, partner + 'm01-transit-a-braking-envelope.patch'),
    '43e0cce723f1132ea4f2e2cbea4229573c1a6c2bd0f6a3b2063d1bec6239b5bd',
    'A envelope',
  );
  pin(
    read(v3, partner + 'm01-transit-a-signed-return.patch'),
    '2094d55557a7b35527ff97f14e828b40ff26c8e3359b9e0c72ec5424276697cd',
    'A signed return',
  );
  pin(
    read(c4, 'tests/m01c-export-brakes.mjs'),
    'c72f78494b5efa5826f2927edd5aec7f82d6423019296b154278c920ec21ac86',
    'C4 exporter',
  );
  const receipt = pin(read(c4, 'checks/m01c/rider.json'), receiptHash, 'C4 receipt');
  const proofs = JSON.parse(receipt).sha;
  for (const path of [fixture, 'tests/m01c-rider.mjs', 'tests/m01c-host.mjs', 'tests/m01c-accept.mjs'])
    pin(read(c4, path), proofs[path], path);
  return {
    ownership,
    receipt,
    windows: read(c4, 'checks/m01c/gauge-windows.jsonl'),
    config: read(v3, partner + 'm01p-flat-proxy-roundtrip-a.json'),
  };
}

// Compare each measured remaining distance, not just four trigger-to-rest totals.
// Reconstruct the existing world-X actuator from requests. m*dv/dt is net impulse
// per unit time, not a motor sensor. No reaction or force is fed back to the host.
function windowStats(meta, rows, check, cart) {
  const { direction: dir, atM, atMps, tick, hitM, horizonM } = check.hit;
  const m = check.nominalMassKg,
    hz = 60;
  assert(
    m === 280 &&
      check.allSampledFourTreads === true &&
      check.brake.allBypass === true &&
      check.resume === 'STOP_LATCHED' &&
      check.hit.kind === 'AHEAD',
    'unverified load, contacts or stop latch',
  );
  const id = 'gauge-' + (dir === 1 ? 'forward' : 'reverse') + '-' + (atMps > 2.4 ? 'cap' : 'fast');
  assert(
    meta.id === id &&
      meta.rawSHA === check.rawSHA &&
      meta.direction === dir &&
      meta.fromM === atM &&
      meta.speedMps === atMps &&
      meta.hitM === hitM,
    'wrong case or trace',
  );
  assert(
    hitM <= horizonM + 0.002 &&
      Math.abs(horizonM - (0.1 + 0.1 * atMps + atMps ** 2 / (2 * cart.serviceBrake))) < 1e-12,
    'C4 sweep',
  );
  const endS = rows.at(-1)[1];
  let s = atM,
    v = atMps * dir,
    firstStill = null;
  const full = [];
  for (const [i, row] of rows.entries()) {
    assert(Array.isArray(row) && row.length === 10 && row.every(Number.isFinite), 'invalid sample');
    const [t, nextS, before, after, request, dx, ...impulses] = row;
    assert(
      t === tick + i && before === v && nextS - s === dx,
      'discontinuous tick, speed or displacement',
    );
    assert(impulses.every((x) => x > 0) && nextS >= 2.55 && nextS <= 7.5, 'contact or track scope');
    const speed = Math.abs(before);
    assert(
      request === -Math.sign(before) * Math.min(cart.emergencyBrake, speed / (1 / hz)),
      'not the emergency request',
    );
    if (Math.abs(after) <= 0.001) firstStill ??= t;
    else assert(firstStill === null, 'unstable standstill');
    if (Math.abs(after) > 0.01) {
      assert(dir * after > 0 && dir * before > dir * after && dir * dx > 0, 'wrong braking direction');
      const rollingN = dir * Math.min(m * hz * speed, 108 + 34 * speed);
      const rawN = m * request + rollingN;
      const actuatorN = Math.max(ownership.forceClampN[0], Math.min(ownership.forceClampN[1], rawN));
      const measured = (after - before) * hz;
      const residual = Math.abs(measured - (actuatorN - rollingN) / m);
      assert(residual < 0.0001, 'actuator prediction disagrees with the measured velocity delta');
      const remaining = dir * (endS - s);
      const future = speed + 2.5 / hz; // v3 one-tick increase ceiling, not observed propulsion.
      const bare = speed ** 2 / (2 * 2.8);
      const reserve = future / hz + future ** 2 / (2 * 2.8) + 0.025;
      full.push({
        tick: t,
        preVxMps: before,
        netInferredN: measured * m,
        requestedActuatorN: rawN,
        clampedActuatorN: actuatorN,
        decelMps2: -dir * measured,
        residual,
        bareShortfallM: remaining - bare,
        v3MarginM: reserve - remaining,
      });
    }
    s = nextS;
    v = after;
  }
  assert(
    firstStill !== null &&
      rows.at(-1)[0] - firstStill === 11 &&
      firstStill - tick + 1 === check.brake.ticksToStill,
    'incomplete axial stop',
  );
  const travelM = dir * (endS - atM);
  assert(
    travelM === check.travelAfterTriggerM &&
      Math.abs(hitM - travelM - check.finalClearanceM) < 0.002 &&
      check.finalClearanceM >= 0.07,
    'clearance or distance',
  );
  const min = full.reduce((a, b) => (a.decelMps2 <= b.decelMps2 ? a : b));
  const worst = full.reduce((a, b) => (a.bareShortfallM >= b.bareShortfallM ? a : b));
  const below = full.filter((r) => r.decelMps2 < 2.8).length;
  const clipped = full.filter((r) => r.requestedActuatorN > 640).length;
  assert(
    full.length === check.brake.fullSteps &&
      below === check.brake.below2p8 &&
      min.decelMps2 === check.brake.minMps2 &&
      clipped === (dir === -1 ? full.length : 0) &&
      full.every((r) => r.requestedActuatorN >= -900),
    'changed braking or clamp observations',
  );
  return {
    id,
    rawSHA: check.rawSHA,
    direction: dir,
    triggerTick: tick,
    firstAxialStillTick: firstStill,
    lastTick: rows.at(-1)[0],
    speedMps: atMps,
    travelM,
    clearanceM: check.finalClearanceM,
    fullSteps: full.length,
    below2p8: below,
    clippedPlus640: clipped,
    minimum: {
      tick: min.tick,
      preVxMps: min.preVxMps,
      measuredMps2: min.decelMps2,
      netInferredN: min.netInferredN,
      requestedActuatorN: min.requestedActuatorN,
      clampedActuatorN: min.clampedActuatorN,
    },
    maxAbsResidualMps2: Math.max(...full.map((r) => r.residual)),
    bareShortCount: full.filter((r) => r.bareShortfallM > 0).length,
    maxBareShortfallM: Math.max(0, worst.bareShortfallM),
    maxBareShortfallTick: worst.bareShortfallM > 0 ? worst.tick : null,
    minV3FormulaMarginM: Math.min(...full.map((r) => r.v3MarginM)),
  };
}

// No fallback to a different run, force owner, vehicle, clock, or extrapolated speed.
// This gate reports historical observations even on success; it issues no movement decision.
export function auditC4(input) {
  const hold = { authorityEligible: false, forceOwner: 'none', brakingGuarantee: 'HOLD' };
  try {
    assert.deepEqual(
      Object.keys(input).sort(),
      ['config', 'ownership', 'receipt', 'windows'],
      'unexpected input',
    );
    assert.deepEqual(input.ownership, ownership, 'physical ownership or clamp changed');
    const run = JSON.parse(input.receipt),
      cfg = JSON.parse(input.config);
    assert.equal(sha(JSON.stringify(cfg)), run.pin.configSha, 'v3 config mismatch');
    assert(
      cfg.evidence.fixedStepSeconds === 1 / 60 &&
        cfg.evidence.arcLengthM === 28 &&
        cfg.a.network.edges[0].id === run.pin.fixture &&
        run.hazardChecks.length === 4,
      'wrong fixture',
    );
    const lines = input.windows.trimEnd().split('\n').map(JSON.parse);
    const h = lines.shift();
    assert(
      h.schema === 'windstars.m01c.gauge-braking.v1' &&
        h.clockHz === 60 &&
        h.host === run.pin.host &&
        h.fixtureSHA === run.sha['tests/m01m-three-shaft-fixture.mjs'],
      'host or clock mismatch',
    );
    const cases = run.hazardChecks.map((sample) => {
      const head = lines.shift();
      assert(
        Number.isSafeInteger(head.rows) && head.rows === sample.brake.ticksToStill + 11,
        'missing window',
      );
      return windowStats(head, lines.splice(0, head.rows), sample, cfg.a.carts[0]);
    });
    assert(lines.length === 0 && new Set(cases.map((c) => c.id)).size === 4, 'duplicate or extra window');
    // Commit-exact bytes required as well as semantic integrity; no partial success.
    pin(input.receipt, receiptHash, 'C4 receipt');
    pin(input.windows, traceHash, 'C4 windows');
    pin(input.config, 'c1b9a76fdce9a875b49a7cc8bc9a26230591f2e27feaede0e1b453810a4a6680', 'v3 config');
    return {
      ...hold,
      status: 'VERIFIED_C4_REPLAY_ONLY',
      source: { c4, v3, ownerBase, traceHash, receiptHash, host: run.pin.host },
      ownership,
      clockHz: 60,
      massKg: 280,
      scopedTrackM: [2.55, 7.5],
      cases,
    };
  } catch (error) {
    return { ...hold, status: 'HOLD', reason: error.message.split('\n')[0] };
  }
}
if (import.meta.main) {
  try {
    const out = auditC4(readC4());
    console.log(JSON.stringify(out, null, 2));
    if (out.status === 'HOLD') process.exitCode = 1;
  } catch {
    console.error('HOLD: missing or unverified C4, v3 or A2 ownership source. Check pinned git objects.');
    process.exitCode = 1;
  }
}
