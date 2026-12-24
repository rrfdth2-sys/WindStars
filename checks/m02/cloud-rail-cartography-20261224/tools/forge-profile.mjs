// Longitudinal samples for plate 06, at most 0.5 m apart; original tangent and roll.
import assert from 'node:assert/strict'
import { auditRoot, compileSource, assemble, sha } from './source.mjs'
import { readFileSync, writeFileSync } from 'node:fs'
const env = auditRoot(process.argv[2]),
  api = await compileSource(env)
const { forgeLane: lane } = await assemble(env, api)
const locks = JSON.parse(readFileSync(new URL('../data/source-hashes.json', import.meta.url)))
for (const [path, hash] of Object.entries(env.pins)) assert.equal(hash, locks[path], path)
const count = Math.ceil(lane.lengthM / 0.5)
const series = Array.from({ length: count + 1 }, (_, i) => {
  const {
    tangent: [x, y, z],
    bankRad,
  } = lane.at((i * lane.lengthM) / count)
  return [Math.round((1e4 * y) / Math.hypot(x, z)), Math.round((18000 * bankRad) / Math.PI)]
})
const out =
  JSON.stringify({
    lengthM: lane.lengthM,
    stationStepM: lane.lengthM / count,
    units: ['0.01 percent', '0.01 degrees'],
    series,
  }) + '\n'
const dest = new URL('../data/forge-profile.json', import.meta.url)
if (process.argv[3] === '--write') writeFileSync(dest, out)
else assert.equal(sha(out), sha(readFileSync(dest)))
console.log({
  samples: series.length,
  maxRollCentideg: Math.max(...series.map((r) => Math.abs(r[1]))),
  sha: sha(out),
})
