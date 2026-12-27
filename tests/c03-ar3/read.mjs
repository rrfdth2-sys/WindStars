// Validate completed recordings, including the original D capture whose
// post-capture check assumed the two draws of the shadow-free portrait view.
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
import { join } from 'node:path'
import { sha } from '../../forge/c03-character-art-motion/glb.mjs'
export const json = (p) => JSON.parse(read(p))
export function take(folder, world) {
  const r = json(join(folder, 'capture.json')),
    bytes = read(join(folder, 'poses.bin'))
  assert.equal(r.model, 'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826')
  assert.equal(sha(bytes), r.poseHash)
  assert.equal(r.frames.length, r.poseCount)
  assert.equal(bytes.length, r.frames.length * 65 * 64)
  assert(new Float32Array(Uint8Array.from(bytes).buffer).every(Number.isFinite))
  for (const [i, row] of r.frames.entries()) assert.equal(row.poseIndex, i)
  if (world) {
    assert.equal(r.entry, 'https://appassets.androidplatform.net/index.html')
    assert.deepEqual(r.errors, [])
    assert.deepEqual([r.start.bones, r.start.clips, r.start.quality, r.start.services], [65, 28, 1, 3])
    assert(r.start.forgeClosed && r.start.skills && r.manualClock)
    assert.equal(r.poseCount, 39)
    assert.equal(Object.keys(r.images).length, 11)
    let tick = 0
    for (const f of r.frames) {
      tick += f.n
      assert.equal(f.tick, tick)
      assert.equal(f.step, r.start.buffer + tick)
      assert(f.closed && f.uploads === 1 && f.renderer.calls > 0 && f.renderer.triangles > 0)
      if (f.label) {
        assert.deepEqual(f.draws, [
          [1, 2, 338404],
          [1, 1, 169202],
        ])
        assert.equal(sha(read(join(folder, f.label + '.png'))), r.images[f.label])
      }
    }
    for (const [label, anim] of Object.entries({
      idle: 'idle',
      'run-a': 'run',
      'run-b': 'run',
      jump: 'jump',
      'fall-b': 'fall',
      'late-fall': 'fall',
      land: 'land',
    }))
      assert.equal(r.frames.find((f) => f.label === label)?.anim, anim)
  } else {
    assert.equal(r.mode, 'flat-60')
    assert.equal(r.steps, 454)
    assert.equal(r.poseCount, 53)
    assert.deepEqual([...new Set(r.frames.filter((f) => f.anim === 'jump').map((f) => f.lead))], [1, -1])
  }
  return { r, bytes }
}
