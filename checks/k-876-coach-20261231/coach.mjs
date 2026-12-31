// Production openWorld, one new offline test profile. Trusted touch only after startup.
// Passive page observations, read-only storage hashes. No user directory or legacy import.
import {setTimeout as poll} from 'node:timers/promises'
import walk from './walk.mjs'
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
const p={scope:'CloudBrook offline entry, Linux Chromium touch emulation, fixed high, one empty profile, Silver Ridge coach and seated reload',
 source:meta.source,web:expected,boot:hash(fs.readFileSync(boot)),driver:hash(fs.readFileSync(new URL(import.meta.url))),
 viewport:test.viewport,events:[],touch:[],frames:[],changes:[],stores:[],errors:[],runs:[],documents:0,outcome:'OPEN'}
let ctx,page,opened,doc=0,bootId=0,responding=false,firstFrame=0
const write=()=>{
 const f=path.join(dir,'receipt.json')
 fs.writeFileSync(f+'.part',JSON.stringify(p)+'\n')
 fs.renameSync(f+'.part',f)
}
const mark=(name,data={})=>{p.events.push({name,ms:ms(),doc,...data});write();console.log(name,ms(),JSON.stringify(data).slice(0,162))}
const safe=e=>String(e?.message||e).split('\n')[0].replace(/(?:file:|https?:|[/]workspace[/]|[/]home[/])\S+/g,'[local]').slice(0,170)

const pick='button[data-layer="L+1"]'
async function tap(selector){
 const el=page.locator(selector)
 await el.waitFor({state:'visible',timeout:110000})
 const hit=()=>el.evaluate(n=>{
  let r=n.getBoundingClientRect()
  for(const fy of [.5,.28,.74,.1,.9])for(const fx of [.5,.32,.67]){
   const x=Math.round(r.left+r.width*fx),y=Math.round(r.top+r.height*fy)
   if(n.contains(document.elementFromPoint(x,y)))return {x,y,text:n.innerText.slice(0,98),enabled:!n.disabled}
  }
 })
 let spot=await hit()
 if(!spot){await el.scrollIntoViewIfNeeded({timeout:18000});spot=await hit()}
 assert(spot?.enabled,selector+' not hittable')
 await page.touchscreen.tap(spot.x,spot.y)
 mark('tap',{n:seen()?.n,selector,...spot})
}
// Passive observations. This does not replace the app's frame, clock or input handlers.
function observe(){
 const $=s=>document.querySelector(s),c=$('#world'),d=c.dataset
 const datum=k=>JSON.parse(d[k]||'null')
 const keyFor=t=>{
  const e=t.closest?.('button,#stick,input,summary')||t.closest?.('canvas')||t
  return e.dataset?.yard?'yard/'+e.dataset.yard:e.dataset?.m02?'rail/'+e.dataset.m02:e.dataset?.layer||e.id||e.closest?.('[data-m04-cascade]')?.dataset.m04Cascade||(e.closest?.('[data-m04-tour]')?'tour':e.tagName)
 }
 const spot=e=>{
  if(!e||e.hidden||!e.getClientRects().length)return null
  const r=e.getBoundingClientRect(),x=Math.round(r.x+.5*r.width),y=Math.round(r.y+.5*r.height)
  return {x,y,w:r.width,h:r.height,hit:e.contains(document.elementFromPoint(x,y)),disabled:!!e.disabled}
 }
 const hits=e=>{const q=spot(e)
  if(!q)return '-'
  const s=getComputedStyle(e)
  return s.visibility==='visible'&&s.pointerEvents!=='none'&&q.hit?'hit':'box'
 }
 const sample=()=>{
  const a=c.__p0SealedRead(),s=c.__p0SolverRead(),g=c.__p0Guard53(),h=c.c03ReadOnly
  const port=datum('m02TideShaft')
  const sealed=port?.noPublicRouting===true&&port?.closedPort==='m02.ridge-link.run.end'&&port?.externalCap?.id==='m02.ridge-link.saddle.limit'
  const y=datum('m02UnifiedYard'),b=y?.receiver,k=datum('m02Coach'),stock=datum('m02DualTrains'),t=datum('m02TideCall')
  const panel=$('#m02-unified-yard-controls:not([hidden])'),ra=$('#m02-rail-controls:not([hidden])'),stick=$('#stick')
  const show=e=>!!e?.getClientRects().length,buttons=n=>[...n?.querySelectorAll('button')??[]].filter(show)
   .map(e=>[e.dataset.yard||e.dataset.m02||e.dataset.m02Shaft||e.dataset.m02Destination||'',e.disabled?0:1,e.textContent.trim().slice(0,28)])
  const vista=panel?.querySelector('[data-yard="vista"]')
  return {n:a.steps,at:performance.now(),p:h.p,anim:h.anim,act:h.action,charge:h.charge,ground:h.grounded,busy:h.busy,
    sealed,cap:d.m02AvatarCollider==='true',phase:d.m02RidePhase,station:d.m02Station,board:d.m02CanBoard==='true',service:d.m02DualActive,
    dialog:!!$('dialog[open]'),stick:!!spot(stick),axis:stick.firstElementChild.style.transform,hp:parseFloat($('#hp')?.style.width),
    ui:[hits(stick),hits($('#attack')),hits($('#Q')),hits($('#settings'))],
    rideCSS:document.body.classList.contains('m02-riding'),draw:h.renderer,level:$('#en').textContent,guide:$('#route')?.textContent,toast:$('#toast')?.textContent?.slice(0,100),
    yard:buttons(panel),rail:buttons(ra),hint:panel?.querySelector('output')?.textContent,railHint:ra?.querySelector('output')?.textContent,
    vista:show(vista)?vista.getAttribute('aria-pressed'):null,stage:k?.phase,seat:k?.seat.phase,car:stock[2],call:!!t?.calling,block:d.m02Blocker||'',
    coach:k?{queued:k.queued,action:k.action,charge:k.charge,id:k.id,v:k.v,s:k.s,brake:k.brake,total:k.travel.totalM,legs:k.legs,permitted:k.permitted,hold:k.hold,
     blocked:k.blocked,berth:k.berth,same:k.same,foot:k.foot,stand:k.stand,edge:k.edge,sill:k.sill,player:k.player,body:k.body,deck:k.deck,
     floor:k.coachFloor,point:k.point,door:k.door,fixed:k.fixed,lock:k.lock,pass:k.seat,receiver:k.receiver,donor:k.donor,shaft:k.shaft,mine:k.mine,handles:k.handles}:null,
    buffers:a.buffers,unsafe:a.fallback||g.fallbacks||false,guard:[g.owned,g.vehicles,g.lifts],solver:[s.steps,s.restored,s.bypass],
    closed:b?[b.closed,b.bufferEnabled,b.bufferSolid,!b.authority,!y.routeGrant,!b.donorMounted]:k?[k.receiver,!k.donor,!k.shaft]:[],
    high:$('#quality').selectedIndex===2&&!$('#adaptive').checked,screen:[c.width,c.height]}
 }
 for(const kind of ['pointerdown','pointermove','pointerup','pointercancel','gotpointercapture','lostpointercapture','click']){
  document.addEventListener(kind,e=>{
   const t=e.target.closest?.('button,#stick,input,summary')||e.target,h=c.c03ReadOnly
   const under=document.elementFromPoint(e.clientX,e.clientY)
   console.log('WS_touch '+JSON.stringify({kind,key:keyFor(e.target),under:under&&keyFor(under),id:e.pointerId,trusted:e.isTrusted,
    pointer:e.pointerType,primary:e.isPrimary,at:e.timeStamp,received:performance.now(),captured:t.hasPointerCapture?.(e.pointerId),
    off:!!t.disabled,x:e.clientX,y:e.clientY,n:c.__p0SealedRead().steps,phase:d.m02RidePhase,cap:d.m02AvatarCollider==='true',
    busy:h.busy,anim:h.anim,p:h.p,axis:$('#stick').firstElementChild.style.transform,seat:datum('m02Coach')?.seat.phase,vista:document.querySelector('[data-yard="vista"]')?.getAttribute('aria-pressed'),station:d.m02Station}))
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
const ok=x=>x.sealed&&(!x.coach||x.coach.same)&&x.high&&!x.unsafe&&x.closed.length>0&&x.closed.every(Boolean)&&x.buffers.length===2&&x.buffers.every(Boolean)&&x.guard.join(',')==='7784,5,2'&&x.solver.join(',')===[x.n,x.n,0].join(',')
const seen=()=>p.frames.length>firstFrame?p.frames.at(-1):undefined,enabled=(list,k)=>list.some(([name,v])=>name===k&&v===1)
const waitFor=async(fn,limit,label,timeout=211000)=>{
 const n=seen()?.n||0,start=ms()
 for(;;){
  const x=seen()
  if(x){
   if(!ok(x)||x.stage==='hold'||x.hp<100||x.call)throw Error('guard '+label+' '+x.n)
   if(fn(x))return x
   if(x.n-n>=limit)throw Error('step limit '+label)
  }
  if(ms()-start>=timeout||p.errors.length)throw Error('timeout or page issue '+label)
  await poll(45)
 }
}
const advance=k=>{const n=seen().n;return waitFor(v=>v.n>=n+k,k+24,'advance '+k)}
const ywait=(k,n=96)=>waitFor(v=>enabled(v.yard,k),n,k,n>500?1095000:211000)
const act=async k=>{
 await ywait(k)
 await tap('#m02-unified-yard-controls [data-yard="'+k+'"]')
 await advance(6);snap('tap-'+k)
}
const snap=label=>{const r=seen();mark('snapshot',{label,n:r.n,p:r.p,stage:r.stage,seat:r.seat,ground:r.ground,guide:r.guide,rail:r.rail,yard:r.yard,hint:r.hint,vista:r.vista})}
let cdp,seq=10
const next=()=>++seq
const send=(type,touchPoints=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
const end=()=>send('touchEnd')
const point=async selector=>{
 const r=await page.locator(selector).boundingBox()
 assert(r,selector)
 const pt={x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height}
 assert(await page.evaluate(([s,x,y])=>document.querySelector(s).contains(document.elementFromPoint(x,y)),[selector,pt.x,pt.y]),'covered '+selector)
 return pt
}
const ui={seen,waitFor,advance,enabled,mark,send,end,next,hold:()=>{},point,snap}
// Read actual compositor hit targets and effective CSS for a control, including
// its ancestors. No CSS, application state, class or dialog is modified here.
async function survey(label){
 const rec=await page.evaluate(()=>{
  const c=document.getElementById('world'),k=JSON.parse(c.dataset.m02Coach||'null')
  function read(el){
   if(!el)return null
   const b=el.getBoundingClientRect(),style=getComputedStyle(el)
   let visible=!!el.getClientRects().length&&b.width>0&&b.height>0,alpha=1
   for(let node=el;node;node=node.parentElement){
    const st=getComputedStyle(node)
    if(st.visibility!=='visible'||st.display==='none')visible=false
    alpha*=Number(st.opacity)
   }
   const x=Math.round(b.x+b.width/2),y=Math.round(b.y+b.height/2)
   const at=(x,y)=>document.elementFromPoint(x,y)
   const hit=at(x,y),under=hit?.closest('button,#stick,canvas')||hit
   let samples=0
   if(visible)for(const i of [.26,.5,.74])for(const j of [.26,.5,.74]){
    if(el.contains(at(b.x+b.width*i,b.y+b.height*j)))samples++
   }
   return {box:[b.x,b.y,b.width,b.height],x,y,visible:visible&&alpha>0,alpha,
     display:style.display,visibility:style.visibility,events:style.pointerEvents,
     hit:visible&&!!hit&&el.contains(hit),samples,disabled:!!el.disabled,
     under:under?.dataset?.yard||under?.id||under?.tagName}
  }
  const ids=['stick','attack','dodge','Q','E','R','F','run','jump','context','settings','map','close']
  const props=Object.fromEntries(ids.map(id=>[id,read(document.getElementById(id))]))
  const panel=document.querySelector('#m02-unified-yard-controls')
  const buttons=Object.fromEntries([...panel?.querySelectorAll('[data-yard]')||[]].filter(e=>e.getClientRects().length).map(e=>[e.dataset.yard,read(e)]))
  const open=!!document.querySelector('dialog[open]')
  return {n:c.__p0SealedRead().steps,seat:k?.seat.phase,busy:c.c03ReadOnly.busy,cap:c.dataset.m02AvatarCollider==='true',
   p:c.c03ReadOnly.p,props,buttons,open,title:open?document.getElementById('title').textContent:'',
   mine:document.body.classList.contains('m02-riding'),panel:read(panel),axis:document.querySelector('#stick>div').style.transform}
 })
 p.events.push({doc,name:'layout',ms:ms(),label,...rec})
 mark('survey',{label,n:rec.n,seat:rec.seat,targets:Object.keys(rec.props).filter(id=>rec.props[id]?.hit),buttons:Object.keys(rec.buttons),title:rec.title})
 return rec
}
async function gear(label,rec){
 if(!rec.props.settings?.hit){
  mark('gear-covered',{label,n:rec.n,under:rec.props.settings?.under})
  throw Error('gear obstructed '+label)
 }
 await tap('#settings')
 await page.locator('dialog[open] #close').waitFor({state:'visible'})
 const open=await survey(label+'-open')
 assert(open.open&&open.title==='世界设置')
 await tap('#close')
 await page.locator('dialog[open]').waitFor({state:'hidden'})
 await advance(12)
 const r=await survey(label+'-closed')
 mark('gear-return',{label,n:r.n,drift:Math.hypot(...r.p.map((v,i)=>v-rec.p[i])),seat:r.seat,cap:r.cap,busy:r.busy})
}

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
 const raw=await page.evaluate(allowed=>{
   const storeKeys=Object.keys(localStorage).sort()
   const entries=storeKeys.map(k=>[k,allowed.includes(k)?localStorage.getItem(k):null])
   return {entries,session:sessionStorage.length,n:document.querySelector('#world').__p0SealedRead().steps,hud:Number(document.querySelector('#count').textContent)}
 },[slot,mirror])
 const tab=Object.fromEntries(raw.entries.map(([k,v])=>[keyClass(k),{key:hash(k),...digest(v)}]))
 const d=safeInfo(raw.entries.find(([k])=>k===slot)?.[1])
 const record={doc,name,n:raw.n,count:raw.entries.length,session:raw.session,keys:tab,info:d,hud:raw.hud}
 p.stores.push(record)
 mark('storage-'+name,{n:record.n,count:record.count,level:d?.level,flow:d?.flow,keyTypes:Object.keys(tab),hud:raw.hud,stars:d?.counts.stars,slot:tab.slot?.sha256})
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
   if(p.frames.length%24===0)console.log('sample',ms(),doc,row.n,row.stage,row.seat,row.coach?.total,row.coach?.v,row.p.map(x=>+x.toFixed(3)))
  }
 })
 page.on('framenavigated',f=>{
  if(f===page.mainFrame()){p.documents++;mark('navigation',{entry:f.url()===entry});responding=false}
 })
}
const openDoc=async first=>{
 doc++;firstFrame=p.frames.length
 if(!first){
  mark('reload-request',{fromSeat:p.frames.at(-1).seat,speed:p.frames.at(-1).coach?.v})
  responding=false
  const r=await page.reload({waitUntil:'domcontentloaded',timeout:172000})
  assert(r?.ok()&&page.url()===entry)
  await page.waitForFunction(()=>document.body?.dataset.ready==='1'||document.querySelector('#loading')?.textContent?.includes('失败'),null,{timeout:244000})
  assert.equal(await page.locator('#loading').count(),0)
 }else{
  bootId++
  mark('open-request',{bootId,empty:!fs.existsSync(path.join(dir,'Profile','Default'))})
  opened=await openWorld({high:true,test})
  ctx=opened.ctx;page=opened.page
  p.documents++
  assert(opened.fresh===first&&page.url()===entry)
  page.setDefaultTimeout(112000)
  monitorPage()
  const v=ctx.browser()?.version()
  p.runs.push({bootId,version:v,fresh:opened.fresh,files:opened.seen.size,openedAt:ms()})
  cdp=await ctx.newCDPSession(page)
  await cdp.send('DOMStorage.enable')
  for(const kind of ['domStorageItemUpdated','domStorageItemAdded','domStorageItemRemoved','domStorageItemsCleared']){
   cdp.on('DOMStorage.'+kind,z=>{
    if(z.storageId.securityOrigin&&z.storageId.securityOrigin!==new URL(entry).origin)return
    const key=z.key??''
    p.changes.push({doc,ms:ms(),n:seen()?.n||null,kind,local:z.storageId.isLocalStorage,key:hash(key),role:keyClass(key),
     before:[slot,mirror].includes(key)?digest(z.oldValue??null):null,after:[slot,mirror].includes(key)?digest(z.newValue??null):null})
    write()
   })
  }
 }
 responding=true
 const info=await page.evaluate(observe)
 mark('ready',{bootId,...info,entry:page.url()===entry,documents:p.documents})
 assert(info.ready==='1'&&info.coarse&&info.multi>=1&&info.q===2&&!info.adaptive&&p.documents===doc&&page.url()===entry)
 const settled=await waitFor(v=>v.n>=24&&v.ground&&!v.dialog&&!v.busy&&v.anim==='idle',180,'settled')
 assert(ok(settled)&&settled.stick&&settled.cap)
 snap('settled')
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

const distance=(p,q)=>Math.hypot(...p.map((x,i)=>x-q[i]))
const controls=['stick','run','jump','attack','dodge','Q','E','R','F']
const steady=()=>seen().seat==='seated'&&seen().busy&&!seen().cap&&seen().coach.v===0&&seen().coach.brake==='brake'
const secure=rec=>controls.every(k=>!rec.props[k]?.visible&&!rec.props[k]?.hit&&!rec.props[k]?.samples)
const boarded=async label=>{
 const x=await survey(label)
 assert(steady()&&secure(x))
 return x
}
try{
 const meadow=await openDoc(true)
 assert(Math.hypot(meadow.p[0],meadow.p[2]-115)<.14)
 const fresh=await store('fresh')
 assert(fresh.info.level==='L0'&&fresh.info.counts.stars===0&&fresh.info.counts.visits===0&&fresh.info.counts.quests===0)

 await tap('#map')
 await page.locator('#wayFast[aria-pressed="true"]').waitFor({state:'visible'})
 await tap(pick)
 await page.locator(pick+'[aria-pressed="true"]').waitFor({state:'visible'})
 const layer=await page.evaluate(()=>({layers:document.querySelectorAll('#layerNav [data-layer]').length,
   blank:document.querySelector('#ws-land').disabled,base:document.getElementById('chartBase')?.getAttribute('aria-pressed')}))
 mark('layer',layer);assert(layer.layers===5&&layer.blank)
 if(layer.base!=='true')await tap('#chartBase')
 const rect=await page.locator('#atlas').boundingBox()
 const target=[-61.76425,-202.82183],startZoom=1.38,zoom=startZoom*1.5**3
 const startX=rect.x+rect.width*.36,startY=rect.y+rect.height*.24
 const px=(t,o,size,origin)=>(o-t)*startZoom*size/510+(Math.round(origin+size/2)-origin-size/2)*startZoom/zoom
 const deltaX=px(target[0],58,rect.width,rect.x),deltaY=px(target[1],-93,rect.height,rect.y)
 const pt={x:startX,y:startY,id:next()}
 const onAtlas=async (x,y)=>page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==='atlas',[x,y])
 assert(await onAtlas(pt.x,pt.y)&&await onAtlas(pt.x+deltaX,pt.y+deltaY))
 const before=p.touch.length
 await send('touchStart',[pt])
 await send('touchMove',[{...pt,x:pt.x+deltaX,y:pt.y+deltaY}])
 await end()
 for(let i=0;i<3;i++)await tap('#chartIn')
 const edges=p.touch.slice(before).filter(v=>v.key==='atlas'),down=edges.find(x=>x.kind==='pointerdown'),up=edges.find(x=>x.kind==='pointerup')
 assert(down&&up&&down.trusted&&up.trusted)
 const ox=58-(up.x-down.x)*510/rect.width/startZoom,oz=-93-(up.y-down.y)*510/rect.height/startZoom
 const atlas=await page.locator('#atlas').boundingBox()
 const x=Math.round(atlas.x+atlas.width*(.5+(target[0]-ox)*zoom/510))
 const y=Math.round(atlas.y+atlas.height*(.5+(target[1]-oz)*zoom/510))
 assert(await onAtlas(x,y))
 await page.touchscreen.tap(x,y)
 await page.locator('#ws-land:enabled').waitFor({state:'visible',timeout:97000})
 const preview=await page.locator('#ws-land').innerText()
 mark('pick',{rect,atlas,ox,oz,zoom,x,y,preview})
 const pos=preview.match(/传送至 L\+1 · X ([-.\d]+) \/ Z ([-.\d]+)/)
 assert(pos&&Math.hypot(+pos[1]-target[0],+pos[2]-target[1])<.44,preview)
 await tap('#ws-land')
 const foot=await waitFor(r=>!r.dialog&&!r.busy&&r.ground&&r.stick&&r.cap&&Math.hypot(r.p[0]-target[0],r.p[2]-target[1])<.55,142,'yard landing')
 await advance(12);snap('platform');await store('platform')
 await ywait('passenger')
 await survey('platform')
 await act('passenger')
 await ywait('deploy',1300);snap('arrived');await store('arrived')
 await act('deploy')
 await advance(12);snap('bridge-out')
 const {edge,sill}=seen().coach
 await walk(ui,[['boarding-plate',(edge[0]+sill[0])/2,(edge[2]+sill[2])/2,.09,'steady']])
 await advance(12)
 await gear('plate',await survey('plate'));await store('plate')
 await walk(ui,[['cross-plate','aisle',null,.13,'steady',640],['aisle-seat','stand',null,.115,'seat']])
 await ywait('sit');snap('seat-offer')
 const beforeSeat=await survey('aisle')
 await gear('aisle',beforeSeat);await store('aisle')
 await act('sit');await ywait('depart',144)
 await advance(18);snap('seated')
 const chair=await boarded('seated')
 await gear('seated',chair)
 await store('seat')
 await act('vista');await advance(12);await survey('outside')
 if(seen().vista==='true'){await act('vista');await advance(12);await survey('inside')}
 assert(steady())
 const walkBothWays=ms()<876000
 const standOnce=ms()<1300000
 mark('time-choice',{walkBothWays,standOnce,n:seen().n})
 if(standOnce){
  await act('stand');await ywait('retract',162)
  await advance(12)
  const upright=await survey('stand')
  assert(upright.props.stick.hit&&upright.cap&&!upright.busy)
  if(walkBothWays){
   await walk(ui,[['exit-aisle','aisle',null,.14,'steady',640],['walk-off','foot',null,.18,'steady',640]])
   await advance(12)
   const away=await survey('off-board')
   assert(!seen().busy&&seen().ground&&seen().cap&&seen().coach.deck&&away.props.stick.hit)
   await act('retract');await advance(12)
   await survey('safe-platform')
   await store('off-board')
   assert(!seen().coach.door&&enabled(seen().yard,'deploy'))
   mark('stepped-off',{n:seen().n,p:seen().p})
   if(ms()<1250000){
    await act('deploy');await advance(12)
    await walk(ui,[['return-aisle','aisle',null,.105,'steady',640],['return-seat','stand',null,.12,'seat',520]])
   }else{mark('deferred-reload',{n:seen().n})}
  }
  if(!walkBothWays||seen().coach.door){
   await ywait('sit');await act('sit');await ywait('depart',144);await advance(12)
   await boarded('back-at-window')
  }
 }
 if(steady()){
  const cabin=await store('before-reload')
  const platform=seen().coach.foot
  const previous=seen().p
  mark('refresh-stationary',{n:seen().n,platform,previous,seat:seen().seat,speed:seen().coach.v})
  const ground=await openDoc(false)
  const reopened=await store('restored')
  const nearest=distance(ground.p,platform)
  const fromSeat=distance(ground.p,previous)
  mark('restored',{n:ground.n,position:ground.p,nearest,fromSeat,layer:reopened.info.level,changed:Object.keys(cabin.info.fields).filter(x=>cabin.info.fields[x]!==reopened.info.fields[x])})
  await advance(12);await survey('after-reload')
  assert(reopened.info.level==='L+1'&&ground.ground&&!ground.busy&&ground.cap&&nearest<.36&&fromSeat>1)
  await ywait('passenger',132)
  snap('passenger-available')
 }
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
