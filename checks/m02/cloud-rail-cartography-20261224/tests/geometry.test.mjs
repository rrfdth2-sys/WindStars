import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { manifest, near, dist } from '../tools/source.mjs'
import { decode, sum, encode, measure } from '../tools/geometry.mjs'
const read = (file) => JSON.parse(readFileSync(new URL('../data/' + file + '.json', import.meta.url)))
const q = read('survey'),
  p = read('comparisons'),
  wire = { ...read('surface'), ...read('below') },
  other = read('independent')
const nodes = new Map(q.nodes.map((n) => [n.id, n]))
const segs = (id) => q.edges.filter((e) => e.line === id)
const xyz = (id) => nodes.get(id).xyz
const unique = (xs, key = 'id') => assert.equal(new Set(xs.map((x) => x[key])).size, xs.length)

test('R8 only, no old evidence silently promoted', () => {
  assert.deepEqual(q.build, { files: 95, bytes: 27962788, sha256: manifest })
  assert.equal(q.transferGranted, false)
  assert(q.evidence.noCombinedRun && q.evidence.globalOperableM === null && q.tally.newTrackM === 0)
  assert.equal(q.evidence.android, 'NOT RUN')
  assert.equal(q.tally.newServiceLoops, 0)
  for (const v of Object.values(p.otherEvidence)) assert.notEqual(v.manifest, manifest)
  unique(q.nodes)
  unique(q.edges)
  unique(q.stations)
  unique(q.switches)
  unique(q.contacts)
  for (const n of q.nodes) assert(n.xyz.length === 3 && n.xyz.every(Number.isFinite))
  assert.deepEqual(new Set(q.edges.map((e) => e.id)), new Set(Object.keys(wire)))
  assert.deepEqual(new Set(p.lines.flatMap((r) => r.spans.map((x) => x.key))), new Set(Object.keys(other)))
})
test('Every slice joins its own declared node; no interpolation between layers or evidence groups', () => {
  let points = 0
  for (const row of q.lines) {
    const spans = segs(row.id)
    near(nodes.get(spans[0].u).sM, row.fromM)
    near(nodes.get(spans.at(-1).v).sM, row.toM)
    for (const [k, e] of spans.entries()) {
      assert(nodes.get(e.u).line === e.line && nodes.get(e.v).line === e.line)
      near(nodes.get(e.v).sM - nodes.get(e.u).sM, e.lengthM)
      if (k) assert.equal(spans[k - 1].v, e.u)
      const ps = decode(wire[e.id])
      points += ps.length
      near(ps[0][0], nodes.get(e.u).sM, 0.000051)
      near(ps.at(-1)[0], nodes.get(e.v).sM, 0.000051)
      assert(dist(ps[0].slice(1), xyz(e.u)) < 0.00009 && dist(ps.at(-1).slice(1), xyz(e.v)) < 0.00009)
      ps.slice(1).forEach((a, j) => assert(a[0] > ps[j][0] && a[0] - ps[j][0] < 0.751))
      if (e.line === 'F') for (const [, , y] of ps) assert(e.layer === 'L-1' ? y >= -18 : y <= -18)
    }
    near(
      sum(spans, (e) => e.lengthM),
      row.lengthM,
    )
  }
  for (const ps of Object.values(other)) points += decode(ps).length
  assert.equal(points, q.quality.count)
  assert(q.quality.maxResidualMm < 1)
  for (const c of q.contacts) {
    assert(c.grant === false && c.tangentDot > 0.99985 && c.gapM < 0.001)
    assert(dist(xyz(c.u), xyz(c.v)) < 0.001)
  }
})
test('Ledger counts one of each alternative, both independent intertie tongues and no deck or vertical', () => {
  const t = q.tally,
    slots = q.switches.filter((s) => s.arms.length === 2)
  assert.equal(slots.length, 4)
  assert.equal(q.switches.length, 6)
  for (const s of slots) for (const [, a, b] of s.arms) near(b - a, 5)
  near(
    sum(q.edges, (e) => e.lengthM),
    t.ledger.all.gross,
  )
  near(
    sum(
      q.edges.filter((x) => x.kind === 'fixed'),
      (e) => e.lengthM,
    ),
    t.ledger.all.fixed,
  )
  near(t.singleSlotAxisM, t.ledger.all.gross - 4 * 5 - 0.8)
  near(sum(Object.values(t.byLevelSingleSlotM)), t.singleSlotAxisM)
  near(t.ledger.all.fixed, 2557.010457233)
  near(q.shared.ownM + q.shared.borrowedM, q.shared.mappedM)
  near(
    sum(q.shared.donors, ([, a, b]) => Math.abs(a - b)),
    q.shared.borrowedM,
    0.0001,
  )
  assert.equal(q.shafts.length, 2)
  for (const h of q.shafts) {
    near(dist(...h.axis), h.riseM)
    near(h.deckM, 5.55)
    assert.equal(h.grant, false)
    assert(!q.edges.some((e) => e.u === h.low && e.v === h.high))
  }
  near(q.circuit.travelM, 694.688185057)
  near(q.circuit.travelM, p.otherEvidence.isolatedAuto.travelM)
  assert.equal(q.circuit.grant, false)
  assert.equal(q.circuit.R8AcceptedLaps, 0)
  assert.equal(q.circuit.seamCount, 29)
  assert(q.circuit.fit.every((x) => x.gapM < 0.001 && x.tangentDot > 0.99985))
})
test('No receiver join even if all chart contacts are considered geometrically coincident', () => {
  const g = q.gap
  assert.deepEqual(g.rangeM, [0, 5.8])
  assert.equal(g.newRailM, 0)
  assert(!g.donorGrant && !g.donorMounted && !g.fullTreadMixedOwners)
  near(g.bufferS, 5.44)
  assert.equal(nodes.get(g.buffer).tags.includes('buffer/receiver-closed'), true)
  assert(
    q.edges
      .filter((e) => e.line === 'Y')
      .every((e) => nodes.get(e.u).sM >= 5 && (nodes.get(e.u).sM >= 5.8 || e.kind === 'quarantined')),
  )
  const neighbors = [...q.edges, ...q.contacts, ...q.shafts.map((h) => ({ u: h.low, v: h.high }))]
  const visit = (start) => {
    const seen = new Set([start])
    for (const id of seen)
      for (const { u, v } of neighbors) {
        if (id === u) seen.add(v)
        if (id === v) seen.add(u)
      }
    return new Set([...seen].map((k) => nodes.get(k).line))
  }
  assert.deepEqual(visit(g.buffer), new Set(['Y', 'P', 'D', 'K', 'E']))
  assert.deepEqual(visit('F-0'), new Set(['F']))
  assert.deepEqual(visit('T-0'), new Set(['T', 'B', 'H', 'M']))
  assert(!visit('M-0').has('N'))
})
test('Station ownership and actual witness limits', () => {
  assert.equal(q.stations.length, 17)
  assert.equal(q.stations.filter((s) => s.visibility.startsWith('atlas')).length, 11)
  assert.equal(q.stations.find((s) => s.id === 'm02.tide-ledge.a').visibility, 'atlas-disabled')
  assert.equal(q.stations.filter((s) => s.line === 'F').length, 0)
  const { shaft: s, yard: y } = q.evidence
  near(
    y.travelM,
    sum(y.intervals, ([, a, b]) => Math.abs(a - b)),
  )
  near(s.logged.stopS, s.derivedStopS, 0.00001)
  assert(s.logged.midAirDenied && s.movingWithPin === 0 && s.upperFixedHeadReads === 864)
  assert(!s.admission && !y.admission && s.vehicle !== y.vehicle && s.descent === 'NOT RUN')
})
test('Independent Forge, banked rail heads, separated spiral, and no cross-candidate summation', () => {
  const f = q.tally.forgeLevels,
    cut = q.crossSection
  near(f['L-1'] + f['L-2'], 1040.450733282509)
  assert.equal(q.sections.filter((s) => s.line === 'F').length, 10)
  assert.equal(q.nodes.filter((n) => n.line === 'F' && n.tags.some((t) => t.includes('buffer'))).length, 2)
  assert.equal(q.nodes.filter((n) => n.tags.includes('level/Y=-18')).length, 4)
  near(dist(...cut.heads), 1.06)
  near(cut.heads[1][1] - cut.heads[0][1], cut.deltaYM)
  near(cut.bankDeg, 12)
  const h = p.otherEvidence.spiral
  near(h.upperXYZ[1] - h.lowerXYZ[1], h.verticalGapM)
  assert(h.horizontalGapM < 0.003 && h.verticalGapM > 7.65)
  near(p.historic.V8StatusLedgerM - p.historic.reconstructedNoDeckOverlayM, p.historic.differenceM)
  assert.equal(p.historic.allocation, 'HOLD')
})
test('Malformed survey data is rejected, straight grade yields no fictitious bend', () => {
  assert.throws(() => decode([0, 1, 2]))
  assert.throws(() => decode([0, 1, 2, 3, 4, 5, 6, Infinity]))
  const a = { edges: [], lengthM: 3, at: (m) => ({ position: [0, 0, m], tangent: [0, 0, 1], bankRad: 0 }) }
  assert.throws(() => encode(a, 3, 1))
  assert.throws(() => encode(a, 0, 4))
  assert.equal(measure(a, 0, 3).planRadiusM, null)
})
