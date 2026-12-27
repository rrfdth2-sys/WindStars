// Independent numerical check on published measurements. Does not load any game or save data.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const json=k=>JSON.parse(read(new URL(k,import.meta.url)))
const {screen,field}=json('screen.json')
const sums=(list,keys)=>Object.fromEntries(keys.map(k=>[k,list.reduce((p,q)=>p+q[k],0)]))
assert.equal(screen.summary.n,311*2*14)
assert.equal(Object.values(screen.summary.kinds).reduce((a,b)=>a+b),screen.summary.n)
assert.equal(screen.summary.clear,0)
assert.equal(screen.stats.solves,screen.stats.ticks)
assert.equal(screen.stats.legacy,6)
assert.equal(screen.stats.guard.bufferCount,2)
assert(field.agreement.n===8708&&field.agreement.max<.00000224)
const totals=[]
for(const r of field.regions){
 const counts=sums(Object.values(r.counts),['tried','dry','level','free','datum'])
 totals.push(counts)
 assert.equal(counts.free,0)
 for(const a of Object.values(r.best)){
  assert(a.reach<=1.36&&a.rise<=.09&&a.gap<.01)
  assert(Math.abs(Math.hypot(a.lat-2.02,a.datum-.5,a.lon)-a.reach)<1e-8)
 }
 console.log(r.segment.regionId,counts)
}
const t=sums(totals,['tried','level','free'])
assert.equal(t.tried,163807)
const b=field.regions[1].best.outer
// This part of the alignment is level. Recompute the clearance witness
// at the recorded fraction within the actual eight linear sweeps.
assert(Math.abs(b.ground[1]-b.rail[1]-b.datum)<1e-8)
const a=b.t*8,i=Math.floor(a),u=a-i
const arc=.20*((1-u)*Math.sin(Math.PI*i/8)+u*Math.sin(Math.PI*(i+1)/8))
const x=-.18*(1-b.t)+b.lon*b.t
const y=.999*(1-b.t)+(b.datum+.015)*b.t+.897-.545+arc
const clearance=Math.hypot(Math.max(0,Math.abs(x)-1.18),Math.max(0,Math.abs(y-1.01)-.032),Math.max(0,Math.abs(b.t*b.lat-.58)-.05))-.287
assert(Math.abs(clearance-b.gap)<1e-8&&clearance<.010)
console.log('Screening HOLD',t,{clearance,missing:.010-clearance})
