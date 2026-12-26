// Compare all physical and gameplay samples. Keep absolute player positions,
// bone matrices, test save and per-tick records in the private lab only.
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
import { join } from 'node:path'
import { sha } from '../../forge/c03-character-art-motion/glb.mjs'
const [base, B, C, label = 'C'] = process.argv.slice(2)
assert(['C', 'D'].includes(label))
assert(C, 'node verify-native.mjs BASE B JOB [C|D]')
const hash = (v) => sha(JSON.stringify(v))
const mm = (m) => +(m * 1000).toFixed(3)
const take = (dir, name) => JSON.parse(read(join(dir, name)))
function load(dir) {
  const report = take(dir, 'capture.json'),
    frames = take(dir, 'samples.json'),
    skin = read(join(dir, 'poses.bin'))
  assert.equal(report.trajectory, '12aa670b4b527d38cebcffcb8578b37c62da72550e59a9635f0704325e6890d3')
  assert.equal(report.state, 'HOLD')
  assert.equal(report.frames, 2700)
  assert.equal(report.exit, 1)
  assert.equal(report.frames, frames.length)
  assert.equal(sha(skin), report.poseHash)
  assert.equal(skin.length, frames.length * 65 * 64)
  const fixed = frames.map(({ tick, anim, age, grounded, draw, p, v, yaw, lengths }, i) => {
    assert.equal(tick, i + 1)
    assert([...p, ...v, ...lengths, yaw, draw, age].every(Number.isFinite))
    return [tick, anim, age, grounded, draw, p, v, yaw, lengths]
  })
  const stable = frames.filter((s) => s.draw === 1)
  assert.equal(stable.length, 1139)
  const maxGrip = mm(Math.max(...stable.map((s) => s.grip)))
  assert(maxGrip < 0.001)
  const cut = report.cases[3],
    from = frames.findIndex((q) => q.anim === 'slash1')
  assert.equal(cut.at + 36, from)
  const impacts = cut.hits.map(({ step, action, lost }) => {
    const s = frames[from + step - 1]
    assert.equal(s.anim, action)
    // The live aim assist turns a few thousandths of a degree across the chain.
    // Project in the actor's actual frame. The full yaw series must match below.
    const { yaw } = s,
      [dx, , dz] = s.tip
    const lateralMm = mm(Math.cos(yaw) * dx - Math.sin(yaw) * dz)
    const forwardMm = mm(-Math.sin(yaw) * dx - Math.cos(yaw) * dz)
    assert(s.grounded && s.draw === 1)
    return { step, action, lost, lateralMm, forwardMm, yawRad: +yaw.toFixed(8) }
  })
  const {
    sourceHash,
    model,
    poseHash,
    inputs: { manifest },
    test,
  } = report
  return {
    report,
    frames,
    skin,
    fixed,
    safe: {
      sourceHash,
      model,
      poseHash,
      manifest,
      test,
      impacts,
      fullDraw: stable.length,
      maxGripErrorMm: maxGrip,
    },
  }
}
const [a, b, c] = [base, B, C].map(load)
assert.notEqual(a.report.model, b.report.model)
assert.equal(b.report.model, c.report.model)
for (const run of [b, c]) {
  for (const key of ['trajectory', 'cases', 'events', 'contacts', 'main', 'pass', 'total', 'state', 'error'])
    assert.deepEqual(a.report[key], run.report[key], key)
  for (const key of ['world', 'flora', 'seed', 'cold', 'shaft'])
    assert.equal(a.report.inputs[key], run.report.inputs[key], key)
  for (const [name, v] of Object.entries(a.report.characterSources))
    if (name !== 'src/effects.ts') assert.equal(run.report.characterSources[name], v, name)
  assert.deepEqual(a.fixed, run.fixed)
  assert(
    run.safe.impacts.every(
      (s, j) =>
        s.forwardMm > 1650 &&
        Math.abs(s.lateralMm) < 10 &&
        Math.abs(s.lateralMm) < Math.abs(a.safe.impacts[j].lateralMm),
    ),
  )
}
assert.deepEqual(b.report.characterSources, c.report.characterSources)
const changed = new Set(),
  ticks = []
const motion = JSON.parse(read(new URL('../../forge/c03-r8/follow-D.json', import.meta.url))).movement
const resets = new Set(b.report.cases.map((v) => v.at))
let active = -Infinity
let maxOffset = 0,
  maxStep = 0,
  prior = [0, 0, 0]
for (let i = 0; i < b.frames.length; i++) {
  const { ends: x, ...rest } = b.frames[i],
    { ends: y, ...current } = c.frames[i]
  assert.deepEqual(rest, current, 'unexpected sample delta at ' + (i + 1))
  const lag = x.map((u, j) => y[j] - u)
  maxOffset = Math.max(maxOffset, Math.hypot(...lag))
  maxStep = Math.max(maxStep, Math.hypot(...lag.map((u, j) => u - prior[j])))
  prior = lag
  if (resets.has(i)) active = -Infinity
  if (/^slash[1-4]$/.test(rest.anim) || Object.hasOwn(motion, rest.anim)) active = i
  const at = i * 65 * 64
  if (b.skin.subarray(at, at + 65 * 64).equals(c.skin.subarray(at, at + 65 * 64))) continue
  ticks.push(i + 1)
  if (label === 'C') assert(i >= b.report.cases[3].at + 36 && i < b.report.cases[4].at)
  else assert(i - active <= 34, 'unexpected extra motion at ' + (i + 1))
  for (let j = 0; j < 65; j++) {
    const start = at + j * 64
    if (!b.skin.subarray(start, start + 64).equals(c.skin.subarray(start, start + 64))) changed.add(j)
  }
}
assert.deepEqual(
  [...changed].sort((x, y) => x - y),
  [4, 5],
)
const r = a.report
const metric = {
  scope: 'R8 field. Native gameplay, original world and rail, simulated controls and practice target. No GPU.',
  originalVerdict: r.state,
  exitPerHost: r.exit,
  passed: r.pass,
  total: r.total,
  parity: 'PASS',
  trajectory: r.trajectory,
  allTicks: r.ticks,
  fullSampleHash: hash(a.fixed),
  contactHash: hash(r.contacts),
  main: r.main,
  world: r.inputs.world,
  owners: r.events[0].owners,
  colliders: r.events[0].colliders,
  oldSyntheticSlots: r.events.at(-1).protectedKeys,
  reopened: r.events.at(-1).copyReopened,
  closedShaft: r.events[0].closedShaft,
  closedForge: r.events[0].closedForge,
  cases: r.cases.map(({ name, steps, ok, lost, states, hits, geometry }) => ({
    name,
    steps,
    ok,
    lost,
    states,
    losses: hits?.map(({ step, action, lost }) => [step, action, lost]),
    landingLimit: geometry?.geometricLimit,
  })),
  equal: [
    'all cases including misses',
    'contacts',
    'each tick, root, velocity, facing, grounded state, age and draw',
    'forearm and hand lengths',
    'legacy keys',
    'world, rail and physics configuration',
  ],
  base: a.safe,
  B: b.safe,
  [label]: c.safe,
  [label + 'vsB']: {
    sameHandsAndBlade: true,
    differingJoints: [...changed].sort((x, y) => x - y),
    names: ['mane', 'tips'],
    differingSamples: ticks.length,
    firstTick: ticks[0],
    lastTick: ticks.at(-1),
    maxTipPointOffsetMm: mm(maxOffset),
    maxOffsetChangePerStepMm: mm(maxStep),
  },
}
console.log(JSON.stringify(metric, null, 2))
