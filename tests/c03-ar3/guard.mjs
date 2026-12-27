// Read back both private sources and exercise just the changed method.
// These method call rates are independent of game step and hardware fps.
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve, join } from 'node:path'
import { createServer } from 'vite'
import { entries, summary } from '../../forge/c03-r8/prepare.mjs'
import { pose, stride } from '../../forge/c03-ar3/pose.mjs'
import { sha } from '../../forge/c03-character-art-motion/glb.mjs'
import { json } from './read.mjs'
const [d, f] = process.argv.slice(2).map((v) => resolve(v))
const path = 'src/animation/actions.ts'
function source(dir) {
  const files = entries(join(dir, 'coach'), true)
  const audit = json(join(dir, 'audit.json'))
  assert.deepEqual(
    Object.fromEntries(files.map((m) => [m.name, m.sha256])),
    json(join(dir, 'source.manifest.json')),
  )
  assert.equal(files.length, 849)
  const built = json(join(dir, 'build.json'))
  const web = entries(join(dir, 'review/web'))
  assert.deepEqual(summary(web), built.review)
  assert.equal(built.source, audit.sourceDigest)
  assert.equal(built.model, audit.model.after)
  assert.equal(sha(read(join(dir, 'review/web/liora.glb'))), built.model)
  return { files, web, audit, built, ts: read(join(dir, 'coach', path), 'utf8') }
}
const a = source(d),
  b = source(f)
assert.deepEqual(
  a.files.filter((m) => m.name !== path),
  b.files.filter((m) => m.name !== path),
)
assert.deepEqual(a.audit.preserved, b.audit.preserved)
assert.deepEqual(a.audit.model, b.audit.model)
assert.deepEqual(
  a.web.filter((m) => !m.name.startsWith('assets/') && m.name !== 'index.html'),
  b.web.filter((m) => !m.name.startsWith('assets/') && m.name !== 'index.html'),
)
assert.equal(pose(a.ts), b.ts)
const patch = read(new URL('../../forge/c03-ar3/stride-on-D.patch', import.meta.url))
for (const [dir, options] of [
  [d, []],
  [f, ['--reverse']],
]) {
  execFileSync('git', ['apply', '--check', ...options, '-'], { cwd: join(dir, 'coach'), input: patch })
}
const rejected = []
for (const [label, alter] of [
  ['negative lift', (x) => (x.run[0] = -1)],
  ['over-limit angle', (x) => (x.jump = [0.25, 0.18])],
  ['over-limit lag', (x) => (x.land[1] = 0.181)],
  ['missing run', (x) => delete x.run],
  ['unapproved fall', (x) => (x.fall = [0.1, 0])],
  ['sword change', (x) => (x.slash1 = [0.1, 0.1])],
  ['invalid phase', (x) => (x.phaseOffset = NaN)],
  ['invalid gain', (x) => (x.swingGain = 1.5)],
  ['non-finite tuple', (x) => (x.jump[0] = Infinity)],
]) {
  const test = structuredClone(stride)
  alter(test)
  assert.throws(() => pose(a.ts, test))
  rejected.push(label)
}
assert.throws(() => pose(b.ts))
rejected.push('double application')
const field = (text, key) => text.split('\n').find((l) => l.startsWith('const ' + key + ':'))
assert.equal(field(a.ts, 'lockMotion'), field(b.ts, 'lockMotion'))
const hair = (t) => JSON.parse(field(t, 'hairMotion').split('=')[1].slice(0, -1))
const targets = hair(a.ts),
  after = hair(b.ts)
assert.deepEqual(after, { ...targets, run: stride.run, jump: stride.jump, land: stride.land })
const root = join(f, 'coach')
const v = await createServer({
  root,
  envFile: false,
  configFile: false,
  appType: 'custom',
  cacheDir: join(root, 'node_modules', '.ar3'),
  logLevel: 'error',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
  define: { __WS_PRIVATE_CREEK__: 'false', __WS_PRIVATE_FACADES__: 'false' },
})
const checks = []
try {
  const { ActionPose } = await v.ssrLoadModule('/' + path)
  for (const hz of [10, 15, 30, 60, 120]) {
    const dt = 1 / hz
    const actor = new ActionPose()
    const pair = () => [actor.motionLift, actor.motionLag]
    let count = 0,
      peak = 0,
      speed = 0
    for (const lead of [1, -1]) {
      for (const action of ['idle', 'start', 'run', 'jump', 'air', 'fall', 'land', 'idle']) {
        for (let k = 0; k < hz; k++) {
          const m = { phase: (k * dt * 1.71) % 1, contact: 0.27, jumpLead: lead }
          const prev = pair()
          actor.followMotion(action, dt, m)
          const [x, z] = pair()
          assert(x >= 0 && x <= 0.25 && Math.abs(z) <= 0.18 && Math.hypot(x, z) <= 0.29)
          peak = Math.max(peak, Math.hypot(x, z))
          speed = Math.max(speed, Math.hypot(x - prev[0], z - prev[1]))
          actor.followMotion(action, 0, m)
          assert.deepEqual(pair(), [x, z])
          count++
        }
        if (action === 'idle') assert.deepEqual(pair(), [0, 0])
        if (action === 'jump') assert(Math.abs(pair()[1] - stride.jump[1] * lead) < 1e-7)
      }
    }
    checks.push({ hz, updates: count, peakRad: +peak.toFixed(6), maxDeltaRad: +speed.toFixed(6) })
  }
} finally {
  await v.close()
}
console.log(
  JSON.stringify(
    {
      D: a.audit.sourceDigest,
      F: b.audit.sourceDigest,
      changed: [path],
      unchanged: 848,
      unchangedModel: a.built.model,
      unchangedCuts: true,
      unchangedFall: true,
      unchangedTiming: true,
      patch: sha(patch),
      forwardReverseCheck: true,
      webByteDelta: b.built.review.bytes - a.built.review.bytes,
      rejected,
      checks,
      paused: true,
      idleReset: true,
    },
    null,
    2,
  ),
)
