// Recompute the continuous minimum on each swept line, independently of Rapier.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const load=n=>JSON.parse(readFileSync(new URL(n,import.meta.url)))
const a=load('arc.json'),baseline=load('../m02-54-69/native.json').closest
assert.equal(a.s,baseline.s)
assert.equal(a.stats.solves,a.stats.ticks)
assert(a.stats.original&&a.stats.guard.bufferCount===2&&!a.stats.guard.fallbacks&&a.stats.legacy===6)
assert.deepEqual(a.rail,baseline.rail)
assert.deepEqual(a.seat,baseline.seat)
assert.equal(a.rims.length,2)
assert.equal(a.edge,'m02.north-ring.feeder.4')
const start=a.seat.map((x,i)=>x+(i===1?.897:0))
const rows=load('segments.json')
for(const r of rows){
 const group=a.groups.find(p=>p.lat===r.lat)
 const arc=group.arcs.find(p=>p.amp===r.amp)
 const foot=group.ground.map((v,i)=>v+(i===1?.015+.897:0))
 const near=a.rims[0]
 assert(Math.abs(near[3]-2.36)<1e-6&&Math.abs(near[4]-.064)<1e-6&&Math.abs(near[5]-.1)<1e-6)
 for(const direction of ['out','back']){
  const segments=r[direction],set=direction==='out'?arc.exit:arc.board
  const N=arc.n,reverse=direction==='back'
  assert.equal(segments.length,N)
  let min=Infinity,worst=0,hits=[]
  let prev=reverse?foot:start
  for(const [i,x,y,z,d,scene,body,lip,far] of segments){
    const t=reverse?(N-i)/N:i/N
    const lift=r.amp*(N===8?Math.sin(t*Math.PI):4*t*(1-t))
    const xyz=[x,y,z]
    assert(xyz.every((v,k)=>Math.abs(v-((1-t)*start[k]+t*foot[k]+(k===1?lift:0)))<1e-9))
    const gap=u=>{
      // The car is level. The entire path is between the longitudinal ends of both lips.
      const lateral=r.lat*(t+(reverse?1:-1)*(1-u)/N)
      const vertical=prev[1]*(1-u)+y*u-.545-near[1]
      assert(vertical+.545>0)
      return Math.hypot(Math.max(0,Math.abs(lateral-.58)-.05),Math.max(0,vertical-.032))-.287
    }
    let lo=0,hi=1
    for(let j=0;j<80;j++){
     const u=(2*lo+hi)/3,v=(lo+2*hi)/3
     if(gap(u)<gap(v))hi=v;else lo=u
    }
    const m=Math.min(gap(lo),gap(1),gap(0))
    worst=Math.max(worst,Math.abs(m-d))
    assert.equal(d<.010,m<.010) // Distant contact estimates are reported separately.
    if(scene||body||lip||far)hits.push([i,!!scene,!!body,!!lip,!!far])
    assert.equal(!!lip,m<.010)
    min=Math.min(min,m)
    prev=xyz
  }
  assert.deepEqual(hits,set.hits)
  assert(Math.abs(min-set.gap)<.00005)
  console.log(r.lat,r.amp,direction,'analytic mm',min*1000,'Rapier mm',set.gap*1000,'hits',hits.length,'max mm delta',worst*1000)
 }
}
const point=a.groups[0],original=point.arcs[0]
assert(point.rise<.09&&point.range>.14&&point.normalY>.84&&point.reach<1.36)
assert.deepEqual(original.exit.hits,[[2,false,false,true,false]])
assert.deepEqual(original.board.hits,[[7,false,false,true,false]])
assert(rows.length>=3)
for(const r of rows.filter(x=>x.amp>.20)){
 const q=a.groups.find(p=>p.lat===r.lat),v=q.arcs.find(p=>p.amp===r.amp)
 assert(q.rise<.09&&q.normalY>.84&&q.rays===33&&q.reach<=1.36&&q.stand&&!q.reason)
 for(const k of [v.exit,v.board])assert(k.gap>=.01&&!k.hits.length)
}
