// Keep the successful interval separate from a blocked exit. A trusted click
// on the original stand button was never observed. Do not invent a dismount.
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
import { join } from 'node:path'
import { sha } from '../../forge/c03-character-art-motion/glb.mjs'
const states = [
  'arrival',
  'open',
  'boarding',
  'in-cabin',
  'sitting',
  'seated',
  'seat-side',
  'seat-front',
  'seat-other',
]
function occupied(r) {
  assert.equal(r.mode, 'yard')
  assert(r.manual)
  assert.equal(r.frames.length, 186)
  assert.equal(r.frames.at(-1).tick, 1083)
  assert.equal(r.frames.at(-1).busy, true)
  assert.equal(r.poseCount, 10)
  assert.deepEqual(r.faults, [])
  assert.deepEqual(
    r.panelClicks.map((q) => [q.name, q.tick, q.trusted]),
    [
      ['call', 36, true],
      ['deploy', 738, true],
      ['sit', 995, true],
    ],
  )
  assert.deepEqual(r.panelClicks.at(-1).support, [true, true, true, true])
  assert.deepEqual(
    r.marks.map((q) => q.sequence),
    states,
  )
  for (const [j, q] of r.marks.entries()) {
    assert(q.stopped && q.visible && q.grounded)
    assert.equal(q.revision, j >= 4 ? 1 : 0)
    assert.equal(q.phase, j === 4 ? 'sit' : j > 4 ? 'seated' : 'walk')
    assert.equal(q.occupied, j >= 4)
    assert.equal(q.capsule, !q.occupied)
    assert.equal(q.fixed, j > 0)
    assert.equal(q.plate, j > 0)
    assert.equal(q.footing, j === 3)
  }
  if (r.stopAtSeat) {
    assert.equal(r.state, 'PASS')
    assert.equal(r.legacyProtected, 6)
    assert.equal(r.touches.length, 12)
    return r.touches
  }
  assert.equal(r.state, 'HOLD')
  assert.equal(r.error.trim(), 'page.waitForFunction: Timeout 120000ms exceeded.')
  assert.deepEqual(r.touches.at(-1), [1083, '#m02-unified-yard-controls [data-yard="stand"]', 0, 0])
  assert.equal(r.touches.length, 13)
  assert.equal(r.legacyProtected, undefined)
  return r.touches.slice(0, -1)
}
export function compareSeat(a, b) {
  assert(b.stopAtSeat)
  assert.deepEqual(occupied(a), occupied(b))
  assert.deepEqual(a.marks, b.marks)
  assert.deepEqual(a.panelClicks, b.panelClicks)
  return {
    comparedThrough: 'occupied before stand',
    matchedInputs: 12,
    trustedControls: a.panelClicks.map((t) => t.name),
    seatedRevision: 1,
    lastTick: a.frames.at(-1).tick,
    baseline: a.stopAtSeat ? 'CUT_AT_SEAT' : 'HOLD_NO_STAND_CLICK',
    candidate: 'CUT_AT_SEAT',
    disembark: 'NOT VERIFIED',
    retraction: 'NOT VERIFIED',
    occupiedMotion: 'NOT RUN',
  }
}
export function pastAttempts(first, second, current, third) {
  const load = (folder) => JSON.parse(read(join(folder, 'capture.json')))
  const a = load(first),
    b = load(second)
  for (const [p, x] of [
    [first, a],
    [second, b],
  ]) {
    for (const k of ['mode', 'manifest', 'model', 'viewport', 'browser']) assert.deepEqual(x[k], third[k])
    assert.equal(x.state, 'HOLD')
    for (const [name, digest] of Object.entries(x.images)) {
      assert(/^[\w-]+$/.test(name))
      assert.equal(sha(read(join(p, name + '.png'))), digest)
    }
  }
  assert.equal(a.frames.length, 0)
  assert.deepEqual(a.faults, ['renderer crash'])
  assert.equal(a.touches.length, 0)
  assert.equal(b.frames.length, 189)
  assert.equal(b.frames.at(-1).tick, 1096)
  assert.equal(b.marks.at(-1).phase, 'seated')
  assert(b.error.includes("'seated' !== 'stand'"))
  assert.deepEqual(b.frames.slice(0, third.frames.length), third.frames)
  assert.deepEqual(b.marks.slice(0, third.marks.length), third.marks)
  assert.deepEqual(b.touches, third.touches)
  const bytes = read(join(second, 'poses.bin')),
    prefix = read(join(current, 'poses.bin'))
  assert.equal(b.poseHash, sha(bytes))
  assert.equal(third.poseHash, sha(prefix))
  assert(bytes.subarray(0, prefix.length).equals(prefix))
  const unequal = Object.keys(third.images).filter((k) => b.images[k] !== third.images[k])
  assert(unequal.every((k) => k.endsWith('-hud')))
  return {
    baselineRounds: 3,
    first: 'renderer crash before controls',
    second: 'seated 13 nominal intervals after gesture',
    third: 'no trusted stand click observed within 120s',
    samePrefixRenderSamples: third.frames.length,
    samePrefixSkinSamples: third.poseCount,
    differentImages: unequal,
  }
}
