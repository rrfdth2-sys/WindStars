// Reuse the tested native B2 host with no changes to gameplay.
// Original production Web module on the pinned CPU Three list / DOM host.
// Replay only captured real UI inputs. DOM callbacks here are untrusted. No video or real timing claim.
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
Object.assign(globalThis,{innerWidth:844,innerHeight:390,devicePixelRatio:1,matchMedia:q=>({media:q,matches:q.includes("pointer:coarse"),addEventListener(){}})})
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
observed=once(observed,head,'globalThis.__observe=()=>({p:P.p.toArray(),ground:x.grounded,cap:x.capsule.isEnabled(),busy:'+rail+'?.busy(),mounted:'+rail+'?.mounted(),calling:'+rail+'?.calling(),layer:A.layer(P.p),time:'+clk+',h,step:'+dt+',health:P.health,swim:P.swim,resolution:c,yaw:Nl,model:P.yaw,anim:P.anim,delta:x.relative.toArray()});'+head)
// Snapshot the arguments adjacent to the unchanged controller call. Never substitute a request or movement.
const query='o.computeColliderMovement(this.capsule,e??t.clone().multiplyScalar(r1),'
observed=once(observed,query,'globalThis.__before(l,t,r1,e);'+query)
const solved='let d=o.computedMovement();'
observed=once(observed,solved,solved+'globalThis.__after(o,d);')
const hook=registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url!==entry.href)return got
 assert.equal(sha(Buffer.from(got.source)),pin.indexSHA)
 return {...got,source:observed}
}})

let n=0,ts,before,after
write(out,'',{flag:'wx',mode:0o600})
function log(event,data={}){append(out,J({event,n,...data})+'\n')}
const tick=()=>new Promise(r=>setImmediate(r))
const dialog=()=>document.querySelector('dialog')
const cur=()=>globalThis.__observe()
const can=b=>b?.isConnected&&!b.disabled&&!b.hidden
const xyz=o=>[o.x,o.y,o.z]
globalThis.__before=(p,t,step,extra)=>{
 if(n>=510)before={from:xyz(p),requested:extra?xyz(extra):xyz(t).map(v=>v*step),special:!!extra}
}
globalThis.__after=(k,d)=>{
 if(n<510)return
 const collisions=[]
 for(let i=0;i<k.numComputedCollisions();i++){
  const hit=k.computedCollision(i)
  collisions.push({normal:xyz(hit.normal1),point:xyz(hit.witness1),type:hit.collider?.shapeType(),fixed:!hit.collider?.parent(),sensor:hit.collider?.isSensor()})
 }
 after={computed:xyz(d),collisions}
}
globalThis.__receipt=()=>{
 const v=cur(),c=el('world'),a=c.__p0SealedRead(),s=c.__p0SolverRead(),g=c.__p0Guard53()
 assert.equal(a.steps,n+1);n++
 assert(v.step===1/60&&v.health===100&&v.h===2&&v.resolution===1&&!v.swim&&!v.busy&&v.cap&&!v.mounted&&!v.calling)
 assert(s.steps===n&&s.restored===n&&!s.bypass&&!a.fallback&&!g.fallbacks,'solver')
 assert(g.vehicles===5&&g.lifts===2&&g.owned===7784&&a.buffers.length===2&&a.buffers.every(Boolean),'guards')
 if(n>510)assert(before&&after&&!before.special)
 log('solve',{p:v.p,ground:v.ground,anim:v.anim,yaw:v.yaw,model:v.model,
  solver:[s.steps,s.restored,s.bypass],guards:[g.owned,g.vehicles,g.lifts],buffers:a.buffers,
  ...(n>510&&{...before,...after,applied:v.delta})})
 before=after=undefined
}
const {box,events}=JSON.parse(read(join(root,'contacts.json')))
const captures=new Map()
function touch(x){
 const b=el(x.control)
 assert(can(b)&&!!dialog().open===x.open)
 assert(['world','stick','jump','dodge','settings','close'].includes(x.control))
 const click=x.event==='click',kind='on'+x.event
 const e=new Event(x.event,{cancelable:true})
 Object.assign(e,{pointerType:'touch',pointerId:x.id,button:0,isPrimary:x.primary,clientX:x.x,clientY:x.y})
 assert(!e.isTrusted)
 log('callback',{type:x.event,key:x.control,pointer:x.id,handler:typeof b[kind]==='function',trusted:e.isTrusted})
 // #dodge commits on down. The original button has a cancel handler and relies on automatic capture release on up.
 if(x.control==='dodge'&&x.event==='pointerup'){
  assert(typeof b.onpointerdown==='function'&&typeof b.onpointercancel==='function'&&typeof b.onpointerup!=='function')
  assert(captures.get(x.id)===b)
  b.dispatchEvent(e)
 }else if(typeof b[kind]==='function')b[kind](e)
 else assert(x.control==='stick'&&click||['close','settings'].includes(x.control)&&!click,'absent callback')
 if(x.event==='pointerup')captures.delete(x.id)
}
function configuration(){
 const b=el('stick')
 b.getBoundingClientRect=()=>({left:box.x-box.w/2,top:box.y-box.h/2,width:box.w,height:box.h})
 for(const k of ['world','stick','jump','dodge']){
  const btn=el(k)
  btn.setPointerCapture=id=>captures.set(id,btn)
  btn.hasPointerCapture=id=>captures.get(id)===btn
  btn.releasePointerCapture=id=>captures.delete(id)
 }
}
async function replay(){
 assert.equal(storage.length,0)
 log('init',{pin,empty:true,host:'native CPU test callbacks, empty natural spawn',observer:sha(observed)})
 await import(entry.href)
 await globalThis.__ready;hook.deregister()
 assert(!globalThis.__restored)
 configuration()
 // Same fresh high-quality selection as play.mjs via the original settings callbacks.
 el('settings').onclick(new Event('click'))
 assert(dialog().open)
 const select=el('quality')
 select.selectedIndex=2
 select.onchange(new Event('change'))
 el('close').onclick(new Event('click'))
 assert(!dialog().open)
 ts=cur().time
 let count=0
 while(n<600){
  while(events[count]?.n===n){
   const r=events[count++]
   touch(r)
   if(r.control==='close'&&r.event==='click')ts=cur().time
  }
  assert(!dialog().open)
  const previous=n
  env.raf(ts=Math.ceil(ts)+100)
  await tick()
  if(document.body.dataset.ready!=='1')for(let i=0;i<500&&document.body.dataset.ready!=='1';i++)await tick()
  assert.equal(document.body.dataset.ready,'1',el('loading')?.textContent)
  assert.equal(n,previous+6)
  const c=el('world'),v=c.c03ReadOnly,shaft=JSON.parse(c.dataset.m02TideShaft),yard=JSON.parse(c.dataset.m02UnifiedYard)
  assert(v.bones===65&&v.clips.length===28&&!el('adaptive').checked&&el('quality').selectedIndex===2)
  assert(shaft.noPublicRouting&&shaft.closedPort==='m02.ridge-link.run.end'&&shaft.externalCap.id==='m02.ridge-link.saddle.limit')
  assert(yard.receiver.closed&&yard.receiver.bufferEnabled&&yard.receiver.bufferSolid&&!yard.receiver.authority&&!yard.routeGrant&&!yard.receiver.donorMounted)
  if(n===48)assert(Math.hypot(v.p[0],v.p[2]-115)<.13)
 }
 assert(count===events.length&&captures.size===0&&env.errors.length===0)
 dispatchEvent(new Event('pagehide'));await tick()
 log('end',{received:count,captures:captures.size,errors:env.errors.length})
 console.log('native done',n,count)
 process.exit(0)
}
replay().catch(e=>{log('failure',{message:String(e).split('\n')[0].slice(0,124),at:n});console.error(String(e.stack).slice(0,550));process.exit(2)})
