// Validate the optional layer independently of the gameplay and contact checks.
import assert from 'node:assert/strict'
import { readFileSync as read, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { createServer } from 'vite'
import { follow } from '../../forge/c03-r8/follow.mjs'
import { entries, summary, plan } from '../../forge/c03-r8/prepare.mjs'
import { sha } from '../../forge/c03-character-art-motion/glb.mjs'
const [host, model, B, C] = process.argv.slice(2).map((p) => realpathSync(p))
assert(C, 'node follow-guard.mjs HOST MODEL B C')
const path = 'src/animation/actions.ts',
  root = join(C, 'source')
const text = read(join(B, 'source', path), 'utf8')
const original = entries(join(B, 'source'), true),
  job = entries(root, true)
const record = JSON.parse(read(join(C, 'source.json')))
const { overlay, report, model: baked } = plan(host, model, 'follow')
assert.deepEqual({ ...report, candidate: summary(job) }, record)
const action = read(join(root, path), 'utf8')
assert.equal(follow(text), action)
assert.equal(overlay[path], action)
assert.deepEqual(
  original.filter((f) => f.name !== path),
  job.filter((f) => f.name !== path),
)
assert.deepEqual(read(join(C, 'liora.glb')), read(join(B, 'liora.glb')))
assert.deepEqual(read(join(C, 'web', 'liora.glb')), baked)
const receipt = JSON.parse(read(join(C, 'web.receipt.json')))
assert.equal(receipt.c03.sourceHash, record.candidate.sha256)
assert.deepEqual(receipt.result, summary(entries(join(C, 'web'))))
const approved = JSON.parse(read(new URL('../../forge/c03-r8/follow.json', import.meta.url)))
const rejected = []
const fail = (name, fn) => {
  assert.throws(fn, assert.AssertionError, name)
  rejected.push(name)
}
fail('unknown mode', () => plan(host, model, 'silent fallback'))
fail('changed B source', () => follow(text + '\n'))
fail('second application', () => follow(action))
for (const [label, alter] of [
  ['bad version', (q) => (q.version = 0)],
  ['negative damping', (q) => (q.rate = -2)],
  ['overshoot', (q) => (q.rate = 80)],
  ['absent fourth cut', (q) => q.curves.pop()],
  ['wrong clock start', (q) => (q.curves[0][0][0] = 0.01)],
  ['wrong clock end', (q) => (q.curves[1].at(-1)[0] = 0.52)],
  ['reordered keys', (q) => (q.curves[1][2][0] = 0.12)],
  ['nonfinite angle', (q) => (q.curves[0][0][1] = NaN)],
  ['too much lateral lag', (q) => (q.curves[0][0][2] = 0.21)],
  ['combined angle cap', (q) => (q.curves[0][0] = [0, 0.25, -0.18])],
  ['inverted lift', (q) => (q.curves[0][0][1] = -0.01)],
]) {
  const x = structuredClone(approved)
  alter(x)
  fail(label, () => follow(text, x))
}
// Exercise the actual generated TS method in isolation, not a second equation.
// Module loading uses a separate Vite cache inside the disposable copy.
const server = await createServer({
  root,
  envFile: false,
  configFile: join(root, 'vite.config.ts'),
  appType: 'custom',
  cacheDir: join(root, 'node_modules', '.c03-guard'),
  logLevel: 'error',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
const results = []
try {
  const { ActionPose } = await server.ssrLoadModule('/' + path)
  for (const hz of [10, 15, 20, 30, 60, 90, 120, 144]) {
    const a = new ActionPose(),
      dt = 1 / hz
    a.weight = 1
    const readback = () => [a.lockLift, a.lockLag]
    let count = 0,
      maxRad = 0,
      maxDelta = 0
    function tick(action, t) {
      const before = readback()
      a.followLocks(action, t, dt)
      const now = readback()
      const angle = Math.hypot(...now)
      assert(now[0] >= 0 && angle <= 0.29)
      maxDelta = Math.max(maxDelta, Math.hypot(...now.map((v, i) => v - before[i])))
      maxRad = Math.max(maxRad, angle)
      a.followLocks(action, t, 0)
      assert.deepEqual(readback(), now, 'paused')
      count++
    }
    for (const clip of ['run', 'turn', 'charge', 'heavy', 'riser', 'wheelCut', 'thrust', 'idle']) {
      tick(clip, 0.1)
      assert.deepEqual(readback(), [0, 0])
    }
    for (let k = 0; k < 4; k++) {
      const end = approved.curves[k].at(-1)[0]
      for (let i = 0; i < hz * end; i++) tick('slash' + (k + 1), i / hz)
    }
    assert(maxRad > 0.12)
    for (let i = 0; i < hz; i++) tick('charge', i / hz)
    assert.deepEqual(readback(), [0, 0], 'interruption decay')
    tick('slash1', 0)
    assert(a.lockLift > 0)
    a.weight = 0
    tick('idle', 0)
    assert.deepEqual(readback(), [0, 0], 'sheathed')
    results.push({ hz, count, maxRad: +maxRad.toFixed(6), maxChangeRad: +maxDelta.toFixed(6) })
  }
} finally {
  await server.close()
}
console.log(
  JSON.stringify(
    {
      profile: record.profile,
      model: sha(baked),
      host: record.candidate.sha256,
      curve: record.follow.curve,
      onlyTextDeltaFromB: path,
      otherSourceFiles: job.length - 1,
      rejected,
      checked:
        'Generated TS method only. Pause, links, interruption, sheathing and limits. Does not establish visual quality at these rates.',
      results,
    },
    null,
    2,
  ),
)
