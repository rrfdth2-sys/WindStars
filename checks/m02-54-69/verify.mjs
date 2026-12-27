// Independent numerical check on published measurements. Does not load any game or save data.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {disk} from './disk.mjs'
// Independent flat, tilted and ridge checks, including negative cell boundaries.
for(const [cx,cz] of [[0,0],[.62,.38],[-1.31,-2.87],[.2,.3]]){
 const flat=disk(cx,cz,()=>3)
 assert(flat.tiles>0&&flat.min===3&&flat.max===3&&flat.normalY===1)
 const h=(x,z)=>.3*x-.4*z+1.7,d=disk(cx,cz,h)
 assert(Math.abs(d.max-h(cx,cz)-.15)<1e-10&&Math.abs(d.min-h(cx,cz)+.15)<1e-10)
 assert(Math.abs(d.normalY-1/Math.sqrt(1.25))<1e-10)
}
const ridge=disk(.05,-.56,(x,z)=>Math.abs(x))
assert(Math.abs(ridge.min)<1e-10&&Math.abs(ridge.max-.35)<1e-10)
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

const native=json('native.json'),limits=json('limits.json')
assert.equal(native.source,screen.stats.source)
assert.equal(native.manifest,screen.stats.web)
assert.equal(native.ticks,native.solves)
assert.equal(native.ticks,native.traceSteps+6)
assert.equal(native.legacy,6)
assert.equal(native.otherServices,2)
const event=name=>native.events.find(q=>q.name===name)
assert(event('refuse-moving').v>0)
assert.equal(event('conflict-held').s,event('refused-near').s)
assert(event('drive-resumed').v>0&&event('drive-resumed').s>event('refused-east').s)
assert(native.events.slice(1).every(q=>q.phase==='ride'&&q.revision===1&&!q.collider))
for(const group of native.route){
 const a=event('parked-'+group.label),b=event('refused-'+group.label)
 assert(a.s===b.s&&a.v===0&&b.v===0&&a.arm==='brake'&&b.arm==='brake')
 assert(group.guard.bufferCount===2&&!group.guard.fallbacks&&group.loaded.length===9)
 assert(group.nearestSeamM>=1.70)
}
const live=native.route.flatMap(r=>r.tests)
assert(live.every(q=>q.cart&&q.carFree))
assert(live.length===28&&live.filter(q=>q.out).length===26)
const standing=live.filter(q=>q.reason==='stand-clear')
assert.equal(standing.length,14)
assert(standing.every(q=>q.standing&&q.normalY>=.84&&q.maxRise<=.09&&!q.wetOrWrongLayer&&q.rings===33))
assert(standing.every(q=>q.out[2].length&&q.back[2].length))
const rimFree=live.filter(q=>q.out&&!q.out[2].length&&!q.back[2].length)
assert.equal(rimFree.length,4)
assert(rimFree.every(q=>q.maxRise>.09))
const closest=native.closest
assert(closest.goal.exact.normalY>.84&&closest.goal.rays===33&&closest.goal.wet===0)
assert(closest.goal.clear&&!closest.goal.reason&&closest.carFree&&closest.nominalReach<=1.36)
assert(closest.stream.includes(closest.goal.id)&&closest.goal.id===closest.center)
assert(closest.corridors.length===5&&closest.corridors.every(q=>!q.failed&&q.n===16&&q.casts===32&&q.rise<=.09))
assert.deepEqual(closest.exit.rim,[2])
assert.deepEqual(closest.board.rim,[7])
assert(closest.exit.sampled>.01&&closest.exit.minimum<.01)
assert(Math.abs(closest.exit.minimum-closest.board.minimum)<.00001)
assert.equal(Math.max(...standing.map(q=>q.out[3])),closest.exit.minimum)
const gapAt=t=>{
 const i=Math.min(7,Math.floor(8*t)),a=8*t-i
 const lift=.20*((1-a)*Math.sin(i*Math.PI/8)+a*Math.sin((i+1)*Math.PI/8))
 const x=-.18*(1-t)+closest.along*t
 const h=.999*(1-t)+(closest.datum+.015)*t+.897-.545+lift
 return Math.hypot(Math.max(0,Math.abs(x)-1.18),Math.max(0,Math.abs(h-1.01)-.032),Math.max(0,Math.abs(closest.lat*t-.58)-.05))-.287
}
let minimum=Infinity
for(let j=0;j<=100000;j++)minimum=Math.min(minimum,gapAt(j/100000))
// Segment two passes the top outside corner. Project its centre line on
// that corner and check that the solution lies in the same feature.
const A=.999+.897-.545-1.042+.20*(2*Math.sin(Math.PI/8)-Math.sin(Math.PI/4))
const B=closest.datum+.015-.999+1.6*(Math.sin(Math.PI/4)-Math.sin(Math.PI/8))
const tau=(.63*closest.lat-A*B)/(closest.lat**2+B**2)
assert(tau>1/8&&tau<2/8&&tau*closest.lat>.63&&A+B*tau>0)
assert(Math.abs(-.18*(1-tau)+closest.along*tau)<1.18)
const exact=Math.hypot(A+B*tau,closest.lat*tau-.63)-.287
assert(Math.abs(exact-gapAt(tau))<1e-12&&Math.abs(exact-minimum)<1e-8)
assert(exact<.010&&closest.exit.minimum<.010&&closest.board.minimum<.010)
console.log('Lip geometry',{tau,exact,shortfall:.010-exact,reported:closest.exit.minimum,delta:closest.exit.minimum-exact})
for(const data of limits){
 const merged=[]
 const {testPlane,clearance,vertical,cases}=data
 assert(Math.abs(vertical-1.042-Math.sqrt((.287+clearance)**2-(testPlane-.63)**2))<1e-9)
 assert(cases.every(q=>q.leaves===0&&q.bounds.slopeBound<.228))
 for(const row of cases){
  const {lo,hi,bounds:{P,F,R,U,speedMin,speedMax,second}}=row
  assert(P>=speedMax/speedMin&&F>=second/speedMin**2&&R>=P*F&&U===F+R)
  if(merged.length&&Math.abs(merged.at(-1)[1]-lo)<1e-7)merged.at(-1)[1]=hi
  else merged.push([lo,hi])
 }
 assert.equal(merged.length,3)
 for(const [i,[a,b]] of merged.entries()){
  const segment=field.regions[i].segment
  assert(Math.abs(a-segment.s0-8.25)<1e-7)
  assert(Math.abs(b-segment.s1+(i===2?8.25:1.70))<1e-7)
 }
 console.log('Interval exclusion',clearance,cases.reduce((n,r)=>n+r.checks,0),merged)
}
assert.deepEqual(limits.map(r=>r.clearance),[.01,.0065])
console.log('Native HOLD',{positions:live.length,standing:standing.length,rimFree:rimFree.length,minimumAtClosest:minimum,missing:.01-minimum})

const web=json('web.json')
assert.equal(web.web,native.manifest)
assert.equal(web.status,'PASS')
assert.equal(web.android,'NOT RUN')
assert.equal(web.deviceFPS,'NOT RUN')
assert.equal(web.errors.length,0)
assert(web.fresh&&web.environment.offline&&web.environment.coarse&&web.anchorStable)
assert.deepEqual(web.cold,{quality:0,adaptive:true,flow:true})
assert.deepEqual(web.finalSettings,web.cold)
assert.deepEqual(web.constant.viewport,[844,390])
assert(web.constant.pins&&!web.constant.full&&!web.constant.fallback&&!web.constant.lost)
assert.deepEqual(web.constant.buffers,[true,true])
assert(web.constant.other.length===2&&web.constant.other.every(a=>a[2]===0&&a[3]===0))
assert.equal(web.constant.trip,'off')
const [columns,...lines]=read(new URL('frames.tsv',import.meta.url),'utf8').trimEnd().split('\n')
const keys=columns.split('\t')
const frames=lines.map(line=>{
 const row=line.split('\t')
 assert.equal(row.length,keys.length)
 return Object.fromEntries(row.map((val,i)=>[keys[i],['phase','arm'].includes(keys[i])?val:Number(val)]))
})
assert.equal(web.frames,246)
assert.equal(frames.length,web.frames)
for(const [i,q] of frames.entries()){
 assert.equal(q.serial,7+i)
 assert.equal(q.step,54+i*6)
 assert(q.fixed===6&&q.solves===q.fixed&&q.steps===q.fixed)
 assert.equal(q.phase,i<12?'walk':i<17?'board':'ride')
 assert.equal(q.revision,Number(i>=12))
 assert(q.busy===q.revision&&q.collider===1-q.revision)
 assert(q.controlsExit===Number(q.phase==='ride'))
 assert(q.denied===Number((414<=q.step&&q.step<=516)||(1272<=q.step&&q.step<=1374)))
 if(i)assert(q.s>=frames[i-1].s)
}
const byStep=k=>frames.find(q=>q.step===k)
for(const row of web.events){
 const frame=byStep(row.step)
 for(const k of ['serial','s','v','phase','revision','arm','collider','busy'])assert.equal(frame[k],typeof row[k]==='boolean'?Number(row[k]):row[k]??'-')
 assert.equal(frame.denied,Number(row.text.includes('停稳再下车')))
}
assert.equal(web.inputs.length,27)
const actions=['board','forward','exit','exit','forward','brake','exit','forward','brake']
for(const [i,action] of actions.entries()){
 const input=web.inputs.slice(i*3,i*3+3)
 assert.deepEqual(input.map(a=>a[1]),['pointerdown','pointerup','click'])
 assert(input[0][0]<input[1][0]&&input[1][0]<=input[2][0])
 for(const [n,,control,trusted,pointer,x,y] of input){
  assert(byStep(n)&&trusted&&pointer==='touch'&&control===action)
  assert(x>=0&&x<844&&y>=0&&y<390)
 }
}
const exits=web.inputs.filter(a=>a[1]==='click'&&a[2]==='exit').map(a=>a[0])
assert.deepEqual(exits,[408,504,1266])
for(const n of exits){
 const q=byStep(n),next=byStep(n+6)
 assert(q.controlsExit&&next.phase==='ride'&&next.denied&&next.arm==='brake')
 if(n===408)assert(q.v>0&&next.v>0&&!q.denied)
 else assert(q.v===0&&next.v===0&&q.s===next.s&&q.arm==='brake')
}
assert(byStep(504).denied&&!byStep(1266).denied)
assert(byStep(1434).v>0&&byStep(1434).s>byStep(1272).s)
assert(frames.at(-1).v===0&&frames.at(-1).arm==='brake')
const old=web.legacy
assert(old.status==='PASS'&&old.originals===6&&old.crc32cChecked===4)
assert(old.candidateWrites===2&&old.legacyOverwrites===0&&old.deletions===0)
console.log('Web refusals verified, station-free exit HOLD',{frames:frames.length,...sums(frames,['fixed','solves']),exits,legacy:old.originals})

// Independently minimize line-to-box distance on all eight sweeps.
// Split each segment at the slab crossings, then minimize a quadratic.
function minimumByParts({L,along,h}){
 assert(Math.abs(along)<1.18&&L>0)
 const height=t=>.999*(1-t)+(h+.015)*t+.897-.545+.20*Math.sin(t*Math.PI)
 let best=Infinity
 for(let i=0;i<8;i++){
  const start=i/8,stop=(i+1)/8,low=height(start),high=height(stop)
  const dy=(high-low)*8,cy=low-dy*start
  const cut=[start,stop,...[.53/L,.63/L,(.978-cy)/dy,(1.042-cy)/dy].filter(t=>start<t&&t<stop)].sort((a,b)=>a-b)
  for(let j=1;j<cut.length;j++){
   const a=cut[j-1],b=cut[j],m=(a+b)/2
   const point=(t,d,c,l,r)=>d*t+c<l?[d,c-l]:d*t+c>r?[d,c-r]:[0,0]
   const [sy,iy]=point(m,dy,cy,.978,1.042),[sz,iz]=point(m,L,0,.53,.63)
   const t=Math.min(b,Math.max(a,-(sy*iy+sz*iz)/(sy*sy+sz*sz||1)))
   best=Math.min(best,Math.hypot(sy*t+iy,sz*t+iz)-.287)
  }
 }
 return best
}
assert(Math.abs(minimumByParts({L:closest.lat,along:closest.along,h:closest.datum})-exact)<1e-11)
const {samples,summary:[tight]}=json('tight.json')
assert.equal(tight.clearance,.00632)
assert.deepEqual(tight.cases.map(r=>[r.lo,r.hi,r.bounds]),limits[0].cases.map(r=>[r.lo,r.hi,r.bounds]))
assert(tight.cases.every(r=>!r.leaves&&!r.first.length))
assert.equal(tight.cases.reduce((s,r)=>s+r.checks,0),2030083)
assert.equal(samples[0].s,closest.s)
assert(Math.abs(samples.at(-1).s-native.route[1].s-native.route[1].nearestSeamM+1.70)<1e-9)
for(const r of samples){
 assert(Math.abs(Math.hypot(r.L-2.02,r.h-.5,r.along)-r.reach)<1e-9&&r.reach<=1.36)
 assert(Math.abs(r.y-r.rail[1]-r.h)<1e-9)
 assert(Math.abs(Math.hypot(r.x-r.rail[0],r.z-r.rail[2])-Math.hypot(r.L,r.along))<1e-9)
 assert(r.footprint.normalY>=.84&&Math.max(r.y-r.footprint.min,r.footprint.max-r.y)<=.09)
 assert(Math.abs(minimumByParts(r)-r.gap)<1e-11)
 assert(r.gap<tight.clearance&&Math.abs(.01-r.gap-r.short)<1e-10)
}
const witness=Math.max(...samples.map(r=>r.gap))
assert(witness>.006305)
console.log('Static geometry only, missing clearance (mm)',{moreThan:1000*(.01-tight.clearance),atMost:1000*(.01-witness)})
