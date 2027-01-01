// Verified delivery, stock asset loads, Rapier and original main loop. Only WebGL output uses CPU lists.
import {readFileSync as read,writeFileSync as write,readdirSync,lstatSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire,registerHooks} from 'node:module'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {proof} from './evidence.mjs'
const sha=x=>createHash('sha256').update(x).digest('hex')
import {loadavg} from 'node:os'
const [root,three,helper,out]=process.argv.slice(2,6).map(x=>resolve(x))
const mode=process.argv[7],B=mode==='B',J=JSON.stringify
assert(['A1','B','A2'].includes(mode))
const pin=B?{observed:'632e526ae914aebd2d3ef11fade772e1ce13e0e7a3fae42c3d5f3c5c1ba53f07',main:'2b356d56167e2547c419185bd02802bed7a157f2d858f5dab114b0d9a68f8253',dom:'007a2ee9141636f77d297f078dd5044567a080e66828bde192ab75802f8d8c0e'}:{observed:'0422212c037701cba183826049e1f759498144af41b561bfd7d8882b89f4dd56',main:'aa03347e807bd4dd7d4693b4d4e5ecfd74b9edc222cfdc4761737c16d09d550c',dom:'7a367ecd0873a7c688f69c19d759051d0baece6b6bef52c9d04a3f052386ecfc'}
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
const original=pin.main,plan=sha(raw)
assert.equal(plan,original)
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
const frames=[],actions=[],run={mode,plan,pin,frames,actions,node:process.version}
let ts
const clock=()=>new Promise(done=>setImmediate(done))
let passes={}
await setup(three,{begin(){},end(){},draw(pass,c,g,m,o,group,from,count,instances,triangles){
 const k=passes[pass]??=[0,0,0];k[0]++;k[1]+=triangles
 if(m.name==='valley-floor')k[2]++
}})
// Timed production entry. One hook around simulate(dt), another around only
// the native physics pipeline, excluding both mask loops and query updates.
const solver=pathToFileURL(join(web,'assets/p0-owner53-DwjTtmW_.js')).href
const members=[],steps=[],solves=[],callbacks=[]
let stage,phase,loaded=false
const begin=()=>[process.threadCpuUsage(),performance.now()]
const delta=([t,w])=>{const ms=performance.now()-w,c=process.threadCpuUsage(t);return [r(ms),(c.user+c.system)/1000]}
const stepName=(k,v)=>{stage=k;phase=v}
let sim,phys
globalThis.__sim0=()=>{sim=begin()}
globalThis.__sim1=()=>steps.push([stage,...delta(sim)])
globalThis.__pp0=()=>{phys=begin()}
globalThis.__pp1=(n,k)=>solves.push([n,stage,k,...delta(phys)])
globalThis.__observe53=c=>members.push(c)
const patch=(s,a,b)=>{assert(s.split(a).length===2,a);return s.replace(a,()=>b)}
let observed=patch(raw,'cw().catch(z6);','globalThis.__boot=cw();')
observed=patch(observed,'function z6(n){','function z6(n){globalThis.failBoot=n;')
observed=patch(observed,'const s=zl("world"),i=new Ka(','const s=zl("world"),i=new globalThis.CPUOnly(')
observed=patch(observed,'function z5(O){try{Ca(O)}','globalThis.__snap=()=>({canvas:s,game:P,phys:v,world:A,scene:d,Rap:ln,actor:R,rail:E,quality:h,last:Zt,resolution:c,step:a1,landAt:Of,block:Df});function z5(O){try{Ca(O)}')
observed=patch(observed,'b.fixed(),La(a1),n0-=a1','b.fixed(),globalThis.__sim0(),La(a1),globalThis.__sim1(),n0-=a1')
run.hooked=sha(observed)
const hook=registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url===solver){
  const s=Buffer.from(got.source).toString()
  assert.equal(sha(s),'1c1043e4c4b1c4dc6d4754e49eaf0a702cf8cee82301abaeaf585499fd2595d3')
  let source=patch(s,'e.forEachCollider(x=>{if(t.has(x.handle))return;','e.forEachCollider(x=>{globalThis.__observe53(x);if(t.has(x.handle))return;')
  source=patch(source,'s(m[q],!1);E()}finally','s(m[q],!1);globalThis.__pp0();E();globalThis.__pp1(c.steps,m.length)}finally')
  run.owner=sha(source)
  return {...got,source}
 }
 if(url!==entry.href)return got
 assert.equal(sha(Buffer.from(got.source)),original)
 assert(!loaded);loaded=true
 return {...got,source:observed}
}})
function raf(at){
 const stamp=begin()
 env.raf(at)
 callbacks.push([stage,...delta(stamp)])
 if(globalThis.failBoot)throw globalThis.failBoot
}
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
 f.masked=sol.masked;f.between=a.colliders-s.total+s.active-5
 f.solver=f.between-sol.masked;f.activated=sol.activated
 f.localState=canvas.__p0LocalRead?.()?.fallback
 f.rail=[yard.routeGrant,!!yard.receiver.closed,!!yard.receiver.bufferSolid,!!yard.receiver.bufferEnabled,!!yard.receiver.authority,!!yard.receiver.donorMounted]
 f.fullIndexes=s.fullIndexes;f.local=canvas.__p0LocalRead?.()?.local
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
async function frame(st,phase,take=false){
 stepName(st,phase,take)
 raf(ts+=100);await clock();return capture(st)
}
async function walk(where){
 const down=frames.at(-1).p
 globalThis.onkeydown(new KeyboardEvent('keydown',{code:'KeyW'}))
 try{for(let k=1;k<=5;k++)await frame(where+'-walk-'+k,where+'-walk',k===1||k===5)}
 finally{globalThis.onkeyup(new KeyboardEvent('keyup',{code:'KeyW'}))}
 const up=frames.at(-1).p
 const d=Math.hypot(down[0]-up[0],down[2]-up[2])
 actions.push(['KeyW',where,5,d]);assert(d>.45)
 await frame(where+'-release',where+'-walk',true)
}
async function visit(stage,layer,id){
 stepName(stage+'-travel','travel')
 click('map');await clock()
 const dialog=document.querySelector('dialog')
 assert(dialog.open&&el('title').textContent.startsWith('自由传送'))
 const tab=el('layerNav').children.find(t=>t.dataset.layer===layer)
 assert(tab?.isConnected&&!tab.disabled,layer);actions.push(['layer',layer]);tab.click()
 click(id)
 assert(!dialog.open,el('ws-travel-note')?.textContent)
 ts=__snap().last
 const first=await frame(stage+'-arrival',stage,true)
 assert.equal(first.layer,layer)
 const f=await frame(stage+'-idle',stage,true)
 assert.equal(f.layer,layer)
}
async function launch(){
 const origin=begin()
 await clock()
 run.loadBefore=loadavg()
 await import(entry.href)
 await globalThis.__boot
 await clock()
 stepName('birth','spawn')
 ts=__snap().last+100;raf(ts)
 for(let i=0;i<500&&document.body.dataset.ready!=='1';i++){await clock();if(globalThis.failBoot)throw globalThis.failBoot}
 assert.equal(document.body.dataset.ready,'1')
 hook.deregister();run.startup=delta(origin)
 const birth=capture('birth')
 assert(Math.hypot(birth.p[0],birth.p[2]-115)<.1&&birth.layer==='L0')
 assert.equal(birth.steps,6)
 assert.equal(birth.renderer.calls,4755);assert.equal(birth.renderer.triangles,6625766)
 click('settings');assert.equal(el('quality').selectedIndex,2)
 if(el('adaptive').checked)el('adaptive').click()
 assert(!el('adaptive').checked);click('close')
 ts=__snap().last
 await frame('meadow-idle','meadow',true)
 await walk('meadow')
 await visit('cave','L-1','windstars.base.strata.crystal')
 await walk('cave')
 await visit('return','L0','site-0')
 assert(!env.errors.length&&!globalThis.failBoot)
 assert.equal(checks,1)
 run.webAfter=verifyFileSet()
 run.steps=steps;run.solves=solves;run.callbacks=callbacks
 run.routeMemory=process.memoryUsage()
 run.peakKiB=process.resourceUsage().maxRSS
 run.loadAfter=loadavg()
 assert.equal(solves.length,frames.at(-1).steps)
 assert.equal(steps.length,callbacks.length*6);assert.equal(solves.length,steps.length+2)
 write(join(out,'durations.json'),J(run)+'\n',{flag:'wx'})
 run.evidence=await proof(__snap(),members,resolve(process.argv[8]),out,B)
 assert(!__snap().canvas.__p0SealedRead().fallback)
 assert(!__snap().canvas.__p0SolverRead().bypass)
 write(join(out,'route.json'),J(run)+'\n',{flag:'wx',mode:0o600})
}
try{await launch();process.exit(0)}
catch(e){console.error(String(e.stack||e).slice(0,1250));process.exit(1)}
