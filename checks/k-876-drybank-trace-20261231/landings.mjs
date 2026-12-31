// Two short stop-button windows, not device or FPS evidence. Exercise the QA-only CPU entry.
import {readFileSync as read,writeFileSync as write,readdirSync,lstatSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [stage,out,work]=process.argv.slice(2).map(s=>resolve(s))
const sha=x=>createHash('sha256').update(x).digest('hex'),dig=x=>sha(JSON.stringify(x))
const target=join(stage,'diagnostic/native'),dir=join(target,'web'),src=join(stage,'trace')
const meta=JSON.parse(read(join(target,'trace-build.json')))
assert.equal(meta.source,'34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145')
assert.equal(meta.raw,'574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee')
assert.equal(meta.observed,'d38aa694b07507aa382842a9935fc1c1e98b20632e58d101b7008814e8cfad76')
assert.equal(meta.mode,'native')
const files=readdirSync(dir,{recursive:true}).sort().flatMap(name=>{
 const p=join(dir,name),st=lstatSync(p)
 assert(!st.isSymbolicLink())
 if(!st.isFile())return []
 return [{name,bytes:st.size,sha256:sha(read(p))}]
})
assert.equal(dig(files),meta.observed);assert.equal(files.length,101)
const entry=files.filter(k=>/^assets\/index-.*\.js$/.test(k.name));assert.equal(entry.length,1)
const {verify}=await import(pathToFileURL(join(src,'kit/check-report.mjs')))
const baseline=read(join(src,'qa/env.mjs'),'utf8')
assert.equal(sha(baseline),'c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086')
const oldDb='windstars.content.1.mirror-perf-127k',db='windstars.content.1.drybank876-trace1'
assert.equal(baseline.split(oldDb).length,2)
const adapter=join(work,'isolated-host.mjs')
write(adapter,baseline.replace(oldDb,db),{flag:'wx'})
const {host}=await import(pathToFileURL(adapter)),env=host(target)
const prefix='windstars.drybank876.trace1.',mem=globalThis.localStorage,access=[],dbOpen=[]
assert.equal(mem.length,0)
const primary='windstars.u01-g-m02-unified-copy-v2.windstars.save.2'
const compatibility='windstars.u01-g-m02-unified-copy-v2.wind-stars-v1'
const keep=['windstars.save.2','wind-stars-v1','windstars.u01-g-copy-v2.wayfinding.1',
 ...['windstars.mirror-perf.127k.','windstars.cloudbrook876.trace1.'].flatMap(p=>[primary,compatibility,'windstars.save.2','m02-unified-yard.park.v1','windstars.u01-g-copy-v2.wayfinding.1'].map(k=>p+k))]
assert.equal(new Set(keep).size,keep.length)
// Sentinels in a new in-memory adapter only. No game data or save document supplied.
for(const k of keep)mem.db.set(k,'old-key-sentinel-'+sha(k))
for(const k of ['getItem','setItem','removeItem']){
 const f=mem[k].bind(mem)
 mem[k]=function(key,...rest){access.push([k,sha(key),key.startsWith(prefix)]);return f(key,...rest)}
}
const open=indexedDB.open.bind(indexedDB)
indexedDB.open=(name,v)=>{dbOpen.push([name,v]);return open(name,v)}
const realFetch=globalThis.fetch
let probes=0
globalThis.fetch=async(req,opts)=>{
 const url=new URL(typeof req==='string'?req:req.url??req,location.href)
 if(url.href==='https://appassets.androidplatform.net/__windstars_installed_build.json'){
  probes++
  return new Response(JSON.stringify({versionName:'876.DryBank.Trace.1',versionCode:1}),{status:200,headers:{'Content-Type':'application/json'}})
 }
 return realFetch(req,opts)
}
const pointData=()=>{
 const slot=mem.db.get(prefix+primary),mirror=mem.db.get(prefix+compatibility)
 const storage={slot:slot?sha(slot):null,backup:mirror?sha(mirror):null}
 if(slot){
  const q=JSON.parse(slot)
  Object.assign(storage,{level:q.position?.layer,prefs:dig(q.prefs),progress:dig(['stars','visits','quests','items','enabled','unlocked'].map(k=>q[k]))})
 }
 return storage
}
const save=(k,v)=>write(join(out,k+'.json'),JSON.stringify(v,null,1)+'\n',{flag:'wx'})
const rows=[],actions=[],diagnostics=[]
const tick=()=>new Promise(setImmediate)
async function play(){
 await import(pathToFileURL(join(dir,entry[0].name)))
 await globalThis.__boot
 let ts=__snap().last
 env.raf(ts)
 for(let i=0;i<300&&document.body.dataset.ready!=='1';i++){await tick();if(globalThis.failBoot)throw globalThis.failBoot}
 assert.equal(document.body.dataset.ready,'1')
 const {game,canvas,rail,phys}=__snap(),sealed=()=>canvas.__p0SealedRead(),guard=()=>canvas.__p0Guard53()
 const d=globalThis.__wsF,raw=env.id('ws-full-perf-raw'),adapt=env.id('adaptive')
 const run=env.id('ws-full-perf-run'),gpu=env.id('ws-frame-gpu'),land=env.id('ws-frame-land')
 const state=()=>{
  const a=sealed(),g=guard(),q=__snap(),s=canvas.__p0SolverRead()
  assert(q.quality===2&&q.resolution===1&&!adapt.checked&&q.step===1/60)
  assert(a.buffers.length===2&&a.buffers.every(Boolean)&&!a.fallback&&g.vehicles===5&&g.lifts===2&&!s.bypass)
  assert(!rail.busy()&&!rail.mounted())
  return {step:a.steps,restored:s.restored,solver:s.steps,queries:a.queries,active:a.active,total:a.total,colliders:phys.world.colliders.len(),p:game.p.toArray(),
   ground:phys.grounded,air:game.air,hp:game.health,cap:phys.capsule.isEnabled(),buffers:a.buffers,vehicles:g.vehicles,lifts:g.lifts,
   record:d.running,gpuLabel:gpu.textContent,dialog:document.querySelector('dialog').open}
 }
 const relay=async(label,menu=false)=>{
  const n=sealed().steps
  env.raf(ts=Math.ceil(ts)+100)
  if(globalThis.failBoot)throw globalThis.failBoot
  assert.equal(sealed().steps-n,menu?0:6)
  const after=state()
  rows.push({label,...after});await tick()
  return after
 }
 const mark=(name,extra={})=>{
  const q={name,...state(),...extra}
  console.log(name,q.step,q.p.map(x=>Number(x.toFixed(4))),q.ground,q.record)
  actions.push(q)
  return q
 }
 assert(d&&d.armLanding&&d.finish&&raw&&!d.running&&!d.row&&!raw.value)
 assert(gpu.textContent.includes('关')&&land.textContent==='记录落地')
 run.click();land.click()
 assert(!d.running&&land.textContent==='记录落地','synthetic UI taps must be ignored')
 env.id('settings').click()
 const settings={quality:__snap().quality,scale:__snap().resolution,adaptive:adapt.checked}
 env.id('close').click()
 ts=__snap().last
 for(let i=0;i<5;i++){await relay('idle');assert(!d.running&&!d.row&&!raw.value)}
 const spawn=mark('spawn',{save:pointData()})
 assert(spawn.ground&&!spawn.air&&Math.hypot(spawn.p[0],spawn.p[2]-115)<.1)
 const fields={fixed:'fixed',solver:'solverMs',steps:'steps',draw:'draws',tri:'triangles',colliders:'colliders',queryStepCalls:'stepRefreshes',
  queryOtherCalls:'otherRefreshes',active:'active',reads:'queryCount',render:'renderMs',sim:'simMs',solverCalls:'solverCalls',rapier:'worldStepMs',readMs:'queryMs'}
 for(const [slug,want,count]of [['night-recess',[-78.142136,-25.9879,-192.142136],23],['east-channel',[-82.74025,-25.9879,-161.1418],7]]){
  // Use only the QA entry to arm and finish recording. Destination and travel are original menu actions.
  const before=state()
  assert(before.ground&&!before.record&&before.cap)
  d.armLanding()
  assert(!d.running&&land.textContent==='取消等待')
  env.id('map').click();await relay('map',true)
  assert(document.querySelector('dialog').open&&!d.running)
  const nav=env.id('layerNav').children.filter(k=>k.dataset.layer)
  assert.equal(nav.length,5)
  nav.find(e=>e.dataset.layer==='L-2').click()
  env.id('wayFast').click()
  const marker='windstars.base.water.'+slug,b=env.id(marker)
  assert(b&&b.isConnected&&!b.disabled&&!b.hidden&&!d.running)
  mark('choose-'+slug,{marker,layers:nav.map(t=>t.dataset.layer)})
  b.click()
  const chosen=mark('arrive-'+slug,{save:pointData()})
  assert(!chosen.dialog&&d.running&&chosen.p[1]<0&&chosen.step===before.step+1)
  const states=[]
  for(let i=0;i<count;i++){assert(d.running);states.push(await relay(slug))}
  d.finish('manual')
  assert(!d.running)
  for(let i=0;i<400&&!raw.value;i++)await new Promise(r=>setTimeout(r,5))
  const txt=raw.value,j=JSON.parse(txt)
  write(join(out,slug+'.json'),txt,{flag:'wx'})
  const review=verify(j)
  assert.equal(j.reason,'travel');assert.equal(j.status,'manual')
  assert(!review.completeWindow&&review.review.length===0)
  assert(!j.support.gpuRequested&&j.stats.validGpuFrames===0)
  assert(j.jumps.length===1&&j.frames.length===count&&j.frames[0].afterTravel===0)
  const jump=j.jumps[0]
  assert(jump.layer==='L-2'&&jump.ownerSteps===chosen.step&&jump.appliedMs<=j.frames[0].beginMs+.002)
  const rawMeter=canvas.__p0Frames55(0),matched=[]
  for(const f of j.frames){
   const m=rawMeter.find(r=>r.ownerSteps===f.ownerSteps);assert(m)
   const s=states[f.i]
   assert(f.ownerSteps===s.step&&f.totalSealed===s.total&&f.colliders===s.colliders&&f.active===s.active)
   assert(f.quality===2&&!f.adaptive&&f.resolutionScale===1&&f.layer==='L-2'&&f.fixed===6)
   assert(f.railCalls===f.fixed&&f.planCalls===f.fixed&&f.meterComplete&&f.buffersOk&&!f.guardFallback)
   assert(f.gpuMs===null&&f.gpuStatus!=='measured')
   assert(f.i===0||f.afterTravel===null)
   for(const [k,v] of Object.entries(fields))assert(Math.abs(m[k]-f[v])<.002,k)
   matched.push({i:f.i,serial:m.serial,owner:m.ownerSteps,values:Object.keys(fields).map(k=>m[k])})
  }
  const end=mark('ground-'+slug,{save:pointData()})
  assert(end.ground&&!end.air&&end.cap&&end.hp===100&&Math.hypot(...end.p.map((v,i)=>v-want[i]))<.15)
  assert(states.slice(-3).every(s=>s.ground&&!s.air&&s.hp===100))
  diagnostics.push({slug,sha256:sha(txt),bytes:Buffer.byteLength(txt),frames:j.frames.length,fixed:review.fixed,firstOwner:j.frames[0].ownerSteps,
   lastOwner:j.frames.at(-1).ownerSteps,expected:want,actual:end.p,level:jump.layer,firstAfterTravel:j.frames[0].afterTravel,
   active:end.active,total:end.total,colliders:end.colliders,matched,complete:review.completeWindow,record:j.recorder,reason:j.reason,status:j.status})
 }
 await relay('stopped');assert(!d.row&&!d.running)
 const final=mark('done',{save:pointData()})
 assert(keep.every(k=>mem.db.get(k)==='old-key-sentinel-'+sha(k)))
 assert(access.length&&access.every(a=>a[2])&&dbOpen.length&&dbOpen.every(e=>e[0]===db&&e[1]===1))
 assert(!env.errors.length&&probes===1)
 const protectedKeys=[...mem.db.keys()].filter(k=>!keep.includes(k))
 assert(protectedKeys.every(k=>k.startsWith(prefix)))
 assert(spawn.save.slot&&spawn.save.backup&&final.save.slot&&final.save.backup)
 assert(spawn.save.prefs===final.save.prefs&&spawn.save.progress===final.save.progress&&spawn.save.backup===final.save.backup)
 const storage={sentinels:keep.length,untouched:keep.length,oldAccess:access.filter(x=>!x[2]).length,reads:access.filter(x=>x[0]==='getItem').length,
  writes:access.filter(x=>x[0]!=='getItem').length,dbOpen,allUnderPrefix:true,primary:true,legacyMirrorStable:true,progressStable:true,access}
 const result={scope:'Isolated Node host with real map and fixed physics; controlled rAF timestamps, QA arming and manual stops. No raster, WebView, Android UI or FPS.',
  source:meta.source,raw:meta.raw,native:meta.observed,environment:sha(baseline),probes,indexedDB:db,storage,settings,
  dataFields:fields,syntheticClicksIgnored:true,defaultCapture:false,defaultGpu:false,actions,diagnostics,rows,assetSet:dig([...env.loaded].sort()),errors:env.errors.length}
 save('route',result)
 console.log('VERIFIED',diagnostics.map(x=>[x.slug,x.frames,x.fixed,x.bytes]),'steps',final.step,'sentinels',keep.length)
}
play().then(()=>process.exit(0),e=>{
 try{save('partial',{rows,actions,diagnostics,access,dbOpen})}catch{}
 console.error(String(e.stack??e).split('\n').slice(0,9).map(x=>x.slice(0,195)).join('\n'));process.exit(1)
})
