// Reuse the tested native B2 host with no changes to gameplay.
// Original production Web module on the pinned CPU Three list / DOM host.
// Actual menu callbacks, keyboard and pose observation. No renderer or browser timing claims.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,appendFileSync as append} from 'node:fs'
import {resolve,join} from 'node:path'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
const sha=b=>createHash('sha256').update(b).digest('hex'), J=JSON.stringify
const [root,three,helper,out,app]=process.argv.slice(2,7).map(x=>resolve(x))
const old=false
const pin=JSON.parse(read(join(root,'pin.json')))
const entry=pathToFileURL(join(app,'web',pin.index))
const raw=read(entry,'utf8')
assert.equal(sha(raw),pin.indexSHA)
assert.equal(sha(read(join(root,'dom.json'))),pin.dom)
assert.equal(sha(read(join(helper,'env.mjs'))),pin.env)
assert.equal(sha(read(join(helper,'lists.mjs'))),pin.lists)
assert(raw.includes('windstars.base.journal.')===!old)
for(const t of ['m04Windward','m04Roost','m04Aerie','m04Brook','m04Cascade','windstars.mirror-perf.127k.','windstars.u01-g-m02-unified-copy-v2.'])assert(raw.includes(t),t)
const storage=globalThis.localStorage
const {host}=await import(pathToFileURL(join(helper,'env.mjs')))
const env=host(root),el=env.id
assert(storage===globalThis.localStorage)
Object.assign(globalThis,{innerWidth:1280,innerHeight:720,devicePixelRatio:1,matchMedia:q=>({media:q,matches:false,addEventListener(){}})})
const ui=globalThis.HTMLElement.prototype
if(!('firstChild'in ui))Object.defineProperty(ui,'firstChild',{get(){return this.children[0]}})
// The CPU DOM fixture predates the standard dialog ancestor lookup used by #wayReturn.
if(!ui.closest)ui.closest=function(selector){
 assert.equal(selector,'dialog')
 for(let p=this;p;p=p.parentNode)if(p.tagName==='DIALOG')return p
 return null
}
const stockFetch=globalThis.fetch
let checks=0
globalThis.fetch=async(r,o)=>{
 const url=new URL(typeof r==='string'?r:r.url??r,location.href)
 if(url.href==='https://appassets.androidplatform.net/__windstars_installed_build.json'){
  checks++;return new Response(null,{status:204})
 }
 return stockFetch(r,o)
}
const {setup}=await import(pathToFileURL(join(helper,'lists.mjs')))
await setup(three,{begin(){},end(){},draw(){}})
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,()=>b)}

const control=pin.control
const renderer=control?'Xa':'Ja'
let observed=once(raw,'new '+renderer+'({canvas:s,antialias:!matchMedia','new globalThis.CPUOnly({canvas:s,antialias:!matchMedia')
const boot=control?'cw':'pw',failure=control?'z6':'C6'
observed=once(observed,boot+'().catch('+failure+');','globalThis.__ready='+boot+'();globalThis.__ready.catch('+failure+');')
observed=once(observed,'const O=A.restore(t.data.position);if(O)','const O=A.restore(t.data.position);globalThis.__restored=O?.toArray();if(O)')
const drive=control?'Ma(a1),t0-=a1':'Ca(r1),u0-=r1'
observed=once(observed,drive,drive.replace(',',',globalThis.__receipt(),'))
const head=control?'function z5(O){try{Sa(O)}':'function C5(O){try{Pa(O)}'
const rail=control?'E':'j',clk=control?'Zt':'Qt',dt=control?'a1':'r1'
observed=once(observed,head,'globalThis.__observe=()=>({p:P.p.toArray(),ground:x.grounded,cap:x.capsule.isEnabled(),busy:'+rail+'?.busy(),mounted:'+rail+'?.mounted(),calling:'+rail+'?.calling(),layer:A.layer(P.p),time:'+clk+',h,step:'+dt+',health:P.health,swim:P.swim,resolution:c,yaw:Nl});'+head)
const hook=registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url!==entry.href)return got
 assert.equal(sha(Buffer.from(got.source)),pin.indexSHA)
 return {...got,source:observed}
}})
const prefix='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
const navigation='windstars.u01-g-copy-v2.wayfinding.1'
const slot=prefix+'windstars.save.2',mirror=prefix+'wind-stars-v1'
let n=0,ts,frameCount=0
write(out,'',{flag:'wx',mode:0o600})
function log(event,data={}){append(out,J({event,n,...data})+'\n')}
function view(){
 const keys=Array.from({length:storage.length},(_,i)=>storage.key(i)).sort()
 const raw=storage.getItem(slot),m=storage.getItem(mirror)
 if(!raw)return {keys}
 const d=JSON.parse(raw)
 const {stars,quests,items,unlocked,visits}=d
 assert(d.worldId==='windstars'&&d.saveSchemaVersion===2)
 return {keys,navigation:storage.getItem(navigation)&&sha(storage.getItem(navigation)),bytes:Buffer.byteLength(raw),sha:sha(raw),mirror:m&&sha(m),stars,quests,items,unlocked,visits,region:d.position?.region,xyz:d.position?.xyz,layer:d.position?.layer,quality:d.prefs.quality}
}
const tick=()=>new Promise(r=>setImmediate(r))
const dialog=()=>document.querySelector('dialog')
const xy=()=>el('world').c03ReadOnly.p



const cur=()=>globalThis.__observe()
const field=k=>JSON.parse(el('world').dataset[k]||'null')
const can=(b)=>{
 if(!b?.isConnected||b.disabled)return false
 for(let e=b;e;e=e.parentNode)if(e.hidden||e.inert)return false
 return true
}
const controls=()=>Object.fromEntries((el('m02-rail-controls')?.querySelectorAll('button')||[]).filter(can).flatMap(b=>{
 const k=b.dataset.m02||b.dataset.m02Shaft||b.dataset.m02Destination
 return k?[[k,b]]:[]
}))
// Synthetic old v2 station save. The production save parser, copy, restore,
// canStand and surface checks must accept the position before any input.
const fixtureSlot='windstars.mirror-perf.127k.windstars.save.2'
const spot=[-94.55596,29.0689,-194.12354]
const fixture=JSON.stringify({worldId:'windstars',saveSchemaVersion:2,unlocked:['windstars.base.site.meadow'],
 stars:[],quests:[],items:[],visits:[],enabled:[],
 position:{region:'windstars.base.site.silver',layer:'L0',xyz:[spot[0]+144,spot[1]-9.479578680761199,spot[2]+12],yaw:0},
 clock:{hour:9.1,elapsed:0,seed:73491,mode:0,wet:0,snow:0,flow:true},
 prefs:{quality:2,adaptive:false,volume:.42,fps:0,shake:true,blur:false,flash:false}})
let last,missing=[],walkM=0,prev,problem=false
const yardList=()=>Object.fromEntries((el('m02-unified-yard-controls')?.querySelectorAll('button')||[]).filter(b=>can(b)&&b.dataset.yard).map(b=>[b.dataset.yard,b]))
globalThis.__receipt=()=>{
 const v=cur(),c=el('world'),a=c.__p0SealedRead(),s=c.__p0SolverRead(),g=c.__p0Guard53()
 assert.equal(a.steps,n+1);n++
 assert(v.step===1/60&&v.health===100&&v.h===2&&v.resolution===1&&!v.swim&&!v.busy&&v.cap&&!v.mounted&&!v.calling)
 assert(s.steps===n&&s.restored===n&&!s.bypass&&!a.fallback&&!g.fallbacks,'solver')
 assert(g.vehicles===5&&g.lifts===2&&g.owned===7784&&a.buffers.length===2&&a.buffers.every(Boolean),'guards')
 const p=v.p
 if(prev){
   const moved=Math.hypot(...p.map((x,i)=>x-prev[i]))
   assert(moved<.22,'one walking step')
   walkM+=Math.hypot(p[0]-prev[0],p[2]-prev[2])
 }
 if(!v.ground)missing.push(n)
 prev=p
 log('solve',{p,layer:v.layer,ground:v.ground,walk:v.cap&&!v.busy,health:v.health,solver:[s.steps,s.restored,s.bypass],buffers:a.buffers,guards:[g.owned,g.vehicles,g.lifts]})
}
function capture(){
 const canvas=el('world'),d=canvas.dataset,h=canvas.c03ReadOnly,w=cur(),yard=field('m02UnifiedYard'),port=field('m02TideShaft')
 assert(h.bones===65&&h.clips.length===28&&!el('adaptive').checked&&el('quality').selectedIndex===2)
 assert(port.noPublicRouting&&port.closedPort==='m02.ridge-link.run.end'&&port.externalCap.id==='m02.ridge-link.saddle.limit')
 const coach=field('m02Coach')
 if(!coach)assert(yard.receiver.closed&&yard.receiver.bufferEnabled&&yard.receiver.bufferSolid&&!yard.receiver.authority&&!yard.routeGrant&&!yard.receiver.donorMounted)
 else assert(!yard&&coach.receiver&&!coach.shaft&&!coach.donor&&coach.same&&!coach.hold)
 const offer=Object.keys(yardList())
 const q={p:w.p,ground:w.ground,cap:w.cap,busy:w.busy,layer:w.layer,yaw:w.yaw,activated:d.m02DualActive,station:d.m02Station,
  ride:d.m02RidePhase,rail:el('m02-rail-controls')?.querySelector('output')?.textContent,buttons:Object.keys(controls()),offer,safe:yard?.grounded,
  hint:el('route').textContent,toast:el('toast').textContent,coach:coach&&{phase:coach.phase,deck:coach.deck,locked:coach.lock,travel:coach.travel?.totalM}}
 if(q.hint.includes('偏离'))problem=true
 if(q.hint!==last?.hint||q.offer.join()!==last?.offer.join()||q.toast!==last?.toast)log('frame',q)
 if(n%300===0)console.log('frame',n,w.p,q.hint)
 frameCount++
 return last=q
}
async function frame(){
 const before=n
 env.raf(ts=Math.ceil(ts)+100)
 await tick()
 if(document.body.dataset.ready!=='1'){
  for(let i=0;i<500&&document.body.dataset.ready!=='1';i++)await tick()
  assert.equal(document.body.dataset.ready,'1',el('loading')?.textContent)
 }
 assert(n===before+6&&!dialog().open)
 return capture()
}
const stationary=f=>f.ground&&!f.busy&&f.cap&&f.ride==='walk'
function press(b,k){
 if(typeof b==='string')b=el(b)
 assert(can(b)&&typeof b.onclick==='function','unavailable '+k)
 const e=new Event('click',{cancelable:true});Object.defineProperty(e,'detail',{value:0})
 log('press',{key:k,text:b.textContent.slice(0,92),trusted:e.isTrusted})
 b.dispatchEvent(e)
 assert(!e.defaultPrevented,'click rejected '+k)
 b.onclick(e)
}
const dist=(p,x,z)=>Math.hypot(p[0]-x,p[2]-z)
async function run(k){
 assert(k<=90&&k>=1)
 for(let i=0;i<k;i++)await frame()
}
let finger=100,held=-1
function stick(action,x,z){
 const b=el('stick'),type='pointer'+action,r=b.getBoundingClientRect()
 const e=new Event(type,{cancelable:true})
 Object.assign(e,{pointerType:'touch',pointerId:finger,button:0,isPrimary:true,clientX:r.left+r.width*(.5+.355*x),clientY:r.top+r.height*(.5+.355*z)})
 log('stick',{type,x,z,id:finger,trusted:e.isTrusted})
 b['on'+type](e)
}
async function walk(x,z,tol=.17){
 assert(stationary(last)&&Number.isFinite(x+z+tol)&&tol>0&&tol<.7)
 const d=()=>dist(last.p,x,z)
 let start=n,init=d()
 assert(init<36)
 for(let i=0;i<4&&d()>tol;i++){
  finger++;let down=false
  try{
   while(d()>tol){
    assert(last.ride==='walk'&&last.cap&&n-start<Math.max(260,init*45+170),'walk limit')
    let power=Math.min(.95,.18+.54*d())/d()
    stick(down?'move':'down',power*(x-last.p[0]),power*(z-last.p[2]))
    assert.equal(held,finger)
    down=true
    await frame()
   }
  }finally{if(down)stick('up',0,0);held=-1}
  await run(2)
 }
 log('walk',{start,x,z,tol,remain:d(),p:last.p})
 assert(d()<=tol+.075&&stationary(last),'walk target')
}


const checkpoints=[[-93.87,-193.285,0.1],[-89.49,-188.15,0.125],[-86.6,-184.83,0.135],[-84.53,-182.85,0.135],[-84.5,-184.97,0.2],[-83.28,-201.54,0.19],[-82.69,-206.11,0.19],[-69.01,-220.15,0.19],[-63.9,-229.96,0.18],[-60.9,-231.04,0.19],[-51,-230.4,0.24],[-50.97,-206.88,0.19],[-55.49591,-201.292,0.175],[-61.47016987,-203.5872842,0.1],[-61.76424,-202.82183,0.09]]
const label='换乘银岭客车',startHint='换乘客车 · 地图 → 步行导航'
function menu(){
 assert(!dialog().open&&stationary(last))
 press('map','map');assert(dialog().open&&el('title').textContent.startsWith('自由传送'))
 press('wayNavigate','navigation')
 const panel=el('wayList').children.find(v=>v.dataset.m04Tour==='m04-six-walks')
 assert(panel&&panel.isConnected)
 const btn=panel.querySelectorAll('button')
 log('menu',{panel:panel.open,heading:panel.querySelector('summary').textContent,choices:btn.map(v=>v.textContent),disabled:el('wayClear').disabled})
 return t=>btn.find(b=>b.textContent.includes(t))
}
async function hit(b,k){
 press(b,k);await tick();assert(!dialog().open)
 ts=cur().time;await run(2)
 log('resumed',{k,hint:last.hint,toast:last.toast,p:last.p})
}
async function play(){
 assert(!storage.length)
 log('begin',{pin,fixture:'empty synthetic 877-v2 position only',empty:view(),fixtureSHA:sha(fixture),changedInMemory:sha(observed)})
 storage.setItem(fixtureSlot,fixture)
 await import(entry.href)
 await globalThis.__ready;hook.deregister()
 ts=cur().time
 const b=el('stick')
 b.setPointerCapture=id=>{held=id};b.hasPointerCapture=id=>held===id;b.releasePointerCapture=id=>{if(held===id)held=-1}
 await run(7)
 const restored=globalThis.__restored
 log('restored',{restored,foot:last,save:view()});console.log('restored',restored,last)
 assert(stationary(last)&&last.layer==='L0'&&storage.getItem(fixtureSlot)===fixture)
 assert(restored&&Math.hypot(...restored.map((v,i)=>v-spot[i]))<.03&&dist(last.p,spot[0],spot[2])<.22)
 assert(!view().visits.length&&!view().stars.length&&!view().quests.length)
 assert(last.hint.includes(startHint)===!control)
 const pick=menu()(label)
 if(control){assert(!pick);await hit('close','close-stable')}
 else {
  assert(pick);await hit(pick,'start-guide')
  const first=last.hint
  assert(first.includes('沿站坪')&&first.startsWith('↘'),first)
  const cancel=menu()('结束指引')
  assert(cancel);await hit(cancel,'end-guide')
  assert.equal(last.hint,startHint)
  await hit(menu()(label),'restart-guide')
  assert.equal(last.hint,first)
  log('route-start',{p:last.p})
  for(const [i,goal]of checkpoints.entries()){
   await walk(...goal)
   log('at',{i,remaining:dist(last.p,...goal),hint:last.hint,p:last.p,offered:last.offer,ground:last.ground})
   if(i===6){
    const stop=menu()('结束指引');assert(stop&&!el('wayClear').disabled)
    press('wayClear','clear');assert(dialog().open&&el('wayClear').disabled)
    await hit('wayReturn','return')
    assert(!last.hint.match(/^[↑↗→↘↓↙←↖]/))
    await hit(menu()(label),'rejoin')
    assert(last.hint.match(/^[↑↗→↘↓↙←↖]/))
   }
  }
  await run(4)
  assert(last.offer.includes('passenger')&&last.safe&&last.layer==='L+1'&&Math.abs(last.p[1]-31.244)<.1)
  log('platform',{p:last.p,offer:last.offer,walkM,problem,missing,toast:last.toast})
  assert(!problem&&last.toast==='银岭站台 · 可点「召唤客车」')
  assert(walkM>118&&walkM<122)
  assert(!menu()('结束指引')&&el('wayClear').disabled)
  await hit('wayReturn','end-menu')
  const call=yardList().passenger
  assert(call?.textContent==='召唤客车'&&stationary(last))
  press(call,'real-passenger')
  await run(6)
  assert(last.coach?.phase==='calling'&&last.coach.deck&&last.coach.travel>0)
  log('summoned',{coach:last.coach,offer:last.offer,marker:last.station})
 }
 assert(!dialog().open&&held===-1&&stationary(last)&&!env.errors.length)
 dispatchEvent(new Event('pagehide'));await tick()
 const save=view()
 assert(storage.getItem(fixtureSlot)===fixture&&!save.visits.length&&!save.stars.length&&!save.quests.length&&!save.items.length)
 log('closed',{n,frameCount,missing,walkM,oldKey:sha(storage.getItem(fixtureSlot)),save,loaded:env.loaded.size,errors:env.errors.length})
 console.log('complete',n,walkM,missing)
 process.exit(0)
}
play().catch(e=>{log('failure',{message:String(e).split('\n')[0].slice(0,124),at:n});console.error(String(e.stack).slice(0,570));process.exit(2)})
