import assert from 'node:assert/strict'
import { take, json } from './read.mjs'
import { sha } from '../../forge/c03-character-art-motion/glb.mjs'
const [dir, raw, build] = process.argv.slice(2)
const { r } = take(dir, true),
  b = json(build),
  data = json(raw)
assert.equal(b.review.sha256, r.web)
assert.equal(b.model, r.model)
assert.equal(data.script, '969db8642ab10afaceca262fb43794efa2e67277b4ceb1a8daca12de97602390')
assert.equal(data.runs.length, 1)
const [one] = data.runs
assert.equal(one.poseHash, r.poseHash)
assert.equal(one.frames.length, r.frames.length)
for (const [i, f] of r.frames.entries()) {
  const g = one.frames[i]
  assert.deepEqual([g.tick, g.anim, g.label], [f.tick, f.anim, f.label])
}
const labels = r.frames
  .filter((f) => f.label)
  .map((f) => ({
    step: f.step,
    anim: f.anim,
    tag: f.label,
    draws: f.draws,
    frame: f.renderer,
    sha256: r.images[f.label],
  }))
console.log(
  JSON.stringify(
    {
      variant: r.variant,
      entry: r.entry,
      stockLauncher: b.stockLauncher,
      web: r.web,
      manualClock: r.manualClock,
      start: r.start,
      loaded: r.loaded,
      errors: r.errors,
      poseCount: r.poseCount,
      poseHash: r.poseHash,
      observations: sha(JSON.stringify(r.frames)),
      labels,
      blender: data.blender,
      script: data.script,
      overlaps: one.metrics.all,
      attemptedShots: labels.length,
      android: 'NOT RUN',
      manualFeel: 'NOT RUN',
    },
    null,
    2,
  ),
)
