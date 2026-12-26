// R20 regression only. Require identical camera, hit registration, art and
// non-hair joint transforms. Throw on an unexpected change in the stored pairs.
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
import { join } from 'node:path'
import { sha } from '../../forge/c03-character-art-motion/glb.mjs'
const [B, C, rB, rC, label = 'C'] = process.argv.slice(2)
assert(['C', 'D'].includes(label))
assert(rC, 'node verify-court.mjs B_CAPTURE C_CAPTURE B_COMPARISON C_COMPARISON [C|D]')
const load = (p) => JSON.parse(read(p))
const b = load(rB),
  c = load(rC)
for (const k of ['base', 'web', 'mode']) assert.deepEqual(b[k], c[k], k)
for (const k of Object.keys(c.candidate)) {
  if (k !== 'poseHash' && k !== 'visualHashes') assert.deepEqual(b.candidate[k], c.candidate[k], k)
}
assert.deepEqual(b.skin.before, c.skin.before)
assert.equal(c.skin.sampledFrames, 156)
assert.equal(c.skin.reversals, 0)
for (const k of ['torsoHemLegs', 'armsCuffsHands', 'ribbons', 'tail', 'bladeAndScabbard', 'bowTies'])
  assert.equal(c.skin.after[k].frames, 0, k)
const runs = [B, C].map((dir, j) => {
  const info = load(join(dir, 'capture.json'))
  const bin = read(join(dir, 'poses.bin'))
  const test = [b, c][j]
  assert.equal(test.candidate.model, info.model)
  assert.equal(info.poseHash, sha(bin))
  assert.equal(info.poseHash, test.candidate.poseHash)
  assert.equal(info.poseHash, test.skin.motionHashes[1])
  assert.equal(bin.length, 156 * 65 * 64)
  for (const [name, hash] of Object.entries(info.files)) assert.equal(hash, sha(read(join(dir, name + '.png'))))
  return { info, bin }
})
const { poses: actionSamples, ...web } = c.web
assert.equal(actionSamples, 155)
const [u, v] = runs
for (const k of Object.keys(v.info)) {
  if (k !== 'files' && k !== 'poseHash') assert.deepEqual(u.info[k], v.info[k], k)
}
const changed = new Set()
let count = 0
for (let i = 0; i < 156; i++) {
  let diff = false
  for (let j = 0; j < 65; j++) {
    const at = 64 * (i * 65 + j)
    if (u.bin.subarray(at, at + 64).equals(v.bin.subarray(at, at + 64))) continue
    changed.add(j)
    diff = true
  }
  if (diff) count++
}
assert.deepEqual(
  [...changed].sort((x, y) => x - y),
  [4, 5],
)
const shape = ({ model, poseHash, visualHashes, peakCalls, peakTriangles, study }, overlaps) => ({
  model,
  poseHash,
  visualDigest: sha(JSON.stringify(visualHashes)),
  peakCalls,
  peakTriangles,
  study,
  overlaps,
})
console.log(
  JSON.stringify(
    {
      scope: 'Original R20 e74 regression. One idle and 155 action/recovery samples. Not the R8 world.',
      web: { ...web, actionSamples },
      blender: c.skin.blender,
      lowerHairTriangles: c.skin.lowerHairTriangles,
      sampling: c.skin.sampling,
      frames: c.skin.sampledFrames,
      reversals: c.skin.reversals,
      measurementsUnchangedFromB: true,
      differingJoints: [...changed].sort((x, y) => x - y),
      differingSamples: count,
      inputFrames: c.candidate.inputFrames,
      hits: c.candidate.stats.map(({ frame, damage, visibleTrail, drawAtTrail }) => ({
        frame,
        damage,
        visibleTrail,
        drawAtTrail,
      })),
      base: shape(c.base, c.skin.before),
      B: shape(b.candidate, b.skin.after),
      [label]: shape(c.candidate, c.skin.after),
    },
    null,
    2,
  ),
)
