// Verified delivery, stock asset loads, Rapier and original main loop. Only WebGL output uses CPU lists.
import {readFileSync as read,writeFileSync as write,readdirSync,lstatSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire,registerHooks} from 'node:module'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {PerformanceObserver} from 'node:perf_hooks'
const sha=x=>createHash('sha256').update(x).digest('hex')
import {loadavg} from 'node:os'
const [root,three,helper,out]=process.argv.slice(2,6).map(x=>resolve(x))
const mode=process.argv[7],B=mode==='B',J=JSON.stringify
assert(['A1','A2','B'].includes(mode))
const pin=B?{observed:'880088d872e0b84eaca61d9682032104ba754f6eb8a38f79bc5bb093108b0651',main:'84e27adf1dbc33325b18f0eb3f16e60a938eebee63d655b1bd714b124e54dec0',dom:'8b115854ee34282e9bc612eabb367330a741387d04e547d08ad6fa30e416046f'}:{observed:'b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1',main:'201178811fd5b4b79c0adefdb4a59d0d1a6900693efd51867e9442381c4f7a5c',dom:'8b115854ee34282e9bc612eabb367330a741387d04e547d08ad6fa30e416046f'}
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
const solver=pathToFileURL(join(web,B?'assets/p0-owner53-Cy80BQ6W.js':'assets/p0-owner53-DwjTtmW_.js')).href
const members=[],steps=[],solves=[],callbacks=[]
let stage,phase,loaded=false
const begin=()=>[process.threadCpuUsage(),performance.now()]
const delta=([t,w])=>{const ms=performance.now()-w,c=process.threadCpuUsage(t);return [r(ms),(c.user+c.system)/1000]}
const stepName=(k,v)=>{stage=k;phase=v}
let sim,phys

const pres=[],events=[],gc=[],gps=[]
const obs=new PerformanceObserver(list=>{for(const e of list.getEntries())gc.push([r(e.startTime),r(e.duration),e.detail.kind,e.detail.flags])})
obs.observe({entryTypes:['gc']})
let pre,simStart
globalThis._p0=()=>{pre=begin()}
globalThis._p1=()=>{pres.push([stage,...delta(pre),r(pre[1])])}
globalThis.__sim0=()=>{sim=begin();simStart=performance.now()}
globalThis.__sim1=()=>{
 steps.push([stage,...delta(sim),r(simStart)]);simStart=0;const p=__snap().game.p.toArray();gps.push(p)
 if(!firstExposed&&stage==='press-1'&&Math.hypot(p[0]-frames[0].p[0],p[2]-frames[0].p[2])>.0001){
  firstExposed=steps.length;__landStage('firstMotion')
 }
}
globalThis.__pp0=()=>{phys=begin()}
globalThis.__pp1=(n,k)=>solves.push([n,stage,k,...delta(phys)])
const patch=(s,a,b)=>{assert(s.split(a).length===2,a);return s.replace(a,()=>b)}
let observed=patch(raw,'cw().catch(z6);','globalThis.__boot=cw();')
observed=patch(observed,'function z6(n){','function z6(n){globalThis.failBoot=n;')
observed=patch(observed,'const s=zl("world"),a=new Xa(','const s=zl("world"),a=new globalThis.CPUOnly(')
observed=patch(observed,'function z5(O){try{Sa(O)}','globalThis.__snap=()=>({canvas:s,game:P,phys:x,world:A,scene:d,Rap:ln,actor:T,rail:E,quality:h,last:Zt,resolution:c,step:a1,landAt:Vf,block:Of});function z5(O){try{Sa(O)}')
observed=patch(observed,'b.fixed(),Ma(a1),t0-=a1','b.fixed(),globalThis.__sim0(),Ma(a1),globalThis.__sim1(),t0-=a1')

const segments=[],timeline=[]
let origin,visits=0,firstExposed
globalThis.__landStage=label=>{
 const [ms,cpuMS]=delta(origin)
 timeline.push([label,ms,cpuMS,!!document.getElementById('loading'),document.body?.dataset?.ready==='1'])
}
globalThis.__treeUse=()=>{if(!(visits++))__landStage('firstTreeUse')}

let measure
globalThis.__cut=label=>{
 const w=performance.now(),c=process.threadCpuUsage()
 if(label!=="start"&&measure)segments.push([label,r(w-measure[0]),(c.user+c.system-measure[1])/1000])
 measure=[w,c.user+c.system]
}
globalThis.__treeCost=(fn,a,b)=>{
 assert(!run.tree)
 __landStage('treeStart')
 const start=begin(),result=fn(a,b)
 run.tree=delta(start);__landStage('treeReady')
 assert(result&&a.length===527&&b.byHandle.size===7784)
 return result
}
observed=patch(observed,'b.simBegin(),','__cut("enter"),b.simBegin(),')
observed=patch(observed,'b.simEnd();','b.simEnd();__cut("steps");')
observed=patch(observed,'v(i.position.x,i.position.z,h),z(i.position.x,i.position.z,h,i.position.y,i.zoom),gl.forEach(',
'__cut("presentation"),v(i.position.x,i.position.z,h),__cut("eco"),z(i.position.x,i.position.z,h,i.position.y,i.zoom),__cut("cover"),gl.forEach(')
observed=patch(observed,'b.renderBegin(),','__cut("hud"),b.renderBegin(),')
observed=patch(observed,'a.render(d,i),J.active()', '__cut("mirror"),a.render(d,i),__cut("list"),J.active()')
observed=patch(observed,'b.end(O),','b.end(O),__cut("post"),')
observed=patch(observed,'document.body.dataset.ready="1",g?.then(', 'document.body.dataset.ready="1",__landStage("readyFlag"),g?.then(')
observed=patch(observed,'zl("loading")?.remove(),','__landStage("beforeRemove"),zl("loading")?.remove(),__landStage("afterRemove"),')
observed=patch(observed,'function z5(O){try{Sa(O)}','function z5(O){try{if(!globalThis.__hasFrame){globalThis.__hasFrame=true;__landStage("firstCallback")}Sa(O)}')
run.hooked=sha(observed)
const hook=registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url.endsWith(B?'/sealed-cells-BXDsuuEO.js':'/sealed-cells-DqABIJqB.js')){
  let source=Buffer.from(got.source).toString()
  assert.equal(sha(source),B?'40dc2b81e7d1d3aeddc99383dd9cd320868ef16ae0b5f1459e81b30388862254':'5e23373cf818f5d1991be21024f29e9f6400853216f625ac61a469f517ca7ca3')
  source=B?patch(source,'try{s();const c=v.apply(this,t);','try{_p0();s();_p1();const c=v.apply(this,t);'):patch(source,'try{he();const l=d.apply(this,e);','try{_p0();he();_p1();const l=d.apply(this,e);')
  if(B)source=patch(source,'Z=x&&we&&z?ut(l,z):void 0','Z=x&&we&&z?__treeCost(ut,l,z):void 0')
  if(B){
   source=patch(source,'function ht(n,r){if(!he)return;', 'function ht(n,r){__landStage("arm");if(!he)return;')
   source=patch(source,'he.delete(e);const{cells:', 'he.delete(e);__landStage("taken");const{cells:')
   source=patch(source,'function w(o,h,F,P,x,I,y=0){const k=[];', 'function w(o,h,F,P,x,I,y=0){__treeUse();const k=[];')
   source=patch(source,'if(f.fallback||s(),f.fallback||!x&&l.every', 'if(f.fallback||(__landStage("preStart"),s(),__landStage("preDone")),f.fallback||!x&&l.every')
   source=patch(source,'f.last="armed",lt(n,r,', 'f.last="armed",__landStage("armed"),lt(n,r,')
  }else{
   source=patch(source,'function dt(n,r){if(!de)return;', 'function dt(n,r){__landStage("arm");if(!de)return;')
   source=patch(source,'de.delete(t);const{cells:', 'de.delete(t);__landStage("taken");const{cells:')
   source=patch(source,'if(h.fallback||he(),h.fallback||!C&&u.every', 'if(h.fallback||(__landStage("preStart"),he(),__landStage("preDone")),h.fallback||!C&&u.every')
   source=patch(source,'h.last="armed",at(n,r,', 'h.last="armed",__landStage("armed"),at(n,r,')
  }
  run.seal=sha(source);return {...got,source}
 }
 if(url===solver){
  let source=Buffer.from(got.source).toString()
  assert.equal(sha(source),B?'a2fdfe68acebfc1b4879c348160c2ad87889a531e30e3c6de680e83710a4c80d':'1c1043e4c4b1c4dc6d4754e49eaf0a702cf8cee82301abaeaf585499fd2595d3')
  source=B?patch(source,'s(h[H],!1);E()}finally','s(h[H],!1);globalThis.__pp0();E();globalThis.__pp1(d.steps,h.length)}finally'):patch(source,'s(m[q],!1);E()}finally','s(m[q],!1);globalThis.__pp0();E();globalThis.__pp1(c.steps,m.length)}finally')
  run.owner=sha(source);return {...got,source}
 }
 if(url!==entry.href)return got
 assert.equal(sha(Buffer.from(got.source)),original)
 assert(!loaded);loaded=true
 return {...got,source:observed}
}})
function raf(at){
 const stamp=begin()
 __cut("start");env.raf(at);__cut("exit")
 callbacks.push([stage,...delta(stamp)])
 if(globalThis.failBoot)throw globalThis.failBoot
}
function capture(stage){
 const st=__snap(),{canvas,phys,rail,game,world}=st,a=canvas.c03ReadOnly,s=canvas.__p0SealedRead(),g=canvas.__p0Guard53(),sol=canvas.__p0SolverRead(),yard=JSON.parse(canvas.dataset.m02UnifiedYard||'null')
 assert(st.quality===2&&st.resolution===1&&canvas.width===1280&&canvas.height===720)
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
 events.push({stage,guard:g,dock:canvas.__p0DockSweepRead?.(),mine:canvas.__p0Dock55?.(),state:s})
 frames.push(f);passes={}
 console.log(mode,stage,f.steps,f.layer,f.p.map(r),f.grounded,a.renderer.calls)
 return f
}
async function launch(){
 origin=begin()
 __landStage("start")
 await clock()
 run.loadBefore=loadavg()
 await import(entry.href)
 await globalThis.__boot
 __landStage("bootResolved")
 await clock()
 stepName('birth','spawn')
 ts=__snap().last+100;raf(ts);__landStage("birthCallbackReturned")
 for(let i=0;i<500&&document.body.dataset.ready!=='1';i++){await clock();if(globalThis.failBoot)throw globalThis.failBoot}
 assert.equal(document.body.dataset.ready,'1')
 hook.deregister();run.startup=delta(origin)
 const birth=capture('birth')
 assert(Math.hypot(birth.p[0],birth.p[2]-115)<.1&&birth.layer==='L0')
 assert.equal(birth.steps,6)
 assert.equal(birth.renderer.calls,4755);assert.equal(birth.renderer.triangles,6625766)

 __landStage('readyObserved')
 assert(!document.getElementById('loading'))
 const click=id=>{const el=env.id(id);assert(el?.isConnected&&!el.disabled);el.click()}
 const adaptive=!!el('adaptive').checked
 click('settings');assert.equal(el('quality').selectedIndex,2)
 if(el('adaptive').checked)click('adaptive')
 assert(!el('adaptive').checked)
 click('close')
 ts=__snap().last
 __landStage('highConfirmed')
 const first=begin()
 const advance=async k=>{stepName(k,'post');raf(ts+=100);await clock();return capture(k)}
 try{
  __landStage('press')
  globalThis.onkeydown(new KeyboardEvent('keydown',{code:'KeyW'}))
  for(let i=1;i<=4;i++){
   const f=await advance('press-'+i)
   if(i===1){__landStage('firstMoveReturned');assert(Math.abs(f.p[2]-birth.p[2])>.03)}
  }
 }finally{globalThis.onkeyup(new KeyboardEvent('keyup',{code:'KeyW'}));__landStage('release')}
 for(let i=1;i<=4;i++)await advance('released-'+i)
 __landStage('done')
 run.inputWindow=delta(first)
 await clock();await clock();obs.disconnect()
 const tag=t=>timeline.filter(x=>x[0]===t)
 assert.equal(tag('arm').length,2);assert.equal(tag('taken').length,1)
 assert.equal(tag('treeReady').length,+B);assert.equal(tag('firstTreeUse').length,+B)
 assert.equal(tag('preStart').length,1);assert.equal(tag('readyFlag').length,1)
 assert.equal(tag('beforeRemove')[0][3],true);assert.equal(tag('afterRemove')[0][3],false)
 assert.equal(tag('readyFlag')[0][4],true)
 if(B)assert(tag('treeStart')[0][3]&&tag('treeReady')[0][1]<tag('firstTreeUse')[0][1]&&tag('firstTreeUse')[0][1]<tag('firstCallback')[0][1])
 assert.equal(frames.length,9);assert.equal(pres.length,54);assert.equal(gps.length,54)
 assert.equal(segments.length,90);assert(firstExposed>6&&firstExposed<=12)
 assert(frames.every(f=>f.grounded&&f.layer==='L0')&&!env.errors.length&&checks===1)
 assert(frames.at(-1).anim==='idle'&&Math.abs(frames.at(-1).p[2]-birth.p[2])>1)
 Object.assign(run,{pres,gc,events,gps,solves,steps,callbacks,segments,timeline,firstExposed,visits,adaptive,
   peakKiB:process.resourceUsage().maxRSS,routeMemory:process.memoryUsage(),loadAfter:loadavg(),webAfter:verifyFileSet()})
 write(join(out,'cold.json'),J(run)+'\n',{flag:'wx'})
 console.log('cold',mode,run.tree,timeline)
}
try{await launch();process.exit(0)}
catch(e){console.error(String(e.stack||e).slice(0,1400));process.exit(1)}
