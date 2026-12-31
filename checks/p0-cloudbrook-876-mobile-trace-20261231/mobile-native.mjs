// Run the actual compiled boot, input, fixed steps, terrain and scene updates. No display/GPU estimate.
import {readFileSync as read,readdirSync,lstatSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import {verify} from './check-report.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {loadavg} from 'node:os'
import {PerformanceObserver} from 'node:perf_hooks'
const [root,addon,output]=process.argv.slice(2).map(v=>resolve(v))
const cpu=()=>{const u=process.threadCpuUsage();return u.user+u.system},us=()=>performance.now()*1000
const hash=x=>createHash('sha256').update(x).digest('hex'),dig=x=>hash(JSON.stringify(x))
const m=JSON.parse(read(join(root,'trace-build.json')))
const web=join(root,'web')
const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
 const f=join(web,name)
 assert(!lstatSync(f).isSymbolicLink())
 if(!lstatSync(f).isFile())return []
 const buf=read(f)
 return [{name,bytes:buf.length,sha256:hash(buf)}]
})
assert.equal(m.observed,dig(files));assert.equal(files.length,101)
const entry=files.filter(x=>x.name.startsWith('assets/index-')&&x.name.endsWith('.js'))
assert.equal(entry.length,1)

assert.equal(m.mode,'native')
assert.equal(m.source,'9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3')
assert.equal(m.raw,'df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e')
const prev=pathToFileURL(resolve(process.argv[5]))
const raw=read(prev,'utf8')
assert.equal(hash(raw),'c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086')
const old='windstars.content.1.mirror-perf-127k',db='windstars.content.1.cloudbrook876-trace1'
assert.equal(raw.split(old).length,2)
const hostFile=join(addon,'isolated-host.mjs')
writeFileSync(hostFile,raw.replace(old,db),{flag:'wx'})
const {host}=await import(pathToFileURL(hostFile)),env=host(root)
const prefix='windstars.cloudbrook876.trace1.',mem=globalThis.localStorage,reads=[],writes=[]
const keep=['windstars.mirror-perf.127k.m02-unified-yard.park.v1','windstars.mirror-perf.127k.windstars.save.2','windstars.save.2','windstars.u01-g-copy-v2.wayfinding.1']
for(const k of keep)mem.db.set(k,'isolated-sentinel')
for(const k of ['getItem','setItem','removeItem']){
 const fn=mem[k].bind(mem)
 mem[k]=function(key,...args){
  ;(k==='getItem'?reads:writes).push(key)
  return fn(key,...args)
 }
}
const originalFetch=globalThis.fetch
let probes=0
globalThis.fetch=async(req,opts)=>{
 const url=new URL(typeof req==='string'?req:req.url??req,location.href)
 if(url.href==='https://appassets.androidplatform.net/__windstars_installed_build.json'){
  probes++
  return new Response(JSON.stringify({versionName:'876.CloudBrook.Trace.1',versionCode:1}),{status:200,headers:{'Content-Type':'application/json'}})
 }
 return originalFetch(req,opts)
}
const tick=()=>new Promise(setImmediate),size=b=>Buffer.byteLength(b)
async function run(){
 await import(pathToFileURL(join(web,entry[0].name)).href)
 await globalThis.__boot
 let ts=__snap().last
 env.raf(ts)
 for(let i=0;i<300&&document.body.dataset.ready!=='1';i++){await tick();if(globalThis.failBoot)throw globalThis.failBoot}
 assert.equal(document.body.dataset.ready,'1')
 const {game,canvas,rail,phys}=__snap(),sealed=()=>canvas.__p0SealedRead(),guard=()=>canvas.__p0Guard53()
 const d=globalThis.__wsF,rawBox=env.id('ws-full-perf-raw'),hi=env.id('quality'),adaptive=env.id('adaptive')
 assert(d&&d.armLanding&&rawBox&&!d.running)
 assert.equal(__snap().step,1/60)
 env.id('ws-full-perf-run').click()
 assert(!d.running,'host events cannot pretend to be trusted touch')
 env.id('settings').click()
 const initial={quality:__snap().quality,scale:__snap().resolution,adaptive:adaptive.checked}
 assert(initial.quality===2&&initial.scale===1&&!initial.adaptive)
 env.id('close').click()
 console.log('ready',initial,env.errors)
 ts=__snap().last
 const samples=[],sealedSteps=[]
 const snap=()=>{
  const a=sealed(),g=guard(),q=__snap(),s=canvas.__p0SolverRead()
  assert(q.quality===2&&q.resolution===1&&!adaptive.checked)
  assert(a.buffers.length===2&&a.buffers.every(Boolean)&&!a.fallback&&g.vehicles===5&&g.lifts===2&&!s.bypass)
  return [a.steps,a.queries,a.active,phys.world.colliders.len(),...game.p.toArray(),+phys.grounded,+rail.busy(),+rail.mounted()]
 }
 const relay=async(open=false)=>{
  const n=sealed().steps
  env.raf(ts=Math.ceil(ts)+100)
  if(globalThis.failBoot)throw globalThis.failBoot
  assert.equal(sealed().steps-n,open?0:6)
  sealedSteps.push(snap());await tick()
 }
 async function report(kind){
  assert(d.running)
  for(let i=0;i<280&&d.running;i++)await relay()
  assert(!d.running,'no auto stop')
  for(let i=0;i<400&&!rawBox.value;i++)await new Promise(r=>setTimeout(r,5))
  const txt=rawBox.value,jr=JSON.parse(txt),v=verify(jr)
  assert.equal(jr.reason,kind);assert(v.completeWindow&&v.review.length===0)
  assert.equal(jr.recorder,'C876-A01')
  assert(jr.frames.every(f=>f.quality===2&&!f.adaptive&&f.resolutionScale===1))
  const events=canvas.__p0Frames55(0),aligned=[]
  for(const f of jr.frames){
   const q=events.find(e=>e.ownerSteps===f.ownerSteps);assert(q)
   for(const [k,v] of Object.entries({fixed:'fixed',solver:'solverMs',steps:'steps',draw:'draws',tri:'triangles',
     colliders:'colliders',queryStepCalls:'stepRefreshes',queryOtherCalls:'otherRefreshes',active:'active',reads:'queryCount',
     render:'renderMs',sim:'simMs',solverCalls:'solverCalls',rapier:'worldStepMs',readMs:'queryMs'}))assert(Math.abs(q[k]-f[v])<.002,k)
   assert(f.railCalls===f.fixed&&f.planCalls===f.fixed&&f.meterComplete&&f.buffersOk&&!f.guardFallback)
   aligned.push([f.i,q.serial,q.ownerSteps])
  }
  if(kind==='travel'){
   assert.equal(jr.jumps.length,1);assert.equal(jr.frames[0].afterTravel,0)
   assert.equal(jr.frames[0].layer,'L-1')
   assert(jr.jumps[0].appliedMs<=jr.frames[0].beginMs+.002)
  }else assert.equal(jr.jumps.length,0)
  writeFileSync(join(addon,kind+'.json'),txt,{flag:'wx'})
  const data={kind,bytes:size(txt),sha:hash(txt),frames:v.callbacks,elapsed:v.elapsedMs,fixed:v.fixed,simulated:v.simulatedSeconds,aligned,
   counters:['fixed','solver','steps','draw','tri','colliders','queryStepCalls','queryOtherCalls','active','reads','render','sim','solverCalls','rapier','readMs'],
   firstAfterTravel:jr.frames[0].afterTravel,landings:jr.jumps.length,layer:jr.frames[0].layer,ownerSteps:jr.frames.at(-1).ownerSteps,complete:v.completeWindow}
  samples.push(data);console.log(kind,v.elapsedMs,v.callbacks,v.fixed,aligned.length,size(txt));return data
 }
 for(let i=0;i<8;i++){await relay();assert(!d.running&&!d.row&&!rawBox.value)}
 const start=snap()
 // QA-only access to the same recorder methods. No synthetic trusted event or game-state write.
 d.start('manual');await report('manual')
 const before=snap()
 assert(phys.grounded&&!rail.busy()&&!rail.mounted())
 d.armLanding();assert(!d.running)
 env.id('map').click()
 await relay(true)
 assert(document.querySelector('dialog').open&&!d.running)
 const tab=env.id('layerNav').children.find(v=>v.dataset.layer==='L-1')
 tab.click();env.id('wayFast').click()
 const dest=env.id('windstars.base.strata.crystal')
 assert(dest&&dest.isConnected&&!dest.disabled&&!d.running)
 dest.click();assert(!document.querySelector('dialog').open&&game.p.y<0&&d.running)
 const warp=snap();await report('travel')
 const end=snap();assert(phys.grounded&&!rail.busy()&&!rail.mounted())
 assert(keep.every(k=>mem.db.get(k)==='isolated-sentinel'))
 const unknown=[...reads,...writes].filter(k=>!k.startsWith(prefix))
 if(unknown.length)console.log('out-of-namespace key types',new Set(unknown))
 assert.equal(unknown.length,0)
 assert(!env.errors.length&&probes===1)
 const receipt={scope:'Node CPU-only controlled rAF timestamps and real elapsed auto-stop. No raster, Android UI or FPS.',
  source:m.source,host:hash(raw),manifest:m.observed,initial,assetSet:dig([...env.loaded].sort()),probes,
  untouched:keep.length,storage:{reads:reads.length,writes:writes.length,oldAccess:unknown.length,db},
  samples,driverColumns:'steps,queries,active,colliders,x,y,z,grounded,busy,mounted',start,before,warp,end,states:dig(sealedSteps)}
 writeFileSync(output,JSON.stringify(receipt,null,1)+'\n',{flag:'wx'})
}
run().then(()=>process.exit(0),e=>{console.error(String(e.stack??e).split('\n').map(x=>x.slice(0,185)).slice(0,10).join('\n'));process.exit(1)})
