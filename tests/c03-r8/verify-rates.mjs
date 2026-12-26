// Original e74 cadence probe plus read-only 65-joint samples. No render-cost
// conclusion can be drawn from the independent pose sampling frequencies.
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
import { join } from 'node:path'
import { sha } from '../../forge/c03-character-art-motion/glb.mjs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
const [skin, B, C, D] = process.argv.slice(2)
assert(D, 'node verify-rates.mjs BLENDER_REPORT B C D')
const roots = [B, C, D],
  take = (p) => JSON.parse(read(p))
const inspect = fileURLToPath(new URL('./verify-overlap.mjs', import.meta.url))
const out = spawnSync(process.execPath, [inspect, skin, ...roots], {
  stdio: ['ignore', 'pipe', 'inherit'],
  encoding: 'utf8',
})
assert.equal(out.status, 0)
const verified = JSON.parse(out.stdout)
const source = take(skin)
const checks = roots.map((folder) => {
  const { captures, ...result } = take(join(folder, 'observed.json'))
  const info = take(join(folder, 'capture.json'))
  assert.equal(info.benchmark, sha(JSON.stringify(result)))
  assert.equal(info.frames.length, 656)
  assert.equal(captures.length, 656)
  assert.equal(sha(Buffer.concat(captures.map((q) => Buffer.from(q.raw, 'base64')))), info.poseHash)
  for (let i = 0; i < captures.length; i++) {
    const { raw, ...row } = captures[i]
    assert.deepEqual({ ...row, poseIndex: i }, info.frames[i])
  }
  return { result, info, skin: read(join(folder, 'poses.bin')) }
})
const b = checks[0]
for (const current of checks.slice(1)) {
  assert.deepEqual(current.info.frames, b.info.frames)
  assert.deepEqual(current.result, b.result)
  const changed = new Set()
  for (let i = 0; i < b.skin.length; i += 64) {
    if (!b.skin.subarray(i, i + 64).equals(current.skin.subarray(i, i + 64))) changed.add((i / 64) % 65)
  }
  assert.deepEqual(
    [...changed].sort((x, y) => x - y),
    [4, 5],
  )
}
const { windows, boneProbe } = b.result
assert.deepEqual(
  windows.map((x) => x.firstLinkedAgeTick),
  [5, 7, 10],
)
const rates = b.result.runs.map(({ hz, contacts, maxGripMm, maxSupportMm, idle }) => {
  assert.deepEqual(
    contacts.map((x) => x.at),
    [14, 37, 64, 101],
  )
  assert(idle)
  const rows = b.info.frames.flatMap((x, i) => (x.hz === hz ? [i] : []))
  const arms = source.runs.map((run) => {
    const a = rows.map((i) => run.frames[i].overlaps.armsCuffsHands)
    return { frames: a.filter((x) => x > 0).length, max: Math.max(...a), sum: a.reduce((m, y) => m + y, 0) }
  })
  assert.equal(arms[2].sum, 0)
  return { hz, count: rows.length, maxGripMm, maxSupportMm, arms }
})
for (const k of ['torsoHemLegs', 'armsCuffsHands', 'tail', 'ribbons', 'bowTies', 'bladeAndScabbard'])
  assert.equal(verified.runs[2].overlaps[k].frames, 0)
console.log(
  JSON.stringify(
    {
      scope:
        'R20 cadence harness, fixed simulation at 60 Hz. No GPU timing. The 120 Hz check samples both poses in each simulation step.',
      order: ['B', 'C', 'D'],
      perRun: b.info.frames.length,
      benchmark: b.info.benchmark,
      onlyDifferingJoints: [4, 5],
      windows,
      boneProbe,
      commands: [0, 23, 48, 75],
      contactSteps: [14, 37, 64, 101],
      rates,
      blender: source.blender,
      script: source.script,
      totals: verified.runs.map(({ poseHash, overlaps, reversals }) => ({ poseHash, overlaps, reversals })),
    },
    null,
    2,
  ),
)
