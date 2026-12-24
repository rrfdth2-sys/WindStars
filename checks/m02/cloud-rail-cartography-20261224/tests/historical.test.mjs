import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { replayLedger } from '../tools/historical.mjs'
const read = (name) => JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url)))
const ledger = read('historic-replay')
test('archived G, shaft, intertie and Web receipts reproduce four separate cumulative records', () => {
  assert.deepEqual(replayLedger(), ledger)
  assert.equal(ledger.originalG.matchedStationCodes.length, 14)
  assert.equal(ledger.originalG.runs, 9)
  assert.equal(ledger.archivedBuilds, 8)
  assert(ledger.originalG.maximumXYZResidualM < 1e-7)
  assert.equal(ledger.v8.allocation, 'HOLD')
  for (const row of ledger.rows) {
    assert.equal(row.oneDeckM.toFixed(6), row.inventoryM.toFixed(6))
    assert(Math.abs(row.differenceFromNoDeckM - 5.55) < 1e-6)
    assert(Math.abs(row.marginCheckErrorMM) < 0.011)
  }
  assert.equal(ledger.v8.lowerM.toFixed(6), '37.308308')
  assert.equal(ledger.v8.L0NoDeckM.toFixed(6), '1640.563415')
  assert.equal(ledger.v8.L0WithOneDeckM.toFixed(6), '1646.113415')
  assert(ledger.historicalCoverageCheck.hypothesisOnly)
  assert.equal(ledger.historicalCoverageCheck.verifiedIntervalUnionM, null)
  assert.equal(ledger.operations.newRailM, 0)
  assert.equal(ledger.operations.newDriveM, 0)
  assert.equal(ledger.operations.throughAcceptance, 'HOLD')
})
test('an altered station, an extra turnout, a duplicated Web manifest or a mismatched billing row fails closed', () => {
  const inputs = read('historic-fields')
  for (const variant of [
    (p) => {
      p.gGeo.fields['railway.regions.0.stops'][0][2][1] += 0.00001
    },
    (p) => {
      p.ledger.fields[133][2] += 0.001
    },
    (p) => {
      p.loaded.fields['scopeResult.webSha256'] = p.ends.fields['web.sha256']
    },
    (p) => {
      p.ends.fields['stages.endStop.s'] += 0.1
    },
    (p) => {
      p.lower.fields['counts.serviceM'] = 1
    },
    (p) => {
      p.jade.fields['low.railDatum'][0] += 0.02
    },
  ]) {
    const x = structuredClone(inputs)
    variant(x)
    assert.throws(() => replayLedger(x))
  }
  const q = read('survey')
  q.edges.find((e) => e.id === 'W01').lengthM += 5
  assert.throws(() => replayLedger(inputs, q))
})
