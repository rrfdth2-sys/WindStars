// Re-export only engineering facts from the original map. No original assets or pixels.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { replay } from './original-map.mjs'
import { manifest, near, sha } from './source.mjs'
import { decode, round } from './geometry.mjs'
const data = (name) => new URL('../data/' + name + '.json', import.meta.url)
const read = (name) => JSON.parse(readFileSync(data(name)))
const q = read('survey'),
  wire = { ...read('surface'), ...read('below') }
const { env, api, map, nodes, makeMaps, lakeService, shared, origin, registration, carIds, renderer } =
  await replay(process.argv[2])
const pins = read('source-hashes')
for (const [name, key] of Object.entries(env.pins)) if (name in pins) assert.equal(key, pins[name], name)
const extra = Object.fromEntries(
  Object.entries(env.pins)
    .filter(([k]) => !(k in pins))
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
)
const modes = ['main', 'west', 'open']
const layers = ['L0', 'L-1', 'L-2', 'L+1', 'L+2']
assert.deepEqual(Object.keys(map.layerNames).sort(), [...layers].sort())
const h = env.shaft.summary
assert.deepEqual([...h.otherOwners, h.vehicle.replace('.loaded', '')], registration.owners)
const world = Object.freeze({
  points: Object.freeze([]),
  markers: Object.freeze([]),
  save: Object.freeze({ unlocked: Object.freeze([]), visits: Object.freeze([]) }),
})
const walk = {
  sites: [],
  seen() {
    return false
  },
}
const jump = () => {
  throw Error('No travel or activation in a map test')
}
const stations = new Map(q.stations.map((s) => [s.id, s]))
const code = (s) => stations.get(s.id.split('/').at(-1))?.code
const empty = { network: [], route: [], vehicles: [], stops: [] }
const modesHere = makeMaps()
let mounted = modesHere
const services = modesHere.map((m, i) => ({ map: () => mounted[i] }))
const base = (layer) =>
  layer === 'L0'
    ? { ox: 0, oz: 0, zoom: 1 }
    : layer.startsWith('L-')
      ? { ox: -118, oz: layer === 'L-1' ? -96 : -170, zoom: 3.65 }
      : layer === 'L+1'
        ? { ox: 58, oz: -93, zoom: 1.38 }
        : { ox: 128.5, oz: -114, zoom: 498 / 298 }
const view = (layer, frame = base(layer), mini = false) => ({
  scope: 'world',
  w: mini ? 280 : 510,
  h: mini ? 280 : 510,
  circle: mini,
  layer,
  project: (x, z) => map.project(frame, x, z),
})
const projectAll = (maps, window) =>
  Object.fromEntries(
    Object.keys(empty).map((k) => [
      k,
      maps.flatMap((m) => map.projectRailAtlas(m.atlas, window, m.dynamic)[k]),
    ]),
  )
const count = (p) => [p.stops.length, p.network.length, p.vehicles.length].join('/')

const scan = (canvas) => canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
const differs = (a, b) => a.some((v, i) => v !== b[i])
function render(layer, panel = 'travel', x = 0, z = 0) {
  const guide = panel === 'navigate' ? { goals: map.wayGoals, choose: jump, ambiguous: jump } : undefined
  const index = panel === 'index' ? { tap: jump } : undefined
  const sheet = map.atlas(x, z, [], [], walk, layer, world, 'L0', guide, index)
  assert.equal(sheet.width, 1020)
  assert.equal(sheet.height, 1020)
  return sheet
}
function radar(layer) {
  const [x, z] = layer === 'L0' ? [16, -66] : [-96, -187]
  map.radar(x, z, 0, [], [], walk, layer, world)
  const native = nodes.get('radar')
  assert.equal(native.width, 280)
  return scan(native)
}
const before = {}
map.bindM02Maps([])
for (const layer of layers) {
  before[layer] = { chart: scan(render(layer)), mini: radar(layer) }
  map.closeChart()
}
const pre = map.atlasData(world, []),
  nonRailItemCount = pre.items.length
map.bindM02Maps(services)
const catalog = map.atlasData(world, [])
assert.notEqual(pre, catalog)
assert.equal(catalog.items.length, nonRailItemCount + 11)
const stationItems = catalog.items.filter((s) => s.id.startsWith('atlas/rail/'))
assert.equal(stationItems.length, 11)
assert.equal(new Set(stationItems.map((s) => s.id)).size, 11)
for (const s of stationItems) {
  const row = stations.get(s.id.split('/').at(-1))
  assert(row.visibility.startsWith('atlas'))
  near(row.xyz[0], s.x)
  near(row.xyz[2], s.z)
  assert.equal(row.layer, s.layer)
  assert.equal(row.title, s.title)
  assert(!s.travel && map.resolveAtlasTravel(world, [], [], s.layer, s) === undefined)
}
const rawStops = mounted.flatMap((m) => map.railAtlasStops(m.atlas, 'world'))
assert.equal(rawStops.length, 11)
const keyS03 = rawStops.find((s) => code(s) === 'S03').id
assert.equal(shared.ownership.berths[0].markerId, keyS03)
assert.equal(rawStops.filter((s) => s.id === keyS03).length, 1)
assert(!map.wayGoals.some((g) => stationItems.some((s) => s.id === g.id)))
const up = map.wayEdges.find((edge) => edge.kind === 'lift'),
  liftNodes = [map.wayNodes[up.a], map.wayNodes[up.b]]
assert.notEqual(liftNodes[0].layer, liftNodes[1].layer)
assert.equal(map.waySlice(liftNodes, liftNodes[0].layer).length, 2)
assert.equal(map.waySlice(liftNodes, liftNodes[1].layer).length, 0)
const baseline = {}
for (const layer of layers) {
  const frame = base(layer),
    win = view(layer, frame),
    proj = projectAll(mounted, win)
  const sheet = render(layer)
  assert.equal(sheet.dataset.m02Rail, count(proj))
  assert.equal(sheet.dataset.m02SelectedAtlases, '[]')
  const fullDelta = differs(before[layer].chart, scan(sheet)),
    radarDelta = differs(before[layer].mini, radar(layer))
  assert.equal(fullDelta, layer === 'L0' || layer === 'L-2', layer + ' atlas')
  assert.equal(radarDelta, layer === 'L0' || layer === 'L-2', layer + ' radar')
  const icons = {}
  // Test the pure legend cull separately. Original drawing adds its own avoid rectangles.
  for (const panel of ['travel', 'index', 'navigate']) {
    const chart = render(layer, panel)
    assert.equal(chart.dataset.m02Rail, count(proj))
    const pen = renderer.createCanvas(510, 510).getContext('2d')
    const spots = map.legend(pen, catalog, layer, frame, { pins: [], panel })
    icons[panel] = Array.from(
      spots.filter((p) => code(p.item)),
      (p) => code(p.item),
    ).sort()
    if (panel === 'travel') assert.equal(icons[panel].length, 0)
  }
  baseline[layer] = {
    frame,
    projected: count(proj),
    nativeFullDifferent: fullDelta,
    nativeRadarDifferent: radarDelta,
    standaloneLegendNoObstacles: icons,
  }
  map.closeChart()
}

// Independent crosswalk from local registered atlas metres to the engineering line index.
const ps = new Map(
  q.lines.map((l) => [l.id, q.edges.filter((e) => e.line === l.id).flatMap((e) => decode(wire[e.id]))]),
)
const line = (id, s) => {
  const a = ps.get(id)
  const i = a.findIndex((t) => t[0] >= s)
  if (i <= 0) {
    const v = i === 0 ? a[0] : a.at(-1)
    assert(Math.abs(s - v[0]) < 0.00015)
    return v.slice(1)
  }
  const u = a[i - 1],
    v = a[i],
    t = (s - u[0]) / (v[0] - u[0])
  return v.slice(1).map((n, j) => u[j + 1] + t * (n - u[j + 1]))
}
const join = origin.tie,
  donors = q.shared.donors
const onGuest = (s) =>
  s < join.northM
    ? ['N', donors[0][1] + s]
    : s < join.hollowM
      ? ['I', s - join.northM]
      : s < join.jadeM
        ? ['R', join.jadeM - s]
        : ['J', s - join.jadeM]
const crosswalk = {}
let maxError = 0,
  checks = 0
for (const [oi, m] of mounted.entries()) {
  let offset = 0
  for (const [j, r] of m.atlas.runs.entries()) {
    const ref = oi === 0 ? 'N' : oi === 1 ? 'borrowed' : j < 3 ? ['T', 'B', 'H'][j] : 'M'
    crosswalk[r.id] = { axis: ref, start: round(offset, 9) }
    if (ref === 'N' || ref === 'M') offset += r.lengthM
  }
}
const atlasStats = {}
for (const mode of modes) {
  mounted = makeMaps(mode)
  const { owners } = api.validateUnifiedRail(mounted)
  assert.deepEqual(owners, registration.owners)
  const lengths = Object.fromEntries(layers.map((layer) => [layer, 0]))
  for (const m of mounted) {
    assert(Object.isFrozen(m.atlas) && m.atlas.scope === 'world')
    for (const r of m.atlas.runs) {
      const link = crosswalk[r.id]
      for (const s of r.spans) {
        lengths[s.layer] += s.toM - s.fromM
        for (const pt of s.samples) {
          const [id, d] = link.axis === 'borrowed' ? onGuest(pt.m) : [link.axis, link.start + pt.m]
          const [x, , z] = line(id, d),
            delta = Math.hypot(pt.x - x, pt.z - z)
          assert(delta < 0.001, r.id + ' error ' + delta + ' m at ' + pt.m)
          maxError = Math.max(maxError, delta)
          checks++
        }
      }
    }
  }
  const mine = mounted[2].atlas
  const chart = render('L-2', 'index')
  assert.equal(chart.dataset.m02Rail, count(projectAll(mounted, view('L-2'))))
  const shown = mine.runs.slice(0, 2).map((r) => r.spans.map((s) => [round(s.fromM), round(s.toM)]))
  const main = mode === 'main',
    west = mode === 'west'
  assert.deepEqual(shown, [
    main
      ? [[0, 14]]
      : [
          [0, 4],
          [9, 14],
        ],
    [[west ? 0 : 5, 28.308308]],
  ])
  near(lengths['L-2'], mode === 'open' ? 32.308307586 : 37.308307586)
  near(
    lengths.L0,
    q.lines.filter((t) => ['N', 'M', 'H'].includes(t.id)).reduce((n, t) => n + t.lengthM, q.shared.mappedM),
  )
  const registrationLengthM = Object.fromEntries(layers.map((k) => [k, round(lengths[k])]))
  atlasStats[mode] = {
    registrationLengthM,
    lowerShownM: shown,
    lowerFull: chart.dataset.m02Rail,
    revision: mine.revision,
  }
  map.closeChart()
}
const nativeSurface = q.lines
  .filter((t) => ['N', 'M', 'H'].includes(t.id))
  .reduce((n, t) => n + t.lengthM, q.shared.mappedM)
const repeated = donors[0][2] - donors[0][1]
near(origin.tie.northM, repeated, 1e-6)
const surfaceNoRepeat = round(nativeSurface - repeated)
const window = view('L0')
const full = (scope = 'world') => ({ ...window, scope })
const first = makeMaps()[0],
  a = first.atlas,
  d = first.dynamic,
  run = a.runs[0],
  oneLeg = { runId: run.id, fromM: 1, toM: 30 }
const valid = { ...d, selected: [oneLeg] }
const draw = (dynamic) => map.projectRailAtlas(a, full(), dynamic)
assert(draw(valid).route.length > 0)
const stale = draw({ ...valid, revision: 'old' })
assert(stale.network.length && stale.stops.length && !stale.vehicles.length && !stale.route.length)
const invalid = draw({ ...valid, selected: [oneLeg, { ...oneLeg, runId: 'not-registered' }] })
assert(invalid.vehicles.length && !invalid.route.length)
assert(!map.projectRailAtlas(a, full('preview'), d).network.length)
assert(!map.railAtlasStops(a, 'preview').length)
assert(!map.railServicePlan(lakeService, 1, 60).length)
assert(
  !map.railServicePlan(lakeService, 1, 60, {
    indexFingerprint: lakeService.indexFingerprint,
    indexGeneration: lakeService.indexGeneration,
    regionReady: () => true,
    permitsBoundary: () => false,
  }).length,
)
assert(map.railServicePlan(lakeService, 1, 30).length === 1)
mounted = makeMaps()
mounted[0].dynamic = valid
const chart = render('L0', 'navigate')
assert.deepEqual(JSON.parse(chart.dataset.m02SelectedAtlases), [a.id])
map.closeChart()
mounted[0].dynamic = { ...valid, revision: 'expired' }
assert.equal(render('L0', 'navigate').dataset.m02SelectedAtlases, '[]')
map.closeChart()
// Three logged positions only. No simulated motion is counted as driving.
const observed = []
for (const event of env.shaft.events.filter((e) => e.cart && e.lift?.side)) {
  mounted = makeMaps()
  const layer = event.lift.side === 'low' ? 'L-2' : 'L0',
    vehicle = mounted[2].dynamic.vehicles[0]
  vehicle.layer = layer
  vehicle.position = [...event.cart]
  const pose = map.projectRailAtlas(mounted[2].atlas, view(layer), mounted[2].dynamic)
  assert.equal(pose.vehicles.length, 1)
  const [x, z] = map.unproject(base(layer), ...pose.vehicles[0].at)
  near(x, event.cart[0])
  near(z, event.cart[2])
  assert(!map.projectRailAtlas(mounted[2].atlas, view('L-1'), mounted[2].dynamic).vehicles.length)
  observed.push({ s: event.s, layer, xyz: event.cart })
}
assert.equal(observed.length, 3)
mounted = makeMaps()
const mid = mounted[2].dynamic.vehicles[0],
  h2 = q.shafts[1]
mid.layer = 'L-1'
mid.position = h2.axis[0].map((v, i) => (v + h2.axis[1][i]) / 2)
const [px, , pz] = mid.position
const transit = map.atlas(px, pz, [], [], walk, 'L-1', world, 'L-1', undefined, { tap: jump })
const transitDefault = transit.dataset.m02Rail
const transitOffset = map.project(base('L-1'), px, pz)
assert.equal(transitDefault, '0/0/0')
assert(transitOffset[1] < -255)
assert.equal(nodes.get('chartFocus').disabled, false)
nodes.get('chartFocus').onclick()
assert.equal(transit.dataset.m02Rail, '0/0/1')
assert.equal(projectAll(mounted, view('L-1', { ox: px, oz: pz, zoom: 4 }, true)).vehicles.length, 1)
const transitFocused = transit.dataset.m02Rail
nodes.get('chartBase').onclick()
assert.equal(transit.dataset.m02Rail, transitDefault)
assert(!projectAll(mounted, view('L-2')).vehicles.length)
map.closeChart()
const audit = {
  schema: 'windstars.m02.map-audit.v1',
  manifest,
  source: 'R8 original map.ts + renderer, in-memory Node VM',
  inputs:
    'Empty visit, unlock, marker and active-entry lists. Independent station fixtures. All actual art stays local.',
  views:
    'm02Rail = in-frame markers / projected spans / vehicles. Travel legend normally suppresses station icons.',
  owners: registration.owners,
  cars: carIds,
  authority: registration.authority,
  records: registration.records,
  catalog: {
    withoutM02: nonRailItemCount,
    withM02: catalog.items.length,
    railItems: stationItems.length,
    travel: 0,
    byLayer: Object.fromEntries(
      layers.map((k) => [
        k,
        stationItems
          .filter((s) => s.layer === k)
          .map(code)
          .sort(),
      ]),
    ),
    shared: shared.ownership.berths.map((b) => ({
      id: b.id,
      ownerMarker: b.markerId,
      transfer: b.transferGranted,
    })),
  },
  surfaceBounds: map.surfaceSurvey.bounds,
  baselineShaft: 'open',
  baseline,
  states: atlasStats,
  crosswalk,
  overlapM: round(repeated),
  surfaceDistinctM: surfaceNoRepeat,
  crossCheck: { samplesIncludingStates: checks, maximumPlanErrorMM: round(maxError * 1000, 6) },
  navigation: {
    wayNodes: Object.keys(map.wayNodes).length,
    wayEdges: map.wayEdges.length,
    goals: map.wayGoals.length,
    automaticRailWaypoints: 0,
    lift: [up.a, up.b],
  },
  probes: {
    acceptedSlicePainted: true,
    stalePoseAndRouteHidden: true,
    invalidLegClearedWholeRoute: true,
    previewExcluded: true,
    unprovedBoundaryBlank: true,
    syntheticTransit: {
      transitDefault,
      transitOffset: transitOffset.map((v) => round(v)),
      transitFocused,
      radarCentered: 1,
    },
    observed,
  },
  limits: {
    additionalGrants: 0,
    officialMapChange: false,
    browser: 'NOT RUN',
    android: 'NOT RUN',
    newDrivingM: 0,
    transfer: 'HOLD',
  },
}
for (const [name, value] of [
  ['map-hashes', extra],
  ['map-audit', audit],
]) {
  const serial = JSON.stringify(value, null, 2) + '\n'
  if (process.argv[3] === '--write') writeFileSync(data(name), serial)
  else assert.equal(sha(serial), sha(readFileSync(data(name))), name)
  console.log(name, sha(serial))
}
console.log({
  checks,
  maximumPlanErrorMM: audit.crossCheck.maximumPlanErrorMM,
  surfaceNoRepeat,
  measuredFrames: observed.length,
})
