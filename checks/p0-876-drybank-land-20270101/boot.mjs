// Verified delivery, stock asset loads, Rapier and original main loop. Only WebGL output uses CPU lists.
import {readFileSync as read,writeFileSync as write,readdirSync,lstatSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire,registerHooks} from 'node:module'
import assert from 'node:assert/strict'
import {apply,undo,original,sha} from './overlay.mjs'
import {terrainProof,collisionProof} from './physical.mjs'
import {loadavg} from 'node:os'
const [root,three,helper,out]=process.argv.slice(2,6).map(x=>resolve(x))
const mode=process.argv[6]??'A',J=JSON.stringify
assert(['A','B'].includes(mode))
const pin=JSON.parse(read(new URL('./source.json',import.meta.url)))
const envFile=pathToFileURL(join(helper,'env.mjs')),lists=pathToFileURL(join(helper,'lists.mjs'))
assert.equal(sha(read(envFile)),'c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086')
assert.equal(sha(read(lists)),'29f5ab38ec311f4edf8fab5fa978fd708e449c86d91b62ab7d849224379722bb')
assert.equal(sha(read(join(three,'src/Three.Core.js'))),'7058d79a1e5b06173401fbe79d331c4af4c73198c74add964771b5bd7f1afd1b')
assert.equal(createRequire(envFile)('@napi-rs/canvas/package.json').version,'0.1.100')
assert.equal(sha(read(join(root,'dom.json'))),'8eaa0f4a3757def19ce2765f142e0bc034b0d5a44de855d8df55ef3c0a7a141a')
const web=join(root,'web')
function verifyFileSet(){
 const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
  const path=join(web,name),s=lstatSync(path)
  assert(!s.isSymbolicLink())
  return s.isFile()?[{name,bytes:s.size,sha256:sha(read(path))}]:[]
 })
 assert.equal(files.length,101)
 assert.equal(sha(J(files)),pin.web)
 return files.find(f=>/^assets\/index-.*\.js$/.test(f.name)).name
}
const entry=pathToFileURL(join(web,verifyFileSet()))
const raw=read(entry,'utf8')
assert.equal(sha(raw),original)
const change=apply(raw,mode==='B')
assert.equal(change.enabled,mode==='B')
assert.equal(undo(change),raw)
const plan=sha(change.source)
assert.equal(plan,mode==='A'?original:'22b367c08375d2a8bb64314a882f3deaa8c5e3ee909371c7a7b993a4c4463385')
const {host}=await import(envFile)
const env=host(root),el=env.id
Object.assign(globalThis,{innerWidth:1280,innerHeight:720,devicePixelRatio:1,matchMedia:q=>({media:q,matches:false,addEventListener(){}})})
const ui=globalThis.HTMLElement.prototype
if(!('firstChild'in ui))Object.defineProperty(ui,'firstChild',{get(){return this.children[0]}})
assert.equal(localStorage.length,0)
const fetchStock=globalThis.fetch
let checks=0
globalThis.fetch=async(r,o)=>{
 const url=new URL(typeof r==='string'?r:r.url??r,location.href)
 if(url.href==='https://appassets.androidplatform.net/__windstars_installed_build.json'){
  checks++;return new Response(null,{status:204})
 }
 return fetchStock(r,o)
}
const {setup}=await import(lists)
const r=n=>+n.toFixed(3)
const cpu=()=>{const a=process.threadCpuUsage();return(a.user+a.system)/1000}
let start,thread,tileStart,land,openings,landSnap,owner,ts,loaded
const stages=[],memory={},frames=[],actions=[],gear={}
function memoryAt(name){
 const {rss,heapUsed,arrayBuffers,external}=process.memoryUsage()
 memory[name]={rss,heapUsed,arrayBuffers,external,peakKiB:process.resourceUsage().maxRSS}
}
function mark(name){
 const at=r(performance.now()-start),c=r(cpu()-thread)
 stages.push([name,at,c])
}
const clock=()=>new Promise(done=>setImmediate(done))
let passes={}
await setup(three,{begin(){},end(){},draw(pass,c,g,m,o,group,from,count,instances,triangles){
 const k=passes[pass]??=[0,0,0];k[0]++;k[1]+=triangles
 if(m.name==='valley-floor')k[2]++
}})
const run={mode,plan,node:process.version,manifest:pin.web,stages,memory,frames,actions,gear}
globalThis.__landBegin=(scene,phys,seed,layers,field)=>{
 assert(!owner)
 tileStart=scene.children.length
 owner=field;openings=layers
 gear.before=[seed,layers.length,phys.world.colliders.len(),phys.world.bodies.len()]
 memoryAt('before')
 mark('terrain')
}
globalThis.__landEnd=(scene,phys,seed,layers,field)=>{
 mark('terrainEnd')
 memoryAt('after')
 assert(owner===field&&layers===openings)
 gear.after=[seed,layers.length,phys.world.colliders.len(),phys.world.bodies.len()]
 land=scene.children.slice(tileStart)
 assert.equal(land.length,123)
 assert.deepEqual(gear.before.slice(1),gear.after.slice(1))
}
function observe(s){
 const edit=(from,to)=>{
  assert(s.indexOf(from)>0&&s.indexOf(from)===s.lastIndexOf(from),from)
  s=s.replace(from,()=>to)
 }
 edit('rw().catch(z6);','globalThis.__boot=rw();')
 edit('function z6(n){','function z6(n){globalThis.failBoot=n;')
 edit('const s=zl("world"),i=new Ka(','const s=zl("world"),i=new globalThis.CPUOnly(')
 edit('const y=vs(d);y(h),ss();','globalThis.__landBegin(d,x,E4,ne,bt);const y=vs(d);globalThis.__landEnd(d,x,E4,ne,bt);y(h),ss();')
 edit('function z5(O){try{Ca(O)}','globalThis.__snap=()=>({canvas:s,game:P,phys:x,world:A,actor:R,rail:E,quality:h,last:Zt,resolution:c,step:a1,landAt:Df,block:Wf});function z5(O){try{Ca(O)}')
 return s
}
const observed=observe(change.source)
run.observed=sha(observed)
const solver=pathToFileURL(join(web,'assets/p0-owner53-DwjTtmW_.js')).href
let initialStreams,stable
const observedMembers=[]
globalThis.__recordMember=c=>{
 if(!initialStreams)initialStreams=new Set([...__snap().phys.chunks.values()].flat())
 observedMembers.push(c)
}
function inventory(){
 const {canvas,phys}=__snap()
 const state=()=>[canvas.__p0SealedRead(),canvas.__p0SolverRead(),phys.center]
 const q=state()
 if(!stable){
  assert(initialStreams&&observedMembers.length>0)
  stable=observedMembers.filter(c=>!initialStreams.has(c))
  run.roster={enrolled:observedMembers.length,streaming:initialStreams.size,stable:stable.length}
 }
 const proof=collisionProof(phys,stable)
 assert.deepEqual(state(),q)
 assert(!q[0].fallback&&!q[1].bypass)
 return proof
}
const hook=registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url===solver){
  const s=Buffer.from(got.source).toString()
  assert.equal(sha(s),'1c1043e4c4b1c4dc6d4754e49eaf0a702cf8cee82301abaeaf585499fd2595d3')
  const from='e.forEachCollider(x=>{if(t.has(x.handle))return;'
  assert(s.indexOf(from)>0&&s.indexOf(from)===s.lastIndexOf(from))
  const source=s.replace(from,'e.forEachCollider(x=>{globalThis.__recordMember(x);if(t.has(x.handle))return;')
  run.inventoryObserver=sha(source)
  return {...got,source}
 }
 if(url!==entry.href)return got
 assert.equal(sha(Buffer.from(got.source)),original)
 assert(!loaded)
 loaded=true
 return {...got,source:observed}
}})
function capture(stage){
 const st=__snap(),{canvas,phys,rail,game,world}=st,a=canvas.c03ReadOnly,s=canvas.__p0SealedRead(),g=canvas.__p0Guard53(),sol=canvas.__p0SolverRead(),yard=JSON.parse(canvas.dataset.m02UnifiedYard||'null')
 assert(st.quality===2&&st.resolution===1&&canvas.width===1280&&canvas.height===720)
 assert(g.vehicles===5&&g.lifts===2&&a.bones===65&&a.clips.length===28&&a.courtSkills)
 assert(!rail.mounted()&&!a.busy&&game.health===100&&st.step===1/60)
 if(s.fallback||sol.bypass)run.unexpected={stage,fallback:s.fallback,bypass:sol.bypass}
 assert(s.buffers.length===2&&s.buffers.every(Boolean)&&!s.fallback&&!sol.bypass&&sol.restored===s.steps&&sol.steps===s.steps)
 assert(yard&&!yard.routeGrant&&yard.receiver.closed&&yard.receiver.bufferEnabled&&yard.receiver.bufferSolid&&!yard.receiver.authority&&!yard.receiver.donorMounted)
 assert(phys.capsule.isEnabled()&&s.active>0)
 assert.equal(a.renderer.calls,Object.values(passes).reduce((v,k)=>v+k[0],0))
 assert.equal(a.renderer.triangles,Object.values(passes).reduce((v,k)=>v+k[1],0))
 const f={stage,steps:s.steps,restored:sol.restored,layer:world.layer(game.p),p:game.p.toArray(),grounded:a.grounded,anim:a.anim,
  quality:st.quality,resolution:st.resolution,size:[canvas.width,canvas.height],renderer:a.renderer,passes,
  colliders:a.colliders,bodies:a.bodies,sealed:s.total,active:s.active,queries:s.queries,vehicles:g.vehicles,lifts:g.lifts,
  buffers:s.buffers,bones:a.bones,clips:a.clips.length,closed:true,authority:false}
 frames.push(f);passes={}
 console.log(mode,stage,f.steps,f.layer,f.p.map(r),f.grounded,a.renderer.calls)
 return f
}
function landingChecks(f){
 const {actor,phys,world}=__snap()
 const floor=phys.surface(actor.x,actor.y,actor.z)
 const delta=actor.y-floor,standing=phys.canStand(actor.clone())
 const above=actor.clone();above.y+=5
 const unsafe=phys.canStand(above)
 f.support={floor,delta,standing,unsafeAirAccepted:unsafe}
 assert(world.layer(actor)===f.layer)
}
function click(id){
 const x=el(id)
 assert(x?.isConnected&&!x.disabled&&typeof x.onclick==='function',id)
 actions.push([id,frames.at(-1).steps])
 x.click()
}
async function frame(stage){env.raf(ts+=100);await clock();return capture(stage)}
async function visit(stage,layer,id){
 click('map');await clock()
 const dialog=document.querySelector('dialog')
 assert(dialog.open&&el('title').textContent.startsWith('自由传送'))
 const tab=el('layerNav').children.find(t=>t.dataset.layer===layer)
 assert(tab?.isConnected&&!tab.disabled,layer);actions.push(['layer',layer]);tab.click()
 click(id)
 assert(!dialog.open,el('ws-travel-note')?.textContent)
 ts=__snap().last
 const first=await frame(stage+'-arrival')
 assert.equal(first.layer,layer)
 const f=await frame(stage+'-settled')
 assert.equal(f.layer,layer)
 landingChecks(f)
 f.inventory=inventory()
}
async function launch(){
 await clock()
 run.loadBefore=loadavg()
 memoryAt('start')
 start=performance.now();thread=cpu();mark('import')
 await import(entry.href);assert(loaded)
 await globalThis.__boot;mark('bootReturned')
 const last=__snap().last
 await clock()
 ts=performance.now()
 run.elapsed=r(ts-last)
 mark('firstRAF');env.raf(ts);mark('firstReturn')
 for(let i=0;i<500&&document.body.dataset.ready!=='1';i++){await clock();if(globalThis.failBoot)throw globalThis.failBoot}
 assert.equal(document.body.dataset.ready,'1')
 mark('ready')
 memoryAt('ready')
 run.readyFiles=env.loaded.size
 run.loadReady=loadavg()
 hook.deregister()
 const birth=capture('birth')
 assert(Math.hypot(birth.p[0],birth.p[2]-115)<.1&&birth.layer==='L0')
 assert.equal(birth.steps,6)
 assert.equal(birth.renderer.calls,4755);assert.equal(birth.renderer.triangles,6625766)
 // All checks from this point, including full geometry and collider hashes, are outside boot timing.
 run.terrain=terrainProof(land,openings)
 birth.inventory=inventory()
 landingChecks(birth)
 click('settings');assert.equal(el('quality').selectedIndex,2)
 if(el('adaptive').checked)el('adaptive').click()
 assert(!el('adaptive').checked);click('close')
 ts=__snap().last
 await frame('settings-closed')
 await visit('ravine','L0','site-6')
 await visit('forest','L0','site-4')
 await visit('cave','L-1','windstars.base.strata.crystal')
 await visit('meadow','L0','site-0')
 const {actor,game,phys,world,landAt,block}=__snap()
 const startP=actor.toArray(),sites=[
  {x:1e6,z:0,layer:'L0',name:'outside'},
  {x:0,z:0,layer:'L0',name:'lake'},
  {x:0,z:115,y:NaN,layer:'L0',name:'invalid'}]
 const deny=sites.map(spot=>[spot.name,landAt(phys,world,actor,game.time,spot)===null])
 const locks=[[true,false,true],[false,true,true],[false,false,false],[false,false,true]]
 const blocked=locks.map(([rider,carrier,railClear])=>!!block({rider,carrier,railClear}))
 assert.deepEqual(startP,actor.toArray())
 run.negative={deny,blocked,actorUnmoved:true,restoredCentre:phys.center}
 assert.deepEqual(blocked,[true,true,true,false])
 assert(deny.every(v=>v[1]))
 assert(!env.errors.length&&!globalThis.failBoot)
 assert.equal(checks,1)
 run.endFiles=env.loaded.size
 run.webAfter=verifyFileSet()
 memoryAt('routeEnd')
 console.log(mode,run.stages,run.negative,run.terrain.digest,frames.flatMap(f=>f.support?[f.support]:[]))
}
try{
 await launch()
 write(out,J(run)+'\n',{flag:'wx',mode:0o600})
 process.exit(0)
}catch(e){
 const reason=String(e.stack||e).slice(-960)
 console.error(reason)
 write(out+'.partial',J({...run,reason})+'\n',{flag:'wx',mode:0o600})
 process.exit(1)
}
