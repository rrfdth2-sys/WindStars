import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const folder=process.argv[2],read=n=>readFileSync(join(folder,n),'utf8')
const jsonl=s=>s.trimEnd().split('\n').map(x=>JSON.parse(x)),sha=s=>createHash('sha256').update(s).digest('hex')
const r=JSON.parse(read("complete.local.json")),pins=JSON.parse(read("pins.json")),marks=jsonl(read("milestones.local.jsonl"))
assert.equal(read('partial.local.json'),read('complete.local.json'))
assert.deepEqual(marks,r.events)
const files=readdirSync(folder).filter(x=>/^steps-[0-9]+\.local\.jsonl$/.test(x)).sort()
const raw=files.map((f,i)=>{assert.equal(f,'steps-'+String(i+1).padStart(3,'0')+'.local.jsonl');return read(f)}).join('')
const rows=jsonl(raw),w=rows.filter(x=>x.label),ct=(a,f)=>a.filter(f).length,compact=x=>Math.round(x*1e6)/1e6
const evt=n=>marks.find(x=>x.s===n),end=evt('ordinary-reload').tick
assert.equal(r.state,"PASS_"+pins.test.toUpperCase())
assert.equal(r.caseName,pins.test)
assert.equal(pins.source,r.source)
assert.equal(pins.web,r.inputs.manifest)
assert.equal(pins.proof,r.test)
assert.equal(sha(read('yard.mjs')+read('host.ts')),r.test)
for(const [k,n] of Object.entries({driver:'yard.mjs',host:'host.ts',fixture:'input.json'}))assert.equal(sha(read(n)),pins[k])
assert.equal(files.length,r.reads.parts)
assert.equal(sha(raw),r.reads.rawHash)
assert.equal(rows.length,r.ticks)
assert.equal(rows.length,r.reads.checked)
assert.equal(rows.length,r.path.worldSteps)
assert.equal(sha(rows.map(x=>JSON.stringify([x.n,...x.p,x.anim,x.ground,x.climb,false])+'\n').join('')),r.path.trace)
const seals={},contactTicks={},moving=[],probe=Object.hasOwn(rows[0],'support6')
const near6=probe?{'outside-ramp':[], 'ramp-out':[]}:null
let locked=0,coachTicks=0,maxV=0,prior,full=0
for(const [i,x] of rows.entries()){
  assert(x.n===i+1&&x.steps===x.n&&x.solves===x.n)
  assert(x.vehicles===5&&x.lifts===2&&x.delta<.8&&x.enabled===!x.busy)
  assert.deepEqual(x.buffers,[true,true])
  assert.equal(Object.hasOwn(x,'support6'),probe)
  if(x.n<=end)assert(x.ground&&!x.air&&!x.wall&&!x.climb)
  if(x.active===7784)full++
  if(x.fallback){assert.equal(x.active,7784);seals[x.fallback]=(seals[x.fallback]??0)+1}
  if(x.label){
    assert(x.computed&&x.enabled&&x.limit===.32&&x.snap===.31)
    assert(x.hits.every(h=>h[4]&&!h[5]))
    for(const name of new Set(x.hits.map(h=>h[0]))){const d=contactTicks[x.label]??={};d[name]=(d[name]??0)+1}
  }
  const c=x.coach
  if(c){
    coachTicks++
    assert(c.same&&c.receiver&&c.shaft===null&&!c.donor)
    if(c.door)assert(c.fixed&&c.phase==='docked'&&!c.v)
    if(c.v>0)assert(!c.fixed&&!c.door)
    if(c.seat!=='walk')assert.equal(c.queue,0)
    if(['outbound','east','inbound'].includes(c.phase)){locked++;assert(c.lock&&!x.enabled&&c.seat==='seated'&&!c.door&&!c.fixed)}
    if(prior)assert(c.s>=prior.s&&c.s-prior.s<.041)
    maxV=Math.max(maxV,c.v)
    prior=c
  }
  if(x.support6){
    const {gap,normalY,normalDot,topLocal:[a,b,z],half:[hx,hy,hz],offset,enabled,capsuleDelta:[dx,dy,dz]}=x.support6
    assert(x.ground&&x.computed&&x.enabled&&enabled&&Math.abs(offset-.012)<.00001)
    assert(Math.hypot(dx,dy-.86,dz)<.0001)
    const face=Math.abs(b-hy)<.0001&&Math.abs(a)<hx-.0001&&Math.abs(z)<hz-.0001&&normalDot>.999&&normalY>.94
    const skin=face&&Math.abs(gap-offset)<=.002
    near6[x.label].push({n:x.n,gap:compact(gap),normalY:compact(normalY),normalDot:compact(normalDot),edgeMargin:compact(hx-Math.abs(a)),face,skin})
  }
}
assert.deepEqual(contactTicks,r.reads.contactTicks)
assert.equal(locked,r.trips.lockedTicks)
assert.equal(full,r.reads.fullTicks)
assert.equal(r.contacts.length,0)
assert.equal(r.candidateKeys.length,2)
assert(marks.filter(x=>x.tick>0).every(x=>x.protectedKeys===8&&x.grounded&&x.p0.steps===x.tick))
assert.deepEqual([...new Set(w.map(x=>x.label))],r.walk.sections.map(s=>s.label))
const sections=r.walk.sections.map(s=>{
  const a=w.filter(x=>x.label===s.label)
  assert.equal(a.length,s.ticks)
  assert.equal(a.at(-1).n-a[0].n+1,a.length)
  assert.equal(s.air+s.climb+s.wall,0)
  return {...s,first:a[0].n,last:a.at(-1).n}
})
assert.equal(r.walk.assist+r.walk.wall+r.walk.air+r.walk.climb,0)
assert(r.walk.firstFailure===null&&r.reads.legacy===8)
assert.equal(r.path.airTicks,ct(rows,x=>!x.ground&&!x.busy))
assert(rows.at(-1).ground&&rows.at(-1).enabled&&!rows.at(-1).air)
const normalize=a=>a.map(({support6,...x})=>JSON.stringify(x)+'\n').join('')
const prefix=t=>sha(normalize(rows.slice(0,t)))
const out={
  status:r.state,scope:'Native only. No production browser finish, frame-rate measurement, rendering, public route or real save.',pins,
  inputs:r.inputs,main:r.main,syntheticKeys:r.legacyInput,candidateWrites:r.candidateKeys,legacy:r.reads.legacy,
  audit:{steps:rows.length,solves:r.path.worldSteps,parts:files.length,raw:sha(raw),normalized:prefix(rows.length),ingress:prefix(evt('choose').tick),seated:prefix(evt('seated').tick),interlock:prefix(evt('plate-clear').tick),marks:sha(read("milestones.local.jsonl")),complete:sha(read("complete.local.json"))},
  tour:r.tour,station:{owners:r.bootstrap.owners,restored:r.bootstrap.restored,authority:r.bootstrap.authority,publicRoute:r.bootstrap.publicRoute},
  walk:{ticks:w.length,ground:ct(w,x=>x.ground),computed:ct(w,x=>x.computed),air:r.walk.air,climb:r.walk.climb,wall:r.walk.wall,assist:r.walk.assist,autostep:w[0].limit,snap:w[0].snap,sections,contactTicks,terminal:r.walk.tread,tread:r.reads.tread,near6},
  integrity:{vehicles:5,lifts:2,bothBuffers:rows.length,coachTicks,locked,maxV,active:[Math.min(...rows.map(x=>x.active)),Math.max(...rows.map(x=>x.active))],full,fallbacks:seals,guardFallbacks:rows.at(-1).guardFallbacks,firstFallback:r.reads.firstFallback,guardReasons:r.reads.guardReasons,lastFullIndexes:rows.at(-1).fullIndexes},
  events:marks.map(({position,p0,...x})=>x),clicks:r.reads.clicks,trips:r.trips,path:r.path,
  finish:{...r.reads.lastGround,panelHidden:r.reads.lastGround.panel,panel:undefined,preJumpAir:ct(rows,x=>x.n<=end&&!x.ground),postJumpAir:ct(rows,x=>x.n>end&&!x.ground),finalEnabled:rows.at(-1).enabled,finalGround:rows.at(-1).ground}
}
console.log(JSON.stringify(out,null,2))
