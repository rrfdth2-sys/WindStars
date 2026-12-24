// R8 ON single-build survey. Separate, disconnected comparison layers follow below.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { auditRoot, compileSource, assemble, manifest, near, dist, dot, sha } from './source.mjs'
import { referenceInputs } from './public.mjs'
import { band, splitLevels, round, xyz, sum, reverse, measure, encode, summarize } from './geometry.mjs'

export function derive(env, api, q, ext) {
  const {
    lake,
    meadow,
    jade,
    pair,
    mine,
    yard,
    ring,
    closed,
    plan,
    tie,
    tieLane,
    lift,
    s43,
    west,
    forge,
    forgeLane,
    lane,
  } = q
  const { seat, shaft, example: ex } = env
  const sourceIndex = seat.records[0].shaft
  assert.equal(mine.index.fingerprint, sourceIndex.active)
  assert.equal(mine.prior.fingerprint, sourceIndex.prior)
  assert.equal(sourceIndex.oldTideWestInService, false)
  assert(sourceIndex.noPublicRouting && sourceIndex.registered.length === 6 && sourceIndex.stop.length === 5)
  near(mine.upperStartM, sourceIndex.highPort)
  near(mine.switchM + pair.bottom.lane.lengthM, sourceIndex.lowPort)
  assert(
    seat.records.every(
      ({ yard: y }) =>
        y.receiver.closed &&
        !y.receiver.donorMounted &&
        y.receiver.bufferEnabled &&
        y.receiver.bufferSolid &&
        !y.receiver.authority,
    ),
  )
  const lines = [],
    nodes = [],
    edges = [],
    contacts = [],
    stations = [],
    switches = [],
    shafts = [],
    sections = [],
    wire = {}
  const reference = [],
    refs = {},
    byId = new Map(),
    byKey = new Map()
  const quality = { count: 0, comparisons: 0, maxResidualMm: 0 }
  const tol = 1e-6
  function position(line, m) {
    return xyz(byId.get(line).lane.at(m).position)
  }
  function point(line, m, kind, key) {
    const r = byId.get(line)
    assert(Number.isFinite(m) && m >= r.a - tol && m <= r.b + tol, line + ' station ' + m)
    let node = r.breaks.find((x) => Math.abs(x.sM - m) < tol)
    if (!node) {
      const id = line + '-' + Math.round(m * 1e6)
      assert(!byKey.has(id), id)
      node = { id, line, sM: round(m, 9), xyz: position(line, m), tags: [] }
      r.breaks.push(node)
      nodes.push(node)
      byKey.set(id, node)
    }
    if (kind) node.tags.push(kind + (key ? '/' + key : ''))
    return node
  }
  function add(id, title, run, source, base = 'L0', a = 0, b = run.lengthM) {
    assert(!byId.has(id) && run.lengthM >= b - tol && a >= 0 && b > a)
    const line = {
      id,
      title,
      source,
      base,
      fromM: round(a, 9),
      toM: round(b, 9),
      lengthM: round(b - a, 9),
      cubics: run.edges.filter((e) => e.s0 < b && e.s1 > a).length,
      metrics: measure(run, a, b),
    }
    lines.push(line)
    byId.set(id, { line, lane: run, a, b, breaks: [], zones: [] })
    point(id, a, 'start')
    point(id, b, 'end')
    return line
  }
  function markZone(line, a, b, kind, device) {
    point(line, a, kind, device)
    point(line, b, kind, device)
    const r = byId.get(line)
    assert(b > a && r.zones.every((z) => b <= z.a + tol || a >= z.b - tol))
    r.zones.push({ a, b, kind, device })
  }
  function station(line, s, anchor, visibility) {
    const n = point(line, s, 'station', anchor.id)
    if (anchor.position) assert(dist(n.xyz, anchor.position) < 0.001)
    assert(!stations.some((x) => x.id === anchor.id))
    stations.push({
      id: anchor.id,
      code: 'S' + String(stations.length + 1).padStart(2, '0'),
      title: anchor.title,
      line,
      sM: n.sM,
      node: n.id,
      xyz: n.xyz,
      layer: byId.get(line).line.base,
      visibility,
    })
  }
  function track(id, title, service, visibility) {
    const run = service.line.routes.main
    add(
      id,
      title,
      run,
      service.order.map((x) => x.runId),
    )
    for (const s of service.berths)
      station(id, s.sM, s, typeof visibility === 'function' ? visibility(s) : visibility)
    for (const seam of service.seams) {
      assert(seam.link.gapM < 0.001 && seam.link.tangentDot > 0.99985)
      point(id, seam.railM, 'registered', seam.link.id)
    }
  }
  // Use directed, named mates. Proximity, crossings and co-located markers never create a join.
  function mate(id, a, s, b, t, sign, kind) {
    const x = point(a, s, 'mate', id),
      y = point(b, t, 'mate', id)
    const p = byId.get(a).lane.at(s),
      q = byId.get(b).lane.at(t)
    const gapM = dist(p.position, q.position),
      tangentDot = sign * dot(p.tangent, q.tangent)
    assert(gapM < 0.001 && tangentDot > 0.99985, id + ' ' + gapM + ' ' + tangentDot)
    contacts.push({
      id,
      u: x.id,
      v: y.id,
      kind,
      sign,
      gapM: round(gapM, 10),
      tangentDot: round(tangentDot, 10),
      grant: false,
    })
    return x
  }
  function turnout(id, node, name, arms) {
    switches.push({ id, title: name, origin: node.id, xyz: node.xyz, arms, grant: false })
    for (const [line, a, b] of arms) markZone(line, a, b, 'switch', id)
  }
  function equipment(id, title, low, sl, high, sh, center, rise, deck) {
    const a = point(low, sl, 'dock', id),
      b = point(high, sh, 'dock', id)
    near((a.xyz[0] + b.xyz[0]) / 2, center[0])
    near((a.xyz[2] + b.xyz[2]) / 2, center[2])
    near(b.xyz[1] - a.xyz[1], rise)
    near(Math.hypot(a.xyz[0] - b.xyz[0], a.xyz[2] - b.xyz[2]), deck)
    const lower = [center[0], a.xyz[1], center[2]],
      upper = [center[0], b.xyz[1], center[2]]
    shafts.push({
      id,
      title,
      low: a.id,
      high: b.id,
      axis: [xyz(lower), xyz(upper)],
      riseM: round(rise, 9),
      deckM: deck,
      grant: false,
    })
  }
  function writeGeometry(key, run, start, end, out) {
    const m = encode(run, start, end)
    quality.count += m.coords.length / 4
    quality.comparisons += m.samples
    quality.maxResidualMm = Math.max(quality.maxResidualMm, 1000 * m.observed)
    out[key] = m.coords
  }

  track('N', '银月南麓 · 北环 · 镜月湖', lake, 'atlas')
  track('J', '栖月西岸 · 玉谷南线', jade.service, (s) =>
    s.id === 'm02.jade-west-return.bank' ? 'atlas' : 'donor',
  )
  track('C', '东草甸 · 溪风村 · 南田', meadow, 'donor')
  const lower = lane(lift.lower.edges),
    upper = lane(reverse(lift.upper.edges))
  add('JL', '玉谷低侧引线', lower, ['meadow-jade-lift.geometry/lower'])
  add('CH', '草甸高侧引线', upper, ['meadow-jade-lift.geometry/upper/reverse'])
  mate('jade-low', 'J', jade.service.line.routes.main.lengthM, 'JL', 0, 1, 'stock')
  mate('meadow-high', 'CH', upper.lengthM, 'C', 0, 1, 'stock')
  const device = lift.lift
  equipment(
    'm02.lift.meadow-jade.engineering',
    '玉谷 · 草甸',
    'JL',
    lower.lengthM,
    'CH',
    0,
    [device.axisXZ[0], 0, device.axisXZ[1]],
    device.verticalTravelM,
    device.alternativeMovingDeck.lengthM,
  )
  add('R', '栖月西岸 · 北绕回程', closed, ['v01f/return-closed.json'])
  for (const row of ring.sections) {
    const first = closed.edges.find((e) => e.id === row.edges[0].id),
      last = closed.edges.find((e) => e.id === row.edges.at(-1).id)
    point('R', first.s0, 'section', row.id)
    sections.push({ id: row.id, line: 'R', from: round(first.s0, 9), to: round(last.s1, 9) })
  }
  assert(ring.linkIds.length === 0 && ring.mode === 'CLOSED_NO_VEHICLE')
  mate('jade-bank/held', 'J', 0, 'R', 0, -1, 'closed-mouth')
  // The S43 engineering branch has 19+ metres of controls, only nine in this assembly.
  add('W', 'S43 西支咽喉', west, [s43.stableDeviceCandidateId], 'L0', 0, 9)
  mate('s43/held', 'W', 9, 'R', closed.lengthM, -1, 'closed-mouth')
  const s = s43.candidate.start
  turnout(s43.stableDeviceCandidateId, mate('s43', 'C', s, 'W', 0, 1, 'turnout'), 'S43 草甸', [
    ['C', s, s + 5],
    ['W', 0, 5],
  ])
  // One passage borrows a lake prefix, a return prefix in reverse, and the Jade bank.
  // Only the physical branch between the two switch toes contributes new centreline.
  add('I', '镜月 · 玉谷联络', tieLane, [plan.id])
  const n = Math.ceil(tieLane.lengthM / 0.34),
    heel = (Math.ceil((n * 3.48) / tieLane.lengthM) * tieLane.lengthM) / n
  const north = lake.order.at(-1).s0 + plan.start.chainM,
    elbow = sections.find((x) => x.id === plan.end.sectionId).from + plan.end.chainM
  turnout(plan.id + '.north', mate('intertie-north', 'N', north, 'I', 0, 1, 'tongue'), '镜月北岔', [
    ['I', 0, heel],
  ])
  turnout(
    plan.id + '.south',
    mate('intertie-south', 'R', elbow, 'I', tieLane.lengthM, -1, 'tongue'),
    '深谷南岔',
    [['I', tieLane.lengthM - heel, tieLane.lengthM]],
  )
  // A prefix clipped by de Casteljau is reintegrated with its own stationing.
  near(tie.oldReturnM, elbow, 0.0001)
  near(tie.northM, plan.start.chainM, 0.0001)
  const shared = {
    service: tie.spec.id,
    mappedM: round(tie.measuredRoute.lengthM, 9),
    ownM: round(tieLane.lengthM, 9),
    borrowedM: round(tie.measuredRoute.lengthM - tieLane.lengthM, 9),
    donors: [
      ['N', lake.order.at(-1).s0, north],
      ['R', elbow, 0],
      ['J', 0, jade.service.order[0].s1],
    ],
  }
  const home = jade.service.berths[0].sM,
    low = lane([...jade.extension.runs[0].edges, ...jade.original.runs[0].edges, ...lift.lower.edges])
  const launch = low.lengthM + device.alternativeMovingDeck.lengthM
  const high = lane([
    ...reverse(lift.upper.edges),
    ...api.firstWorldRailInput().spec.runs[0].edges,
    ...ex('village-south-extension.route').map.runs[0].edges,
  ])
  const stopM = launch + upper.lengthM + s
  // Only the two end samples of the loaded leg are legal. No interpolation through a shaft.
  const loaded = {
    lengthM: launch + high.lengthM,
    at(m) {
      if (m <= low.lengthM) return low.at(m)
      if (m >= launch) return high.at(m - launch)
      throw Error('A moving deck has no single static XYZ interpolation')
    },
  }
  const loop = api.compileMeasuredReturnCircuit({
    loaded,
    footing: low,
    homeM: home,
    switchM: stopM,
    liftDockM: low.lengthM + device.alternativeMovingDeck.lengthM / 2,
    westThroat: west,
    returning: closed,
    westNativeM: 9,
  })
  near(loop.metres, ext.manual.trackTravelM)
  near(loop.metres, ext.auto.travelM)
  assert.equal(ext.auto.geometry, env.receipt.source.closedReturn.sha256)
  assert(
    dist(ext.manual.endRailXYZ, loop.beginning) < 0.001 &&
      dist(ext.auto.returnedBerthWorld, loop.ending) < 0.001,
  )
  const circuit = {
    name: '栖月西岸 · 首环',
    travelM: round(loop.metres, 9),
    liftRiseM: device.verticalTravelM,
    deckIncludedM: device.alternativeMovingDeck.lengthM,
    homeID: jade.service.berths[0].id,
    home: xyz(loop.beginning),
    seamCount: ring.sections.length - 1,
    fit: loop.fits,
    grant: false,
    R8AcceptedLaps: 0,
    legs: [
      ['J', home, byId.get('J').b],
      ['JL', 0, lower.lengthM],
      ['deck', 0, device.alternativeMovingDeck.lengthM],
      ['CH', 0, upper.lengthM],
      ['C', 0, s],
      ['W', 0, 9],
      ['R', closed.lengthM, 0],
      ['J', 0, home],
    ],
  }
  near(
    sum(circuit.legs, (x) => Math.abs(x[2] - x[1])),
    loop.metres,
  )

  // Mine and exchange: one donor. The upper running rail ends at the retained saddle buffer.
  add('T', '沉星廊 · 潮汐廊', pair.lowerSource, [q.tide.runs[0].id], 'L-2')
  for (const stop of mine.stations.slice(0, 2))
    station('T', stop.sM, stop, stop.id === 'm02.tide-ledge.a' ? 'atlas-disabled' : 'atlas')
  add('B', '潮汐下引线', pair.bottom.lane, [pair.bottom.run.id], 'L-2')
  add('H', '银岭上引线', pair.surface.lane, [pair.surface.run.id])
  track('M', '松岭 · 岭西 · 南鞍', mine.high, 'atlas')
  point('M', mine.high.line.routes.main.lengthM, 'buffer', sourceIndex.externalCap.id)
  const cut = pair.takeoffM
  turnout(pair.map.devices[0].id, mate('tide', 'T', cut, 'B', 0, -1, 'turnout'), '潮汐原岔', [
    ['T', cut - 5, cut],
    ['B', 0, 5],
  ])
  mate(mine.join.id, 'H', pair.surface.lane.lengthM, 'M', 0, 1, 'registered')
  equipment(
    pair.plan.id,
    '潮汐 · 银岭',
    'B',
    pair.bottom.lane.lengthM,
    'H',
    0,
    pair.g.center,
    pair.c.measuredRiseM,
    pair.c.deckLengthM,
  )
  const stopHigh = point('H', shaft.summary.upperRailBeyondPortM, 'witness', 'upper-stop')
  near(sourceIndex.home, mine.lowerHomeM)
  assert(
    shaft.summary.upperFixedStopped &&
      shaft.summary.upperFixedHeadReads > 0 &&
      shaft.summary.upperFixedMotionFrames > 0,
  )
  const yLen = yard.lengths,
    yd = yard.lanes
  const yParts = {
    Y: ['lead', '银岭车场引线'],
    P: ['common', '换乘月台'],
    E: ['surface', '客车地表线'],
    D: ['store', '客车库线'],
    K: ['mineStore', '矿车库线'],
  }
  for (const [id, [role, title]] of Object.entries(yParts)) {
    const { lane: run, run: spec } = yd[role]
    add(id, title, run, [spec.id], 'L0', id === 'Y' ? 5 : 0)
  }
  station('P', yard.map.stops[0].sM, yard.map.stops[0], 'exchange-only')
  const yw = mate('yard-west-main', 'P', 0, 'Y', yLen.lead, 1, 'turnout'),
    ye = mate('yard-east-main', 'P', yLen.common, 'E', 0, 1, 'turnout')
  mate('yard-west-store', 'P', 0, 'D', 0, -1, 'turnout')
  mate('yard-east-store', 'P', yLen.common, 'K', 0, 1, 'turnout')
  turnout(yard.map.devices[0].id, yw, '车场西岔', [
    ['Y', yLen.lead - 5, yLen.lead],
    ['D', 0, 5],
  ])
  turnout(yard.map.devices[1].id, ye, '车场东岔', [
    ['E', 0, 5],
    ['K', 0, 5],
  ])
  // No donor point, no edge from H to Y, no tracing of the archived missing geometry.
  markZone('Y', 5, 5.8, 'quarantined', 'NO-GO')
  const stop = point('Y', 5.44, 'buffer', 'receiver-closed')
  const gap = {
    state: 'ARCHIVED NO-GO',
    rangeM: [0, 5.8],
    newRailM: 0,
    additionalOperationalM: 0,
    installedStartsM: 5,
    uncreditedStubM: 0.8,
    buffer: stop.id,
    bufferXYZ: stop.xyz,
    bufferS: stop.sM,
    donorMounted: false,
    donorGrant: false,
    donorReferenceOnly: { line: 'H', sM: yard.donorToeM, xyz: position('H', yard.donorToeM) },
    fullTreadMixedOwners: ext.surveyGap.branchSurvey.fullTreadMixedOwners,
    referenceEnd: position('Y', 5.8),
  }
  assert(
    !gap.fullTreadMixedOwners && ext.noGo.originalAndYardCapsRetained && ext.noGo.addedOperationalRailM === 0,
  )
  assert.deepEqual(ext.noGo.geometry.surveyArcRangeM, gap.rangeM)
  assert(dist(gap.donorReferenceOnly.xyz, yard.toe.position) < 0.0001)
  const berths = []
  for (const [role, rows] of Object.entries(yard.contract.berths))
    for (const b of rows) {
      if (b.zone === 'shaft') continue // obsolete prospective endpoint, never a transfer edge
      const line = Object.keys(yParts).find((id) => yd[yParts[id][0]].run.id === b.runId)
      const p = point(line, b.sM, 'berth', b.id)
      berths.push({ role, zone: b.zone, line, node: p.id, xyz: p.xyz, sM: p.sM })
    }
  const summoned = seat.records.find((r) => r.label === 'summoned')
  const stored = seat.records.find((r) => r.label === 'boot-new-model')
  const mineStart = berths.find((b) => b.zone === 'mine-store'),
    mineEnd = berths.find((b) => b.role === 'mine' && b.zone === 'platform')
  near(summoned.yard.s, mineStart.sM + yLen.common - mineEnd.sM)
  assert(
    dist(stored.yard.mine.xyz, mineStart.xyz) < 0.0001 && dist(summoned.yard.mine.xyz, mineEnd.xyz) < 0.0001,
  )
  assert(!summoned.yard.occupiedAvatar && !summoned.yard.mine.moving && stored.yard.s === 0)
  const evidence = {
    yard: {
      vehicle: summoned.yard.mine.id,
      kind: 'unoccupied-summon',
      travelM: summoned.yard.s,
      from: mineStart.node,
      to: mineEnd.node,
      intervals: [
        ['K', mineStart.sM, 0],
        ['P', yLen.common, mineEnd.sM],
      ],
      admission: false,
    },
    shaft: {
      vehicle: shaft.summary.vehicle,
      kind: 'loaded-ascent-high-exit',
      reportedFixedHighM: shaft.summary.upperRailBeyondPortM,
      stop: stopHigh.id,
      reportedRiseM: shaft.summary.riseM,
      upperFixedHeadReads: shaft.summary.upperFixedHeadReads,
      upperFixedMotionFrames: shaft.summary.upperFixedMotionFrames,
      movingWithPin: shaft.summary.movingWithPin,
      movingTicks: shaft.summary.movingTicks,
      derivedStopS: sourceIndex.highPort + stopHigh.sM,
      inferredBelowPortM: round(sourceIndex.lowPort - sourceIndex.home, 9),
      descent: 'NOT RUN',
      admission: false,
    },
    noCombinedRun: true,
    globalOperableM: null,
    globalOperableStatus: 'HOLD',
    publicGrants: 0,
    android: 'NOT RUN',
  }
  const [, signal, onDeck, , ascended, depart, moving, highStop] = shaft.events
  const vehicle = shaft.summary.vehicle
  assert.equal(ascended.sameIdentity, vehicle)
  assert(highStop.vehicle === vehicle && highStop.v === 0 && highStop.retainedRider)
  for (const event of [signal, onDeck, depart])
    assert(event.revision === highStop.rideRevision && event.lift.rider)
  near(signal.s, sourceIndex.signal)
  near(highStop.s, evidence.shaft.derivedStopS, 0.00001)
  near(onDeck.s, sourceIndex.deck, 0.00001)
  near(ascended.s, onDeck.s)
  near(moving.last.headRays - moving.first.headRays, evidence.shaft.upperFixedHeadReads)
  near(moving.realFrames, evidence.shaft.upperFixedMotionFrames)
  assert(dist(signal.cart, pair.lowerSource.at(pair.lowerSource.lengthM - signal.s).position) < 0.00002)
  assert(dist(onDeck.cart, pair.g.center) < 0.00002)
  assert(dist(depart.cart, pair.surface.lane.at(depart.s - sourceIndex.highPort).position) < 0.00002)
  evidence.shaft.logged = {
    signalS: signal.s,
    deckS: onDeck.s,
    ascentS: ascended.s,
    movingStartS: moving.first.s,
    movingEndS: moving.last.s,
    stopS: highStop.s,
    movingHighDeltaM: round(moving.last.s - moving.first.s),
    signalToLowPortNetM: round(sourceIndex.lowPort - signal.s, 9),
    midAirDenied: ascended.midairInputsRefused,
  }
  const highMarker = sourceIndex.highPort
  assert(
    sourceIndex.stop.every(([id, s]) => {
      const p = stations.find((x) => x.id === id)
      return (
        Math.abs(
          (p.line === 'T' ? pair.lowerSource.lengthM - p.sM : highMarker + pair.surface.lane.lengthM + p.sM) -
            s,
        ) < tol
      )
    }),
  )

  // Forge is present in R8 as capped physical construction only.
  add(
    'F',
    '地下 Forge · 封闭双批',
    forgeLane,
    ['bluedepth-west-trunk', 'bluedepth-northwest-arc'],
    'depth-index',
  )
  const forgeCuts = splitLevels(forgeLane)
  for (const m of forgeCuts) point('F', m, 'level', 'Y=-18')
  for (const { id, s0, s1 } of forge.regions) {
    point('F', s0, 'section', id)
    sections.push({ id, line: 'F', from: round(s0, 9), to: round(s1, 9) })
  }
  point('F', 0, 'buffer', 'forge-start')
  point('F', forgeLane.lengthM, 'buffer', 'forge-end')
  const atBank = byId.get('F').line.metrics.bankS
  const frame = api.railFrame(forgeLane.at(atBank))
  const heads = [-0.53, 0.53].map((h) =>
    frame.p.clone().addScaledVector(frame.right, h).addScaledVector(frame.u, api.railHeadTopM).toArray(),
  )
  near(dist(...heads), 1.06)
  const crossSection = {
    line: 'F',
    sM: atBank,
    origin: xyz(frame.p.toArray()),
    tangent: xyz(frame.f.toArray()),
    right: xyz(frame.right.toArray()),
    normal: xyz(frame.u.toArray()),
    heads: heads.map(xyz),
    railSteels: api.railSteels,
    gaugeM: 1.06,
    deltaYM: round(heads[1][1] - heads[0][1], 8),
    bankDeg: round((frame.bankRad * 180) / Math.PI, 8),
  }
  point('F', atBank, 'section-cut', 'bank')

  for (const { line, lane: run, breaks, zones } of byId.values()) {
    breaks.sort((a, b) => a.sM - b.sM)
    for (let i = 1; i < breaks.length; i++) {
      const u = breaks[i - 1],
        v = breaks[i],
        m = (u.sM + v.sM) / 2
      const z = zones.find((z) => m >= z.a && m < z.b)
      const layer = line.base === 'depth-index' ? band(run.at(m)) : line.base
      const edge = {
        id: line.id + String(i).padStart(2, '0'),
        line: line.id,
        u: u.id,
        v: v.id,
        layer,
        lengthM: round(v.sM - u.sM, 9),
        kind: z?.kind ?? 'fixed',
        ...(z ? { device: z.device } : {}),
      }
      edges.push(edge)
      writeGeometry(edge.id, run, u.sM, v.sM, wire)
    }
    near(
      sum(
        edges.filter((e) => e.line === line.id),
        (e) => e.lengthM,
      ),
      line.lengthM,
    )
  }
  const forgeLevels = Object.fromEntries(
    ['L-1', 'L-2'].map((k) => [
      k,
      sum(
        edges.filter((x) => x.line === 'F' && x.layer === k),
        (x) => x.lengthM,
      ),
    ]),
  )
  for (const layer of Object.keys(forgeLevels))
    near(forgeLevels[layer], ext.forgeProof.measuredLayers[layer], 1e-6)
  assert(ext.forgeProof.routeGrants === 0 && ext.forgeProof.buffers === 2)
  const ledger = {}
  for (const z of ['L0', 'L-1', 'L-2', 'all']) {
    const rows = edges.filter((e) => z === 'all' || e.layer === z)
    const metres = (kind) =>
      round(
        sum(
          rows.filter((e) => e.kind === kind),
          (e) => e.lengthM,
        ),
        9,
      )
    ledger[z] = {
      fixed: metres('fixed'),
      switchPositions: metres('switch'),
      quarantined: metres('quarantined'),
      gross: round(
        sum(rows, (e) => e.lengthM),
        9,
      ),
    }
  }
  // Four reversible five-metre slots have two alternatives each. Both 3.48+ m
  // intertie tongues belong only to the branch. Do not double-count a slot.
  const excludedPositions = sum(
    switches.filter((x) => x.arms.length === 2),
    (x) => Math.min(...x.arms.map((a) => a[2] - a[1])),
  )
  near(excludedPositions, 20)
  const single = round(ledger.all.gross - ledger.all.quarantined - excludedPositions, 9)
  const layerOnce = {
    L0: round(ledger.L0.gross - ledger.L0.quarantined - 15, 9),
    'L-1': ledger['L-1'].gross,
    'L-2': round(ledger['L-2'].gross - 5, 9),
  }
  near(sum(Object.values(layerOnce)), single)
  const components = {
    surface: summarize(lines.filter((x) => x.base === 'L0')),
    forge: summarize(lines.filter((x) => x.id === 'F')),
    mine: summarize(lines.filter((x) => x.base === 'L-2')),
    all: summarize(lines),
  }
  const tally = {
    newTrackM: 0,
    newStations: 0,
    newServiceLoops: 0,
    routeGrants: 0,
    ledger,
    singleSlotAxisM: single,
    byLevelSingleSlotM: layerOnce,
    reversibleAlternativesM: round(excludedPositions, 9),
    movableDecksM: shafts.map((s) => s.deckM),
    r8ServiceAcceptance: 'HOLD',
    stations: stations.length,
    markers: stations.filter((s) => s.visibility.startsWith('atlas')).length,
    turnouts: switches.length,
    lifts: shafts.length,
    forgeBuffers: seat.records[0].caps.endBuffers,
    forgeLevels,
    components,
  }
  near(
    sum(lines, (x) => x.lengthM),
    ledger.all.gross,
  )
  assert.equal(tally.markers, 11)
  assert.equal(tally.stations, 17)
  assert.equal(switches.length, 6)
  assert.equal(shafts.length, 2)

  // Candidate overlays are disjoint datasets; none is added to R8 nodes, joins, or totals.
  function compare(id, title, run, level, source, kind, stops = []) {
    const cuts = level === 'depth-index' ? splitLevels(run) : []
    const limits = [0, ...cuts, run.lengthM],
      spans = []
    for (let i = 1; i < limits.length; i++) {
      const key = id + '-' + i,
        a = limits[i - 1],
        b = limits[i],
        layer = cuts.length || level === 'depth-index' ? band(run.at((a + b) / 2)) : level
      spans.push({ key, layer, fromM: round(a, 9), toM: round(b, 9) })
      writeGeometry(key, run, a, b, refs)
    }
    const m = {
      id,
      title,
      source,
      kind,
      spans,
      lengthM: round(run.lengthM, 9),
      metrics: measure(run, 0, run.lengthM),
      stops: stops.map((s) => ({
        id: s.id,
        title: s.title ?? s.id.split('.').at(-1),
        sM: round(s.sM),
        xyz: xyz(run.at(s.sM).position),
      })),
    }
    reference.push(m)
    return m
  }
  const pocket = ex('silver-foothill-west-trunk-01.candidate')
  const east = ['mirror-east-world-trunk-01', 'mirror-east-world-trunk-02-shore-span'].map((n) =>
    ex(n + '.candidate'),
  )
  const oldWest = lane(pocket.edges),
    oldEast = lane(east.flatMap((x) => x.edges))
  near(oldWest.lengthM, ext.dual.westPhysicalM)
  near(oldEast.lengthM, ext.dual.eastPhysicalM)
  near(oldEast.lengthM + lake.line.routes.main.lengthM + oldWest.lengthM, ext.dual.oneCandidateCappedLengthM)
  const a = lane(ext.saddle.edges, 0.18, 6),
    b = lane(ext.earlyCurve.edges, 0.18, 6)
  assert(!ext.saddle.productionAuthorized && !ext.saddleWitness.productionPublicAdmission)
  assert.equal(ext.saddle.toGeometry, ext.early.port.geometrySha256)
  near(b.lengthM, ext.early.lengthM)
  const saddle = lane(
    [...ext.saddle.edges, ...reverse(ext.earlyCurve.edges), ...reverse(pocket.edges)],
    0.18,
    6,
  )
  assert(
    dist(saddle.at(0).position, mine.high.line.routes.main.at(mine.high.line.routes.main.lengthM).position) <
      0.001,
  )
  assert(dist(saddle.at(saddle.lengthM).position, lake.line.routes.main.at(0).position) < 0.001)
  near(saddle.lengthM + 7.2, ext.saddleWitness.distanceEachM, 1e-5)
  compare('A', '南鞍 · 银月独立接线', saddle, 'L0', ['saddle', 'earlyCurve', 'dual'], 'isolated-web')
  compare('X', '浮岛湾以东封端', oldEast, 'L0', ['dual'], 'isolated-web')
  const spiral = lane(ext.spiralFull.recipe, 0.18, 6, 14),
    express = lane(ext.express.edges, 0.04, 40, 5)
  near(spiral.lengthM, ext.spiralFull.sampleM)
  near(express.lengthM, ext.expressWitness.newRailM)
  const crossing = ext.spiralFull.split
  for (const k of ['upper', 'lower'])
    assert(dist(spiral.at(crossing[k]).position, crossing[k + 'XYZ']) < 0.00001)
  compare('Z', '地下螺旋 · 分层实验', spiral, 'depth-index', ['spiralFull'], 'isolated-native')
  compare(
    'Q',
    '干谷地表客运 · 长样',
    express,
    'L0',
    ['express', 'expressWitness'],
    'isolated-native',
    ext.express.berths,
  )
  for (const [key, name, title] of [
    ['V', 'hillside', '山坡地形模板'],
    ['U', 'shore-span', '岸桥地形模板'],
  ]) {
    const x = ex(name + '.ride'),
      r = lane(x.map.runs[0].edges)
    near(r.lengthM, x.measuredLengthM)
    compare(key, title, r, 'L0', [name + '.ride.json'], 'template-only', x.map.stops)
  }
  // A numerical reconciliation with the historical cross-build overlay. No inferred
  // explanation of the remaining 5.55 m is promoted to measured fixed track.
  const baseline =
    sum(
      lines.filter((x) => !Object.hasOwn(yParts, x.id) && x.id !== 'F'),
      (x) => x.lengthM,
    ) - 10
  const overlay = baseline + saddle.lengthM + oldEast.lengthM
  const historic = {
    V8StatusLedgerM: 1683.421723,
    baseNoExchangeNoForgeM: round(baseline, 9),
    independentWestM: round(oldWest.lengthM, 9),
    earlyM: round(b.lengthM, 9),
    saddleM: round(a.lengthM, 9),
    eastM: round(oldEast.lengthM, 9),
    reconstructedNoDeckOverlayM: round(overlay, 9),
    differenceM: round(1683.421723 - overlay, 9),
    allocation: 'HOLD',
  }
  const otherEvidence = {
    isolatedManual: {
      manifest: ext.manual.manifestSHA256,
      travelM: ext.manual.trackTravelM,
      endV: ext.manual.endV,
      joins: Object.keys(ext.manual.actualSourceSeams).length,
    },
    isolatedAuto: {
      manifest: ext.auto.build,
      travelM: ext.auto.travelM,
      endV: ext.auto.finalSpeedMps,
      joins: Object.keys(ext.auto.nativeSeams).length,
    },
    saddle: { manifest: ext.saddleWitness.build.sha256, eachWayM: ext.saddleWitness.distanceEachM },
    earlierRoundTrip: { manifest: ext.prior.source.sha256, status: ext.prior.status },
    forgeNative: {
      status: ext.forgeProof.status,
      source: 'c610305',
      homeM: 6,
      stopM: ext.forgeProof.outbound.s,
      returnedM: ext.forgeProof.inbound.s,
      grants: ext.forgeProof.routeGrants,
      scope: ext.forgeProof.scope,
    },
    spiral: {
      upper: crossing.upper,
      lower: crossing.lower,
      upperXYZ: xyz(crossing.upperXYZ),
      lowerXYZ: xyz(crossing.lowerXYZ),
      horizontalGapM: crossing.horizontalGapM,
      verticalGapM: crossing.verticalGapM,
    },
    passengerNative: {
      outStopM: ext.expressWitness.journeys.go.s,
      backStopM: ext.expressWitness.journeys.back.s,
    },
  }
  assert(!Object.values(otherEvidence).some((q) => q.manifest === manifest))
  quality.maxResidualMm = round(quality.maxResidualMm, 8)
  const survey = {
    schema: 'windstars.m02.survey.v1',
    world: 'windstars',
    build: env.receipt.result,
    referenceCommit: '1ac8029b49a7f070cedfc9d74837a7c09718a0a8',
    scope: 'ISOLATED WEB R8 ON / SURVEY ONLY',
    north: '-Z',
    vertical: '+Y',
    units: 'm',
    transferGranted: false,
    datum: 'gameplay centreline, X Y Z, metres',
    forgeLayerConvention: 'c610305: Y >= -18 m at L-1, below at L-2. Engineering only.',
    tally,
    quality,
    evidence,
    gap,
    circuit,
    shared,
    crossSection,
    lines,
    stations,
    switches,
    shafts,
    berths,
    sections,
    contacts,
    nodes,
    edges,
  }
  const comparisons = {
    schema: 'windstars.m02.references.v1',
    scope: 'Independent historical comparisons only',
    historic,
    otherEvidence,
    lines: reference,
  }
  return { survey, comparisons, wire, refs }
}

export function assets(data, env) {
  const files = {
    'survey.json': data.survey,
    'comparisons.json': data.comparisons,
    'surface.json': Object.fromEntries(
      data.survey.edges.filter((x) => x.layer === 'L0').map((x) => [x.id, data.wire[x.id]]),
    ),
    'below.json': Object.fromEntries(
      data.survey.edges.filter((x) => x.layer !== 'L0').map((x) => [x.id, data.wire[x.id]]),
    ),
    'independent.json': data.refs,
    'source-hashes.json': Object.fromEntries(
      Object.entries(env.pins).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
    ),
  }
  const out = {}
  for (const [name, rows] of Object.entries(files))
    out[name] =
      JSON.stringify(rows, null, ['comparisons.json', 'source-hashes.json'].includes(name) ? 2 : 0) + '\n'
  return out
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [root, inputs, flag] = process.argv.slice(2)
  const env = auditRoot(root),
    api = await compileSource(env),
    q = await assemble(env, api)
  const data = derive(env, api, q, referenceInputs(inputs))
  const folder = fileURLToPath(new URL('../data/', import.meta.url))
  for (const [file, body] of Object.entries(assets(data, env))) {
    const path = join(folder, file)
    if (flag === '--write') writeFileSync(path, body)
    else assert.equal(sha(readFileSync(path)), sha(body), file + ' failed reproduction')
  }
  const { tally, quality, nodes, edges } = data.survey
  console.log(
    JSON.stringify(
      {
        verified: manifest,
        nodes: nodes.length,
        edges: edges.length,
        tally,
        quality,
        historic: data.comparisons.historic,
      },
      null,
      2,
    ),
  )
}
