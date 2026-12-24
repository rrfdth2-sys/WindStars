// Accounting comparison, never a route graph. Every source retains its own build.
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { round } from './geometry.mjs'
import { sha, manifest } from './source.mjs'
const url = (name) => new URL('../data/' + name + '.json', import.meta.url)
const input = (name) => JSON.parse(readFileSync(url(name)))
const close = (a, b, tol = 1e-7) =>
  assert(Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= tol, a + ' vs ' + b)
const sum = (a) => a.reduce((x, y) => x + y, 0)
const nine = (n) => round(n, 9)
const select = (id, j, keys) =>
  Object.fromEntries(
    keys.map((k) => {
      const value =
        id === 'ledger'
          ? j
              .split('\n')
              [Number(k) - 1].match(/\d{2,}\.\d+/g)
              .map(Number)
          : k.split('.').reduce((v, key) => v[key], j)
      if (value == null) throw Error(id + '.' + k)
      return [k, value]
    }),
  )
export function checkOriginals(locked, repository) {
  const git = (...args) =>
    execFileSync('git', ['-C', repository, ...args], { encoding: 'utf8', maxBuffer: 4000000 })
  for (const [id, { commit, path, blob, fields }] of Object.entries(locked)) {
    assert.match(commit, /^[a-f0-9]{40}$/)
    assert.match(blob, /^[a-f0-9]{40}$/)
    assert.equal(git('rev-parse', commit + ':' + path).trim(), blob)
    const raw = git('cat-file', 'blob', blob)
    assert.deepEqual(select(id, id === 'ledger' ? raw : JSON.parse(raw), Object.keys(fields)), fields, id)
  }
}
export function replayLedger(
  locked = input('historic-fields'),
  q = input('survey'),
  other = input('comparisons'),
) {
  assert.equal(q.build.sha256, manifest)
  const h = other.historic
  const {
    ledger: b,
    g,
    gGeo: r,
    ends: n,
    upper: u,
    lower: l,
    loaded: v,
    intertie: i,
    oldGeo: o,
    jade: j,
  } = Object.fromEntries(Object.entries(locked).map(([k, m]) => [k, m.fields]))
  assert.equal(locked.ends.blob, input('references').dual.blob)
  const run = (id) => q.lines.find((t) => t.id === id)
  const line = (id) => run(id).lengthM
  const node = (id) => q.nodes.find((n) => n.id === id)
  const station = (code) => q.stations.find((s) => s.code === code)
  const slot = (a, b) => {
    const move = (id) => q.edges.find((e) => e.line === id && e.kind === 'switch')
    const x = move(a),
      y = move(b)
    assert(x.device && x.device === y.device && x.lengthM === y.lengthM)
    return x.lengthM
  }
  // Test the original G against R8 by ID, layer, local length and XYZ, including
  // S11 (a physical mark does not imply service by the R8 shaft cart).
  assert.equal(g['web.sha256'], r['web.sha256'])
  assert(!g['world.interlineTransfer'] && !g['world.lift'] && !g['world.loops'])
  const anchors = new Set(),
    groups = new Map()
  let maximum = 0
  for (let ix = 0; ix < g['world.runs']; ix++) {
    const field = (key) => r['railway.regions.' + ix + '.' + key]
    const runId = field('runId')
    const match = q.lines.filter((row) => row.source.includes(runId))
    assert.equal(match.length, 1)
    const id = match[0].id
    groups.set(id, (groups.get(id) ?? 0) + field('lengthM'))
    for (const [key, title, xyz] of field('stops')) {
      const s = q.stations.find((p) => p.id === key)
      assert(s && s.line === id && s.title === title && s.layer === field('layer') && !anchors.has(s.code))
      const error = Math.hypot(...xyz.map((a, k) => a - s.xyz[k]))
      assert(error < 1e-7)
      maximum = Math.max(maximum, error)
      anchors.add(s.code)
    }
  }
  assert.equal(anchors.size, g['world.stations'])
  assert.deepEqual(
    [...anchors].sort(),
    q.stations.slice(0, 14).map((s) => s.code),
  )
  const upperRuns = u['cases.ridge-link.boot.lines.2.runs']
  assert.deepEqual(
    upperRuns.map((t) => t[0]),
    run('M').source,
  )
  const ridge = sum(upperRuns.slice(1).map((t) => t[1]))
  for (const [id, m] of groups) close(m, id === 'M' ? upperRuns[0][1] : line(id))
  close(upperRuns[0][1] + ridge, line('M'))
  close(u['cases.ridge-link.goalM'], station('S16').sM)
  close(u['cases.ridge-link.board.s'], station('S13').sM)
  close(u['cases.ridge-link.arrival.s'], station('S16').sM, 0.0000051)
  assert.equal(u['cases.ridge-link.arrival.v'], 0)
  const original = sum([...groups.values()])
  close(original, g['world.lengthM'])
  close(original, r['railway.totalM'])
  close(round(original), b[316][0])
  close(groups.get('T'), g['world.layers.L-2.lengthM'])
  close(original - line('T'), g['world.layers.L0.lengthM'])
  close(n.oldPhysicalM, line('N'))
  close(n.westPhysicalM, h.independentWestM)
  close(n.eastPhysicalM, h.eastM)
  const caps = n.westPhysicalM + n.eastPhysicalM
  close(line('N') + caps, n.oneCandidateCappedLengthM)
  const low = j['low.railDatum'],
    high = j['high.railDatum'],
    lift = q.shafts.find((t) => t.id === j.deviceId)
  assert.deepEqual(low, node(lift.low).xyz)
  assert.deepEqual(high, node(lift.high).xyz)
  const deck = Math.hypot(high[0] - low[0], high[2] - low[2])
  close(deck, q.circuit.deckIncludedM)
  close(deck, lift.deckM)
  close(high[1] - low[1], j.strokeM)
  close(j.strokeM, lift.riseM)
  close(o['lower.lengthM'], line('JL'))
  close(o['upper.lengthM'], line('CH'))
  // The old drawing labels its alternative deck NOT RUN. Use measured ports,
  // the two later circle reports and their separate manifest IDs instead.
  assert.match(o['lift.alternativeMovingDeck.runtime'], /NOT RUN/)
  close(deck, o['lift.alternativeMovingDeck.lengthM'])
  const prior = other.otherEvidence
  for (const p of [prior.isolatedManual, prior.isolatedAuto]) close(q.circuit.travelM, p.travelM)
  close(round(q.circuit.travelM), b[234][0])
  const s43 = slot('C', 'W')
  const jadeFixed = line('JL') + line('CH')
  const loopNet = line('R') + line('W') - s43
  const cBranch = q.edges.find((e) => e.line === 'C' && e.kind === 'switch')
  const spareC = line('C') - node(cBranch.v).sM
  close(q.circuit.travelM + spareC, line('C') + line('J') + jadeFixed + deck + loopNet)
  const lowerNew = l['ledge.lengthM'] - slot('T', 'B')
  const upperNew = l['ridge.lengthM']
  close(l['ledge.lengthM'], line('B'))
  close(upperNew, line('H'))
  const shaftFixed = lowerNew + upperNew
  close(shaftFixed, l['native.fixedLeadM'])
  close(shaftFixed, v['scopeResult.physicalRailBuiltM'])
  assert(!l['counts.serviceM'] && !l['counts.grantedLinks'] && !l['counts.loopsAdded'])
  assert.equal(v.status, 'PASS')
  assert(v['scopeResult.actualWay.returned'])
  close(round(shaftFixed), b[169][2])
  close(round(lowerNew), b[169][0])
  close(round(upperNew), b[169][1])
  const tie = i['evidence.linkM']
  close(tie, q.shared.ownM)
  close(tie, line('I'))
  const fixed = sum([original, jadeFixed, loopNet, ridge, caps, tie, shaftFixed])
  const late = h.earlyM + h.saddleM
  close(late, b[147][2])
  close(round(late), b[133][0])
  close(fixed + late, h.reconstructedNoDeckOverlayM)
  const underground = line('T') + lowerNew
  close(round(underground), b[136][1])
  close(round(fixed + late - underground + deck), b[136][0])
  close(b[136][2], h.V8StatusLedgerM)

  // Old coverage balance is diagnostic only. Count the span between the two
  // observed vehicle centres once. Do not add the return or link separate rides.
  assert.equal(n['stages.westEndStop.v'], 0)
  assert.equal(n['stages.endStop.v'], 0)
  for (const side of ['westEndStop', 'endStop'])
    assert.match(n['stages.' + side + '.blocker'], /true-end-buffer/)
  const span = n['stages.endStop.s'] - n['stages.westEndStop.s']
  close(2 * span, n.nominalArcJourneyM)
  const margins = {
    dualEnd: n.oneCandidateCappedLengthM - span,
    tide: line('T') - (station('S12').sM - station('S11').sM),
    ridge: line('M') - (station('S16').sM - station('S13').sM),
    meadow: line('C') - station('S10').sM,
  }
  const margin = sum(Object.values(margins))
  const rows = [
    ['pre-V6', 165, b[165][1], b[165][2], 0, shaftFixed],
    ['V6', 152, b[152][3], b[152][4], h.earlyM, h.earlyM],
    ['V7', 140, b[140][2], b[140][3], late, late],
    ['V8', 133, b[133][2], b[133][1], late, 0],
  ].map(([label, line, inventoryM, webLowerM, added, pending]) => {
    const noDeck = fixed + added,
      withOne = noDeck + deck
    close(round(withOne), inventoryM)
    close(inventoryM - noDeck, deck, 0.00000051)
    const error = withOne - pending - margin - webLowerM
    assert(Math.abs(error) < 0.000011)
    return {
      label,
      line,
      inventoryM,
      webLowerM,
      noDeckM: nine(noDeck),
      oneDeckM: nine(withOne),
      differenceFromNoDeckM: nine(inventoryM - noDeck),
      pendingIncrementM: nine(pending),
      marginCheckErrorMM: round(error * 1000, 6),
    }
  })
  close(round(rows[1].webLowerM - rows[0].webLowerM), round(shaftFixed))
  close(round(rows[3].webLowerM - rows[2].webLowerM), round(late))
  const builds = [
    g['web.sha256'],
    u['web.sha256'],
    v['scopeResult.webSha256'],
    n['web.sha256'],
    i['web.sha256'],
    prior.isolatedManual.manifest,
    prior.isolatedAuto.manifest,
    prior.saddle.manifest,
  ]
  assert.equal(new Set(builds).size, builds.length)
  assert(builds.every((d) => d !== manifest && /^[a-f0-9]{64}$/.test(d)))
  return {
    schema: 'windstars.m02.historical-reconciliation.v1',
    scope: 'Independent historical overlays. No through journey, admission or additional R8 mileage.',
    r8Reference: manifest,
    archivedBuilds: builds.length,
    sourceFieldsSHA256: sha(JSON.stringify(locked)),
    originalG: {
      runs: g['world.runs'],
      matchedStationCodes: [...anchors].sort(),
      maximumXYZResidualM: round(maximum, 12),
      nominalM: nine(original),
    },
    contributionsM: {
      jadeFixed: nine(jadeFixed),
      returnWithExclusiveS43: nine(loopNet),
      ridgeGrowth: nine(ridge),
      dualEnds: nine(caps),
      intertie: nine(tie),
      lowerNew: nine(lowerNew),
      upperNew: nine(upperNew),
      early: h.earlyM,
      saddle: h.saddleM,
    },
    rows,
    v8: {
      L0NoDeckM: nine(fixed + late - underground),
      L0WithOneDeckM: nine(fixed + late - underground + deck),
      lowerM: nine(underground),
      submittedSurfaceM: b[136][0],
      submittedLowerM: b[136][1],
      unexplainedM: h.differenceM,
      possibleDeckFromJadePortXZ: nine(deck),
      allocation: 'HOLD',
    },
    historicalCoverageCheck: {
      hypothesisOnly: true,
      uncreditedEndTermsM: Object.fromEntries(Object.entries(margins).map(([k, v]) => [k, nine(v)])),
      dualEndObservedRangeM: round(span),
      totalMarginM: nine(margin),
      archivedWebLowerBoundM: b[133][1],
      verifiedIntervalUnionM: null,
    },
    comparisonOnly: {
      unbuiltRouteStudyM: b[202][0],
      supersededSaddlePlanM: b[147][5],
      mutuallyExclusiveShortSampleM: b[152][1],
    },
    operations: { throughAcceptance: 'HOLD', newRailM: 0, newDriveM: 0, publicServiceChangeM: 0 },
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const locked = input('historic-fields')
  const repo = process.argv.slice(2).find((p) => p !== '--write')
  if (repo) checkOriginals(locked, repo)
  const value = replayLedger(locked)
  const out = JSON.stringify(value, null, 2) + '\n'
  if (process.argv.includes('--write')) writeFileSync(url('historic-replay'), out)
  else assert.equal(sha(out), sha(readFileSync(url('historic-replay'))))
  console.log(JSON.stringify(value, null, 2))
}
