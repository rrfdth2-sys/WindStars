// Read only. Match the approved AR2 probe's triangle mask and vertex stream byte for byte.
import { MeshoptDecoder as decoder } from 'meshoptimizer'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { sha, identity, modelStats, report, save } from '../../forge/c03-four/verify.mjs'
await decoder.ready
const key = 'EXT_meshopt_compression'
const align = (size) => (size + 3) & ~3
export function readGLB(bytes) {
  const len = bytes.readUInt32LE(12),
    start = 28 + len
  assert.equal(bytes.readUInt32LE(0), 0x46546c67)
  assert.equal(bytes.readUInt32LE(4), 2)
  assert.equal(bytes.readUInt32LE(8), bytes.length)
  assert.equal(bytes.readUInt32LE(16), 0x4e4f534a)
  assert.equal(bytes.readUInt32LE(20 + len), bytes.length - start)
  assert.equal(bytes.readUInt32LE(24 + len), 0x004e4942)
  const json = JSON.parse(bytes.subarray(20, 20 + len))
  const bin = bytes.subarray(start)
  const ext = (i) => json.bufferViews[i].extensions?.[key]
  const packed = (i) => {
    const view = ext(i) ?? json.bufferViews[i]
    assert.equal(view.buffer, 0)
    return bin.subarray(view.byteOffset, view.byteOffset + view.byteLength)
  }
  function read(i, Type = Uint8Array, filtered = true) {
    const e = ext(i)
    const out = new Uint8Array(e.count * e.byteStride)
    decoder.decodeGltfBuffer(out, e.count, e.byteStride, packed(i), e.mode, filtered ? e.filter : undefined)
    return new Type(out.buffer)
  }

  return { json, read, packed }
}
// Find complete disconnected lock surfaces. Reject front bangs, cape, ribbons,
// head cap and braids even when they share UV bands or skin joints.
export function longLocks(glb) {
  const uv = glb.read(3, Float32Array),
    joints = glb.read(5, Uint16Array)
  const ids = glb.read(8, Uint32Array),
    p = glb.read(2, Float32Array)
  const parent = Uint32Array.from({ length: p.length / 3 }, (_, i) => i)
  function root(i) {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]]
      i = parent[i]
    }
    return i
  }
  for (let i = 0; i < ids.length; i += 3) {
    const a = root(ids[i])
    parent[root(ids[i + 1])] = a
    parent[root(ids[i + 2])] = a
  }
  const parts = new Map()
  for (let i = 0; i < parent.length; i++) {
    const j = root(i)
    if (!parts.has(j)) parts.set(j, [])
    parts.get(j).push(i)
  }
  const main = [],
    outer = [[], []]
  for (const part of parts.values()) {
    if (![280, 140].includes(part.length)) continue
    if (
      !part.every(
        (i) =>
          uv[2 * i + 1] > 0.44 &&
          uv[2 * i + 1] < 0.46 &&
          uv[2 * i] < 0.11 &&
          [2, 4].includes(joints[i * 4]) &&
          [4, 5].includes(joints[i * 4 + 1]),
      )
    )
      continue
    const byV = new Map()
    for (const i of part) {
      const key = uv[2 * i + 1]
      if (!byV.has(key)) byV.set(key, [])
      byV.get(key).push(i)
    }
    const rings = [...byV.keys()].sort((a, b) => a - b).map((t) => byV.get(t))
    assert.equal(rings.length, part.length === 280 ? 28 : 20)
    const centers = rings.map((row) => {
      assert.equal(row.length, part.length === 280 ? 10 : 7)
      return [0, 1, 2].map((k) => row.reduce((s, i) => s + p[i * 3 + k], 0) / row.length)
    })
    const lock = { rings, centers }
    if (part.length === 280) main.push(lock)
    else outer[Number(centers[0][0] > 0)].push(lock)
  }
  assert.deepEqual([main.length, ...outer.map((x) => x.length)], [17, 5, 5])
  main.sort((a, b) => a.centers[0][0] - b.centers[0][0])
  for (const side of outer) side.sort((a, b) => a.centers[10][2] - b.centers[10][2])
  return { main, outer }
}

const [model, dir] = process.argv.slice(2)
const bytes = readFileSync(model)
modelStats(bytes)
const g = readGLB(bytes),
  { main, outer } = longLocks(g)
const mask = new Uint8Array(91612)
for (const [k, l] of [...main, ...outer.flat()].entries()) {
  for (const ring of l.rings.slice(l.rings.length / 2)) for (const i of ring) mask[i] = k + 1
}
const uv = g.read(3, Float32Array),
  joints = g.read(5, Uint16Array)
const bow = Uint8Array.from(mask, (_, i) =>
  Number(joints[i * 4] === 4 && joints[i * 4 + 1] === 5 && Math.abs(uv[2 * i + 1] - 0.22) < 0.001),
)
assert.equal(
  bow.reduce((a, x) => a + x, 0),
  1040,
)
const raw = Buffer.concat([g.read(2), g.read(5), g.read(6), g.read(8), mask, bow])

assert.equal(sha(raw), 'b879198a8e53bb1ad8e5a9cd517b6aaab6ce3d9b4f1d164e807973343f15ed1a')
save(join(dir, 'geometry.bin'), raw)
const ibm = g.read(g.json.accessors[g.json.skins[0].inverseBindMatrices].bufferView)
assert.equal(ibm.length, 65 * 64)
save(join(dir, 'bind.bin'), ibm)
report(join(dir, 'capture.json'), { model: identity.model, geometry: sha(raw), bind: sha(ibm) })
