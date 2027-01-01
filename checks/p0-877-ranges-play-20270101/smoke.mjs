// Direct integrated production entry, isolated headless touch option.
// Only supported UI operations after startup. One clean profile. No refresh or cold restart here.
import {readFileSync as read,writeFileSync,appendFileSync,existsSync,readdirSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {dirname,resolve,join}from 'node:path'
import {homedir}from 'node:os'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
process.umask(0o077)
const [work,browser,app]=process.argv.slice(2).map(x=>resolve(x))
const here=dirname(fileURLToPath(import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex')
const info=JSON.parse(read(join(here,'launcher.json')))
assert.equal(homedir(),work)
const log=join(work,'smoke.jsonl'),start=Date.now()
writeFileSync(log,'',{flag:'wx'})
const record=(tag,fields={})=>{
 const obj={ms:Date.now()-start,tag,...fields}
 appendFileSync(log,JSON.stringify(obj)+'\n')
 if(tag!=='touch')console.log(JSON.stringify(obj).slice(0,240))
}
const safe=e=>String(e?.message??e).split('\n')[0].replace(/(?:file:|https?:|[/]workspace[/]|[/]home[/]|[/]tmp[/])\S+/g,'[local]').slice(0,200)
const launch=join(app,'play.mjs')
assert.equal(sha(read(launch)),info.launcher)
const {openWorld,entry,root,expected}=await import(pathToFileURL(launch))
assert.equal(root,app);assert.equal(expected,info.web)
assert.equal(sha(read(browser)),info.chromium)
const parent=join(work,'.local','share','WindStars'),directory=join(parent,info.profile)
assert(!existsSync(parent))
const test={directory,browser,touch:true,viewport:{width:844,height:390},args:[
 '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist',
 '--disable-background-networking','--disable-component-update','--disable-sync','--mute-audio','--disable-dev-shm-usage','--no-first-run']}
// Timestamp existing launch messages in the host. The launcher, HTTP routing
// and entry scripts are unmodified. Ready observed is an upper bound only.
const print=console.log.bind(console),hostMarks={}
console.log=(...a)=>{
 const k=a[0]==='Opening the production entry'?'goto':a[0]==='Game ready. Local files loaded'?'readyObserved':null
 if(k&&!hostMarks[k]){
  hostMarks[k]=Date.now()
  appendFileSync(log,JSON.stringify({ms:hostMarks[k]-start,tag:k})+'\n')
 }
 print(...a)
}
let loaded,ctx,page,filePicker=0,download=0,nav=0
const profile=()=>({
 freshPath:existsSync(join(directory,'Profile','Default')),
 onlyExpected:readdirSync(parent).join(',')===info.profile,
 exportsMade:existsSync(join(work,'Downloads','WindStars'))||existsSync(join(directory,'Downloads','WindStars'))
})

const build=JSON.parse(read(join(here,'build.json')))
assert.equal(sha(read(join(app,'web',info.index))),build.indexSHA)
assert.equal(sha(read(join(app,'web',info.css))),build.cssSHA)
const events=[],frames=[]
let held='',notify,observerFailure=false,opening=0
const guard=f=>f.ground&&f.n>0&&f.health==='100%'&&!f.busy&&!f.unsafe&&f.ready&&f.webgl&&f.quality===2&&!f.adaptive&&
 f.drawn[0]>0&&f.drawn[1]>0&&f.guard.join(',')==='7784,5,2'&&f.actor.join(',')==='65,28'&&f.buffers.join(',')==='true,true'&&
 f.closeBoth&&f.viewport.join(',')==='844,390,844,390,1'&&f.solver.join(',')===[f.n,f.n,0].join(',')
const dist=(a,b)=>Math.hypot(a.p[0]-b.p[0],a.p[2]-b.p[2])
async function wait(test,ms=90000){
 const until=Date.now()+ms
 while(!test(frames.at(-1))){
  const left=Math.min(until-Date.now(),393000+start-Date.now())
  assert(left>0&&!observerFailure,'no qualifying frame before deadline')
  await new Promise((ok,no)=>{const timer=setTimeout(()=>no(Error('no new real frame')),left);notify=()=>{clearTimeout(timer);ok()}})
 }
 return frames.at(-1)
}
function observe(marks){
 const by=id=>document.getElementById(id),c=by('world'),report=q=>console.log('WSL877 '+JSON.stringify(q))
 for(const k of ['keydown','keyup','pointerdown','pointerup','pointercancel','click','wheel'])document.addEventListener(k,e=>{
  const b=e.target.closest('button'),key=e.code||b?.id||b?.dataset.layer||b?.textContent?.slice(0,20)||e.target.id||e.target.tagName
  const hit=e.code||b?.contains(document.elementFromPoint(e.clientX,e.clientY))||false
  const a=e.target.id==="atlas"?e.target.getBoundingClientRect():null
  report({event:k,control:key,n:c.__p0SealedRead().steps,hit:hit||!!(a&&e.target===document.elementFromPoint(e.clientX,e.clientY)),device:e.pointerType||(k==='wheel'?'mouse':'keyboard'),id:e.pointerId,x:e.clientX,y:e.clientY,trusted:e.isTrusted,time:performance.now(),
   ...a&&{u:(e.clientX-a.x)*510/a.width-255,v:(e.clientY-a.y)*510/a.height-255,dy:e.deltaY,unit:e.deltaMode}})
 },{capture:true,passive:true})
 // Browser-relative navigation, historical paint and buffered events only.
 const nav=performance.getEntriesByType('navigation')[0]
 report({diag:'navigation',time:performance.now(),readyBound:marks.readyObserved-performance.timeOrigin,goto:marks.goto-performance.timeOrigin,
   ready:document.body.dataset.ready==='1'&&!by('loading'),dom:nav?.domContentLoadedEventEnd,load:nav?.loadEventEnd,
   paints:performance.getEntriesByType('paint').map(e=>[e.name,e.startTime]),supported:PerformanceObserver.supportedEntryTypes.filter(k=>k==='longtask'||k==='long-animation-frame'||k==='event')})
 for(const kind of ['longtask','long-animation-frame']){
  if(!PerformanceObserver.supportedEntryTypes.includes(kind))continue
  try{
    const observer=new PerformanceObserver(batch=>{
     for(const e of batch.getEntries())if(e.startTime<=marks.readyObserved-performance.timeOrigin&&e.duration>=100)
      report({diag:kind,start:e.startTime,elapsed:e.duration,blocking:e.blockingDuration,render:e.renderStart,paint:e.paintTime,presented:e.presentationTime})
    })
    observer.observe({type:kind,buffered:true})
  }catch{report({diag:'observer-unavailable',kind})}
 }
 let wasOpen=false
 const onDialog=()=>{
  const d=document.querySelector('dialog')
  if(!!d?.open===wasOpen)return
  wasOpen=!!d?.open
  report({diag:'dialog',open:wasOpen,time:performance.now(),title:by('title')?.textContent?.slice(0,24),visible:!!d?.getClientRects().length})
 }
 const dialog=document.querySelector('dialog')
 if(dialog)new MutationObserver(onDialog).observe(dialog,{attributes:true,attributeFilter:['open']})
 let last=-1,lastOpen=false
 const gl=c.getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info')
 report({config:true,loadedScript:[...document.scripts].find(s=>s.src.includes('/assets/index-'))?.getAttribute('src'),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,
   coarse:matchMedia('(pointer:coarse)').matches,screen:[innerWidth,innerHeight,devicePixelRatio]})
 function sample(){
  try{
   const m=c.__p0SealedRead(),n=m.steps,open=!!document.querySelector('dialog[open]')
   if(n!==last||open!==lastOpen){
    const h=c.c03ReadOnly,g=c.__p0Guard53(),s=c.__p0SolverRead(),y=JSON.parse(c.dataset.m02UnifiedYard||'null')
    const v=JSON.parse(c.dataset.m02Coach||'null'),btn=document.querySelector('#m02-unified-yard-controls button[data-yard=passenger]')
    if(n>0&&g&&h&&(!!y!==!!v)){
     last=n;lastOpen=open
     report({n,open,toast:by('toast').style.opacity==='1'?by('toast').textContent:'',hint:by('route').textContent,p:h.p,ground:h.grounded,busy:h.busy,anim:h.anim,health:by('hp')?.style.width,capsule:c.dataset.m02AvatarCollider,level:by('en').textContent,
      quality:by('quality').selectedIndex,adaptive:by('adaptive').checked,ready:document.body.dataset.ready==='1'&&!by('loading'),webgl:!!gl,
      viewport:[innerWidth,innerHeight,c.width,c.height,devicePixelRatio],actor:[h.bones,h.clips.length],bodies:h.bodies,colliders:h.colliders,full:m.fullIndexes,queries:m.queries,plans:g.plans,checks:g.checks,masked:s.masked,
      drawn:[h.renderer.calls,h.renderer.triangles],guard:[g.owned,g.vehicles,g.lifts],active:m.active,buffers:m.buffers,solver:[s.steps,s.restored,s.bypass],
      deck:y?.recovery?.landing?.normalY,platform:y?.grounded,offer:!!btn&&!btn.disabled&&!!btn.getClientRects().length,
      coach:v&&{phase:v.phase,berth:v.berth,brake:v.brake,speed:v.v,door:v.door,deck:v.deck,seat:v.seat?.phase,hold:v.hold,travel:v.travel?.totalM,legs:v.legs,point:v.point,lock:v.lock,same:v.same},
      unsafe:m.fallback||g.fallbacks||false,closeBoth:v?!!(v.receiver&&v.same&&!v.hold&&!v.shaft&&!v.donor):!!(!y.routeGrant&&y.receiver.closed&&y.receiver.bufferEnabled&&y.receiver.bufferSolid&&!y.receiver.authority&&!y.receiver.donorMounted),time:performance.now()})
    }
   }
   requestAnimationFrame(sample)
  }catch(e){report({observingError:String(e.message).slice(0,112)})}
 }
 sample()
}
async function release(){
 if(held){const k=held;held='';await page.keyboard.up(k);record('keyupSent',{key:k})}
}
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
async function tap(selector,text){
 const loc=page.locator(selector).filter({hasText:text})
 await loc.waitFor({state:'attached'})
 const target=await loc.evaluate(b=>{
  function point(){
   const r=b.getBoundingClientRect()
   for(const [u,v] of [[.5,.5],[.3,.3],[.7,.7],[.2,.1],[.2,.86]]){
    const x=Math.round(r.left+u*r.width),y=Math.round(r.top+v*r.height)
    if(x>1&&x<innerWidth-1&&y>1&&y<innerHeight-1&&b.contains(document.elementFromPoint(x,y)))return [x,y]
   }
  }
  let p=point()
  if(!p){b.scrollIntoView({block:'center',inline:'center',behavior:'instant'});p=point()}
  return {label:b.textContent.slice(0,68),disabled:!!b.disabled,p}
 })
 record('target',target)
 assert(target.p&&!target.disabled&&target.label.includes(text),text)
 const last=events.length
 await page.touchscreen.tap(...target.p)
 const first=Date.now()
 while(events.length-last<3&&Date.now()-first<22000)await new Promise(done=>setTimeout(done,80))
 const trusted=events.slice(last)
 assert.deepEqual(trusted.map(e=>e.event),['pointerdown','pointerup','click'])
 assert(trusted.every(e=>e.device==='touch'&&e.trusted&&e.hit))
}
async function map(){
 await page.keyboard.press('m')
 await page.locator('dialog[open] #wayFast[aria-pressed="true"]').waitFor({state:'visible'})
}
async function startPlay(fresh){
 opening++;frames.length=events.length=0
 record('boot',{opening,source:info.source,web:expected,main:build.indexSHA,launcher:info.launcher,profile:info.profile,empty:!existsSync(parent)})
 loaded=await openWorld({high:true,test});ctx=loaded.ctx;page=loaded.page
 assert(loaded.fresh===fresh&&page.url()===entry&&ctx.pages().length===1&&loaded.seen.has(info.index)&&loaded.seen.has(info.css)&&loaded.seen.has('liora.glb'))
 page.setDefaultTimeout(65000)
 record('opened',{fresh:loaded.fresh,entry:true,browser:ctx.browser().version(),seen:loaded.seen.size,...profile()})
 page.on('filechooser',()=>filePicker++);page.on('download',()=>download++);page.on('framenavigated',f=>{if(f===page.mainFrame())nav++})
 page.on('console',m=>{
  const s=m.text();if(!s.startsWith('WSL877 '))return
  const f=JSON.parse(s.slice(7))
  if(f.diag){record('diag',f);return}
  if(f.event){events.push(f);record('input',f)}
  else if(f.config){record('config',f)}
  else if(f.observingError){observerFailure=true;record('observerFailure',f)}
  else {frames.push(f);record('frame',f)}
  const fn=notify;notify=undefined;fn?.()
 })
 assert(hostMarks.goto&&hostMarks.readyObserved)
 await page.evaluate(observe,hostMarks)
 const born=await wait(f=>f&&!f.open&&f.ground&&f.n>0&&f.ready&&f.drawn[0]>0)
 assert(guard(born))
 record('world',{opening,n:born.n,p:born.p,ground:born.ground})
 return born
}
async function closeAll(){
 await release()
 if(ctx){
  const c=ctx;ctx=null
  await c.close()
  const closed=page.isClosed(),off=!c.browser()?.isConnected()
  record('closed',{opening,closed,disconnected:off,loadedErrors:loaded.errors.length,nav,download,filePicker,observerFailure,...profile()})
  assert(closed&&off&&profile().onlyExpected&&!profile().exportsMade)
  assert(!loaded.errors.length&&!nav&&!download&&!filePicker&&!observerFailure)
 }
}

const needTime=()=>assert(Date.now()-start<335000,'bounded route')
const surface=f=>!!f&&!f.open&&f.level.startsWith('L0')
const cave=f=>!!f&&!f.open&&f.level.startsWith('L-1')
async function walk(at,zone,region){
 needTime()
 const begin=frames.at(-1)
 assert(zone(begin)&&guard(begin))
 const marker=events.length
 let moving
 try{
   held='w'
   await page.keyboard.down(held)
   moving=await wait(f=>zone(f)&&f.n>=begin.n+12&&dist(begin,f)>.17,75000)
 }finally{await release()}
 const end=frames.at(-1).n
 const stop=await wait(f=>zone(f)&&f.n>end&&f.anim==='idle'&&f.ground,75000)
 const press=events.slice(marker)
 record('walk',{region,from:begin.n,moving:moving.n,to:stop.n,distance:dist(begin,stop),
   at:at.p,first:begin.p,last:stop.p,worldTime:[begin.time,moving.time,stop.time],
   event:press.map(a=>[a.event,a.control,a.n,a.time])})
 assert(guard(moving)&&guard(stop)&&dist(begin,stop)>.17&&stop.p[2]<begin.p[2]-.15)
 assert.deepEqual(press.map(e=>[e.event,e.control,e.trusted]),[['keydown','KeyW',true],['keyup','KeyW',true]])
 return stop
}
try{
 const first=await startPlay(true)
 assert(surface(first)&&gap(first.p,[0,0,115])<.15&&first.bodies===627)
 const steady=await wait(f=>surface(f)&&f.ground&&f.n>=12)
 assert(guard(steady)&&steady.bodies===627&&steady.colliders===19374)
 record('settled',{n:steady.n,p:steady.p,drawn:steady.drawn,ready:steady.time})
 const stop=await walk(steady,surface,'L0')
 needTime()
 await map()
 await tap('#layerNav [data-layer="L-1"]','L-1')
 const travel='windstars.base.strata.crystal'
 await tap('[id="'+travel+'"]','辉晶洞窟')
 const firstGround=await wait(f=>cave(f)&&f.ground&&f.n>stop.n,90000)
 const settled=await wait(f=>cave(f)&&f.ground&&f.n>firstGround.n&&f.anim==='idle',65000)
 assert(guard(firstGround)&&guard(settled)&&gap(settled.p,[-144,-9.688,-90])<.32)
 record('arrival',{first:firstGround.n,n:settled.n,p:settled.p,drawn:settled.drawn,ready:settled.time})
 const resting=await walk(settled,cave,'L-1')
 assert(events.length>0&&events.every(x=>x.trusted))
 assert(events.some(e=>e.control===travel&&e.event==='click')&&events.some(e=>e.control==='KeyM'&&e.event==='keydown'))
 assert(frames.every(f=>guard(f)&&f.bodies===627))
 const logBook=await page.evaluate(()=>{
  const state=JSON.parse(localStorage.getItem('windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.windstars.save.2'))
  return {v:state?.saveSchemaVersion,notes:state?.visits?.filter(s=>s.startsWith('windstars.base.journal.')).length}
 })
 assert.equal(logBook.v,2)
 record('complete',{trusted:true,high:true,landed:firstGround.n,walk:resting.n,logBook,frames:frames.length,events:events.length,errors:loaded.errors.length})
}catch(e){record('hold',{reason:safe(e),call:String(e.stack).match(/smoke\.mjs:\d+:\d+/)?.[0]});process.exitCode=2}
finally{
 try{await closeAll()}catch(e){record('closeIssue',{error:safe(e)});process.exitCode=3}
}
