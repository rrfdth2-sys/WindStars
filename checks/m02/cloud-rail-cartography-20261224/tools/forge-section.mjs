// Read the actual R8 Forge installer's cuboid descriptors only. No Rapier world,
// GPU context, game entrypoint, or storage. Only one 2D plane leaves this script.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { auditRoot, assemble, compileSource, sha, near } from './source.mjs'
const env = auditRoot(process.argv[2])
const api = await compileSource(
  env,
  'export {installUndergroundChain} from "./studio/forge/m02-underground-batch";export {Vector3,Quaternion} from "three"',
)
const { forgeLane } = await assemble(env, api)
const locks = JSON.parse(readFileSync(new URL('../data/source-hashes.json', import.meta.url)))
for (const [path, hash] of Object.entries(env.pins)) assert.equal(hash, locks[path], path)
const q = JSON.parse(readFileSync(new URL('../data/survey.json', import.meta.url)))
const cut = q.crossSection
const frame = api.railFrame(forgeLane.at(cut.sM))
const V = api.Vector3,
  f = frame.f,
  right0 = f
    .clone()
    .cross(new V(0, 1, 0))
    .normalize(),
  up0 = right0.clone().cross(f)
near(f.length(), 1)
near(f.dot(up0), 0)
near(up0.length(), 1)
const local = (v) => [v.dot(right0), v.dot(up0), v.dot(f)]
const heads = cut.heads.map((v) => local(new V(...v).sub(frame.p)))
const precision = (v) => Number(v.toFixed(8))
const parts = []
let count = 0
function section(desc, handle) {
  const h = desc.shape.halfExtents
  const p = new V().copy(desc.translation).sub(frame.p)
  const radius = Math.hypot(h.x, h.y, h.z)
  if (Math.abs(p.dot(f)) > radius + 1e-8 || p.length() > radius + 6) return
  const rot = new api.Quaternion().copy(desc.rotation)
  const corners = Array.from({ length: 8 }, (_, i) =>
    local(new V(i & 1 ? h.x : -h.x, i & 2 ? h.y : -h.y, i & 4 ? h.z : -h.z).applyQuaternion(rot).add(p)),
  )
  const points = []
  const record = (v) => {
    if (!points.some((a) => Math.hypot(a[0] - v[0], a[1] - v[1]) < 1e-8)) points.push(v.map(precision))
  }
  for (const [i, a] of corners.entries()) {
    if (Math.abs(a[2]) < 1e-9) record(a.slice(0, 2))
    for (const bit of [1, 2, 4])
      if (!(i & bit)) {
        const b = corners[i | bit]
        if (a[2] * b[2] < 0) {
          const t = a[2] / (a[2] - b[2])
          record([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
        }
      }
  }
  if (points.length < 3) return
  const x = points.reduce((s, a) => s + a[0], 0) / points.length,
    y = points.reduce((s, a) => s + a[1], 0) / points.length
  points.sort((a, b) => Math.atan2(a[1] - y, a[0] - x) - Math.atan2(b[1] - y, b[0] - x))
  parts.push({ handle, points, widthM: precision(h.z * 2), heightM: precision(h.y * 2) })
}
const world = {
  createCollider(desc) {
    const handle = count++
    section(desc, handle)
    return { handle }
  },
  updateSceneQueries() {},
}
const built = api.installUndergroundChain(
  'm02.forge.recovered.closed-survey',
  ['bluedepth-west-trunk', 'bluedepth-northwest-arc'].map((n) => env.example(n + '.candidate')),
  { world },
  { add() {} },
)
assert.equal(count, built.partCount)
assert.equal(built.buffers.length, 2)
for (const part of parts) {
  const h = part.handle,
    w = part.widthM
  part.kind = built.steel.has(h)
    ? 'steel'
    : built.footing.has(h)
      ? 'footing'
      : built.roadbed.has(h)
        ? 'roadbed'
        : w === 5.1
          ? 'roof'
          : w === 0.49
            ? 'wall'
            : w < 1
              ? 'fastener'
              : w === 1.72
                ? 'tie'
                : 'bed'
  delete part.handle
}
assert(parts.some((p) => p.kind === 'roof') && parts.some((p) => p.kind === 'wall'))
assert(parts.filter((p) => p.kind === 'steel').length >= 6)
const out =
  JSON.stringify({
    sM: cut.sM,
    origin: cut.origin,
    units: 'm',
    basis: [right0.toArray().map(precision), up0.toArray().map(precision)],
    nominalHeads: heads.map((v) => v.slice(0, 2).map(precision)),
    registeredBoxes: count,
    description: 'Crossing of box descriptors with local tangent-normal plane, before physics',
    parts,
  }) + '\n'
const dest = new URL('../data/forge-section.json', import.meta.url)
if (process.argv[3] === '--write') writeFileSync(dest, out)
else assert.equal(sha(out), sha(readFileSync(dest)))
console.log({ boxes: count, intersected: parts.length, sha: sha(out) })
