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
assert(['A','B'].includes(runId)&&m.mode===runId)
assert.equal(m.source,'3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024')
assert.equal(m.raw,'029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917')
const prev=new URL('../p0-mobile-present-20261230/env.mjs',import.meta.url)
const raw=read(prev,'utf8')
assert.equal(hash(raw),'c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086')
const {host}=await import(prev.href),env=host(root)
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
const noop=()=>{}
for(const k of ['__timer','__mark','__cause','__rebuild','__new'])globalThis[k]=noop
globalThis.__deck=(h,p,rig,host)=>{
 if(!began)return
 hit.push([steps.length,p===host.game.p,h?rig.physical.get(h.collider.handle)?.group:null,h?.normal?.y,h?.timeOfImpact])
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
 const initial=sealed()
 ts=__snap().last
 console.log('ready',m.mode,__snap().quality,initial.steps,initial.total,initial.active,env.errors,guard().vehicles,guard().lifts)
 assert(__snap().quality===2&&!adaptive.checked&&__snap().step===1/60)

 const coach=()=>JSON.parse(canvas.dataset.m02Coach??'null')
 assert.equal(localStorage.getItem(slot),fixture)
 assert(localStorage.getItem('windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.windstars.save.2'))
 assert(Math.hypot(...game.p.toArray().map((v,i)=>v-spot[i]))<.24)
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
  env.raf(ts=Math.ceil(ts)+delta)
  const b=sealed(),g=guard(),s=canvas.__p0SolverRead(),a=state(),k=a.k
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
 const data={m,slotHash:hash(fixture),high:true,start,end:sealed().steps,duration,peakKiB:process.resourceUsage().maxRSS,
  vehicle:coach().id,sameHandles:driver,guards:[guard().vehicles,guard().lifts,sealed().buffers],recovery:hit,events,waits,
  inputs:inputs.length,inputSha:dig(inputs),frames:steps.length,frameSha:dig(steps),samples:steps.filter((x,i)=>i%6===0||i===steps.length-1),
  missing:env.errors,saveUnchanged:localStorage.getItem(slot)===fixture}
 writeFileSync(output,JSON.stringify(data)+'\n',{flag:'wx'})
 console.log('complete',data.start,data.end,data.frames,data.frameSha)
}
run().then(()=>process.exit(0),e=>{console.error(String(e.stack??e).split('\n').map(x=>x.slice(0,235)).slice(0,12).join('\n'));process.exit(1)})
