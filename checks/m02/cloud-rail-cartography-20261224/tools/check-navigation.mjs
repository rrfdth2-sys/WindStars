// Exercise the independent adapter with the R8 map modules and real measurements.
// These are positions and fixture frames. Nothing here is a drive or a route grant.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { replay } from './original-map.mjs'
import { manifest, near, sha } from './source.mjs'
import { round } from './geometry.mjs'
import { originalSource } from '../navigation/host.mjs'
import { createRailPanel } from '../navigation/panel.mjs'
import { levels, survey, fitLayer, fallbackCamera } from '../navigation/model.mjs'
import { harness } from '../tests/ui-fixture.mjs'

const url = (p) => new URL('../' + p, import.meta.url)
const file = (p) => readFileSync(url(p))
const read = (p) => JSON.parse(file(p + '.json'))
const { env, map, makeMaps, renderer, nodes, lakeService } = await replay(process.argv[2])
const pins = { ...read('data/source-hashes'), ...read('data/map-hashes') }
for (const [file, pin] of Object.entries(env.pins)) assert.equal(pin, pins[file], file)
const chart = read('navigation/chart'),
  base = survey(chart),
  q = read('data/survey')
const view = (layer) => ({ scope: 'world', layer, w: 2048, h: 2048, project: (x, z) => [x, z] })
const pose = (mode = 'open') => ({ manifest, maps: makeMaps(mode) })
let snap,
  reads = 0
const source = originalSource({
  enabled: true,
  api: map,
  chart,
  read() {
    ++reads
    if (!snap) throw Error('service disposed')
    return snap
  },
})
assert.equal(reads, 0)
const summary = {}
let comparisons = 0,
  exact = 0,
  maximum = 0
for (const mode of ['open', 'main', 'west']) {
  snap = pose(mode)
  const live = source.sample()
  assert(
    live.live &&
      live.state === mode &&
      live.vehicles.length === 3 &&
      !live.walking.length &&
      !live.route.length,
  )
  const result = {}
  for (const layer of levels) {
    const n = { segments: 0, points: 0, vehicles: 0 }
    const f = fitLayer(live, layer, true, source.camera)
    const ff = fitLayer(live, layer, true, fallbackCamera)
    for (const k of ['ox', 'oz', 'zoom']) near(f[k], ff[k])
    for (const [i, m] of snap.maps.entries()) {
      const host = map.projectRailAtlas(m.atlas, view(layer), m.dynamic)
      const select = (e) => e.owner === i && e.layer === layer
      const side = live.network.filter(select),
        cars = live.vehicles.filter(select)
      assert.equal(host.network.length, side.length)
      assert.equal(host.vehicles.length, cars.length)
      if (cars.length) assert.deepEqual([cars[0].x, cars[0].z], [...host.vehicles[0].at])
      n.segments += side.length
      n.vehicles += cars.length
      const offline = base.network.filter(select)
      if (mode === 'open') assert.equal(offline.length, side.length)
      for (const [j, line] of side.entries()) {
        const p = host.network[j].points
        assert.equal(p.length, line.points.length)
        if (mode === 'open') assert.equal(p.length, offline[j].points.length)
        for (const [k, [x, z]] of p.entries()) {
          const [X, Z] = line.points[k]
          assert.equal(X, x)
          assert.equal(Z, z)
          exact++
          n.points++
          const [u, v] = map.project(f, x, z)
          const [a, b] = fallbackCamera.unproject(ff, u, v)
          near(x, a)
          near(z, b)
          if (mode === 'open') {
            const [ox, oz] = offline[j].points[k]
            maximum = Math.max(maximum, Math.hypot(ox - x, oz - z))
            comparisons++
          }
        }
      }
    }
    result[layer] = n
  }
  summary[mode] = result
}
assert.equal(comparisons, 1042)
assert.equal(exact, 3135)
assert(maximum < 0.000708)
const deniedGate = {
  indexFingerprint: lakeService.indexFingerprint,
  indexGeneration: lakeService.indexGeneration,
  regionReady: () => true,
  permitsBoundary: () => false,
}
const local = map.railServicePlan(lakeService, 1, 30)
assert.equal(local.length, 1)
const badLeg = { ...local[0], runId: 'unused' }
snap = pose()
const lake = snap.maps[0].dynamic,
  mine = snap.maps[2].dynamic
const displayed = (plan) => {
  lake.selected = plan
  return source.sample().route
}
const accepted = displayed(local)
assert(accepted.length > 0 && accepted.every((e) => e.owner === 0 && e.layer === 'L0'))
const original = map.projectRailAtlas(snap.maps[0].atlas, view('L0'), lake).route
assert.equal(JSON.stringify(accepted.map((p) => p.points)), JSON.stringify(original.map((p) => p.points)))
assert(accepted.every((s) => s.direction === 1))
const reverse = displayed(map.railServicePlan(lakeService, 30, 1))
assert.equal(reverse.length, accepted.length)
assert(reverse.every((s) => s.direction === -1))
for (const legs of [
  map.railServicePlan(lakeService, 1, 60),
  map.railServicePlan(lakeService, 1, 60, deniedGate),
  [local[0], badLeg],
  [{ ...local[0], toM: NaN }],
  [{ ...local[0], fromM: '2' }],
  [null],
  undefined,
]) {
  assert.equal(displayed(legs).length, 0)
}
mine.selected = [{ runId: snap.maps[2].atlas.runs[0].id, fromM: 0, toM: 1 }]
assert.equal(source.sample().route.length, 0)
const keys = ['moon-out', 'moon-top', 'moon-ramp', 'moon-foot']
const path = keys.map((k) => map.wayNodes[k])
snap.player = path[0]
snap.guide = { plan: { state: 'walk', line: path } }
const prefix = source.sample().walking
assert.equal(map.waySlice(path, 'L0').length, 3)
assert.equal(prefix.length, 1)
assert.deepEqual(
  prefix[0].points,
  path.slice(0, 2).map((p) => [p.x, p.z]),
)
snap.player = path[3]
assert.equal(source.sample().walking.length, 0)
snap.player = path[0]
snap.guide.plan.state = 'blocked'
assert.equal(source.sample().walking.length, 0)
snap.guide.plan = { state: 'walk', line: [path[0], { ...path[1], x: Infinity }] }
assert.equal(source.sample().walking.length, 0)
snap.player = { ...path[0], layer: 'L3' }
assert(!source.sample().player)

// Invalid dynamic data for one owner never carries its route, car or active turnout.
// A failed whole report retains only the offline 'open' strokes.
let invalid = 0
function blank() {
  const r = source.sample()
  assert(!r.live && !r.vehicles.length && !r.walking.length && !r.route.length && !r.player)
  assert.equal(r.state, 'open')
  assert.deepEqual(r.network, base.network)
  invalid++
}
snap = null
blank()
snap = pose('main')
snap.manifest = 'other-build'
blank()
snap = pose()
snap.maps.pop()
blank()
snap = pose()
snap.maps[1] = snap.maps[0]
blank()
for (const change of [
  { scope: 'preview' },
  { revision: 'new-revision' },
  { units: 'cm' },
  { world: 'other' },
  { north: '+Z' },
]) {
  snap = pose()
  snap.maps[1].atlas = { ...snap.maps[1].atlas, ...change }
  blank()
}
snap = pose('main')
snap.maps[2].atlas = structuredClone(snap.maps[2].atlas)
assert(source.sample().live)
snap.maps[2].atlas.runs[0].spans[0].samples[0].x += 0.001
blank()
snap = pose('west')
snap.maps = Array.from(snap.maps).reverse()
assert.equal(source.sample().state, 'west')
let partial = 0
for (const change of [
  (d) => {
    d.scope = 'preview'
  },
  (d) => {
    d.revision = 'old'
  },
  (d) => {
    d.id = 'extra-owner'
  },
  (d) => {
    d.vehicles[0].id = 'unknown'
  },
  (d) => {
    d.vehicles.push(d.vehicles[0])
  },
  (d) => {
    d.vehicles[0].position[1] = NaN
  },
  (d) => {
    d.vehicles[0].layer = 'L+2'
  },
  (d) => {
    d.vehicles = []
  },
]) {
  snap = pose('main')
  change(snap.maps[2].dynamic)
  const out = source.sample()
  assert.equal(out.state, 'open')
  assert.equal(out.vehicles.length, 2)
  assert(!out.vehicles.some((p) => p.owner === 2))
  assert.deepEqual(
    out.network.filter((p) => p.owner === 2),
    base.network.filter((p) => p.owner === 2),
  )
  partial++
}
snap = pose('main')
for (const m of snap.maps) m.dynamic.revision = 'old'
blank()
snap = pose('west')
snap.maps[0].dynamic.selected = local
snap.maps[0].dynamic.revision = 'old'
assert.equal(source.sample().route.length, 0)
assert.equal(source.sample().vehicles.length, 2)
let observed = 0
for (const e of env.shaft.events.filter((e) => e.cart && e.lift?.side)) {
  snap = pose()
  const layer = e.lift.side === 'low' ? 'L-2' : 'L0'
  const v = snap.maps[2].dynamic.vehicles[0]
  v.layer = layer
  v.position = [...e.cart]
  const car = source.sample().vehicles.find((t) => t.owner === 2)
  assert.equal(car.layer, layer)
  assert.equal(car.x, e.cart[0])
  assert.equal(car.z, e.cart[2])
  observed++
}
assert.equal(observed, 3)

// Mount the original painter in the private VM only. No sidecar API can mount one.
const world = Object.freeze({
  points: Object.freeze([]),
  markers: Object.freeze([]),
  save: Object.freeze({ unlocked: Object.freeze([]), visits: Object.freeze([]) }),
})
const walks = { sites: [], seen: () => false }
const stable = pose('main')
stable.maps[0].dynamic.selected = local
for (const m of stable.maps) {
  const d = m.dynamic,
    v = d.vehicles[0]
  Object.freeze(v.position)
  Object.freeze(v)
  Object.freeze(d.vehicles)
  Object.freeze(d.selected)
  Object.freeze(d)
  Object.freeze(m)
}
Object.freeze(stable.maps)
Object.freeze(stable)
const services = stable.maps.map((m) => Object.freeze({ map: () => m }))
map.bindM02Maps(services)
const pixels = (c) => {
  const rgba = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
  return sha(Buffer.from(rgba))
}
function capture() {
  const result = {}
  for (const layer of levels) {
    const x = layer === 'L0' ? 16 : -96,
      z = layer === 'L0' ? -66 : -187
    const sheet = map.atlas(x, z, [], [], walks, layer, world, 'L0')
    assert.equal(sheet.width, 1020)
    if (layer === 'L0')
      assert.deepEqual(JSON.parse(sheet.dataset.m02SelectedAtlases), [stable.maps[0].atlas.id])
    map.radar(x, z, 0, [], [], walks, layer, world)
    const radar = nodes.get('radar')
    assert.equal(radar.width, 280)
    result[layer] = {
      atlas: pixels(sheet),
      radar: pixels(radar),
      counts: sheet.dataset.m02Rail,
      selection: sheet.dataset.m02SelectedAtlases,
    }
    map.closeChart()
  }
  return result
}
const frozen = () => JSON.stringify([world, stable.maps.map((m) => [m.atlas, m.dynamic]), chart])
// map.atlas(..., directory=undefined) requests a fresh catalog on each native draw.
// Compare identity only across the independent panel. Compare values after native repaint.
const before = capture(),
  originalInputs = sha(frozen()),
  catalog = map.atlasData(world, []),
  catalogDigest = sha(JSON.stringify(catalog))
const h = harness(renderer)
const mid = pose('west'),
  shaft = q.shafts[1],
  transit = mid.maps[2].dynamic.vehicles[0]
transit.position = shaft.axis[0].map((v, j) => (v + shaft.axis[1][j]) / 2)
transit.layer = 'L-1'
mid.player = path[0]
mid.guide = { plan: { state: 'walk', line: path } }
mid.maps[0].dynamic.selected = local
const midData = (() => {
  snap = mid
  return source.sample()
})()
const middle = midData.vehicles.find((v) => v.owner === 2)
const f = fitLayer(midData, 'L-1', false, source.camera)
const projected = map.project(f, middle.x, middle.z)
near(projected[0], 0)
near(projected[1], 0)
const mark = reads
const panel = createRailPanel({ enabled: true, document: h.document, source, clock: h.clock })
h.slot.append(panel.element)
assert.equal(h.alarms.size, 1)
assert.match(h.css('caption').textContent, /宿主选线/)
assert.match(h.css('caption').textContent, /原步行提示/)
h.tap('S02')
assert.match(h.css('distance').textContent, /相对当前位置/)
h.tap('L-2')
assert.match(h.css('caption').textContent, /原图显示西位/)
h.tap('car2')
assert.equal(h.action('L-1').getAttribute('aria-pressed'), 'true')
const midPixels = pixels(h.canvas())
h.tap('player')
assert.equal(h.action('L0').getAttribute('aria-pressed'), 'true')
h.tap('car2')
assert.equal(reads, mark + 1)
const late = [...h.alarms.values()][0]
h.tap('refresh')
assert.equal(reads, mark + 2)
assert.equal(h.alarms.size, 1)
late()
assert(h.action('car2') && h.action('player'))
h.timeout()
assert.equal(h.alarms.size, 0)
assert.match(h.css('tag').textContent, /已过期/)
assert.notEqual(midPixels, pixels(h.canvas()))
assert(!h.action('car2', true) && !h.action('player', true))
h.tap('L-2')
assert.match(h.css('caption').textContent, /活动段留空/)
snap = stable
panel.refresh()
assert(h.action('car2'))
assert.equal(h.alarms.size, 1)
assert.match(h.css('caption').textContent, /原图显示主位/)
snap = null
panel.refresh()
assert(!h.action('car2', true))
assert.equal(h.alarms.size, 0)
snap = stable
panel.refresh()
h.tap('L0')
h.tap('works')
h.tap('S17')
h.equipment('7')
assert.match(h.css('distance').textContent, /新轨 0 m/)
for (const k of ['plus', 'minus', 'fit', 'L+1', 'L+2', 'shaft']) h.tap(k)
h.tap('close')
panel.dispose()
const finalReads = reads
panel.refresh()
h.timeout()
assert.equal(reads, finalReads)
assert(!h.alarms.size && !h.slot.children.length)
assert.equal(sha(frozen()), originalInputs)
assert.equal(map.atlasData(world, []), catalog)
const after = capture()
assert.deepEqual(after, before)
assert.equal(sha(frozen()), originalInputs)
assert.equal(sha(JSON.stringify(map.atlasData(world, []))), catalogDigest)

// Compare the packed JS to the module at three CSS sizes, independent of fonts.
// We compare only within the same machine. No game pixels are copied or saved.
const widths = [284, 510, 710]
let pixelChecks = 0
for (const w of widths) {
  const app = harness(renderer, w),
    offline = harness(renderer, w)
  app.standalone()
  assert.equal(app.reads, 0)
  app.start.onclick()
  const localPanel = createRailPanel({ enabled: true, chart, document: offline.document, clock: offline.clock })
  offline.slot.append(localPanel.element)
  let last
  for (const command of ['start', 'L-2', 'works', 'L-1', 'L0', 'S17', 'Y-5440000', 'S03', 'L+2']) {
    for (const frame of [app, offline]) {
      if (command === 'Y-5440000') frame.equipment('7')
      else if (command !== 'start') frame.tap(command)
    }
    const now = pixels(app.canvas())
    assert.equal(now, pixels(offline.canvas()), command)
    assert.notEqual(now, last)
    last = now
    pixelChecks++
  }
  app.tap('close')
  localPanel.dispose()
  assert(!app.alarms.size && !offline.alarms.size && !app.slot.children.length && !offline.slot.children.length)
}
const result = {
  schema: 'windstars.m02.locator-check.v1',
  manifest,
  scope: 'R8 original map modules in memory, native canvas and synthetic UI events only',
  chartSHA256: sha(file('navigation/chart.json')),
  portableSHA256: sha(file('navigation/preview.html')),
  portableBytes: file('navigation/preview.html').length,
  positions: 'station-anchor fixtures, three separate R8 receipt poses and one constructed shaft midpoint',
  layersByTurnout: summary,
  allOriginalCoordinatesChecked: exact,
  portablePointsCompared: comparisons,
  maximumPortablePlanErrorMM: round(maximum * 1000, 6),
  invalidWholeReportsCleared: invalid,
  invalidOwnerReportsHidden: partial,
  waypointPrefix: { native: 3, shownOnSameLayer: prefix[0].points.length },
  selectedLocalStrokes: accepted.length,
  reverseLocalStrokes: reverse.length,
  deniedBoundaryStrokes: 0,
  shaftSelectedStrokes: 0,
  receiptShaftPoses: observed,
  shaftMidpointAfterFit: [...projected].map((x) => round(x)),
  originalComparison: {
    matchedAtlasViews: levels.length,
    matchedRadarViews: levels.length,
    sharedCatalogUnchanged: true,
    frozenInputsUnchanged: true,
  },
  portableComparison: { logicalWidths: widths, matchedCanvases: pixelChecks },
  timer: {
    expiresAfterMs: 5000,
    lateCallbackIgnored: true,
    remainingAfterClose: h.alarms.size,
    polling: false,
  },
  grants: 0,
  webGestureRun: false,
  androidRun: false,
  drivesPerformed: 0,
}
const json = JSON.stringify(result, null, 2) + '\n'
if (process.argv[3] === '--write') writeFileSync(url('data/navigation-check.json'), json)
else assert.equal(sha(json), sha(file('data/navigation-check.json')))
console.log(json)
