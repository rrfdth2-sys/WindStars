// Real offline launcher, no server. Initial progress comes only from the completed empty-slot walk.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,mkdirSync,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
process.umask(0o077)
const [candidate,walk,out]=process.argv.slice(2).map(s=>resolve(s))
assert(out&&!existsSync(out)&&process.env.CHROMIUM_BIN)
const sha=b=>createHash('sha256').update(b).digest('hex'),json=p=>JSON.parse(read(p))
const clean=json(join(walk,'walk.json')),checkpoint=read(join(walk,'checkpoint.local.json')),pos=json(join(walk,'position.local.json'))
const build=json(join(candidate,'result.json')),boot=join(candidate,'runner/play.mjs')
const prefix='windstars.u01-g-m02-unified-copy-v2.',slot='windstars.save.2',home='m02.silver-foothills.foot',owner='m02.silver-foothills'
assert(clean.status==='PASS'&&clean.station===home&&clean.solves===clean.steps&&clean.canBoard&&clean.ground)
assert.equal(sha(checkpoint),clean.slot)
assert.equal(build.web,'4056bc3b7dd841edbe46e3c5bf16a7adb9cea1ab195468c9de1fcfcef7634069')
assert.equal(sha(read(boot)),'fd7df2aba0a151cf6eec99a76c5775e3deb85143d10b5b3f32e0b7a977b137d2')
const {chromium}=createRequire(boot)('./runtime/index.js'),game=await import(pathToFileURL(boot))
assert.equal(game.expected,build.web)
const native=JSON.parse(checkpoint)
const legacy={[slot]:native[prefix+slot],'wind-stars-v1':native[prefix+'wind-stars-v1'],
 'windstars.backup.pre2':'preserve-pre2','windstars.backup.import':'preserve-import',
 ['windstars.u01-g-copy-v2.'+slot]:'preserve-u01',['windstars.m02-through.'+slot]:'preserve-rail'}
assert.equal(Object.keys(legacy).length,6)
const launch=chromium.launchPersistentContext
chromium.launchPersistentContext=async function(dir,opt){
 const ctx=await launch.call(this,dir,{...opt,hasTouch:true,isMobile:true,locale:'zh-CN'})
 await ctx.addInitScript(({entry,legacy})=>{
   if(location.href!==entry||self!==top)return
   if(localStorage.length||sessionStorage.length)throw Error('profile not fresh')
   for(const [k,v] of Object.entries(legacy))localStorage.setItem(k,v)
   const inputs=[]
   Object.defineProperty(window,'observed52',{value:inputs})
   for(const type of ['pointerdown','pointermove','pointerup','pointercancel','input','change','click']){
    document.addEventListener(type,e=>{
     const b=e.target.closest('#m02-rail-controls button, #m02-rail-controls input, #ws-full-perf button, #settings, #close, #map')
     const id=b?.dataset.m02||b?.dataset.m02Destination||b?.id||b?.textContent
     if(!b)return
     const c=document.querySelector('#world')
     inputs.push([c?.__p0SealedRead?.()?.steps,type,id,
       e.isTrusted,e.pointerType??null,b.type==='range'?b.valueAsNumber:null,Math.round(e.clientX)||0,Math.round(e.clientY)||0])
    },true)
   }
 },{entry:game.entry,legacy})
 return ctx
}
const large=process.env.WS_VIEW==='844',viewport=large?{width:844,height:390}:{width:576,height:336}
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
mkdirSync(out)
const {page,ctx,errors,seen,fresh}=await game.openWorld({high:false,test:{directory:out,browser:process.env.CHROMIUM_BIN,viewport,args}})
chromium.launchPersistentContext=launch
const info={layouts:{},status:'HOLD',entry:game.entry,web:build.web,launcher:build.launcher,fresh,viewport,
 assets:seen.size,walk:clean.trace,version:ctx.browser().version(),errors,events:[],images:{},inputs:[],android:'NOT RUN',deviceFPS:'NOT RUN'}
const save=()=>write(join(out,'web.json'),JSON.stringify(info,null,2)+'\n')
try{
 assert(fresh&&page.url()===game.entry&&['index.html','liora.glb','scenery.glb'].every(k=>seen.has(k)))
 const cdp=await ctx.newCDPSession(page)
 page.setDefaultTimeout(120000)
 const settings=()=>page.evaluate(()=>({quality:document.getElementById("quality").selectedIndex,adaptive:document.getElementById("adaptive").checked,flow:document.getElementById("flow").checked}))
 info.cold=await settings()
 if(!large)await page.evaluate(()=>{
   document.querySelector('#settings').click()
   const quality=document.getElementById('quality')
   if(quality.selectedIndex!==0){quality.selectedIndex=0;quality.dispatchEvent(new Event('change',{bubbles:true}))}
   for(const item of ['adaptive','flow']){const box=document.getElementById(item);if(box.checked)box.click()}
   document.querySelector('#close').click()
 })
 const environment=await page.evaluate(()=>{
   const q=s=>document.querySelector(s),c=q('#world'),d=c.dataset,gl=c.getContext('webgl2')
   const ext=gl.getExtension('WEBGL_debug_renderer_info')
   const j=k=>JSON.parse(d[k]||'null')
   return {offline:!navigator.onLine&&!navigator.serviceWorker?.controller,render:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),
    quality:q('#quality').selectedIndex,adaptive:q('#adaptive').checked,size:[c.width,c.height],authority:j('m02Unified').authority,
    owners:j('m02Unified').owners,closed:j('m02TideShaft').closedPort,noPublic:j('m02TideShaft').noPublicRouting,
    routable:j('m02RecoveredForge').routable,controls:[...document.querySelectorAll('section.m02-transport-panel')].map(p=>[p.id,p.querySelectorAll('[data-m02="speed"]').length]),
    sliderCount:document.querySelectorAll('[data-m02="speed"]').length,oldKeys:Object.keys(localStorage).length,
    rig:c.c03ReadOnly.bones,clips:c.c03ReadOnly.clips.length,query:!!c.__p0Query56}
 })
 info.environment=environment;save();console.log('environment',JSON.stringify(environment))
 assert(environment.offline&&environment.authority==='native-services-only'&&environment.owners.length===3)
 assert(environment.closed==='m02.ridge-link.run.end'&&environment.noPublic&&!environment.routable&&environment.sliderCount===1)
 assert((large||environment.quality===0&&!environment.adaptive)&&environment.rig===65&&environment.clips===28&&environment.query)
 await page.evaluate(()=>{
   const c=document.querySelector('#world'),d=c.dataset,gl=c.getContext('webgl2'),rows=[]
   const state=()=>{
    const ui=document.querySelector('#m02-rail-controls'),slider=ui?.querySelector('[data-m02="speed"]')
    const panel=slider?.closest('label'),m=panel?.dataset??{},p=c.__p0SealedRead(),g=c.__p0Guard53(),hero=c.c03ReadOnly
    const car=d.m02Cart?.split(',').map(Number),actor=hero.p
    const delta=car?Math.hypot(...actor.map((v,i)=>v-car[i])):null
    const series=c.__p0Frames55?.()??[],f=series.at(-1)
    return {serial:f?.serial,step:p.steps,fixed:f?.fixed,solves:f?.solverCalls,steps:f?.steps,queryStep:f?.queryStepCalls,
     frameMs:f?.frame,rafMs:f?.raf,renderMs:f?.render,draw:f?.draw,pins:f?.pins,active:p.active,guard:g.checks,
     owner:d.m02DualActive,phase:d.m02RidePhase,station:d.m02Station,revision:+d.m02RideRevision,
     s:+d.m02RailS,v:+d.m02Speed,arm:slider?.disabled?null:m.arm,command:slider?.disabled?null:m.command,gear:slider?.disabled?null:+m.gear,limit:slider?.disabled?null:+m.limit,effective:slider?.disabled?null:+m.effective,
     dwell:slider?.disabled?null:+m.dwell,railTick:slider?.disabled?null:+m.tick,reason:slider?.disabled?null:m.reason,interventions:slider?.disabled?null:+m.interventions,queries:+d.m02Queries,
     disabled:slider?.disabled,visible:!!slider?.getClientRects().length,panelHidden:panel?.hidden,diag:document.querySelector('#ws-full-perf-run')?.textContent,
     motion:d.m02RailMotion,block:d.m02Blocker||null,foot:hero.grounded,busy:hero.busy,collider:d.m02AvatarCollider==='true',
     hp:parseFloat(document.querySelector('#hp').style.width),bones:hero.bones,colliders:hero.colliders,bodies:hero.bodies,
     seatError:delta===null?null:Math.abs(delta-Math.hypot(.18,.999)),
     board:d.m02CanBoard==='true',text:ui?.querySelector(':scope > output')?.textContent,
     trip:d.m02Cruise,mode:d.m02StopMode,target:d.m02Target,
     value:slider?.valueAsNumber,enabled:!!slider&&!slider.disabled&&!!slider.getClientRects().length,
     label:panel?.textContent,other:JSON.parse(d.m02DualTrains??'[]').filter(v=>v[0]!=='m02.silver-foothills'),
     buffers:p.buffers,vehicles:g.vehicles,lifts:g.lifts,owned:g.owned,full:g.fallbacks,fallback:p.fallback,lost:gl.isContextLost(),
     controls:[...ui?.querySelectorAll('button')??[]].filter(b=>b.getClientRects().length).map(b=>b.textContent)}
   }
   const watch=()=>{const q=state();if(q.serial&&rows.at(-1)?.serial!==q.serial)rows.push(q);requestAnimationFrame(watch)}
   Object.defineProperty(window,'read52',{value:state})
   Object.defineProperty(window,'rows52',{value:rows})
   requestAnimationFrame(watch)
 })
 const checkStorage=async()=>{
   const s=await page.evaluate(({keys,prefix,slot})=>({orig:keys.map(k=>localStorage.getItem(k)),
     copy:!!localStorage.getItem(prefix+slot),count:Object.keys(localStorage).filter(k=>k.startsWith(prefix)).length}),{keys:Object.keys(legacy),prefix,slot})
   assert.deepEqual(s.orig,Object.values(legacy));assert(s.copy)
   return {preserved:s.orig.length,hashes:s.orig.map(sha),candidateKeys:s.count}
 }
 info.before=await checkStorage()
 const frames=[]
 async function collect(){
   const r=await page.evaluate(n=>({samples:window.rows52.slice(n),inputs:window.observed52}),frames.length)
   info.inputs=r.inputs;frames.push(...r.samples)
   write(join(out,'samples.local.json'),JSON.stringify(frames))
   save()
 }
 const current=()=>page.evaluate(()=>window.read52())
 const frame=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>done(window.read52()))))
 let others
 const mark=async(name,q)=>{
   info.events.push({name,...q});await collect()
   console.log('event',name,q.serial,q.step,q.s,q.v,q.value,q.limit,q.phase,q.command,q.text,q.enabled)
   assert(q.owner===owner&&!q.block&&q.hp===100&&q.bones===65&&!q.lost&&q.bodies===1414&&q.colliders>20000)
   assert(q.buffers.length===2&&q.buffers.every(Boolean)&&q.vehicles===5&&q.lifts===2&&q.owned===7784&&!q.full&&!q.fallback)
   assert(q.other.length===2);others??=q.other;assert.deepEqual(q.other,others)
   assert.deepEqual(errors,[])
   if(q.phase==='ride')assert(!q.collider&&q.busy&&q.seatError<.00004)
   return q
 }
 const wait=async(name,pred,limit=1000)=>{
   const begin=Date.now();let q=await current(),first=q.step
   for(;;){
     if(pred(q))return mark(name,q)
     if(q.block||q.step-first>limit||Date.now()-begin>445000){
       await mark(name+'-incomplete',q);throw Error('stopped before '+name)
     }
     q=await frame()
   }
 }
 const shot=async name=>{
  const before=await current()
  const r=await cdp.send("Page.captureScreenshot",{format:"png",fromSurface:true,captureBeyondViewport:false})
  const b=Buffer.from(r.data,'base64');write(join(out,name+'.png'),b,{flag:'wx'})
  const after=await current()
  assert(b.length>10000);info.images[name]={sha256:sha(b),bytes:b.length,from:before.step,to:after.step};await collect()
 }
 const input=k=>page.locator('#m02-rail-controls [data-m02="'+k+'"]')
 const tap=async k=>{await hold(k);await up()}
 const touch=(type,pt)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[{...pt,id:7,radiusX:3,radiusY:3,force:.8}]:[]})
 const up=()=>touch('touchEnd')
 const hold=async k=>{
   const b=await input(k).boundingBox();assert(b&&b.height>=40)
   await touch('touchStart',{x:b.x+b.width/2,y:b.y+b.height/2})
 }
 const slide=async(name,fraction,pred)=>{
   const b=await input('speed').boundingBox();assert(b&&b.height>=44)
   const s=await current();assert(s.enabled)
   const f=(s.value-.5)/2.6,y=b.y+b.height/2,point=t=>({x:b.x+8+(b.width-16)*t,y})
   await touch('touchStart',point(f))
   try{
     for(const t of [.23,.54,.80,1])await touch('touchMove',point(f+(fraction-f)*t))
   }finally{await up()}
   const result=await wait(name,q=>q.enabled&&pred(q.value),100)
   assert.equal(result.phase,'ride')
   return result
 }
 const layout=async(name)=>{
   const report=await page.evaluate(()=>{
     const ui=document.getElementById('m02-rail-controls')
     const selector='#settings,#map,#stick,#touch button,#skills button,#ws-full-perf>*,'+
       '#m02-rail-controls, #m02-rail-controls>*, #m02-rail-controls button, #m02-rail-controls input'
     const id=b=>b?.id||b?.dataset?.m02||b?.dataset?.m02Destination||
       (b?.matches('button')?b.textContent:b?.tagName?.toLowerCase())
     const identify=e=>id(e.closest('button,input,section,canvas,label,output')??e)
     const list=[]
     for(const b of document.querySelectorAll(selector)){
       const c=getComputedStyle(b),r=b.getBoundingClientRect()
       if(!r.width&&!b.matches('label,input'))continue
       const x=r.x+r.width/2,y=r.y+r.height/2
       const hit=document.elementFromPoint(x,y)
       const stack=document.elementsFromPoint(x,y).map(identify)
       const points=[[.5,.5],[.22,.5],[.78,.5],[.5,.26],[.5,.74]]
       const count=points.filter(([a,d])=>b.contains(document.elementFromPoint(r.x+r.width*a,r.y+r.height*d))).length
       list.push({id:id(b),box:[r.x,r.y,r.width,r.height],center:[x,y],display:c.display,hidden:b.hidden,disabled:b.disabled,
         pointer:c.pointerEvents,z:c.zIndex,top:hit?identify(hit):null,stack,count,scroll:[b.scrollTop,b.clientHeight,b.scrollHeight]})
     }
     const perf=getComputedStyle(document.getElementById('ws-full-perf'))
     return {viewport:[innerWidth,innerHeight],step:window.read52().step,railZ:getComputedStyle(ui).zIndex,perfZ:perf.zIndex,list}
   })
   info.layouts[name]=report;save()
   console.log('layout',name,JSON.stringify(report.list.filter(b=>['label','speed','ws-full-perf-run',home].includes(b.id)).map(({id,box,hidden,disabled,top,count})=>({id,box,hidden,disabled,top,count}))))
   return Object.fromEntries(report.list.map(b=>[b.id,b]))
 }
 const initial=await wait('platform',q=>q.serial>0&&q.board&&q.foot&&q.collider&&q.station===home&&!q.busy)
 info.restoreError=Math.hypot(...(await page.evaluate(()=>document.querySelector('#world').c03ReadOnly.p)).map((v,i)=>v-pos[i]))
 assert(info.restoreError<.25&&!initial.enabled&&initial.revision===0)
 await layout('platform')
 await tap('board')
 const seat=await wait('seated',q=>q.phase==='ride'&&q.revision===1&&q.enabled&&q.controls.includes('制动'))
 assert(seat.s===initial.s&&seat.v===0)
 console.log('seat ready')
 const low=await slide('low-set',0,v=>v===.5)
 assert(low.v===0&&low.s===seat.s)
 await hold('forward')
 try{await wait('short-manual',q=>q.v>.44&&q.s>seat.s+.65&&q.command==='DRIVE',330)}
 finally{await up()}
 await tap('brake')
 const stop=await wait('stopped',q=>q.v===0&&q.arm==='brake'&&!q.station,180)
 await tap('auto')
 await wait('picker',q=>q.controls.includes('银月南麓站')&&q.disabled,140)
 const picker=await layout('picker'),dest=picker[home]
 assert(dest&&!dest.disabled)
 await shot('picker')
 const [x,y]=dest.center
 await touch('touchStart',{x,y});await up()
 const hit=await wait('diagnostic-intercept',q=>q.diag!=='性能记录 10秒'||q.mode==='AUTO',120)
 await layout('after-tap')
 await shot('after-tap')
 assert.equal(hit.s,stop.s)
 assert.equal(dest.top,'ws-full-perf-run')
 assert.equal(picker.label.hidden,true)
 assert.equal(picker.label.display,'flex')
 assert(picker.speed.disabled&&picker.speed.box[2]>0)
 assert(!hit.mode&&hit.v===0&&hit.diag!=='性能记录 10秒')
 assert(info.inputs.some(r=>r[1]==='pointerdown'&&r[2]==='ws-full-perf-run'&&r[3]&&r[4]==='touch'))
 assert(!info.inputs.some(r=>r[2]===home))
 info.after=await checkStorage();assert.deepEqual(info.before,info.after)
 await collect()
 info.status='REPRODUCED';info.frames=frames.length;save()
 console.log('REPRODUCED',info.frames,hit.step,info.after.preserved)
} catch(e) {
 info.failure=String(e);console.error('HOLD',e)
 try{
   console.error('last',await page.evaluate(()=>window.read52?.()))
   info.inputs=await page.evaluate(()=>window.observed52)
   write(join(out,'samples.local.json'),JSON.stringify(await page.evaluate(()=>window.rows52)))
   await page.screenshot({path:join(out,'failure.png'),timeout:40000})
 }catch{}
 save();throw e
} finally {await ctx.close()}
