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
const mode=process.argv[7],J=JSON.stringify
assert(['A1','B','A2'].includes(mode))
const pin=JSON.parse(read(join(root,'pins.json')))[mode[0]]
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
const startClock=()=>[process.threadCpuUsage(),performance.now()]
const elapsed=([cpu,wall])=>{const t=performance.now()-wall,c=process.threadCpuUsage(cpu);return [r(t),(c.user+c.system)/1000]}
const timetable=[],steps=[],pre=[],solves=[],gps=[]
let sim,solver,gate
globalThis.__begin877=()=>{sim=startClock()}
globalThis.__end877=()=>{steps.push([stage,...elapsed(sim)]);gps.push(__snap().game.p.toArray())}
globalThis.__gate877=()=>{gate=startClock()}
globalThis.__done877=()=>{pre.push([stage,...elapsed(gate)])}
globalThis.__solve877=()=>{solver=startClock()}
globalThis.__after877=(n,count)=>{solves.push([stage,...elapsed(solver),n,count])}
const patch=(s,a,b)=>{assert(s.split(a).length===2,a);return s.replace(a,()=>b)}
let observed=patch(raw,'cw().catch(z6);','globalThis.__boot=cw();')
observed=patch(observed,'function z6(n){','function z6(n){globalThis.failBoot=n;')
observed=patch(observed,'const s=zl("world"),a=new Xa(','const s=zl("world"),a=new globalThis.CPUOnly(')
observed=patch(observed,'function z5(O){try{Sa(O)}','globalThis.__snap=()=>({canvas:s,game:P,phys:x,world:A,scene:d,Rap:ln,actor:T,rail:E,quality:h,last:Zt,resolution:c,step:a1,landAt:Vf,block:Of});function z5(O){try{Sa(O)}')
observed=patch(observed,'b.fixed(),Ma(a1),t0-=a1','b.fixed(),globalThis.__begin877(),Ma(a1),globalThis.__end877(),t0-=a1')
run.hooked=sha(observed)
const hook=registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url.endsWith('/'+pin.sealFile)){
  let source=Buffer.from(got.source).toString()
  assert.equal(sha(source),pin.seal)
  source=patch(source,'try{he();const l=d.apply(this,e);','try{globalThis.__gate877();he();globalThis.__done877();const l=d.apply(this,e);')
  run.sealHook=sha(source);return {...got,source}
 }
 if(url.endsWith('/'+pin.ownerFile)){
  let source=Buffer.from(got.source).toString()
  assert.equal(sha(source),pin.owner)
  source=patch(source,'s(m[q],!1);E()}finally','s(m[q],!1);globalThis.__solve877();E();globalThis.__after877(c.steps,m.length)}finally')
  run.ownerHook=sha(source);return {...got,source}
 }
 if(url!==entry.href)return got
 assert.equal(sha(Buffer.from(got.source)),original)
 assert(!loaded);loaded=true
 return {...got,source:observed}
}})
function raf(at){
 const t=startClock()
 env.raf(at)
 timetable.push([stage,...elapsed(t),process.memoryUsage().heapUsed])
 if(globalThis.failBoot)throw globalThis.failBoot
}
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
 f.masked=sol.masked;f.between=a.colliders-s.total+s.active-5
 f.solver=f.between-sol.masked;f.activated=sol.activated
 f.localState=canvas.__p0LocalRead?.()?.fallback
 f.rail=[yard.routeGrant,!!yard.receiver.closed,!!yard.receiver.bufferSolid,!!yard.receiver.bufferEnabled,!!yard.receiver.authority,!!yard.receiver.donorMounted]
 f.fullIndexes=s.fullIndexes;f.local=canvas.__p0LocalRead?.()?.local
 f.window=sol

 assert.equal(a.bodies,mode==='B'?499:627)
 assert.equal(g.kinematic,mode==='B'?480:608)
 assert.equal(g.fallbacks,0);assert.equal(g.dynamics,18)
 f.bodyRoster=g.bodies;f.groups=g.groups;f.dock=canvas.__p0DockSweepRead()
 f.changes=s.changes;f.scans=s.scans
 frames.push(f);passes={}
 console.log(mode,stage,f.steps,f.layer,f.p.map(r),f.grounded,a.renderer.calls)
 return f
}
function click(id){
 const x=el(id)
 assert(x?.isConnected&&!x.disabled&&typeof x.onclick==='function',id)
 actions.push([id,frames.at(-1).steps])
 x.click()
}
async function frame(k){stage=k;raf(ts+=100);await clock();return capture(k)}
async function walk(name){
 const at=frames.at(-1).p
 actions.push(['down','KeyW',frames.at(-1).steps])
 globalThis.onkeydown(new KeyboardEvent('keydown',{code:'KeyW'}))
 try{await frame(name+'-start');await frame(name+'-run')}
 finally{globalThis.onkeyup(new KeyboardEvent('keyup',{code:'KeyW'}));actions.push(['up','KeyW',frames.at(-1).steps])}
 await frame(name+'-brake')
 await frame(name+'-stand')
 const stop=await frame(name+'-stop')
 assert.equal(stop.anim,'idle');assert(stop.grounded&&at[2]-stop.p[2]>.6)
}
async function launch(){
 const start=performance.now(),base=process.threadCpuUsage()
 await clock()
 await import(entry.href);await globalThis.__boot;await clock()
 stage='birth'
 ts=__snap().last+100;raf(ts)
 for(let i=0;i<500&&document.body.dataset.ready!=='1';i++){await clock();if(globalThis.failBoot)throw globalThis.failBoot}
 assert.equal(document.body.dataset.ready,'1')
 hook.deregister()
 const t=process.threadCpuUsage(base)
 run.boot=[r(performance.now()-start),(t.user+t.system)/1000]
 const birth=capture('birth')
 assert(Math.hypot(birth.p[0],birth.p[2]-115)<.1&&birth.layer==='L0'&&birth.steps===6)
 click('settings');assert.equal(el('quality').selectedIndex,2)
 if(el('adaptive').checked)el('adaptive').click()
 assert(!el('adaptive').checked);click('close')
 ts=__snap().last
 for(let i=2;i<=7;i++)await frame('boot-'+i)
 await frame('surface')
 await frame('pre-W')
 await walk('surface')
 const last=await frame('map-edge');assert(last.steps===90)
 click('map');await clock()
 const dialog=document.querySelector('dialog')
 assert(dialog.open&&el('title').textContent.startsWith('自由传送'))
 const tab=el('layerNav').children.find(t=>t.dataset.layer==='L-1')
 assert(tab?.isConnected&&!tab.disabled);actions.push(['layer','L-1']);tab.click()
 click('windstars.base.strata.crystal')
 assert(!dialog.open)
 ts=__snap().last
 const arrival=await frame('cave-land')
 assert(arrival.steps===97&&arrival.layer==='L-1')
 await walk('cave')
 assert(!env.errors.length&&!globalThis.failBoot)
 assert.equal(checks,1);run.webAfter=verifyFileSet()
 run.peakKiB=process.resourceUsage().maxRSS;run.memory=process.memoryUsage()
 assert.equal(steps.length,126)
 assert.equal(pre.length,127);assert.equal(solves.length,127)
 Object.assign(run,{pins,timetable,steps,pre,solves,gps,viewport:[844,390,1],quality:2,adaptive:!!el('adaptive').checked})
 write(join(out,'route-'+mode+'.json'),J(run)+'\n',{flag:'wx'})
 console.log('end',frames.length,frames.at(-1).steps,pre.length,run.peakKiB)
}
try{await launch();process.exit(0)}
catch(e){console.error(String(e.stack||e).slice(0,1400));process.exit(1)}
