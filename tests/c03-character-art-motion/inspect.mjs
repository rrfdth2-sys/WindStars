// Verify against the actual compressed original. No positions or textures in report.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'
import { Vector3 } from 'three'
import { readGLB, longLocks, brocade, sha } from '../../forge/c03-character-art-motion/glb.mjs'
import { bake, sourceHash } from '../../forge/c03-character-art-motion/bake.mjs'
const [original, candidate, unpacked] = process.argv.slice(2)
assert(original && candidate, 'node inspect.mjs ORIGINAL.glb BAKED.glb [NEW_PRIVATE_UNPACKED.glb]')
const before = readFileSync(original),
  after = readFileSync(candidate)
assert.equal(sha(before), sourceHash)
assert.throws(() => bake(after), /verified R20/)
assert.deepEqual(bake(before), after, 'reproduce the default recipe')
const a = readGLB(before),
  b = readGLB(after),
  model = a.json
const hash = (x) => sha(JSON.stringify(x))
const layout = (g) => {
  const doc = structuredClone(g.json)
  delete doc.buffers[0].byteLength
  for (const view of doc.bufferViews) {
    const ext = view.extensions?.EXT_meshopt_compression
    if (ext) {
      delete ext.byteOffset
      delete ext.byteLength
    }
  }
  return doc
}
assert.deepEqual(layout(a), layout(b), 'all JSON except compressed offsets and lengths')
assert.equal(model.materials.length, 1)
assert.equal(model.meshes[0].primitives.length, 1)
assert.equal(model.skins.length, 1)
assert.equal(model.skins[0].joints.length, 65)
assert.equal(model.animations.length, 28)
const streams = model.bufferViews
  .map((_, i) => (sha(a.packed(i)) !== sha(b.packed(i)) ? i : null))
  .filter((i) => i !== null)
assert.deepEqual(streams, [2, 4, 7])
const { main, outer } = longLocks(a)
const mask = new Set([...main, ...outer.flat()].flatMap((x) => x.rings.flat()))
assert.equal(mask.size, 6160)
const ties = new Set(brocade(a))
for (const i of ties) mask.add(i)
assert.equal(mask.size, 7200)
const ids = a.read(8, Uint32Array),
  pos = a.read(2, Float32Array),
  next = b.read(2, Float32Array)
const normal = a.read(4, Int8Array),
  edited = b.read(4, Int8Array)
const col = a.read(7, Float32Array),
  tint = b.read(7, Float32Array)
const v = (a, i, stride = 3) => new Vector3().fromArray(a, stride * i)
const round = (x) => Math.round(x * 1000) / 1000
let moved = 0,
  recolored = 0,
  normalEdits = 0,
  mm = 0,
  degrees = 0,
  checked = 0,
  minAreaRatio = Infinity,
  maxAreaRatio = 0,
  maxTurn = 0
for (let i = 0; i < pos.length / 3; i++) {
  const shift = v(pos, i).distanceTo(v(next, i)) * 1000
  const n = v(edited, i, 4),
    prev = v(normal, i, 4)
  const paint = v(tint, i),
    change = !v(col, i).equals(paint),
    turn = !n.equals(prev)
  if (!mask.has(i)) assert(shift === 0 && !turn && !change, 'untargeted vertex ' + i)
  else {
    if (ties.has(i)) {
      assert(!change && pos[3 * i] === next[3 * i] && pos[3 * i + 1] === next[3 * i + 1])
      if (pos[3 * i + 1] >= 1.54) assert(!shift && !turn)
    }
    assert(paint.toArray().every((x) => x >= 0 && x <= 1))
    assert(n.length() > 125 && n.length() < 129)
    assert(
      v(next, i)
        .toArray()
        .every((x, k) => x >= model.accessors[1].min[k] && x <= model.accessors[1].max[k]),
    )
    degrees = Math.max(degrees, (n.angleTo(prev) * 180) / Math.PI)
    mm = Math.max(mm, shift)
    if (shift > 0) moved++
    if (change) recolored++
    if (turn) normalEdits++
  }
}
function cross(p, i) {
  const a = v(p, ids[i])
  return v(p, ids[i + 1])
    .sub(a)
    .cross(v(p, ids[i + 2]).sub(a))
}
for (let i = 0; i < ids.length; i += 3) {
  if (!mask.has(ids[i])) continue
  assert(mask.has(ids[i + 1]) && mask.has(ids[i + 2]))
  const x = cross(pos, i),
    y = cross(next, i)
  // Authored collapsed lock caps keep their original seam.
  if (x.length() < 1e-10) {
    assert(y.length() < 1e-10)
    continue
  }
  const ratio = y.length() / x.length()
  minAreaRatio = Math.min(minAreaRatio, ratio)
  maxAreaRatio = Math.max(maxAreaRatio, ratio)
  maxTurn = Math.max(maxTurn, (x.angleTo(y) * 180) / Math.PI)
  assert(x.dot(y) > 0)
  checked++
}
assert(
  mm < 64 && degrees < 20 && minAreaRatio > 0.7 && maxAreaRatio < 1.32 && maxTurn < 22,
  JSON.stringify({ mm, degrees, minAreaRatio, maxAreaRatio, maxTurn }),
)
assert.equal(sha(a.packed(0)), sha(b.packed(0)))
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression])
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder })
const doc = await io.readBinary(after)
function snapshot(root) {
  const skin = root.listSkins()[0],
    mesh = root.listMeshes()[0].listPrimitives()[0]
  const attr = (a) => [a.getType(), a.getComponentType(), a.getNormalized(), a.getCount(), sha(a.getArray())]
  return {
    joints: skin.listJoints().map((n) => n.getName()),
    ibm: attr(skin.getInverseBindMatrices()),
    extras: root
      .listNodes()
      .map((n) => [n.getName(), n.getExtras(), n.listChildren().map((c) => c.getName())]),
    clips: root.listAnimations().map((c) => [
      c.getName(),
      c.listChannels().map((q) => {
        const s = q.getSampler()
        return [
          q.getTargetNode().getName(),
          q.getTargetPath(),
          s.getInterpolation(),
          attr(s.getInput()),
          attr(s.getOutput()),
        ]
      }),
    ]),
    image: sha(root.listTextures()[0].getImage()),
    material: mesh.getMaterial().getName(),
    indices: attr(mesh.getIndices()),
    attributes: Object.fromEntries(mesh.listSemantics().map((k) => [k, attr(mesh.getAttribute(k))])),
  }
}
const snap = snapshot(doc.getRoot())
for (const ext of doc.getRoot().listExtensionsUsed()) ext.dispose()
const plain = await io.writeBinary(doc)
assert.deepEqual(snapshot((await io.readBinary(plain)).getRoot()), snap)
if (unpacked) writeFileSync(unpacked, plain, { flag: 'wx', mode: 0o600 })
const summary = {
  source: sha(before),
  candidate: sha(after),
  bytes: [before.length, after.length],
  deltaBytes: after.length - before.length,
  attributesChanged: ['POSITION', 'NORMAL', 'COLOR_0'],
  compressedViewsChanged: streams,
  unchangedLayoutHash: hash(layout(b)),
  atlas: snap.image,
  skinAndClipsHash: hash([snap.joints, snap.ibm, snap.extras, snap.clips]),
  joints: snap.joints.length,
  clips: snap.clips.map((x) => x[0]),
  vertices: pos.length / 3,
  triangles: ids.length / 3,
  materials: 1,
  primitives: 1,
  longLocks: main.length + outer.flat().length,
  eligibleHair: mask.size - ties.size,
  eligibleTrim: ties.size,
  moved,
  recolored,
  normalEdits,
  maxMoveMm: round(mm),
  maxNormalChangeDeg: round(degrees),
  nondegenerateHairAndTieFaces: checked,
  maxFaceChangeDeg: round(maxTurn),
  areaRatio: [round(minAreaRatio), round(maxAreaRatio)],
  bindFaceReversals: 0,
  unpackedRoundTrip: {
    tool: 'glTF Transform',
    bytes: plain.length,
    hash: sha(plain),
    semanticEquality: true,
  },
}
console.log(JSON.stringify(summary, null, 2))
