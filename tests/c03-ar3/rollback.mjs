// Restore only a new, disposable copy of actions.ts. Stream unchanged source
// from the working inputs for each full R8-69 digest without duplicating a build.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync as read, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { entries, summary, fresh, save } from '../../forge/c03-r8/prepare.mjs'
import { sha } from '../../forge/c03-character-art-motion/glb.mjs'
import { json } from './read.mjs'
const [work, d, f, dest] = process.argv.slice(2)
const roots = [work, d, f].map((p) => realpathSync(p))
const tmp = fresh(dest, ...roots)
const act = 'src/animation/actions.ts',
  grip = 'src/animation/powerGrip.ts'
const patch = read(new URL('../../forge/c03-ar3/stride-on-D.patch', import.meta.url))
assert.equal(sha(patch), '56619b48c7651d47718d9dc6a18e7a3bc55a591544489bb1a3235889c602e618')
const a = json(join(d, 'audit.json')),
  b = json(join(f, 'audit.json'))
assert.equal(a.hostDigest, b.hostDigest)
assert.deepEqual(a.model, b.model)
function source(dir) {
  const path = join(dir, 'coach')
  const rows = entries(path, true)
  assert.equal(rows.length, 849)
  assert.deepEqual(
    Object.fromEntries(rows.map((r) => [r.name, r.sha256])),
    json(join(dir, 'source.manifest.json')),
  )
  const get = (name) => read(join(path, name))
  function digest(overrides = new Map()) {
    const hash = createHash('sha256')
    for (const { name, sha256 } of rows) {
      const bytes = get(name)
      assert.equal(sha(bytes), sha256)
      hash
        .update(name + '\0')
        .update(overrides.get(name) ?? bytes)
        .update('\0')
    }
    return hash.digest('hex')
  }
  return { get, digest, rows }
}
const [base, D, F] = roots.map(source)
const start = base.digest()
assert.equal(start, a.hostDigest)
assert.equal(D.digest(), a.sourceDigest)
assert.equal(F.digest(), b.sourceDigest)
for (const r of [D, F]) {
  const changed = r.rows.filter((x, i) => x.sha256 !== base.rows[i].sha256).map((x) => x.name)
  assert.deepEqual(changed, [act, grip])
  assert.deepEqual(
    r.rows.map((x) => x.name),
    base.rows.map((x) => x.name),
  )
}
// Read the admitted-input windows from the real 69 source. No combat is run.
function timing(source) {
  const beat = source.get('src/animation/beats.ts')
  const game = source.get('src/game.ts')
  const motion = source.get('src/animation/motion.ts')
  const windows = [...beat.toString().matchAll(/buffer:\s*([.0-9]+)/g)].map((m) => Number(m[1]))
  assert.deepEqual(windows, [0.225, 0.233, 0.245, 0.25])
  assert(game.includes('const ttl=Math.max(b?.buffer??.24,wait+1e-8);'))
  assert(motion.includes('this.phase = (this.phase + distance / this.span) % 1;'))
  assert(motion.includes('this.jumpLead = Math.sin(2 * Math.PI * this.phase) > 0 ? -1 : 1;'))
  return { bufferSeconds: windows, beats: sha(beat), game: sha(game), motion: sha(motion) }
}
const keptTiming = timing(base)
assert.deepEqual(timing(D), keptTiming)
assert.deepEqual(timing(F), keptTiming)
const path = join(tmp, act)
save(path, F.get(act))
const apply = (...options) => execFileSync('git', ['apply', ...options, '-'], { cwd: tmp, input: patch })
apply('--check', '--reverse')
apply('--reverse')
assert(read(path).equals(D.get(act)))
const backD = F.digest(new Map([[act, read(path)]]))
assert.equal(backD, a.sourceDigest)
apply('--check')
apply()
assert(read(path).equals(F.get(act)))
const againF = D.digest(new Map([[act, read(path)]]))
assert.equal(againF, b.sourceDigest)
const back69 = F.digest(
  new Map([
    [act, base.get(act)],
    [grip, base.get(grip)],
  ]),
)
assert.equal(back69, start)
const web = summary(entries(join(work, 'web-coach')))
assert.equal(web.sha256, a.webDigest)
const original = sha(read(join(work, 'web-coach/liora.glb')))
assert.equal(original, a.model.before)
for (const root of [d, f]) {
  assert.equal(sha(read(join(root, 'review/web/liora.glb'))), a.model.after)
  assert.deepEqual(summary(entries(join(root, 'review/web'))), json(join(root, 'build.json')).review)
}
assert.equal(start, base.digest())
console.log(
  JSON.stringify(
    {
      files: 849,
      patch: sha(patch),
      temporaryFileOnly: act,
      keptTiming,
      reverseToD: backD,
      forwardToF: againF,
      restoredHostFromTwoOriginals: back69,
      unchangedHost: start,
      unchangedWeb: web,
      originalModel: original,
      sharedReviewModel: a.model.after,
    },
    null,
    2,
  ),
)
