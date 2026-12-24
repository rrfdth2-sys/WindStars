import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { manifest, near } from '../tools/source.mjs'
const get = (n) => JSON.parse(readFileSync(new URL('../data/' + n + '.json', import.meta.url)))
const a = get('map-audit'),
  q = get('survey'),
  pins = get('map-hashes')
const layers = ['L0', 'L-1', 'L-2', 'L+1', 'L+2']
test('Original index, navigation and projection sources are locked to the audited world', () => {
  assert.equal(a.manifest, manifest)
  assert.equal(a.authority, 'native-services-only')
  assert.equal(a.owners.length, 3)
  assert.equal(new Set(a.cars).size, 3)
  assert.equal(a.records, 43)
  assert.equal(
    pins['field-habitat-v1/districts.json'],
    '5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4',
  )
  assert.equal(pins['flora.json'], '6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c')
  assert(Object.keys(pins).length === 46 && Object.values(pins).every((p) => /^[a-f0-9]{64}$/.test(p)))
  for (const name of [
    'map',
    'cartography/atlas-ink',
    'cartography/wayfinding',
    'cartography/m02-atlas-mount',
    'cartography/atlas-host',
  ])
    assert(pins['review/src/' + name + '.ts'])
})
test('Chart stations, full/radar frames and directory icons are independent measures', () => {
  assert.equal(a.catalog.withM02 - a.catalog.withoutM02, 11)
  assert.equal(a.catalog.travel, 0)
  assert(a.catalog.shared.every((s) => !s.transfer))
  assert.deepEqual(
    a.catalog.byLayer.L0,
    q.stations
      .filter((s) => s.visibility === 'atlas' && s.layer === 'L0')
      .map((s) => s.code)
      .sort(),
  )
  assert.deepEqual(a.catalog.byLayer['L-2'], ['S11', 'S12'])
  assert.equal(a.baseline.L0.projected, '9/106/2')
  assert.equal(a.baseline.L0.standaloneLegendNoObstacles.index.length, 8)
  for (const k of layers) {
    const f = a.baseline[k],
      expected = ['L0', 'L-2'].includes(k)
    assert.equal(f.nativeFullDifferent, expected)
    assert.equal(f.nativeRadarDifferent, expected)
    assert.deepEqual(f.standaloneLegendNoObstacles.travel, [])
    if (!expected) assert.equal(f.projected, '0/0/0')
  }
})
test('Only a proved turnout variant contributes its 5 m carrier, never both or a diagonal shaft', () => {
  const states = a.states
  for (const [key, s] of Object.entries(states)) {
    const [t, b] = s.lowerShownM
    assert.deepEqual(
      t,
      key === 'main'
        ? [[0, 14]]
        : [
            [0, 4],
            [9, 14],
          ],
    )
    assert.equal(b[0][0], key === 'west' ? 0 : 5)
    near(
      [...t, ...b].reduce((l, [u, v]) => l + v - u, 0),
      s.registrationLengthM['L-2'],
    )
    assert.equal(s.registrationLengthM['L-1'], 0)
    near(s.registrationLengthM.L0 - a.overlapM, a.surfaceDistinctM)
  }
  near(states.main.registrationLengthM['L-2'] - states.open.registrationLengthM['L-2'], 5)
  near(a.overlapM, q.shared.donors[0][2] - q.shared.donors[0][1])
  assert.equal(Object.keys(a.crosswalk).length, 10)
  assert.equal(a.crossCheck.samplesIncludingStates, 3135)
  assert(a.crossCheck.maximumPlanErrorMM < 0.7)
})
test('The original ore viewport clips the shaft in transit, vehicle centering recovers it', () => {
  const { transitOffset, transitDefault, transitFocused, radarCentered } = a.probes.syntheticTransit
  const [x, , z] = q.shafts[1].axis[0],
    { ox, oz, zoom } = a.baseline['L-1'].frame
  near((x - ox) * zoom, transitOffset[0], 0.000001)
  near((z - oz) * zoom, transitOffset[1], 0.000001)
  assert(transitOffset[1] < -255)
  assert.equal(transitDefault, '0/0/0')
  assert.equal(transitFocused, '0/0/1')
  assert.equal(radarCentered, 1)
  assert.deepEqual(
    a.probes.observed.map((r) => r.layer),
    ['L-2', 'L-2', 'L0'],
  )
})
test('Report filters leave movement, walking goals and saves under existing ownership', () => {
  for (const key of [
    'acceptedSlicePainted',
    'stalePoseAndRouteHidden',
    'invalidLegClearedWholeRoute',
    'previewExcluded',
    'unprovedBoundaryBlank',
  ])
    assert.equal(a.probes[key], true)
  assert.equal(a.navigation.goals, 12)
  assert.equal(a.navigation.automaticRailWaypoints, 0)
  assert.equal(a.limits.newDrivingM, 0)
  assert.equal(a.limits.additionalGrants, 0)
  assert.equal(a.limits.officialMapChange, false)
  assert.equal(a.limits.browser, 'NOT RUN')
  assert.equal(a.limits.transfer, 'HOLD')
})
