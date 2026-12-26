// Keep the upstream R8 build and its receipt untouched. Materialize a second,
// separately identified review directory from an audited build plus baked GLB.
import assert from 'node:assert/strict'
import { readFileSync as read, realpathSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { sha } from '../c03-character-art-motion/glb.mjs'
import { entries, fresh, save, summary } from './prepare.mjs'
const [job, base] = process.argv.slice(2).map((p) => realpathSync(p))
assert(job && base, 'node assemble.mjs PRIVATE_JOB REFERENCE_WEB')
const json = (p) => JSON.parse(read(p))
const report = json(join(job, 'source.json')),
  origin = join(job, 'original-web')
const targets = {
  'R8-c8c6189': '702ffd66be297602fcedd1a36360d513b10940f0d348a2144ede69025f69803b',
  'R8-clean': '72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d',
  'R8-P0-54': '957d26f7391dfa9db045e61dad8312ba9a2ae423a18bec48e89c02b689c3089c',
}
assert.deepEqual(summary(entries(join(job, 'source'), true)), report.candidate)
const input = entries(base),
  rebuilt = entries(origin)
const receipt = json(origin + '.receipt.json'),
  baseline = json(base + '.receipt.json')
assert.deepEqual(summary(input), baseline.result)
assert.equal(baseline.result.sha256, targets[report.profile])
assert.deepEqual(receipt.source, baseline.source)
assert.equal(receipt.scope, 'ISOLATED WEB ONLY')
assert.deepEqual(summary(rebuilt), receipt.result)
const retained = ({ name }) => !name.startsWith('assets/') && !['sw.js', 'index.html'].includes(name)
assert.deepEqual(rebuilt.filter(retained), input.filter(retained))
assert.equal(rebuilt.length, input.length)
const model = read(join(job, 'liora.glb'))
assert.equal(sha(model), 'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826')
assert.equal(sha(model), report.model.candidate)
assert.equal(sha(read(join(origin, 'liora.glb'))), report.model.original)
assert.equal(receipt.source.c03Model.sha256, report.model.original)
const out = fresh(join(job, 'web'), base, origin)
assert(!existsSync(out + '.receipt.json'))
assert(!rebuilt.some((f) => f.name === 'sw.js'), 'Build shell only after baking in a separate directory')
mkdirSync(out, { mode: 0o700 })
for (const file of rebuilt) {
  const body = read(join(origin, file.name))
  assert.equal(sha(body), file.sha256)
  save(join(out, file.name), file.name === 'liora.glb' ? model : body)
}
const output = entries(out),
  other = (f) => f.name !== 'liora.glb'
assert.deepEqual(output.filter(other), rebuilt.filter(other))
const cost = (lst, dir) => {
  const scripts = lst.filter((f) => f.name.endsWith('.js'))
  return {
    count: scripts.length,
    bytes: scripts.reduce((n, f) => n + f.bytes, 0),
    gzip: scripts.reduce((n, f) => n + gzipSync(read(join(dir, f.name))).length, 0),
  }
}
const a = cost(input, base),
  b = cost(output, out)
const evidence = {
  profile: report.profile,
  sourceHash: report.candidate.sha256,
  baseline: baseline.result,
  rebuilt: receipt.result,
  result: summary(output),
  unchangedStatic: summary(output.filter((f) => retained(f) && other(f))),
  sourceGLB: report.model.original,
  bakedGLB: sha(model),
  glbDelta: report.model.delta,
  js: { before: a, after: b, delta: b.bytes - a.bytes, gzipDelta: b.gzip - a.gzip },
  android: 'NOT RUN',
  signing: 'NOT RUN',
}
save(
  out + '.receipt.json',
  JSON.stringify(
    {
      ...receipt,
      source: {
        ...receipt.source,
        c03Model: {
          sha256: sha(model),
          source: 'Private C03 art derivative',
          donor: receipt.source.c03Model,
        },
      },
      result: evidence.result,
      c03: evidence,
    },
    null,
    2,
  ) + '\n',
)
console.log(JSON.stringify(evidence, null, 2))
