// Offline R8 character overlay. No writes into the donor, QA host, frozen builds or player data.
import assert from 'node:assert/strict'
import {
  mkdirSync,
  readFileSync as read,
  writeFileSync as write,
  readdirSync,
  lstatSync,
  realpathSync,
  existsSync,
  symlinkSync,
} from 'node:fs'
import { resolve, join, dirname, basename, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { bake, sourceHash } from '../c03-character-art-motion/bake.mjs'
import { follow } from './follow.mjs'
import { compose } from '../c03-character-art-motion/motion.mjs'
import { sha, readGLB } from '../c03-character-art-motion/glb.mjs'

const profiles = {
  'R8-c8c6189': '0ec8935293a380b551ed2b8566168a1c0eaa0015f5a42e966d361f7227557a86',
  'R8-clean': 'dce6d04efeb67f69e82a904c8bbcd46c7d5d340e8b5270a83a20635a99687906',
  'R8-P0-54': 'a5e44d8825eabf705a93d915061b69d9f5a800e0a4ca84a577bd43b62c875f7e',
}
const jsonHash = (data) => sha(JSON.stringify(data))
const fx = 'src/effects.ts',
  anim = 'src/animation/'
const artHash = 'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
const canonicalB = {
  [anim + 'actions.ts']: '2afa9744c757118629ea75e375c62fa5b388f4d780f92ba6ecceac675f2bf9af',
  [anim + 'powerGrip.ts']: 'f51fe74cbed91f419de53cd443f3cd1074a371929b52d47ba53c95b911e0d974',
  [anim + 'beats.ts']: '05dc17a863800a599e9aef17fcddda8f50c510cffe5825df1267dd02fb5f1fbf',
  [fx]: 'd82552ae6184c50bc41a0fbcbd265517a92e7ca91cafce7fd3d943ef18e32c7d',
  [anim + 'c03Grounded.ts']: 'a17931fdb6737afc68e20c8b80eb52065c33ebfd4ac6473cf305cc4f810e271a',
}
export function entries(root, source = false) {
  const names = []
  function walk(folder = '') {
    for (const entry of readdirSync(join(root, folder))) {
      if (source && !folder && ['node_modules', '.git'].includes(entry)) continue
      const path = join(folder, entry),
        s = lstatSync(join(root, path))
      if (s.isDirectory()) walk(path)
      else {
        assert(s.isFile(), 'Refuse link or special file in input: ' + path)
        names.push(path)
      }
    }
  }
  walk()
  return names.sort().map((name) => {
    const bytes = read(join(root, name))
    return { name, bytes: bytes.length, sha256: sha(bytes) }
  })
}
export function summary(files) {
  return { files: files.length, bytes: files.reduce((s, f) => s + f.bytes, 0), sha256: jsonHash(files) }
}
export function fresh(path, ...sources) {
  const dest = join(realpathSync(dirname(resolve(path))), basename(resolve(path)))
  assert(
    !existsSync(dest) && !sources.some((src) => dest === src || dest.startsWith(src + sep)),
    'Choose a fresh private output outside the inputs',
  )
  return dest
}
export function save(path, bytes) {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
  write(path, bytes, { mode: 0o600, flag: 'wx' })
}
function rig(g) {
  const { json: j } = g
  assert.deepEqual(
    [
      j.skins.length,
      j.skins[0].joints.length,
      j.animations.length,
      j.meshes.length,
      j.meshes[0].primitives.length,
      j.materials.length,
    ],
    [1, 65, 28, 1, 1, 1],
  )
  const prim = j.meshes[0].primitives[0]
  assert.equal(j.accessors[prim.indices].count / 3, 169202)
  assert.equal(j.accessors[prim.attributes.POSITION].count, 91612)
  const fingerprint = (ids) =>
    jsonHash(
      [...new Set(ids)]
        .sort((a, b) => a - b)
        .map((i) => [i, j.accessors[i], sha(g.packed(j.accessors[i].bufferView))]),
    )
  return {
    vertices: 91612,
    triangles: 169202,
    materials: 1,
    primitives: 1,
    bones: 65,
    clips: 28,
    skeleton: jsonHash([
      j.nodes,
      j.skins,
      fingerprint([j.skins[0].inverseBindMatrices, prim.attributes.JOINTS_0, prim.attributes.WEIGHTS_0]),
    ]),
    animation: jsonHash([
      j.animations,
      fingerprint(j.animations.flatMap((a) => a.samplers.flatMap((s) => [s.input, s.output]))),
    ]),
    fixedStreams: jsonHash(j.bufferViews.map((_, i) => ([2, 4, 7].includes(i) ? null : sha(g.packed(i))))),
    materialsAndImages: jsonHash([j.materials, j.images, j.textures, j.samplers]),
  }
}
// Rebase in memory. Exactly three effects.ts hunks, including their context,
// must match once in either direction. The charge patch's main.ts is never applied.
function existingSkills() {
  const hunks = []
  for (const [file, pin] of [
    ['charge-feedback', 'ee0c750790528a2fa13ed50975f50ba3c51755823a6471bab338bebce7c285fe'],
    ['blade-trace', '327ec81de0d4f71b852f3034b2eb3cb14f92b4b307557bcfacc0ff19bffd1d1e'],
  ]) {
    const patch = read(
      new URL('../../checks/cloud-c03-world-motion-20261224/' + file + '.patch', import.meta.url),
      'utf8',
    )
    assert.equal(sha(patch), pin)
    const parts = patch.split(/^--- a\//m).filter((s) => s.startsWith(fx + '\n+++ b/' + fx + '\n'))
    assert.equal(parts.length, 1)
    for (const h of parts[0].split(/^@@ .* @@[^\n]*\n/m).slice(1)) {
      const lines = h.split('\n')
      assert.equal(lines.pop(), '')
      assert(lines.every((l) => /^[ +-]/.test(l)))
      const side = (omit) =>
        lines
          .filter((l) => l[0] !== omit)
          .map((l) => l.slice(1) + '\n')
          .join('')
      hunks.push([side('+'), side('-')])
    }
  }
  assert.equal(hunks.length, 3)
  return (src, reverse = false) => {
    for (const pair of reverse ? [...hunks].reverse() : hunks) {
      const [from, to] = reverse ? [pair[1], pair[0]] : pair
      assert.equal(src.split(from).length, 2, 'Missing or ambiguous R8 effects hunk')
      src = src.replace(from, () => to)
    }
    return src
  }
}
function hashes(files) {
  return Object.fromEntries(Object.entries(files).map(([k, data]) => [k, sha(data)]))
}
export function plan(host, donor, mode = 'B') {
  assert(['B', 'follow', 'D'].includes(mode), 'unknown pose selection')
  const before = entries(host, true),
    source = summary(before)
  const profile = Object.keys(profiles).find((key) => profiles[key] === source.sha256)
  assert(profile, 'HOLD: unreviewed source snapshot')
  const keepSkills = profile === 'R8-c8c6189'
  const input = Object.fromEntries(
    Object.keys(canonicalB)
      .slice(0, 4)
      .map((name) => [name, read(join(host, name), 'utf8')]),
  )
  const skills = existingSkills(),
    originalFx = input[fx]
  if (keepSkills) input[fx] = skills(originalFx, true)
  if (keepSkills) assert.equal(skills(input[fx]), originalFx)
  const overlay = compose(input)
  assert.deepEqual(hashes(overlay), canonicalB)
  const bFx = overlay[fx],
    compatibleFx = skills(bFx)
  assert.equal(skills(compatibleFx, true), bFx)
  if (keepSkills) overlay[fx] = compatibleFx
  const motionKey = anim + 'actions.ts'
  const curve =
    mode === 'B' ? null : read(new URL(mode === 'D' ? './follow-D.json' : './follow.json', import.meta.url))
  if (curve) {
    const recipe = JSON.parse(curve)
    assert.equal(recipe.version, mode === 'D' ? 2 : 1)
    overlay[motionKey] = follow(overlay[motionKey], recipe)
  }
  const glb = read(donor)
  assert.equal(sha(glb), sourceHash)
  const model = bake(glb)
  assert.equal(sha(model), artHash)
  const shape = rig(readGLB(glb))
  assert.deepEqual(rig(readGLB(model)), shape)
  const fixed = before.filter((f) => !(f.name in overlay))
  const preserved = Object.fromEntries(
    ['main', 'game', 'physics', 'controls', 'character'].map((k) => {
      const path = 'src/' + k + '.ts'
      return [path, fixed.find((s) => s.name === path).sha256]
    }),
  )
  const report = {
    profile,
    source,
    preserved,
    unchanged: summary(fixed),
    model: {
      original: sourceHash,
      candidate: sha(model),
      bytes: model.length,
      delta: model.length - glb.length,
      ...shape,
    },
    effects: {
      prior: sha(originalFx),
      R20: sha(input[fx]),
      C03B: sha(bFx),
      both: sha(compatibleFx),
      existingSkillsRetained: keepSkills,
      exactReversibleHunks: 3,
      appliedToMain: false,
    },
    ...(curve
      ? {
          follow: {
            base: canonicalB[motionKey],
            curve: sha(curve),
            joint: 'mane',
          },
        }
      : {}),
    files: hashes(overlay),
  }
  return { before, model, overlay, report }
}
export function prepare(root, modelPath, output, mode = 'B') {
  const host = realpathSync(root),
    donor = realpathSync(modelPath),
    out = fresh(output, host, dirname(donor))
  const { before, model, overlay, report } = plan(host, donor, mode)
  const dst = join(out, 'source')
  mkdirSync(out, { mode: 0o700 })
  for (const file of before) {
    if (Object.hasOwn(overlay, file.name)) continue
    const b = read(join(host, file.name))
    assert.equal(sha(b), file.sha256)
    save(join(dst, file.name), b)
  }
  for (const [path, text] of Object.entries(overlay)) save(join(dst, path), text)
  const deps = join(dst, 'node_modules')
  mkdirSync(deps, { mode: 0o700 })
  for (const lib of readdirSync(join(host, 'node_modules'))) {
    if (!lib.startsWith('.')) symlinkSync(realpathSync(join(host, 'node_modules', lib)), join(deps, lib), 'dir')
  }
  save(join(out, 'liora.glb'), model)
  const after = entries(dst, true)
  assert.deepEqual(
    after.filter((f) => !Object.hasOwn(overlay, f.name)),
    before.filter((f) => !Object.hasOwn(overlay, f.name)),
  )
  assert.equal(after.length, before.length + 1)
  for (const [path, hash] of Object.entries(report.files)) assert.equal(sha(read(join(dst, path))), hash)
  report.candidate = summary(after)
  save(join(out, 'source.json'), JSON.stringify(report, null, 2) + '\n')
  return report
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  assert(
    [5, 6].includes(process.argv.length),
    'node prepare.mjs HOST VERIFIED_R20_GLB NEW_PRIVATE_DIR [B|follow|D]',
  )
  console.log(JSON.stringify(prepare(...process.argv.slice(2)), null, 2))
}
