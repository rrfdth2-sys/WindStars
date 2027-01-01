import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {join} from 'node:path'
import {intervals,readTrace} from './read-trace.mjs'
const [kit,samples,old]=process.argv.slice(2)
const readOne=buf=>readTrace(buf,join(kit,'check-report.mjs'))
const good=read(join(samples,'synthetic-manual.json'))
const result=await readOne(good)
assert.deepEqual(result.issues,['test-fixture'])
assert.equal(result.gameplayIntervals,null)
const landing=await readOne(read(join(samples,'synthetic-landing.json')))
assert(landing.issues.includes('partial-window')&&landing.issues.includes('travel')&&!landing.gameplayIntervals)
for(const label of ['east-channel','night-recess'])await assert.rejects(readOne(read(join(old,label+'.json'))))
const held=[]
for(const [name,edit] of [
 ['quality-or-scale',j=>j.frames[1].adaptive=true],
 ['quality-or-scale',j=>j.frames[1].quality=0],
 ['quality-or-scale',j=>j.frames[1].resolutionScale=.86],
 ['target-changed',j=>j.frames[1].width++],
 ['layer',j=>j.frames[1].layer='L-1'],
 ['gpu-optional-timing-enabled',j=>j.support.gpuRequested=true],
 ['menu-or-unrendered',j=>j.frames[1].phase='menu'],
 ['meter-or-guard',j=>j.frames[1].buffersOk=false],
 ['partial-window',j=>j.status='hidden'],
 ['step-count',j=>j.frames[1].steps++],
 ['gap-summary',j=>j.stats.rafP50++]
]){
 const x=JSON.parse(good)
 edit(x)
 const result=await readOne(Buffer.from(JSON.stringify(x)))
 assert(result.issues.includes(name)&&result.gameplayIntervals===null)
 held.push(name)
}
const invalid=[]
for(const [name,edit] of [
 ['recorder',j=>j.recorder='D876-W01'],['source',j=>j.source='wrong'],['id',j=>j.id='bad'],
 ['target',j=>j.targetMs=0],['gap',j=>j.frames[5].rafGapMs++],['steps',j=>j.stats.fixed++],
 ['sequence',j=>j.frames[1].i++],['missing',j=>j.frames.pop()],['gpu',j=>j.frames[1].gpuMs=1]
]){
 const x=JSON.parse(good)
 edit(x);await assert.rejects(readOne(Buffer.from(JSON.stringify(x))))
 invalid.push(name)
}
// Pure interval arithmetic, no trace identity or hardware attribution.
const points=[10,30,60,110,230]
const rows=points.map((rafMs,i)=>({rafMs,i,rafGapMs:i?rafMs-points[i-1]:null}))
const p=intervals(rows)
assert.deepEqual(p,{intervals:4,firstToLastRafMs:220,avgRafFps:18.182,p50Ms:30,p95Ms:120,longestMs:120,afterFrame:3,beforeFrame:4,above50ms:1,above100ms:1})
assert.throws(()=>intervals(rows.slice(0,1)))
assert.throws(()=>intervals(rows.slice().reverse()))
console.log(JSON.stringify({scope:'Clock arithmetic and fixture rejection only. No device FPS.',arithmetic:true,excludedSynthetic:true,
 priorDocumentsRejected:2,partialTravelHeld:true,held,invalid,missingOrReversedIntervalRejected:true},null,1))
