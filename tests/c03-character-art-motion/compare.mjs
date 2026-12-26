import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { sha } from '../../forge/c03-character-art-motion/glb.mjs'
const [source, target, deform, mode = 'art'] = process.argv.slice(2)
assert(['art', 'motion'].includes(mode))
const load = (path) => JSON.parse(readFileSync(path))
const a = load(join(source, 'capture.json')),
  b = load(join(target, 'capture.json')),
  skin = load(deform)
const hash = (obj) => sha(JSON.stringify(obj))
const r = (x) => Number(x.toFixed(5))
function report(dir, data) {
  const f = data.frames
  assert.equal(f.length, 155)
  const impacts = f.flatMap((x, i) => (x.hit > (f[i - 1]?.hit ?? 0) ? [i + 1] : []))
  assert.deepEqual(impacts, [14, 37, 64, 101])
  const stats = impacts.map((frame, i) => {
    const x = f[frame - 1],
      group = f.filter((q) => q.a === x.a)
    const plant = f.slice(frame - 1, frame + 2)
    // Both toes in the loaded interval [contact, contact + 2/60].
    let slide = 0
    for (const y of plant)
      for (const s of [0, 1]) {
        const from = x.toes[s],
          to = y.toes[s]
        slide = Math.max(slide, Math.hypot(from[0] - to[0], from[2] - to[2]))
      }
    const onset = group.find((t) => t.trail)
    const first = f.findIndex((t) => t.a === x.a) + 1
    return {
      frame,
      age: r(x.age),
      damage: data.hits[i][2],
      bladeTipM: x.tip.map(r),
      first,
      visibleTrail: first + group.indexOf(onset),
      drawAtTrail: r(onset.draw),
      alphaAtHit: r(x.alpha),
      stanceDropMm: r(
        1000 * (Math.max(...group.filter((t) => t.age <= x.age).map((y) => y.pelvis[1])) - x.pelvis[1]),
      ),
      peakForwardM: r(-Math.min(...group.map((y) => y.tip[2]))),
      loadedToeSlipMm: r(slide * 1000),
    }
  })
  const stable = f.filter((k) => k.draw === 1)
  const am = stable.filter(
    (x) =>
      (x.a === 'slash3' && x.age > 0.13 && x.age < 0.34) ||
      (x.a === 'slash4' && x.age > 0.17 && x.age < 0.515),
  )
  const max = (arr, fn) => Math.max(...arr.map(fn))
  const palmError = 1000 * max(stable, (k) => k.palm),
    supportError = 1000 * max(am, (k) => k.support)
  const minToe = 1000 * (Math.min(...f.flatMap((k) => k.toes.map((v) => v[1]))) - 78)
  const reach = stats.map((x) => Math.abs(x.bladeTipM[0]))
  assert(am.length > 10 && palmError < 0.01 && supportError < 4 && minToe >= -5)
  assert(max(f, (k) => k.bend) < 2.041 && max(stable, (k) => k.wrist) < 1.08)
  assert(max(stats, (k) => k.loadedToeSlipMm) < 1)
  assert.deepEqual(
    data.hits.map((k) => k[2]),
    [19, 24, 29, 34],
  )
  const views = [
    'front',
    'side',
    'back',
    'face',
    'hand',
    'braid',
    'hem',
    'court',
    'court-front',
    'court-quarter',
    'court-side',
    'court-rear',
  ]
  for (const key of ['slash', 'grip', 'strike', 'chase']) for (const i of impacts) views.push(key + '-' + i)
  const visuals = Object.fromEntries(
    views.map((name) => {
      const digest = sha(readFileSync(join(dir, name + '.png')))
      assert.equal(digest, data.files[name])
      return [name, digest]
    }),
  )
  return {
    model: data.model,
    study: data.study,
    courtIdle: data.idle.render,
    peakCalls: max(
      f.filter((x) => x.render),
      (x) => x.render[0],
    ),
    peakTriangles: max(
      f.filter((x) => x.render),
      (x) => x.render[1],
    ),
    poseHash: data.poseHash,
    inputFrames: data.taps.map((x) => x[0]),
    stats,
    maxAbsoluteTipLateralM: r(Math.max(...reach)),
    maxPalmErrorMm: r(palmError),
    maxSupportGripErrorMm: r(supportError),
    maxKneeFlexionRad: r(max(f, (k) => k.bend)),
    maxWristAngleRad: r(max(stable, (k) => k.wrist)),
    minToeAboveFloorMm: r(minToe),
    visualHashes: visuals,
  }
}
const base = report(source, a),
  candidate = report(target, b)
assert.deepEqual(a.start, b.start)
assert.deepEqual(a.study, b.study)
assert.deepEqual(a.orbit, b.orbit)
assert.deepEqual(a.idle.camera, b.idle.camera)
assert.deepEqual(a.taps, b.taps)
assert.deepEqual(a.hits, b.hits)
const camera = (d) => d.frames.map((x) => x.camera)
const gameplay = (d) =>
  d.frames.map(({ a, t, q, draw, age, hit, player, yaw }) => ({ a, t, q, draw, age, hit, player, yaw }))
assert.deepEqual(camera(a), camera(b))
assert.deepEqual(gameplay(a), gameplay(b))
assert.deepEqual(skin.models, [a.model, b.model])
assert.deepEqual(skin.motionHashes, [a.poseHash, b.poseHash])
assert.equal(skin.reversals, 0)
if (mode === 'art') {
  assert.deepEqual(a.frames, b.frames)
  assert.equal(a.poseHash, b.poseHash)
  assert.notEqual(a.model, b.model)
  for (const k of ['torsoHemLegs', 'bowTies', 'bladeAndScabbard', 'tail', 'armsCuffsHands']) {
    assert(skin.after[k].frames <= skin.before[k].frames, k)
    assert(skin.after[k].sum <= skin.before[k].sum, k)
  }
} else {
  // Same facing, fixed target, same stationary R20 court. Do not use this
  // centring test as a gameplay collision rule or apply it at sparse poses.
  assert(candidate.maxAbsoluteTipLateralM < 0.01)
  assert(candidate.stats.every((x) => x.bladeTipM[2] < -1.65))
  assert(candidate.stats.every((x, i) => Math.abs(x.bladeTipM[0]) < Math.abs(base.stats[i].bladeTipM[0])))
  assert.equal(skin.sampledFrames, 156)
  assert(skin.after.armsCuffsHands.frames < skin.before.armsCuffsHands.frames)
  assert(skin.after.armsCuffsHands.sum < skin.before.armsCuffsHands.sum)
  for (const k of ['torsoHemLegs', 'bowTies', 'bladeAndScabbard', 'tail', 'ribbons']) {
    assert.equal(skin.after[k].frames, 0, k)
  }
  assert(base.stats[0].drawAtTrail < 1 && candidate.stats[0].visibleTrail === 10)
  assert(candidate.stats.every((x) => x.drawAtTrail === 1 && x.alphaAtHit > 1))
  assert(candidate.peakCalls <= base.peakCalls)
  assert(candidate.peakTriangles <= base.peakTriangles)
}
console.log(
  JSON.stringify(
    {
      mode,
      web: {
        browser: b.browser,
        renderer: b.start.renderer,
        viewport: b.start.viewport,
        buffer: b.start.buffer,
        hz: 60,
        poses: b.frames.length,
        cameraHash: hash([a.orbit, a.idle.camera, camera(a)]),
        gameplayHash: hash(gameplay(a)),
        equalCamera: true,
        equalImpactTimes: true,
        equalPlayerTrajectory: true,
        rendering: 'Deterministic test. Intermediate GPU submissions skipped. Not a throughput test.',
      },
      base,
      candidate,
      skin: { ...skin, samples: undefined },
    },
    null,
    2,
  ),
)
