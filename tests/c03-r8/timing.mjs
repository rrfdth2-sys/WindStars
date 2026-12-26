// Distinguish display markers from actual simulation ages. The live game
// clamps a display interval to 100 ms. A six-step first interval drops the
// 0.01 ms phase offset which otherwise keeps samples off a floating boundary.
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
import { join } from 'node:path'
import { sha } from '../../forge/c03-character-art-motion/glb.mjs'
const [native, before, after, alignedBefore] = process.argv.slice(2)
assert(alignedBefore && process.argv.length === 6, 'node timing.mjs NATIVE_D FULL_BASE FULL_D ALIGNED_BASE')
const take = (folder, name = 'capture.json') => JSON.parse(read(join(folder, name)))
const fixed = take(native, 'samples.json')
const reference = take(native)
assert.equal(reference.trajectory, '12aa670b4b527d38cebcffcb8578b37c62da72550e59a9635f0704325e6890d3')
assert.equal(fixed.length, 2700)
assert.equal(reference.poseHash, sha(read(join(native, 'poses.bin'))))
const first = fixed.findIndex((q) => q.anim === 'slash1')
assert.equal(first, 634)
const view = ({ anim, age }) => [anim, age]
const expected = fixed.slice(first, first + 155).map(view)
const hash = (x) => sha(JSON.stringify(x))
const taps = [0, 23, 48, 75]
const contact = [14, 37, 64, 101]
const projected = contact.map((i) => expected[i - 1][0])
assert.deepEqual(projected, ['slash1', 'slash2', 'slash3', 'slash4'])
const review = (folder, mode) => {
  const report = take(folder)
  assert.equal(report.mode, mode)
  assert.equal(report.state, 'PASS')
  const mark = report.marks.find((m) => m.sequence === 'four-cuts')
  assert.equal(mark.start, 54)
  assert.deepEqual(mark.touches, taps)
  assert.deepEqual(mark.contact, contact)
  assert(mark.renderEveryStep)
  const seq = report.frames.filter((f) => f.tick > 54 && f.tick <= 209)
  assert.deepEqual(
    seq.map((f) => f.tick),
    Array.from({ length: 155 }, (_, i) => 55 + i),
  )
  assert(seq.every((f) => f.n === 1 && f.poseIndex !== undefined))
  const active = seq.map(view)
  const moves = report.touches
    .filter((t) => t[1] === '#attack' && t[0] >= mark.start && t[0] < seq.at(-1).tick)
    .map((t) => t[0] - mark.start)
  assert.deepEqual(moves, taps)
  assert.deepEqual(
    contact.map((i) => active[i - 1][0]),
    projected,
  )
  const matched = active.filter(([anim, age], i) => anim === expected[i][0] && age === expected[i][1]).length
  const previous = [report.frames.find((f) => f.tick === mark.start), ...seq]
  const same = seq.reduce(
    (n, q, i) => n + Number(previous[i].anim === q.anim && previous[i].age === q.age),
    0,
  )
  if (mode === 'aligned') {
    assert.deepEqual(active, expected)
    assert.equal(report.film.length, 155)
    assert.equal(new Set(report.film.map((f) => f.sha256)).size, 155)
    assert.equal(same, 0)
  }
  return {
    name: report.mode,
    firstDisplaySteps: report.frames[0].n,
    equalActionAndAge: matched,
    sameAgeAdjacent: same,
    sameClipAtFourMarkers: true,
    poseClock: hash(active),
    markerOffsetInSteps: contact.map((i) => Math.round((active[i - 1][1] - expected[i - 1][1]) * 60)),
  }
}
const observations = [review(before, 'surface'), review(alignedBefore, 'aligned')]
assert.deepEqual(review(after, 'surface'), observations[0])
assert.deepEqual(
  take(before)
    .frames.filter((q) => q.tick > 54 && q.tick <= 209)
    .map(view),
  take(after)
    .frames.filter((q) => q.tick > 54 && q.tick <= 209)
    .map(view),
)
assert.equal(observations[0].firstDisplaySteps, 6)
assert.equal(observations[1].firstDisplaySteps, 1)
console.log(
  JSON.stringify(
    {
      scope:
        'Compare 155 consecutive display observations with fixed-step motion. Identical clock on both full surface runs. Short calibration on original only. No aligned D recording. No changes to game timekeeping or source.',
      reference: hash(expected),
      taps,
      contact,
      observations,
    },
    null,
    2,
  ),
)
