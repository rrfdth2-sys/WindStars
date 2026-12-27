// Real offline launcher, no server. Initial progress comes only from the completed empty-slot walk.
import assert from 'node:assert/strict'
import {appendFileSync,renameSync,readFileSync as read,writeFileSync as write,mkdirSync,existsSync} from 'node:fs'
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
assert.equal(build.reference,'70b745f2b2eba2585522f627b307183d5fc98a9eb9adb89a76a8b76af300f5d4')
assert.equal(sha(read(join(candidate,'manifest.json'))),build.web)
assert.equal(build.status,'PASS')
assert.equal(build.web,'524d03a924de13e7fc23d9f4be3167319c7e2f29c285ad1b2abfcfdc810c25b5')
assert.equal(build.source,'e455a0a25030079109ea056bdd078e02d4ab746ef02803a4d4d03cd22d8643a2')
assert.equal(build.launcher,'00dfcb59eceaa240d5374ceda38137c76fb88959af7ed84b731a7d3fc746a2be')
assert.equal(clean.slot,'75f4e39cbb64866b81e22ff34154aeab76c15dbd0d30c55efa2662a8f6c3cbc8')
assert(build.privateGround===true&&build.flags===36&&build.changedSource['src/cartography/m02-dry-step.ts'])

assert.equal(sha(read(boot)),build.launcher)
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
     const b=e.target.closest('#m02-rail-controls button, #m02-rail-controls input, #ws-full-perf button, #settings, #close, #map, #stick')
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
const viewport={width:844,height:390}
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
mkdirSync(out)
const {page,ctx,errors,seen,fresh}=await game.openWorld({high:false,test:{directory:out,browser:process.env.CHROMIUM_BIN,viewport,args}})
chromium.launchPersistentContext=launch
const info={layouts:{},status:'HOLD',entry:game.entry,web:build.web,launcher:build.launcher,fresh,viewport,
 assets:seen.size,walk:clean.trace,version:ctx.browser().version(),errors,events:[],images:{},inputs:[],android:'NOT RUN',deviceFPS:'NOT RUN'}
const save=()=>{
 info.utc=new Date().toISOString()
 write(join(out,'temp.json'),JSON.stringify(info,null,2)+'\n')
 renameSync(join(out,'temp.json'),join(out,'web.json'))
}
try{
 assert(fresh&&page.url()===game.entry&&['index.html','liora.glb','scenery.glb'].every(k=>seen.has(k)))
 const cdp=await ctx.newCDPSession(page)
 page.setDefaultTimeout(120000)
 const settings=()=>page.evaluate(()=>({quality:document.getElementById("quality").selectedIndex,qualityName:document.getElementById("quality").selectedOptions[0].text,weather:document.getElementById("weather").selectedIndex,adaptive:document.getElementById("adaptive").checked,flow:document.getElementById("flow").checked}))
 info.cold=await settings()
 const environment=await page.evaluate(()=>{
   const q=s=>document.querySelector(s),c=q('#world'),d=c.dataset,gl=c.getContext('webgl2')
   const ext=gl.getExtension('WEBGL_debug_renderer_info')
   const j=k=>JSON.parse(d[k]||'null')
   return {offline:!navigator.onLine&&!navigator.serviceWorker?.controller,render:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),
    quality:q('#quality').selectedIndex,adaptive:q('#adaptive').checked,size:[c.width,c.height],authority:j('m02Unified').authority,
    owners:j('m02Unified').owners,closed:j('m02TideShaft').closedPort,noPublic:j('m02TideShaft').noPublicRouting,
    routable:j('m02RecoveredForge').routable,controls:[...document.querySelectorAll('section.m02-transport-panel')].map(p=>[p.id,p.querySelectorAll('[data-m02="speed"]').length]),
    sliderCount:document.querySelectorAll('[data-m02="speed"]').length,oldKeys:Object.keys(localStorage).length,
    viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,coarse:matchMedia('(pointer:coarse)').matches,rig:c.c03ReadOnly.bones,clips:c.c03ReadOnly.clips.length,query:!!c.__p0Query56}
 })
 info.environment=environment;save();console.log('environment',JSON.stringify(environment))
 assert.deepEqual(environment.viewport,[viewport.width,viewport.height])
 assert(environment.coarse&&environment.dpr===1&&environment.quality===info.cold.quality)
 assert(environment.offline&&environment.authority==='native-services-only'&&environment.owners.length===3)
 assert(environment.closed==='m02.ridge-link.run.end'&&environment.noPublic&&!environment.routable&&environment.sliderCount===1)
 assert((info.cold.adaptive&&info.cold.flow)&&environment.rig===65&&environment.clips===28&&environment.query)
 await page.evaluate(()=>{
   const c=document.querySelector('#world'),d=c.dataset,gl=c.getContext('webgl2'),rows=[]
   const state=()=>{
    const ui=document.querySelector('#m02-rail-controls'),slider=ui?.querySelector('[data-m02="speed"]')
    const panel=slider?.closest('label'),m=panel?.dataset??{},p=c.__p0SealedRead(),g=c.__p0Guard53(),hero=c.c03ReadOnly
    const car=d.m02Cart?.split(',').map(Number),actor=hero.p
    const delta=car?Math.hypot(...actor.map((v,i)=>v-car[i])):null
    const series=c.__p0Frames55?.(Math.max(0,(rows.at(-1)?.serial??1)-1))??[],f=series.at(-1)
    return {serial:f?.serial,step:p.steps,fixed:f?.fixed,solves:f?.solverCalls,steps:f?.steps,queryStep:f?.queryStepCalls,
     frameMs:f?.frame,rafMs:f?.raf,renderMs:f?.render,draw:f?.draw,pins:f?.pins,active:p.active,guard:g.checks,
     actor,heroWorld:d.m02Player?.split(",").map(Number),weather:document.querySelector("#weather").selectedIndex,train:JSON.parse(d.m02DualTrains??'[]')[0],owner:d.m02DualActive,phase:d.m02RidePhase,station:d.m02Station,revision:+d.m02RideRevision,
     s:+d.m02RailS,v:+d.m02Speed,arm:slider?.disabled?null:m.arm,command:slider?.disabled?null:m.command,gear:slider?.disabled?null:+m.gear,limit:slider?.disabled?null:+m.limit,effective:slider?.disabled?null:+m.effective,
     dwell:slider?.disabled?null:+m.dwell,railTick:slider?.disabled?null:+m.tick,reason:slider?.disabled?null:m.reason,interventions:slider?.disabled?null:+m.interventions,queries:+d.m02Queries,
     disabled:slider?.disabled,visible:!!slider?.getClientRects().length,panelHidden:panel?.hidden,diag:document.querySelector('#ws-full-perf-run')?.textContent,
     motion:d.m02RailMotion,block:d.m02Blocker||null,foot:hero.grounded,busy:hero.busy,collider:d.m02AvatarCollider==='true',
     hp:parseFloat(document.querySelector('#hp').style.width),bones:hero.bones,colliders:hero.colliders,bodies:hero.bodies,
     seatError:delta===null?null:Math.abs(delta-Math.hypot(.18,.999)),
     board:d.m02CanBoard==='true',text:ui?.querySelector(':scope > output')?.textContent,
     trip:d.m02Cruise,mode:d.m02StopMode,target:d.m02Target,
     value:slider?.valueAsNumber,viewport:[innerWidth,innerHeight],renderSize:[c.width,c.height],enabled:!!slider&&!slider.disabled&&!!slider.getClientRects().length,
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
   if(r.samples.length)appendFileSync(join(out,'frames.local.jsonl'),r.samples.map(x=>JSON.stringify(x)+'\n').join(''))
   const q=frames.at(-1)
   if(q)info.progress=[q.serial,q.step,q.s,q.v,q.phase,q.revision,q.actor,q.board,q.train,q.text]
   info.frames=frames.length
   save()
 }
 const current=()=>page.evaluate(()=>window.read52())
 const frame=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>done(window.read52()))))
 let others
 const mark=async(name,q)=>{
   info.events.push({name,...q})
   appendFileSync(join(out,'events.local.jsonl'),JSON.stringify({name,...q})+'\n')
   save();await collect()
   console.log('event',name,q.serial,q.step,q.s,q.v,q.value,q.limit,q.phase,q.command,q.text,q.enabled)
   assert((q.owner===owner||(!q.busy&&q.collider&&q.owner===''))&&!q.block&&q.hp===100&&q.bones===65&&!q.lost&&q.bodies===1414&&q.colliders>20000)
   assert(q.buffers.length===2&&q.buffers.every(Boolean)&&q.vehicles===5&&q.lifts===2&&q.owned===7784&&!q.full&&!q.fallback)
   assert(q.other.length===2);others??=q.other;assert.deepEqual(q.other,others)
   assert.deepEqual(errors,[])
   if(q.phase==='ride')assert(!q.collider&&q.busy&&q.seatError<.00004)
   return q
 }
 const wait=async(name,pred,limit=1000,urgent=false)=>{
   const begin=Date.now();let q=await current(),first=q.step
   for(;;){
     if(pred(q))return urgent?q:mark(name,q)
     if(!urgent||q.s<74&&name==='north-approach'){
       if(q.serial-(frames.at(-1)?.serial??0)>10)await collect()
     }
     if(q.block||q.step-first>limit||Date.now()-begin>1230000){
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
 const bounds=k=>page.evaluate(key=>{
  const b=document.querySelector('#m02-rail-controls [data-m02="'+key+'"]')
  if(!b||b.disabled)throw Error('no enabled control '+key)
  const {x,y,width,height}=b.getBoundingClientRect()
  if(!b.contains(document.elementFromPoint(x+width/2,y+height/2)))throw Error('control occluded '+key)
  return {x,y,width,height}
 },k)
 const tap=async k=>{await hold(k);await up()}
 const touch=(type,pt)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[{...pt,id:7,radiusX:3,radiusY:3,force:.8}]:[]})
 const up=()=>touch('touchEnd')
 const hold=async k=>{
   const b=await bounds(k);assert(b&&b.height>=40)
   await touch('touchStart',{x:b.x+b.width/2,y:b.y+b.height/2})
 }
 const slide=async(name,fraction,pred)=>{
   const b=await bounds('speed');assert(b&&b.height>=44)
   const s=await current();assert(s.enabled)
   const f=(s.value-.5)/2.6,y=b.y+b.height/2,point=t=>({x:b.x+8+(b.width-16)*t,y})
   await touch('touchStart',point(f))
   try{
     for(const t of [.45,1])await touch('touchMove',point(f+(fraction-f)*t))
   }finally{await up()}
   const result=await wait(name,q=>q.enabled&&pred(q.value),100)
   assert.equal(result.phase,'ride')
   return result
 }
 const initial=await wait('platform',q=>q.serial>0&&q.board&&q.foot&&q.collider&&q.station===home&&!q.busy)
 info.restoreError=Math.hypot(...(await page.evaluate(()=>document.querySelector('#world').c03ReadOnly.p)).map((v,i)=>v-pos[i]))
 assert(info.restoreError<.25&&!initial.enabled&&initial.revision===0)

 const anchor=async()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).position,prefix+slot)
 const before=await anchor()
 await tap('board')
 const seat=await wait('seated',q=>q.phase==='ride'&&q.revision===1&&q.enabled&&q.controls.includes('制动'),160)
 assert(seat.s===initial.s&&seat.v===0&&seat.value===3.1)
 const saved=await anchor()
 assert(saved.layer==='L0'&&saved.region===before.region)

 const api={page,cdp,info,save,collect,mark,wait,current,frame,bounds,hold,up,tap,slide,touch,shot,anchor,
   settings,checkStorage,errors,frames,initial,seat,before,saved,out}
 await hold('forward')
 let near
 try {
   near=await wait('north-approach',q=>q.s>=75.43&&q.command==='DRIVE'&&q.v>1,2400,true)
 }finally{await up()}
 await tap('brake')
 await mark('north-approach',near)
 const stage=await wait('staged',q=>q.s>near.s&&q.v===0&&q.arm==='brake'&&q.command==='PARK',250)
 assert(!stage.station)
 await slide('creep',0,value=>value===.5)
 await (await import('./land-again.mjs')).run(api)
 info.after=await checkStorage();assert.deepEqual(info.after,info.before)
 info.finalSettings=await settings();assert.deepEqual(info.finalSettings,info.cold)
 await collect()
 assert(info.inputs.every(x=>x[3])&&info.inputs.filter(x=>x[1]==='pointerdown'&&x[2]==='exit'&&x[4]==='touch').length>=2)
 assert(!info.inputs.some(x=>x[2]?.startsWith('ws-full-perf')||x[2]==='auto'))
 assert(frames.every(q=>!q.block&&!q.full&&!q.fallback&&!q.lost&&q.buffers.every(Boolean)&&q.owned===7784))
 assert(frames.every(q=>q.phase!=='ride'||[1,3].includes(q.revision)&&q.busy&&!q.collider&&q.seatError<.00004))
 info.status='PASS';info.frames=frames.length;save()
 console.log('PASS',info.frames,frames.at(-1).step,info.after.preserved)
} catch(e) {
 info.failure=String(e);console.error('HOLD',e)
 try{
   console.error('last',await page.evaluate(()=>window.read52?.()))
   info.inputs=await page.evaluate(()=>window.observed52)
   write(join(out,'samples.local.json'),JSON.stringify(await page.evaluate(()=>window.rows52)))
   await page.screenshot({path:join(out,'failure.png'),timeout:20000})
 }catch{}
 save();throw e
} finally {await ctx.close()}
