// Offline receipt consistency only. No private art, browser or package install.
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
import { createHash } from 'node:crypto'
const dir = new URL('../../checks/c03-ar3-20261227/', import.meta.url)
const readFile = (name) => read(new URL(name, dir))
const json = (name) => JSON.parse(readFile(name + '.json'))
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const ar2 = json('../c03-r8-20261226/source-D')
const src = {},
  world = {},
  build = {}
const guard = json('guards'),
  rollback = json('rollback'),
  details = json('detail'),
  sheets = json('sheets')
const pairs = json('world-pair'),
  flat = json('flat-pair'),
  early = json('early-HOLD')
const both = ['D', 'F']
for (const version of both) {
  const s = (src[version] = json('source-' + version + '69'))
  const b = (build[version] = json('build-' + version + '69'))
  const w = (world[version] = json('world-' + version + '69'))
  assert.equal(version, s.variant)
  assert.equal(version, b.variant)
  assert.equal(version, w.variant)
  assert.equal(s.hostDigest, '87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f')
  assert.deepEqual([s.files, s.unchanged, s.roundTrip], [849, 847, true])
  assert.deepEqual(
    s.beforeAfter.map((r) => r.name),
    ['src/animation/actions.ts', 'src/animation/powerGrip.ts'],
  )
  for (const item of s.beforeAfter) {
    assert.equal(item.D, ar2.files[item.name])
    if (version === 'D' || item.name.endsWith('powerGrip.ts')) assert.equal(item.D, item.after)
  }
  for (const k of ['bytes', 'triangles', 'vertices', 'materials', 'bones', 'clips', 'primitives'])
    assert.equal(s.model[k], ar2.model[k])
  assert.equal(s.model.before, ar2.model.original)
  assert.equal(s.model.after, ar2.model.candidate)
  assert.deepEqual(s.model.jointNames.slice(4, 6), ['mane', 'tips'])
  assert.equal(s.model.after, b.model)
  assert.equal(s.sourceDigest, b.source)
  assert.equal(guard[version], b.source)
  assert.deepEqual(
    [b.flags, b.review.files, b.retainedStatic, b.typecheck, b.unchangedWorldInputs],
    [34, 100, 69, true, true],
  )
  assert.equal(w.web, b.review.sha256)
  assert.equal(w.stockLauncher, b.stockLauncher)
  assert.equal(w.script, sha(readFile('../../tests/c03-r8/overlap.py')))
  assert.deepEqual(
    [w.start.bones, w.start.clips, w.poseCount, w.labels.length, w.errors],
    [65, 28, 39, 11, []],
  )
  assert.deepEqual([w.android, w.manualFeel], ['NOT RUN', 'NOT RUN'])
  for (const item of w.labels)
    assert.deepEqual(item.draws, [
      [1, 2, 338404],
      [1, 1, 169202],
    ])
  assert.equal(w.overlaps.reversals, 0)
  const a = w.overlaps.overlaps.armsCuffsHands
  const g = pairs[version].all.groups.armsCuffsHands
  assert.deepEqual([a.frames, a.sum, a.max], [g.poses, g.facesSummed, g.peak])
}
assert.deepEqual(src.D.preserved, src.F.preserved)
assert.deepEqual(src.D.model, src.F.model)
assert.equal(build.D.world, build.F.world)
assert.equal(build.F.review.bytes - build.D.review.bytes, guard.webByteDelta)
assert.equal(guard.patch, sha(readFile('../../forge/c03-ar3/stride-on-D.patch')))
assert.equal(guard.patch, rollback.patch)
assert.deepEqual(rollback.keptTiming, {
  bufferSeconds: [0.225, 0.233, 0.245, 0.25],
  beats: src.D.preserved['src/animation/beats.ts'],
  game: src.D.preserved['src/game.ts'],
  motion: src.D.preserved['src/animation/motion.ts'],
})
assert.equal(rollback.reverseToD, guard.D)
assert.equal(rollback.forwardToF, guard.F)
assert.equal(rollback.restoredHostFromTwoOriginals, src.D.hostDigest)
assert.equal(rollback.unchangedHost, src.D.hostDigest)
assert.equal(rollback.unchangedWeb.sha256, src.D.webDigest)
assert.equal(rollback.sharedReviewModel, src.D.model.after)
assert.equal(rollback.originalModel, src.D.model.before)
assert.deepEqual(
  [guard.unchanged, guard.unchangedTiming, guard.unchangedFall, guard.unchangedCuts, guard.rejected.length],
  [848, true, true, true, 10],
)
assert.deepEqual(world.D.start, world.F.start)
assert.equal(world.D.observations, world.F.observations)
assert.deepEqual(
  pairs.poseHashes,
  both.map((v) => world[v].poseHash),
)
assert.deepEqual(
  pairs.identicalScreens,
  world.D.labels.filter((r, i) => r.sha256 === world.F.labels[i].sha256).map((x) => x.tag),
)
assert.equal(early.decision, 'HOLD')
assert.equal(early.report.poseHashes[0], flat.poseHashes[0])
assert.equal(early.report.timing, flat.timing)
assert.equal(flat.simStepsPerRun, 454)
for (const result of [flat, early.report, pairs]) {
  assert(result.exactObservations)
  assert.deepEqual(result.changedJoints, [4, 5])
  assert(result.childResidualMm < 0.04)
  for (const v of ['D', result.candidate]) {
    const a = result[v]
    assert.equal(a.all.poses, result.pairedPoses)
    assert.equal(a.byAction.fall.affected, 0)
    const counts = result.contacts.map((r) => r[v].armsCuffsHands || 0)
    assert.equal(a.all.affected, counts.filter(Boolean).length)
    assert.equal(
      a.all.groups.armsCuffsHands.facesSummed,
      counts.reduce((a, b) => a + b, 0),
    )
    assert.equal(a.all.groups.armsCuffsHands.peak, Math.max(...counts))
  }
}
assert.equal(details.viewer, sha(readFile('../../tests/c03-r8/seat-view.mjs')))
assert.deepEqual(details.poseHashes, pairs.poseHashes)
assert.equal(details.model, src.D.model.after)
assert.equal(details.character, src.D.preserved['src/character.ts'])
assert.deepEqual([details.verifiedUploads, details.draws, details.triangles], [8, 2, 338404])
for (const [name, s] of Object.entries(sheets)) {
  const bytes = readFile(name + '.jpg')
  assert.equal(sha(bytes), s.sha256)
  assert.equal(bytes.length, s.bytes)
  assert.equal(s.records.length, name === 'map' ? 12 : 8)
  for (const [i, r] of s.records.entries()) {
    const previous = s.records[i - (i % 2)]
    assert.equal(r.variant, both[i % 2])
    assert.deepEqual([r.step, r.anim, r.source], [previous.step, previous.anim, previous.source])
    if (name === 'map') {
      const q = world[r.variant].labels.find((x) => x.step === r.step)
      assert.deepEqual([r.digest, r.anim], [q.sha256, q.anim])
    } else {
      const q = details.views[i]
      assert.deepEqual([r.variant, r.step, r.digest, r.anim], [q.name, q.step, q.image, q.anim])
      assert.deepEqual(q.aim, details.views[i - (i % 2)].aim)
    }
  }
}
console.log(
  'PASS C03 AR3 receipts / D and F / 39 paired world poses / 53 paired floor poses / 20 image references / 2 boards / rollback',
)
