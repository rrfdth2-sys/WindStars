// Change only copies of the deterministic test trace; no player or device data.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {readTrace} from './read-trace.mjs'
const folder=process.argv[2]
const one=bytes=>readTrace(bytes,new URL('./check-report.mjs',import.meta.url))
const source=readFileSync(join(folder,'synthetic-manual.json'))
const landing=await one(readFileSync(join(folder,'synthetic-landing.json')))
const base=await one(source)
assert.equal(base.status,'HOLD')
assert.deepEqual(base.issues,['test-fixture'])
assert.equal(base.gameplayIntervals,null)
assert(landing.issues.includes('partial-window')&&landing.issues.includes('travel')&&landing.gameplayIntervals===null)
const holds=[],errors=[]
for(const [tag,reason,edit] of [
 ['missing GL target','draw-buffer-unverified',x=>delete x.support.targetStart],
 ['wrong physical width','draw-buffer-unverified',x=>x.support.targetEnd.drawWidth=799],
 ['missing first render area','draw-buffer-unverified',x=>x.support.targetStart.drawHeight=null],
 ['viewport changed','viewport-changed',x=>x.support.targetEnd.viewportCssHeight++],
 ['wrong start canvas','draw-buffer-unverified',x=>x.support.targetStart.canvasWidth=400],
 ['mismatched DPR','draw-buffer-unverified',x=>x.support.targetEnd.dpr=2],
 ['mismatched render ratio','draw-buffer-unverified',x=>x.support.targetEnd.pixelRatio=1],
 ['wrong quality','quality-or-scale',x=>x.frames[0].quality=1],
 ['adaptive on','quality-or-scale',x=>x.frames[5].adaptive=true],
 ['scaled','quality-or-scale',x=>x.frames[8].resolutionScale=.86],
 ['resized mid-run','target-changed',x=>x.frames[30].height++],
 ['GPU timing','gpu-optional-timing-enabled',x=>x.support.gpuRequested=true],
 ['menu','menu-or-unrendered',x=>x.frames[1].phase='menu'],
 ['layer switch','layer',x=>x.frames[1].layer='L-2'],
 ['lost buffer','meter-or-guard',x=>x.frames[1].buffersOk=false],
 ['fall back','meter-or-guard',x=>x.frames[5].guardFallback=true],
 ['interrupted','partial-window',x=>x.status='hidden'],
 ['bad P50','gap-summary',x=>x.stats.rafP50++]
]){
 const j=JSON.parse(source)
 edit(j)
 const r=await one(Buffer.from(JSON.stringify(j)))
 assert(r.issues.includes(reason)&&r.gameplayIntervals===null&&r.status==='HOLD',tag)
 holds.push([tag,reason])
}
for(const [tag,edit] of [
 ['A04',j=>j.recorder='D876-A04'],
 ['wrong build',j=>j.build='DryBank-876-P1-Terrain'],
 ['wrong source',j=>j.source='wrong'],
 ['window',j=>j.targetMs=5000],['missing frame',j=>j.frames.pop()],
 ['corrupt clock',j=>j.frames[1].rafGapMs++],['fixed count',j=>j.stats.fixed++]
]){
 const j=JSON.parse(source)
 edit(j)
 await assert.rejects(one(Buffer.from(JSON.stringify(j))))
 errors.push(tag)
}
console.log(JSON.stringify({scope:'Only the offline reader and synthetic fixtures.',fixtureExcluded:true,noDeviceFPS:true,
 base:base.issues,landing:landing.issues,holds,errors},null,1))
