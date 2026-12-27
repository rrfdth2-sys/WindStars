// The archived values are observations only. Do not turn a passing row into a ride permit.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const get=k=>JSON.parse(readFileSync(new URL(k,import.meta.url)))
const r=get('survey.json'),pin=get('../m02-55-69/build.json').on
const {stats,stops}=r
assert.equal(r.status,'SURVEY_ONLY')
assert.equal(stats.source,pin.source)
assert.equal(stats.web,pin.web)
assert(stats.files===850&&stats.flags===36&&stats.legacy===6&&stats.ticks===4478&&stats.ticks===stats.solves)
assert(stats.guard.bufferCount===2&&!stats.guard.fallbacks&&stats.guard.vehicles===5&&stats.guard.lifts===2)
assert(stops.length===21&&stops.reduce((n,x)=>n+x.probes.length,0)===45)
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
const near=(a,b,tol=1e-7)=>assert(Math.abs(a-b)<tol,[a,b])
let last=0,n=0,min=Infinity,max=0,err=0
for(const x of stops){
 assert(x.s>last&&x.v===0&&x.arm==='brake'&&x.seam>=1.70&&x.shell&&x.chunks===9)
 last=x.s
 for(const p of x.probes){
   if(!p.disk){assert(['owner','boundary'].includes(p.reason));continue}
   const [lo,hi,ny,tiles,rise]=p.disk
   assert(tiles>0&&ny<=1&&ny>0&&lo<=p.xyz[1]&&p.xyz[1]<=hi)
   near(Math.max(hi-p.xyz[1],p.xyz[1]-lo),rise)
   if(p.reason==='rise')assert(rise>.09)
   if(!p.reason)assert(p.rays===33&&!p.wet&&p.layer==='L0'&&p.clear&&rise<=.09&&ny>=.84)
   for(const [len,casts,why,h] of p.paths){
     assert(len<=16&&casts>=2*len&&casts<=2*len+2&&h<=.09)
     if(len===16)assert(!why&&casts===32)
   }
 }
 if(x.edge!=='m02.north-ring.feeder.4')continue
 const p=x.probes[0]
 near(distance(x.up,[0,1,0]),0)
 const left=x.rim.map((a,i)=>(a-x.rail[i]-(i===1?1.01:0))/.58)
 near(Math.hypot(...left),1)
 const ahead=[-left[2],0,left[0]]
 const target=x.rail.map((a,i)=>a+left[i]*3.15+ahead[i]*.02)
 near(Math.hypot(target[0]-p.xyz[0],target[2]-p.xyz[2]),0)
 near(distance(x.seat,x.rail.map((a,i)=>a-.18*ahead[i]+(i===1?.999:0))),0)
 near(Math.hypot(3.15-2.02,.02,p.xyz[1]-x.rail[1]-.50),p.reach)
 // On this horizontal edge, the lower cap is always between the rim ends.
 // Minimise distance to the real rim box over each straight segment, including its endpoints.
 let best=Infinity
 const y=j=>.999+(p.xyz[1]+.015-x.rail[1]-.999)*j/36+1.60*j/36*(1-j/36)+.897-.545
 for(let j=0;j<36;j++){
    const gap=t=>Math.hypot(Math.max(0,Math.abs(3.15*(j+t)/36-.58)-.05),
                          Math.max(0,(1-t)*y(j)+t*y(j+1)-1.042))-.287
    let lo=0,hi=1
    for(let k=0;k<60;k++){
      const a=(2*lo+hi)/3,b=(lo+2*hi)/3
      if(gap(a)<gap(b))hi=b;else lo=a
    }
    best=Math.min(best,gap(0),gap(1),gap(lo))
 }
 for(const [gap,motion,scene,body,nearRim,farRim] of [p.exit,p.board]){
    err=Math.max(err,Math.abs(gap-best))
    assert.equal(nearRim.length>0,best<.01)
    if(x.s>=78.30)assert(gap>=.01&&motion&&![scene,body,nearRim,farRim].some(v=>v.length))
 }
 if(x.s<78.30)continue
 assert(!p.reason&&p.chunk===x.center&&x.center==='1,-3'&&p.region==='mirror')
 assert(p.restore!==null&&p.restore<=.045&&p.reach<=1.36)
 const [length,casts,why,h,...end]=p.paths[2]
 assert(length===16&&casts===32&&!why&&h<.09)
 near(Math.hypot(end[0]-p.xyz[0],end[2]-p.xyz[2]),3.20)
 assert.equal(x.probes[1].lateral,2.02)
 assert.equal(x.probes[1].reason,'owner')
 n++;min=Math.min(min,best);max=Math.max(max,p.disk[4])
}
assert(n===10&&min>.10&&max<.071&&err<.0001)
assert(stops[0].up[1]<.99999&&stops[0].probes[0].exit[0]>.1)
assert(stops.slice(-2).every(q=>q.probes[0].reason==='rise'))
console.log('PASS survey:',stops.length,'stops',n,'same chunk with return. Metres:',{min,max,err})
