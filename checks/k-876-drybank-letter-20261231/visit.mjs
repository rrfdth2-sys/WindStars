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
const p={scope:'DryBank private ZIP, Play-High openWorld, Linux Chromium touch emulation, fixed high, one empty profile, Hearth letter',
 source:meta.source,web:expected,boot:hash(fs.readFileSync(boot)),driver:hash(fs.readFileSync(new URL(import.meta.url))),
 viewport:test.viewport,notices:[],events:[],touch:[],frames:[],changes:[],stores:[],errors:[],runs:[],documents:0,outcome:'OPEN'}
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
 const ctx=()=>{const b=$('#context'), r=b.getBoundingClientRect()
   return {context:b.textContent,shown:!b.hidden&&r.width>0&&r.height>0&&r.right>0&&r.left<innerWidth&&r.bottom>0&&r.top<innerHeight}}
 const notice=$('#toast')
 // Identical re-read text is not evidence of a fresh interaction. Count actual DOM replacements.
 new MutationObserver(records=>{
   if(records.some(e=>e.type==='childList'))console.log('WS_notice '+JSON.stringify({n:c.__p0SealedRead().steps,
    at:performance.now(),text:notice.textContent,opacity:notice.style.opacity,p:c.c03ReadOnly.p}))
 }).observe(notice,{childList:true})
 const sample=()=>{
  const a=c.__p0SealedRead(),s=c.__p0SolverRead(),g=c.__p0Guard53(),h=c.c03ReadOnly
  const y=datum('m02UnifiedYard'),b=y.receiver
  const panel=$('#m02-rail-controls:not([hidden])'),stick=$('#stick'),keys={}
  for(const e of panel?.querySelectorAll('button[data-m02]')||[]){
   const v=spot(e);if(v)keys[e.dataset.m02]={...v,text:e.innerText.slice(0,32)}
  }
  return {n:a.steps,at:performance.now(),p:h.p,anim:h.anim,act:h.action,charge:h.charge,ground:h.grounded,busy:h.busy,
   cap:d.m02AvatarCollider==='true',phase:d.m02RidePhase,rev:Number(d.m02RideRevision),station:d.m02Station,board:d.m02CanBoard==='true',service:d.m02DualActive,
   level:$('#en').textContent,place:$('#name').textContent,interact:spot($('#F')),...ctx(),dialog:!!$('dialog[open]'),driving:document.body.classList.contains('m02-riding'),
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
    busy:h.busy,anim:h.anim,p:h.p,...ctx(),role:t.getAttribute?.("aria-label"),place:$('#name').textContent,axis:$('#stick').firstElementChild.style.transform,label:t.tagName==='BUTTON'?t.innerText.slice(0,94):null,route:$('#route')?.textContent,toast:$('#toast')?.textContent}))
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
  level:location?.layer,offset:location?.xyz,regionHash:location&&hash(location.region),schema:main.saveSchemaVersion,flow:main.clock.flow,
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
  if(s.startsWith('WS_notice ')){p.notices.push({doc,...JSON.parse(s.slice(10))});write()}
  if(s.startsWith('WS_touch ')){p.touch.push({doc,...JSON.parse(s.slice(9))});write()}
  if(s.startsWith('WS_frame ')){
   const row={doc,...JSON.parse(s.slice(9))};p.frames.push(row)
   if(p.frames.length%4===0)write()
   if(p.frames.length%12===0||row.context!==p.frames.at(-2)?.context)console.log('frame',ms(),doc,row.n,row.p.map(v=>+v.toFixed(3)),row.place,row.context,row.toast)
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
     before:digest(z.oldValue??null),after:digest(z.newValue??null),
     state:key===slot&&z.newValue?safeInfo(z.newValue):undefined})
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

const home='windstars.base.hearth',marker='windstars.base.strata.hearth',quest=home+'.beacon'
const letter='穿过银月林的石门，沿铜轨而下。湖底石幕下有一条通往星泉的水道。'
const seal=(s,got)=>{
 for(const [field,id] of [['quests',quest],['items',quest+'.reward']]){
  assert.equal(s.info.fields[field],hash(JSON.stringify(got?[id]:[])),s.name+' / '+field)
 }
}
const xyz=v=>({n:v.n,p:v.p,ground:v.ground,place:v.place,context:v.context,shown:v.shown,toast:v.toast})
const prompt=(x,k)=>x.shown&&x.context.includes(k)
const quiet=(x,minimum)=>free(x)&&ok(x)&&x.n>=minimum
const rest=async(label,min)=>{
 const sample=await awaitFrame(label,v=>quiet(v,min),67000)
 mark(label+'-ui',xyz(sample))
 return sample
}
const use=async(label,caption,notice,next,frames)=>{
 const a=last()
 assert(free(a)&&ok(a)&&prompt(a,caption),label+' unavailable')
 const from=p.notices.length,idx=p.touch.length
 mark(label+'-press',{...xyz(a),from,idx,button:a.interact})
 await tap('#F')
 const n=last().n
 const sample=await rest(label+'-settled',n+frames)
 const issued=p.notices.slice(from).filter(x=>x.doc===doc&&x.text===notice)
 mark(label+'-result',{...xyz(sample),issued:issued.length})
 assert(prompt(sample,next)&&gap(a.p,sample.p)<.11,label+' ui')
 // Capture geometry and saves even on platforms where a toast re-render is coalesced.
 if(issued.length!==1)mark(label+'-check-notice',{count:issued.length})
 return sample
}
const walk=async(label,axis,cut,px,id,max=320)=>{
 const a=last(), thumb=a.stick,sgn=Math.sign(cut-a.p[axis])
 assert(sgn&&free(a)&&ok(a)&&a.level.includes('L0')&&center(thumb))
 const pt={...point(thumb,id)}
 if(axis===0)pt.x+=sgn*px
 else pt.y+=sgn*px
 mark(label+'-begin',{...xyz(a),axis,px,cut,sgn})
 await press(thumb,id)
 let reached
 try{
  await send('touchMove',pt)
  reached=await awaitFrame(label+'-release',v=>sgn*(v.p[axis]-cut)>=0||v.n-a.n>max||
     v.busy||!ok(v)||v.dialog||v.p[1]<5.7||v.p[1]>10.8||Math.abs(v.p[2-axis]-a.p[2-axis])>1.2,200000)
 }finally{await end()}
 const stop=await rest(label+'-stop',last().n+15)
 mark(label+'-walk',{metres:gap(a.p,stop.p),above:stop.p[1]-a.p[1],cutReached:sgn*(reached.p[axis]-cut)>=0})
 assert(foot(stop)&&ok(stop)&&stop.level.includes('L0')&&sgn*(stop.p[axis]-a.p[axis])>0,label+' movement')
 assert(reached.n-a.n<=max,label+' blocked')
 return stop
}
const loft=x=>x.place.includes('听风楼')&&x.place.includes('二层')&&Math.abs(x.p[1]-10.1)<.2
const nearDesk=x=>loft(x)&&Math.hypot(x.p[0]-58.6,x.p[2]-104.04)<2.35
const toDesk=async(label,id,caption)=>{
 let z=await walk(label,0,60.33,28,id)
 // Approach the same prompt on foot if an early release left it just out of reach.
 if(!prompt(z,caption)&&loft(z)&&z.p[0]<60.7&&z.p[0]>59.8)z=await walk(label+'-closer',0,z.p[0]-.33,19,id+1,130)
 assert(nearDesk(z)&&prompt(z,caption),label+' expected prompt')
 return z
}
try{
 const initial=await openDoc(true)
 assert(gap(initial.p,[0,0,115])<.2)
 const start=await store('fresh')
 seal(start,false)
 assert(start.info.counts.visits===0&&start.info.counts.stars===0&&start.info.level==='L0')
 await map()
 const tab=await visitTab('L0')
 assert(tab.list.some(x=>x[0]===marker&&x[1].includes('听风楼')&&x[2]))
 await tap('[id="'+marker+'"]')
 const door=await landing('timber',v=>v.level.includes('L0')&&gap(v.p,[61,0,114])<.3)
 mark('porch',xyz(door))
 assert(prompt(door,'推开木门'))
 const front=await store('front')
 seal(front,false)
 await use('door','推开木门','右侧木梯通往阁楼','合上木门',42)
 const inside=await walk('threshold',2,110.96,28,31,204)
 assert(inside.p[2]>109.83&&inside.p[2]<111.12&&Math.abs(inside.p[1]-6.5)<.18,'threshold')
 const east=await walk('stair-foot',0,64.20,28,32,198)
 assert(Math.abs(east.p[0]-64.68)<.62&&Math.abs(east.p[1]-6.5)<.20,'alignment')
 const high=await walk('wooden-steps',2,103.34,29,33,405)
 assert(loft(high)&&high.p[2]<103.32&&high.p[2]>102.04&&!prompt(high,'收取旅人的信'),'stair top')
 const before=await store('upstairs');seal(before,false)
 const near=await toDesk('desk',34,'收取旅人的信')
 const offered=await store('offered');seal(offered,false)
 await use('claim','收取旅人的信',letter,'重读旅人的信',18)
 const won=await store('claimed');seal(won,true)
 const away=await walk('leave-desk',0,61.96,25,36,174)
 assert(loft(away)&&!nearDesk(away)&&!prompt(away,'重读旅人的信')&&!prompt(away,'收取旅人的信'),'out-of-range')
 const distant=await store('distant');seal(distant,true)
 const back=await toDesk('back',37,'重读旅人的信')
 const returned=await store('returned');seal(returned,true)
 await use('reread','重读旅人的信',letter,'重读旅人的信',18)
 const beforeClose=await store('before-close');seal(beforeClose,true)
 for(const s of [distant,returned,beforeClose])retain(won,s)
 const endAt=last()
 mark('complete-first',{...xyz(endAt),claimGap:gap(near.p,back.p)})
 await shut()
 const restored=await openDoc(false)
 const restart=await store('restarted');seal(restart,true);retain(won,restart)
 mark('restored',{...xyz(restored),firstGap:gap(endAt.p,restored.p),claimGap:gap(near.p,restored.p)})
 assert(loft(restored)&&nearDesk(restored)&&prompt(restored,'重读旅人的信'),'restored prompt')
 await use('reopened-read','重读旅人的信',letter,'重读旅人的信',18)
 const final=await store('final');seal(final,true);retain(won,final)
 assert(p.touch.every(t=>t.trusted&&t.pointer==='touch')&&p.frames.every(ok))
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
