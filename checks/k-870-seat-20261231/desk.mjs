// One fresh, local touch context, launching the unmodified compiled Web entry.
// The launcher exports the URL, validated files and manifest. Only the host
// supplies the mobile viewport and touch device. No bridge, saves or app hooks.
import fs from 'node:fs'
import {setTimeout as poll} from 'node:timers/promises'
import walk from './walk.mjs'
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
 version:2,source:'3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024',manifest:expected,launcher:meta.privateLauncher,viewport:[800,400],fresh:!fs.existsSync(profile),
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
async function explore(){
 const target='#wayList details[data-m04-cascade="dew"]',dew=target+' button'
 const choice='button[data-layer="L-2"]'
 async function journal(){
   await tap('#map')
   await page.locator('#wayFast[aria-pressed="true"]').waitFor({state:'visible'})
   await tap('#wayNavigate')
   await page.locator(target).waitFor({state:'visible'})
   const view=await page.evaluate(()=>{
    const q=s=>document.querySelector(s)
    return {panel:q('#wayList [data-m04-cascade]')?.innerText.replace(/\s+/g,' '),title:q('#title')?.innerText,
      layer:q('#layerNav [aria-pressed=true]')?.dataset.layer,clear:!q('#wayClear')?.disabled,
      tabs:[...document.querySelectorAll('#wayList details')].flatMap(n=>Object.keys(n.dataset).filter(k=>k.startsWith('m04')))}
   })
   mark('walking',view)
   assert(view.layer==='L-2'&&view.title.includes('星图导航')&&view.tabs.includes('m04Tour')&&view.tabs.includes('m04Cascade'))
   assert(!view.tabs.some(k=>['m04Bower','m04Roost','m04Windward','m04Prism','m04Lake','m04Quay'].includes(k)))
   return view
 }
 assert(!seen().busy&&seen().ground&&seen().cap&&seen().stick)
 const lastRail=seen().n
 await tap('#map')
 await page.locator('#wayFast[aria-pressed="true"]').waitFor({state:'visible'})
 await tap(choice)
 await page.locator(choice+'[aria-pressed="true"]').waitFor({state:'visible'})
 const blank=await page.evaluate(()=>({layers:document.querySelectorAll('#layerNav [data-layer]').length,base:document.querySelector('#chartBase')?.getAttribute('aria-pressed'),blank:document.getElementById('ws-land')?.disabled}))
 assert(blank.layers===5&&blank.blank)
 if(blank.base!=='true')await tap('#chartBase')
 for(let i=0;i<3;i++)await tap('#chartIn')
 const rect=await page.locator('#atlas').boundingBox(),zoom=3.65*1.5**3
 const x=Math.round(rect.x+rect.width*(.5+12*zoom/510)),y=Math.round(rect.y+rect.height*(.5+10*zoom/510))
 assert(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==='atlas',[x,y]))
 await page.touchscreen.tap(x,y)
 await page.locator('#ws-land:enabled').waitFor({state:'visible',timeout:24000})
 const preview=await page.locator('#ws-land').innerText()
 mark('dewPick',{rect,x,y,zoom,preview})
 const pos=preview.match(/传送至 L-2 · X ([-.\d]+) \/ Z ([-.\d]+)/)
 assert(pos&&Math.hypot(+pos[1]+106,+pos[2]+160)<.5,preview)
 await tap('#ws-land')
 await page.waitForFunction(()=>!document.querySelector('dialog[open]')||!!document.getElementById('ws-travel-note')?.textContent,null,{polling:240})
 const note=await page.evaluate(()=>document.getElementById('ws-travel-note')?.textContent)
 if(note){mark('travelBlocked',{note});throw Error(note)}
 await waitFor(r=>r.n>lastRail&&r.cap&&!r.busy&&r.stick&&!r.dialog&&r.ground&&Math.hypot(r.p[0]+106,r.p[2]+160)<.72&&Math.abs(r.p[1]+26)<.32,144,'underground')
 await advance(18);snap('dew-fork')
 const first=await journal()
 assert(first.panel.includes('菌檐垂露')&&first.panel.includes('沿北壁寻露'))
 await tap(dew)
 await waitFor(r=>!r.dialog&&r.guide?.includes('沿干路找幼菌'),72,'dew start')
 await advance(12);snap('dew-guide')
 await walk(ui,[['young',-100.03,-160,.22,'free',385]])
 await waitFor(r=>r.guide?.includes('顺着菌群找双檐'),210,'young view')
 snap('young-view')
 await walk(ui,[['eaves',-96.53,-160,.20,'free',330]])
 await waitFor(r=>r.guide?.includes('沿干路回岔口'),265,'eaves view')
 snap('cascade-seen')
 await walk(ui,[['fork-return',-106,-160,.34,'free',475]])
 await waitFor(r=>r.ground&&r.guide?.includes('一滴过双檐'),84,'collect')
 snap('collected')
 await waitFor(r=>!r.guide?.includes('一滴过双檐'),288,'normal end')
 const result=await journal()
 assert(result.panel.includes('已收录')&&result.panel.includes('一滴过双檐')&&result.panel.includes('再访双檐'))
 await tap('#close')
 await advance(12);snap('explored')
 assert(seen().ground&&!seen().dialog&&seen().cap&&!seen().busy&&seen().stick)
 p.exploration=true;write()
}
try{
 assert(p.fresh)
 mark('start')
 const rootResponse=await openWorld({high:true,test:{directory:dir,browser,touch:true,viewport:{width:800,height:400},
   args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking','--disable-dev-shm-usage','--disable-audio-output','--no-first-run']}})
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
 loaded();assert(!rootResponse.errors.length)
 p.stationComplete=true
 mark("station-complete",{n:seen().n,frames:rows.length,documents:p.documents,touches:p.touch.length})
 await explore()
 loaded();assert(p.documents===1&&!p.errors.length&&!p.missing.length&&page.url()===entry&&!rootResponse.errors.length)
 p.complete=true
 mark('complete',{n:seen().n,documents:p.documents,assetsUsed:p.asked.length,frames:rows.length})
}catch(e){p.stopLine=e.stack?.match(/(?:desk|walk)\.mjs:(\d+)/)?.[0];p.hold=safe(e)
 if(seen())snap('break')
 console.log('HOLD',p.hold,p.stopLine);process.exitCode=1}
finally{write();if(ctx)await ctx.close()}
