// Verify the archived records with stock Node. No game assets or save files required.
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const raw=f=>read(new URL(f,import.meta.url),'utf8')
const json=f=>JSON.parse(raw(f))
const tsv=f=>raw(f).trim().split('\n').slice(1).map(r=>r.split('\t'))
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
const near=(a,b,tol=2e-7)=>assert(Math.abs(a-b)<=tol,[a,b,tol].join(' '))
const hash=f=>createHash('sha256').update(raw(f)).digest('hex')
const on=json('build.json'),off=json('reverse.json'),r=json('north.json'),m=json('moving.json')
const arc=json('geometry.json')
const f=tsv('poses.tsv'),w=tsv('walk.tsv').map(row=>row.map(Number))
assert.equal(on.source,r.stats.source)
assert.equal(on.web,r.stats.web)
assert.equal(off.web,on.reference)
assert.equal(off.unchangedByPath,101)
assert.equal(off.source,on.baseSource)
assert(!off.privateGround&&on.privateGround&&on.static===70&&on.runtime===17&&on.flags-off.flags===1)
assert.equal(json('source.json').modified['src/cartography/m02-dry-step.ts'][1],on.changedSource['src/cartography/m02-dry-step.ts'])
assert.equal(m.source,on.changedSource['src/cartography/m02-dry-step.ts'])
assert.deepEqual(m.records.map(q=>q.allowed),[false,true,true,false,true,false,true,false])
assert(m.records.every(q=>q.allowed===q.reversed))
assert.equal(r.status,'NATIVE_COMPLETED')
assert.equal(r.steps,r.stats.solves)
assert.equal(r.steps,r.stats.ticks)
assert.equal(r.steps,2861)
assert(r.stats.flags===38&&r.stats.effective===55&&r.stats.files===854)
assert(r.stats.legacyChecks===6*r.steps&&r.stats.ownKeys===2)
assert(Object.values(r.stats.activeSteps).reduce((x,y)=>x+y)===r.steps)
assert(Object.keys(r.stats.activeSteps).every(x=>+x>0&&+x<7784))
assert(r.trace==='0e40f896cf5460d2a442ea8d17d322fcf46c48d8e2473d47db0440615d9dc877')
assert.equal(arc.edge,'m02.north-ring.feeder.4')
assert(arc.rims.length===2&&arc.rims.every(q=>q[3]===2.36&&q[4]===.064&&q[5]===.1))
assert(r.stats.legacy===6&&r.guards.every(Boolean)&&r.vertices===91612&&r.bones===65)
const g=r.stats.guard
assert(g.bufferCount===2&&g.vehicles===5&&g.lifts===2&&g.fallbacks===0)
const e=Object.fromEntries(r.events.map(x=>[x.name,x]))
const seat=arc.seat
assert(e.station.station==='m02.silver-foothills.foot')
assert(e['refuse-moving'].v>0&&e['refuse-moving'].phase==='ride')
for(const name of ['refused-near','refused-foothills','refused-wet','refuse-adjacent']){
 const q=e[name];assert(!q.station&&q.arm==='brake'&&!q.collider&&q.v===0&&q.phase==='ride')
}
const s=e['parked-north'].s
near(s,81.00395234690369,1e-10)
assert(r.events.filter(q=>q.n>=2209&&q.n<=2708).every(q=>q.s===s&&q.v===0&&!q.block))
assert(e['board-end'].phase==='ride'&&e.departed.v<-.1&&e['refuse-adjacent'].s<80.76)
assert(e.returned.miss<.18&&e.returned.canBoard==='true'&&!e.returned.station)
assert(r.recovery.length===3&&r.recovery.every(q=>q.layer==='L0'&&q.region==='windstars.base.site.mirror'&&q.deviation<.045))
assert.equal(f.length,172)
const result={}
for(const [name,n,rev,first] of [['withdraw',48,2,2246],['exit',62,3,2299],['board',62,4,2647]]){
 const rows=f.filter(q=>q[0]===name)
 assert.equal(rows.length,n)
 const end=name==='board'?r.back:r.landing
 let previous=name==='board'?r.back:seat,prevRoot=null,min=10,max=0,root=0
 for(let j=1;j<=n;j++){
   const [_,step,frame,phase,revision,busy,cap,foot,...numbers]=rows[j-1]
   const [x,y,z,delta,rx,ry,rz,pelvis,left,right,lowest,over,gap,inside,side]=numbers.map(Number)
   assert(+step===first+j-1&&+frame===j&&+revision===rev&&+foot===1)
   const land=name==='exit'&&j===n
   assert.equal(phase,land?'walk':j===n?'ride':name==='board'?'board':'exit')
   assert(+busy===+!land&&+cap===+land)
   const i=name==='board'?62-j:name==='withdraw'?Math.min(j,48-j):j
   const t=Math.max(0,Math.min(1,(i-16)/36)),p=[x,y,z]
   const predicted=seat.map((v,k)=>v+(end[k]-v)*t+(k===1?1.60*t*(1-t):0))
   near(dist(p,predicted),0)
   near(dist(previous,p),delta,3e-7)
   assert(delta<.13&&inside===0&&side===0&&gap>0)
   assert(Number.isNaN(over)||over>1.042)
   const now=[rx,ry,rz]
   if(prevRoot)root=Math.max(root,dist(prevRoot,now))
   prevRoot=now;previous=p
   min=Math.min(min,gap);max=Math.max(max,delta)
 }
 near(r.poseCheck[name].minVertexGap,min);near(r.poseCheck[name].maxStep,max);near(r.poseCheck[name].maxRootStep,root)
 result[name]={min,max,root}
}
assert.equal(w.length,286)
let p=r.landing
for(const [j,[step,x,y,z,d,ground,cap,busy,board,air]] of w.entries()){
 assert(step===2361+j&&ground&&cap&&!busy&&!air)
 assert(dist(p,[x,y,z])<.1)
 p=[x,y,z];near(dist(p,r.landing),d)
}
near(dist(p,r.back),0)
near(r.far,w.find(q=>q[0]===2502)[4])
assert(r.far>2.94&&w.find(q=>q[0]===2502)[8]===0&&w.at(-1)[8]===1)
const c=json('cold.json')
assert(c.stats.source===on.source&&c.stats.web===on.web&&c.stats.legacy===6&&c.stats.solves===c.stats.ticks&&c.stats.saves===0)
assert(c.site===r.recovery[2].region&&c.layer==='L0'&&!c.active&&c.stockAt===c.origin)
near(c.distance,dist(c.initial,r.back))
assert(c.distance<.045&&c.walk>.2)
// Independent bar distances on the actual archived paths, including the return from a different foot point.
const gapToRim=(u,v,rim)=>{
 const ax=(rim[0]-arc.rail[0])/.58,az=(rim[2]-arc.rail[2])/.58
 near(Math.hypot(ax,az),1)
 const at=t=>{
   const [x,y,z]=u.map((n,k)=>n+(v[k]-n)*t-rim[k])
   const length=Math.max(0,Math.abs(x*az-z*ax)-rim[3]/2)
   const lateral=Math.max(0,Math.abs(x*ax+z*az)-rim[5]/2)
   const vertical=Math.max(0,Math.abs(y+.897)-.545-rim[4]/2)
   return Math.hypot(length,lateral,vertical)-.287
 }
 let lo=0,hi=1
 for(let i=0;i<75;i++){
   const a=(lo*2+hi)/3,b=(lo+hi*2)/3
   if(at(a)<at(b))hi=b;else lo=a
 }
 return Math.min(at(0),at(lo),at(1))
}
for(const action of Object.keys(result)){
 let prev=action==='board'?r.back:seat,min=Infinity
 for(const q of f.filter(q=>q[0]===action)){
    const v=q.slice(8,11).map(Number)
    min=Math.min(min,...arc.rims.map(rail=>gapToRim(prev,v,rail)))
    prev=v
 }
 assert(min>=.010)
 result[action].continuousBarGap=min
}
console.log(JSON.stringify({status:'PASS',source:on.source,web:on.web,steps:r.steps,walking:w.length,poses:f.length,far:r.far,miss:e.returned.miss,result},null,2))
