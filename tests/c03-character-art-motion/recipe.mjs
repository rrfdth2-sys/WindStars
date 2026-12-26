import assert from 'node:assert/strict'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compose, fileHash } from '../../forge/c03-character-art-motion/motion.mjs'
const [source, qa, destination] = process.argv.slice(2)
assert(source && qa && destination)
const run = fileURLToPath(new URL('../../forge/c03-character-art-motion/motion.mjs', import.meta.url))
const spec = JSON.parse(
  readFileSync(new URL('../../forge/c03-character-art-motion/four-cuts.json', import.meta.url)),
)
const inputs = [
  'src/animation/actions.ts',
  'src/animation/beats.ts',
  'src/animation/powerGrip.ts',
  'src/effects.ts',
]
const readInput = () =>
  Object.fromEntries(inputs.map((name) => [name, readFileSync(join(source, name), 'utf8')]))
const a = readInput(),
  files = compose(a)
const out = resolve(destination)
assert(!existsSync(out))
assert.deepEqual(files, compose(a, spec))
const attempt = (root, folder) => spawnSync(process.execPath, [run, root, folder], { encoding: 'utf8' })
const invoke = attempt(source, out)
assert.equal(invoke.status, 0, invoke.stderr)
function check() {
  for (const [path, data] of Object.entries(files)) {
    assert.equal(readFileSync(join(out, path), 'utf8'), data)
    assert.equal(readFileSync(join(qa, path), 'utf8'), data)
  }
  assert.equal(readdirSync(out, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).length, 5)
  assert.deepEqual(a, readInput())
}
check()
const collision = attempt(source, out)
assert.notEqual(collision.status, 0)
assert.match(collision.stderr, /new output outside the source/)
assert.throws(() => compose(files), /source mismatch/)
check()
const invalid = [
  (s) => s.moves.reverse(),
  (s) => (s.moves[3].buffer = 0.27),
  (s) => (s.moves[1].body[0][1][4] = 0.32),
  (s) => (s.moves[0].lead = 0.09),
  (s) => (s.moves[0].peak = Infinity),
  (s) => (s.moves[2].grip[1][0] = 0.002),
  (s) => (s.moves[3].grip[2][2] = 0.51),
  (s) => (s.freeArm[0] = 0.78),
  (s) => (s.freeArm[2] = 0),
  (s) => (s.moves[0].body[1][0] = 0.144),
]
for (const prepare of invalid) {
  const draft = structuredClone(spec)
  prepare(draft)
  assert.throws(() => compose(a, draft))
}
const custom = structuredClone(spec)
custom.freeArm[0] -= 0.02
const newOutput = compose(a, custom)
assert.deepEqual(
  Object.keys(files).filter((k) => newOutput[k] !== files[k]),
  ['src/animation/actions.ts'],
)
assert.deepEqual(a, readInput())
console.log(
  JSON.stringify(
    {
      repeatRefused: true,
      wrongSourceRefused: true,
      invalidRecipesRejected: invalid.length,
      independentFreeArm: true,
      reproduced: Object.fromEntries(Object.entries(files).map(([k, v]) => [k, fileHash(v)])),
    },
    null,
    2,
  ),
)
