// Fresh raw ledgers only. Remove probe values for the repeat test and align walking labels for the ride.
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const sha=b=>createHash('sha256').update(b).digest('hex')
const load=p=>{
  const bytes=execFileSync(process.execPath,[new URL('./extract.mjs',import.meta.url).pathname,p],{encoding:'utf8'})
  const summary=JSON.parse(bytes)
  const raw=readdirSync(p).filter(f=>f.startsWith('steps-')).sort().map(f=>readFileSync(join(p,f),'utf8')).join('')
  assert.equal(sha(raw),summary.audit.raw)
  const a=raw.trimEnd().split('\n').map(s=>JSON.parse(s))
  const walk=a.filter(x=>x.label).map(({n,steps,solves,active,fallback,fullIndexes,coach,support6,...sample})=>sample)
  const probe=a.filter(x=>x.support6).map(x=>[x.label,x.support6])
  return {summary,bytes,a,walk,probe}
}
const [s,r,p]=process.argv.slice(2).map(load)
assert.equal(s.summary.status,'PASS_STATION')
assert.equal(r.summary.status,'PASS_RIDE')
assert.equal(p.summary.pins.base,s.summary.pins.driver)
assert.equal(p.summary.audit.normalized,s.summary.audit.raw)
assert.equal(p.summary.audit.marks,s.summary.audit.marks)
assert.deepEqual(s.a,p.a.map(({support6,...row})=>row))
assert.deepEqual(s.walk,r.walk)
assert.deepEqual(s.walk,p.walk)
assert.deepEqual(p.probe,r.probe)
assert.equal(r.probe.length,26)
assert.equal(s.walk.length,1919)
assert.equal(s.a.length,2864)
assert.deepEqual(r.a.slice(0,1588),p.a.slice(0,1588))
assert.equal(r.a.length,5063)
const checkpoint=JSON.parse(readFileSync(new URL('depart.json',import.meta.url)))
assert.equal(checkpoint.raw,sha(r.a.slice(0,checkpoint.steps).map(x=>JSON.stringify(x)+'\n').join('')))
const summaryProjection=({pins,audit,walk:{near6,...walk},...rest})=>({walk,...rest})
assert.deepEqual(summaryProjection(p.summary),summaryProjection(s.summary))
for(const [name,first] of [['outside-ramp',466],['ramp-out',2513]]){
  for(const q of [r,p]){
    const eligible=q.summary.walk.near6[name].filter(e=>e.skin)
    assert.equal(eligible.length,4)
    for(const [i,e] of eligible.entries()){
      assert.equal(e.n,first+i+(name==='ramp-out'&&q===r?2199:0))
      assert(e.face&&e.edgeMargin>.009&&e.normalY>.946&&Math.abs(e.normalDot-1)<1e-5&&Math.abs(e.gap-.012)<.0005)
    }
  }
}
const result={
  status:'PASS_NATIVE_REPEAT',
  scope:'No browser replay. All three ledgers first checked independently. Repeat strips only support6. Ride compares aligned walking state excluding ticks, activity management, coach fields and support6.',
  stationSHA256:sha(s.bytes),rideSHA256:sha(r.bytes),repeatSHA256:sha(p.bytes),
  repeat:{pins:p.summary.pins,audit:p.summary.audit,integrity:p.summary.integrity,walk:p.summary.walk.ticks,trace:p.summary.path.trace,coachTrace:p.summary.path.coachTrace,legacy:p.summary.legacy,near6:p.summary.walk.near6},
  exactRowsExceptSupport:s.a.length,exactMilestones:s.summary.events.length,identicalRidePrefix:1588,
  sameWalkSamples:s.walk.length,walkProjectionSHA256:sha(JSON.stringify(s.walk)),
  sameProbeSamples:p.probe.length,probeSHA256:sha(JSON.stringify(p.probe)),departureCheckpointSHA256:checkpoint.raw,
  scopeDifference:'The ride includes 2199 additional solves between the seated challenge and standing, including the return challenge. All 1919 walking positions, game and controller ground, contacts and animation states match exactly.'
}
console.log(JSON.stringify(result,null,2))
