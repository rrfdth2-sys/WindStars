// Offline consistency check for the published summary files. No private input,
// installed dependencies, Web browser or GPU required. This does not rerun the game.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
const root = new URL('../../', import.meta.url)
const get = (p) => readFileSync(new URL(p, root))
const digest = (p) => createHash('sha256').update(get(p)).digest('hex')
const reports = new Set()
const take = (name) => {
  reports.add(name)
  return JSON.parse(get('checks/c03-r8-20261226/' + name + '.json'))
}
const main = 'R8-c8c6189',
  other = 'R8-P0-54'
const jobs = ['B', 'C', 'D', '54B', '54D']
const src = Object.fromEntries(jobs.map((k) => [k, take('source-' + k)]))
const built = Object.fromEntries(jobs.map((k) => [k, take('web-' + k)]))
const action = 'src/animation/actions.ts'
const shape = src.B.model
assert.equal(shape.original, 'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588')
assert.equal(shape.candidate, 'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826')
assert.deepEqual(
  [shape.bones, shape.clips, shape.vertices, shape.triangles, shape.materials, shape.delta],
  [65, 28, 91612, 169202, 1, 1616],
)
for (const k of jobs) {
  const profile = k.startsWith('54') ? other : main
  const origin = profile === main ? 'B' : '54B'
  const pin = src[origin],
    s = src[k],
    w = built[k],
    original = built[origin]
  assert.equal(s.profile, profile)
  assert.equal(w.profile, profile)
  for (const f of ['source', 'preserved', 'unchanged', 'effects']) assert.deepEqual(s[f], pin[f])
  assert.deepEqual(s.model, shape)
  assert.equal(s.candidate.files, s.source.files + 1)
  assert.equal(s.effects.existingSkillsRetained, profile === main)
  assert(!s.effects.appliedToMain)
  assert.equal(s.effects.exactReversibleHunks, 3)
  assert.deepEqual(Object.keys(s.files), Object.keys(pin.files))
  assert.equal(Object.keys(s.files).length, 5)
  for (const [path, hash] of Object.entries(pin.files)) if (path !== action) assert.equal(s.files[path], hash)
  assert.equal(s.files[action], src[k.slice(-1)].files[action])
  assert.equal(s.files['src/effects.ts'], profile === main ? s.effects.both : s.effects.C03B)
  if (k !== origin) {
    const curve = 'forge/c03-r8/follow' + (k === 'C' ? '' : '-D') + '.json'
    assert.equal(s.follow.curve, digest(curve))
    assert.equal(s.follow.base, pin.files[action])
    assert.equal(s.follow.joint, 'mane')
    const guard = take(k === 'C' ? 'follow-guard' : k + '-guard')
    assert.equal(guard.host, s.candidate.sha256)
    assert.equal(guard.curve, s.follow.curve)
    assert.equal(guard.otherSourceFiles, pin.candidate.files - 1)
    assert.equal(guard.rejected.length, k === 'C' ? 14 : 20)
    assert.equal(guard.results.length, 8)
  }
  assert.equal(w.sourceHash, s.candidate.sha256)
  assert.equal(w.sourceGLB, shape.original)
  assert.equal(w.bakedGLB, shape.candidate)
  assert.deepEqual(w.baseline, original.baseline)
  assert.deepEqual(w.unchangedStatic, original.unchangedStatic)
  assert.equal(w.rebuilt.files, w.baseline.files)
  assert.equal(w.result.files, w.baseline.files)
  assert.equal(w.result.bytes - w.rebuilt.bytes, shape.delta)
  assert.equal(w.js.delta, w.js.after.bytes - w.js.before.bytes)
  assert.equal(w.js.gzipDelta, w.js.after.gzip - w.js.before.gzip)
  assert.equal(w.rebuilt.bytes - w.baseline.bytes, w.js.delta)
  assert.equal(w.android, 'NOT RUN')
  assert.equal(w.signing, 'NOT RUN')
}
for (const f of ['controls', 'physics', 'character']) {
  const path = 'src/' + f + '.ts'
  assert.equal(src.B.preserved[path], src['54B'].preserved[path])
}
const start = take('pilot')
assert.equal(start.state, 'PASS')
assert.equal(start.manifest.sha256, built.B.result.sha256)
const hits = [
  [14, 19],
  [37, 24],
  [64, 29],
  [101, 34],
]
const active = take('native-D'),
  intermediate = take('native')
for (const [run, label] of [
  [intermediate, 'C'],
  [active, 'D'],
]) {
  assert.equal(run.main, src.B.preserved['src/main.ts'])
  assert.equal(run.parity, 'PASS')
  assert.equal(run.originalVerdict, 'HOLD')
  assert.deepEqual(
    [run.passed, run.total, run.exitPerHost, run.allTicks, run.oldSyntheticSlots],
    [10, 12, 1, 2700, 6],
  )
  assert.equal(run.trajectory, '12aa670b4b527d38cebcffcb8578b37c62da72550e59a9635f0704325e6890d3')
  for (const k of ['base', 'B', label]) {
    const h = run[k]
    assert.equal(h.manifest, k === 'base' ? built.B.baseline.sha256 : built[k].result.sha256)
    assert.deepEqual(
      h.impacts.map((i) => [i.step, i.lost]),
      hits,
    )
  }
  assert.deepEqual(run[label + 'vsB'].differingJoints, [4, 5])
  assert(run[label + 'vsB'].sameHandsAndBlade)
  assert.deepEqual(run.B.impacts, run[label].impacts)
}
for (const prop of ['base', 'B', 'cases', 'contactHash', 'fullSampleHash'])
  assert.deepEqual(intermediate[prop], active[prop])
const field = take('field-D'),
  rate = take('rates'),
  joints = take('joints')
for (const data of [field, rate]) assert.equal(data.script, digest('tests/c03-r8/overlap.py'))
assert.deepEqual(
  field.runs.map((r) => r.poseHash),
  [active.base, active.B, intermediate.C, active.D].map((k) => k.poseHash),
)
assert.deepEqual(
  field.runs.map((r) => r.fourCuts.overlaps.armsCuffsHands.frames),
  [61, 28, 1, 0],
)
assert.deepEqual(
  field.runs.map((r) => r.overlaps.armsCuffsHands.frames),
  [764, 644, 617, 221],
)
for (const r of field.runs) {
  assert.equal(r.reversals, 0)
  assert.equal(r.frames, 2700)
  for (const [part, metric] of [
    ['sampled', r.frames],
    ['contacts', r.overlaps.armsCuffsHands.frames],
    ['sum', r.overlaps.armsCuffsHands.sum],
  ]) {
    assert.equal(
      Object.values(r.armByAction).reduce((t, v) => t + v[part], 0),
      metric,
    )
  }
}
assert.equal(joints.B, active.B.poseHash)
assert.equal(joints.D.matrices, active.D.poseHash)
assert.equal(joints.C.matrices, intermediate.C.poseHash)
assert.deepEqual(joints.D.changed, [4, 5])
assert(joints.D.maxLocalChangeDeg < 6)
assert.deepEqual(
  rate.windows.map((q) => q.firstLinkedAgeTick),
  [5, 7, 10],
)
assert.deepEqual(
  rate.contactSteps,
  hits.map((q) => q[0]),
)
assert.equal(
  rate.rates.reduce((n, r) => n + r.count, 0),
  rate.perRun,
)
assert.equal(rate.perRun, 656)
assert.deepEqual(
  rate.rates.map((r) => r.hz).sort((x, y) => x - y),
  [10, 15, 20, 30, 60, 120],
)
assert.deepEqual(
  rate.totals.map((q) => q.overlaps.armsCuffsHands.frames),
  [110, 16, 0],
)
const clear = (contacts) => {
  for (const [k, c] of Object.entries(contacts)) if (k !== 'otherLocks') assert.equal(c.frames, 0, k)
}
clear(field.runs[3].fourCuts.overlaps)
clear(rate.totals[2].overlaps)
function court(label) {
  const c = take('court-' + label)
  assert.equal(c.frames, 156)
  assert.deepEqual(c.differingJoints, [4, 5])
  assert.deepEqual(
    c.hits.map((q) => [q.frame, q.damage]),
    hits,
  )
  for (const k of ['base', 'B', label]) {
    assert.equal(c[k].peakCalls, 974)
    assert.equal(c[k].peakTriangles, 1129416)
  }
  clear(c[label].overlaps)
  return c
}
const prior = court('C')

console.log(
  JSON.stringify(
    {
      scope: 'Offline check of released summaries only. No private assets or runtime execution.',
      reports: reports.size,
      builds: jobs.length,
      summaryConsistency: 'PASS',
      gameplayParity: active.parity,
      retainedAirCases: active.originalVerdict,
      originalPassed: active.passed,
      originalCases: active.total,
      hardware: 'NOT RUN',
    },
    null,
    2,
  ),
)
