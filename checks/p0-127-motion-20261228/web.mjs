// Offline Chromium test of the pinned production pages. No network, production edit, camera writes or game API inputs.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,appendFileSync as add} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {loadavg} from 'node:os'
const sha=b=>createHash('sha256').update(b).digest('hex'),json=f=>JSON.parse(read(f))
const {WS_OUT:out,CHROMIUM_BIN:chrome,WS_INPUT:fixture,WS_SEED:seed,WS_CASE:mode}=process.env
const root=process.cwd(),boot=join(root,'play.mjs')
assert(['probe','brakeWest','emergency','full','surface'].includes(mode))
assert.equal(sha(read(chrome)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
assert.equal(sha(read(seed)),'c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0')
assert.equal(sha(read(fixture)),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')
const data=json(fixture),SLOT='windstars.save.2'
data.position={region:'windstars.base.site.silver',layer:'L0',xyz:[49.5,19.589317319238802,-182.057755],yaw:0}
const val=JSON.stringify(data),extra=JSON.stringify(json(seed)),copy=Object.fromEntries([[SLOT,val],['wind-stars-v1','{"open":[0,1],"found":[5,20]}'],
 ['windstars.backup.pre2','{"open":[0],"found":[5]}'],['windstars.backup.import',val],
 ['windstars.u01-g-copy-v2.'+SLOT,val],['windstars.u01-g-ridge-link-copy-v2.'+SLOT,val],
 ['windstars.m02-coach47.windstars.u01-g-m02-unified-copy-v2.'+SLOT,extra],['windstars.u01-g-jade-mirror-copy-v2.'+SLOT,extra]])
const game=await import(pathToFileURL(boot)),{chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext
const stock=game.validate()
assert.equal(stock.length,101)
assert.equal(sha(JSON.stringify(Object.entries(copy))),'aefb32a4f6eceb5d4a1c2602a654a16ec7e77aed68d774a9258c15e665ae70dc')
process.umask(0o077)
const report={mode,web:game.expected,boot:sha(read(boot)),observer:sha(read(new URL(import.meta.url))),start:new Date().toISOString(),load:[loadavg()],checkpoint:sha(JSON.stringify(Object.entries(copy))),shots:{},touches:[],status:'HOLD'}
const save=()=>write(join(out,'report.json'),JSON.stringify(report,null,2)+'\n')
save()
function setup({entry,copy}){
 if(location.href!==entry||window!==top)return
 if(localStorage.length||sessionStorage.length)throw Error('profile in use')
 for(const [k,v] of Object.entries(copy))localStorage.setItem(k,v)
 const raw=window.requestAnimationFrame.bind(window),ui=window.__THREE_DEVTOOLS__=new EventTarget()
 const a=window.audit127={raw,input:[],copy}
 window.requestAnimationFrame=fn=>{
  if(a.loop===fn){a.pending=fn;return 2147483646}
  return raw(t=>{a.current=fn;a.now=t+100000;try{fn(a.now)}finally{a.current=null}})
 }
 ui.addEventListener('observe',e=>{
  const r=e.detail
  if(!r.isWebGLRenderer||r.domElement.id!=='world')return
  a.r=r
  const reset=r.info.reset
  r.info.reset=function(...args){
   if(!a.loop&&a.current&&r.domElement.__p0Frames55){a.loop=a.current;a.stamp=a.now}
   return reset.apply(this,args)
  }
  const render=r.render
  r.render=function(s,c,...args){
   if(c?.isPerspectiveCamera&&s?.isScene&&!r.getRenderTarget()&&s.children.length>200){a.scene=s;a.camera=c}
   return render.call(this,s,c,...args)
  }
 })
 for(const ty of ['pointerdown','pointerup','pointercancel','click'])document.addEventListener(ty,e=>{
   const b=e.target.closest('#m02-rail-controls button')
   if(b)a.input.push([document.querySelector('#world').__p0SealedRead().steps,ty,b.dataset.m02,e.isTrusted,e.pointerType,e.clientX,e.clientY])
 },true)
 a.step=(photo=false)=>new Promise((done,fail)=>raw(()=>{
  try{
    const fn=a.pending;if(!fn)throw Error('loop not parked')
    a.pending=null;a.stamp+=100;const t0=performance.now();fn(a.stamp);const wall=performance.now()-t0
    const canvas=document.querySelector('#world'),d=canvas.dataset,gl=canvas.getContext('webgl2'),hero=canvas.c03ReadOnly
    const f=canvas.__p0Frames55(Math.max(0,(a.last??1)-1)).at(-1),p=canvas.__p0SealedRead(),g=canvas.__p0Guard53(),l=canvas.__p0LocalRead()
    const m=canvas.__p0Motion83(),c=canvas.__p0Cabin85(),j=k=>JSON.parse(d[k]??'null'),jr=j('m02JadeMirror'),t=j('m02TideCall'),w=j('m02UnifiedYard')
    a.last=f.serial
    const camera=a.camera,ctrl=k=>document.querySelector('#m02-rail-controls [data-m02="'+k+'"]')
    const active=k=>{const b=ctrl(k);return !!b&&!b.disabled&&!!b.getClientRects().length}
    const q={wall,reads:f.reads,readMs:f.readMs,rapier:f.rapier,masked:canvas.__p0SolverRead().masked,
     lift:j('m02LiftRide'),canBoard:d.m02CanBoard==='true',dismount:j('m02ShaftDismount'),n:p.steps,frame:f.serial,fixed:f.fixed,solves:f.solverCalls,full:p.fullIndexes,queries:p.queries,local:[l.stepBuilds,l.explicit,l.demand,l.deferred],draw:f.draw,tri:f.tri,ms:[f.frame,f.sim,f.solver,f.render],
     buffers:p.buffers,total:g.owned,active:p.active,fleet:[g.vehicles,g.lifts],fallback:p.fallback||g.fallbacks||m.revokes||m.refused||m.reason||m.revoked||c.failure||null,
     preserved:Object.keys(copy).filter(k=>localStorage.getItem(k)===copy[k]).length,weather:document.querySelector('#weather').selectedIndex,quality:document.querySelector('#quality').selectedIndex,auto:document.querySelector('#adaptive').checked,
     cam:camera?[...camera.matrixWorld.elements,...camera.projectionMatrix.elements,camera.layers.mask]:null,
     xyz:hero.p,ground:hero.grounded,rig:[hero.bones,hero.clips.length,hero.tail],body:[hero.colliders,hero.bodies],busy:hero.busy,anim:hero.anim,hp:parseFloat(document.querySelector('#hp').style.width),
     phase:d.m02RidePhase,owner:d.m02DualActive,station:d.m02Station,revision:+d.m02RideRevision,capsule:d.m02AvatarCollider==='true',cart:d.m02Cart?.split(',').map(Number),block:d.m02Blocker??null,
     motion:d.m02RailMotion,shape:+d.m02Queries,stock:j('m02DualTrains'),jade:jr,tide:t,points:j('m02TideSwitch'),yard:w&&[w.mine,w.passenger,w.receiver?.bufferEnabled,w.receiver?.bufferSolid],
     controls:Object.fromEntries(['board','points','back','exit','call','stop-tide','lift','auto','main'].map(k=>[k,active(k)])),label:document.querySelector('#m02-rail-controls > output')?.textContent,
     lost:gl.isContextLost(),width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,shadow:a.r.shadowMap.enabled}
    if(photo){
     if(gl.getParameter(gl.FRAMEBUFFER_BINDING)!==null)throw Error('not the final framebuffer')
     const pix=new Uint8Array(q.width*q.height*4);gl.readPixels(0,0,q.width,q.height,gl.RGBA,gl.UNSIGNED_BYTE,pix)
     let buf='';for(let i=0;i<pix.length;i+=24000)buf+=String.fromCharCode(...pix.subarray(i,i+24000))
     q.image=btoa(buf)
    }
    done(q)
  }catch(e){fail(e)}
 }))
}
chromium.launchPersistentContext=async function(dir,options){
 const ctx=await launch.call(this,dir,{...options,isMobile:true,hasTouch:true,locale:'zh-CN'})
 await ctx.addInitScript(setup,{entry:game.entry,copy})
 return ctx
}
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
const viewport={width:844,height:390}
const {page,ctx,errors,seen,fresh}=await game.openWorld({high:true,test:{directory:process.env.HOME,browser:chrome,viewport,args}})
chromium.launchPersistentContext=launch
let row,count=0
try{
 const cdp=await ctx.newCDPSession(page)
 assert(fresh&&page.url()===game.entry)
 report.browser=ctx.browser().version()
 await cdp.send('Performance.enable',{timeDomain:'timeTicks'})
 const metric=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(({name,value})=>[name,value]))
 const fields=['ThreadTime','ProcessTime','TaskDuration','ScriptDuration']
 report.metrics=Object.keys(await metric());report.cpu=fields
 if(await page.locator('#adaptive').isChecked()){
  await page.locator('#settings').click();await page.locator('#adaptive').uncheck();await page.locator('#close').click()
 }
 report.env=await page.evaluate(()=>{
  const a=window.audit127,c=document.querySelector('#world'),d=c.dataset,r=JSON.parse(d.m02ReturnClosed??'null'),gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info')
  return {loop:!!a?.pending,cam:!!a?.camera,scene:!!a?.scene,quality:document.querySelector('#quality').selectedOptions[0].text,offline:!navigator.onLine&&!navigator.serviceWorker?.controller,
    viewport:[innerWidth,innerHeight,devicePixelRatio],touch:matchMedia('(pointer:coarse)').matches,renderer:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),
    authority:JSON.parse(d.m02Unified).authority,port:JSON.parse(d.m02TideShaft).closedPort,notPublic:JSON.parse(d.m02TideShaft).noPublicRouting,
    ret:r&&[r.physicalObjects,r.heldFixtures.length,r.seams.length,r.authorized,r.movementGranted,r.oldS43Hold,r.seams.every(v=>v.proved&&v.negativeWhenMissingMate)]}
 })
 console.log('READY',report.env);save()
 assert(report.env.loop&&report.env.offline&&report.env.quality==='高')
 async function step(tag=''){
  const before=await metric()
  const q=await page.evaluate(photo=>window.audit127.step(photo),!!tag)
  const after=await metric()
  q.cpu=fields.map(k=>Number.isFinite(after[k]-before[k])?1000*(after[k]-before[k]):null)
  q.tag=tag
  count++
  if(tag){
   const raw=Buffer.from(q.image,'base64');delete q.image
   assert.equal(raw.length,q.width*q.height*4)
   write(join(out,tag+'.rgba'),raw,{flag:'wx'})
   const {data}=await cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false})
   const png=Buffer.from(data,'base64');write(join(out,tag+'.png'),png,{flag:'wx'})
   report.shots[tag]={frame:q.frame,n:q.n,rgba:sha(raw),png:sha(png),width:q.width,height:q.height}
  }
  add(join(out,'frames.jsonl'),JSON.stringify(q)+'\n')
  if(tag||count%24===0||count===1){
   console.log(mode,tag||'progress',q.n,q.phase,q.stock[2],q.jade?.device.phase,q.block,q.label,q.body,q.active,q.full,q.queries,q.shape,new Date().toISOString())
   report.count=count;report.load.push(loadavg());save()
  }
  if(q.fallback||q.lost||q.hp!==100||!q.buffers.every(Boolean)||q.jade.firstFault||errors.length||q.preserved!==8)throw Error('safety hold '+JSON.stringify([q.fallback,q.jade.firstFault,q.hp,q.preserved,errors]))
  if(row)assert.equal(q.n-row.n,6)
  assert.equal(q.fixed,6);assert.equal(q.solves,6)
  assert(q.quality===2&&!q.auto&&q.shadow&&q.width===844&&q.height===390)
  assert.deepEqual(q.fleet,[5,2]);assert.equal(q.active,106);assert(q.total===7784||q.total===5069)
  if(mode==='full'&&q.tide?.fault)throw Error('unexpected recall fault '+q.tide.fault)
  row=q;return q
 }
 async function touch(key,hold=false){
  const xy=await page.evaluate(k=>{
   const buttons=[...document.querySelectorAll('#m02-rail-controls [data-m02="'+k+'"]')]
   const el=buttons.find(x=>!x.disabled&&x.getClientRects().length>0)
   if(!el)throw Error('unavailable '+k)
   const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
   if(!el.contains(document.elementFromPoint(x,y)))throw Error('covered '+k)
   return {x,y}
  },key)
  if(hold)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...xy,id:8}]})
  else await page.touchscreen.tap(xy.x,xy.y)
 }
 // The 63 positive reference sampled steps 48..10884 inclusive, 1807
 // frames. Deliver genuine touchscreen events on the same gameplay clicks.
 const full=mode==='full',emergency=mode==='emergency'
 const first=emergency?108:150
 const end=full?10884:emergency?2616:mode==='probe'?90:mode==='surface'?516:570
 const photos=new Map([[48,'platform'],[first,'call'],[first+60,'departure'],[first+180,'switch'],[first+240,'west'],
  [2292,'deck'],[3600,'rising'],[5436,'upper'],[10020,'approach'],[10476,'high'],[10548,'boarding'],[10596,'seated'],
  [10722,'exiting'],[10770,'walk'],[end,'hold']])
 if(emergency){photos.set(2400,'estop');photos.set(2454,'decel')}
 if(mode==='brakeWest'){photos.set(420,'stop');photos.set(468,'braked')}
 await step()
 assert(row.n<=48&&row.n%6===0,'first controlled frame '+row.n)
 while(row.n<end){
  const at=row.n
  if(at===first&&mode!=='surface'){
   assert(row.controls.call&&row.ground&&row.capsule&&!row.busy&&!row.controls.board)
   await touch('call')
  }
  if((at===420&&mode==='brakeWest')||(at===2400&&emergency)){
   assert(row.controls['stop-tide']&&row.tide.calling&&!row.controls.board)
   if(emergency)assert(row.lift.phase==='transfer'&&row.lift.v>0)
   else assert(row.points.real.locked==='west'&&row.stock[2][2]>.5)
   await touch('stop-tide')
  }
  if(full&&at===10530){assert(row.canBoard&&row.controls.board&&row.capsule&&!row.busy);await touch('board')}
  if(full&&at===10704){assert(row.phase==='ride'&&row.controls.exit&&!row.capsule&&row.busy);await touch('exit')}
  await step(photos.get(at+6))
 }
 assert.equal(row.n,end)
 if(full)assert(row.phase==='walk'&&row.capsule&&!row.busy&&row.ground&&row.canBoard&&row.dismount)
 if(emergency||mode==='brakeWest')assert(row.tide?.fault==='user-stop'&&!row.tide.calling&&row.stock[2][2]===0)
 assert.equal(errors.length,0)
 report.status='CAPTURED'
}finally{
 report.touches=await page.evaluate(()=>window.audit127.input).catch(()=>[])
 report.end=new Date().toISOString();report.count=count;report.errors=errors.length
 report.seen=seen.size;report.fixed=stock.filter(x=>seen.has(x.name)&&!x.name.startsWith('assets/')&&x.name!=='index.html')
 save();await ctx.close();console.log('CLOSED',mode,report.status,count)
}
