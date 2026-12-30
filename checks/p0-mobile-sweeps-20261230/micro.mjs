// A bounded binding test of the exact read loop. This is not a world/step timing.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {getHeapStatistics} from 'node:v8'
import {PerformanceObserver} from 'node:perf_hooks'
const root=resolve(process.argv[2]),lib=createRequire(join(root,'package.json')),ts=lib('typescript')
const es=join(root,'node_modules/@dimforge/rapier3d-compat/rapier.es.js')
const hash=data=>createHash('sha256').update(data).digest('hex')
assert.equal(hash(readFileSync(es)),'e0f7783dae9d3d175ec62c0cafdad84261d8c64c5f7da6ae5b24e858cf9ab759')
const R=(await import(pathToFileURL(es))).default
await R.init();assert.equal(R.version(),'0.17.3')
const override=JSON.parse(execFileSync('python3',['-B',fileURLToPath(new URL('option.py',import.meta.url)),root,'json']))
const path='src/world/dock-sweep.ts'
function compile(on,original=false){
 const src=original?readFileSync(join(root,path),'utf8'):override[path]
 const env={VITE_WS_PRIVATE_P0_S43_62:'1',VITE_WS_PRIVATE_P0_DOCK_LEAVES:'1'}
 if(on)env.VITE_WS_PRIVATE_P0_SWEEP_VECTORS='1'
 const code=ts.transpileModule(src.replaceAll('import.meta.env','env'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},reportDiagnostics:true})
 assert.equal(code.diagnostics.length,0)
 const e={}
 new Function('exports','require','env',code.outputText)(e,k=>k==='@dimforge/rapier3d-compat'?{default:R}:lib(k),env)
 return e
}
const B=compile(true),off=compile(false),orig=compile(false,true)
const world=new R.World({x:0,y:0,z:0}),list=[]
world.timestep=1/60
for(let i=0;i<627;i++){
 const d=i<609?R.RigidBodyDesc.kinematicPositionBased():R.RigidBodyDesc.dynamic()
 d.setTranslation((i%29)*6-87,(i%7)*5.3,-i*.2)
 const b=world.createRigidBody(d);list.push(b)
 if(i%7===2)b.setNextKinematicTranslation({x:i*.31,y:2,z:-i*.1})
}
world.step()
assert.equal(off.sweepReaders(world),undefined)
const five=(p,n,v)=>Math.min(p.x,n.x)+Math.max(p.y,n.y)+Math.min(p.z,n.z)+Math.hypot(v.x,v.y,v.z)
function baseline(){
 let n=0,sum=0
 world.forEachRigidBody(b=>{
  if(n++<394){const v=b.linvel();sum+=Math.hypot(v.x,v.y,v.z)}
  else sum+=five(b.translation(),b.nextTranslation(),b.linvel())
 })
 return sum
}
function trial(){
 let n=0,sum=0
 const s=B.sweepReaders(world)
 world.forEachRigidBody(b=>{
  if(n++<394){const v=s.velocity(b);sum+=Math.hypot(v.x,v.y,v.z)}
  else sum+=five(s.position(b),s.target(b),s.velocity(b))
 })
 return sum
}
const expected=baseline()
assert.equal(trial(),expected)
const events=[]
const obs=new PerformanceObserver(list=>{for(const x of list.getEntries())events.push([x.startTime,x.startTime+x.duration])})
obs.observe({entryTypes:['gc']})
for(let k=0;k<18;k++){assert.equal(baseline(),expected);assert.equal(trial(),expected)}
const blocks=[],cpu=()=>{const q=process.threadCpuUsage();return q.user+q.system}
for(const label of ['A1','B1','B2','A2']){
 const f=label[0]==='A'?baseline:trial,ticks=[]
 const start=cpu(),time=performance.now()
 for(let i=0;i<48;i++){
  const used=getHeapStatistics().used_heap_size,t=performance.now()
  const value=f(),end=performance.now(),heap=getHeapStatistics().used_heap_size-used
  assert.equal(value,expected)
  ticks.push({t,end,heap})
 }
 blocks.push({label,cpu:cpu()-start,elapsed:Math.round(1000*(performance.now()-time)),ticks})
}
await new Promise(r=>setImmediate(r));await new Promise(r=>setImmediate(r))
obs.disconnect()
const median=a=>{a.sort((x,y)=>x-y);return (a[23]+a[24])/2}
for(const b of blocks){
 const times=b.ticks.map(x=>Math.round(1000*(x.end-x.t)))
 b.median=median(times);b.p95=times[45]
 b.ticks=b.ticks.map(x=>[Math.round(1000*(x.end-x.t)),x.heap,+events.some(([lo,hi])=>lo<=x.end+.05&&hi>=x.t-.05)])
 const heap=b.ticks.filter(r=>!r[2]).map(r=>r[1]).sort((x,y)=>x-y)
 b.heapMedian=heap[Math.floor(heap.length/2)]
}
const stats={binding:R.version(),candidate:hash(override[path]),ts:ts.version,fixture:'627 real Rapier bodies. 394 velocity and 233 pose/target/velocity reads per visit. Fixed synthetic order and matched checksum.',blocks}
world.free()
console.log(JSON.stringify(stats))
