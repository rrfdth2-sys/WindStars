// Replay the file fetched from the isolated GitHub commit. No writes to either source tree.
import assert from 'node:assert/strict'
import { join, resolve } from 'node:path'
import { readFileSync as read, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { identity, source, action, sha, save, json } from '../../forge/c03-four/verify.mjs'
import { pose } from '../../forge/c03-four/mane.mjs'

const [workspace, file, output] = process.argv.slice(2).map((p) => resolve(p))
const commit = 'ee91f138d6653b101287285efff51174c421f799'
const patch = read(file)
const blob = createHash('sha1')
  .update('blob ' + patch.length + '\0')
  .update(patch)
  .digest('hex')
assert.equal(blob, '9ed86057aa22c7d1c666650b2c4b4c0e97571ef7')
const root = join(workspace, 'D/coach'),
  base = read(join(root, action)),
  target = join(output, action)
assert.equal(sha(base), identity.action)
assert.equal(source(root).sha256, identity.source)
const receipt = json(join(workspace, 'J/source.json'))
assert.equal(sha(patch), receipt.patch)
const config = () => JSON.parse(read(new URL('../../forge/c03-four/mane.json', import.meta.url)))
assert.equal(sha(pose(base.toString(), config())), receipt.action)
const bad = config()
bad.run[1] = 0.19
assert.throws(() => pose(base.toString(), bad))
assert.throws(() => pose(read(join(workspace, 'F/coach', action), 'utf8'), config()))
mkdirSync(output, { mode: 0o700 })
save(target, base)
const apply = (...args) =>
  execFileSync('git', ['apply', '--no-index', '--whitespace=error-all', ...args, '-'], {
    input: patch,
    cwd: output,
    stdio: 'pipe',
  })
apply('--check')
apply()
assert.throws(() => apply('--check'))
const post = source(root, read(target))
assert.equal(post.sha256, receipt.source)
assert.deepEqual(read(target), read(join(workspace, 'J/coach', action)))
apply('--reverse', '--check')
apply('--reverse')
assert.deepEqual(read(target), base)
assert.equal(source(root, read(target)).sha256, identity.source)
console.log(
  JSON.stringify(
    {
      commit,
      blob,
      patch: sha(patch),
      D: identity.source,
      J: post.sha256,
      reverse: identity.source,
      rejected: ['F', 'rotation outside D bounds', 'double apply'],
    },
    null,
    2,
  ),
)
