// One fresh, local touch context, launching the unmodified compiled Web entry.
// The launcher exports the URL, validated files and manifest. Only the host
// supplies the mobile viewport and touch device. No bridge, saves or app hooks.
import fs from 'node:fs'
import {setTimeout as poll} from 'node:timers/promises'
import walk from './stick.mjs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
const [work,browser]=process.argv.slice(2).map(x=>path.resolve(x))
const at=x=>path.join(work,'app',x)
const hash=b=>createHash('sha256').update(b).digest('hex')
const meta=JSON.parse(fs.readFileSync(path.join(work,'host.json')))
const {entry,expected,validate,openWorld}=await import(pathToFileURL(at('play.mjs')))
const files=validate(), manifest=new Map(files.map(f=>['/'+f.name,f]))
assert(expected===meta.manifest&&files.length===101&&hash(fs.readFileSync(at('play.mjs')))===meta.privateLauncher)
const dir=path.join(work,'touch'),profile=path.join(dir,'Profile')
fs.mkdirSync(dir)
const started=Date.now(),ms=()=>Date.now()-started
const p={scope:'One new Web profile, Chromium mobile emulation, bundled Playwright, locally served verified production index. SwiftShader only. No Android, native bridge, screenshots, imported saves or renderer measurement.',
 version:3,source:'3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024',manifest:expected,launcher:meta.privateLauncher,viewport:[800,400],fresh:!fs.existsSync(profile),
 documents:0,asked:[],events:[],touch:[],layouts:[],errors:[],missing:[],complete:false}
const dataPath=path.join(dir,'frames.jsonl'),controlPath=path.join(work,'orders.jsonl')
const rows=[]
const append=x=>{fs.appendFileSync(dataPath,JSON.stringify(x)+'\n');rows.push(x)}
const write=()=>{fs.writeFileSync(path.join(dir,'temporary.json'),JSON.stringify(p)+'\n');fs.renameSync(path.join(dir,'temporary.json'),path.join(dir,'receipt.json'))}
const mark=(name,data={})=>{p.events.push({name,ms:ms(),...data});write();console.log(name,ms(),JSON.stringify(data).slice(0,174))}
const safe=e=>String(e?.message||e).split('\n')[0].replace(/(?:file:|https?:|\/workspace\/|\/home\/)\S+/g,'[local]').slice(0,168)
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp','.ktx2':'image/ktx2','.txt':'text/plain; charset=utf-8','.wasm':'application/wasm'}
let ctx,page
const trouble=e=>{p.errors.push(safe(e));write()}
const pick='button[data-layer="L+1"]'
async function tap(selector){
 const el=page.locator(selector)
 await el.waitFor({state:'visible',timeout:43000})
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
  return e.dataset?.yard?'yard/'+e.dataset.yard:e.dataset?.m02?'rail/'+e.dataset.m02:e.dataset?.m02Shaft?'switch/'+e.dataset.m02Shaft:e.dataset?.m02Destination?'station/'+e.dataset.m02Destination:e.dataset?.layer||e.id||e.closest?.('[data-m04-cascade]')?.dataset.m04Cascade||(e.closest?.('[data-m04-tour]')?'tour':e.tagName)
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
  const lift=datum('m02LiftRide'),turnout=datum('m02TideSwitch'),off=datum('m02ShaftDismount')
  const panel=$('#m02-unified-yard-controls:not([hidden])'),ra=$('#m02-rail-controls:not([hidden])'),stick=$('#stick')
  const show=e=>!!e?.getClientRects().length,buttons=n=>[...n?.querySelectorAll('button')??[]].filter(show)
   .map(e=>[e.dataset.yard||e.dataset.m02||e.dataset.m02Shaft||e.dataset.m02Destination||'',e.disabled?0:1,e.textContent.trim().slice(0,28)])
  const vista=panel?.querySelector('[data-yard="vista"]')
  return {n:a.steps,at:performance.now(),p:h.p,anim:h.anim,act:h.action,charge:h.charge,ground:h.grounded,busy:h.busy,
    sealed,cap:d.m02AvatarCollider==='true',phase:d.m02RidePhase,station:d.m02Station,board:d.m02CanBoard==='true',service:d.m02DualActive,
    dialog:!!$('dialog[open]'),stick:!!spot(stick),axis:stick.firstElementChild.style.transform,hp:parseFloat($('#hp')?.style.width),
    ui:[hits(stick),hits($('#attack')),hits($('#Q')),hits($('#settings'))],
    rideCSS:document.body.classList.contains('m02-riding'),draw:h.renderer,guide:$('#route')?.textContent,toast:$('#toast')?.textContent?.slice(0,100),
    yard:buttons(panel),rail:buttons(ra),lift,turnout,tide:t,stopMode:d.m02StopMode,target:d.m02Target,
    stationRev:Number(d.m02RideRevision),dismount:off&&[off.id,off.capsuleEnabled],limit:port&&[port.signal,port.deck,port.home,port.rise,port.stop],hint:panel?.querySelector('output')?.textContent,railHint:ra?.querySelector('output')?.textContent,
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
const seen=()=>rows.at(-1),enabled=(list,k)=>list.some(([name,v])=>name===k&&v===1)
const waitFor=async(fn,limit,label,timeout=168000)=>{
 const n=seen()?.n||0,start=ms()
 for(;;){
  const x=seen()
  if(x){
   if(!ok(x)||x.stage==='hold'||x.hp<100||x.tide?.fault||x.lift?.phase==='fault')throw Error('guard '+label+' '+x.n)
   if(fn(x))return x
   if(x.n-n>=limit)throw Error('step limit '+label)
  }
  if(ms()-start>=timeout||p.errors.length)throw Error('timeout or page issue '+label)
  await poll(45)
 }
}
const advance=k=>{const n=seen().n;return waitFor(v=>v.n>=n+k,k+24,'advance '+k)}
const ywait=(k,n=96)=>waitFor(v=>enabled(v.yard,k),n,k,n>500?3200000:200000)
const act=async k=>{
 await ywait(k,k==='deploy'?1400:180)
 await tap('#m02-unified-yard-controls [data-yard="'+k+'"]')
 await advance(6);snap('tap-'+k)
}
const snap=label=>{const r=seen();mark('snapshot',{label,n:r.n,car:r.car,calls:r.tide?.calling,lift:r.lift?.phase,station:r.station,ride:r.phase,p:r.p,stage:r.stage,seat:r.seat,ground:r.ground,guide:r.guide,rail:r.rail,yard:r.yard,hint:r.hint,vista:r.vista})}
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
const railSelector=k=>{
 assert(/^[a-z0-9.-]+$/.test(k))
 const attr=['main','west'].includes(k)?'shaft':k.startsWith('m02.')?'destination':''
 return '#m02-rail-controls [data-m02'+(attr?'-'+attr:'')+'="'+k+'"]'
}
const railReady=(r,k)=>enabled(r.rail,k)
const hot=(r,k)=>r.rail.find(e=>e[0]===k)?.[1]===1
const high='m02.silver-ridge.a',low='m02.tide-ledge.b'
const checks={
 sit:r=>r.seat==='seated'&&enabled(r.yard,'depart')&&r.coach.door,
 east:r=>r.seat==='seated'&&r.stage==='east'&&r.coach.v===0&&r.coach.lock&&enabled(r.yard,'return'),
 west:r=>r.seat==='seated'&&r.stage==='docked'&&r.coach.legs===2&&r.coach.door&&!r.coach.lock&&enabled(r.yard,'stand'),
 stand:r=>r.seat==='walk'&&r.cap&&r.ground&&!r.busy&&r.stick&&enabled(r.yard,'retract'),
 off:r=>r.ground&&r.cap&&r.coach.deck&&!r.coach.door&&!r.busy&&r.stick,
 guided:r=>!r.dialog&&!r.busy&&r.ground&&r.cap,
 ready:r=>r.ground&&r.cap&&!r.busy&&!r.dialog&&r.stick&&!r.axis&&railReady(r,'call')&&!r.yard.length,
 arrived:r=>r.phase==='walk'&&!r.busy&&r.cap&&r.ground&&r.board&&r.station===high&&r.car[2]===0&&!r.call&&railReady(r,'board'),
 ride:r=>r.phase==='ride'&&r.busy&&!r.cap&&!r.stick&&railReady(r,'back')&&railReady(r,'forward')&&r.car[2]===0,
 deck:r=>r.car[2]===0&&r.lift?.ready&&r.lift?.phase==='dock'&&r.lift?.permit&&railReady(r,'lift'),
 signal:r=>r.car[2]===0&&Math.abs(r.car[1]-r.limit[0])<.05&&railReady(r,'main'),
 main:r=>r.turnout?.real.locked==='main'&&r.turnout?.selected==='main'&&!r.turnout?.real.moving&&!r.turnout?.pending,
 points:r=>r.turnout?.real.locked==='west'&&r.turnout?.selected==='west'&&!r.turnout?.real.moving&&!r.turnout?.pending,
 reverse:r=>r.phase==='ride'&&r.car[2]===0&&r.tide?.arm==='brake'&&r.car[1]<2.1&&r.station===low,
 upper:r=>r.phase==='ride'&&r.car[2]===0&&r.tide?.arm==='brake'&&r.station===high,
 ashore:r=>r.phase==='walk'&&!r.busy&&r.ground&&r.cap&&r.stick&&!r.rideCSS&&r.board,
 idle:r=>r.phase==='walk'&&!r.busy&&r.ground&&r.cap&&r.stick&&!r.rideCSS&&!r.axis&&r.anim==='idle',
 released:r=>r.lift?.phase==='dock'&&r.lift?.permit&&r.lift?.side==='low'&&r.lift?.gate[0]&&r.lift?.pins[0],
 raised:r=>r.lift?.phase==='dock'&&r.lift?.permit&&r.lift?.side==='high'&&r.lift?.gate[1]&&r.lift?.pins[1],
 journal:r=>r.guide?.includes('已收录'),dismissed:r=>!r.guide?.includes('已收录'),
 young:r=>r.guide?.includes('顺着菌群找双檐'),water:r=>r.guide?.includes('沿干路回岔口')
}
async function until(k,n=250,ms=0){
 assert(checks[k]&&n<=14500)
 return waitFor(checks[k],n,k,ms||Math.max(208000,1100*n))
}
async function rail(k){
 const target=railSelector(k)
 assert(railReady(seen(),k),k+' disabled')
 await tap(target)
 await advance(6);snap('rail-'+k)
}
async function drive(k,goal,limit){
 assert(k==='back'||k==='forward')
 assert(checks.ride(seen())&&checks[goal]&&!checks[goal](seen()))
 const spot=await point(railSelector(k))
 const id=next(),begin=seen()
 mark('press',{k,goal,n:begin.n,spot})
 try{
  await send('touchStart',[{id,x:spot.x,y:spot.y}])
  await until(goal,limit)
 }finally{await end()}
 mark('release',{k,goal,n:seen().n,car:seen().car})
 await advance(12);snap('drive-'+goal)
 assert(checks[goal](seen()),'not stopped '+goal)
}
async function progress(){
 return page.evaluate(async()=>{
  const ks=Object.keys(localStorage),id=ks.find(k=>k.startsWith('windstars.mirror-perf.127k.')&&k.endsWith('.windstars.save.2'))
  const raw=id&&localStorage.getItem(id)
  if(!raw)return {slot:false}
  const v=JSON.parse(raw)
  const hash=async body=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(body)))).map(v=>v.toString(16).padStart(2,'0')).join('')
  const fields=['stars','visits','quests','unlocked','enabled','prefs','position']
  const hashes=Object.fromEntries(await Promise.all(fields.map(async key=>[key,await hash(JSON.stringify(v[key]??null))])))
  return {slot:true,quality:v.prefs?.quality,adaptive:v.prefs?.adaptive,hasLocation:!!v.position,hashes,counts:fields.slice(0,5).map(k=>v[k]?.length??null),
          otherSlotCount:ks.filter(k=>!k.startsWith('windstars.mirror-perf.127k.')&&k.includes('windstars.save')).length}
 })
}
const menus={map:'#map',nav:'#wayNavigate',east:'details[data-m04-tour="m04-six-walks"] button:has-text("松岭南站")',
 dew:'details[data-m04-cascade="dew"] button',settings:'#settings',close:'#close'}
async function perform([op,k,n,more]){
 if(op==='note'){snap(k);return}
 if(op==='yard'){await act(k);return}
 if(op==='settle'){await until(k,n);snap(k);return}
 if(op==='advance'){await advance(k);return}
 if(op==='walk'){await walk(ui,k);return}
 if(op==='rail'){await rail(k);return}
 if(op==='drive'){await drive(k,n,more);return}
 if(op==='menu'){assert(menus[k]);await tap(menus[k]);return}
 if(op==='panel'){
  const view=await page.evaluate(()=>({title:document.querySelector('#title')?.innerText,area:document.querySelector('#wayList [data-m04-cascade]')?.innerText.slice(0,170),layer:document.querySelector('#layerNav [aria-pressed=true]')?.dataset.layer}))
  mark('panel',{n:seen().n,view});return
 }
 if(op==='savecheck'){mark('progress',{n:seen().n,slot:await progress()});return}
 if(op==='milestone'){
  assert(p.documents===1&&ok(seen())&&!p.errors.length&&!p.missing.length&&page.url()===entry)
  mark('milestone',{k,n:seen().n,frames:rows.length,touches:p.touch.length,hash:hash(fs.readFileSync(dataPath))})
  return
 }
 throw Error('unsupported action '+op)
}

try{
 assert(p.fresh)
 mark('start')
 const launch=()=>openWorld({high:true,test:{directory:dir,browser,touch:true,viewport:{width:800,height:400},
   args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking','--disable-dev-shm-usage','--disable-audio-output','--no-first-run']}})
 const rootResponse=await launch()
 ctx=rootResponse.ctx;page=rootResponse.page
 assert(rootResponse.fresh&&rootResponse.errors.length===0&&page.url()===entry&&ctx.pages().length===1)
 const loaded=()=>{p.asked=files.filter(f=>rootResponse.seen.has(f.name)).map(f=>f.sha256)}
 loaded()
 p.documents=await page.evaluate(()=>performance.getEntriesByType('navigation').length)
 mark('document',{production:page.url()===entry,fresh:rootResponse.fresh,openWorld:true,high:true,seen:p.asked.length})
 page.setDefaultTimeout(48000)
 p.browser=ctx.browser()?.version()
 page.on('pageerror',trouble);page.on('crash',()=>trouble('renderer crash'))
 page.on('framenavigated',f=>{if(f===page.mainFrame()){p.documents++;mark('renavigation',{production:f.url()===entry})}})
 page.on('console',msg=>{
   let s=msg.text()
   if(s.startsWith('WS_touch ')){p.touch.push(JSON.parse(s.slice(9)));write()}
   if(s.startsWith('WS_frame ')){append(JSON.parse(s.slice(9)));if(rows.length%36===0){const r=seen();console.log('frame',ms(),r.n,r.stage,r.seat,r.p.map(x=>+x.toFixed(2)),r.guide)}}
   if(msg.type()==='error')trouble(s)
 })
 cdp=await ctx.newCDPSession(page)
 const info=await page.evaluate(observe)
 mark('ready',info)
 assert(info.ready==='1'&&info.coarse&&info.multi>=1&&info.q===2&&!info.adaptive&&p.documents===1&&page.url()===entry)
 const meadow=await waitFor(v=>v.n>=24&&v.ground&&!v.dialog&&!v.busy&&v.anim==='idle',150,'meadow');snap('meadow')
 assert(ok(meadow)&&meadow.stick&&meadow.cap&&Math.hypot(meadow.p[0],meadow.p[2]-115)<.14)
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
 await page.locator('#ws-land:enabled').waitFor({state:'visible',timeout:24000})
 const preview=await page.locator('#ws-land').innerText()
 mark('pick',{rect,atlas,ox,oz,zoom,x,y,preview})
 const pos=preview.match(/传送至 L\+1 · X ([-.\d]+) \/ Z ([-.\d]+)/)
 assert(pos&&Math.hypot(+pos[1]-target[0],+pos[2]-target[1])<.44,preview)
 await tap('#ws-land')
 const foot=await waitFor(r=>!r.dialog&&!r.busy&&r.ground&&r.stick&&r.cap&&Math.hypot(r.p[0]-target[0],r.p[2]-target[1])<.55,142,'yard landing')
 await advance(18);snap('platform')
 await ywait('passenger')
 await advance(12);snap('at-yard')
 mark('progress',{n:seen().n,slot:await progress()})
 let consumed=0,timer=ms()
 for(;;){
  if(ms()-timer>720000||p.errors.length||p.documents!==1)throw Error('line inactive or page error')
  const lines=fs.existsSync(controlPath)?fs.readFileSync(controlPath,'utf8').split('\n').slice(0,-1):[]
  if(lines.length<=consumed){await poll(350);continue}
  const actions=JSON.parse(lines[consumed++]);mark('batch',{index:consumed,n:seen().n,actions})
  if(actions.length===1&&actions[0][0]==='finish')break
  try{
   for(const action of actions)await perform(action)
   loaded()
   assert(p.documents===1&&!p.errors.length&&!p.missing.length&&page.url()===entry&&!rootResponse.errors.length)
   mark('done',{index:consumed,n:seen().n})
  }catch(e){
   mark('pause',{index:consumed,n:seen()?.n,why:safe(e),line:e.stack?.match(/(?:drive|stick)\.mjs:(\d+)/)?.[0]})
   if(p.errors.length||p.documents!==1||!ok(seen())||seen().stage==='hold'||seen().tide?.fault||seen().lift?.phase==='fault')throw e
  }
  timer=ms()
 }
 loaded()
 assert(p.documents===1&&!p.errors.length&&!p.missing.length&&page.url()===entry&&!rootResponse.errors.length)
 p.complete=true;mark('complete',{n:seen().n,documents:p.documents,assetsUsed:p.asked.length,frames:rows.length})
 if(checks.idle(seen())&&!seen().call&&!seen().dialog){
   p.last=await progress();p.lastAt=seen().p;write()
   await ctx.close();ctx=null
   const resume=await launch();ctx=resume.ctx;page=resume.page
   assert(!resume.fresh&&ctx.pages().length===1&&page.url()===entry)
   const wait=await page.waitForFunction(()=>{
     const c=document.querySelector('#world'),h=c.c03ReadOnly
     return h?.grounded&&!h.busy&&h.anim==='idle'&&c.__p0SealedRead().steps>=24&&c.dataset.m02AvatarCollider==='true'
   },null,{timeout:165000})
   const fresh=await page.evaluate(()=>{
     const c=document.querySelector('#world'),a=c.__p0SealedRead(),g=c.__p0Guard53(),s=c.__p0SolverRead(),h=c.c03ReadOnly
     return {n:a.steps,position:h.p,ground:h.grounded,cap:c.dataset.m02AvatarCollider==='true',busy:h.busy,stick:!!document.querySelector('#stick')?.getClientRects().length,armed:c.dataset.m02RidePhase,
      guard:[g.owned,g.vehicles,g.lifts],buffers:a.buffers,solver:[s.steps,s.restored,s.bypass],high:document.querySelector('#quality').selectedIndex===2&&!document.querySelector('#adaptive').checked}
   })
   p.restart={existing:!resume.fresh,highEntry:page.url()===entry,read:fresh,stored:await progress(),errors:resume.errors.length,seen:resume.seen.size}
   mark('restart',{n:fresh.n,p:fresh.position,ground:fresh.ground,high:fresh.high,existing:!resume.fresh})
 }
}catch(e){p.stopLine=e.stack?.match(/(?:drive|stick)\.mjs:(\d+)/)?.[0];p.hold=safe(e)
 if(seen())snap('break')
 console.log('HOLD',p.hold,p.stopLine);process.exitCode=1}
finally{write();if(ctx)await ctx.close()}
