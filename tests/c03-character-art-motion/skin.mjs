// Export only local, private data for the offline deformation probe.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { readGLB, longLocks, sha } from '../../forge/c03-character-art-motion/glb.mjs'
const [model, dir] = process.argv.slice(2)
const data = JSON.parse(readFileSync(join(dir, 'capture.json')))
const bytes = readFileSync(model)
assert.equal(sha(bytes), data.model)
const g = readGLB(bytes),
  { main, outer } = longLocks(g)
const mask = new Uint8Array(91612)
for (const [k, l] of [...main, ...outer.flat()].entries()) {
  for (const ring of l.rings.slice(l.rings.length / 2)) for (const i of ring) mask[i] = k + 1
}
const uv = g.read(3, Float32Array),
  joints = g.read(5, Uint16Array)
const bow = Uint8Array.from(mask, (_, i) =>
  Number(joints[i * 4] === 4 && joints[i * 4 + 1] === 5 && Math.abs(uv[2 * i + 1] - 0.22) < 0.001),
)
assert.equal(
  bow.reduce((a, x) => a + x, 0),
  1040,
)
const raw = Buffer.concat([g.read(2), g.read(5), g.read(6), g.read(8), mask, bow])
writeFileSync(join(dir, 'geometry.bin'), raw, { flag: 'wx', mode: 0o600 })
