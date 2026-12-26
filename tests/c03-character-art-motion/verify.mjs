// Compare a 155-frame court chain, including input windows and sparse displays.
import assert from 'node:assert/strict'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { compose, fileHash } from '../../forge/c03-character-art-motion/motion.mjs'
const [old, newer, dir, label] = process.argv.slice(2)
assert(old && newer && dir && label)
const data = (n) => JSON.parse(readFileSync(join(dir, n + '.json')))
const base = data('base-cadence'),
  next = data(label + '-cadence')
const before = data('base-touch'),
  after = data(label + '-touch')
const names = [
  'src/animation/actions.ts',
  'src/animation/powerGrip.ts',
  'src/animation/beats.ts',
  'src/effects.ts',
]
const read = (root, path) => readFileSync(join(root, path), 'utf8')
const originals = Object.fromEntries(names.map((path) => [path, read(old, path)]))
const delta = compose(originals)
assert.deepEqual(Object.keys(delta).sort(), [...names, 'src/animation/c03Grounded.ts'].sort())
assert.throws(() => compose({ ...originals, [names[2]]: 'mismatched host' }), /source mismatch/)
const target = Object.fromEntries(Object.keys(delta).map((p) => [p, read(newer, p)]))
assert.deepEqual(target, delta)
const protectedFiles = [
  'src/main.ts',
  'src/game.ts',
  'src/character.ts',
  'src/physics.ts',
  'src/animation/swordSteps.ts',
  'src/animation/ground.ts',
  'src/animation/motion.ts',
]
for (const p of protectedFiles) assert.equal(read(old, p), read(newer, p), p)
const sourcePaths = (root) =>
  readdirSync(join(root, 'src'), { recursive: true, withFileTypes: true })
    .filter((s) => s.isFile())
    .map((s) => join(s.parentPath, s.name).slice(join(root, 'src').length + 1))
    .sort()
const changed = sourcePaths(newer)
  .map((p) => 'src/' + p)
  .filter(
    (p) =>
      !existsSync(join(old, p)) ||
      fileHash(readFileSync(join(old, p))) !== fileHash(readFileSync(join(newer, p))),
  )
assert.deepEqual(changed.sort(), Object.keys(delta).sort())
for (const s of sourcePaths(old)) assert(existsSync(join(newer, 'src', s)))
const hashes = (input) => Object.fromEntries(Object.entries(input).map(([p, v]) => [p, fileHash(v)]))
function js(root) {
  const assets = join(root, 'dist/assets')
  const sizes = readdirSync(assets)
    .filter((n) => n.endsWith('.js'))
    .map((n) => readFileSync(join(assets, n)))
  return [sizes.reduce((n, x) => n + x.length, 0), sizes.reduce((n, x) => n + gzipSync(x).length, 0)]
}
const round = (x) => +x.toFixed(6)
for (const sample of [base, next]) {
  assert(sample.boneProbe.checks > 1000 && sample.boneProbe.maxLocalDeltaMm < 0.01)
  assert(sample.runs[0].frames.length >= 117 && sample.runs[0].frames.every((f, i) => f.tick === i + 1))
}
assert.deepEqual(
  base.runs[0].frames.map((r) => [r.act, r.tick]),
  next.runs[0].frames.map((r) => [r.act, r.tick]),
)
assert.equal(base.boneProbe.checks, next.boneProbe.checks)
assert(next.boneProbe.maxLocalDeltaMm <= base.boneProbe.maxLocalDeltaMm + 1e-8)
function variation(frames, l, h) {
  const point = (t) => frames[t - 1].tip
  let sum = 0
  for (let t = l; t <= h; t++)
    for (let k = 0; k < 3; k++) sum += (point(t - 1)[k] - 2 * point(t)[k] + point(t + 1)[k]) ** 2
  return round(Math.sqrt(sum / (h - l + 1)))
}
const intervals = [
  [10, 116],
  [10, 20],
  [21, 27],
  [28, 42],
  [44, 52],
  [54, 70],
  [71, 79],
  [80, 101],
  [102, 116],
]
const smoothness = intervals.map(([l, h]) => {
  const from = variation(base.runs[0].frames, l, h),
    to = variation(next.runs[0].frames, l, h)
  return { frames: [l, h], from, to, reductionPercent: round((1 - to / from) * 100) }
})
assert(
  smoothness.every((v) => v.to < v.from),
  'second difference did not improve on a reviewed interval',
)
const timing = base.windows.map((a, i) => {
  const b = next.windows[i]
  assert.equal(a.linkAt, b.linkAt)
  assert.equal(b.firstLinkedAgeTick, b.firstQueuedAgeTick)
  assert(b.firstLinkedAgeTick < a.firstLinkedAgeTick)
  return {
    from: i + 1,
    oldFirstTick: a.firstLinkedAgeTick,
    newFirstTick: b.firstLinkedAgeTick,
    link: a.linkAt,
    extraMs: round((1000 * (a.firstLinkedAgeTick - b.firstLinkedAgeTick)) / 60),
    oldBuffer: a.buffer,
    newBuffer: b.buffer,
  }
})
assert.equal(before.scenarios.length, 9)
assert.equal(after.scenarios.length, 9)
const touch = before.scenarios.map((a, i) => {
  const b = after.scenarios[i]
  assert.equal(a.name, b.name)
  assert.deepEqual(
    a.taps.map((t) => t[0]),
    b.taps.map((t) => t[0]),
  )
  assert.equal(a.left + b.left + a.draw + b.draw, 0)
  return {
    name: a.name,
    input: a.taps.map((x) => x[0]),
    before: a.hits.map((x) => x[0]),
    after: b.hits.map((x) => x[0]),
    damage: b.hits.map((x) => x[2]),
    queueOnRelease: b.taps.map((x) => x[3]),
  }
})
const compact = (row) => ({
  hz: row.hz,
  maxWrist: row.maxWrist,
  maxKnee: row.maxBend,
  maxGripMm: row.maxGripMm,
  maxSupportMm: row.maxSupportMm,
  impact: row.contacts.map((x) => x.at),
  firstRenderedAfter: row.contacts.map((x) => x.sampled),
  firstTrail: row.contacts.map((x) => x.firstLight),
  lightAtFirstRender: row.contacts.map((x) => x.alpha),
  sheathed: row.idle,
})
assert.deepEqual(
  next.runs.map((c) => c.hz),
  [60, 30, 20, 15, 10, 120],
)
assert(next.runs.every((row) => row.contacts.every((c) => c.firstLight !== null && c.alpha > 0)))
const receipt = {
  r20Sources: hashes(originals),
  candidateSources: hashes(target),
  unchanged: hashes(Object.fromEntries(protectedFiles.map((p) => [p, read(old, p)]))),
  allChangedSourcePaths: changed,
  build: { beforeJsAndGzipBytes: js(old), afterJsAndGzipBytes: js(newer) },
  timing,
  armLengths: { source: base.boneProbe, candidate: next.boneProbe },
  touch,
  display: {
    method:
      '60 Hz Adventure. Skip poses at lower rates. For 120 Hz sample each simulation tick twice. No hardware FPS claim.',
    before: base.runs.map(compact),
    after: next.runs.map(compact),
  },
  metric:
    'RMS of vector second differences of sword tip in metres per sample squared. 60 Hz, same fixed taps. Excludes partial draw and idle.',
  smoothness,
}
console.log(JSON.stringify(receipt, null, 2))
