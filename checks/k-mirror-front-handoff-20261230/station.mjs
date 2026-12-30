// One fresh, local touch context, launching the unmodified compiled Web entry.
// The launcher exports the URL, validated files and manifest. Only the host
// supplies the mobile viewport and touch device. No bridge, saves or app hooks.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
const [work,browser]=process.argv.slice(2).map(x=>path.resolve(x))
const at=x=>path.join(work,'web1/runner',x)
const hash=b=>createHash('sha256').update(b).digest('hex')
const meta=JSON.parse(fs.readFileSync(path.join(work,'build.json')))
const {entry,expected,validate}=await import(pathToFileURL(at('play.mjs')))
const {chromium}=createRequire(at('play.mjs'))('./runtime/index.js')
const files=validate(), manifest=new Map(files.map(f=>['/'+f.name,f]))
assert(expected===meta.manifest&&files.length===101&&hash(fs.readFileSync(at('play.mjs')))===meta.launcher)
const dir=path.join(work,'touch'),profile=path.join(dir,'Profile')
fs.mkdirSync(dir)
const started=Date.now(),ms=()=>Date.now()-started
const p={scope:'One new Web profile, Chromium mobile emulation, bundled Playwright, locally served verified production index. SwiftShader only. No Android, native bridge, screenshots, imported saves or renderer measurement.',
 version:1,source:meta.source,manifest:expected,launcher:meta.launcher,viewport:[800,400],fresh:!fs.existsSync(profile),
 documents:0,asked:[],events:[],touch:[],frames:[],errors:[],missing:[],complete:false}
const write=()=>fs.writeFileSync(path.join(dir,'receipt.json'),JSON.stringify(p,null,1)+'\n')
const mark=(name,data={})=>{p.events.push({name,ms:ms(),...data});write();console.log(name,ms(),JSON.stringify(data).slice(0,174))}
const safe=e=>String(e?.message||e).split('\n')[0].replace(/(?:file:|https?:|\/workspace\/|\/home\/)\S+/g,'[local]').slice(0,168)
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp','.ktx2':'image/ktx2','.txt':'text/plain; charset=utf-8','.wasm':'application/wasm'}
let ctx,page
const trouble=e=>{p.errors.push(safe(e));write()}
const pick='button[data-layer="L-2"]'
async function tap(selector){
 const el=page.locator(selector)
 await el.waitFor({state:'visible',timeout:22000})
 const hit=()=>el.evaluate(n=>{
  let r=n.getBoundingClientRect()
  for(const fy of [.5,.28,.74,.1,.9])for(const fx of [.5,.32,.67]){
   const x=Math.round(r.left+r.width*fx),y=Math.round(r.top+r.height*fy)
   if(n.contains(document.elementFromPoint(x,y)))return {x,y,text:n.innerText.slice(0,98),enabled:!n.disabled}
  }
 })
 let spot=await hit()
 if(!spot){await el.scrollIntoViewIfNeeded({timeout:6000});spot=await hit()}
 assert(spot?.enabled,selector+' not hittable')
 await page.touchscreen.tap(spot.x,spot.y)
 mark('tap',{selector,...spot})
}
// Passive observations. This does not replace the app's frame, clock or input handlers.
function observe(){
 const $=s=>document.querySelector(s),c=$('#world'),d=c.dataset
 const datum=k=>JSON.parse(d[k]||'null')
 const keyFor=t=>{
  const e=t.closest?.('button,#stick,input,summary')||t.closest?.('canvas')||t
  return e.dataset?.m02||e.dataset?.yard||e.dataset?.layer||e.id||e.tagName
 }
 const spot=e=>{
  if(!e||e.hidden||!e.getClientRects().length)return null
  const r=e.getBoundingClientRect(),x=Math.round(r.x+.5*r.width),y=Math.round(r.y+.5*r.height)
  return {x,y,w:r.width,h:r.height,hit:e.contains(document.elementFromPoint(x,y)),disabled:!!e.disabled}
 }
 const sample=()=>{
  const a=c.__p0SealedRead(),s=c.__p0SolverRead(),g=c.__p0Guard53(),h=c.c03ReadOnly
  const y=datum('m02UnifiedYard'),b=y.receiver,l=datum('m02LiftRide'),t=datum('m02TideCall')
  const trains=datum('m02DualTrains'),q=datum('m02TideSwitch'),exit=datum('m02ShaftDismount')
  const panel=$('#m02-rail-controls:not([hidden])'),stick=$('#stick'),keys={}
  for(const e of panel?.querySelectorAll('button[data-m02]')||[]){
   const v=spot(e);if(v)keys[e.dataset.m02]={...v,text:e.innerText.slice(0,32)}
  }
  return {n:a.steps,at:performance.now(),p:h.p,anim:h.anim,act:h.action,charge:h.charge,ground:h.grounded,busy:h.busy,
   cap:d.m02AvatarCollider==='true',phase:d.m02RidePhase,rev:Number(d.m02RideRevision),station:d.m02Station,board:d.m02CanBoard==='true',service:d.m02DualActive,
   level:$('#en').textContent,dialog:!!$('dialog[open]'),driving:document.body.classList.contains('m02-riding'),
   stick:spot(stick),axis:stick.firstElementChild.style.transform,attack:spot($('#attack')),vista:spot($('[data-yard="vista"]')),
   keys,out:panel?.querySelector('output')?.innerText.slice(0,150)||'',car:trains[2],peers:trains.slice(0,2),
   tide:t&&[t.id,t.body,t.live,t.direction,t.arm,t.reason,t.calling,t.fault],block:d.m02Blocker||'',
   pins:l?.pins,gate:l?.gate,side:l?.side,lift:l?.phase,rider:l?.rider,turn:q?.real?.locked,
   release:exit&&[exit.id,exit.capsuleEnabled],buffers:a.buffers,unsafe:a.fallback||g.fallbacks||false,
   guard:[g.owned,g.vehicles,g.lifts],solver:[s.steps,s.restored,s.bypass],closed:[b.closed,b.bufferEnabled,b.bufferSolid,!b.authority,!y.routeGrant,!b.donorMounted],
   high:$('#quality').selectedIndex===2&&!$('#adaptive').checked,screen:[c.width,c.height]}
 }
 for(const kind of ['pointerdown','pointermove','pointerup','pointercancel','gotpointercapture','lostpointercapture','click']){
  document.addEventListener(kind,e=>{
   const t=e.target.closest?.('button,#stick,input,summary')||e.target,h=c.c03ReadOnly
   const under=document.elementFromPoint(e.clientX,e.clientY)
   console.log('WS_touch '+JSON.stringify({kind,key:keyFor(e.target),under:under&&keyFor(under),id:e.pointerId,trusted:e.isTrusted,
    pointer:e.pointerType,primary:e.isPrimary,at:e.timeStamp,received:performance.now(),captured:t.hasPointerCapture?.(e.pointerId),
    off:!!t.disabled,x:e.clientX,y:e.clientY,n:c.__p0SealedRead().steps,phase:d.m02RidePhase,cap:d.m02AvatarCollider==='true',
    busy:h.busy,anim:h.anim,p:h.p,axis:$('#stick').firstElementChild.style.transform,car:datum('m02DualTrains')[2],station:d.m02Station}))
  },{passive:true,capture:true})
 }
 let last=-1
 function monitor(){
  const n=c.__p0SealedRead().steps
  if(last!==n){last=n;console.log('WS_frame '+JSON.stringify(sample()))}
  requestAnimationFrame(monitor)
 }
 const ready=document.body.dataset.ready
 if(ready==='1')monitor()
 return {ready,coarse:matchMedia('(pointer:coarse)').matches,multi:navigator.maxTouchPoints,
  res:[innerWidth,innerHeight,c?.width,c?.height],q:$('#quality')?.selectedIndex,adaptive:$('#adaptive')?.checked}
}
const station='m02.tide-ledge.b',route='m02.ridge-tide',home=1.8
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
const center=v=>v&&v.hit&&!v.disabled&&v.h>=32&&v.w>=30
const ok=x=>x.high&&!x.unsafe&&x.closed.every(Boolean)&&x.buffers.length===2&&x.buffers.every(Boolean)&&x.guard.join(',')==='7784,5,2'&&x.solver.join(',')===[x.n,x.n,0].join(',')
const foot=x=>!x.dialog&&x.ground&&x.cap&&!x.busy&&!x.driving&&x.phase==='walk'&&center(x.stick)&&center(x.attack)&&!x.keys.forward&&!x.keys.back&&!x.keys.exit
const free=x=>foot(x)&&!x.axis&&x.anim==='idle'
const near=x=>x.service===route&&x.station===station&&x.car[0]===route&&x.car[2]===0&&Math.abs(x.car[1]-home)<.041&&x.tide?.[2]&&x.tide[4]==='brake'&&!x.tide[6]&&!x.tide[7]&&!x.block
const seated=x=>x.phase==='ride'&&x.busy&&!x.cap&&x.driving&&!x.stick&&!x.attack&&!x.keys.board&&['forward','back','exit'].every(k=>center(x.keys[k]))
const berth=x=>near(x)&&free(x)&&x.board&&center(x.keys.board)
const last=()=>p.frames.at(-1)
let respond=()=>{}
const awaitFrame=(label,when,timeout=70000)=>new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>{respond=()=>{};reject(Error('frame timeout '+label))},timeout)
 respond=()=>{
  const x=last()
  if(!x||!when(x))return
  clearTimeout(timer);respond=()=>{}
  mark(label,{n:x.n,p:x.p,car:x.car,phase:x.phase,anim:x.anim})
  resolve(x)
 }
 respond()
})
const point=(v,id)=>({x:v.x,y:v.y,id})
let cdp
const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
const end=()=>send('touchEnd')
const press=(v,id)=>{assert(center(v));return send('touchStart',point(v,id))}
try{
 assert(p.fresh)
 mark('start')
 ctx=await chromium.launchPersistentContext(profile,{executablePath:browser,headless:true,chromiumSandbox:false,
  hasTouch:true,isMobile:true,viewport:{width:800,height:400},deviceScaleFactor:1,locale:'zh-CN',serviceWorkers:'block',offline:true,
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking','--disable-dev-shm-usage','--disable-audio-output','--no-first-run']})
 page=ctx.pages()[0]||await ctx.newPage();page.setDefaultTimeout(24000)
 p.browser=ctx.browser()?.version()
 page.on('pageerror',trouble);page.on('crash',()=>trouble('renderer crash'))
 page.on('framenavigated',f=>{if(f===page.mainFrame()){p.documents++;mark('document',{production:f.url()===entry})}})
 page.on('console',msg=>{
   let s=msg.text()
   if(s.startsWith('WS_touch ')){p.touch.push(JSON.parse(s.slice(9)));write()}
   if(s.startsWith('WS_frame ')){p.frames.push(JSON.parse(s.slice(9)));if(p.frames.length%3===0)write();respond()}
   if(msg.type()==='error')trouble(s)
 })
 await ctx.route('**/*',async route=>{
  try{
   const req=route.request(),url=new URL(req.url())
   if(url.origin!==new URL(entry).origin||req.method()!=='GET'||url.username||url.password||(req.isNavigationRequest()&&url.href!==entry))return route.abort()
   if(['/favicon.ico','/__windstars_installed_build.json'].includes(url.pathname))return route.fulfill({status:204})
   const f=manifest.get(decodeURIComponent(url.pathname))
   if(!f){p.missing.push(url.pathname.slice(0,100));write();return route.abort()}
   const body=fs.readFileSync(at('web/'+f.name))
   assert.equal(hash(body),f.sha256)
   if(!p.asked.includes(f.sha256))p.asked.push(f.sha256)
   return route.fulfill({status:200,body,contentType:types[path.extname(f.name)]??'application/octet-stream'})
  }catch(e){trouble(e);return route.abort().catch(()=>{})}
 })
 await page.goto(entry,{waitUntil:'domcontentloaded',timeout:70000})
 await page.waitForFunction(()=>document.body?.dataset.ready==='1'||document.getElementById('loading')?.textContent?.includes('失败'),null,{polling:350,timeout:108000})
 cdp=await ctx.newCDPSession(page)
 const info=await page.evaluate(observe)
 mark('ready',info)
 assert(info.ready==='1'&&info.coarse&&info.multi>=1&&info.q===2&&!info.adaptive&&p.documents===1&&page.url()===entry)
 const meadow=await awaitFrame('meadow',v=>v.n>=24&&v.ground&&!v.dialog&&!v.busy&&v.anim==='idle')
 assert(ok(meadow)&&foot(meadow)&&Math.hypot(meadow.p[0],meadow.p[2]-115)<.14)
 const fresh=await page.evaluate(()=>{
  const k=Object.keys(localStorage).find(k=>k.startsWith('windstars.mirror-perf.127k.')&&k.endsWith('.windstars.save.2'))
  const d=k?JSON.parse(localStorage.getItem(k)):null
  return {slot:!!k,visits:d?.visits?.length,quests:d?.quests?.length,unlocked:d?.unlocked?.length}
 })
 mark('empty',fresh);assert(fresh.slot&&fresh.visits===0&&fresh.quests===0)
 await tap('#map')
 await page.locator('#wayFast[aria-pressed="true"]').waitFor({state:'visible'})
 await tap(pick)
 await page.locator(pick+'[aria-pressed="true"]').waitFor({state:'visible'})
 const layer=await page.evaluate(()=>({layers:document.querySelectorAll('#layerNav [data-layer]').length,
  controls:[...document.querySelectorAll('#destinations button:not(#ws-land)')].map(b=>[b.id,b.disabled]),
  all:document.getElementById('chartBase')?.getAttribute('aria-pressed')==='true',blank:document.getElementById('ws-land')?.disabled}))
 mark('layer',layer);assert(layer.layers===5&&layer.all&&layer.blank&&layer.controls.length===6&&!layer.controls.some(x=>x[1]))
 const times=2
 for(let i=0;i<times;i++)await tap('#chartIn')
 const rect=await page.locator('#atlas').boundingBox(),zoom=3.65*1.5**times
 const x=Math.round(rect.x+rect.width*(.5+27.9*zoom/510)),y=Math.round(rect.y+rect.height*(.5-28.3*zoom/510))
 assert(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==='atlas',[x,y]))
 await page.touchscreen.tap(x,y)
 await page.locator('#ws-land:enabled').waitFor({state:'visible',timeout:16000})
 const preview=await page.locator('#ws-land').innerText()
 mark('pick',{rect,zoom,x,y,preview})
 const pos=preview.match(/传送至 L-2 · X ([-.\d]+) \/ Z ([-.\d]+)/)
 assert(pos&&Math.hypot(+pos[1]+90.02,+pos[2]+198.24)<.55,preview)
 await tap('#ws-land')
 const atLow=await awaitFrame('platform',v=>!v.dialog&&v.ground&&!v.busy&&v.level.includes('L-2')&&Math.abs(v.p[0]+90)<1)
 const stable=await awaitFrame('stable',v=>v.n>=atLow.n+12)
 assert(ok(stable)&&berth(stable)&&gap(atLow.p,stable.p)<.10&&Math.abs(stable.p[1]+25.574)<.12)
 // Drag west a short way on the platform, stop and select the normal board control.
 const thumb=stable.stick
 await press(thumb,11)
 try{
  await send('touchMove',{...point(thumb,11),x:thumb.x-Math.round(thumb.w*.145)})
  await awaitFrame('walking',v=>v.p[0]<stable.p[0]-.135)
 }finally{await end()}
 const up=last().n
 const waiting=await awaitFrame('stopped',v=>v.n>=up+12&&v.ground&&!v.axis&&v.anim==='idle')
 assert(berth(waiting)&&ok(waiting)&&waiting.p[0]<stable.p[0]-.11&&waiting.tide[1]===stable.tide[1])
 const select=async k=>{
  const v=last().keys[k];assert(center(v),k+' unavailable')
  mark('tap-'+k,{...v,n:last().n})
  await page.touchscreen.tap(v.x,v.y)
 }
 await select('board')
 const on=await awaitFrame('seated',v=>v.phase==='ride'&&v.busy)
 assert(seated(on)&&near(on)&&ok(on)&&!on.vista&&on.tide[1]===stable.tide[1])
 assert(on.pins?.join(',')==='true,false'&&on.gate?.join(',')==='true,false'&&on.side==='low')
 // Only a tiny excursion within the low approach. Reverse uses the original
 // brake + dwell and continuous reverse berth bound. No manual snap or speed writes.
 const spent=ms(),cadence=(on.at-stable.at)/(on.n-stable.n)
 const run=spent+cadence*285+20000<413000&&cadence>0&&on.tide[3]===1
 mark('budget',{spent,cadence,run})
 let parked=on
 if(run){
  await press(on.keys.forward,21)
  try{
   const ahead=await awaitFrame('outbound',v=>v.car[1]>=home+.049||v.n>=on.n+76,64000)
   assert(seated(ahead)&&ahead.car[2]>0&&ahead.car[1]>home+.03)
  }finally{await end()}
  const bk=last()
  assert(seated(bk)&&bk.car[1]-home<2.0)
  await press(bk.keys.back,22)
  try{
   const returning=await awaitFrame('returning',v=>v.car[2]<0||v.n>=bk.n+135,78000)
   assert(seated(returning)&&returning.tide[3]===-1&&returning.car[2]<0)
   const homeStop=await awaitFrame('home-stop',v=>v.car[2]===0&&v.station===station||v.n>=bk.n+316,106000)
   assert(seated(homeStop)&&homeStop.station===station&&homeStop.car[2]===0)
  }finally{await end()}
  const released=last().n
  parked=await awaitFrame('braked',v=>v.n>=released+12&&v.car[2]===0&&v.tide?.[4]==='brake')
 }else{
  parked=await awaitFrame('parked-only',v=>v.n>=on.n+6)
 }
 assert(seated(parked)&&near(parked)&&ok(parked)&&parked.tide[1]===stable.tide[1])
 assert(parked.pins.join(',')==='true,false'&&parked.gate.join(',')==='true,false')
 // Press over the old joystick area *during* an accepted exit and keep
 // contact through restoration. Log hit and capture separately from position.
 await select('exit')
 const leaving=await awaitFrame('transfer',v=>v.phase==='exit'||v.phase==='walk')
 const overlap=leaving.phase==='exit'&&leaving.busy&&!leaving.stick
 mark('handoff',{overlap,n:leaving.n,x:thumb.x,y:thumb.y})
 let ashore
 if(overlap){
  await press(thumb,31)
  try{
   ashore=await awaitFrame('ashore',v=>!v.busy&&v.phase==='walk'&&v.ground&&v.cap)
   assert(berth(ashore)&&ok(ashore))
   await send('touchMove',{...point(thumb,31),x:thumb.x-20})
   await awaitFrame('old-drag',v=>v.n>=ashore.n+6)
  }finally{await end()}
 }else ashore=await awaitFrame('ashore',v=>v.phase==='walk'&&v.ground&&v.cap)
 const letGo=last().n
 const restored=await awaitFrame('restored',v=>v.n>=letGo+12)
 assert(berth(restored)&&ok(restored)&&restored.release?.[0]===station&&restored.release[1]&&restored.tide[1]===on.tide[1])
 assert(gap(restored.p,ashore.p)<.045&&gap(restored.p,[-90.02,0,-198.24])<.16)
 // Re-test touch walking after the handoff. The previous contact cannot own this axis.
 const newStick=restored.stick
 await press(newStick,41)
 try{
  await send('touchMove',{...point(newStick,41),x:newStick.x-Math.round(newStick.w*.135)})
  await awaitFrame('new-walk',v=>gap(v.p,restored.p)>.075)
 }finally{await end()}
 const release=last().n
 const settled=await awaitFrame('new-stop',v=>v.n>=release+12&&v.ground&&v.anim==='idle'&&!v.axis)
 assert(foot(settled)&&ok(settled)&&settled.p[0]<restored.p[0]-.055)
 const first=p.frames.length
 const down=press(settled.attack,42)
 await new Promise(r=>setTimeout(r,65))
 await Promise.all([down,end()])
 const sword=await awaitFrame('sword',v=>v.n>settled.n&&v.anim==='slash1'||v.n>settled.n+60)
 const done=await awaitFrame('idle',v=>v.n>=sword.n+32&&v.anim==='idle'&&v.ground)
 assert(free(done)&&ok(done)&&!done.busy&&done.tide?.[1]===on.tide[1])
 assert(sword.anim==='slash1'&&p.frames.slice(first).some(v=>v.anim==='slash1'))
 const trusted=(key,kind)=>p.touch.some(t=>t.key===key&&t.kind===kind&&t.trusted&&t.pointer==='touch'&&!t.off)
 for(const k of ['map','L-2','chartIn','atlas','ws-land','board','exit'])assert(trusted(k,'click'),k+' click')
 for(const k of ['stick','attack',...run?['forward','back']:[]])for(const e of ['pointerdown','pointerup'])assert(trusted(k,e),k+' '+e)
 assert(p.documents===1&&!p.errors.length&&!p.missing.length&&page.url()===entry)
 p.complete=true
 mark('complete',{n:done.n,entry:page.url()===entry,overlap,run,documents:p.documents,assetsUsed:p.asked.length})
}catch(e){p.stopLine=e.stack?.match(/station\.mjs:(\d+)/)?.[1];p.hold=safe(e);console.log('HOLD',p.hold);process.exitCode=1}
finally{write();if(ctx)await ctx.close()}
