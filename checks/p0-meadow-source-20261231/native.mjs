// Run the actual compiled boot, input, fixed steps, terrain and scene updates. No display/GPU estimate.
import {readFileSync as read,readdirSync,lstatSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import {createRequire,registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {loadavg} from 'node:os'
import {PerformanceObserver} from 'node:perf_hooks'
const [root,addon,output]=process.argv.slice(2).map(v=>resolve(v))
const cpu=createRequire(import.meta.url)(addon),us=()=>performance.now()*1000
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
assert.equal(m.observed,dig(files));assert.equal(files.length,100)
const entry=files.filter(x=>x.name.startsWith('assets/index-')&&x.name.endsWith('.js'))
assert.equal(entry.length,1)
const version=process.argv[5]
assert(['A1','B','A2'].includes(version))
assert.equal(m.observed,'5c10c1f92013f6ccfced4e574f895d3fee57677cab25657139b0009945153904')
// Instrumented source build only. Load a reversible in-memory variant, never edit the reference or the release.
const anchors=[
 ['index-BrRM4IDj.js','b8=(e,o)=>t.get(e+","+o)??u(e,o)',
 'b8=(e,o)=>Number.isFinite(e)&&Number.isFinite(o)&&(!Number.isInteger(e)||!Number.isInteger(o))?u(e,o):t.get(e+","+o)??u(e,o)'],
 ['m02-unified-yard.local-DO3ZguEH.js','const O=(W,L)=>f.get(W+","+L)??A(W,L)',
 'const whole=[u,w,c,T].every(Number.isSafeInteger),O=(W,L)=>whole&&Number.isFinite(W)&&Number.isFinite(L)&&(!Number.isInteger(W)||!Number.isInteger(L))?A(W,L):f.get(W+","+L)??A(W,L)']
]
const injected={}
registerHooks({load(url,ctx,next){
 const pair=anchors.find(([name])=>url===pathToFileURL(join(web,'assets',name)).href)
 if(!pair)return next(url,ctx)
 const [name,key,after]=pair,src=read(new URL(url),'utf8')
 assert.equal(src.split(key).length,2)
 if(name.includes('yard'))assert(src.includes('function Jn(n,l){const{a:u,b:w,c,d:T}=n.bounds;return A=>{const f=new Map;'))
 const source=version==='B'?src.replace(key,()=>after):src
 injected[name]=hash(source)
 return {source,format:'module',shortCircuit:true}
}})
const prev=new URL('../p0-mobile-present-20261230/env.mjs',import.meta.url)
const raw=read(prev,'utf8')
assert.equal(hash(raw),'c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086')
registerHooks({load(url,ctx,next){
 if(url!==prev.href)return next(url,ctx)
 return {source:raw.replace('windstars.content.1.mirror-perf-127k','windstars.content.1.u01-g-m02-unified').replace('assets/index-7VF0IE2q.css','assets/index-B3E4P28-.css'),format:'module',shortCircuit:true}
}})
const {host}=await import(prev.href),env=host(root)
const tick=()=>new Promise(setImmediate),rn=Math.round
let stage=-1,frame=0,batch=[]
const t=new Float64Array(5),w=new Float64Array(5)
const rows=[],samples=[],grids=new Map(),mem0=process.memoryUsage().rss,load0=loadavg()
let counts
const garbage=[]
const gc=new PerformanceObserver(list=>{for(const e of list.getEntries())garbage.push([e.startTime*1000,e.duration*1000])})
gc.observe({entryTypes:['gc']})
globalThis.__timer=i=>{
 t[i]=cpu();w[i]=us()
 assert.equal(i,stage+1);stage=i
}
globalThis.__new=(a,b,mesh)=>batch.push([a,b,mesh])
globalThis.__grid=(id,map,current,base)=>{
 assert(!grids.has(id),id);grids.set(id,{map,current,base})
}
function watchGrid(id,{map}){
 const get=map.get,grid=id==='shaft'?0:1
 map.get=function(k){
  const v=get.call(this,k)
  if(counts&&stage<4){
   const i=(stage===2?0:4)+grid*2
   counts[i]++;if(v!==undefined)counts[i+1]++
  }
  return v
 }
}
function validate(){
 const answers={}
 counts=null
 for(const [id,{map,current,base}]of grids){
  const query=current(),points=[],pairs=[]
  let hits=0,miss=0
  for(const [key,h]of map){
   const [x,z]=key.split(',').map(Number)
   assert(Number.isSafeInteger(x)&&Number.isSafeInteger(z)&&key===x+','+z)
   points.push([x,z,h])
   for(const [a,b]of [[x,z],[x-.0000001,z],[x,z+.0000001],[x+.5,z+.5],[x-1,z],[x,z+1]]){
    const stored=Map.prototype.get.call(map,a+','+b)
    if(stored===undefined)miss++;else hits++
    const v=query(a,b),ref=stored??base(a,b)
    assert(Object.is(v,ref),id+' mismatch')
    pairs.push([a,b,v])
   }
  }
  for(const [x,z]of [[-0,0],[0,-0],[0,115],[.25,115],[Number.MIN_VALUE,-1]]){
   const v=query(x,z),ref=map.get(x+','+z)??base(x,z)
   assert(Object.is(v,ref))
   pairs.push([x,z,v])
  }
  answers[id]={nodes:points.length,integerOrNear:pairs.length,hits,miss,source:dig(points),values:dig(pairs)}
 }
 return answers
}
function input(canvas,n){
 const key=(code,down)=>{const kind=down?'keydown':'keyup';globalThis['on'+kind](new KeyboardEvent(kind,{code}))}
 if(n===10)key('KeyW',true)
 if(n===30)key('KeyD',true)
 if(n===39)key('KeyW',false)
 if(n===43)key('KeyD',false)
 if(n>=48&&n<=63){
  const p={pointerId:5,clientX:420,clientY:160,pointerType:'touch',button:0}
  canvas.onpointerdown(p)
  const turn=[160,160,160,160,160,160,160,136]
  p.clientX+=(n<56?turn[n-48]:-turn[63-n])
  canvas.onpointermove(p);canvas.onpointerup(p)
 }
}
function geometry(){
 let bytes=0,verts=0
 const tiles=globalThis.__tiles()
 const geometry=batch.map(([a,b,mesh])=>{
  const g=mesh.geometry
  assert.equal(tiles.get(a+','+b),mesh)
  const digests=['position','tint','sway'].map(name=>{
   const attr=g.getAttribute(name),data=attr.array
   assert(data instanceof Float32Array)
   bytes+=data.byteLength
   if(name==='position')verts+=attr.count
   return hash(new Uint8Array(data.buffer,data.byteOffset,data.byteLength))
  })
  return [a,b,digests,mesh.material.vertexShader,mesh.material.fragmentShader]
 })
 return {bytes,verts,keys:batch.map(([a,b])=>[a,b]),geometry:dig(geometry),
  tileState:dig([...tiles].map(([k,x])=>[k,x.visible,x.geometry.drawRange.start,x.geometry.drawRange.count,x.geometry.attributes.position.count]))}
}
async function run(){
 await import(pathToFileURL(join(web,entry[0].name)).href)
 await globalThis.__boot
 let ts=__snap().last
 env.raf(ts)
 for(let i=0;i<260&&document.body.dataset.ready!=='1';i++){await tick();if(globalThis.failBoot)throw globalThis.failBoot}
 assert.equal(document.body.dataset.ready,'1')
 const {game,canvas,rail,phys,camera}=__snap()
 const sealed=()=>canvas.__p0SealedRead(),guard=()=>canvas.__p0Guard53()
 env.id('settings').click()
 const high=env.id('quality'),adaptive=env.id('adaptive')
 if(high.selectedIndex!==2){high.selectedIndex=2;high.onchange(new Event('change'))}
 if(adaptive.checked)adaptive.click()
 env.id('close').click()
 const initial=sealed(),first=geometry()
 ts=__snap().last
 console.log('ready',m.mode,__snap().quality,initial.steps,initial.total,initial.active,env.errors,guard().vehicles,guard().lifts,batch.length,[...grids.keys()])
 assert(__snap().quality===2&&!adaptive.checked&&__snap().step===1/60)
 assert.equal(Object.keys(injected).length,2);assert.equal(grids.size,2)
 const limit=67
 const allStart=[cpu(),us()]
 for(frame=1;frame<=limit;frame++){
  input(canvas,frame)
  const p=sealed()
  if(frame===47)for(const [id,r]of grids)watchGrid(id,r)
  stage=-1;batch=[];counts=frame>=47?new Array(8).fill(0):null
  env.raf(ts=Math.ceil(ts)+100)
  t[4]=cpu();w[4]=us()
  assert.equal(stage,3);stage=4
  const s=sealed(),g=guard(),v=__snap(),tiles=globalThis.__tiles()
  const phase=frame<=6?'warm':frame<=9?'idle':frame<=42?'walk':frame<=47?'stop':frame<=55?'turn':frame<=63?'return':'rest'
  if(frame===1)console.log('first',s.steps-p.steps,v.quality,v.resolution,s.total,s.buffers,s.fallback,g.fallbacks,rail.busy(),game.swim,game.health,tiles.size)
  assert.equal(s.steps-p.steps,6);assert.equal(v.quality,2);assert.equal(v.resolution,1)
  assert.equal(s.total,7784)
  assert(s.buffers.length===2&&s.buffers.every(Boolean)&&!s.fallback&&!g.fallbacks&&!rail.busy()&&!adaptive.checked&&!game.swim&&game.health===100)
  assert.equal(tiles.size,49)
  const detail=geometry()
  const state=dig([game.p.toArray(),game.v.toArray(),game.anim,game.yaw,game.health,phys.capsule.isEnabled(),
    camera.position.toArray(),camera.quaternion.toArray(),camera.zoom,heroValues(v.hero),
    s.steps,s.queries,s.fullIndexes,s.total,s.active,s.buffers,g.vehicles,g.lifts,g.plans,
    ...['m02DualTrains','m02TideShaft','m02UnifiedYard','m02TideSwitch','m02TideCall'].map(k=>canvas.dataset[k])])
  const row={frame,phase,steps:s.steps,p:game.p.toArray(),cam:camera.position.toArray(),ground:!!phys.grounded,registered:phys.world.colliders.len(),active:s.active,
    queries:s.queries-p.queries,full:s.fullIndexes-p.fullIndexes,vehicles:g.vehicles,lifts:g.lifts,plans:g.plans,
    frameCPU:rn(t[4]-t[0]),frameWall:rn(w[4]-w[0]),simCPU:rn(t[1]-t[0]),grassCPU:rn(t[3]-t[2]),grassWall:rn(w[3]-w[2]),
    fresh:batch.length,...detail,state,counts}
  samples.push([w[2],w[3]]);rows.push(row)
  if(batch.length||frame===limit)console.log('frame',frame,phase,batch.length,row.grassCPU,row.grassWall,row.frameCPU,row.queries,row.counts?.slice(0,4))
 }
 const routeCPU=rn(cpu()-allStart[0]),routeWall=rn(us()-allStart[1])
 const load1=loadavg()
 await tick();await tick();gc.disconnect()
 for(const r of rows){
  const [a,b]=samples[r.frame-1]
  r.grassGC=rn(garbage.reduce((s,[w,d])=>s+Math.max(0,Math.min(w+d,b)-Math.max(w,a)),0))
 }
 const probes=validate()
 if(env.errors.length)console.error('unresolved',env.errors)
 const data={m,variant:version,injected,version:process.version,loaded:[...env.loaded].sort(),missing:[...env.errors],load0,load1,mem0,peakKiB:process.resourceUsage().maxRSS,
  initial:initial.steps,routeCPU,routeWall,first,probes,rows}
 writeFileSync(output,JSON.stringify(data)+'\n',{flag:'wx'})
 console.log('trace',m.mode,rows.length,dig(rows.map(y=>y.state)),dig(rows.map(y=>y.geometry)),probes)
}
function heroValues(x){return [x.root.position.toArray(),x.root.quaternion.toArray()]}
process.once('beforeExit',()=>{console.error('early exit',env.loaded.size,env.errors);process.exitCode=1})
run().then(()=>process.exit(0),e=>{console.error(String(e.stack??e).split('\n').map(x=>x.slice(0,180)).slice(0,12).join('\n'));process.exit(1)})
