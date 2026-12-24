// Generate world-space map primitives with the original projector. Do not
// serialize original runtime objects, signal state, player positions or textures.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { replay } from './original-map.mjs'
import { decode } from './geometry.mjs'
import { manifest, near, sha } from './source.mjs'
import { inkSignature, levels, survey } from '../navigation/model.mjs'
const read = (name) => JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url)))
const pins = { ...read('source-hashes'), ...read('map-hashes') }
const { env, map, makeMaps, carIds } = await replay(process.argv[2])
for (const [path, key] of Object.entries(env.pins)) assert.equal(key, pins[path], path)
const q = read('survey'),
  record = read('map-audit'),
  wire = { ...read('surface'), ...read('below') }
const refs = makeMaps('open')
const owners = refs.map(({ atlas }, i) => {
  const signatures = {}
  for (const state of ['main', 'west', 'open']) {
    const a = makeMaps(state)[i].atlas
    signatures[a.revision] = inkSignature(a)
  }
  return { id: atlas.id, car: carIds[i], name: ['银月线', '玉谷联络', '潮汐原井'][i], signatures }
})
const stops = refs.flatMap((m) => map.railAtlasStops(m.atlas, 'world'))
const stations = q.stations.map((s) => {
  const marker = stops.find((t) => t.id.endsWith('/' + s.id))
  assert.equal(!!marker, s.visibility.startsWith('atlas'))
  if (marker) {
    near(marker.x, s.xyz[0])
    near(marker.z, s.xyz[2])
    assert.equal(marker.layer, s.layer)
  }
  return {
    code: s.code,
    title: s.title,
    layer: s.layer,
    x: s.xyz[0],
    y: s.xyz[1],
    z: s.xyz[2],
    kind: s.visibility,
    marker: marker?.id,
  }
})
const pack = (points) => {
  let x = 0,
    z = 0
  return points.flatMap(([a, b]) => {
    const u = Math.round(a * 1000),
      v = Math.round(b * 1000),
      delta = [u - x, v - z]
    x = u
    z = v
    return delta
  })
}
const network = []
for (const layer of levels) {
  for (const [i, m] of refs.entries()) {
    const projected = map.projectRailAtlas(m.atlas, {
      scope: 'world',
      w: 2048,
      h: 2048,
      layer,
      project: (x, z) => [x, z],
    })
    assert(!projected.vehicles.length && !projected.route.length)
    for (const s of projected.network) network.push([layer, i, pack(s.points)])
  }
}
for (const layer of levels)
  assert.equal(network.filter((e) => e[0] === layer).length, +record.baseline[layer].projected.split('/')[1])
// Engineering overlays are strictly separate. Do not paint inactive turnout
// combinations in the lower corridor or cover borrowed registered mileage.
const nodes = new Map(q.nodes.map((n) => [n.id, n]))
const works = []
for (const e of q.edges) {
  const from = nodes.get(e.u).sM
  const add =
    ['JL', 'CH', 'C', 'W', 'F', 'Y', 'P', 'D', 'K', 'E'].includes(e.line) ||
    (e.line === 'R' && from >= q.shared.donors[1][1] - 1e-6) ||
    (e.line === 'J' && from >= q.shared.donors[2][2] - 1e-6)
  if (!add) continue
  if (e.line === 'Y') assert(from >= 5)
  const points = decode(wire[e.id]).map(([, x, , z]) => [x, z])
  works.push([e.layer, e.id, pack(points)])
}
const symbols = []
for (const s of q.switches) {
  const [x, y, z] = s.xyz,
    n = nodes.get(s.origin)
  symbols.push({ type: 'switch', node: n.id, x, y, z, layer: n.line === 'T' ? 'L-2' : 'L0', title: s.title })
}
for (const n of q.nodes.filter((n) => n.tags.some((t) => t.startsWith('buffer/')))) {
  const [x, y, z] = n.xyz
  symbols.push({
    type: 'buffer',
    node: n.id,
    x,
    y,
    z,
    layer: n.line === 'F' ? 'L-2' : 'L0',
    title:
      n.line === 'Y'
        ? '车场 5.44 m 挡架'
        : n.line === 'M'
          ? '南鞍挡架'
          : n.sM === 0
            ? 'Forge 起点挡架'
            : 'Forge 终点挡架',
  })
}
const [shaftX, , shaftZ] = q.shafts[1].axis[0]
for (const h of q.shafts) {
  const [x, , z] = h.axis[0]
  for (const layer of h.id === q.shafts[1].id ? ['L-2', 'L-1', 'L0'] : ['L0'])
    symbols.push({ type: 'lift', node: h.id, x, z, heights: h.axis.map((p) => p[1]), layer, title: h.title })
}
const out = {
  schema: 'windstars.m02.locator.v1',
  manifest,
  owners,
  names: map.layerNames,
  stations,
  network,
  works,
  symbols,
  shaft: [shaftX, shaftZ],
}
const derived = survey(out)
assert.equal(derived.network.length, 109)
assert.equal(derived.stations.filter((s) => s.marker).length, 11)
const total = (e) => e.reduce((n, p) => n + p[2].length / 2, 0)
const dest = new URL('../navigation/chart.json', import.meta.url)
const bytes = JSON.stringify(out) + '\n'
if (process.argv[3] === '--write') writeFileSync(dest, bytes)
else assert.equal(sha(readFileSync(dest)), sha(bytes))
console.log({
  registered: network.length,
  works: works.length,
  networkPoints: total(network),
  workPoints: total(works),
  bytes: Buffer.byteLength(bytes),
  sha: sha(bytes),
})
