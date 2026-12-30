// One fresh, local touch context, launching the unmodified compiled Web entry.
// The launcher exports the URL, validated files and manifest. Only the host
// supplies the mobile viewport and touch device. No bridge, saves or app hooks.
import fs from 'node:fs'
import {setTimeout as poll} from 'node:timers/promises'
import walk from './walk.mjs'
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
 documents:0,asked:[],events:[],touch:[],layouts:[],errors:[],missing:[],complete:false}
const dataPath=path.join(dir,'frames.jsonl')
const rows=[]
const append=x=>{fs.appendFileSync(dataPath,JSON.stringify(x)+'\n');rows.push(x)}
const write=()=>fs.writeFileSync(path.join(dir,'receipt.json'),JSON.stringify(p,null,1)+'\n')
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
  return e.dataset?.yard?'yard/'+e.dataset.yard:e.dataset?.m02?'rail/'+e.dataset.m02:e.dataset?.layer||e.id||(e.closest?.('[data-m04-tour]')?'tour':e.tagName)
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
    rideCSS:document.body.classList.contains('m02-riding'),draw:h.renderer,guide:$('#route')?.textContent,toast:$('#toast')?.textContent?.slice(0,100),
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
const seen=()=>rows.at(-1),enabled=(list,k)=>list.some(([name,v])=>name===k&&v===1)
const waitFor=async(fn,limit,label,timeout=168000)=>{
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
const ywait=(k,n=96)=>waitFor(v=>enabled(v.yard,k),n,k,n>500?1260000:165000)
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
 p.layouts.push({label,...rec})
 mark('survey',{label,n:rec.n,seat:rec.seat,targets:Object.keys(rec.props).filter(id=>rec.props[id]?.hit),buttons:Object.keys(rec.buttons),title:rec.title})
 return rec
}
async function gear(label,rec){
 if(!rec.props.settings?.hit){
  mark('gear-covered',{label,n:rec.n,under:rec.props.settings?.under})
  return
 }
 await tap('#settings')
 await page.locator('dialog[open] #close').waitFor({state:'visible'})
 const open=await survey(label+'-open')
 assert(open.open&&open.title==='世界设置')
 await tap('#close')
 await page.locator('dialog[open]').waitFor({state:'hidden'})
 await advance(24)
 const r=await survey(label+'-closed')
 mark('gear-return',{label,n:r.n,drift:Math.hypot(...r.p.map((v,i)=>v-rec.p[i])),seat:r.seat,cap:r.cap,busy:r.busy})
}
try{
 assert(p.fresh)
 mark('start')
 ctx=await chromium.launchPersistentContext(profile,{executablePath:browser,headless:true,chromiumSandbox:false,
  hasTouch:true,isMobile:true,viewport:{width:800,height:400},deviceScaleFactor:1,locale:'zh-CN',serviceWorkers:'block',offline:true,
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking','--disable-dev-shm-usage','--disable-audio-output','--no-first-run']})
 page=ctx.pages()[0]||await ctx.newPage();page.setDefaultTimeout(48000)
 p.browser=ctx.browser()?.version()
 page.on('pageerror',trouble);page.on('crash',()=>trouble('renderer crash'))
 page.on('framenavigated',f=>{if(f===page.mainFrame()){p.documents++;mark('document',{production:f.url()===entry})}})
 page.on('console',msg=>{
   let s=msg.text()
   if(s.startsWith('WS_touch ')){p.touch.push(JSON.parse(s.slice(9)));write()}
   if(s.startsWith('WS_frame ')){append(JSON.parse(s.slice(9)));if(rows.length%48===0){const r=seen();console.log('frame',ms(),r.n,r.stage,r.seat,r.p.map(x=>+x.toFixed(2)),r.guide)}}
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
 await page.goto(entry,{waitUntil:'domcontentloaded',timeout:100000})
 await page.waitForFunction(()=>document.body?.dataset.ready==='1'||document.getElementById('loading')?.textContent?.includes('失败'),null,{polling:350,timeout:210000})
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
 await advance(12);snap('at-yard');await survey('platform')
 await act('passenger')
 await ywait('deploy',1300);snap('arrived')
 await act('deploy')
 await advance(12);snap('bridge-out')
 const {edge,sill}=seen().coach
 await walk(ui,[['boarding-plate',(edge[0]+sill[0])/2,(edge[2]+sill[2])/2,.09,'steady']])
 await advance(12)
 await gear('plate',await survey('plate'))
 await walk(ui,[['cross-plate','aisle',null,.13,'steady',640],['aisle-seat','stand',null,.115,'seat']])
 await ywait('sit');snap('seat-offer')
 const beforeSeat=await survey('aisle')
 await gear('aisle',beforeSeat)
 await act('sit');await ywait('depart',144)
 await advance(18);snap('seated')
 const seated=await survey('seated')
 const stationary=()=>seen().seat==='seated'&&seen().busy&&!seen().cap&&seen().coach.v===0
 assert(stationary())
 // These are the actual aisle positions. Do not select by a hidden control.
 for(const key of ['stick','attack','Q','dodge']){
  const saved=beforeSeat.props[key]
  if(!saved?.hit||!saved.visible){mark('covered-aisle',{key});continue}
  const {x,y}=saved
  const under=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('button,#stick,canvas')?.id,[x,y])
  if(![key,'world'].includes(under)){mark('covered',{key,under});continue}
  await page.touchscreen.tap(x,y)
  await advance(6)
  mark('test-position',{key,x,y,under,n:seen().n,axis:seen().axis,act:seen().act,anim:seen().anim,charge:seen().charge,queued:seen().coach.queued})
  if(!stationary())throw Error('seat lost '+key)
 }
 await advance(12)
 await survey('after-probes')
 if(seated.props.settings?.hit){
  await tap('#settings')
  await page.locator('dialog[open] #close').waitFor({state:'visible'})
  const gear=await survey('settings-open')
  assert(gear.open&&gear.title==='世界设置')
  await tap('#close')
  await page.locator('dialog[open]').waitFor({state:'hidden'})
  await advance(18)
  await survey('settings-closed')
 }
 assert(stationary())
 await act('vista');await advance(12);await survey('vista')
 if(seen().vista==='true'){await act('vista');await advance(12);await survey('inside')}
 await ywait('stand');await act('stand');await ywait('retract',132)
 await advance(12);await survey('standing')
 await walk(ui,[['exit-aisle','aisle',null,.14,'steady',640],['walk-off','foot',null,.18,'steady',640]])
 await advance(12)
 const out=await survey('off-board')
 assert(seen().coach.deck&&seen().ground&&seen().cap&&!seen().busy&&out.props.stick.hit)
 await act('retract');await advance(12)
 await survey('safe-platform')
 assert(p.documents===1&&!p.errors.length&&!p.missing.length&&page.url()===entry)
 p.complete=true
 mark('complete',{n:seen().n,documents:p.documents,assetsUsed:p.asked.length,frames:rows.length})
}catch(e){p.stopLine=e.stack?.match(/(?:desk|walk)\.mjs:(\d+)/)?.[0];p.hold=safe(e)
 if(seen())snap('break')
 console.log('HOLD',p.hold,p.stopLine);process.exitCode=1}
finally{write();if(ctx)await ctx.close()}
