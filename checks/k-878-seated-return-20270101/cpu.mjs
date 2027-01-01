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
const drive='_a(i1),u0-=i1'
observed=once(observed,drive,drive.replace(',',',globalThis.__receipt(),'))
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

let n=0,ts,last,retries=0
globalThis.__s43retry=()=>{retries++;log('retry')}
write(out,'',{flag:'wx',mode:0o600})
function log(event,data={}){append(out,J({event,n,...data})+'\n');if(['init','press','walk','menu','end','leg','failure','east','home','key','refusal'].includes(event))console.log(event,n,J(data).slice(0,165))}
const tick=()=>new Promise(r=>setImmediate(r))
const dialog=()=>document.querySelector('dialog')
const cur=()=>globalThis.__observe()
const can=b=>b?.isConnected&&!b.disabled&&!b.hidden
globalThis.__receipt=(origin='frame')=>{
 const v=cur(),c=el('world'),a=c.__p0SealedRead(),s=c.__p0SolverRead(),g=c.__p0Guard53()
 assert.equal(a.steps,n+1);n=a.steps
 assert(v.step===1/60&&v.health===100&&v.h===2&&v.resolution===1&&!v.swim)
 assert(s.steps===n&&s.restored===n&&!s.bypass&&!a.fallback&&!g.fallbacks,'solver')
 assert(g.vehicles===5&&g.lifts===2&&g.owned===7784&&a.buffers.length===2&&a.buffers.every(Boolean),'guards')
 const yard=JSON.parse(c.dataset.m02Coach||'null')
 const train=yard&&{tick:yard.tick,phase:yard.phase,seat:yard.seat.phase,revision:yard.seat.revision,door:yard.door,lock:yard.lock,fixed:yard.fixed,v:yard.v,s:yard.s,body:yard.body,
  total:yard.travel.totalM,berth:yard.berth,brake:yard.brake,permitted:yard.permitted,peakGap:yard.peakGap,point:yard.point,mine:yard.mine,same:yard.same,receiver:yard.receiver,donor:yard.donor,shaft:yard.shaft,legs:yard.legs,hold:yard.hold,blocked:yard.blocked}
 log('solve',{origin,train,p:v.p,ground:v.ground,anim:v.anim,cap:v.cap,busy:v.busy,mounted:v.mounted,calling:v.calling,
  solver:[s.steps,s.restored,s.bypass],guards:[g.owned,g.vehicles,g.lifts],buffers:a.buffers,hp:v.health,preset:v.h,res:v.resolution})
}
function shown(b){
 if(!can(b))return false
 for(let p=b;p;p=p.parentNode)if(p.hidden||p.inert)return false
 return true
}
function panels(){
 const ui=el('m02-unified-yard-controls'), driver=el('m02-rail-controls')
 const keys=(driver?.querySelectorAll('button')||[]).filter(shown).map(b=>b.dataset.m02||b.dataset.m02Shaft||b.dataset.m02Destination).filter(Boolean)
 const state=Object.fromEntries((ui?.querySelectorAll('button')||[]).filter(b=>b.dataset.yard).map(b=>[b.dataset.yard,[!!b.hidden,!!b.disabled,shown(b)]]))
 return {keys,state,active:!!ui&&!ui.hidden,passenger:!!ui?.classList.contains('m02-coach-occupied'),label:ui?.querySelector('output')?.textContent}
}
const yardList=()=>Object.fromEntries((el('m02-unified-yard-controls')?.querySelectorAll('button')||[]).filter(b=>shown(b)&&b.dataset.yard).map(b=>[b.dataset.yard,b]))
function capture(){
 const w=el('world'),d=w.dataset,h=w.c03ReadOnly,field=k=>JSON.parse(d[k]||'null')
 const coach=field('m02Coach'),shaft=field('m02TideShaft'),y=field('m02UnifiedYard'),b=y?.receiver
 assert(h.bones===65&&h.clips.length===28&&h.hp!==0&&!el('adaptive').checked&&el('quality').selectedIndex===2)
 assert(shaft.noPublicRouting&&shaft.closedPort==='m02.ridge-link.run.end'&&shaft.externalCap.id==='m02.ridge-link.saddle.limit')
 const closed=b?[b.closed,b.bufferEnabled,b.bufferSolid,!b.authority,!y.routeGrant,!b.donorMounted]:coach?[coach.receiver,!coach.donor,!coach.shaft]:[]
 assert(closed.length&&closed.every(Boolean))
 last={n,p:h.p,ground:h.grounded,busy:h.busy,cap:d.m02AvatarCollider==='true',stick:cur().stick,axis:el('stick').firstElementChild.style.transform||'',anim:h.anim,phase:d.m02RidePhase,
  driving:document.body.classList.contains('m02-riding'),car:field('m02DualTrains')[2],layer:cur().layer,board:d.m02CanBoard,offer:Object.keys(yardList()),closed,guide:el('route').textContent,toast:el('toast').textContent,high:el('quality').selectedIndex===2,adaptive:el('adaptive').checked,actor:[h.bones,h.clips.length],
  
  service:d.m02DualActive??'',panel:coach?panels():null,stage:coach?.phase,seat:coach?.seat.phase,coach:coach&&{id:coach.id,same:coach.same,pass:coach.seat,flags:[coach.receiver,!coach.donor,!coach.shaft],handles:coach.handles,
   tick:coach.tick,s:coach.s,role:coach.seat,point:coach.point,lock:coach.lock,permitted:coach.permitted,body:coach.body,passenger:coach.player,
   peakGap:coach.peakGap,travel:coach.travel,door:coach.door,fixed:coach.fixed,deck:coach.deck,coachFloor:coach.coachFloor,foot:coach.foot,edge:coach.edge,sill:coach.sill,stand:coach.stand,v:coach.v,
   brake:coach.brake,total:coach.travel.totalM,hold:coach.hold,blocked:coach.blocked,mine:coach.mine,legs:coach.legs,berth:coach.berth,queued:coach.queued,charge:coach.charge}}
 log('frame',last)
 if(coach){
   assert(coach.same&&!coach.hold&&!coach.blocked)
   if(coach.door)assert(coach.fixed&&coach.v===0&&coach.brake==='brake'&&coach.phase==='docked')
 }
 return last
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

async function until(test,max,what){
 const start=n
 while(!test(last)){
  if(n-start>=max)throw Error('timeout '+what)
  await frame()
 }
}
function capturePlate(node){
 node.setPointerCapture=ptr=>{held=ptr};node.hasPointerCapture=ptr=>held===ptr;node.releasePointerCapture=ptr=>{if(held===ptr)held=-1}
}
// Only public controls. This native DOM cannot deliver a trusted blank-map tap.
function mapWalk(){
 assert(stationary(last)&&last.layer==='L0')
 press('map','map')
 assert(dialog().open&&el('title').textContent.startsWith('自由传送'))
 const id='windstars.base.network.ore-lift-1',b=el(id)
 assert(can(b)&&b.textContent.includes('银松林站')&&el('destinations').contains(b))
 press(b,id);assert(!dialog().open)
 // Physics.warp steps Rapier synchronously in the button callback, outside RAF.
 globalThis.__receipt('map')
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
// Public trail starting at the named surface station. Join the short end of the guide on the outside of the yard.
const route=[[-85.98,-92.87],[-79.33,-97.93],[-69.59,-103.94],[-67.06,-115.88],[-66.44,-128.25],[-56,-137.86],[-55.99,-145.88],[-56.47,-161.93],[-56.48,-177.92],[-56.21,-193.93],[-55.49591,-201.292]]
async function joinGuide(){
 const pick=menu()('换乘银岭客车')
 assert(pick&&can(pick))
 press(pick,'start-guide')
 await tick();assert(!dialog().open)
 ts=cur().time;await run(2)
 log('guide',{p:last.p,hint:last.guide,toast:last.toast,start:last.n})
 assert(last.guide.includes('走上银岭站台')||last.guide.includes('沿站外坡道右转'),last.guide)
}
async function settings(label){
 const before=last
 press('settings','settings')
 assert(dialog().open&&el('title').textContent==='世界设置')
 log('menu',{label,seat:last.seat,p:last.p,cap:last.cap,busy:last.busy,title:el('title').textContent})
 press('close','close');assert(!dialog().open);ts=cur().time
 await run(3)
 assert.deepEqual(last.stick,[-1,0,0])
 log('resume',{label,from:before.p,p:last.p,seat:last.seat,axis:last.axis,stick:last.stick,cap:last.cap,busy:last.busy})
 assert(last.seat===before.seat&&last.cap===before.cap&&last.busy===before.busy&&!last.axis&&Math.hypot(...last.p.map((x,i)=>x-before.p[i]))<.05)
}
async function yard(key){
 assert(['passenger','deploy','sit','depart','return','stand','retract'].includes(key)&&!dialog().open)
 press(yardList()[key],'yard/'+key)
 await frame()
}
async function cabin(k){
 const c=last.coach
 assert(c?.door&&c.fixed&&!c.v&&stationary(last)&&c.stand&&['aisle','stand','foot'].includes(k))
 const f=c.foot,u=c.sill,p=c.stand,dx=u[0]-f[0],dz=u[2]-f[2]
 const a=((p[0]-f[0])*dx+(p[2]-f[2])*dz)/(dx*dx+dz*dz)
 const [x,z]=k==='aisle'?[f[0]+a*dx,f[2]+a*dz]:[c[k][0],c[k][2]]
 await walk(x,z,.095)
 log('leg',{label:k,p:last.p,ground:last.ground})
 assert(k==='foot'?last.coach.deck:k==='stand'?yardList().sit:last.coach.coachFloor)
}
async function accidental(code,arrival){
 const f=last
 assert(f.seat==='seated'&&f.coach.lock&&!f.coach.door&&!f.offer.includes('stand')&&!dialog().open)
 const send=type=>{
  const e=new KeyboardEvent(type,{code})
  globalThis['on'+type](e)
  log('key',{type,code,trusted:e.isTrusted,prevented:e.defaultPrevented,scene:f.stage})
 }
 send('keydown')
 try{await run(2)}finally{send('keyup')}
 await run(2)
 log('refusal',{code,stage:last.stage,v:last.coach.v,offer:last.offer,locked:last.coach.lock,seat:last.seat,service:last.service})
 assert(f.stage===last.stage&&last.busy&&!last.cap&&last.seat==='seated'&&last.coach.lock&&!last.coach.door&&!last.offer.includes('stand'))
 if(arrival)assert(last.stage==='east'&&last.coach.v===0&&last.offer.includes('return'))
}
async function passenger(){
 assert(last.seat==='seated'&&last.offer.includes('depart')&&last.coach.door)
 await yard('depart')
 await until(f=>f.stage==='outbound'&&Math.abs(f.coach.v)>.3,180,'outbound')
 await accidental('KeyF',false)
 await until(f=>f.stage==='east'&&f.coach.legs===2&&f.coach.v===0&&yardList().return,1300,'east')
 await run(3)
 log('east',{s:last.coach.s,p:last.p,rail:last.coach.total,hint:last.panel.label,buttons:last.offer})
 await accidental('KeyW',true)
 await yard('return')
 await until(f=>f.stage==='inbound'&&Math.abs(f.coach.v)>.3,180,'inbound')
 await accidental('KeyF',false)
 await until(f=>f.stage==='docked'&&f.coach.legs===3&&!f.coach.lock&&f.coach.door&&yardList().stand,1300,'home')
 await run(3)
 log('home',{s:last.coach.s,p:last.p,rail:last.coach.total,hint:last.panel.label,buttons:last.offer})
}
async function replay(){
 assert.equal(storage.length,0)
 log('init',{pin,empty:true,host:'native CPU test callbacks, empty natural spawn',observer:sha(observed)})
 await import(entry.href)
 await globalThis.__ready;hook.deregister()
 assert(!globalThis.__restored)
 capturePlate(el("stick"))
 el("stick").getBoundingClientRect=()=>({left:30,top:257,width:110,height:110})
 // Same fresh high-quality selection as play.mjs via the original settings callbacks.
 el('settings').onclick(new Event('click'))
 assert(dialog().open)
 const select=el('quality')
 select.selectedIndex=2
 select.onchange(new Event('change'))
 el('close').onclick(new Event('click'))
 assert(!dialog().open)
 ts=cur().time
 await run(8);assert(stationary(last)&&Math.hypot(last.p[0],last.p[2]-115)<.14)
 mapWalk()
 ts=cur().time;await run(5)
 assert(last.layer==='L0'&&dist(last.p,-86,-87.55)<4)
 log('arrival',{p:last.p,layer:last.layer})
 for(const [x,z]of route)await walk(x,z,.175)
 await joinGuide()
 await walk(-61.47016987,-203.5872842,.10)
 await walk(-61.76424,-202.82183,.09)
 await run(3)
 assert(last.offer.includes('passenger'))
 log('platform',{p:last.p,guide:last.guide,toast:last.toast,offer:last.offer})
 await yard('passenger')
 await until(f=>f.stage==='docked'&&f.coach.legs===1&&yardList().deploy,1200,'arrival')
 await run(3)
 assert(last.coach.v===0&&last.coach.brake==='brake')
 await yard('deploy');await run(3)
 await cabin('aisle');await cabin('stand');await settings('aisle')
 await yard('sit')
 await until(f=>f.seat==='seated'&&f.coach.door&&yardList().depart,170,'seat')
 await run(3)
 await settings('seated')
 await passenger()
 await yard('stand')
 await until(f=>f.seat==='walk'&&stationary(f)&&yardList().retract,170,'rise')
 await run(3)
 await cabin('aisle');await cabin('foot');await run(3)
 await yard('retract');await run(3)
 assert(!last.coach.door&&last.coach.deck&&stationary(last)&&yardList().deploy&&!last.axis)
 assert.deepEqual(last.stick,[-1,0,0])
 assert(held===-1&&env.errors.length===0&&retries===0)
 dispatchEvent(new Event('pagehide'));await tick()
 log('end',{errors:env.errors.length,held,retries,assets:env.loaded.size})
 console.log('occupied journey complete',n)
 process.exit(0)
}
replay().catch(e=>{log('failure',{message:String(e).split('\n')[0].slice(0,124),at:n});console.error(String(e.stack).slice(0,550));process.exit(2)})
