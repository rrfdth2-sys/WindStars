// Production openWorld, one new offline test profile. Trusted touch only after startup.
// Passive page observations, read-only storage hashes. No user directory or legacy import.
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
process.umask(0o077)
const [work,browser,dir]=process.argv.slice(2).map(v=>path.resolve(v))
const hash=b=>createHash('sha256').update(b).digest('hex')
const boot=path.join(work,'CloudBrook-Private','play.mjs')
const {openWorld,entry,expected,validate}=await import(pathToFileURL(boot))
assert.equal(expected,'df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e')
const files=validate()
assert(!fs.existsSync(dir))
fs.mkdirSync(dir,{mode:0o700})
const test={browser,directory:dir,viewport:{width:800,height:400},touch:true,args:[
 '--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run']}
const meta=JSON.parse(fs.readFileSync(path.join(work,'production.json')))
const started=Date.now(),ms=()=>Date.now()-started
const p={scope:'CloudBrook offline entry, Linux Chromium touch emulation, fixed high, one empty profile',
 source:meta.source,web:expected,boot:hash(fs.readFileSync(boot)),driver:hash(fs.readFileSync(new URL(import.meta.url))),
 viewport:test.viewport,events:[],touch:[],frames:[],changes:[],stores:[],errors:[],runs:[],documents:0,outcome:'OPEN'}
let ctx,page,opened,doc=0,bootId=0,responding=false,firstFrame=0
const write=()=>fs.writeFileSync(path.join(dir,'receipt.json'),JSON.stringify(p)+'\n')
const mark=(name,data={})=>{p.events.push({name,ms:ms(),doc,...data});write();console.log(name,ms(),JSON.stringify(data).slice(0,162))}
const safe=e=>String(e?.message||e).split('\n')[0].replace(/(?:file:|https?:|[/]workspace[/]|[/]home[/])\S+/g,'[local]').slice(0,170)
const pick='button[data-layer="L-2"]'
async function tap(selector){
 const el=page.locator(selector)
 await el.waitFor({state:'visible',timeout:36000})
 const hit=()=>el.evaluate(n=>{
  let r=n.getBoundingClientRect()
  for(const fy of [.5,.28,.74,.1,.9])for(const fx of [.5,.32,.67]){
   const x=Math.round(r.left+r.width*fx),y=Math.round(r.top+r.height*fy)
   if(n.contains(document.elementFromPoint(x,y)))return {x,y,text:n.innerText.slice(0,98),enabled:!n.disabled}
  }
 })
 let spot=await hit()
 if(!spot){await el.scrollIntoViewIfNeeded({timeout:25000});spot=await hit()}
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
   pins:l?.pins,gate:l?.gate,permit:l?.permit,side:l?.side,lift:l?.phase,rider:l?.rider,turn:q?.real?.locked,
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
const last=()=>p.frames.length>firstFrame?p.frames.at(-1):null
let respond=()=>{}
const awaitFrame=(label,when,timeout=112000)=>new Promise((resolve,reject)=>{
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
const prefix="windstars.mirror-perf.127k."
const special=prefix+"windstars.u01-g-m02-unified-copy-v2."
const slot=special+'windstars.save.2',mirror=special+'wind-stars-v1',park=prefix+'m02-unified-yard.park.v1'
const official=['windstars.save.2','wind-stars-v1','windstars.backup.pre2','windstars.backup.import']
function keyClass(k){
 if(k===slot)return 'slot'
 if(k===park)return 'park'
 if(k===mirror)return 'mirror'
 if(official.includes(k))return 'unscoped'
 return k.startsWith(prefix)?'extraScoped':'other'
}
const digest=v=>v===null?null:{size:Buffer.byteLength(v),sha256:hash(v)}
const safeInfo=(state)=>{
 if(!state)return null
 const main=JSON.parse(state),sums={}
 for(const [k,v]of Object.entries(main))sums[k]=hash(JSON.stringify(v))
 const location=main.position||null
 return {fields:sums,counts:Object.fromEntries(['stars','quests','visits','unlocked','items','enabled'].map(k=>[k,main[k]?.length])),
  level:location?.layer,regionHash:location&&hash(location.region),schema:main.saveSchemaVersion,flow:main.clock.flow,
  quality:main.prefs.quality,adaptive:main.prefs.adaptive}
}
const store=async name=>{
 const raw=await page.evaluate(()=>{
   const storeKeys=Object.keys(localStorage).sort()
   const entries=storeKeys.map(k=>[k,k.startsWith("windstars.mirror-perf.127k.")?localStorage.getItem(k):null])
   return {entries,session:sessionStorage.length,n:document.querySelector('#world').__p0SealedRead().steps}
 })
 const tab=Object.fromEntries(raw.entries.map(([k,v])=>[keyClass(k),{key:hash(k),...digest(v)}]))
 const d=safeInfo(raw.entries.find(([k])=>k===slot)?.[1])
 const record={doc,name,n:raw.n,count:raw.entries.length,session:raw.session,keys:tab,info:d}
 p.stores.push(record)
 mark('storage-'+name,{n:record.n,count:record.count,level:d?.level,flow:d?.flow,keyTypes:Object.keys(tab),slot:tab.slot?.sha256})
 assert(d&&d.schema===2&&tab.slot&&tab.mirror&&!tab.unscoped)
 assert(d.quality===2&&!d.adaptive)
 return record
}
function monitorPage(){
 page.on('console',msg=>{
  const s=msg.text()
  if(!responding)return
  if(s.startsWith('WS_touch ')){p.touch.push({doc,...JSON.parse(s.slice(9))});write()}
  if(s.startsWith('WS_frame ')){
   const row={doc,...JSON.parse(s.slice(9))};p.frames.push(row)
   if(p.frames.length%4===0)write()
   respond()
  }
 })
 page.on('framenavigated',f=>{
  if(f===page.mainFrame()){p.documents++;mark('navigation',{entry:f.url()===entry});responding=false}
 })
}
const openDoc=async(first,reload=false)=>{
 doc++;firstFrame=p.frames.length
 if(reload){
  mark('reload-request',{seated:seated(p.frames.at(-1))})
  const r=await page.reload({waitUntil:"domcontentloaded",timeout:125000})
  assert(r?.ok()&&page.url()===entry)
  await page.waitForFunction(()=>document.body?.dataset.ready==='1'||document.querySelector('#loading')?.textContent?.includes('失败'),null,{timeout:230000})
  assert.equal(await page.locator('#loading').count(),0)
 }else{
  bootId++
  mark('open-request',{bootId,empty:!fs.existsSync(path.join(dir,'Profile','Default'))})
  opened=await openWorld({high:true,test})
  ctx=opened.ctx;page=opened.page
  p.documents++
  assert(opened.fresh===first&&page.url()===entry)
  page.setDefaultTimeout(75000)
  monitorPage()
  const v=ctx.browser()?.version()
  p.runs.push({bootId,version:v,fresh:opened.fresh,files:opened.seen.size,openedAt:ms()})
  cdp=await ctx.newCDPSession(page)
  await cdp.send('DOMStorage.enable')
  for(const kind of ['domStorageItemUpdated','domStorageItemAdded','domStorageItemRemoved','domStorageItemsCleared']){
   cdp.on('DOMStorage.'+kind,z=>{
    if(z.storageId.securityOrigin&&z.storageId.securityOrigin!==new URL(entry).origin)return
    const key=z.key??''
    p.changes.push({doc,ms:ms(),n:last()?.n||null,kind,local:z.storageId.isLocalStorage,key:hash(key),role:keyClass(key),
     before:digest(z.oldValue??null),after:digest(z.newValue??null)})
    write()
   })
  }
 }
 responding=true
 const info=await page.evaluate(observe)
 mark('ready',{bootId,...info,entry:page.url()===entry,reload,documents:p.documents})
 assert(info.ready==='1'&&info.coarse&&info.multi>=1&&info.q===2&&!info.adaptive&&p.documents===doc&&page.url()===entry)
 const settled=await awaitFrame('settled',v=>v.n>=24&&v.ground&&!v.dialog&&!v.busy&&v.anim==='idle')
 assert(ok(settled)&&foot(settled))
 return settled
}
const shut=async()=>{
 if(!ctx)return
 const run=p.runs.find(x=>x.bootId===bootId)
 const closing=ctx;ctx=null
 responding=false
 mark('closing',{bootId})
 await closing.close()
 if(run){run.closedAt=ms();run.files=opened.seen.size;run.clean=!opened.errors.length}
 p.errors.push(...opened.errors.map(safe))
 mark('closed',{bootId,errors:p.errors.length})
 assert.equal(p.errors.length,0)
}
const settings=async(name,freeze=false)=>{
 assert(!last().dialog)
 await tap('#settings')
 await page.locator('dialog[open] #flow').waitFor({state:'visible'})
 const old=await page.locator('#flow').isChecked()
 if(freeze&&old)await tap('#flow')
 const after=await page.locator('#flow').isChecked()
 if(freeze)assert(!after)
 await tap('#close')
 await page.waitForFunction(()=>!document.querySelector('dialog').open)
 const t=last().n
 const q=await awaitFrame('gear-'+name,x=>x.n>=t+6&&!x.dialog&&x.ground&&x.anim==='idle')
 mark('gear-closed',{stage:name,old,after,n:q.n})
 assert(ok(q)&&foot(q))
 return q
}
const choose=async k=>{
 const v=last().keys[k];assert(center(v),k+' unavailable')
 mark('tap-'+k,{...v,n:last().n})
 await page.touchscreen.tap(v.x,v.y)
}
const board=async label=>{
 const at=last()
 assert(ok(at)&&berth(at))
 await choose('board')
 const on=await awaitFrame(label,x=>x.phase==='ride'&&x.busy)
 const solid=await awaitFrame(label+'-steady',x=>x.n>=on.n+12&&x.phase==='ride')
 assert(seated(solid)&&near(solid)&&ok(solid)&&solid.tide[1]===at.tide[1]&&solid.rider&&solid.side==='low')
 return solid
}
const goWest=async(name,id,dx,strength)=>{
 const initial=last(),thumb=initial.stick
 assert(foot(initial)&&ok(initial))
 await press(thumb,id)
 try{
  await send('touchMove',{...point(thumb,id),x:thumb.x-Math.round(thumb.w*strength)})
  await awaitFrame('walking-'+name,v=>v.p[0]<initial.p[0]-dx,145000)
 }finally{await end()}
 const up=last().n
 const stopped=await awaitFrame('stopped-'+name,v=>v.n>=up+18&&v.ground&&!v.axis&&v.anim==='idle')
 assert(foot(stopped)&&ok(stopped)&&stopped.p[0]<initial.p[0]-dx*.8)
 return stopped
}
try{
 const meadow=await openDoc(true)
 assert(Math.hypot(meadow.p[0],meadow.p[2]-115)<.14)
 const empty=await store('fresh')
 assert(empty.info.counts.visits===0&&empty.info.counts.quests===0)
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
 await page.locator('#ws-land:enabled').waitFor({state:'visible',timeout:38000})
 const preview=await page.locator('#ws-land').innerText()
 mark('pick',{rect,zoom,x,y,preview})
 const pos=preview.match(/传送至 L-2 · X ([-.\d]+) \/ Z ([-.\d]+)/)
 assert(pos&&Math.hypot(+pos[1]+90.02,+pos[2]+198.24)<.55,preview)
 await tap('#ws-land')
 const atLow=await awaitFrame('platform',v=>!v.dialog&&v.ground&&!v.busy&&v.level.includes('L-2')&&Math.abs(v.p[0]+90)<1)
 const stable=await awaitFrame('stable',v=>v.n>=atLow.n+12)
 assert(ok(stable)&&berth(stable)&&gap(atLow.p,stable.p)<.10&&Math.abs(stable.p[1]+25.574)<.12)
 const before=await goWest('platform',11,.135,.145)
 assert(berth(before)&&near(before))
 await settings('anchor',true)
 const anchor=await store('anchor')
 assert(anchor.info.level==='L-2'&&!anchor.info.flow)
 const on=await board('sit1')
 const sit=await store('seated')
 assert(sit.info.level==='L-2'&&sit.info.fields.position===anchor.info.fields.position)
 mark('reload-while-seated',{n:last().n,p:last().p,ground:before.p,busy:last().busy,v:last().car[2]})
 const back=await openDoc(false,true)
 const refresh=await store('refreshed')
 mark('returned-platform',{n:back.n,available:berth(back),xzGap:gap(before.p,back.p),gap3D:Math.hypot(...before.p.map((v,i)=>v-back.p[i]))})
 assert(berth(back)&&gap(before.p,back.p)<.35&&back.level.includes('L-2')&&Math.abs(back.p[1]-before.p[1])<.3)
 const on2=await board('sit2')
 await choose('exit')
 const out=await awaitFrame('out',x=>x.n>on2.n&&berth(x))
 const stand=await awaitFrame('stand',x=>x.n>=out.n+18&&berth(x))
 assert(stand.tide[1]===on2.tide[1]&&stand.ground&&stand.release?.[1]&&ok(stand))
 await store('exit')
 await settings('after-exit')
 const after=await store('dismounted')
 assert(after.info.level==='L-2')
 const off=await goWest('dry-road',21,3.26,.255)
 await settings('save-walk')
 const walk=await store('dry')
 assert(walk.info.level==='L-2'&&walk.info.fields.position!==after.info.fields.position)
 const beforeRestart=last()
 assert(foot(beforeRestart)&&gap(beforeRestart.p,stand.p)>2.5)
 await shut()
 const loaded=await openDoc(false)
 const restart=await store('restart')
 mark('returned-dry',{n:loaded.n,xzGap:gap(beforeRestart.p,loaded.p),gap3D:Math.hypot(...beforeRestart.p.map((v,i)=>v-loaded.p[i])),
  savedLayer:restart.info.level,actual:loaded.p,canBoard:loaded.board})
 assert(loaded.level.includes('L-2')&&gap(beforeRestart.p,loaded.p)<.5&&Math.abs(beforeRestart.p[1]-loaded.p[1])<.4)
 const final=await goWest('resumed',41,.14,.145)
 await store('resume-foot')
 assert(ok(final)&&foot(final)&&final.level.includes('L-2'))
 await shut()
 p.outcome='COMPLETE'
 mark('complete',{documents:p.documents,boots:p.runs.length})
}catch(e){
 p.outcome='HOLD';p.hold=safe(e)
 console.log('HOLD',safe(e),String(e.stack||'').split('\n').slice(0,5).join(' '))
 mark('hold',{reason:p.hold})
 process.exitCode=1
}finally{
 try{await shut()}catch(e){p.errors.push(safe(e));p.outcome='HOLD';process.exitCode=1}
 write()
}
