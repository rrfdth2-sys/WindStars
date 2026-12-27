// Offline Chromium test of the pinned production pages. No network, production edit, camera writes or game API inputs.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,appendFileSync as add,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {loadavg} from 'node:os'
const sha=b=>createHash('sha256').update(b).digest('hex'),json=f=>JSON.parse(read(f))
const [S,P,Y,seed,chrome]=process.argv.slice(2,7).map(f=>resolve(f)),mode=process.argv[7],side=mode.at(-1)
const out=join(P,mode),id=json(new URL('./identity.json',import.meta.url)),base=side==='A'?S:join(P,'game'),boot=join(base,'runner/play.mjs')
assert(['jadeA','jadeB','tideB','tideA'].includes(mode))
assert.equal(sha(read(boot)),id['launcher'+side]);assert.equal(sha(read(chrome)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
assert.equal(sha(read(seed)),'c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0')
assert.equal(sha(read(join(Y,'input.json'))),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')
const bank=join(S,'coach/studio/examples/m02/jade-west-return.geometry.json'),jade=mode.startsWith('jade')
assert.equal(sha(read(bank)),id.station)
const data=json(join(Y,'input.json')),SLOT='windstars.save.2',station=json(bank).construction.stops[0]
data.position=jade?{region:'windstars.base.network.jade-valley',layer:'L0',xyz:station.platform.center.map((x,i)=>x+(i===1?.015:0)),yaw:0}:{region:'windstars.base.site.silver',layer:'L0',xyz:[49.5,19.589317319238802,-182.057755],yaw:0}
const val=JSON.stringify(data),extra=JSON.stringify(json(seed)),copy=Object.fromEntries([[SLOT,val],['wind-stars-v1','{"open":[0,1],"found":[5,20]}'],
 ['windstars.backup.pre2','{"open":[0],"found":[5]}'],['windstars.backup.import',val],
 ['windstars.u01-g-copy-v2.'+SLOT,val],['windstars.u01-g-ridge-link-copy-v2.'+SLOT,val],
 ['windstars.m02-coach47.windstars.u01-g-m02-unified-copy-v2.'+SLOT,extra],['windstars.u01-g-jade-mirror-copy-v2.'+SLOT,extra]])
const game=await import(pathToFileURL(boot)),{chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext
assert.equal(game.expected,id['manifest'+side])
const stock=game.validate(),v01=join(base,'runner/web/v01f/return-closed.json'),art=json(v01)
assert.equal(sha(read(v01)),'33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868')
const names=art.sections.flatMap(s=>s.partGroups.flat().map(p=>p.id))
assert.equal(names.length,6439)
process.umask(0o077);mkdirSync(out)
const report={mode,web:game.expected,boot:sha(read(boot)),observer:sha(read(new URL(import.meta.url))),start:new Date().toISOString(),load:[loadavg()],checkpoint:sha(JSON.stringify(Object.entries(copy))),shots:{},touches:[],status:'HOLD'}
const save=()=>write(join(out,'report.json'),JSON.stringify(report,null,2)+'\n')
save()
function setup({entry,copy}){
 if(location.href!==entry||window!==top)return
 if(localStorage.length||sessionStorage.length)throw Error('profile in use')
 for(const [k,v] of Object.entries(copy))localStorage.setItem(k,v)
 const raw=window.requestAnimationFrame.bind(window),ui=window.__THREE_DEVTOOLS__=new EventTarget()
 const a=window.audit123={raw,input:[],copy}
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
    a.pending=null;a.stamp+=100;fn(a.stamp)
    const canvas=document.querySelector('#world'),d=canvas.dataset,gl=canvas.getContext('webgl2'),hero=canvas.c03ReadOnly
    const f=canvas.__p0Frames55(Math.max(0,(a.last??1)-1)).at(-1),p=canvas.__p0SealedRead(),g=canvas.__p0Guard53(),l=canvas.__p0LocalRead()
    const m=canvas.__p0Motion83(),c=canvas.__p0Cabin85(),j=k=>JSON.parse(d[k]??'null'),jr=j('m02JadeMirror'),t=j('m02TideCall'),w=j('m02UnifiedYard')
    a.last=f.serial
    const camera=a.camera,ctrl=k=>document.querySelector('#m02-rail-controls [data-m02="'+k+'"]')
    const active=k=>{const b=ctrl(k);return !!b&&!b.disabled&&!!b.getClientRects().length}
    const q={n:p.steps,frame:f.serial,fixed:f.fixed,solves:f.solverCalls,full:p.fullIndexes,queries:p.queries,local:[l.stepBuilds,l.explicit,l.demand,l.deferred],draw:f.draw,tri:f.tri,ms:[f.frame,f.sim,f.solver,f.render],
     buffers:p.buffers,total:g.owned,active:p.active,fleet:[g.vehicles,g.lifts],fallback:p.fallback||g.fallbacks||m.revokes||m.refused||m.reason||m.revoked||c.failure||null,
     preserved:Object.keys(copy).filter(k=>localStorage.getItem(k)===copy[k]).length,weather:document.querySelector('#weather').selectedIndex,quality:document.querySelector('#quality').selectedIndex,auto:document.querySelector('#adaptive').checked,
     cam:camera?[...camera.matrixWorld.elements,...camera.projectionMatrix.elements,camera.layers.mask]:null,
     xyz:hero.p,ground:hero.grounded,rig:[hero.bones,hero.clips.length,hero.tail],body:[hero.colliders,hero.bodies],busy:hero.busy,anim:hero.anim,hp:parseFloat(document.querySelector('#hp').style.width),
     phase:d.m02RidePhase,owner:d.m02DualActive,station:d.m02Station,revision:+d.m02RideRevision,capsule:d.m02AvatarCollider==='true',cart:d.m02Cart?.split(',').map(Number),block:d.m02Blocker??null,
     motion:d.m02RailMotion,shape:+d.m02Queries,stock:j('m02DualTrains'),jade:jr,tide:t,points:j('m02TideSwitch'),yard:w&&[w.mine,w.passenger,w.receiver?.bufferEnabled,w.receiver?.bufferSolid],
     controls:Object.fromEntries(['board','points','back','exit','call','stop-tide'].map(k=>[k,active(k)])),label:document.querySelector('#m02-rail-controls > output')?.textContent,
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
const {page,ctx,errors,seen,fresh}=await game.openWorld({high:true,test:{directory:out,browser:chrome,viewport,args}})
chromium.launchPersistentContext=launch
let row,count=0
try{
 const cdp=await ctx.newCDPSession(page)
 assert(fresh&&page.url()===game.entry)
 report.browser=ctx.browser().version()
 report.env=await page.evaluate(()=>{
  const a=window.audit123,c=document.querySelector('#world'),d=c.dataset,r=JSON.parse(d.m02ReturnClosed??'null'),gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info')
  return {loop:!!a?.pending,cam:!!a?.camera,scene:!!a?.scene,quality:document.querySelector('#quality').selectedOptions[0].text,offline:!navigator.onLine&&!navigator.serviceWorker?.controller,
    viewport:[innerWidth,innerHeight,devicePixelRatio],touch:matchMedia('(pointer:coarse)').matches,renderer:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),
    authority:JSON.parse(d.m02Unified).authority,port:JSON.parse(d.m02TideShaft).closedPort,notPublic:JSON.parse(d.m02TideShaft).noPublicRouting,
    ret:r&&[r.physicalObjects,r.heldFixtures.length,r.seams.length,r.authorized,r.movementGranted,r.oldS43Hold,r.seams.every(v=>v.proved&&v.negativeWhenMissingMate)]}
 })
 console.log('READY',report.env);save()
 assert(report.env.loop&&report.env.offline&&report.env.quality==='高')
 async function step(tag=''){
  const q=await page.evaluate(photo=>window.audit123.step(photo),!!tag)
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
   console.log(mode,tag||'progress',q.n,q.phase,q.stock[jade?1:2],q.jade?.device.phase,q.block,q.label,q.body,q.active,q.full,q.queries,q.shape,new Date().toISOString())
   report.count=count;report.load.push(loadavg());save()
  }
  if(q.fallback||q.lost||q.hp!==100||!q.buffers.every(Boolean)||q.jade.firstFault||errors.length||q.preserved!==8)throw Error('safety hold '+JSON.stringify([q.fallback,q.jade.firstFault,q.hp,q.preserved,errors]))
  if(row)assert.equal(q.n-row.n,6)
  row=q;return q
 }
 async function until(test,n,label){
  while(!test(row)&&n-->0)await step()
  if(!test(row))throw Error('hold '+label+' '+row.label+' '+JSON.stringify(row.controls))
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
 await step();for(let i=0;i<5;i++)await step()
 await step('platform')
 report.materials=await page.evaluate(async ids=>{
  const a=window.audit123,all=new Set(ids),items=[],lights=[]
  const sum=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(x)))),q=>q.toString(16).padStart(2,'0')).join('')
  a.scene.traverse(o=>{
    if(o.isLight)lights.push([o.type,o.name,o.visible,o.intensity,o.color?.toArray(),o.castShadow,o.position.toArray(),o.shadow?.mapSize.toArray()])
    if(!o.isMesh||!all.has(o.name))return
    const g=o.geometry,m=o.material
    items.push([o.name,o.visible,o.receiveShadow,o.castShadow,o.layers.mask,o.matrixWorld.toArray(),m.type,m.color?.toArray(),m.side,m.opacity,m.transparent,Array.from(g.attributes.position.array),Array.from(g.attributes.normal.array),Array.from(g.index.array)])
  })
  items.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0)
  return {meshes:items.length,unique:new Set(items.map(t=>t[0])).size,triangles:items.reduce((n,q)=>n+q.at(-1).length/3,0),digest:await sum(items),lights:lights.length,lighting:await sum(lights)}
 },names)
 console.log('geometry',report.materials);save()
 if(jade){
  await until(q=>q.controls.board&&q.ground&&q.capsule&&q.station===station.id,12,'platform')
  await touch('board')
  await until(q=>q.phase==='ride'&&!q.capsule&&q.controls.points,19,'board')
  await step('seated')
  await touch('points')
  await until(q=>q.jade.ready&&q.jade.handed&&q.jade.device.ready,40,'points')
  await step('locked')
  const border=row.jade.markers.at(-1),progress=q=>border-q.stock[1][1]
  await touch('back',true)
  try{
   await until(q=>progress(q)>=.4,84,'old port')
   await step('port')
   await until(q=>progress(q)>=18.9,196,'approach')
   await step('approach')
   await until(q=>progress(q)>=20.35,24,'section')
   await step('seam')
   await until(q=>progress(q)>=23.5,54,'interior')
   await step('inside')
  }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
  await step('braking');await until(q=>q.stock[1][2]===0,45,'stop')
  await step('stopped')
  for(let i=0;i<11;i++)await step()
  await step('hold')
 }else{
  await until(q=>q.controls.call&&q.ground&&q.capsule,15,'call')
  await touch('call');await until(q=>q.tide?.calling&&q.stock[2][2]>.25,22,'start')
  await step('depart');await until(q=>q.tide.block==='points'&&q.stock[2][2]===0,40,'points')
  await step('points');await until(q=>q.points.real.locked==='west'&&q.stock[2][2]>=.9,45,'west')
  await step('moving');await touch('stop-tide');await step('braking')
  await until(q=>q.tide.fault&&!q.tide.calling&&q.stock[2][2]===0,40,'stop')
  await step('stopped');for(let i=0;i<11;i++)await step()
  await step('hold')
 }
 assert.equal(errors.length,0)
 report.status='CAPTURED'
}finally{
 report.touches=await page.evaluate(()=>window.audit123.input).catch(()=>[])
 report.end=new Date().toISOString();report.count=count;report.errors=errors.length
 report.seen=seen.size;report.fixed=stock.filter(x=>seen.has(x.name)&&!x.name.startsWith('assets/')&&x.name!=='index.html')
 save();await ctx.close();console.log('CLOSED',mode,report.status,count)
}
