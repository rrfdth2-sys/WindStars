// The stock builder always verifies R20. Retain its original output and receipt.
// As in AR2, independently assemble a second private review tree with the baked model.
import assert from 'node:assert/strict'
import { readFileSync as read, cpSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { entries, summary, save } from '../c03-r8/prepare.mjs'
import { sha } from '../c03-character-art-motion/glb.mjs'
const [work, recovery, bundle] = process.argv.slice(2).map((p) => resolve(p))
const json = (p) => JSON.parse(read(p))
const report = json(join(work, 'audit.json')),
  src = join(work, 'coach')
const raw = join(work, 'original-web'),
  play = join(work, 'review'),
  web = join(play, 'web')
assert(!existsSync(play) && !existsSync(raw))
function verifySource() {
  const rows = entries(src, true),
    hash = createHash('sha256')
  assert.equal(rows.length, 849)
  for (const { name } of rows)
    hash
      .update(name + '\0')
      .update(read(join(src, name)))
      .update('\0')
  assert.equal(hash.digest('hex'), report.sourceDigest)
}
verifySource()
const recipe = read(join(work, 'recipe.json'))
assert.equal(sha(recipe), 'ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519')
const { flags } = JSON.parse(recipe)
assert.equal(Object.keys(flags).length, 34)
const launcher = read(join(bundle, 'play.mjs'), 'utf8')
assert.equal(sha(launcher), '146eb26a0792e392f69900dc202acbcd9479891db1453f606d20ef9bfc30bdbf')
const official = await import(pathToFileURL(join(bundle, 'play.mjs')))
const ref = official.validate()
assert.equal(summary(ref).sha256, report.webDigest)
const env = {
  ...Object.fromEntries(
    Object.entries(process.env).filter(([k]) => !k.startsWith('WS_') && !k.startsWith('VITE_')),
  ),
  ...flags,
  WS_PRIVATE_C03_MODEL: join(recovery, 'c03-donor/model/liora.glb'),
}
const run = (args) => execFileSync(process.execPath, args, { cwd: src, env, stdio: 'inherit' })
run(['node_modules/typescript/bin/tsc', '--noEmit', '-p', 'tsconfig.json'])
run([
  'tools/m02-unified-web.mjs',
  ...['field-habitat-v1', 'return.json', 'shaft.json', 'flora.json'].map((s) => join(recovery, s)),
  raw,
])
verifySource()
const built = entries(raw),
  base = json(join(bundle, 'web.receipt.json')),
  receipt = json(raw + '.receipt.json')
assert.deepEqual(receipt.source, base.source)
assert.deepEqual(summary(built), receipt.result)
assert.equal(built.length, 100)
const fixed = (f) => !f.name.startsWith('assets/') && !['index.html', 'sw.js'].includes(f.name)
assert.deepEqual(built.filter(fixed), ref.filter(fixed))
const character = read(join(work, 'liora.glb'))
assert.equal(sha(character), 'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826')
for (const { name } of built) save(join(web, name), name === 'liora.glb' ? character : read(join(raw, name)))
const files = entries(web),
  manifest = summary(files)
assert.deepEqual(
  files.filter((f) => f.name !== 'liora.glb'),
  built.filter((f) => f.name !== 'liora.glb'),
)
assert.equal(launcher.split(official.expected).length, 2)
cpSync(join(bundle, 'runtime'), join(play, 'runtime'), { recursive: true, errorOnExist: true, force: false })
const pinned = launcher.replace(official.expected, manifest.sha256)
assert.equal(pinned.replace(manifest.sha256, official.expected), launcher)
save(join(play, 'play.mjs'), pinned)
save(join(play, 'web.manifest.json'), JSON.stringify(files))
const proof = {
  variant: report.variant,
  source: report.sourceDigest,
  model: sha(character),
  world: receipt.source.world,
  originalBuilder: receipt.result,
  review: manifest,
  flags: Object.keys(flags).length,
  retainedStatic: built.filter((f) => fixed(f) && f.name !== 'liora.glb').length,
  webByteDelta: manifest.bytes - summary(ref).bytes,
  launcher: sha(pinned),
  stockLauncher: sha(launcher),
  typecheck: true,
  unchangedWorldInputs: true,
  android: 'NOT RUN',
  manualFeel: 'NOT RUN',
}
save(
  join(play, 'web.receipt.json'),
  JSON.stringify(
    {
      ...receipt,
      result: manifest,
      source: {
        ...receipt.source,
        c03Model: { sha256: sha(character), source: 'C03 AR2 D', donor: base.source.c03Model },
      },
      review: proof,
    },
    null,
    2,
  ) + '\n',
)
run([join(play, 'play.mjs'), '--verify'])
save(join(work, 'build.json'), JSON.stringify(proof, null, 2) + '\n')
console.log(proof)
