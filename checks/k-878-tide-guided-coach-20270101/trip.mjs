// Reuse the tested native B2 host with no changes to gameplay.
// Original production Web module on the pinned CPU Three list / DOM host.
// Use normal callbacks from an empty namespace. DOM callbacks here are untrusted. No video or real timing claim.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,appendFileSync as append} from 'node:fs'
import {resolve,join} from 'node:path'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
const sha=b=>createHash('sha256').update(b).digest('hex'), J=JSON.stringify
const [root,three,helper,out,app]=process.argv.slice(2,7).map(x=>resolve(x))
const pin=JSON.parse(read(join(root,'pin.json')))
const entry=pathToFileURL(join(app,'web',pin.index))
const raw=read(entry,'utf8')
assert.equal(sha(raw),pin.indexSHA)
assert.equal(sha(read(join(root,'dom.json'))),pin.dom)
assert.equal(sha(read(join(helper,'env.mjs'))),pin.env)
assert.equal(sha(read(join(helper,'lists.mjs'))),pin.lists)
assert(raw.includes('windstars.base.journal.')&&raw.includes('换乘银岭客车')&&raw.includes('银岭站台 · 可点「召唤客车」'))
for(const t of ['m04Windward','m04Roost','m04Aerie','m04Brook','m04Cascade','windstars.mirror-perf.127k.','windstars.u01-g-m02-unified-copy-v2.'])assert(raw.includes(t),t)
const storage=globalThis.localStorage
const {host}=await import(pathToFileURL(join(helper,'env.mjs')))
const env=host(root),el=env.id
assert(storage===globalThis.localStorage)
Object.assign(globalThis,{innerWidth:844,innerHeight:390,devicePixelRatio:1,matchMedia:q=>({media:q,matches:q.includes("pointer:coarse"),addEventListener(){}})})
const ui=globalThis.HTMLElement.prototype
if(!('firstChild'in ui))Object.defineProperty(ui,'firstChild',{get(){return this.children[0]}})
// The CPU DOM fixture predates the standard dialog ancestor lookup used by #wayReturn.
if(!ui.closest)ui.closest=function(selector){
 assert.equal(selector,'dialog')
 for(let p=this;p;p=p.parentNode)if(p.tagName==='DIALOG')return p
 return null
}
// DOM removeAttribute("style") also clears the reflected CSSStyleDeclaration.
// The test DOM originally deleted attrs only. Do not infer stick state from styles alone.
const remove=ui.removeAttribute
ui.removeAttribute=function(k){
 const r=remove.call(this,k)
 if(k==='style')for(const key of Object.keys(this.style))if(typeof this.style[key]!=='function')this.style.removeProperty(key)
 return r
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

const renderer='nr'
let observed=once(raw,'new '+renderer+'({canvas:s,antialias:!matchMedia','new globalThis.CPUOnly({canvas:s,antialias:!matchMedia')
const boot='ww',failure='_6'
observed=once(observed,boot+'().catch('+failure+');','globalThis.__ready='+boot+'();globalThis.__ready.catch('+failure+');')
observed=once(observed,'const O=A.restore(t.data.position);if(O)','const O=A.restore(t.data.position);globalThis.__restored=O?.toArray();if(O)')
const simToken='_a(i1),u0-=i1'
observed=once(observed,simToken,simToken.replace(',',',globalThis.__receipt(),'))
const head='function C5(O){try{Ea(O)}'
const rail='j',clk='Qt',dt='i1'
observed=once(observed,head,'globalThis.__observe=()=>({p:P.p.toArray(),stick:[d2,y1,A1],ground:x.grounded,cap:x.capsule.isEnabled(),busy:'+rail+'?.busy(),mounted:'+rail+'?.mounted(),calling:'+rail+'?.calling(),layer:A.layer(P.p),time:'+clk+',h:d,step:'+dt+',health:P.health,swim:P.swim,resolution:c,yaw:Nl,model:P.yaw,anim:P.anim,delta:x.relative.toArray()});'+head)
const retry='d&&(s.computeColliderMovement(this.capsule,d),r=s.computedMovement())'
observed=once(observed,retry,retry.replace('r=s.computedMovement()', 'r=s.computedMovement(),globalThis.__s43retry()'))
const hook=registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url!==entry.href)return got
 assert.equal(sha(Buffer.from(got.source)),pin.indexSHA)
 return {...got,source:observed}
}})

const prefix='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
const navigation='windstars.u01-g-copy-v2.wayfinding.1'
const slot=prefix+'windstars.save.2',mirror=prefix+'wind-stars-v1'
let n=0,ts,frameCount=0,retries=0
globalThis.__s43retry=()=>{retries++;log('retry')}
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

import {createInterface} from 'node:readline'
const code='m02.ridge-tide',high='m02.silver-ridge.a',low='m02.tide-ledge.b'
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
let last,layout,peer,stock,stepCount=0,lastProgress=0
const written=join(root,'physics.jsonl'),frames=join(root,'frames.jsonl')
for(let name of [written,frames])write(name,'',{flag:'wx',mode:0o600})
let label='birth'
const say=(what,f=last)=>console.log(J({what,n,p:f?.p?.map(x=>+x.toFixed(3)),layer:f?.layer,phase:f?.phase,car:f?.car?.slice(1,3),lift:f?.l&&[f.l.side,f.l.phase,+f.l.y.toFixed(3),f.l.movingSteps,f.l.ready],signal:f?.sw?.selected,buttons:f?.keys,out:f?.out,hint:f?.hint,yard:f?.offers,c:f?.coach&&[f.coach.phase,f.coach.seat?.phase,f.coach.v,f.coach.s,f.coach.legs,f.coach.hold]}))
function step(origin='loop'){
 const v=cur(),canvas=el('world'),a=canvas.__p0SealedRead(),s=canvas.__p0SolverRead(),g=canvas.__p0Guard53(),l=field('m02LiftRide')
 const car=field('m02Coach')
 const coach=car&&{id:car.id,tick:car.tick,lock:car.lock,fixed:car.fixed,door:car.door,seat:car.seat.phase,revision:car.seat.revision,v:car.v,s:car.s,body:car.body,brake:car.brake,
   same:car.same,total:car.travel.totalM,legs:car.legs,stage:car.phase,peak:car.peakGap,receiver:car.receiver,donor:car.donor,shaft:car.shaft,point:car.point,mine:car.mine,hold:car.hold}
 const row={coach,n:a.steps,origin,label,p:v.p,cap:v.cap,busy:v.busy,ground:v.ground,riding:v.mounted,calling:v.calling,wet:v.swim,layer:v.layer,hp:v.health,q:v.h,res:v.resolution,step:v.step,
 active:a.active,guards:[g.owned,g.vehicles,g.lifts],solver:[s.steps,s.restored,s.bypass],buffers:a.buffers,fallback:[a.fallback,g.fallbacks],
 lift:l&&[l.phase,l.side,l.y,l.v,l.dy,l.permit,l.ready,l.rider,l.brake,l.custody,l.owner,l.station,l.deckFit,l.ports,l.gate,l.pins,l.movingSteps,l.movingWithPin,l.align,l.delta]}
 append(written,J(row)+'\n')
 n=a.steps
 assert.equal(n,stepCount+1,'noncontiguous solve')
 stepCount++
 assert(s.steps===n&&s.restored===n&&!s.bypass&&!a.fallback&&!g.fallbacks,'solver')
 assert(g.vehicles===5&&g.lifts===2&&g.owned===7784&&a.buffers.length===2&&a.buffers.every(Boolean),'guards')
 assert(v.step===1/60&&v.health===100&&v.h===2&&v.resolution===1,'actor and quality')
 if(l&&Math.abs(l.dy)>1e-9){
  assert(!l.permit&&l.gate.every(x=>!x)&&l.pins.every(x=>!x)&&!l.movingWithPin&&l.ports.every(Boolean),'moving interlock')
  assert(l.deckFit&&l.rider&&l.brake==='brake'&&l.custody==='deck'&&v.mounted&&v.busy&&!v.cap&&!v.calling,'custody')
 }
}
globalThis.__receipt=()=>step()
const yardList=()=>Object.fromEntries((el('m02-unified-yard-controls')?.querySelectorAll('button')||[]).filter(b=>can(b)&&b.dataset.yard).map(b=>[b.dataset.yard,b]))
const coachId='m02.ridge-tide.exchange.car.passenger'
let originalHandles,parkedMine
function checkYard(f){
 const a=f.yard,c=f.coach
 if(a){
  assert(!c&&a.receiver.closed&&a.receiver.bufferEnabled&&a.receiver.bufferSolid&&!a.receiver.donorMounted&&!a.receiver.authority&&!a.routeGrant)
  return
 }
 assert(c&&c.id===coachId&&c.same&&c.handles.length===5,'coach identity')
 originalHandles??=J(c.handles);parkedMine??=J(c.mine)
 assert.equal(originalHandles,J(c.handles))
 assert.equal(parkedMine,J(c.mine))
 assert(c.receiver&&!c.shaft&&!c.donor&&!c.blocked&&!c.hold,'fence / coach')
 assert(f.car[2]===0&&!f.service&&!f.owner.calling&&f.car[1]>100,'mine clear')
 if(c.phase==='calling')assert(!c.door&&c.deck&&c.seat.phase==='walk')
 if(c.phase==='docked'||c.phase==='east')assert(c.v===0&&c.brake==='brake','coach stopped')
 if(['outbound','east','inbound'].includes(c.phase))assert(c.lock&&c.point==='through'&&c.seat.phase==='seated'&&!c.door&&!f.owner.cap)
}
function capture(){
 const canvas=el('world'),d=canvas.dataset,h=canvas.c03ReadOnly,g=canvas.__p0Guard53(),a=canvas.__p0SealedRead()
 const yard=field('m02UnifiedYard'),b=yard?.receiver,coach=field('m02Coach'),shaft=field('m02TideShaft'),t=field('m02TideCall'),trains=field('m02DualTrains'),sw=field('m02TideSwitch'),exit=field('m02ShaftDismount')
 const car=trains[2],peers=trains.slice(0,2),l=field('m02LiftRide'),out=el('m02-rail-controls')?.querySelector('output')?.textContent||''
 const w=cur()
 const f={n:a.steps,label,stick:w.stick,yaw:w.yaw,caption:el('m02-unified-yard-controls')?.querySelector('output')?.textContent,offers:Object.keys(yardList()),coach,owner:{busy:w.busy,riding:w.mounted,cap:w.cap,calling:w.calling},yard:yard&&{receiver:yard.receiver,routeGrant:yard.routeGrant??false,floor:yard.grounded,platform:yard.originalStation,mine:yard.mine,passenger:yard.passenger},p:h.p,ground:h.grounded,busy:h.busy,phase:d.m02RidePhase,anim:h.anim,cap:d.m02AvatarCollider==='true',driving:document.body.classList.contains('m02-riding'),keyAxis:el('stick').firstElementChild?.style.transform,station:d.m02Station,service:d.m02DualActive,board:d.m02CanBoard==='true',sw,l,car,peers,block:d.m02Blocker||'',target:d.m02Target||'',t,
 reverse:field('m02TideReverseBrake'),released:exit&&[exit.id,exit.capsuleEnabled],keys:Object.keys(controls()),out,hint:el('route').textContent,toast:el('toast').textContent,layer:cur().layer,closed:b?[b.closed,b.bufferEnabled,b.bufferSolid,!b.authority,!yard.routeGrant,!b.donorMounted]:null,port:[shaft.noPublicRouting,shaft.closedPort,shaft.externalCap?.id],q:el('quality').selectedIndex,adaptive:el('adaptive').checked,bones:h.bones,clips:h.clips.length,buffers:a.buffers,active:a.active,colliders:h.colliders,hp:el('hp').style.width}
 append(frames,J(f)+'\n')
 frameCount++
 assert.equal(a.steps,n)
 assert.deepEqual(f.port,[true,'m02.ridge-link.run.end','m02.ridge-link.saddle.limit'])
 checkYard(f)
 assert(!f.adaptive&&f.q===2&&f.bones===65&&f.clips===28&&f.hp==='100%','preservation')
 peer??=J(peers);assert.equal(peer,J(peers))
 assert.equal(car[0],code)
 // Tide GUI telemetry is only published when this service owns the active panel.
 if(!coach&&(f.service===code||f.busy||car[2]!==0)){
  assert(t?.live&&t.id===code+'.loaded'&&!t.fault&&!f.block,'identity/hold')
  stock??=t.body;assert.equal(stock,t.body)
 }else assert((coach||!f.busy)&&!car[2]&&!f.service)
 if(t&&stock!==undefined)assert.equal(stock,t.body)
 if(l)assert(!['fault','emergencyBrake'].includes(l.phase)&&!l.movingWithPin)
 if(!coach&&f.phase==='ride')assert(f.busy&&f.driving&&!f.cap&&f.service===code&&!t.calling)
 last=f
 if(n-lastProgress>=590){say('progress');lastProgress=n}
 return f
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
const stationary=f=>f.ground&&!f.busy&&f.cap&&f.phase==='walk'&&!f.driving&&f.car[2]===0
function press(b,k){
 if(typeof b==='string')b=el(b)
 assert(can(b)&&typeof b.onclick==='function','unavailable '+k)
 const e=new Event('click',{cancelable:true});Object.defineProperty(e,'detail',{value:0})
 log('press',{key:k,text:b.textContent.slice(0,92),trusted:e.isTrusted})
 b.dispatchEvent(e)
 assert(!e.defaultPrevented,'click rejected '+k)
 b.onclick(e)
}
function mapKey(){
 assert(!dialog().open&&stationary(last))
 for(const type of ['keydown','keyup']){
  const code='KeyM',e=new KeyboardEvent(type,{code})
  log(type,{code,trusted:e.isTrusted});globalThis['on'+type](e)
 }
 assert(dialog().open&&el('title').textContent.startsWith('自由传送'))
}
const pressed=new Set()
function key(code,yes){
 assert(!dialog().open&&pressed.has(code)!==yes)
 const type=yes?'keydown':'keyup',e=new KeyboardEvent(type,{code})
 log(type,{code,trusted:e.isTrusted})
 globalThis['on'+type](e)
 if(yes)pressed.add(code);else pressed.delete(code)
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
    assert(last.phase==='walk'&&last.cap&&n-start<Math.max(260,init*45+170),'walk limit')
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

function locked(f,k){let q=f.sw
 return q&&q.selected===k&&q.authorized&&!q.pending&&q.real.locked===k&&q.real.seated===k&&q.real.proved&&!q.real.moving
}
const at=(f,x)=>Math.abs(f.car[1]-x)<.00002&&f.car[2]===0
const braked=(f,x)=>at(f,x)&&f.t.arm==='brake'
const seated=f=>f.phase==='ride'&&f.busy&&f.driving&&!f.cap&&f.service===code&&['forward','back','exit'].every(k=>f.keys.includes(k))
const ready=(f,side)=>braked(f,layout.deck)&&f.l.phase==='dock'&&f.l.side===side&&f.l.ready&&f.l.permit&&f.l.deckFit&&f.l.rider&&f.keys.includes('lift')&&locked(f,'west')
const watch=(tag)=>{log('marker',{tag,p:last.p,phase:last.phase,visual:last.keys,car:last.car,options:last.offers,passenger:last.coach?.phase,seat:last.coach?.seat.phase,lift:last.l,sw:last.sw,header:last.hint,tide:last.t});say(tag)}
async function until(test,max,what){
 const start=n
 while(!test(last)){
  if(n-start>=max)throw Error('timeout '+what)
  await frame()
 }
}
async function drive(direction,x,max){
 assert(seated(last)&&last.car[2]===0&&!at(last,x))
 const forward=direction==='W'
 assert(forward||direction==='S')
 assert(forward===(x>last.car[1])&&Math.abs(x-last.car[1])<100)
 const first=n,start=last.car[1],k='Key'+direction
 key(k,true)
 try{
  await until(f=>at(f,x)||n-first>210&&Math.abs(f.car[1]-start)<.00001,max,'drive')
 }finally{key(k,false)}
 await run(2)
 watch('park-'+x)
 assert(seated(last)&&braked(last,x),'target and brake')
}
async function change(k){
 assert(braked(last,layout.signal)&&seated(last))
 press(controls()[k],k)
 await until(f=>locked(f,k),140,k)
 await run(2)
 watch('locked-'+k)
 assert(locked(last,k)&&!last.sw.denied&&braked(last,layout.signal))
}
async function lift(side){
 const before=last
 assert(ready(before,side==='low'?'high':'low')&&seated(before))
 press(controls().lift,'lift')
 await until(f=>f.l.phase!=='dock',100,'securing')
 await until(f=>ready(f,side),3390,'lift-'+side)
 await run(2)
 watch('lift-'+side)
 const dy=last.l.y-before.l.y
 assert(ready(last,side)&&seated(last)&&Math.abs(dy-(side==='low'?-layout.rise:layout.rise))<.0001)
 assert(Math.abs((last.p[1]-before.p[1])-dy)<.001&&Math.abs((last.t.position.y-before.t.position.y)-dy)<.001)
}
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
async function guide(){
 assert(stationary(last)&&!last.coach&&last.layer==='L0'&&last.station===high)
 const start=last
 const pick=menu()('换乘银岭客车')
 assert(pick&&can(pick))
 press(pick,'start-guide')
 await tick();assert(!dialog().open)
 ts=cur().time;await run(2)
 log('guide',{from:start.p,at:last.p,before:start.hint,after:last.hint,toast:last.toast,enabled:can(pick)})
 watch('guide-on')
}
async function challenge(code){
 const t=last.coach
 assert(t?.lock&&t.seat.phase==='seated'&&!t.door&&!last.offers.includes('stand')&&!last.service)
 if(code==='KeyF')await until(f=>Math.abs(f.coach.v)>.3,180,'moving')
 else assert(code==='KeyW'&&t.phase==='east'&&t.v===0)
 const start=last
 const send=type=>{
  const e=new KeyboardEvent(type,{code})
  globalThis['on'+type](e)
  log('probeKey',{type,code,trusted:e.isTrusted,prevented:e.defaultPrevented,session:t.phase})
 }
 send('keydown')
 try{await run(2)}finally{send('keyup')}
 await run(2)
 const c=last.coach
 log('refusal',{code,start:start.n,phase:c.phase,delta:c.travel.totalM-start.coach.travel.totalM,offer:last.offers,lock:c.lock,seat:c.seat.phase,service:last.service,v:c.v})
 assert(t.phase===c.phase&&c.lock&&!c.door&&c.seat.phase==='seated'&&!last.offers.includes('stand')&&!last.service)
 assert(code==='KeyW'?c.v===0&&c.travel.totalM===start.coach.travel.totalM:c.v>0&&c.travel.totalM>start.coach.travel.totalM)
}
let landed=false
async function cmd(line){
 const [op,k,v,tol]=line.trim().split(/\s+/)
 label=line
 log('command',{line})
 if(op==='start'){
  assert(!landed&&stationary(last)&&dist(last.p,0,115)<.14)
  mapKey();assert(dialog().open&&el('title').textContent.startsWith('自由传送'))
  press(el('layerNav').children.find(b=>b.dataset.layer==='L-2'),'L-2')
  const b=el('destinations').children.find(x=>x.id==='windstars.base.network.tide')
  assert(b&&b.textContent.includes('潮汐祭场'))
  press(b,b.id)
  assert(!dialog().open)
  step('map')
  landed=true
  await run(5)
  assert(last.layer==='L-2'&&stationary(last)&&dist(last.p,-97,-201)<4&&at(last,layout.home))
  watch('at-tide')
 }else if(op==='guide')await guide()
 else if(op==='challenge')await challenge(k)
 else if(op==='walk')await walk(+k,+v,+tol)
 else if(op==='wait')await run(+k)
 else if(op==='board'){
  assert(last.board&&stationary(last)&&last.station===k&&last.service===code&&last.t.arm==='brake')
  press(controls().board,'board')
  await until(seated,100,'board')
  await run(2)
  watch('sat-'+k)
  assert(seated(last)&&last.station===k)
 }else if(op==='choose'){
  assert(seated(last)&&last.car[2]===0&&['m02.silver-ridge.a','m02.tide-ledge.b'].includes(k))
  press(controls().auto,'auto')
  press(controls()[k],k)
  await frame()
  assert.equal(last.target,k)
 }else if(op==='drive'){
  const x={deck:layout.deck,signal:layout.signal,home:layout.home,high:layout.stop.find(q=>q[0]===high)[1]}[v]
  await drive(k,x,v==='high'||last.car[1]>layout.deck+.1?5650:2550)
 }else if(op==='switch')await change(k)
 else if(op==='lift')await lift(k)
 else if(op==='exit'){
  assert(seated(last)&&last.station===k&&last.car[2]===0&&last.t.arm==='brake')
  press(controls().exit,'exit')
  await until(stationary,110,'station exit')
  await run(4)
  watch('walk-'+k)
  assert(stationary(last)&&last.board)
 }else if(op==='yard'){
  const b=yardList()[k]
  assert(['passenger','deploy','sit','depart','return','stand','retract'].includes(k)&&!dialog().open&&b)
  log('yardPress',{key:k,text:b.textContent,options:last.offers,phase:last.coach?.phase,seat:last.coach?.seat.phase})
  press(b,'yard.'+k)
  await frame()
 }else if(op==='goal'){
  const goal={
   arrive:c=>c.phase==='docked'&&c.legs===1&&yardList().deploy,
   seat:c=>c.seat.phase==='seated'&&c.door&&yardList().depart,
   east:c=>c.phase==='east'&&c.lock&&c.v===0&&yardList().return,
   home:c=>c.phase==='docked'&&c.legs===3&&!c.lock&&c.door&&yardList().stand,
   walk:c=>c.seat.phase==='walk'&&stationary(last)&&yardList().retract
  }[k]
  assert(goal&&last.coach)
  await until(f=>goal(f.coach), +v,'coach '+k)
  await run(2)
  watch('coach-'+k)
 }else if(op==='cabin'){
  const c=last.coach
  assert(c?.door&&c.fixed&&!c.v&&stationary(last)&&c.stand&&['aisle','stand','foot'].includes(k))
  const f=c.foot,u=c.sill,p=c.stand,dx=u[0]-f[0],dz=u[2]-f[2]
  const a=((p[0]-f[0])*dx+(p[2]-f[2])*dz)/(dx*dx+dz*dz)
  const [x,z]=k==='aisle'?[f[0]+a*dx,f[2]+a*dz]:[c[k][0],c[k][2]]
  await walk(x,z,.095)
  watch('cabin-'+k)
  assert(k==='foot'?last.coach.deck:k==='stand'?yardList().sit:last.coach.coachFloor)
 }else if(op==='coast'){
  assert(seated(last)&&ready(last,'high'))
  key('KeyW',true)
  try{await until(f=>f.car[1]>layout.highPort+1.7,480,'leave-deck')}
  finally{key('KeyW',false)}
  await until(f=>f.car[2]===0&&f.t.arm==='brake',480,'coast')
  await run(2)
  assert(last.car[1]<layout.highPort+7&&seated(last)&&last.keys.includes('auto'))
  watch('upper-selection')
 }else if(op==='pick'){
  assert(seated(last)&&last.car[2]===0)
  const b=controls()[k]
  assert(b)
  press(b,k)
  await frame()
 }else if(op==='settle'){
  await run(+k)
  assert(stationary(last))
  watch('on-foot')
 }else if(op==='until')await until(f=>f.hint.includes(k)||f.toast.includes(k),+v,k)
 else if(op==='observe')watch(k)
 else if(op==='finish'){
  assert(!dialog().open&&pressed.size===0&&held===-1&&stationary(last))
  dispatchEvent(new Event('pagehide'));await tick()
  assert(!env.errors.length)
  const digest=name=>sha(read(name))
  log('closed',{storage:view(),checks,retries,errors:env.errors.length,loaded:env.loaded.size,frames:frameCount,stepCount,steps:digest(written),samples:digest(frames)})
  console.log('CLOSED',n,view().visits);process.exit(0)
 }else throw Error('unknown input')
}
async function play(){
 assert(!storage.length)
 log('new',{pin,before:view(),observed:sha(observed)})
 await import(entry.href)
 await globalThis.__ready;hook.deregister()
 assert(!globalThis.__restored)
 ts=cur().time
 const b=el('stick')
 b.getBoundingClientRect=()=>({left:30,top:257,width:110,height:110})
 b.setPointerCapture=id=>{held=id};b.hasPointerCapture=id=>held===id;b.releasePointerCapture=id=>{if(held===id)held=-1}
 // Fresh high quality selected through the shipped launcher controls.
 const settings=el('settings')
 assert(can(settings)&&!dialog().open)
 settings.onclick(new Event('click'))
 assert(dialog().open)
 const select=el('quality')
 select.selectedIndex=2
 select.onchange(new Event('change'))
 assert(select.selectedIndex===2&&!el('adaptive').checked)
 el('close').onclick(new Event('click'));await tick()
 assert(!dialog().open)
 log('verified-settings',{checks,q:select.selectedIndex,adaptive:el('adaptive').checked})
 ts=cur().time
 await run(6)
 assert(stationary(last)&&dist(last.p,0,115)<.14)
 const {home,signal,reverseSignal,deck,rise,stop,lowPort,highPort}=field('m02TideShaft')
 layout={home,signal,reverseSignal,deck,rise,stop,lowPort,highPort}
 log('route',{layout});console.log('layout',J(layout))
 assert(Math.abs(signal-2.55)<.0001&&Math.abs(deck-36.0833076)<.0001&&Math.abs(rise-58.4351948)<.0001)
 say('meadow');console.log('READY')
 const rl=createInterface({input:process.stdin,terminal:false,crlfDelay:Infinity})
 for await(let batch of rl){
  for(const line of batch.split('|').map(s=>s.trim()).filter(Boolean)){
   try{await cmd(line)}
   catch(e){
    const err=String(e).slice(0,170),where=String(e.stack).match(/trip\.mjs:\d+:\d+/)?.[0]
    log('interruption',{line,err,where});console.error('INTERRUPTION',err,where)
    throw e
   }
  }
  say('current');console.log('READY')
 }
 throw Error('stdin closed without finish')
}
play().catch(e=>{log('failure',{message:String(e).slice(0,200)});console.error(String(e.stack).slice(0,550));process.exit(2)})
