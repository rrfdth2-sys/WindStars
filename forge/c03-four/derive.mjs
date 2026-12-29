// Re-derive the two art files from the previous Forge recipe in memory only.
// The old effects overlays are undone on strings for the four-cut input check.
import { readFileSync as read } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { identity, sha, checkSource, source } from './verify.mjs'
const [base, four, old, entry] = process.argv.slice(2).map((x) => resolve(x))
const root = join(base, 'coach'),
  ref = (p) => join(old, p)
assert.equal(source(root).count, 849)
checkSource(four)
const assets = [
  'forge/c03-character-art-motion/motion.mjs',
  'forge/c03-character-art-motion/four-cuts.json',
  'forge/c03-r8/follow.mjs',
  'forge/c03-r8/follow-D.json',
  'checks/c03-ar3-20261227/source-D69.json',
  'checks/cloud-c03-world-motion-20261224/charge-feedback.patch',
  'checks/cloud-c03-world-motion-20261224/blade-trace.patch',
]
const hashes = Object.fromEntries(assets.map((p) => [p, sha(read(ref(p)))]))
assert.equal(hashes[assets[3]], '4c6f10292fb258206dbc560fa128c6be897d3cd333081758d8c73d5bdc664d45')
const { compose } = await import(pathToFileURL(ref(assets[0])))
const { follow } = await import(pathToFileURL(ref(assets[2])))
const data = JSON.parse(read(ref(assets[4])))
assert.equal(data.hostDigest, source(root).sha256)
const derived = {}
const keys = [
  'src/animation/actions.ts',
  'src/animation/powerGrip.ts',
  'src/animation/beats.ts',
  'src/effects.ts',
]
const input = Object.fromEntries(keys.map((k) => [k, read(join(root, k), 'utf8')]))
const diffs = []
for (const name of ['charge-feedback', 'blade-trace']) {
  const text = read(old + '/checks/cloud-c03-world-motion-20261224/' + name + '.patch', 'utf8')
  const parts = text.split(/^--- a\//m).filter((s) => s.startsWith('src/effects.ts\n+++ b/src/effects.ts\n'))
  assert.equal(parts.length, 1)
  for (const h of parts[0].split(/^@@ .* @@[^\n]*\n/m).slice(1)) {
    const rows = h.split('\n')
    assert.equal(rows.pop(), '')
    const get = (omit) =>
      rows
        .filter((r) => r[0] !== omit)
        .map((r) => r.slice(1) + '\n')
        .join('')
    diffs.push([get('+'), get('-')])
  }
}
assert.equal(diffs.length, 3)
for (const [src, dst] of diffs.reverse()) {
  assert.equal(input[keys[3]].split(dst).length, 2)
  input[keys[3]] = input[keys[3]].replace(dst, () => src)
}
const files = compose(input)
files[keys[0]] = follow(files[keys[0]], JSON.parse(read(old + '/forge/c03-r8/follow-D.json')))
for (const { name, before, after } of data.beforeAfter) {
  assert.equal(sha(read(join(root, name))), before)
  assert.equal(sha(files[name]), after)
  assert.equal(sha(read(join(four, 'coach', name))), after)
  derived[name] = after
}
assert.deepEqual(Object.values(derived), [identity.action, identity.grip])
const model = read(join(entry, 'web/liora.glb'))
assert.equal(sha(model), data.model.after)
assert.equal(sha(model), identity.model)
console.log(
  JSON.stringify(
    {
      r869: data.host,
      source869: data.hostDigest,
      ar2: data.ar2,
      D: identity.D,
      Four: identity.commit,
      recipeSnapshot: '61ef4cddedbc843517e1d77a975d274d08208d40',
      hashes,
      derived,
      glb: sha(model),
    },
    null,
    2,
  ),
)
