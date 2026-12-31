// Run the actual compiled boot, input, fixed steps, terrain and scene updates. No display/GPU estimate.
import {readFileSync as read,readdirSync,lstatSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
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
assert.equal(m.observed,dig(files));assert.equal(files.length,101)
const entry=files.filter(x=>x.name.startsWith('assets/index-')&&x.name.endsWith('.js'))
assert.equal(entry.length,1)
const runId=process.argv[5]
assert(['A1','A2','B'].includes(runId))
assert.equal(m.mode,runId.startsWith('A')?'A':'B')
assert.equal(m.source,'3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024')
assert.equal(m.raw,'029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917')
const prev=new URL('../p0-mobile-present-20261230/env.mjs',import.meta.url)
const raw=read(prev,'utf8')
assert.equal(hash(raw),'c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086')
const {host}=await import(prev.href),env=host(root)
const tick=()=>new Promise(setImmediate),rn=Math.round
let stage=-1,frame=0,batch=[]
const t=new Float64Array(5),w=new Float64Array(5)
const rows=[],samples=[],mem0=process.memoryUsage().rss,load0=loadavg()
const garbage=[]
const gc=new PerformanceObserver(list=>{for(const e of list.getEntries())garbage.push([e.startTime*1000,e.duration*1000])})
gc.observe({entryTypes:['gc']})
globalThis.__timer=i=>{
 t[i]=cpu();w[i]=us()
 assert.equal(i,stage+1);stage=i
}
globalThis.__new=(a,b,mesh)=>batch.push([a,b,mesh])

const crystal='windstars.base.strata.crystal'
const slot='windstars.save.2'
// Test-only v2 visitor. No saved transform. No other unlock or install data.
const fixture=JSON.stringify({worldId:'windstars',saveSchemaVersion:2,unlocked:['windstars.base.site.meadow'],
 stars:[],quests:[],items:[],visits:[crystal],enabled:[],position:null,
 clock:{hour:9.1,elapsed:0,seed:73491,mode:0,wet:0,snow:0,flow:true},
 prefs:{quality:-1,adaptive:true,volume:.42,fps:0,shake:true,blur:false,flash:false}})
assert.equal(localStorage.length,0)
localStorage.setItem(slot,fixture)
const seg=['controls','rail','actor','streamProps','controller','carry','stepCall','preflight','sweeps','plan','lease','preSolve','mask','solve','restore','localIndex','position','effects','buildings','fish','book']
const size=seg.length+1,limit=37,n=limit*6,tsCPU=new Float64Array(n*size),tsWall=new Float64Array(n*size)
const q=new Uint32Array(n*size),fi=new Uint32Array(n*size)
const steps=[],qname={},examples={},builds=[],causes=[],narrow={}
const deck=[]
globalThis.__deck=(h,p,rig,host)=>{
 const role=h?rig.physical.get(h.collider.handle)?.group:null
 assert(!h||role==='deck')
 deck.push([frame,stepN+1,p===host.game.p,role,h?.timeOfImpact??null,h?.normal?.y??null])
}
globalThis.__cause=(why,a)=>{
 if(!frame)return
 const ray=why.startsWith('castRay')?a[2]:null
 const stack=m.mode!=='profile'?[]:String(new Error().stack).split('\n').slice(2,11).map(x=>x.replace(/file:\/\/\/[^\s()]*\/assets\//g,'').replace(/file:\/\/\/[^\s()]*\//g,'').trim())
 causes.push([frame,stepN+1,sub,why,ray?a[3]:null,ray?a[7]===current.phys.capsule.handle:null,stack])
}
let j=-1,index=-1,stepN=0,beginIndex,sub='outside',current
const snapFields=['steps','queries','fullIndexes','controllers','changes','active','scans','nearby','predicted','updates','retiredCells','wokenHandles']
const take=v=>snapFields.map(k=>v[k])
globalThis.__mark=i=>{
 if(stage!==0||!frame)return
 assert.equal(i,j+1)
 j=i
 const o=stepN*size+i
 tsCPU[o]=cpu();tsWall[o]=us()
 const s=globalThis.__sealed
 q[o]=s.queries;fi[o]=s.fullIndexes
 sub=seg[i]??'outside'
 if(i===size-1){
   const {game,phys,canvas}=current
   const g=canvas.__p0Guard53(),u=canvas.__p0SolverRead(),l=canvas.__p0LocalRead()
   assert(!s.fallback&&!g.fallbacks&&s.total===7784&&g.vehicles===5&&g.lifts===2)
   assert(u.masked>0&&!u.bypass&&u.steps===u.restored)
   steps.push([frame,s.steps,phys.world.colliders.len(),phys.world.bodies.len(),+phys.grounded,s.active,s.scans,s.changes,s.controllers,
    g.plans,g.covered,u.masked,u.activated,u.invalidated,u.scans,l.deferred,l.stepBuilds,l.explicit,l.demand,l.reads,
    +phys.capsule.isEnabled(),game.health,game.p.x,game.p.y,game.p.z,game.anim])
   j=-1;stepN++
 }
}
globalThis.__query=(name,a)=>{
 if(stage!==0||!frame)return
 const key=sub+' '+name+(name==='castRayAndGetNormal'?' '+a[3]+' '+(a[7]===current.phys.capsule.handle):'')
 qname[key]=(qname[key]||0)+1
 if(!examples[key]){
   examples[key]=String(new Error().stack).split('\n').slice(2,9).map(x=>x.replace(/file:\/\/\/[^\s()]*\/assets\//g,'').replace(/file:\/\/\/[^\s()]*\//g,'').trim())
 }
}
globalThis.__rebuild=i=>{
 if(!frame)return
 if(i===0){beginIndex=[cpu(),us(),sub];return}
 builds.push([frame,stepN+1,beginIndex[2],rn(cpu()-beginIndex[0]),rn(us()-beginIndex[1])])
}
function key(code,down){const kind=down?'keydown':'keyup';globalThis['on'+kind](new KeyboardEvent(kind,{code}))}
function travel(){
 env.id('map').click()
 const tab=env.id('layerNav').children.find(v=>v.dataset.layer==='L-1')
 assert(tab);tab.click()
 const fast=env.id('wayFast')
 assert(fast);fast.click()
 const el=env.id(crystal)
 assert(el&&el.isConnected&&!el.disabled)
 el.click()
 assert(!document.querySelector('dialog').open)
}
function phase(i){return i<=6?'warm':i<=10?'still':i<=17?'walk':i<=20?'stop':i<=23?'landing':i<=27?'below':i<=34?'tunnel':'brake'}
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
 console.log('ready',m.mode,__snap().quality,initial.steps,initial.total,initial.active,env.errors,guard().vehicles,guard().lifts,batch.length)
 assert(__snap().quality===2&&!adaptive.checked&&__snap().step===1/60)
 current=__snap()
 if(m.mode==='profile'){
   const proto=Object.getPrototypeOf(phys.capsule),inside=proto.intersectsShape
   assert.equal(typeof inside,'function')
   proto.intersectsShape=function(...a){narrow[sub]=(narrow[sub]??0)+1;return inside.apply(this,a)}
 }
 assert.equal(initial.steps,0)
 const allStart=[cpu(),us()]
 let jump
 for(frame=1;frame<=limit;frame++){
  if(frame===11||frame===28)key('KeyW',true)
  if(frame===18||frame===35)key('KeyW',false)
  if(frame===21){
   const a=sealed(),k=cpu(),u=us()
   sub='travel';travel();sub='outside'
   jump={cpu:rn(cpu()-k),wall:rn(us()-u),before:take(a),after:take(sealed()),at:game.p.toArray()}
   assert.equal(sealed().steps,a.steps+1);assert(game.p.y<0)
   console.log('menu',jump.at, jump.cpu)
  }
  const prev=sealed()
  stage=-1;batch=[]
  env.raf(ts=Math.ceil(ts)+100)
  t[4]=cpu();w[4]=us()
  if(globalThis.failBoot)throw globalThis.failBoot
  assert.equal(stage,3);stage=4
  assert.equal(stepN,frame*6)
  const b=sealed(),v=__snap(),g=guard(),tiles=globalThis.__tiles()
  assert.equal(b.steps-prev.steps,6);assert.equal(v.quality,2);assert.equal(v.resolution,1)
  assert(b.buffers.length===2&&b.buffers.every(Boolean)&&!b.fallback&&!g.fallbacks&&!rail.busy()&&!adaptive.checked&&!game.swim&&game.health===100)
  assert.equal(tiles.size,49)
  const d=geometry()
  const state=dig([game.p.toArray(),game.v.toArray(),game.anim,game.yaw,game.health,phys.capsule.isEnabled(),
    camera.position.toArray(),camera.quaternion.toArray(),camera.zoom,heroValues(v.hero),
    take(b).slice(0,-3),b.retiredCells,b.wokenHandles,b.total,b.buffers,g.vehicles,g.lifts,g.plans,
    ...['m02UnifiedYard','m02Coach','m02DualTrains','m02TideShaft','m02UnifiedYard','m02TideSwitch','m02TideCall'].map(k=>canvas.dataset[k])])
  samples.push([w[0],w[1],w[4]])
  rows.push({frame,phase:phase(frame),cpu:rn(t[4]-t[0]),wall:rn(w[4]-w[0]),sim:rn(t[1]-t[0]),simWall:rn(w[1]-w[0]),
    cover:rn(t[3]-t[2]),q:b.queries-prev.queries,indices:b.fullIndexes-prev.fullIndexes,state,geom:dig(d),fresh:batch.length,
    p:game.p.toArray(),props:phys.props.length,carriers:phys.carriers.length})
  if([1,6,10,17,20,21,23,27,34,37].includes(frame))console.log(frame,phase(frame),rows.at(-1).sim,b.steps,b.active,game.p.toArray(),b.fullIndexes)
 }
 const routeCPU=rn(cpu()-allStart[0]),routeWall=rn(us()-allStart[1])
 const load1=loadavg()
 await tick();await tick();gc.disconnect()
 for(const r of rows){
   const [a,b,c]=samples[r.frame-1]
   const amount=(limit)=>rn(garbage.reduce((s,[w,d])=>s+Math.max(0,Math.min(w+d,limit)-Math.max(w,a)),0))
   r.simGC=amount(b);r.gc=amount(c)
 }
 assert.equal(localStorage.getItem(slot),fixture)
 assert.deepEqual(env.errors,['__windstars_installed_build.json'])
 assert.equal(stepN,n);assert.equal(sealed().steps,n+1)
 const headers=['frame','step','registered','bodies','ground','active','scans','changes','controllers','plan','covered','mask','activated','invalidated','regionScans','deferred','stepBuild','explicit','demand','reads','enabled','health','x','y','z','animation']
 const stamps=[]
 for(let i=0;i<n;i++){
  const base=i*size
  const changes=a=>seg.map((_,j)=>rn(a[base+j+1]-a[base+j]))
  stamps.push([changes(tsCPU),changes(tsWall),changes(q),changes(fi),rn(tsCPU[base+size-1]-tsCPU[base]),rn(tsWall[base+size-1]-tsWall[base])])
 }
 const data={runId,m,version:process.version,fixture:hash(fixture),loaded:[...env.loaded].sort(),missing:env.errors,
  load0,load1,mem0,peakKiB:process.resourceUsage().maxRSS,routeCPU,routeWall,first:dig(first),jump,seg,headers,snapFields,
  rows,steps,stamps,builds,qname,examples,causes,narrow,deck,final:{seal:sealed(),guard:guard(),local:canvas.__p0LocalRead(),regions:canvas.__p0SolverRead(),dock:canvas.__p0DockSweepRead?.()}}
 writeFileSync(output,JSON.stringify(data)+'\n',{flag:'wx'})
 console.log('matched',dig(steps),dig(rows.map(x=>[x.state,x.geom])),routeCPU,routeWall)
}
function heroValues(x){return [x.root.position.toArray(),x.root.quaternion.toArray()]}
process.once('beforeExit',()=>{console.error('early exit',env.loaded.size,env.errors);process.exitCode=1})
run().then(()=>process.exit(0),e=>{console.error(String(e.stack??e).split('\n').map(x=>x.slice(0,180)).slice(0,12).join('\n'));process.exit(1)})
