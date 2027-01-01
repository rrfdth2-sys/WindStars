// Verified delivery, stock asset loads, Rapier and original main loop. Only WebGL output uses CPU lists.
import {readFileSync as read,writeFileSync as write,readdirSync,lstatSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire,registerHooks} from 'node:module'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {PerformanceObserver} from 'node:perf_hooks'
import {once} from 'node:events'
const sha=x=>createHash('sha256').update(x).digest('hex')
import {loadavg} from 'node:os'
const [root,three,helper,out]=process.argv.slice(2,6).map(x=>resolve(x))
const mode=process.argv[7],B=mode==='B',J=JSON.stringify
assert(['A1','B','A2'].includes(mode))
const pin=B?{observed:'6b4416dbb830a7a8e81ea7b2559bddc38bd1d0f5a9ad06464b48cc5acb3d7b74',main:'673a55939b99fb14b2047d035c54b7fa77343baff15422baaa5d9e18ddbc8b23',dom:'8b115854ee34282e9bc612eabb367330a741387d04e547d08ad6fa30e416046f'}:{observed:'b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1',main:'201178811fd5b4b79c0adefdb4a59d0d1a6900693efd51867e9442381c4f7a5c',dom:'8b115854ee34282e9bc612eabb367330a741387d04e547d08ad6fa30e416046f'}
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
const solver=pathToFileURL(join(web,B?'assets/p0-owner53--ftC8A9S.js':'assets/p0-owner53-DwjTtmW_.js')).href
const members=[],steps=[],solves=[],callbacks=[]
let stage,phase,loaded=false
const begin=()=>[process.threadCpuUsage(),performance.now()]
const delta=([t,w])=>{const ms=performance.now()-w,c=process.threadCpuUsage(t);return [r(ms),(c.user+c.system)/1000]}
const stepName=(k,v)=>{stage=k;phase=v}
let sim,phys,post,stages=[],gc=[],beforeMask,afterMask,stepClass,stepId
const watch=new PerformanceObserver(l=>{for(const e of l.getEntries())gc.push([r(e.startTime),r(e.duration),e.detail.kind,e.detail.flags])})
watch.observe({entryTypes:['gc']})
globalThis.__sim0=()=>{sim=begin()}
globalThis.__sim1=()=>{steps.push([stage,...delta(sim),r(sim[1])]);if(post)post()}
globalThis.__pre=(id,k)=>{stepId=id;stepClass=k;beforeMask=begin()}
globalThis.__pp0=()=>{stages.push([stepId,stage,stepClass,...delta(beforeMask)]);phys=begin()}
globalThis.__pp1=(n,k)=>{solves.push([n,stage,k,...delta(phys)]);afterMask=begin()}
globalThis.__leave=k=>stages.push([stepId,stage,k,...delta(afterMask)])
globalThis.__observe53=c=>members.push(c)
const patch=(s,a,b)=>{assert(s.split(a).length===2,a);return s.replace(a,()=>b)}
function observe(s){
 let t=patch(s,B?'hw().catch(C6);':'cw().catch(z6);',B?'globalThis.__boot=hw();':'globalThis.__boot=cw();')
 const fail=B?'function C6(n){':'function z6(n){'
 t=patch(t,fail,fail+'globalThis.failBoot=n;')
 t=patch(t,B?'const s=zl("world"),a=new Za(':'const s=zl("world"),a=new Xa(','const s=zl("world"),a=new globalThis.CPUOnly(')
 const render=B?'function C5(O){try{Aa(O)}':'function z5(O){try{Sa(O)}'
 return patch(t,render,(B?'globalThis.__snap=()=>({canvas:s,game:P,phys:v,world:A,camera:i,yaw:Nl,scene:d,Rap:ln,actor:T,rail:E,quality:h,last:Qt,resolution:c,step:e1});':'globalThis.__snap=()=>({canvas:s,game:P,phys:x,world:A,camera:i,yaw:Nl,scene:d,Rap:ln,actor:T,rail:E,quality:h,last:Zt,resolution:c,step:a1});')+render)
}
let observed=observe(raw)
observed=B?patch(observed,'b.fixed(),za(e1),j2-=e1','b.fixed(),globalThis.__sim0(),za(e1),globalThis.__sim1(),j2-=e1'):
 patch(observed,'b.fixed(),Ma(a1),t0-=a1','b.fixed(),globalThis.__sim0(),Ma(a1),globalThis.__sim1(),t0-=a1')
run.hooked=sha(observed)
const hook=registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url===solver){
  const s=Buffer.from(got.source).toString()
  assert.equal(sha(s),B?'f992f0a2afd94eea68e7dae17103cc1e7459b174e69f3bc94dea6d131820019c':'1c1043e4c4b1c4dc6d4754e49eaf0a702cf8cee82301abaeaf585499fd2595d3')
  let source
  if(B){
   source=patch(s,'e.forEachCollider(t=>{if(n.has(t.handle))return;','e.forEachCollider(t=>{globalThis.__observe53(t);if(n.has(t.handle))return;')
   source=patch(source,'let a=0,p=!1,v=!1;try{if(S){','let a=0,p=!1,v=!1;globalThis.__pre(s.steps,S?"reuse":c?"entry":"normal");try{if(S){')
   source=patch(source,'if(u(),s.closed++,W=Math.min(60,W+1),c)','if(globalThis.__pp0(),u(),globalThis.__pp1(s.steps,y.length),s.closed++,W=Math.min(60,W+1),c)')
   source=patch(source,'if(S)v=!0,g();else{for(;a>0;)','if(S)v=!0,g(),globalThis.__leave("exit");else{for(;a>0;)')
   source=patch(source,'s.on+=y.length,s.restored++}}catch','s.on+=y.length,s.restored++,globalThis.__leave("normal-exit")}}catch')
  }else{
   source=patch(s,'e.forEachCollider(x=>{if(t.has(x.handle))return;','e.forEachCollider(x=>{globalThis.__observe53(x);if(t.has(x.handle))return;')
   source=patch(source,'let q=0;try{for(;q<m.length;q++)s(m[q],!1);E()}finally','let q=0;globalThis.__pre(c.steps,"normal");try{for(;q<m.length;q++)s(m[q],!1);globalThis.__pp0();E();globalThis.__pp1(c.steps,m.length)}finally')
   source=patch(source,'s(m[--q],!0);c.restored++','s(m[--q],!0);c.restored++,globalThis.__leave("normal-exit")')
  }
  run.owner=sha(source);return {...got,source}
 }
 if(url!==entry.href)return got
 assert.equal(sha(Buffer.from(got.source)),original)
 assert(!loaded);loaded=true
 return {...got,source:observed}
}})
function raf(at){
 const stamp=begin()
 env.raf(at)
 callbacks.push([stage,...delta(stamp),r(stamp[1])])
 if(globalThis.failBoot)throw globalThis.failBoot
}
function capture(stage){
 const st=__snap(),{canvas,phys,rail,game,world}=st,a=canvas.c03ReadOnly,s=canvas.__p0SealedRead(),g=canvas.__p0Guard53(),sol=canvas.__p0SolverRead(),yard=JSON.parse(canvas.dataset.m02UnifiedYard||'null')
 assert(st.quality===2&&st.resolution===1&&canvas.width===1280&&canvas.height===720)
 assert(g.vehicles===5&&g.lifts===2&&a.bones===65&&a.clips.length===28&&a.courtSkills)
 assert(!rail.mounted()&&!a.busy&&game.health===100&&st.step===1/60)
 if(s.fallback||sol.bypass)run.unexpected={stage,fallback:s.fallback,bypass:sol.bypass}
 assert(s.buffers.length===2&&s.buffers.every(Boolean)&&!s.fallback&&!sol.bypass&&(B?sol.closed===s.steps&&sol.armed&&!sol.failed&&sol.off===sol.on&&!sol.held&&!sol.borrow&&sol.entries===sol.ends:sol.restored===s.steps)&&sol.steps===s.steps,JSON.stringify(sol))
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
 f.window=sol;f.yaw=st.yaw;f.eye=st.camera.position.toArray();f.q=st.camera.quaternion.toArray();f.v=game.v.toArray()
 frames.push(f);passes={}
 console.log(mode,stage,f.steps,f.layer,f.anim,r(f.yaw),sol.retained??0,sol.unexpected??0,sol.quiet??0,sol.sinceBuild??0)
 return f
}
function click(id){
 const x=el(id)
 assert(x?.isConnected&&!x.disabled&&typeof x.onclick==='function',id)
 actions.push([id,frames.at(-1).steps])
 x.click()
}
async function frame(st,phase,count=6){
 stepName(st,phase)
 raf(ts+=count===6?100:count*1000/60+.003);await clock();return capture(st)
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
 const first=await frame(stage+'-arrival',stage)
 assert.equal(first.layer,layer)
 const f=await frame(stage+'-idle',stage)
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

 const pair=!!process.send
 async function grant(name){
   if(!pair)return
   const wait=once(process,'message')
   process.send(name)
   const [next]=await wait
   assert.equal(next,name)
 }
 async function sample(zone){
   const underground=zone==='underground'
   const layer=underground?'L-1':'L0',screen=el('world')
   let start=frames.at(-1).p
   const event=(type,x)=>{
     const row={type:'pointer'+type,pointerId:28,pointerType:'touch',button:0,timeStamp:ts,clientX:x,clientY:347}
     actions.push([row.type,zone,frames.at(-1).steps,x,row.clientY])
     screen['onpointer'+type](row)
   }
   async function next(name,n,fn){
     const tag=zone+'-'+name
     await grant(tag)
     if(fn)fn()
     const prev=frames.at(-1)
     const f=await frame(tag,zone,n)
     assert.equal(f.layer,layer);assert.equal(f.steps-prev.steps,n)
     return f
   }
   // Prime cold entry and cover the original 60-step periodic rebuild.
   for(let i=0;i<13;i++)await next('prime-'+i,6)
   for(let i=0;i<4;i++)await next('still-'+i,6)
   // 680 pixels -> 3.4 rad forward and back. Real camera, world, input callbacks.
   const initial=frames.at(-1),seq=pair?[1,1,1,1,2,2,2,2,2,2,3,3,3,3,3,3,6,6,6,6]:Array(12).fill(6)
   const points=[]
   try{
     for(let i=0;i<seq.length;i++){
       const k=i+1,x=245+Math.min(k,seq.length-k)*1360/seq.length
       const f=await next('turn'+seq[i]+'-'+i,seq[i],()=>{if(!i)event('down',245);event('move',x)})
       assert(f.grounded&&f.anim==='idle')
       points.push(f)
     }
   }finally{event('up',245)}
   const high=points[seq.length/2-1]
   assert(Math.abs(high.yaw-initial.yaw-3.4)<1e-6&&Math.abs(frames.at(-1).yaw-initial.yaw)<1e-6)
   assert(Math.hypot(...high.eye.map((v,i)=>v-initial.eye[i]))>.3)
   const before=frames.at(-1)
   assert(Math.hypot(before.p[0]-start[0],before.p[2]-start[2])<.04)
   try{
     for(let i=0;i<5;i++){
       await next('walk-'+i,6,()=>{if(!i){globalThis.onkeydown(new KeyboardEvent('keydown',{code:'KeyW'}));actions.push(['down',zone,'KeyW',before.steps])}})
     }
   }finally{
     globalThis.onkeyup(new KeyboardEvent('keyup',{code:'KeyW'}));actions.push(['up',zone,'KeyW',frames.at(-1).steps])
   }
   const end=frames.at(-1)
   assert(Math.hypot(end.p[0]-before.p[0],end.p[2]-before.p[2])>.45)
   for(let i=0;i<9;i++)await next('brake-'+i,6)
   assert(frames.at(-1).grounded&&frames.at(-1).anim==='idle')
 }
 await sample('surface')
 await grant('menu-crystal');await visit('crystal','L-1','windstars.base.strata.crystal')
 await sample('underground')
 await grant('menu-meadow');await visit('meadow','L0','site-0')
 assert(!env.errors.length&&!globalThis.failBoot&&checks===1)
 await clock();watch.disconnect()
 run.webAfter=verifyFileSet()
 run.steps=steps;run.solves=solves;run.callbacks=callbacks;run.stages=stages;run.gc=gc
 run.routeMemory=process.memoryUsage();run.peakKiB=process.resourceUsage().maxRSS;run.loadAfter=loadavg()
 assert.equal(solves.length,frames.at(-1).steps)
 assert.equal(solves.length,steps.length+2)
 write(join(out,'timing.json'),J(run)+'\n',{flag:'wx'})
 console.log("complete",mode,steps.length,solves.length,J(frames.at(-1).window))
 if(B&&process.argv[8]&&process.argv[8].endsWith('faults.mjs')){
    const gate=await import(pathToFileURL(resolve(process.argv[8])))
    await gate.exercise({snap:__snap,members,el,frame,out,after:f=>{post=f},clock,env})
 }
 if(pair)process.send('finished',()=>process.exit(0))
}
try{await launch();if(!process.send)process.exit(0)}
catch(e){console.error(String(e.stack||e).slice(0,1400));process.exit(1)}
