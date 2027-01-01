import {init,next,report,observe} from './monitor.mjs'
// Verified delivery, stock asset loads, Rapier and original main loop. Only WebGL output uses CPU lists.
import {readFileSync as read,writeFileSync as write,readdirSync,lstatSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire,registerHooks} from 'node:module'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const sha=x=>createHash('sha256').update(x).digest('hex')
import {loadavg} from 'node:os'
const [root,three,helper,out]=process.argv.slice(2,6).map(x=>resolve(x))
const mode='878',J=JSON.stringify

const pin={"observed":"4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f","dom":"59ac3937ad81e396a3ced944f35cd4481e3e164149de12810e8c319c06959374","main":"f0f692e4d82942f4a2c054827f15302ae0951a0a4b330f12e80ba9ad61f02413"}
const envFile=pathToFileURL(join(helper,'env.mjs')),lists=pathToFileURL(join(helper,'lists.mjs'))
assert.equal(sha(read(envFile)),'9f70e312b833e681e4a7a699cb58ed2420f87554b2246d67e9f26617a2d58fc3')
assert.equal(sha(read(lists)),'29f5ab38ec311f4edf8fab5fa978fd708e449c86d91b62ab7d849224379722bb')
assert.equal(sha(read(join(three,'src/Three.Core.js'))),'7058d79a1e5b06173401fbe79d331c4af4c73198c74add964771b5bd7f1afd1b')
assert.equal(createRequire(envFile)('@napi-rs/canvas/package.json').version,'0.1.100')
assert.equal(sha(read(join(root,'dom.json'))),pin.dom)
const web=resolve(process.argv[6],'web')
function verifyFileSet(){
 const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
  const path=join(web,name),s=lstatSync(path)
  assert(!s.isSymbolicLink())
  return s.isFile()?[{name,bytes:s.size,sha256:sha(read(path))}]:[]
 })
 assert.equal(files.length,101)
 assert.equal(sha(J(files)),pin.observed)
 return files.find(f=>/^assets\/index-.*\.js$/.test(f.name)).name
}
const entry=pathToFileURL(join(web,verifyFileSet()))
const raw=read(entry,'utf8')
for(const t of ['windstars.base.journal.','m04Windward','m04Roost','m04Aerie','m04Brook','m04Cascade','windstars.mirror-perf.127k.','windstars.u01-g-m02-unified-copy-v2.'])assert(raw.includes(t),t)
const original=pin.main,plan=sha(raw)
assert.equal(plan,original)
const {host}=await import(envFile)
const env=host(root),el=env.id
Object.assign(globalThis,{innerWidth:844,innerHeight:390,devicePixelRatio:1,matchMedia:q=>({media:q,matches:q==="(pointer:coarse)",addEventListener(){}})})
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
const frames=[],actions=[],run={mode,plan,pin,frames,actions,node:process.version}
let ts
const clock=()=>new Promise(done=>setImmediate(done))
let passes={},stage,loaded=false
const pins=await setup(three,{begin(){},end(){},draw(pass,c,g,m,o,group,from,count,instances,triangles){
 const k=passes[pass]??=[0,0];k[0]++;k[1]+=triangles
}})

init(out,three)
const patch=(s,a,b)=>{assert(s.split(a).length===2,a);return s.replace(a,()=>b)}
let observed=patch(raw,'ww().catch(_6);','globalThis.__boot=ww();')
observed=patch(observed,'function _6(n){','function _6(n){globalThis.failBoot=n;')
observed=patch(observed,'const s=zl("world"),a=new nr(','const s=zl("world"),a=new globalThis.CPUOnly(')
observed=patch(observed,'function C5(O){try{Ea(O)}','globalThis.__snap=()=>({canvas:s,game:P,phys:x,world:A,scene:h,Rap:ln,actor:R,rail:j,quality:d,last:Qt,resolution:c,step:i1,landAt:Qf,block:Zf,yaw:Nl,camera:i});function C5(O){try{Ea(O)}')


run.hooked=sha(observed)
const assets=new URL('assets/',pathToFileURL(join(web,'index.html'))).href
const hook=registerHooks({load(url,ctx,nextLoad){
 const got=nextLoad(url,ctx)
 if(!url.startsWith(assets)||!url.endsWith('.js'))return got
 const file=url.split('/').at(-1),source=Buffer.from(got.source).toString()
 if(url===entry.href){assert.equal(sha(source),original);assert(!loaded);loaded=true}
 const seen=observe(file,url===entry.href?observed:source)
 return seen===source?got:{...got,source:seen}
}})
function raf(at){env.raf(at);if(globalThis.failBoot)throw globalThis.failBoot}
function capture(stage){
 const st=__snap(),{canvas,phys,rail,game,world}=st,a=canvas.c03ReadOnly,s=canvas.__p0SealedRead(),g=canvas.__p0Guard53(),sol=canvas.__p0SolverRead(),yard=JSON.parse(canvas.dataset.m02UnifiedYard||'null')
 assert(st.quality===2&&st.resolution===1&&canvas.width===844&&canvas.height===390)
 assert(g.vehicles===5&&g.lifts===2&&a.bones===65&&a.clips.length===28&&a.courtSkills)
 assert(!rail.mounted()&&!a.busy&&game.health===100&&st.step===1/60)
 if(s.fallback||sol.bypass)run.unexpected={stage,fallback:s.fallback,bypass:sol.bypass}
 assert(s.buffers.length===2&&s.buffers.every(Boolean)&&!s.fallback&&!sol.bypass&&sol.restored===s.steps&&sol.steps===s.steps,JSON.stringify(sol))
 assert(yard&&!yard.routeGrant&&yard.receiver.closed&&yard.receiver.bufferEnabled&&yard.receiver.bufferSolid&&!yard.receiver.authority&&!yard.receiver.donorMounted)
 assert(phys.capsule.isEnabled()&&s.active>0)
 assert.equal(a.renderer.calls,Object.values(passes).reduce((v,k)=>v+k[0],0))
 assert.equal(a.renderer.triangles,Object.values(passes).reduce((v,k)=>v+k[1],0))
 const f={stage,steps:s.steps,restored:sol.restored,layer:world.layer(game.p),p:game.p.toArray(),grounded:a.grounded,anim:a.anim,
  quality:st.quality,resolution:st.resolution,size:[canvas.width,canvas.height],renderer:a.renderer,passes,
  colliders:a.colliders,bodies:a.bodies,sealed:s.total,active:s.active,queries:s.queries,vehicles:g.vehicles,lifts:g.lifts,
  buffers:s.buffers,bones:a.bones,clips:a.clips.length,closed:true,authority:false}
 f.masked=sol.masked
 f.activated=sol.activated
 f.localState=canvas.__p0LocalRead?.()?.fallback
 f.rail=[yard.routeGrant,!!yard.receiver.closed,!!yard.receiver.bufferSolid,!!yard.receiver.bufferEnabled,!!yard.receiver.authority,!!yard.receiver.donorMounted]
 f.fullIndexes=s.fullIndexes;f.local=canvas.__p0LocalRead?.()?.local
 f.window=sol

 assert.equal(a.bodies,627)
 assert.equal(g.kinematic,608)
 assert.equal(g.fallbacks,0);assert.equal(g.dynamics,18)
 f.bodyRoster=g.bodies;f.groups=g.groups;f.dock=canvas.__p0DockSweepRead()
 f.changes=s.changes;f.scans=s.scans
 f.yaw=st.yaw;f.camera=st.camera.position.toArray();f.yard=sha(canvas.dataset.m02UnifiedYard);frames.push(f);passes={}
 console.log(mode,stage,f.steps,f.layer,f.p.map(r),f.grounded,a.renderer.calls)
 return f
}
function click(id){
 const x=el(id)
 assert(x?.isConnected&&!x.disabled&&typeof x.onclick==='function',id)
 actions.push([id,frames.at(-1).steps])
 x.click()
}

async function frame(k,inspect=false){
 next(k,inspect);raf(ts+=100);await clock();return capture(k)
}
async function walk(k){
 const before=frames.at(-1).p
 actions.push(['down','KeyW',frames.at(-1).steps])
 globalThis.onkeydown(new KeyboardEvent('keydown',{code:'KeyW'}))
 try{for(let i=1;i<=5;i++)await frame(k+'-walk-'+i,i===5)}
 finally{globalThis.onkeyup(new KeyboardEvent('keyup',{code:'KeyW'}));actions.push(['up','KeyW',frames.at(-1).steps])}
 const stopped=await frame(k+'-release')
 assert(before[2]-stopped.p[2]>.6)
}
async function launch(){
 next('birth')
 await clock()
 await import(entry.href);await globalThis.__boot;await clock()
 ts=__snap().last+100;raf(ts)
 for(let i=0;i<500&&document.body.dataset.ready!=='1';i++){await clock();if(globalThis.failBoot)throw globalThis.failBoot}
 assert.equal(document.body.dataset.ready,'1')
 const birth=capture('birth')
 assert(Math.hypot(birth.p[0],birth.p[2]-115)<.1&&birth.layer==='L0'&&birth.steps===6)
 assert.equal(checks,0)
 click('settings');assert.equal(el('quality').selectedIndex,2)
 if(el('adaptive').checked)el('adaptive').click()
 assert(!el('adaptive').checked);click('close')
 ts=__snap().last
 await frame('meadow-idle',true)
 await walk('meadow')
 next('travel')
 click('map');await clock()
 const dialog=document.querySelector('dialog')
 assert(dialog.open&&el('title').textContent.startsWith('自由传送'))
 const tab=el('layerNav').children.find(t=>t.dataset.layer==='L-1')
 assert(tab?.isConnected&&!tab.disabled);actions.push(['layer','L-1']);tab.click()
 click('windstars.base.strata.crystal')
 assert(!dialog.open)
 ts=__snap().last
 const arrival=await frame('cave-land',true)
 assert.equal(arrival.layer,'L-1')
 await frame('cave-idle',true)
 await walk('cave')
 hook.deregister()
 assert.equal(checks,1);assert(!env.errors.length&&!globalThis.failBoot)
 run.checks=checks;run.webAfter=verifyFileSet()
 run.result=report()
 assert.equal(run.result.snapshots.length,5)
 for(const s of run.result.snapshots){
  const f=frames.find(f=>f.stage===s.site)
  assert.equal(s.step,f.steps);assert.equal(s.registered,f.colliders)
  assert.equal(s.masked,f.masked);assert.equal(s.forgeActive,f.active)
 }
 Object.assign(run,{pins,viewport:[844,390,1],quality:2,adaptive:!!el('adaptive').checked})
 write(join(out,'route.json'),J(run)+'\n',{flag:'wx'})
 console.log('end',frames.length,frames.at(-1).steps,run.result.snapshots.map(s=>[s.site,s.registered,s.on,s.masked]))
}
try{await launch();process.exit(0)}
catch(e){console.error(String(e.stack||e).slice(0,1400));process.exit(1)}
