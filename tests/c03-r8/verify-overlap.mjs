// Emit counters and hashes only. A surface crossing is neither a penetration
// depth nor a visible-pixel metric. Joined crown and authored clump overlaps
// are not classified as clothing intersections.
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
import { join } from 'node:path'
import { sha } from '../../forge/c03-character-art-motion/glb.mjs'
const [input, ...folders] = process.argv.slice(2)
assert(input && folders.length, 'node verify-overlap.mjs REPORT CAPTURE_DIR ...')
const load = (p) => JSON.parse(read(p))
const data = load(input)
assert.equal(data.script, sha(read(new URL('./overlap.py', import.meta.url))))
assert.equal(data.lowerHairTriangles, 5680)
assert.equal(data.runs.length, folders.length)
const aggregate = (rows) => {
  const combined = {
    frames: rows.length,
    reversals: rows.reduce((n, row) => n + row.reversals, 0),
    overlaps: {},
  }
  if (rows.length) {
    for (const k of Object.keys(rows[0].overlaps)) {
      const vals = rows.map((r) => r.overlaps[k])
      combined.overlaps[k] = {
        frames: vals.filter((x) => x > 0).length,
        sum: vals.reduce((x, y) => x + y, 0),
        max: Math.max(...vals),
      }
    }
  }
  return combined
}
const report = {
  scope:
    'Triangle surface intersections per pose, lower 27 clumps. Counts distinct hair triangles within each group. Other locks include authored overlap.',
  blender: data.blender,
  script: data.script,
  lowerHairTriangles: data.lowerHairTriangles,
  clumps: data.clumps,
  runs: [],
}
const cases = [
  'movement',
  'chargeAndRelease',
  'plunge',
  'driveAndThrust',
  'airAndReset',
  'camera',
  'otherViews',
]
const groups = ['armsCuffsHands', 'bowTies', 'torsoHemLegs', 'tail', 'ribbons', 'bladeAndScabbard']
for (const [i, r] of data.runs.entries()) {
  const folder = folders[i],
    info = load(join(folder, 'capture.json'))
  const bytes = read(join(folder, 'poses.bin'))
  assert.equal(r.poseHash, info.poseHash)
  assert.equal(r.model, info.model)
  assert.equal(sha(bytes), r.poseHash)
  const sample = Array.isArray(info.frames)
    ? info.frames.filter((x) => x.poseIndex !== undefined)
    : load(join(folder, 'samples.json'))
  assert.equal(r.frames.length, sample.length)
  assert.equal(sample.length * 65 * 64, bytes.length)
  const transposed = Buffer.alloc(65 * 64)
  for (const [j, row] of r.frames.entries()) {
    assert.equal(row.tick, sample[j].tick)
    assert.equal(row.anim, sample[j].anim)
    assert.equal(row.label ?? null, sample[j].label ?? null)
    for (let k = 0; k < 65; k++)
      for (let n = 0; n < 16; n++)
        transposed.writeUInt32LE(
          bytes.readUInt32LE((j * 65 + k) * 64 + 4 * n),
          k * 64 + (n % 4) * 16 + (n >> 2) * 4,
        )
    assert.equal(sha(transposed), row.digest)
    assert.equal(row.reversals, 0)
  }
  const { frames, reversals, overlaps } = aggregate(r.frames)
  assert.deepEqual({ count: frames, reversals, overlaps }, r.metrics.all)
  const subset = {
    mode: info.mode ?? 'field',
    model: r.model,
    poseHash: r.poseHash,
    frames,
    reversals,
    overlaps,
  }
  if (r.metrics.fourCuts) {
    // A display timestamp need not advance exactly one fixed simulation
    // step. In a production recording the input marker defines the interval.
    // Native fixed-step recordings still use the original slash1 boundary.
    const mark = info.marks?.find((m) => m.sequence === 'four-cuts' && m.renderEveryStep)
    const cuts =
      subset.mode === 'field'
        ? sample.findIndex((row) => row.anim === 'slash1') - 1
        : sample.findIndex((row) => row.tick === mark.start)
    assert(cuts >= 0)
    if (subset.mode !== 'field') {
      assert.equal(mark.renderEveryStep, true)
      assert.deepEqual(
        sample.slice(cuts, cuts + 156).map((row) => row.tick),
        Array.from({ length: 156 }, (_, i) => mark.start + i),
      )
    }
    const chain = r.frames.slice(cuts, cuts + 156)
    const test = aggregate(chain)
    assert.equal(test.frames, 156)
    assert.deepEqual(
      { count: test.frames, reversals: test.reversals, overlaps: test.overlaps },
      r.metrics.fourCuts,
    )
    subset.fourCuts = {
      frames: 156,
      overlaps: test.overlaps,
      armContactSteps: chain.flatMap((row, k) => (row.overlaps.armsCuffsHands ? [k] : [])),
    }
    subset.outsideChain = aggregate([...r.frames.slice(0, cuts), ...r.frames.slice(cuts + 156)])
  }
  subset.bySection = Object.fromEntries(
    cases
      .filter((k) => r.metrics[k])
      .map((k) => {
        const section = r.metrics[k]
        return [
          k,
          {
            frames: section.count,
            contacts: Object.fromEntries(
              groups.filter((g) => section.overlaps[g].frames).map((g) => [g, section.overlaps[g].frames]),
            ),
          },
        ]
      }),
  )
  if (subset.mode === 'native-seat') {
    assert.equal(info.state, 'HOLD')
    assert.equal(frames, 129)
    assert.equal(sample[0].tick, 964)
    assert.equal(sample.at(-1).tick, 1092)
    for (const [j, row] of sample.entries()) assert.equal(row.tick, j + 964)
    subset.parentPoseHash = info.parentPoseHash
    subset.byObservedPhase = Object.fromEntries(
      ['before', 'sit', 'seated', 'stand', 'after'].map((phase) => {
        const a = aggregate(r.frames.filter((_, j) => sample[j].phase === phase))
        const contacts = Object.fromEntries(
          groups.filter((k) => a.overlaps[k].frames).map((k) => [k, a.overlaps[k]]),
        )
        return [phase, { frames: a.frames, contacts }]
      }),
    )
    assert.deepEqual(
      Object.values(subset.byObservedPhase).map((v) => v.frames),
      [31, 26, 5, 26, 41],
    )
  }
  if (subset.mode === 'field') {
    const actions = [...new Set(r.frames.map((row) => row.anim))]
    assert(actions.every((name) => /^[a-zA-Z0-9]+$/.test(name)))
    subset.armByAction = Object.fromEntries(
      actions.map((name) => {
        const x = aggregate(r.frames.filter((row) => row.anim === name))
        const { frames: contacts, sum } = x.overlaps.armsCuffsHands
        return [name, { sampled: x.frames, contacts, sum }]
      }),
    )
  }
  if (subset.mode !== 'field')
    subset.viewContacts = r.frames.flatMap((row) => {
      if (!row.label) return []
      const names = groups.filter((k) => row.overlaps[k])
      return names.length ? [[row.label, ...names]] : []
    })
  if (['surface', 'aligned', 'crystal', 'yard'].includes(subset.mode)) {
    subset.intersectedTrianglesPerView = Object.fromEntries(
      r.frames
        .filter((q) => q.label && groups.some((name) => q.overlaps[name] > 0))
        .map((q) => [
          q.label,
          Object.fromEntries(
            groups.filter((name) => q.overlaps[name] > 0).map((name) => [name, q.overlaps[name]]),
          ),
        ]),
    )
  }
  report.runs.push(subset)
}
if (report.runs.length >= 3 && report.runs[0].mode === 'field') {
  const [base, b, c] = report.runs
  assert.deepEqual(b.outsideChain, c.outsideChain)
  assert.equal(b.model, c.model)
  assert.notEqual(base.model, c.model)
  assert(b.fourCuts.overlaps.armsCuffsHands.frames < base.fourCuts.overlaps.armsCuffsHands.frames)
  assert(c.fourCuts.overlaps.armsCuffsHands.frames < b.fourCuts.overlaps.armsCuffsHands.frames)
  for (const k of groups)
    assert(c.fourCuts.overlaps[k].sum <= b.fourCuts.overlaps[k].sum, 'worse than B ' + k)
}
if (report.runs.length === 4 && report.runs[0].mode === 'field') {
  const [, b, c, d] = report.runs
  assert.equal(c.model, d.model)
  for (const k of groups) {
    assert(d.fourCuts.overlaps[k].sum <= c.fourCuts.overlaps[k].sum, 'four-cut regression ' + k)
  }
  for (const k of ['armsCuffsHands', 'torsoHemLegs', 'bladeAndScabbard', 'ribbons']) {
    assert(d.overlaps[k].sum < b.overlaps[k].sum, 'whole field without reduction ' + k)
  }
}
console.log(JSON.stringify(report, null, 2))
