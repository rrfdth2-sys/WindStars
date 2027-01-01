// DryBank 876 CPU/DOM startup. The private QA renderer creates lists only.
import {readFileSync as read,writeFileSync as write,readdirSync,lstatSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {basename} from 'node:path'
import {spawnSync} from 'node:child_process'
import {beforeWorld} from './candidate.mjs'
import {qa,check as readyCheck} from './guard.mjs'
const mode=process.argv[5]??'A'
assert(['A','B'].includes(mode)&&process.argv.length<=7)
const challenge=process.argv[6]==='--challenge'
const unsafeProbe=process.argv[6]==='--counterexample'
assert(process.argv.length<=6||challenge||unsafeProbe)
if(challenge)assert.equal(mode,'B')
if(unsafeProbe)assert(process.argv[1].endsWith('/early.mjs'))
const [root,three,out]=process.argv.slice(2,5).map(k=>resolve(k))
const here=p=>new URL('../'+p,import.meta.url)
const environment=here('p0-mobile-present-20261230/env.mjs')
const lists=here('p0-render-870-20261231/lists.mjs')
const digest=b=>createHash('sha256').update(b).digest('hex'),J=JSON.stringify
const web=join(root,'web'),m=JSON.parse(read(join(root,'trace-build.json')))
assert.equal(m.mode,'stock');assert.equal(m.source,'34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145')
assert.equal(m.raw,'574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee')
assert.equal(m.observed,'42fb21e8c92f15e023248c3151ecbd667f4f5478672e839b62752490dc49158b')
assert.equal(digest(read(join(root,'dom.json'))),'8eaa0f4a3757def19ce2765f142e0bc034b0d5a44de855d8df55ef3c0a7a141a')
assert.equal(digest(read(environment)),'c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086')
const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
 const path=join(web,name),s=lstatSync(path)
 assert(!s.isSymbolicLink())
 return s.isFile()?[{name,bytes:s.size,sha256:digest(read(path))}]:[]
})
assert.equal(digest(J(files)),m.observed)
const launch=files.filter(f=>/^assets\/index-.*\.js$/.test(f.name))
assert.equal(files.length,101);assert.equal(launch.length,1)
const {host}=await import(environment.href),env=host(root),el=env.id
assert.equal(digest(read(lists)),'29f5ab38ec311f4edf8fab5fa978fd708e449c86d91b62ab7d849224379722bb')
assert.equal(digest(read(join(three,'src/Three.Core.js'))),'7058d79a1e5b06173401fbe79d331c4af4c73198c74add964771b5bd7f1afd1b')

Object.assign(globalThis,{innerWidth:1280,innerHeight:720,devicePixelRatio:1,matchMedia:q=>({media:q,matches:false,addEventListener(){}})})
const ui=globalThis.HTMLElement.prototype
if(!('firstChild'in ui))Object.defineProperty(ui,'firstChild',{get(){return this.children[0]}})
const originalFetch=globalThis.fetch
assert.equal(localStorage.length,0)
let probes=0
globalThis.fetch=async(r,o)=>{
 const url=new URL(typeof r==='string'?r:r.url??r,location.href)
 if(url.href==='https://appassets.androidplatform.net/__windstars_installed_build.json'){
  probes++;return new Response(null,{status:204})
 }
 return originalFetch(r,o)
}
const times=[],pulse=[],frames=[],draws={}
let epoch=0,startT,startC
const ms=()=>+(performance.now()-startT).toFixed(3)
const cpu=()=>{let v=process.threadCpuUsage(startC);return (v.user+v.system)/1000}
const timerEvents=[],actions=[]
function clickMeter(where){
 const run=el('ws-full-perf-run')
 assert(run?.isConnected&&!run.disabled)
 const row={where,ready:document.body.dataset.ready==='1',before:run.textContent}
 run.addEventListener('click',e=>row.trusted=e.isTrusted,{once:true})
 run.click()
 row.after=run.textContent;actions.push(row)
 assert.equal(row.trusted,false)
 if(!row.ready)assert.equal(row.before,row.after)
}
function mark(k){
 if(k==='terrain'||k==='world'){
  const queued=ms()
  setTimeout(()=>{
   timerEvents.push({sent:k,queued,received:ms(),last:times.at(-1)[0],loading:!!el('loading')?.isConnected,ready:document.body.dataset.ready==='1',input:typeof globalThis.onkeydown==='function',rafExposed:typeof globalThis.__snap==='function'})
   if(challenge)clickMeter(k)
  },0)
 }
 times.push([k,ms(),cpu(),epoch])
}
globalThis.__obs=mark
globalThis.__wat=(k,p)=>{mark('request.'+k);p.then(()=>mark('resolve.'+k),()=>mark('reject.'+k));return p}
const {setup}=await import(lists.href)
await setup(three,{
 begin(pass){mark(pass+'List')},
 draw(pass,cam,g,mat,obj,group,lo,n,instances,tris){let a=draws[pass]??=[0,0];a[0]++;a[1]+=tris},
 end(pass){mark(pass+'End')}
})
const applied={},table=JSON.parse(read(new URL('offsets.json',import.meta.url))),injected=[]
const transform=(s,ops,arm)=>{
 for(let [idx,kind,tag,n] of ops.slice().sort((a,b)=>b[0]-a[0])){
  const k=JSON.stringify(tag),fn='globalThis.__obs('+k+')',orig=s.slice(idx,idx+(n||0))
  const add=kind==='gate'?(unsafeProbe?'':qa(arm).listener):kind==='watch'?'globalThis.__wat('+k+','+orig+')':kind==='expr'?'('+(tag==='world'?qa(arm).seam:'')+fn+','+orig+')':fn+(kind==='comma'?',':';')
  s=s.slice(0,idx)+add+s.slice(idx+(n||0))
 }
 return s
}
for(const [name,e] of Object.entries(table)){
 let input=read(join(web,'assets',name),'utf8');assert.equal(digest(input),e.sha)
 if(name===basename(launch[0].name)){
  assert.equal(input.slice(726821,726824),'if(')
  e.m.push([726821,'gate','preReady'])
 }
 const stock=transform(input,e.m,false),trial=transform(input,e.m,true)
 const changed=e.m.filter(([i,k,t])=>t==='world')
 if(name===basename(launch[0].name)){
  assert.equal(changed.length,1)
  const land='globalThis.__obs("world"),'
  assert.equal(stock.split(land).length,2)
  assert(beforeWorld(true).startsWith('await new Promise(')&&!beforeWorld())
  assert.notEqual(stock,trial)
  const ref=stock.replace(land,beforeWorld(true)+land)
  assert.equal(digest(stock),'342c79d63bd5b159b7a62015d7393c65493eba5534c449d818d2acfa1cd6568e')
  assert.equal(digest(ref),'d8b61be3ef707816137b25c09b5b8cd4a548da8bc3bc36d382c4c574425e1893')
  assert.equal(ref.includes(readyCheck),false)
  assert.equal(unsafeProbe?ref:ref.slice(0,726821)+readyCheck+ref.slice(726821),trial)
 }else assert.equal(stock,trial)
 e.stock=digest(stock);e.trial=digest(trial)
 const check=spawnSync(process.execPath,['--input-type=module','--check'],{input:mode==='B'?trial:stock,maxBuffer:3e6})
 if(check.status!==0){console.error(check.stderr.toString().slice(-520));process.exit(2)}
}
const hook=registerHooks({load(url,ctx,next){
 const res=next(url,ctx),key=basename(url),e=table[key]
 if(!e)return res
 const src=Buffer.from(res.source).toString()
 assert.equal(digest(src),e.sha);injected.push(key)
 const source=transform(src,e.m,mode==='B')
 const loaded=digest(source)
 assert.equal(loaded,mode==='B'?e.trial:e.stock)
 applied[key]={loaded,stock:e.stock,trial:e.trial}
 return {...res,source}
}})
const wait=()=>new Promise(r=>setImmediate(r))
const beat=()=>{pulse.push([ms(),cpu(),times.length]);epoch++}
function capture(stage){
 const st=__snap(),{canvas,phys,rail,game}=st,a=canvas.c03ReadOnly,s=canvas.__p0SealedRead(),g=canvas.__p0Guard53(),sol=canvas.__p0SolverRead(),y=JSON.parse(canvas.dataset.m02UnifiedYard||'null')
 assert.equal(st.quality,2);assert.equal(st.resolution,1)
 assert(g.vehicles===5&&g.lifts===2&&a.bones===65&&a.clips.length===28&&a.courtSkills)
 assert(!rail.mounted()&&!a.busy&&game.health===100&&st.step===1/60)
 assert(s.buffers.length===2&&s.buffers.every(Boolean)&&!s.fallback&&!sol.bypass&&sol.restored===s.steps&&sol.steps===s.steps)
 if(!y)assert(stage==='birth'&&s.steps===0,'missing published yard tick')
 else assert(!y.routeGrant&&y.receiver.closed&&y.receiver.bufferEnabled&&y.receiver.bufferSolid&&!y.receiver.authority&&!y.receiver.donorMounted)
 assert(phys.capsule.isEnabled())
 assert(!s.fallback&&s.active>0)
 const d=structuredClone(draws)
 for(let k in draws)delete draws[k]
 assert.equal(a.renderer.calls,Object.values(d).reduce((v,k)=>v+k[0],0))
 assert.equal(a.renderer.triangles,Object.values(d).reduce((v,k)=>v+k[1],0))
 frames.push({stage,receiver:y?'safe':'beforeFirstTick',p:a.p,grounded:a.grounded,anim:a.anim,quality:st.quality,resolution:st.resolution,
  size:[canvas.width,canvas.height],renderer:a.renderer,passes:d,bones:a.bones,clips:a.clips.length,
  colliders:a.colliders,bodies:a.bodies,active:s.active,sealed:s.total,vehicles:g.vehicles,lifts:g.lifts,steps:s.steps,restored:sol.restored,buffers:s.buffers,queries:s.queries})
}
async function run(){
 await wait()
 startC=process.threadCpuUsage();startT=performance.now();mark('import')
 const timer=setInterval(beat,16)
 await import(pathToFileURL(join(web,launch[0].name)));mark('importReturned')
 await globalThis.__boot;mark('bootReturned')
 let ts=__snap().last
 mark('firstRAF');env.raf(ts);mark('firstReturn')
 for(let i=0;i<500&&document.body.dataset.ready!=='1';i++){await wait();if(globalThis.failBoot)throw globalThis.failBoot}
 assert.equal(document.body.dataset.ready,'1')
 mark('readyObserved');clearInterval(timer);beat()
 assert.deepEqual(new Set(injected),new Set(Object.keys(table)))
 hook.deregister()
 capture('birth')
 el('settings').click()
 const high=el('quality')
 high.selectedIndex=2;high.onchange(new Event('change'))
 el('close').click()
 ts=__snap().last
 const kb=k=>{const e=new KeyboardEvent(k,{code:'KeyW'});assert(!e.isTrusted);window['on'+k](e)}
 kb('keydown')
 try{for(let i=1;i<=2;i++){mark('walk'+i);env.raf(ts+=100);capture('walk'+i)}}finally{kb('keyup')}
 mark('release');env.raf(ts+=100);capture('release');mark('end')
 assert(Math.hypot(frames[0].p[0],frames[0].p[2]-115)<.1)
 assert(Math.hypot(frames[0].p[0]-frames[2].p[0],frames[0].p[2]-frames[2].p[2])>.05)
 assert(!env.errors.length&&!globalThis.failBoot)
 const post={}
 if(challenge){
  assert.equal(actions.length,2)
  clickMeter('start')
  assert.equal(actions[2].after,'停止记录')
  for(const label of ['record1','record2']){
   env.raf(ts+=100);capture(label)
  }
  clickMeter('stop')
  assert.equal(actions[3].after,'再测 10秒')
  const raw=JSON.parse(el('ws-full-perf-raw').value)
  assert(raw.status==='cancelled'&&raw.frames.length>=1)
  Object.assign(post,{status:raw.status,recorded:raw.frames.length,schema:raw.schema,steps:raw.frames.map(v=>v.steps)})
 }
 const record={mode,challenge,actions,post,guard:digest(read(new URL('guard.mjs',import.meta.url))),applied,timerEvents,node:process.version,stock:m.source,raw:m.raw,observer:m.observed,probe:digest(read(new URL(import.meta.url))),
 overlay:digest(read(new URL('candidate.mjs',import.meta.url))),table:digest(read(new URL('offsets.json',import.meta.url))),loadedCount:env.loaded.size,probes,maxRSSKiB:process.resourceUsage().maxRSS,frames,times,pulse}
 write(out,J(record)+'\n')
 assert(timerEvents.length===2&&timerEvents.every(e=>e.loading&&!e.ready&&!e.input&&!e.rafExposed))
 assert.equal(timerEvents[0].received<times.find(t=>t[0]==='world')[1],mode==='B')
 console.log(J({mode,received:timerEvents[0],ms:times.find(a=>a[0]==='readyObserved'),maxGap:Math.max(...pulse.map((v,i)=>v[0]-(pulse[i-1]?.[0]||0))),steps:frames.map(x=>x.steps),loaded:env.loaded.size}))
}
try{await run();process.exit(0)}catch(e){
 console.error(times.slice(-6),frames.length,String(e?.stack??e).slice(-850))
 if(times.length)write(out+'.partial',J({times,pulse,frames,timerEvents})+'\n')
 process.exit(1)
}
