// Reuse the approved, already baked private GLB. No donor writes or re-export.
import assert from 'node:assert/strict'
import { readFileSync as read, mkdirSync, readdirSync, realpathSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { sha, readGLB } from '../c03-character-art-motion/glb.mjs'
import { entries, summary, fresh, save } from '../c03-r8/prepare.mjs'

const [work, ar2, output, variant = 'D'] = process.argv.slice(2)
assert(output && ['D', 'F'].includes(variant), 'stage.mjs WORK69 AR2_PRIVATE_D NEW_DIR D|F')
const host = realpathSync(work),
  art = realpathSync(ar2)
const out = fresh(output, host, art),
  src = join(host, 'coach'),
  dst = join(out, 'coach')
const proof = JSON.parse(read(new URL('../../checks/c03-r8-20261226/source-D.json', import.meta.url)))
const hostDigest = '87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f'
const webDigest = '809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a'
const action = 'src/animation/actions.ts',
  grip = 'src/animation/powerGrip.ts'
const before = entries(src, true)
const manifest = (list) => Object.fromEntries(list.map((f) => [f.name, f.sha256]))
function digest(folder, list, restore = new Map()) {
  const h = createHash('sha256')
  for (const { name } of list)
    h.update(name + '\0')
      .update(restore.get(name) ?? read(join(folder, name)))
      .update('\0')
  return h.digest('hex')
}
assert.equal(before.length, 849)
assert.equal(digest(src, before), hostDigest)
assert.deepEqual(manifest(before), JSON.parse(read(join(host, 'source.manifest.json'))))
const web = entries(join(host, 'web-coach'))
assert.equal(web.length, 100)
assert.equal(summary(web).sha256, webDigest)
const recipe = read(join(host, 'recipe.json'))
assert.equal(sha(recipe), 'ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519')
const orig = read(join(host, 'web-coach/liora.glb')),
  model = read(join(art, 'liora.glb'))
assert.equal(sha(orig), proof.model.original)
assert.equal(sha(model), 'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826')
assert.equal(sha(model), proof.model.candidate)
const a = readGLB(orig),
  b = readGLB(model)
for (const k of [
  'nodes',
  'skins',
  'animations',
  'accessors',
  'materials',
  'images',
  'textures',
  'meshes',
  'samplers',
])
  assert.deepEqual(a.json[k], b.json[k], k)
const changed = a.json.bufferViews.flatMap((_, i) => (a.packed(i).equals(b.packed(i)) ? [] : [i]))
assert.deepEqual(changed, [2, 4, 7])
const { skins, animations, meshes, materials, accessors, nodes } = b.json
const prim = meshes[0].primitives[0]
const stats = {
  vertices: accessors[prim.attributes.POSITION].count,
  triangles: accessors[prim.indices].count / 3,
  bones: skins[0].joints.length,
  clips: animations.length,
  materials: materials.length,
  primitives: meshes[0].primitives.length,
}
assert.deepEqual(Object.values(stats), [91612, 169202, 65, 28, 1, 1])
for (const i of [
  skins[0].inverseBindMatrices,
  prim.indices,
  prim.attributes.JOINTS_0,
  prim.attributes.WEIGHTS_0,
  ...animations.flatMap((c) => c.samplers.flatMap((s) => [s.input, s.output])),
])
  assert(!changed.includes(accessors[i].bufferView))
assert.deepEqual(
  skins[0].joints.slice(4, 6).map((i) => nodes[i].name),
  ['mane', 'tips'],
)
const overlay = new Map()
for (const name of [action, grip]) {
  const data = read(join(art, 'source', name))
  assert.equal(sha(data), proof.files[name])
  overlay.set(name, data)
}
if (variant === 'F') {
  const { pose } = await import('./pose.mjs')
  overlay.set(action, Buffer.from(pose(overlay.get(action).toString())))
}
const restore = new Map()
for (const { name, sha256 } of before) {
  const data = read(join(src, name))
  assert.equal(sha(data), sha256)
  if (overlay.has(name)) restore.set(name, data)
  save(join(dst, name), overlay.get(name) ?? data)
}
mkdirSync(join(dst, 'node_modules'), { mode: 0o700 })
for (const lib of readdirSync(join(src, 'node_modules')).filter((k) => !k.startsWith('.')))
  symlinkSync(realpathSync(join(src, 'node_modules', lib)), join(dst, 'node_modules', lib), 'dir')
save(join(out, 'liora.glb'), model)
save(join(out, 'recipe.json'), recipe)
const after = entries(dst, true)
const kept = (list) => list.filter((f) => !overlay.has(f.name))
assert.deepEqual(kept(after), kept(before))
assert.equal(after.length, 849)
assert.equal(digest(dst, after, restore), hostDigest)
assert.equal(digest(src, before), hostDigest)
const source = manifest(before),
  final = manifest(after)
const preserved = Object.fromEntries(
  [
    'main',
    'game',
    'physics',
    'controls',
    'character',
    'effects',
    'animation/beats',
    'animation/motion',
    'animation/sword',
    'animation/swordSteps',
  ].map((s) => {
    const k = 'src/' + s + '.ts'
    assert(source[k] && source[k] === final[k])
    return [k, final[k]]
  }),
)
assert.equal(preserved['src/game.ts'], 'ac84fd6d0e41acd43db457ca6394be0f934a5b9b1d683659b950ac512fa2b71c')
assert.equal(
  preserved['src/animation/motion.ts'],
  '66bec64a1a9c4a33de28a62a3632eb5f8ac1e19dd01104c6845f4ab81dc9ebb2',
)
assert.equal(
  preserved['src/animation/beats.ts'],
  '1c4a1fa4449c0983eebe823f9820ec689fd2884be8616b897f5961675b1f8b76',
)
const report = {
  variant,
  host: 'f9ce431b961a466cb44cfa655973a391966fcc55',
  ar2: '5a8c65e3bb3f0176c917eca2e1eaad6a147a5b01',
  hostDigest,
  webDigest,
  files: after.length,
  unchanged: kept(after).length,
  sourceDigest: digest(dst, after),
  roundTrip: true,
  beforeAfter: [...overlay.keys()].map((name) => ({
    name,
    before: source[name],
    D: proof.files[name],
    after: final[name],
  })),
  preserved,
  model: {
    before: sha(orig),
    after: sha(model),
    bytes: model.length,
    changedViews: changed,
    ...stats,
    clipNames: animations.map((c) => c.name),
    jointNames: skins[0].joints.map((i) => nodes[i].name),
  },
}
save(join(out, 'source.manifest.json'), JSON.stringify(final, null, 2) + '\n')
save(join(out, 'audit.json'), JSON.stringify(report, null, 2) + '\n')
console.log(variant, report.sourceDigest, stats)
