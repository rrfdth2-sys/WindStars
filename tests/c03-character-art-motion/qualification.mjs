// Rebuild the compact evidence from the private test outputs. No mesh,
// textures, poses, browser recordings, binary data or local paths are emitted.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
const [original, qa, folder, tag] = process.argv.slice(2)
assert(original && qa && folder && tag)
const sha = (b) => createHash('sha256').update(b).digest('hex')
const get = (...path) => readFileSync(join(folder, ...path))
const doc = (...path) => JSON.parse(get(...path))
const roots = [original, qa]
const pair = ['base', tag]
const metric = doc(tag + '-court.json')
const parts = [metric.base, metric.candidate]
const round = (n) => +n.toFixed(6)
function arm(profile, side) {
  const buf = readFileSync(join(roots[side], 'public/liora.glb'))
  assert.equal(sha(buf), parts[side].model)
  const meta = JSON.parse(buf.toString('utf8', 20, 20 + buf.readUInt32LE(12)))
  const nodes = meta.nodes
  const parents = new Map(nodes.flatMap((n, i) => (n.children ?? []).map((k) => [k, i])))
  const matrices = get(profile, 'poses.bin')
  assert.equal(sha(matrices), parts[side].poseHash)
  // These R20 bind joints have translations only. The recorded matrices map
  // bind-space points to world space relative to the actual root each tick.
  const joint = (name) => {
    const joints = meta.skins[0].joints
    const index = joints.findIndex((j) => nodes[j].name === name)
    assert(index >= 0)
    const p = [0, 0, 0, 1]
    for (let k = joints[index]; k !== undefined; k = parents.get(k)) {
      const node = nodes[k]
      assert(!node.rotation && !node.scale && !node.matrix)
      node.translation?.forEach((x, j) => (p[j] += x))
    }
    return Array.from({ length: 156 }, (_, t) =>
      [0, 1, 2].map((axis) =>
        p.reduce(
          (sum, x, i) => sum + x * matrices.readFloatLE(((t * 65 + index) * 16 + i * 4 + axis) * 4),
          0,
        ),
      ),
    )
  }
  const hand = joint('hand-1'),
    elbow = joint('fore-1'),
    shoulder = joint('arm-1')
  const span = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]))
  const variation = (a, b) => {
    const values = a.map((p, i) => span(p, b[i]))
    return round(1000 * (Math.max(...values) - Math.min(...values)))
  }
  const assess = (p) => {
    const rows = p.slice(1, 49)
    let sum = 0
    for (let i = 1; i < rows.length - 1; i++)
      rows[i].forEach((x, j) => (sum += (rows[i - 1][j] - 2 * x + rows[i + 1][j]) ** 2))
    return {
      peakSpeedMps: round(60 * Math.max(...rows.slice(1).map((x, i) => span(x, rows[i])))),
      secondDifferenceRms: round(Math.sqrt(sum / (rows.length - 2))),
    }
  }
  const lengths = [variation(shoulder, elbow), variation(elbow, hand)]
  // Bound the reconstruction error in units of Float32 last place at
  // the actual world coordinates. See cadence.mjs for the local check.
  const world = Math.max(...doc(profile, 'capture.json').frames.flatMap((r) => r.player.map(Math.abs)))
  const resolutionMm = 1000 * 2 ** (Math.floor(Math.log2(world)) - 23)
  assert(lengths.every((n) => n < 4 * resolutionMm))
  return {
    first48Frames: { elbow: assess(elbow), hand: assess(hand) },
    skinMatrixUlpMm: round(resolutionMm),
    boneLengthRangeMm: lengths,
  }
}
const leftArm = pair.map(arm)
assert(Math.max(...leftArm[1].boneLengthRangeMm) <= Math.max(...leftArm[0].boneLengthRangeMm))
const film = pair.map((profile, which) => {
  const key = 'film-' + profile
  const record = doc(key, 'film.json')
  assert.equal(record.model, parts[which].model)
  assert.equal(record.frames.length, 155)
  assert.equal(record.checksums.length, 155)
  assert.deepEqual(record.taps, parts[which].inputFrames)
  assert.deepEqual(
    record.hits,
    parts[which].stats.map((m, i) => [m.frame, 'slash' + (i + 1), m.damage]),
  )
  const sizes = []
  for (const [i, hash] of record.checksums.entries()) {
    const raw = get(key, String(i + 1).padStart(3, '0') + '.png')
    assert.equal(sha(raw), hash)
    const w = raw.readUInt32BE(16),
      h = raw.readUInt32BE(20)
    if (w !== sizes.at(-1)?.width || h !== sizes.at(-1)?.height)
      sizes.push({ start: i + 1, width: w, height: h })
  }
  return {
    samples: record.frames.length,
    taps: record.taps,
    hits: record.hits,
    view: record.view,
    sizes,
    states: sha(JSON.stringify(record.frames)),
    pictures: sha(JSON.stringify(record.checksums)),
  }
})
assert.deepEqual({ ...film[0], pictures: null }, { ...film[1], pictures: null })
assert.notEqual(film[0].pictures, film[1].pictures)
const production = pair.map((profile, i) => {
  const key = 'prod-' + profile
  const rec = doc(key, 'entry.json')
  assert.equal(rec.model, parts[i].model)
  assert.equal(sha(readFileSync(join(roots[i], 'dist/sw.js'))), rec.worker)
  assert.equal(sha(readFileSync(join(roots[i], 'dist/liora.glb'))), rec.model)
  assert.deepEqual(rec.errors, [])
  assert.deepEqual(
    rec.rows.map((r) => r.offline),
    [false, true],
  )
  for (const r of rec.rows) {
    assert.equal(r.offline, r.viaServiceWorker)
    assert.match(r.label, /命中 1/)
    assert.equal(r.screen, sha(get(key, r.offline ? 'offline.png' : 'entry.png')))
  }
  return rec
})
const skin = doc('skin-' + tag + '.json')
const { samples, ...compact } = skin
assert.deepEqual(compact, metric.skin)
assert.deepEqual(
  samples.map((x) => x.frame),
  Array.from({ length: 156 }, (_, i) => i),
)
for (const k of ['torsoHemLegs', 'armsCuffsHands', 'ribbons', 'tail', 'bladeAndScabbard', 'bowTies']) {
  assert(skin.after[k].frames <= skin.before[k].frames, k)
  assert(skin.after[k].sum <= skin.before[k].sum, k)
}
const armOverlaps = samples
  .filter((s) => s.before.armsCuffsHands || s.after.armsCuffsHands)
  .map((s) => [s.frame, s.before.armsCuffsHands, s.after.armsCuffsHands])
const suites = {}
for (const [name, count] of Object.entries({
  c06: 100,
  'c03-drive': 16,
  'c03-obstacles': 1,
  'c03-court': 7,
  'c03-court-charge': 2,
  'c03-orbit': 3,
  'c03-handoff': 6,
})) {
  const key = name === 'c03-handoff' ? 'rail-' + tag : tag + '-' + name
  const log = get(key + '.log').toString()
  const pass = log.split('\n').filter((line) => line.startsWith('PASS ')).length
  const hashes = roots.map((r) => sha(readFileSync(join(r, 'tests', name + '.mjs'))))
  assert.equal(hashes[0], hashes[1])
  assert(!/Error:|TimeoutError|^FAIL/m.test(log), name)
  assert.equal(pass, count, name)
  suites[name] = { pass, testSource: hashes[0] }
}
const rig = get(tag + '-rig.log').toString()
const pass = [...rig.matchAll(/ℹ pass (\d+)/g)].map((x) => Number(x[1]))
assert.deepEqual(pass, [19, 2, 6])
assert.deepEqual(
  [...rig.matchAll(/ℹ fail (\d+)/g)].map((x) => Number(x[1])),
  [0, 0, 0],
)
assert.equal(get(tag + '-tsc.log').length, 0)
assert.match(get(tag + '-vite.log').toString(), /built in/)
console.log(
  JSON.stringify(
    {
      production,
      film,
      method:
        'Arm points in metres relative to the root at 60 Hz. First 48 frames through the second cut. Reconstructed bone length range across idle and all 155 samples. Direct local checks appear in timing.json.',
      leftArm,
      armOverlapsHeader: ['frame', 'R20 lower lock triangles touching arm group', 'candidate'],
      armOverlaps,
      rigPass: pass,
      suites,
      notRun: [
        'Windows PC',
        'Android hardware',
        'Mobile GPU throughput, power and temperature',
        'R8 full world',
        'APK packaging',
      ],
    },
    null,
    2,
  ),
)
