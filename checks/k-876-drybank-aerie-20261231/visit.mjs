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
const boot=path.join(work,'play.mjs')
const {openWorld,entry,expected,validate}=await import(pathToFileURL(boot))
assert.equal(expected,'574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee')
const files=validate()
assert(!fs.existsSync(dir))
fs.mkdirSync(dir,{mode:0o700})
const test={browser,directory:dir,viewport:{width:800,height:400},touch:true,args:[
 '--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run']}
const meta=JSON.parse(fs.readFileSync(path.join(work,'Recovery','inventory.json')))
const started=Date.now(),ms=()=>Date.now()-started
const p={scope:'DryBank private ZIP, Play-High openWorld, Linux Chromium touch emulation, fixed high, one empty profile',
 source:meta.source,web:expected,boot:hash(fs.readFileSync(boot)),driver:hash(fs.readFileSync(new URL(import.meta.url))),
 viewport:test.viewport,events:[],touch:[],frames:[],changes:[],stores:[],errors:[],runs:[],documents:0,outcome:'OPEN'}
let ctx,page,opened,doc=0,bootId=0,responding=false,firstFrame=0
const write=()=>{const txt=JSON.stringify(p)+'\n';fs.writeFileSync(path.join(dir,'receipt.json'),txt);if(process.env.WS_EVIDENCE){const dst=process.env.WS_EVIDENCE;assert(!dst.startsWith(work+'/'));fs.writeFileSync(dst+'.part',txt);fs.renameSync(dst+'.part',dst)}}
const mark=(name,data={})=>{p.events.push({name,ms:ms(),doc,...data});write();console.log(name,ms(),JSON.stringify(data).slice(0,162))}
const safe=e=>String(e?.message||e).split('\n')[0].replace(/(?:file:|https?:|[/]workspace[/]|[/]home[/])\S+/g,'[local]').slice(0,170)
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
  const y=datum('m02UnifiedYard'),b=y.receiver
  const panel=$('#m02-rail-controls:not([hidden])'),stick=$('#stick'),keys={}
  for(const e of panel?.querySelectorAll('button[data-m02]')||[]){
   const v=spot(e);if(v)keys[e.dataset.m02]={...v,text:e.innerText.slice(0,32)}
  }
  return {n:a.steps,at:performance.now(),p:h.p,anim:h.anim,act:h.action,charge:h.charge,ground:h.grounded,busy:h.busy,
   cap:d.m02AvatarCollider==='true',phase:d.m02RidePhase,rev:Number(d.m02RideRevision),station:d.m02Station,board:d.m02CanBoard==='true',service:d.m02DualActive,
   level:$('#en').textContent,dialog:!!$('dialog[open]'),driving:document.body.classList.contains('m02-riding'),
   stick:spot(stick),axis:stick.firstElementChild.style.transform,attack:spot($('#attack')),vista:spot($('[data-yard="vista"]')),
   keys,route:$('#route')?.textContent,toast:$('#toast')?.textContent,
   render:h.renderer,colliders:h.colliders,bodies:h.bodies,active:a.active,
   lost:c.getContext('webgl2')?.isContextLost(),buffers:a.buffers,unsafe:a.fallback||g.fallbacks||false,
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
    busy:h.busy,anim:h.anim,p:h.p,axis:$('#stick').firstElementChild.style.transform,label:t.tagName==='BUTTON'?t.innerText.slice(0,94):null,route:$('#route')?.textContent,toast:$('#toast')?.textContent}))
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
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
const center=v=>v&&v.hit&&!v.disabled&&v.h>=32&&v.w>=30
const ok=x=>x.high&&!x.unsafe&&!x.lost&&x.closed.every(Boolean)&&x.buffers.length===2&&x.buffers.every(Boolean)&&x.guard.join(',')==='7784,5,2'&&x.solver.join(',')===[x.n,x.n,0].join(',')
const foot=x=>!x.dialog&&x.ground&&x.cap&&!x.busy&&!x.driving&&x.phase==='walk'&&center(x.stick)&&center(x.attack)&&!x.keys.forward&&!x.keys.back&&!x.keys.exit
const free=x=>foot(x)&&!x.axis&&x.anim==='idle'
const last=()=>p.frames.length>firstFrame?p.frames.at(-1):null
let respond=()=>{}
const awaitFrame=(label,when,timeout=112000)=>new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>{respond=()=>{};reject(Error('frame timeout '+label))},timeout)
 respond=()=>{
  const x=last()
  if(!x||!when(x))return
  clearTimeout(timer);respond=()=>{}
  mark(label,{n:x.n,p:x.p,phase:x.phase,anim:x.anim,route:x.route,toast:x.toast})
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
  quality:main.prefs.quality,adaptive:main.prefs.adaptive,visited:main.visits.map(v=>hash(v).slice(0,16))}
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
   if(p.frames.length%12===0||row.route!==p.frames.at(-2)?.route)console.log('frame',ms(),doc,row.n,row.p.map(v=>+v.toFixed(3)),row.route,row.toast)
   respond()
  }
 })
 page.on('framenavigated',f=>{
  if(f===page.mainFrame()){p.documents++;mark('navigation',{entry:f.url()===entry});responding=false}
 })
}
const openDoc=async first=>{
 doc++;firstFrame=p.frames.length
 const reload=false
 {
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
const status=(name,x)=>mark(name,{p:x.p,level:x.level,n:x.n,foot:foot(x),ok:ok(x)})
const map=async()=>{
 await tap('#map')
 await page.locator('dialog[open] #wayFast[aria-pressed="true"]').waitFor({state:'visible'})
}
const visitTab=async layer=>{
 const selector='button[data-layer="'+layer+'"]'
 await tap(selector)
 await page.locator(selector+'[aria-pressed="true"]').waitFor({state:'visible'})
 const tab=await page.evaluate(()=>{
  const $=s=>document.querySelector(s)
  const rows=[...document.querySelectorAll('#destinations button:not(#ws-land)')]
  return {layers:[...document.querySelectorAll('#layerNav [data-layer]')].map(x=>[x.dataset.layer,x.innerText]),
   mode:$('#wayFast')?.getAttribute('aria-pressed'),title:$('#title')?.innerText,previewOff:$('#ws-land')?.disabled,
   on:[...document.querySelectorAll('#layerNav [data-layer][aria-pressed="true"]')].map(x=>x.dataset.layer),full:$('#chartBase')?.getAttribute('aria-pressed'),
   list:rows.map(x=>[x.id,x.innerText.slice(0,85),!x.disabled&&!x.hidden&&x.getClientRects().length>0]),
   note:$('#ws-travel-note')?.innerText||null,atlas:$('#atlas')?.isConnected}
 })
 mark('tab',{layer,...tab})
 assert(tab.mode==='true'&&tab.on.join()===layer&&tab.layers.length===5&&tab.previewOff&&tab.atlas&&!tab.note)
 return tab
}
const progress=['stars','visits','quests','unlocked','items','enabled']
const retain=(a,b,except=[])=>{
 for(const k of [...progress,'prefs'])if(!except.includes(k))assert.equal(a.info.fields[k],b.info.fields[k],k)
}
const landing=async(name,pred)=>{
 const entered=await awaitFrame(name,v=>!v.dialog&&v.ground&&!v.busy&&pred(v))
 const settled=await awaitFrame(name+'-stable',v=>v.n>=entered.n+18&&pred(v)&&v.ground&&!v.axis&&v.anim==='idle')
 status(name+'-foot',settled)
 assert(ok(settled)&&foot(settled)&&gap(entered.p,settled.p)<.15&&Math.abs(entered.p[1]-settled.p[1])<.16)
 return settled
}

const port='windstars.base.network.constellation-1'
const pier=[207,122.094,-170.55],flowers=[207,122.012,-176.20]
const panel='#wayList details[data-m04-aerie="spire"]'
const decode=(v)=>({n:v.n,p:v.p,route:v.route,toast:v.toast,ok:ok(v),ground:v.ground,act:v.anim})
const standing=x=>foot(x)&&!x.axis&&x.anim==='idle'
const onPier=x=>standing(x)&&gap(x.p,pier)<1.23&&Math.abs(x.p[1]-pier[1])<.40&&x.level.includes('L+2')
const mapGuide=async label=>{
 await map();await tap('#wayNavigate')
 await page.locator('#wayNavigate[aria-pressed="true"]').waitFor({state:'visible'})
 const view=await page.evaluate(()=>{
  const $=sel=>document.querySelector(sel)
  const all=[...document.querySelectorAll('#wayList details')]
  const local=['aerie','brook','roost','windward','cascade']
  const active=local.filter(k=>$('#wayList [data-m04-'+k+']'))
  const q=$('#wayList details[data-m04-aerie="spire"]')
  return {at:$('#world').__p0SealedRead().steps,active,
   title:$('#title')?.innerText,nav:$('#wayNavigate')?.getAttribute('aria-pressed'),
   six:!!$('#wayList details[data-m04-tour="m04-six-walks"]'),menus:all.length,
   open:!!q?.open,caption:q?.querySelector('summary')?.innerText,
   actions:[...(q?.querySelectorAll('button')||[])].map(v=>({text:v.innerText.slice(0,150),visible:!v.hidden&&v.getClientRects().length>0,enabled:!v.disabled})),
   p:$('#world').c03ReadOnly.p}
 })
 mark('guide-'+label,view)
 assert(view.open&&view.nav==='true'&&view.actions.length&&view.actions.every(e=>e.enabled&&e.visible),label+' availability')
 return view
}
const pick=async(label,view)=>{
 assert(view.actions.filter(a=>a.text.includes(label)).length===1,label)
 await tap(panel+' button:has-text("'+label+'")')
 await page.locator('dialog[open]').waitFor({state:'hidden',timeout:68000})
}
const leaveMap=async()=>{
 await tap('#close')
 await page.locator('dialog[open]').waitFor({state:'hidden',timeout:68000})
}
const walk=async(sign,cut,amp,id,name)=>{
 const origin=last(),thumb=origin.stick
 assert(foot(origin)&&ok(origin)&&Math.sign(cut-origin.p[2])===sign)
 mark(name+'-begin',{...decode(origin),sign,cut,amp})
 await press(thumb,id)
 try{
  await send('touchMove',{...point(thumb,id),y:thumb.y+sign*Math.round(thumb.h*amp)})
  const target=await awaitFrame(name+'-release',v=>sign*(v.p[2]-cut)>=0||v.busy||!ok(v)||Math.abs(v.p[0]-pier[0])>1,247000)
  assert(ok(target)&&!target.busy)
 }finally{await end()}
 const up=last().n
 const stopped=await awaitFrame(name+'-stop',v=>v.n>=up+12&&standing(v),96000)
 mark(name+'-steady',decode(stopped))
 assert(ok(stopped)&&sign*(stopped.p[2]-origin.p[2])>0&&stopped.level.includes('L+2'))
 return stopped
}
const enter=async(label)=>{
 await map()
 const tab=await visitTab('L+2')
 assert(tab.list.some(x=>x[0]===port&&x[1].includes('浮光港')&&x[2]))
 await tap('[id="'+port+'"]')
 const dock=await landing(label,v=>v.level.includes('L+2')&&gap(v.p,pier)<.35&&Math.abs(v.p[1]-pier[1])<.30)
 assert(onPier(dock));return dock
}
try{
 const initial=await openDoc(true)
 assert(gap(initial.p,[0,0,115])<.2)
 const start=await store('fresh')
 assert(start.info.counts.visits===0&&start.info.counts.quests===0&&start.info.level==='L0')
 const dock=await enter('spire')
 const base=await store('dock')
 mark('dock-state',{...decode(dock),counts:base.info.counts,visits:base.info.visited,port:hash(port).slice(0,16)})
 const offer=await mapGuide('initial')
 assert(!offer.caption.includes('已收录'))
 await pick('看金隼穿环',offer)
 const began=await awaitFrame('appointed',v=>v.n>offer.at&&foot(v)&&v.route.includes('沿岛心到白花穗旁'),85000)
 assert(onPier(began))
 // 6 fixed steps/frame on the software backend. Release on measured position, leave room to brake.
 let stop=await walk(-1,-175.59,.294,31,'approach')
 if(gap(stop.p,flowers)>.95&&Math.abs(stop.p[0]-207)<.35&&Math.abs(stop.p[2]+176.2)<2.6){
  const sign=Math.sign(flowers[2]-stop.p[2])
  stop=await walk(sign,flowers[2]-sign*.36,.165,32,'approach-trim')
 }
 assert(gap(stop.p,flowers)<1.02,'observation zone')
 const quiz=await awaitFrame('watched',v=>standing(v)&&v.route.includes('金隼飞向哪里'),348000)
 mark('observed',decode(quiz))
 assert(ok(quiz)&&gap(quiz.p,flowers)<1.02)
 const prompt=await mapGuide('question')
 assert(prompt.caption.includes('金隼飞向哪边')&&prompt.actions.some(a=>a.text.includes('转向岛上的亭子')))
 await pick('转向外侧云海',prompt)
 const back=await awaitFrame('toward-pier',v=>v.n>prompt.at&&foot(v)&&v.route.includes('原路回浮光港'),82000)
 mark('answered',decode(back))
 let returned=await walk(1,-171.28,.266,33,'home')
 if(gap(returned.p,pier)>=.86&&returned.p[2]<-171.40&&returned.p[2]>-173.1){
  returned=await walk(1,-170.97,.154,34,'home-trim')
 }
 mark('at-home',{...decode(returned),gap:gap(returned.p,pier)})
 assert(onPier(returned)&&gap(returned.p,pier)<.88,'pier threshold')
 const stamp=await mapGuide('returned')
 assert(stamp.caption.includes('已收录 · 云环逐隼'),'missing stamp')
 const won=await store('stamped')
 await pick('重访云环',stamp)
 const again=await awaitFrame('revisit-on',v=>v.n>stamp.at&&foot(v)&&v.route.includes('沿岛心到白花穗旁'),73000)
 mark('again',decode(again))
 const active=await mapGuide('revisit')
 await pick('结束观隼指引',active)
 const exit=await awaitFrame('revisit-off',v=>v.n>active.at&&standing(v)&&!v.route.includes('沿岛心到白花穗旁'),82000)
 assert(onPier(exit))
 const kept=await mapGuide('kept')
 assert(kept.caption.includes('已收录 · 云环逐隼')&&kept.actions.some(a=>a.text.includes('重访云环')))
 await leaveMap()
 await awaitFrame('after-exit',v=>v.n>kept.at&&standing(v))
 const after=await store('after')
 mark('first-session-complete',{from:dock.n,returned:returned.n,exit:exit.n,visits:after.info.visited,scope:'original controls and trusted touch, one in-session stamp and one revisit cancelled'})
 try{retain(base,won);retain(base,after);mark('unchanged-progress',{fields:progress})}
 catch(e){mark('review-progress',{reason:safe(e)})}
 await shut()
 const reboot=await openDoc(false)
 const recovered=await store('restarted')
 mark('restored',{...decode(reboot),pier:onPier(reboot),visits:recovered.info.visited})
 if(!onPier(reboot)){
  mark('restart-needs-travel',{reason:'Not on pier. Select the same port again only to check new session labels.'})
  await enter('reenter')
 }
 const clean=await mapGuide('new-session')
 assert(!clean.caption.includes('已收录')&&clean.actions.some(a=>a.text.includes('看金隼穿环')),'unexpected retained stamp')
 await leaveMap()
 await awaitFrame('new-session-close',v=>v.n>clean.at&&standing(v))
 const final=await store('end')
 retain(base,won);retain(base,after);retain(after,recovered);retain(after,final)
 assert(base.info.counts.visits===1&&after.info.level==='L+2')
 assert(p.touch.every(x=>x.trusted)&&p.frames.every(ok))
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
