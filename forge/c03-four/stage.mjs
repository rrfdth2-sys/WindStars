// Copy an exact Four tree, keeping only the installed dependency directories shared.
// The only file allowed to differ in a trial is src/animation/actions.ts.
import { join, dirname, resolve, sep } from 'node:path'
import { readFileSync as read, realpathSync, existsSync, symlinkSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { action, source, sha, identity, save, report, checkSource } from './verify.mjs'
const [input, output, variant, patchPath] = process.argv.slice(2)
assert(['D', 'F', 'J'].includes(variant))
const original = realpathSync(input)
const dst = resolve(output)
assert(!existsSync(dst) && !dst.startsWith(original + sep))
const tree = checkSource(original),
  from = join(original, 'coach'),
  root = join(dst, 'coach')
const before = source(from)
for (const k of Object.keys(before.map)) save(join(root, k), read(join(from, k)))
const deps = join(root, 'node_modules')
mkdirSync(deps, { mode: 0o700 })
const { readdirSync } = await import('node:fs')
for (const name of readdirSync(join(from, 'node_modules')).filter((v) => !v.startsWith('.'))) {
  const dest = realpathSync(join(from, 'node_modules', name))
  symlinkSync(dest, join(deps, name), 'dir')
}
save(join(dst, 'flags.json'), read(join(original, 'flags.json')))
const beforeAction = read(join(root, action)),
  patch = patchPath ? read(patchPath) : null
assert.equal(!!patch, variant !== 'D')
if (patch) {
  const p = patch.toString('utf8')
  assert(p.startsWith('--- a/' + action + '\n+++ b/' + action + '\n@@ '))
  assert.equal(p.split('\n--- ').length, 1)
  assert(!p.includes('\ndiff --git ') && !p.includes('\nrename from '))
  if (variant === 'F')
    assert.equal(sha(patch), '56619b48c7651d47718d9dc6a18e7a3bc55a591544489bb1a3235889c602e618')
  const apply = (...args) =>
    execFileSync('git', ['apply', '--no-index', '--whitespace=error-all', ...args, '-'], {
      input: patch,
      cwd: root,
      stdio: 'pipe',
    })
  apply('--check')
  apply()
  const post = source(root)
  assert.throws(() => apply('--check'))
  apply('--reverse', '--check')
  apply('--reverse')
  assert.deepEqual(source(root), before)
  apply()
  assert.deepEqual(source(root), post)
}
const after = source(root)
const changed = Object.keys(after.map).filter((k) => after.map[k] !== before.map[k])
assert.deepEqual(changed, variant === 'D' ? [] : [action])
assert.deepEqual(source(root, beforeAction), before)
assert.deepEqual(source(from), before)
if (variant === 'F')
  assert.equal(after.map[action], '9a5150f6c9d1bb3010b1eb6422083b406070b88933acde538625bd5e27655223')
const result = {
  variant,
  source: after.sha256,
  parent: tree.digest,
  files: after.count,
  unchanged: after.count - changed.length,
  changed,
  action: after.map[action],
  patch: patch ? sha(patch) : null,
  reverse: before.sha256,
  flags: identity.flags,
  model: identity.model,
}
report(join(dst, 'source.json'), result)
console.log(variant, result.source, changed)
