// Usage: node bake.mjs ORIGINAL.glb NEW.glb [mantle.json]
// Import bake() for a Forge preview in memory. Never write over source or output.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { MeshoptEncoder as encoder } from 'meshoptimizer'
import { readGLB, longLocks, brocade, sha } from './glb.mjs'
export const sourceHash = 'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588'
const recipePath = new URL('./mantle.json', import.meta.url)
const clamp = (x) => Math.min(1, Math.max(0, x))
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const bell = (x, width) => Math.exp(-((x / width) ** 2))
const mix = (a, b, w) => a + (b - a) * clamp(w)
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const sub = (a, b) => a.map((x, i) => x - b[i])
function validate(recipe) {
  const { shape: s, color: c, mainTips, outerTips } = recipe
  assert.equal(recipe.schema, 'windstars.c03.liora.mantle/1')
  assert.equal(recipe.sourceSHA256, sourceHash)
  assert.equal(mainTips.length, 17)
  assert.equal(outerTips.length, 5)
  const triplet = (a, min, max) =>
    Array.isArray(a) && a.length === 3 && a.every((x) => Number.isFinite(x) && x >= min && x <= max)
  assert([...mainTips, ...outerTips].every((v) => triplet(v, -45, 45) && Math.hypot(...v) <= 46))
  assert([c.valley, c.frost, c.silver].every((v) => triplet(v, 0, 1)))
  assert(
    [c.glaze, c.rootShadow, c.grooveShadow, c.reflection, c.accentVariation].every(
      (x) => Number.isFinite(x) && x >= 0 && x <= 1,
    ),
  )
  assert([s.start, s.flare, s.flareWidth, s.flareMm, c.arcY, c.arcWidth].every(Number.isFinite))
  assert(
    [s.midBackMm, s.sideBackMm, s.shoulderClearanceMm].every((x) => Number.isFinite(x) && x >= 0 && x <= 35),
  )
  assert(Number.isFinite(s.bowClearanceMm) && s.bowClearanceMm >= 0 && s.bowClearanceMm <= 56)
  assert(
    s.start >= 0.43 &&
      s.start < 0.68 &&
      s.flare >= 0.6 &&
      s.flare <= 0.84 &&
      s.flareWidth >= 0.09 &&
      s.flareWidth <= 0.18,
  )
  assert(
    s.flareMm >= 0 &&
      s.flareMm <= 10 &&
      c.arcWidth >= 0.025 &&
      c.arcWidth <= 0.12 &&
      c.arcY >= 1.15 &&
      c.arcY <= 1.42,
  )
}
export function bake(bytes, recipe = JSON.parse(readFileSync(recipePath))) {
  assert.equal(sha(bytes), sourceHash, 'Only the verified R20 Liora is supported')
  validate(recipe)
  const g = readGLB(bytes),
    { main, outer } = longLocks(g)
  const p = g.read(2, Float32Array),
    uv = g.read(3, Float32Array),
    col = g.read(7, Float32Array)
  const raw = g.read(4, Uint8Array, false),
    n = g.read(4, Int8Array)
  const normals = [],
    changed = []
  const { shape: s, color: c } = recipe
  function adjust({ rings, centers }, tip, lane, side) {
    const length = rings.length - 1
    const depth = Math.sin(lane * 2.4 + 0.31)
    const offsets = centers.map((_, i) => {
      const t = i / length,
        bend = smooth((t - s.start) / (1 - s.start))
      const flare =
        s.flareMm * bell(t - s.flare, s.flareWidth) * smooth((t - s.start) / 0.15) * smooth((1 - t) / 0.17)
      const q = smooth((Math.abs(lane) - 1) / 7)
      const sweep = smooth((t - 0.29) / 0.43) * (1 - mix(0.24, 0.04, q) * smooth((t - 0.78) / 0.22))
      return [
        (tip[0] * bend + (side || lane / 8) * flare + Math.sign(lane) * q * s.shoulderClearanceMm * sweep) *
          0.001,
        tip[1] * bend * 0.001,
        (tip[2] * bend + flare * (0.45 + 0.27 * depth) + sweep * mix(s.midBackMm, s.sideBackMm, q)) * 0.001,
      ]
    })
    for (let j = 0; j <= length; j++) {
      const a = Math.max(0, j - 1),
        b = Math.min(length, j + 1)
      const tangent = sub(centers[b], centers[a]),
        delta = sub(offsets[b], offsets[a])
      const denom = dot(tangent, tangent) + dot(tangent, delta)
      assert(denom > 1e-9)
      const t = j / length
      // Shared colour at a collapsed tip prevents radial colour pinwheels.
      for (const i of rings[j]) {
        const k = 3 * i,
          normal = Array.from(n.subarray(4 * i, 4 * i + 3))
        if (dot(offsets[j], offsets[j]) > 0 || dot(delta, delta) > 0) {
          // Inverse transpose of a ring translation varying along the centreline.
          const q = normal.map((x, k) => x - (tangent[k] * dot(normal, delta)) / denom)
          const size = Math.hypot(...q)
          assert(size > 0)
          normals.push(...q.map((x) => x / size), 0)
          changed.push(i)
          for (let axis = 0; axis < 3; axis++) p[k + axis] += offsets[j][axis]
        }
        const fiber = (uv[2 * i] - 0.059) / 0.042,
          edge = fiber * fiber * smooth((1 - t) / 0.09) * smooth(t / 0.08)
        const x = Math.abs(p[k]),
          y = p[k + 1]
        const flow = smooth((t - 0.35) / 0.51)
        const pocket = bell(y - 1.51 - 0.29 * x, 0.064)
        const band = bell(y - c.arcY + 0.24 * x - 0.014 * depth, c.arcWidth)
        const occlusion =
          c.grooveShadow * edge * (0.45 + 0.55 * flow) +
          c.rootShadow * pocket +
          c.accentVariation * flow * (0.62 + 0.52 * depth) -
          0.06 * Number(!!side)
        const sheen = c.reflection * band * (1 - 0.9 * edge) * (0.76 + 0.21 * Math.cos(2.24 * lane))
        const ice = c.glaze * smooth((t - 0.6) / 0.4) * (0.77 + 0.2 * Math.cos(1.9 * lane))
        for (let axis = 0; axis < 3; axis++) {
          const under = mix(col[k + axis], c.valley[axis] * 0.51, occlusion)
          col[k + axis] = mix(mix(under, c.frost[axis], ice), c.silver[axis], sheen)
        }
      }
    }
  }
  main.forEach((lock, i) => adjust(lock, recipe.mainTips[i], i - 8, 0))
  outer.forEach((strand, j) =>
    strand.forEach((lock, i) => {
      const [x, y, z] = recipe.outerTips[i],
        side = j ? 1 : -1
      adjust(lock, [x * side, y, z], side * (i + 9), side)
    }),
  )
  // Match the back curve on the two brocade ties. Displace below the knot
  // only and transform their gold trim with the exact same height function.
  for (const i of brocade(g)) {
    const t = clamp((1.54 - p[3 * i + 1]) / 0.31)
    if (t === 0) continue
    p[3 * i + 2] += s.bowClearanceMm * 0.001 * smooth(t)
    const normal = Array.from(n.subarray(i * 4, i * 4 + 3))
    normal[1] += ((s.bowClearanceMm * 0.001 * 6 * t * (1 - t)) / 0.31) * normal[2]
    const size = Math.hypot(...normal)
    assert(size > 0)
    normals.push(...normal.map((x) => x / size), 0)
    changed.push(i)
  }
  if (changed.length) {
    const encoded = encoder.encodeFilterOct(new Float32Array(normals), changed.length, 4, 8)
    changed.forEach((id, i) => raw.set(encoded.subarray(i * 4, i * 4 + 4), id * 4))
  }
  return g.replace(
    new Map([
      [2, p],
      [4, raw],
      [7, col],
    ]),
  )
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [source, target, path = recipePath] = process.argv.slice(2)
  assert(source && target, 'Supply ORIGINAL.glb, NEW.glb and optionally a JSON recipe')
  const model = bake(readFileSync(source), JSON.parse(readFileSync(path)))
  writeFileSync(target, model, { flag: 'wx', mode: 0o600 })
  console.log(JSON.stringify({ sha256: sha(model), bytes: model.length }))
}
