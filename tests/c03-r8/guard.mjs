// Read the three exact R8 private hosts. Verify a generated job by reconstructing
// every candidate byte and checking all donor and web files independently.
import assert from 'node:assert/strict'
import { readFileSync as read, realpathSync, writeFileSync, mkdirSync, cpSync } from 'node:fs'
import { join } from 'node:path'
import { plan, prepare, entries, fresh, summary } from '../../forge/c03-r8/prepare.mjs'
import { sha } from '../../forge/c03-character-art-motion/glb.mjs'
const [r8, c03, p54, donor, B, P54, tmp] = process.argv.slice(2).map((p) => p)
assert(tmp, 'node guard.mjs R8_CLEAN R8_C03 R8_P54 R20_GLB JOB_B JOB_P54 NEW_NEGATIVE_TEST_DIR')
const [raw, control, p0] = [r8, c03, p54].map((p) => realpathSync(p))
const work = fresh(tmp, raw, control, p0, realpathSync(B), realpathSync(P54))
const sources = [raw, control, p0]
const verify = (host, job) => {
  const { before, model, overlay, report } = plan(host, donor)
  if (job) {
    const src = join(job, 'source'),
      newFiles = entries(src, true)
    assert.deepEqual({ ...report, candidate: summary(newFiles) }, JSON.parse(read(join(job, 'source.json'))))
    assert.equal(newFiles.length, before.length + 1)
    assert.deepEqual(model, read(join(job, 'liora.glb')))
    for (const path of new Set([...before.map((f) => f.name), ...Object.keys(overlay)])) {
      const bytes = Object.hasOwn(overlay, path) ? Buffer.from(overlay[path]) : read(join(host, path))
      assert(sha(bytes) === sha(read(join(src, path))), path)
    }
    const receipt = JSON.parse(read(join(job, 'web.receipt.json')))
    const files = entries(join(job, 'web'))
    assert.deepEqual(receipt.result, summary(files))
    assert.equal(receipt.c03.sourceHash, summary(newFiles).sha256)
    assert.equal(receipt.source.c03Model.sha256, sha(model))
    assert.equal(receipt.source.c03Model.donor.sha256, report.model.original)
    assert.deepEqual(read(join(job, 'web/liora.glb')), model)
    assert.deepEqual(
      files.filter((f) => f.name !== 'liora.glb'),
      entries(join(job, 'original-web')).filter((f) => f.name !== 'liora.glb'),
    )
  }
  return {
    profile: report.profile,
    host: report.source,
    unchanged: report.unchanged.files,
    compared: job ? 'full tree + web' : 'in-memory overlay',
    effects: report.effects,
  }
}
const verified = sources.map((s, i) => verify(s, [null, B, P54][i]))
assert.deepEqual(
  verified.map((v) => v.profile),
  ['R8-clean', 'R8-c8c6189', 'R8-P0-54'],
)
assert.equal(verified[0].effects.prior, verified[2].effects.prior)
assert.notEqual(verified[0].effects.prior, verified[1].effects.prior)
assert.equal(verified[0].effects.both, verified[1].effects.both)
mkdirSync(work, { mode: 0o700 })
const rejected = []
const fail = (label, fn, expected) => {
  assert.throws(fn, expected)
  rejected.push(label)
}
fail('existing output', () => prepare(control, donor, B), /fresh private/)
fail('nested output', () => fresh(join(control, 'c03-qa'), control), /fresh private/)
fail('second application', () => plan(join(B, 'source'), donor), /unreviewed source/)
fail('already baked donor', () => plan(control, join(B, 'liora.glb')), /strictly equal/)
const stray = join(work, 'shifted-source')
cpSync(control, stray, { recursive: true, filter: (path) => !path.includes('/node_modules') })
for (const path of [
  'src/effects.ts',
  'src/game.ts',
  'src/main.ts',
  'src/controls.ts',
  'src/physics.ts',
  'src/animation/beats.ts',
]) {
  const dst = join(stray, path)
  writeFileSync(dst, Buffer.concat([read(dst), Buffer.from('\n')]))
  fail('shifted ' + path, () => plan(stray, donor), /unreviewed source/)
  writeFileSync(dst, read(join(control, path)))
}
assert.deepEqual(entries(stray, true), entries(control, true))
console.log(JSON.stringify({ verified, rejected }, null, 2))
