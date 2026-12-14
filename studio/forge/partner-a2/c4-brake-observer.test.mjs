import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { auditC4, readC4 } from './c4-brake-observer.mjs';

const input = readC4();
const result = auditC4(input);
const cases = result.cases;
test('exact archive and all four separate time windows, without motion privileges', () => {
  assert.equal(result.status, 'VERIFIED_C4_REPLAY_ONLY', result.reason);
  assert.equal(result.authorityEligible, false);
  assert.equal(result.forceOwner, 'none');
  assert.equal(result.brakingGuarantee, 'HOLD');
  assert.deepEqual(
    cases.map((c) => [c.direction, c.triggerTick, c.firstAxialStillTick, c.lastTick, c.fullSteps]),
    [
      [1, 385, 421, 432, 36],
      [-1, 702, 743, 754, 41],
      [1, 407, 453, 464, 46],
      [-1, 724, 777, 788, 52],
    ],
  );
  const recorded = readFileSync(
    new URL('../../../checks/m01-rail/c4-brake-observer.json', import.meta.url),
    'utf8',
  );
  assert.deepEqual(result, JSON.parse(recorded));
});
test('observed velocity changes are not requested deceleration or motor force readings', () => {
  assert.deepEqual(
    cases.map((c) => [c.clippedPlus640, c.below2p8]),
    [
      [0, 0],
      [41, 22],
      [0, 0],
      [52, 22],
    ],
  );
  assert(cases.every((c) => c.maxAbsResidualMps2 < 0.0001));
  assert.equal(cases[1].minimum.measuredMps2, 2.681846022605896);
  assert.equal(cases[1].minimum.clampedActuatorN, 640);
  assert(cases[1].minimum.netInferredN > 750 && cases[1].minimum.requestedActuatorN > 785);
});
test('v3 margin is distinct from a bare constant-braking shortcut and obstacle clearance', () => {
  assert.deepEqual(
    cases.map((c) => c.bareShortCount),
    [0, 21, 0, 20],
  );
  assert.deepEqual(
    cases.map((c) => c.maxBareShortfallTick),
    [null, 724, null, 758],
  );
  assert(cases.every((c) => c.minV3FormulaMarginM > 0.0288 && c.clearanceM > 0.35));
  assert(cases[3].maxBareShortfallM > 0.000967 && cases[3].maxBareShortfallM < 0.000968);
});

function reject(title, modify, why) {
  test('HOLD: ' + title, () => {
    const sample = structuredClone(input);
    modify(sample);
    const r = auditC4(sample);
    assert.equal(r.status, 'HOLD');
    assert.equal(r.authorityEligible, false);
    assert.equal(r.forceOwner, 'none');
    assert(!('cases' in r));
    if (why) assert.match(r.reason, why);
  });
}
const rows = (fn) => (x) => {
  const list = x.windows.trim().split('\n').map(JSON.parse);
  fn(list);
  x.windows = list.map((row) => JSON.stringify(row)).join('\n') + '\n';
};
const receipt = (fn) => (x) => {
  const r = JSON.parse(x.receipt);
  fn(r.hazardChecks[1]);
  x.receipt = JSON.stringify(r);
};
reject('missing input', (x) => delete x.windows);
reject('unapproved control override', (x) => (x.moveGrantM = 1), /unexpected input/);
reject('A2 assigned drag again', (x) => (x.ownership.rollingResistance = 'A2'), /ownership/);
reject('symmetric clamp substituted', (x) => (x.ownership.forceClampN[1] = 900), /clamp/);
reject(
  'different cart load',
  receipt((r) => (r.nominalMassKg = 220)),
  /load/,
);
reject(
  'unlatched emergency',
  receipt((r) => (r.resume = 'POWER')),
  /latch/,
);
reject('different config', (x) => (x.config = x.config.replace('2.6', '2.7')), /config/);
reject(
  'wrong test clock',
  rows((a) => (a[0].clockHz = 120)),
  /clock/,
);
reject(
  'same trace at a different tick',
  receipt((r) => r.hit.tick++),
  /discontinuous/,
);
reject(
  'clock replay',
  rows((a) => (a[3][0] = a[2][0])),
  /discontinuous/,
);
reject(
  'dropped tick',
  rows((a) => a.splice(3, 1)),
  /discontinuous/,
);
reject(
  'window swapped',
  rows((a) => (a[1].direction = -1)),
  /case/,
);
reject(
  'unrelated raw case',
  rows((a) => (a[1].rawSHA = a[50].rawSHA)),
  /trace/,
);
reject(
  'one wheel lost support',
  rows((a) => (a[2][9] = 0)),
  /contact/,
);
reject(
  'missing velocity',
  rows((a) => (a[2][3] = null)),
  /invalid sample/,
);
reject(
  'controller command used instead of measured drop',
  rows((a) => (a[51][3] = a[51][2] + 3.2 / 60)),
  /velocity delta/,
);
reject(
  'incorrect emergency request',
  rows((a) => (a[2][4] = 0)),
  /emergency/,
);
reject(
  'changed but still positive contact impulse',
  rows((a) => (a[2][6] += 0.1)),
  /unverified input/,
);
reject(
  'truncated axial rest',
  rows((a) => a.pop()),
  /incomplete/,
);
reject(
  'extra duplicate trace',
  rows((a) => a.push(a[2])),
  /extra/,
);
reject('missing ownership contract', (x) => delete x.ownership, /unexpected input/);
reject(
  'clock indeterminate',
  rows((a) => (a[2][0] = null)),
  /invalid sample/,
);
reject(
  'false still position',
  rows((a) => (a[4][1] = a[3][1])),
  /discontinuous/,
);
reject('malformed or truncated receipt', (x) => (x.receipt = x.receipt.slice(0, 128)));
reject(
  'unverified source host',
  rows((a) => (a[0].host = 'unverified')),
  /host/,
);
