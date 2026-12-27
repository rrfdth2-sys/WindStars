// Cross-check real browser samples against the pinned native dispatch step by step.
// These traces are captured at different frequencies, so compare by vehicle tick.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
const local=f=>new URL(f,import.meta.url)
const fromWeb=f=>process.argv[2]?resolve(process.argv[2],f):local(f)
const json=f=>JSON.parse(read(f))
const sha=b=>createHash('sha256').update(b).digest('hex')
const base=json(local('before.json')),n=json(local('native.json')),b=json(local('build.json'))
const w=json(fromWeb('web.json')),raw=read(fromWeb('web.tsv'),'utf8')
const fail=json(local('web-first.json'))
assert(fail.status==='HOLD'&&fail.stop.phase==='board'&&fail.stop.revision===1)
assert.equal(w.status,'PASS')
assert.equal(w.trace,sha(raw))
assert(w.fresh&&w.environment.offline&&w.environment.coarse&&w.environment.noPublic)
assert(w.environment.authority==='native-services-only'&&w.environment.closed==='m02.ridge-link.run.end')
assert.equal(w.checkpoint,n.checkpoint)
assert.equal(w.source,b.source)
assert.equal(w.launcher,b.launcher)
assert.equal(w.web,b.web)
assert.deepEqual(w.errors,[])
assert.equal(w.legacyPreserved,6)
assert.deepEqual(w.events.map(e=>e.name),['ready','depart','approach','arrive','seated','alighted'])
assert(w.events.every(q=>q.good&&q.owner===n.owner&&!q.block))
for(const key of ['call','board','exit']){
 const t=w.touches.filter(e=>e[2]===key)
 assert.deepEqual(t.map(e=>e[1]),['pointerdown','pointerup','click'])
 assert(t.every(e=>e[3])&&t[0][4]==='touch'&&t[1][4]==='touch')
 const {x,y,width,height}=w.boxes[key]
 assert(x>=0&&y>=0&&width>=44&&height>=44&&x+width<=w.viewport.width&&y+height<=w.viewport.height)
}
const [start,depart,approach,arrive,on,off]=w.events
assert(start.stock[1]===n.origin&&start.call&&!start.board&&start.foot&&start.capsule)
assert(depart.mode==='AUTO'&&depart.target===base.id&&approach.stock[1]>74&&approach.stock[2]>0)
assert(arrive.station===n.id&&arrive.stock[1]===n.end&&arrive.stock[2]===0&&arrive.board)
assert(on.phase==='ride'&&on.exit&&on.busy&&!on.capsule)
assert(off.revision===2&&off.foot&&off.capsule&&!off.busy&&off.phase==='walk'&&off.board)
const head=read(local('motion-1.tsv'),'utf8').split('\n')[0]+'\n'
const data=head+[1,2,3].map(i=>read(local('motion-'+i+'.tsv'),'utf8').slice(head.length)).join('')
assert.equal(sha(data),n.trace)
const table=s=>s.trimEnd().split('\n').slice(1).map(r=>r.split('\t'))
const train=table(data),frames=table(raw)
let positionError=0,prev=null,count=0,moving=0,total=0,first=null
const click=w.touches.find(e=>e[2]==='call'&&e[1]==='click')[0]
for(const [i,f] of frames.entries()){
 const [frame,step,fixed,solves,s,v,legs,tick,travel,x,y,z]=f.map(Number)
 const [phase,bits]=f.slice(12)
 assert.equal(fixed,solves)
 assert(fixed>=0&&bits.length===6)
 total+=fixed
 if(prev){
  assert.equal(frame,prev.frame+1)
  assert.equal(step,prev.step+fixed)
  assert(s>=prev.s&&s-prev.s<=fixed*3.1/60+1e-8)
 }
 if(step>click&&step<click+n.steps){
  assert.equal(step-click,tick)
  assert.equal(bits,'000011')
  assert.equal(phase,'walk')
  if(v>0)moving++
 }
 if(tick>=1&&tick<=n.steps){
  const row=train[tick-1].map(Number)
  assert.deepEqual([s,v,legs,travel],[row[1],row[2],row[4],row[3]])
  const d=Math.hypot(x-row[5],y-row[6],z-row[7])
  assert(d<.000009)
  positionError=Math.max(positionError,d)
  count++
 }
 if(bits[1]==='1'&&!first)first={frame,step,tick,s,v}
 prev={frame,step,s}
}
assert(count>=300&&moving>=300)
assert(first.tick===n.steps&&first.v===0&&first.step>=click+n.steps)
assert.equal(w.frames,frames.length)
assert.equal(total,w.steps)
assert.equal(total,w.solves)
assert.equal(w.peak,3.1)
console.log(JSON.stringify({status:'PASS',frames:w.frames,fixed:total,clickStep:click,firstBoard:first,
 compared:count,moving,positionError,legacy:w.legacyPreserved,touchEvents:w.touches.length},null,2))
