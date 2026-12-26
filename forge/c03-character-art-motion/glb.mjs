// No authoring data is written into the application. Only a supplied, pinned GLB
// is decoded. Keep compressed animation, UV, index and skin streams byte exact.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { MeshoptDecoder as decoder, MeshoptEncoder as encoder } from 'meshoptimizer'
await Promise.all([decoder.ready, encoder.ready])
export const sha = (b) => createHash('sha256').update(b).digest('hex')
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
  function replace(changes) {
    const doc = structuredClone(json),
      chunks = []
    let size = 0
    for (const [i, view] of doc.bufferViews.entries()) {
      const e = view.extensions?.[key] ?? view
      let payload = packed(i)
      if (changes.has(i)) {
        const value = changes.get(i)
        assert.equal(e.mode, 'ATTRIBUTES')
        assert.equal(value.byteLength, e.count * e.byteStride)
        const bytes = new Uint8Array(value.buffer, value.byteOffset, value.byteLength)
        payload = encoder.encodeGltfBuffer(bytes, e.count, e.byteStride, e.mode)
      }
      e.byteOffset = size
      e.byteLength = payload.length
      chunks.push(payload, Buffer.alloc(align(payload.length) - payload.length))
      size += align(payload.length)
    }
    doc.buffers[0].byteLength = size
    const text = Buffer.from(JSON.stringify(doc)),
      header = Buffer.alloc(28 + align(text.length), 0x20)
    header.writeUInt32LE(0x46546c67)
    header.writeUInt32LE(2, 4)
    header.writeUInt32LE(header.length + size, 8)
    header.writeUInt32LE(align(text.length), 12)
    header.writeUInt32LE(0x4e4f534a, 16)
    text.copy(header, 20)
    header.writeUInt32LE(size, header.length - 8)
    header.writeUInt32LE(0x004e4942, header.length - 4)
    return Buffer.concat([header, ...chunks])
  }
  return { json, packed, read, replace }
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

// The two brocade ties below the knot move with the mane and tips,
// distinct from the separate skirt ribbons and their own bones.
export function brocade(g) {
  const uv = g.read(3, Float32Array),
    j = g.read(5, Uint16Array)
  const ids = []
  for (let i = 0; i < j.length / 4; i++) {
    if (j[4 * i] === 4 && j[4 * i + 1] === 5 && Math.abs(uv[i * 2 + 1] - 0.22) < 0.001) ids.push(i)
  }
  assert.equal(ids.length, 1040)
  return ids
}
