import {main,yard,measure,coachDetail,sealDetail} from './meter.mjs'
// Verified delivery, stock asset loads, Rapier and original main loop. Only WebGL output uses CPU lists.
import {readFileSync as read,writeFileSync,readdirSync,lstatSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire,registerHooks} from 'node:module'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const sha=x=>createHash('sha256').update(x).digest('hex')
import {loadavg} from 'node:os'
const [root,three,helper,out]=process.argv.slice(2,6).map(x=>resolve(x))
const mode=process.argv[7],B=mode==='B',J=JSON.stringify
assert.equal(mode,'A')
const pin={observed:'b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1',main:'201178811fd5b4b79c0adefdb4a59d0d1a6900693efd51867e9442381c4f7a5c',dom:'8b115854ee34282e9bc612eabb367330a741387d04e547d08ad6fa30e416046f'}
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
const runId=mode,candidate=B
let ts
const clock=()=>new Promise(done=>setImmediate(done))
let passes={}
await setup(three,{begin(){},end(){},draw(pass,c,g,m,o,group,from,count,instances,triangles){
 const k=passes[pass]??=[0,0,0];k[0]++;k[1]+=triangles
 if(m.name==='valley-floor')k[2]++
}})
// Control route adapted from the old station host (Git blob de25f950508c5e5803d07691dd8138a5252e748a).
// Its S43 trial, special flag and solver / source edits are not used.
const hash=sha,dig=x=>sha(JSON.stringify(x))
const cpu=()=>{const u=process.threadCpuUsage();return u.user+u.system},us=()=>performance.now()*1000
const detail=process.argv[8]==='detail'
const output=join(out,detail?'detail.json':'station.json')
const tick=()=>new Promise(setImmediate),rn=Math.round
// Synthetic old v2 station save. The production save parser, copy, restore,
// canStand and surface checks must accept the position before any input.
const slot='windstars.mirror-perf.127k.windstars.save.2'
const spot=[-61.76424,31.2439,-202.82184]
const fixture=JSON.stringify({worldId:'windstars',saveSchemaVersion:2,unlocked:['windstars.base.site.meadow'],
 stars:[],quests:[],items:[],visits:[],enabled:[],
 position:{region:'windstars.base.site.meadow',layer:'L+1',xyz:[spot[0],spot[1]-18.2981,spot[2]-115],yaw:0},
 clock:{hour:9.1,elapsed:0,seed:73491,mode:0,wet:0,snow:0,flow:true},
 prefs:{quality:2,adaptive:false,volume:.42,fps:0,shake:true,blur:false,flash:false}})
assert.equal(localStorage.length,0);localStorage.setItem(slot,fixture)
const steps=[],events=[],waits=[],hit=[],inputs=[]
let began=false
const calls=[]
const mark='m02-unified-yard.local-BNY3gLUY.js'
const mfile=pathToFileURL(join(web,'assets',mark)).href
const mh='443cb89784a9b90a7ee7f4b7e8b8230517a294214a57fcc8ef7b3f08f5d4031f'
const patch=(s,a,b)=>{assert(s.split(a).length===2,a);return s.replace(a,()=>b)}
const meter=measure(env),hooked=[]
let observed=patch(raw,'cw().catch(z6);','globalThis.__boot=cw();')
observed=patch(observed,'function z6(n){','function z6(n){globalThis.failBoot=n;')
observed=patch(observed,'const s=zl("world"),a=new Xa(','const s=zl("world"),a=new globalThis.CPUOnly(')
observed=patch(observed,'function z5(O){try{Sa(O)}','globalThis.__snap=()=>({canvas:s,game:P,phys:x,world:A,actor:T,rail:E,quality:h,last:Zt,resolution:c,step:a1});function z5(O){try{Sa(O)}')
observed=patch(observed,'const O=A.restore(t.data.position);if(O)','const O=A.restore(t.data.position);globalThis.__restored=O?.toArray();if(O)')
observed=main(observed)
const hook=registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url===entry.href){
  assert.equal(sha(Buffer.from(got.source)),pin.main)
  hooked.push(sha(observed));return {...got,source:observed}
 }
 if(detail&&url.endsWith('/sealed-cells-DqABIJqB.js')){
  const src=Buffer.from(got.source).toString();assert.equal(sha(src),'5e23373cf818f5d1991be21024f29e9f6400853216f625ac61a469f517ca7ca3')
  const sealed=sealDetail(src);hooked.push(sha(sealed));return {...got,source:sealed}
 }
 if(url!==mfile)return got
 const source=Buffer.from(got.source).toString()
 assert.equal(sha(source),mh)
 const edited=patch(detail?coachDetail(yard(source)):yard(source),'const D=J(x);return D&&D.normal.y>=.96?{feet:x.toArray()','const D=J(x);globalThis.__deck(D,x,S,c);return D&&D.normal.y>=.96?{feet:x.toArray()')
 hooked.push(sha(edited));return {...got,source:edited}
}})
globalThis.__deck=(h,p,rig,host)=>{
 if(!began)return
 hit.push([steps.length,p===host.game.p,h?rig.physical.get(h.collider.handle)?.group:null,h?.normal?.y,h?.timeOfImpact])
}
async function run(){
 const bootcpu=cpu(),bootwall=us()
 await import(entry.href)
 await globalThis.__boot
 let ts=__snap().last
 env.raf(ts)
 for(let i=0;i<260&&document.body.dataset.ready!=='1';i++){await tick();if(globalThis.failBoot)throw globalThis.failBoot}
 assert.equal(document.body.dataset.ready,'1')
 const boot=[cpu()-bootcpu,Math.round(us()-bootwall)]
 const {game,canvas,rail,phys,camera}=__snap()
 hook.deregister();assert.equal(hooked.length,detail?3:2)
 const startLoad=loadavg()
 const initialSnap={registered:phys.world.colliders.len(),bodies:phys.world.bodies.len()}
 assert.equal(initialSnap.bodies,627)
 const sealed=()=>canvas.__p0SealedRead(),guard=()=>canvas.__p0Guard53()
 env.id('settings').click()
 const high=env.id('quality'),adaptive=env.id('adaptive')
 if(high.selectedIndex!==2){high.selectedIndex=2;high.onchange(new Event('change'))}
 if(adaptive.checked)adaptive.click()
 env.id('close').click()
 const initial=sealed()
 ts=__snap().last
 console.log('ready',mode,__snap().quality,initial.steps,initial.total,initial.active,initial.fallback,env.errors,guard().vehicles,guard().lifts)
 assert(__snap().quality===2&&!adaptive.checked&&__snap().step===1/60)

 const coach=()=>JSON.parse(canvas.dataset.m02Coach??'null')
 assert.equal(localStorage.getItem(slot),fixture)
 assert(localStorage.getItem('windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.windstars.save.2'))
 assert(Math.hypot(...game.p.toArray().map((v,i)=>v-spot[i]))<.24)
 const restored=globalThis.__restored
 assert(restored&&Math.hypot(...restored.map((v,i)=>v-spot[i]))<.02)
 assert.equal(__snap().world.layer(game.p),'L+1')
 const copyKey='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.windstars.save.2'
 const copyMeta=()=>{const v=JSON.parse(localStorage.getItem(copyKey));return {v:v.saveSchemaVersion,notes:v.visits.filter(x=>x.startsWith("windstars.base.journal.")).length}}
 const beforeCopy=copyMeta()
 assert.deepEqual(beforeCopy,{v:2,notes:0})
 const panel=()=>env.id('m02-unified-yard-controls'),button=k=>panel()?.querySelector('[data-yard="'+k+'"]')
 const available=k=>!!panel()&&!panel().hidden&&!!button(k)&&!button(k).disabled&&!button(k).hidden
 const stick=env.id('stick')
 // The CPU-only DOM has no pointer routing. Model capture/release only.
 let held=-1
 stick.setPointerCapture=k=>{held=k}
 stick.hasPointerCapture=k=>held===k
 stick.releasePointerCapture=k=>{if(held===k)held=-1}
 if(!stick.firstChild)Object.defineProperty(stick,'firstChild',{get:()=>stick.firstElementChild})
 const state=()=>({n:sealed().steps,p:game.p.toArray(),cap:phys.capsule.isEnabled(),ground:phys.grounded,busy:rail.busy(),
  ui:panel()?.querySelectorAll('button').filter(x=>available(x.dataset.yard)).map(x=>x.dataset.yard),
  k:coach(),health:game.health})
 function note(label){
  const a=state(),k=a.k
  events.push([label,a.n,a.p,a.ground,a.busy,a.cap,a.ui,k?.phase,k?.seat?.phase,k?.v,k?.brake,k?.door,k?.deck,k?.coachFloor,k?.travel?.totalM])
  console.log(label,a.n,a.p,a.ui,k?.phase,k?.seat?.phase,k?.hold)
 }
 let driver=0
 const startCPU=cpu(),startWall=us(),start=sealed().steps
 began=true
 function frame(delta=100){
  const before=sealed().steps
  const w0=us(),c0=cpu()
  meter.wrap(events.at(-1)?.[0]??'arrive',()=>env.raf(ts=Math.ceil(ts)+delta))
  calls.push([cpu()-c0,Math.round(us()-w0)])
  const b=sealed(),g=guard(),s=canvas.__p0SolverRead(),a=state(),k=a.k
  const ys=JSON.parse(canvas.dataset.m02UnifiedYard??'null')
  // The station hands off to the coach and deletes the yard dataset at recall.
  assert(!!ys!==!!k,'missing or simultaneous vehicle telemetry')
  if(ys)assert(!ys.routeGrant&&ys.receiver.closed&&ys.receiver.bufferEnabled&&ys.receiver.bufferSolid&&!ys.receiver.authority&&!ys.receiver.donorMounted)
  if(k)assert(k.receiver&&!k.donor&&!k.shaft&&k.same&&!k.hold,'coach fence')
  if(globalThis.failBoot)throw globalThis.failBoot
  const v=__snap()
  assert(a.n>before&&a.n-before<=6&&a.n-start<=1960)
  assert(v.quality===2&&v.resolution===1&&a.health===100&&g.vehicles===5&&g.lifts===2&&!g.fallbacks&&b.buffers.length===2&&b.buffers.every(Boolean)&&!b.fallback)
  assert(s.steps===s.restored&&s.steps===a.n&&!s.bypass)
  if(k){
   assert(k.same&&k.receiver&&!k.donor&&!k.shaft&&!k.hold,'coach interlock '+JSON.stringify([k.hold,k.phase,a.n]))
   if(!driver)driver=dig(k.handles)
   assert.equal(driver,dig(k.handles))
  }
  steps.push([a.n,...a.p.map(v=>+v.toFixed(6)),+a.cap,+a.ground,+a.busy,k?.phase,k?.seat?.phase,k?.v,k?.brake,k?.door,k?.deck,k?.coachFloor,b.active,b.queries,b.fullIndexes])
 }
 function until(fn,limit,label){
  const initial=sealed().steps
  while(!fn()){
   if(sealed().steps-initial>=limit){note('timeout '+label);throw Error('timeout '+label)}
   frame()
  }
  waits.push([label,initial,sealed().steps])
 }
 function act(k){assert(available(k),k);note(k);button(k).click()}
 const point=(type,x,z,id)=>{
  const r=stick.getBoundingClientRect()
  const e={type:'pointer'+type,pointerType:'touch',button:0,pointerId:id,timeStamp:ts,
   clientX:r.left+r.width*(.5+.355*x),clientY:r.top+r.height*(.5+.355*z)}
  inputs.push([sealed().steps,type,x,z,id]);stick['onpointer'+type](e)
 }
 function walk(label,dest,stop,seat=false){
  const [x,,z]=dest
  const d=()=>Math.hypot(game.p.x-x,game.p.z-z)
  const then=sealed().steps
  let id=0
  for(let i=0;i<4&&d()>stop;i++){
   let moving=false
   id=inputs.length+3
   while(d()>stop&&!(seat&&available('sit')&&d()<.22)){
    assert(sealed().steps-then<240,'stalled '+label+' '+JSON.stringify([game.p.toArray(),dest,d()]))
    const f=Math.min(.65,.185+.58*d())/d()
    point(moving?'move':'down',f*(x-game.p.x),f*(z-game.p.z),id)
    moving=true;frame(50)
   }
   if(moving){point('up',0,0,id);held=-1}
   frame();frame()
   if(d()<stop+.03||seat&&available('sit')&&d()<.24)break
  }
  note(label);assert(d()<stop+.15&&phys.grounded&&phys.capsule.isEnabled(),label)
 }
 frame();frame();frame()
 until(()=>available('passenger'),54,'station')
 assert(hit.some(q=>q[2]==='deck'&&q[3]>=.96))
 act('passenger')
 until(()=>available('deploy'),980,'arrival')
 const arrived=coach()
 assert.equal(arrived.v,0);assert(arrived.brake==='brake'&&arrived.travel.totalM>15)
 act('deploy');frame();frame()
 const {foot,sill,edge,stand}=coach()
 const dx=sill[0]-foot[0],dz=sill[2]-foot[2],factor=((stand[0]-foot[0])*dx+(stand[2]-foot[2])*dz)/(dx*dx+dz*dz)
 const aisle=[foot[0]+factor*dx,0,foot[2]+factor*dz]
 walk('plate',edge.map((v,i)=>(v+sill[i])/2),.09)
 walk('aisle',aisle,.13)
 walk('bench',stand,.115,true)
 until(()=>available('sit'),60,'sit');act('sit')
 until(()=>available('depart'),144,'seated')
 frame();frame();note('seated')
 assert.equal(coach().seat.phase,'seated')
 assert(!phys.capsule.isEnabled()&&rail.busy()&&coach().v===0)
 until(()=>available('stand'),54,'stand');act('stand')
 until(()=>available('retract'),144,'standing');frame();frame()
 walk('exit',aisle,.14)
 walk('platform',foot,.18)
 assert(coach().deck&&phys.capsule.isEnabled()&&phys.grounded&&!rail.busy())
 act('retract');frame();frame();note('off')
 assert(!coach().door&&coach().v===0&&coach().brake==='brake')
 assert.equal(localStorage.getItem(slot),fixture)
 const duration=[rn(cpu()-startCPU),rn(us()-startWall)]
 began=false
 const afterCopy=copyMeta()
 assert.deepEqual(afterCopy,beforeCopy)
 const data={meter:meter.out,restored,beforeCopy,afterCopy,runId,candidate,boot,initialSnap,calls,startLoad,endLoad:loadavg(),probes:checks,assetSet:dig([...env.loaded].sort()),hooked,pin,slotHash:hash(fixture),high:true,start,end:sealed().steps,duration,peakKiB:process.resourceUsage().maxRSS,
  vehicle:coach().id,sameHandles:driver,guards:[guard().vehicles,guard().lifts,sealed().buffers],recovery:hit,events,waits,
  inputs:inputs.length,inputSha:dig(inputs),frames:steps.length,frameSha:dig(steps),steps,
  missing:env.errors,saveUnchanged:localStorage.getItem(slot)===fixture,final:canvas.__p0SolverRead()}
 assert(!env.errors.length&&checks===1)
 writeFileSync(output,JSON.stringify(data)+'\n',{flag:'wx'})
 assert.equal(data.frameSha,'2e3bfe4cc4229cf614dfc723e0536dce6234527b30642417e31ae79603778040')
 assert.equal(data.inputSha,'abe66fb916a2561a1f01a54b4f412e68a7bbcebb0906d8e94407758024d812d8')
 console.log('complete',data.start,data.end,data.frames,data.frameSha)
}
run().then(()=>process.exit(0),e=>{console.error(String(e.stack??e).split('\n').map(x=>x.slice(0,235)).slice(0,12).join('\n'));process.exit(1)})
