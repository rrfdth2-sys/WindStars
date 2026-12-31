// DryBank 876 unmodified game logic. Drive only the stock DOM handlers, never scene state.
import {readFileSync as read,writeFileSync as write,readdirSync,lstatSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {reader} from './observer.mjs'
import {gunzipSync} from 'node:zlib'
const [root,three,out]=process.argv.slice(2).map(k=>resolve(k))
const here=p=>new URL('../'+p,import.meta.url)
const environment=here('p0-mobile-present-20261230/env.mjs')
const lists=here('p0-render-870-20261231/lists.mjs')
const digest=b=>createHash('sha256').update(b).digest('hex'),J=JSON.stringify
const web=join(root,'web'),m=JSON.parse(read(join(root,'trace-build.json')))
assert.equal(m.mode,'stock');assert.equal(m.source,'34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145')
assert.equal(m.raw,'574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee')
assert.equal(m.observed,'42fb21e8c92f15e023248c3151ecbd667f4f5478672e839b62752490dc49158b')
assert.equal(digest(read(join(root,'dom.json'))),'8eaa0f4a3757def19ce2765f142e0bc034b0d5a44de855d8df55ef3c0a7a141a')
assert.equal(digest(read(environment)),'c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086')
const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
 const path=join(web,name),s=lstatSync(path)
 assert(!s.isSymbolicLink())
 return s.isFile()?[{name,bytes:s.size,sha256:digest(read(path))}]:[]
})
assert.equal(digest(J(files)),m.observed)
const launch=files.filter(f=>/^assets\/index-.*\.js$/.test(f.name))
assert.equal(files.length,101);assert.equal(launch.length,1)
const {host}=await import(environment.href),env=host(root),el=env.id
assert.equal(digest(read(lists)),'29f5ab38ec311f4edf8fab5fa978fd708e449c86d91b62ab7d849224379722bb')
assert.equal(digest(read(join(three,'src/Three.Core.js'))),'7058d79a1e5b06173401fbe79d331c4af4c73198c74add964771b5bd7f1afd1b')
const {setup}=await import(lists.href),inspect=reader(),pins=await setup(three,inspect.obs)
inspect.hook()
const originalFetch=globalThis.fetch
assert.equal(localStorage.length,0)
const webRaw=gunzipSync(Buffer.from(read(here('c03-drybank-shore-web-20261231/web.jsonl.gz.b64.00'),'ascii'),'base64'))
assert.equal(digest(webRaw),'b0426f9ca60acbfd6620e372824960d11d7c6b7f210f9fe2831a4b3ea0358403')
const reference=webRaw.toString().trim().split('\n').map(v=>JSON.parse(v))
const input=reference.filter(r=>r.kind==='input'&&r.step<=427&&(['pointerdown','pointermove','pointerup'].includes(r.type)))
assert(input.every(r=>r.trusted))
const bystep=new Map(reference.filter(r=>r.kind==='frame').map(r=>[r.step,r]))
const site='windstars.base.water.shallows'
assert.deepEqual(input.map(r=>[r.step,r.type,r.key]),[[126,'pointerdown','radar'],[126,'pointerup','map'],[126,'pointerdown',site],[126,'pointerup',site],[157,'pointerdown','stick'],[319,'pointermove','stick'],[397,'pointerup','stick'],[415,'pointerdown','run']])
let probes=0
globalThis.fetch=async(r,o)=>{
 const url=new URL(typeof r==='string'?r:r.url??r,location.href)
 if(url.href==='https://appassets.androidplatform.net/__windstars_installed_build.json'){
  probes++;return new Response(null,{status:204})
 }
 return originalFetch(r,o)
}
// Extend the lightweight host's no-op DOM capture API only. The test input is synthetic and untrusted.
const held=new Map(),caps=new Map(),events=[]
const ui=globalThis.HTMLElement.prototype
if(!('firstChild'in ui))Object.defineProperty(ui,'firstChild',{get(){return this.children[0]}})
ui.setPointerCapture=function(id){assert(held.has(id));caps.set(id,this)}
ui.hasPointerCapture=function(id){return caps.get(id)===this}
ui.releasePointerCapture=function(id){if(this.hasPointerCapture(id))caps.delete(id)}
const tick=()=>new Promise(r=>setImmediate(r))
let stage='boot',pid=31
const note=(type,id,p=null,x=null,y=null)=>events.push({type,id,p,x,y,step:__snap().canvas.__p0SealedRead().steps})
async function run(){
 await import(pathToFileURL(join(web,launch[0].name)))
 await globalThis.__boot
 let ts=__snap().last
 env.raf(ts)
 for(let i=0;i<340&&document.body.dataset.ready!=='1';i++){await tick();if(globalThis.failBoot)throw globalThis.failBoot}
 assert.equal(document.body.dataset.ready,'1')
 const {game,canvas,rail,hero,phys}=__snap(),seal=()=>canvas.__p0SealedRead()
 const guard=canvas.__p0Guard53(),q=canvas.c03ReadOnly,dialog=document.querySelector('dialog')
 const stock={source:m.source,manifest:m.raw,qa:m.observed,host:digest(read(environment)),actor:q.actor,bones:q.bones,clips:q.clips,tail:q.tail,spawn:q.p,vehicles:guard.vehicles,lifts:guard.lifts}
 assert(guard.vehicles===5&&guard.lifts===2&&q.bones===65&&q.clips.length===28&&q.courtSkills)
 assert.equal(__snap().step,1/60);assert(!globalThis.__wsF)
 assert(Math.hypot(q.p[0],q.p[2]-115)<.1)
 el('settings').click()
 const high=el('quality'),adaptive=el('adaptive')
 if(high.selectedIndex!==2){high.selectedIndex=2;high.onchange(new Event('change'))}
 if(adaptive.checked)adaptive.click()
 el('close').click()
 ts=__snap().last
 const step=()=>seal().steps
 function pointer(type,n,id,x=0,y=0){
  const target=el(n),r=target.getBoundingClientRect()
  assert(target&&target.isConnected)
  if(type==='pointerdown'){
   assert(!held.has(id));held.set(id,{n,x,y,primary:held.size===0})
  }
  const a=held.get(id);assert(a&&a.n===n)
  if(type==='pointermove'){a.x=x;a.y=y}
  const ev=new Event(type,{cancelable:true})
  Object.defineProperties(ev,Object.fromEntries(Object.entries({pointerId:id,pointerType:'touch',isPrimary:a.primary,
   clientX:r.left+r.width*(.5+.355*a.x),clientY:r.top+r.height*(.5-.355*a.y),
   timeStamp:ts,button:0,buttons:/up|cancel|lost/.test(type)?0:1}).map(([k,value])=>[k,{value}])))
  assert(!ev.isTrusted)
  if(type==='pointerdown')window.dispatchEvent(ev)
  target['on'+type]?.(ev)
  note(type,n,id,a.x,a.y)
  if(type==='pointerup'||type==='pointercancel'){
   if(caps.has(id)){caps.delete(id);pointer('lostpointercapture',n,id)}
   held.delete(id)
  }
 }
 const down=n=>{const id=pid++;pointer('pointerdown',n,id);return id}
 const up=(id,cancel=false)=>pointer(cancel?'pointercancel':'pointerup',held.get(id).n,id)
 const move=(id,x,y)=>pointer('pointermove','stick',id,x,y)

 assert.equal(__snap().camera.aspect,844/390)
 assert.equal(step(),0)
 const selected=new Map([[157,'bank'],[307,'crawl'],[427,'dive']])
 const log=[]
 const advance=async bound=>{
  while(step()<bound){
   const next=step()+6
   assert(next<=bound)
   const label=selected.get(next)
   stage='step '+next
   if(label)inspect.start(label,next)
   env.raf(ts+=100)
   if(globalThis.failBoot)throw globalThis.failBoot
   await tick()
   assert.equal(step(),next)
   const a=canvas.c03ReadOnly,s=seal(),sol=canvas.__p0SolverRead(),st=__snap()
   assert(s.buffers.length===2&&s.buffers.every(Boolean)&&!s.fallback&&!sol.bypass&&sol.restored===s.steps&&sol.steps===s.steps)
   assert(!a.busy&&!rail.mounted()&&game.health===100&&st.quality===2&&!adaptive.checked&&st.resolution===1)
   assert(canvas.width===844&&canvas.height===390&&phys.capsule.isEnabled())
   const expected=bystep.get(next)
   const state={step:next,p:a.p,anim:a.anim,pose:a.pose,axis:el('stick').firstElementChild.style.transform??'',controlYaw:a.controlYaw,grounded:a.grounded,quality:st.quality,
    resolution:st.resolution,size:[canvas.width,canvas.height],renderer:a.renderer,pins:s.buffers,queries:s.queries,colliders:a.colliders,active:s.active}
   log.push(state)
   if(label){
    inspect.finish(state)
    console.log(label,next,a.p,state.anim,state.pose,state.renderer,'Web',expected.p,expected.renderer)
   }
  }
 }
 await advance(126)
 el('map').click();await tick()
 assert(dialog.open&&el('title').textContent.startsWith('自由传送'))
 const marker=el(site)
 assert(marker.isConnected&&!marker.disabled&&marker.textContent.includes('织藻浅滩'))
 marker.click()
 assert(!dialog.open&&step()===127)
 const arrival=el('toast').textContent
 assert.equal(arrival,'织藻浅滩 · L0 · 附近干地 9.0 m')
 ts=__snap().last
 await advance(157)
 // Relative to the measured 110 px stick, through stock moveStick/gain.
 const axis=r=>{const [cx,cy,w,ht]=bystep.get(r.step).buttons[0];assert.equal(r.x,cx);return (cy-r.y)/(.355*ht)}
 const id=pid++
 try {
  pointer('pointerdown','stick',id,0,axis(input[4]))
  await advance(319)
  move(id,0,axis(input[5]))
  await advance(397)
 }finally{if(held.has(id))up(id)}
 await advance(415)
 const dive=down('run')
 try{await advance(427)}finally{if(held.has(dive))up(dive)}
 assert(!held.size&&!caps.size)
 assert.equal(inspect.frames.length,3)
 assert(env.loaded.has('liora.glb')&&probes>0)
 const result={m,pins,stickBox:el("stick").getBoundingClientRect(),stock,events,probes,arrival,log,frames:inspect.frames,objects:inspect.objects,emptyAfter:[held.size,caps.size]}
 write(join(out,'capture.json'),J(result)+'\n',{flag:'wx'})
 console.log('OK',log.length,inspect.frames.length,Object.keys(inspect.objects).length)
}
run().then(()=>process.exit(0),e=>{console.error('error',stage,String(e.stack??e).split('\n').slice(0,9).map(l=>l.slice(0,230)).join('\n'));process.exit(1)})

