// Rebuild with the stock Four entry, observer and 40 flags, locally and offline.
// A clean D must reproduce the issued inventory before a private trial can run.
import assert from 'node:assert/strict'
import {
  readFileSync as read,
  realpathSync,
  existsSync,
  mkdirSync,
  linkSync,
  copyFileSync,
  constants,
  openSync,
  closeSync,
} from 'node:fs'
import { join, dirname } from 'node:path'
import { execFileSync } from 'node:child_process'
import { identity, source, manifest, sha, json, save, report, action, names } from './verify.mjs'
const [job, entry, inputs, obs, css, original] = process.argv.slice(2).map((p) => realpathSync(p))
const audit = json(join(job, 'source.json')),
  root = join(job, 'coach'),
  out = join(job, 'build')
assert(['D', 'J'].includes(audit.variant))
assert.equal(process.version, 'v24.24.0')
assert.equal(sha(read(obs)), 'ec261255cd8d724178e87f848675fe942e2f41f8bc2385918b13e09862ec041a')
assert.equal(sha(read(css)), 'b99270039b3c72021364d5f138268beae98242d75c7ad03ae82980d6c664cfcd')
const before = source(root)
assert.equal(before.count, 857)
assert.equal(before.sha256, audit.source)
assert.equal(source(root, read(join(original, 'coach', action))).sha256, identity.source)
assert.equal(source(join(original, 'coach')).sha256, identity.source)
const ref = manifest(join(entry, 'web'))
assert.equal(ref.sha256, identity.web)
assert.equal(manifest(join(entry, 'runtime')).sha256, identity.runtime)
const runner = read(join(entry, 'play.mjs'), 'utf8')
assert.equal(sha(runner), identity.launcher)
assert.equal(sha(read(join(job, 'flags.json'))), identity.flags)
if (audit.variant !== 'D') assert.equal(json(join(original, 'build/receipt.json')).web, identity.web)
const disk = join(inputs, 'field-habitat-v1/districts.json'),
  flora = join(inputs, 'flora.json')
assert.equal(sha(read(disk)), '5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4')
assert.equal(sha(read(flora)), '6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c')
const fixed = ref.files.filter((x) => !x.name.startsWith('assets/') && x.name !== 'index.html')
assert.equal(fixed.length, 70)
const pub = join(original, 'public')
if (audit.variant === 'D' && !existsSync(pub)) {
  for (const { name } of fixed) {
    const dest = join(pub, name)
    mkdirSync(dirname(dest), { recursive: true, mode: 0o700 })
    copyFileSync(join(entry, 'web', name), dest, constants.COPYFILE_EXCL | constants.COPYFILE_FICLONE)
  }
}
assert.deepEqual(manifest(pub).files, fixed)
const flags = json(join(job, 'flags.json'))
assert.equal(Object.keys(flags).length, 40)
assert(!names(root, true).some((x) => x.startsWith('.env')))
mkdirSync(out, { mode: 0o700 })
const env = {
  HOME: out,
  PATH: process.env.PATH,
  LANG: 'C.UTF-8',
  GOMAXPROCS: '1',
  OPENBLAS_NUM_THREADS: '1',
  OMP_NUM_THREADS: '1',
  RAYON_NUM_THREADS: '1',
  UV_THREADPOOL_SIZE: '1',
  ...flags,
  WS_M04_69: '1',
  NODE_ENV: 'production',
  WS_M02_DISTRICTS: disk,
  WS_M02_DISTRICT_SHA256: sha(read(disk)),
  WS_M02_PUBLIC: pub,
  WS_PRIVATE_C03_MODEL: join(pub, 'liora.glb'),
  WS_U01_FLORA_INSTANCES: flora,
  WS_U01_FLORA_SHA256: sha(read(flora)),
  WS_U01_RETURN_COLD: sha(read(join(pub, 'v01f/return-closed.json'))),
  WS_M02_SHAFT_PIN: sha(read(join(pub, 'v01f/ridge-tide-site.json'))),
  WS_U01_RETURN_MOUTH_PILOT: 'lap',
}
for (const key of 'M02_UNIFIED M02_DUAL M02_THROUGH U01_JOINT U01_G U01_REGIONAL U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43'.split(
  ' ',
))
  env['WS_' + key] = '1'
const log = openSync(join(out, 'build.log'), 'wx', 0o600)
try {
  for (const args of [
    ['node_modules/typescript/bin/tsc', '--noEmit', '--pretty', 'false'],
    [obs, out, join(job, 'flags.json'), 'B'],
  ])
    execFileSync(process.execPath, ['--v8-pool-size=1', ...args], {
      cwd: root,
      env,
      stdio: ['ignore', log, log],
    })
} finally {
  closeSync(log)
}
const observed = json(join(out, 'observed.json'))
assert.equal(Object.keys(observed.effective).length, 57)
assert.equal(observed.transformedMain, 'bf383c5cfcbd12ac3dd0f2dbbd9b0dbdcc51cd4c96ea43790ea5467bacfa6105')
assert.deepEqual(
  [observed.chunks, observed.reachable, observed.storageTests, observed.rejectedBeforeRead],
  [29, 29, 30, 6],
)
if (audit.variant !== 'D') assert.deepEqual(observed, json(join(original, 'build/observed.json')))
function link(src, dest) {
  mkdirSync(dirname(dest), { recursive: true, mode: 0o700 })
  linkSync(src, dest)
}
const stage = join(job, 'review'),
  web = join(stage, 'web'),
  bundle = join(out, 'web')
const html = read(join(bundle, 'index.html'), 'utf8')
assert.equal(html.split('  </head>').length, 2)
save(
  join(web, 'index.html'),
  html.replace('  </head>', () => '    <style>' + read(css, 'utf8') + '</style>\n  </head>'),
)
for (const k of names(bundle)) if (k !== 'index.html') link(join(bundle, k), join(web, k))
for (const { name } of fixed) link(join(pub, name), join(web, name))
const next = manifest(web)
assert.equal(next.count, 101)
assert.equal(sha(read(join(web, 'liora.glb'))), identity.model)
if (audit.variant === 'D') assert.deepEqual(next, ref)
else assert.notEqual(next.sha256, ref.sha256)
const rt = join(entry, 'runtime')
for (const k of names(rt)) save(join(stage, 'runtime', k), read(join(rt, k)))
assert.equal(manifest(join(stage, 'runtime')).sha256, identity.runtime)
const product = 'R8-63-127K-Four-World-Private'
const launch =
  audit.variant === 'D'
    ? runner
    : runner.replace(identity.web, next.sha256).replaceAll(product, product + '-C03J')
assert.equal(launch.replace(next.sha256, identity.web).replaceAll(product + '-C03J', product), runner)
save(join(stage, 'play.mjs'), launch)
save(join(stage, 'Play-High.cmd'), read(join(entry, 'Play-High.cmd')))
save(join(stage, 'web.manifest.json'), JSON.stringify(next.files))
const verified = execFileSync(process.execPath, ['play.mjs', '--verify'], {
  cwd: stage,
  encoding: 'utf8',
  env,
}).trim()
assert.equal(verified, 'OK 101 ' + next.sha256)
assert.deepEqual(source(root), before)
assert.equal(manifest(join(entry, 'web')).sha256, identity.web)
const same = ref.files.filter((x) => next.files.some((y) => x.name === y.name && x.sha256 === y.sha256))
assert(same.length >= 71)
const summary = {
  variant: audit.variant,
  source: before.sha256,
  sourceFiles: before.count,
  web: next.sha256,
  webFiles: next.count,
  bytes: next.bytes,
  webByteDelta: next.bytes - ref.bytes,
  sameByPath: same.length,
  static: fixed.length,
  staticDigest: sha(JSON.stringify(fixed)),
  model: identity.model,
  launcher: sha(launch),
  runtime: identity.runtime,
  stockIdentical: audit.variant === 'D',
  flags: 40,
  effective: 57,
  observed: sha(read(join(out, 'observed.json'))),
  mounts: observed.mounts,
  checkedModules: observed.owners,
  chunks: observed.chunks,
  reachable: observed.reachable,
  storage: observed.storageTests,
  rejected: observed.rejectedBeforeRead,
  typecheck: true,
  verified,
}
report(join(out, 'receipt.json'), summary)
console.log(audit.variant, verified, summary.webByteDelta, summary.sameByPath)
