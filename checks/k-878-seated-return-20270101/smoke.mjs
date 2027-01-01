// One privately retained South Foothill session, fresh high production world. Touch and passive observations only.
// Reuse f477254's monitor, pulse walking and L+1 map geometry. No store access, refresh or restored profile.
import {setTimeout as poll} from 'node:timers/promises'
import walk from './pulse.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
process.umask(0o077)
const [dir,browser,app,proof]=process.argv.slice(2).map(v=>path.resolve(v))
const hash=b=>createHash('sha256').update(b).digest('hex')
const boot=path.join(app,'play.mjs')
const {openWorld,entry,expected,validate}=await import(pathToFileURL(boot))
const meta=JSON.parse(fs.readFileSync(path.join(proof,'launcher.json')))
assert.equal(expected,meta.web)
assert.equal(expected,'4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f')
assert.equal(hash(fs.readFileSync(boot)),meta.launcher)
assert.equal(hash(fs.readFileSync(browser)),meta.chromium)
assert.equal(process.env.HOME,dir)
const parent=path.join(dir,'.local','share','WindStars')
const directory=path.join(parent,meta.profile)
assert(!fs.existsSync(parent))
const test={browser,directory,viewport:{width:800,height:400},touch:true,args:[
 '--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run']}
const started=Date.now(),ms=()=>Date.now()-started
const p={scope:'878 South Foothill. Fresh Linux Chromium, touch emulation, high, offline SwiftShader. No store import or continuation.',
 source:meta.source,web:expected,boot:hash(fs.readFileSync(boot)),driver:hash(fs.readFileSync(new URL(import.meta.url))),
 viewport:test.viewport,events:[],touch:[],frames:[],errors:[],runs:[],documents:0,outcome:'OPEN'}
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
  return {n:a.steps,at:performance.now(),actor:[h.bones,h.clips.length],colliders:h.colliders,bodies:h.bodies,p:h.p,anim:h.anim,act:h.action,charge:h.charge,ground:h.grounded,busy:h.busy,
    sealed,cap:d.m02AvatarCollider==='true',phase:d.m02RidePhase,station:d.m02Station,board:d.m02CanBoard==='true',service:d.m02DualActive,
    dialog:!!$('dialog[open]'),stick:!!spot(stick),axis:stick.firstElementChild.style.transform,hp:parseFloat($('#hp')?.style.width),
    ui:[hits(stick),hits($('#attack')),hits($('#Q')),hits($('#settings'))],
    rideCSS:document.body.classList.contains('m02-riding'),draw:h.renderer,level:$('#en').textContent,guide:$('#route')?.textContent,toast:$('#toast')?.textContent?.slice(0,100),
    yard:buttons(panel),rail:buttons(ra),hint:panel?.querySelector('output')?.textContent,railHint:ra?.querySelector('output')?.textContent,
    vista:show(vista)?vista.getAttribute('aria-pressed'):null,stage:k?.phase,seat:k?.seat.phase,car:stock[2],call:!!t?.calling,block:d.m02Blocker||'',
    coach:k?{tick:k.tick,peakGap:k.peakGap,queued:k.queued,action:k.action,charge:k.charge,id:k.id,v:k.v,s:k.s,brake:k.brake,total:k.travel.totalM,legs:k.legs,permitted:k.permitted,hold:k.hold,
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
const ok=x=>x.actor.join(",")==="65,28"&&x.sealed&&(!x.coach||x.coach.same)&&x.high&&!x.unsafe&&x.closed.length>0&&x.closed.every(Boolean)&&x.buffers.length===2&&x.buffers.every(Boolean)&&x.guard.join(',')==='7784,5,2'&&x.solver.join(',')===[x.n,x.n,0].join(',')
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
  if(label==='deploy'&&x&&x.n-n>=200&&ms()-start>200000&&ms()+(ms()-start)/(x.n-n)*(690-(x.n-n)+414)>980000)throw Error('renderer cost / predicted beyond one-session cap')
  if(ms()>=1030000||ms()-start>=timeout||p.errors.length)throw Error('timeout or page issue '+label)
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
let cdp,seq=10,active=false
const next=()=>++seq
const send=async(type,touchPoints=[])=>{if(type==='touchStart')active=true;await cdp.send('Input.dispatchTouchEvent',{type,touchPoints});if(type==='touchEnd')active=false}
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
async function openDoc(){
 doc++;bootId++
 mark('open-request',{bootId,empty:!fs.existsSync(parent)})
 opened=await openWorld({high:true,test})
 ctx=opened.ctx;page=opened.page
 p.documents++
 assert(opened.fresh&&page.url()===entry&&opened.seen.has('liora.glb')&&opened.seen.has(meta.css)&&opened.seen.has(meta.index))
 assert(ctx.pages().length===1&&fs.readdirSync(parent).join(',')===meta.profile)
 page.setDefaultTimeout(100000)
 monitorPage()
 p.runs.push({bootId,version:ctx.browser().version(),fresh:opened.fresh,files:opened.seen.size,openedAt:ms()})
 cdp=await ctx.newCDPSession(page)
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
const at=[-61.76424,-202.82183]
async function approach(){
 const first=seen(),d=v=>Math.hypot(v.p[0]-at[0],v.p[2]-at[1])
 assert(first.ground&&!first.busy&&first.cap&&first.level.startsWith('L+1')&&d(first)<1.7&&d(first)>.35)
 const stick=await point('#stick')
 for(let k=0;k<4&&d(seen())>.137;k++){
  const f=seen(),len=d(f)
  assert(!f.busy&&f.ground&&f.cap&&len<=1.7)
  const scale=.355*Math.min(.42,.182+.265*len)
  const pt={id:next(),x:stick.x+stick.w*scale*(at[0]-f.p[0])/len,y:stick.y+stick.h*scale*(at[1]-f.p[2])/len}
  mark('approach',{k,pt,from:f.p,d:len,n:f.n})
  try{
   await send('touchStart',[pt])
   await waitFor(v=>v.n>f.n&&(d(v)<=Math.min(.233,.07+.165*len)||(at[0]-v.p[0])*(at[0]-f.p[0])+(at[1]-v.p[2])*(at[1]-f.p[2])<=0),144,'approach',210000)
  }finally{await end()}
  await advance(18)
  assert(seen().ground&&!seen().busy&&seen().cap&&!seen().axis)
 }
 const r=seen()
 mark('on-platform',{n:r.n,p:r.p,net:Math.hypot(r.p[0]-first.p[0],r.p[2]-first.p[2]),gap:d(r),adjacent:enabled(r.yard,'passenger')})
 assert(d(r)<.185&&enabled(r.yard,'passenger')&&Math.hypot(r.p[0]-first.p[0],r.p[2]-first.p[2])>.34)
}
const parked=()=>{const x=seen().coach;return !!x&&x.v===0&&x.brake==='brake'&&x.same&&x.berth==='platform'&&seen().stage==='docked'&&(!x.door||x.fixed)&&!x.hold&&x.receiver&&!x.shaft&&!x.donor}
try{
 const meadow=await openDoc()
 assert(Math.hypot(meadow.p[0],meadow.p[2]-115)<.14&&meadow.level.startsWith('L0'))
 await tap('#map')
 await page.locator('#wayFast[aria-pressed="true"]').waitFor({state:'visible'})
 await tap(pick)
 await page.locator(pick+'[aria-pressed="true"]').waitFor({state:'visible'})
 const layer=await page.evaluate(()=>({layers:document.querySelectorAll('#layerNav [data-layer]').length,
   blank:document.querySelector('#ws-land').disabled,base:document.getElementById('chartBase')?.getAttribute('aria-pressed')}))
 mark('layer',layer);assert(layer.layers===5&&layer.blank)
 if(layer.base!=='true')await tap('#chartBase')
 const rect=await page.locator('#atlas').boundingBox()
 const target=[-60.96,-203.4],startZoom=1.38,zoom=startZoom*1.5**3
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
 await advance(12);snap('landed-on-approach')
 await approach()
 await ywait('passenger')
 const station=await survey('platform')
 assert(station.props.settings.hit&&station.props.stick.hit&&!station.axis)
 await act('passenger')
 await ywait('deploy',1300);snap('arrived')
 assert(parked()&&!seen().coach.door&&seen().coach.deck)
 await act('deploy');await advance(12);snap('bridge-out')
 assert(parked()&&seen().coach.door)
 await walk(ui,[['cross-plate','aisle'],['aisle-seat','stand']])
 await ywait('sit');snap('seat-offer')
 const aisle=await survey('aisle')
 assert(parked()&&!aisle.busy&&aisle.cap&&aisle.props.stick.hit&&!aisle.axis&&aisle.buttons.sit.hit)
 await act('sit');await ywait('depart',144);await advance(12);snap('seated')
 const chair=await boarded('seated')
 assert(parked()&&chair.props.map.hit&&chair.buttons.stand.hit&&chair.buttons.vista.hit&&chair.buttons.depart.hit&&!chair.axis)
 mark('seat-accepted',{n:seen().n,p:seen().p})
 const protectedLeg=f=>!!f.coach&&f.coach.same&&f.coach.lock&&f.coach.receiver&&!f.coach.donor&&!f.coach.shaft&&!f.coach.door&&
    f.coach.point==='through'&&f.busy&&!f.cap&&!f.rideCSS&&!f.rail.length&&!f.service&&!f.axis&&f.seat==='seated'&&!enabled(f.yard,'stand')
 const checkpoint=(leg)=>{const f=seen(),v=f.coach;mark(leg,{n:f.n,p:f.p,stage:f.stage,v:v.v,rail:v.total,seat:f.seat,locked:v.lock,door:v.door,offer:f.yard,permitted:v.permitted,hint:f.hint})}
 assert(steady()&&parked()&&secure(chair)&&chair.buttons.depart.hit)
 const t0=ms(),pre=seen(),base=pre.coach.total
 if(t0>925000)throw Error('insufficient departure window')
 await act('depart')
 const moving=await waitFor(f=>f.stage==='outbound'&&f.coach.total-base>.75&&Math.abs(f.coach.v)>.5,175,'real departure',105000)
 assert(protectedLeg(moving)&&enabled(moving.yard,'stop'))
 checkpoint('outbound')
 const startView=await survey('outbound')
 assert(startView.busy&&!startView.cap&&secure(startView)&&!startView.buttons.stand&&startView.buttons.stop.hit)
 let scope='START'
 const predictedLeg=Math.max(60000,(ms()-t0)*1100/Math.max(1,seen().n-pre.n))
 mark('budget-out',{n:seen().n,elapsed:ms(),estimate:predictedLeg})
 if(ms()+predictedLeg<994000){
  await ywait('return',1250);await advance(12)
  const east=seen()
  assert(steady()&&protectedLeg(east)&&east.stage==='east'&&east.coach.legs===2&&east.coach.berth==='surface'&&east.coach.total-base>18)
  checkpoint('east')
  const endView=await boarded('east')
  assert(endView.buttons.return.hit&&!endView.buttons.stand&&!endView.buttons.deploy&&!endView.buttons.depart)
  scope='EAST'
  const t1=ms(),projected=(t1-t0)*1.1
  mark('budget-back',{n:seen().n,elapsed:t1,estimate:projected})
  if(t1+projected<982000){
   await act('return')
   const back=await waitFor(f=>f.stage==='inbound'&&Math.abs(f.coach.v)>.45,180,'actual return',98000)
   assert(protectedLeg(back)&&enabled(back.yard,'stop'))
   checkpoint('inbound')
   await ywait('stand',1300);await advance(12)
   const home=seen()
   assert(parked()&&home.coach.legs===3&&home.coach.door&&!home.coach.lock&&home.coach.total-base>37&&steady())
   checkpoint('home')
   scope='HOME'
   if(ms()+135000<1015000){
     await act('stand')
     await ywait('retract',162);await advance(12)
     const standing=await survey('stand')
     assert(parked()&&standing.cap&&!standing.busy&&!standing.axis&&controls.every(k=>standing.props[k]?.hit)&&seen().coach.floor)
     mark('walk-restored',{n:seen().n,p:seen().p})
     if(ms()>985000)throw Error('late exit / budget')
     await walk(ui,[['exit-aisle','aisle'],['walk-off','foot']])
     await advance(12)
     const ashore=await survey('off-board')
     assert(parked()&&!seen().busy&&seen().ground&&seen().cap&&seen().coach.deck&&!seen().coach.floor&&ashore.props.stick.hit&&!ashore.axis)
     await act('retract');await advance(12)
     await survey('safe-platform')
     assert(parked()&&!seen().coach.door&&enabled(seen().yard,'deploy'))
     mark('stepped-off',{n:seen().n,p:seen().p})
    
    scope='ASHORE'
   }
  }
 }
 mark('scope',{scope,n:seen().n})
 assert(p.touch.filter(t=>t.kind==='pointerdown'&&t.key==='ws-land').length===1&&p.documents===1)
 assert(p.touch.every(t=>t.trusted&&(!['pointerdown','click'].includes(t.kind)||!t.off)&&!['yard/stop','yard/restart'].includes(t.key)))
 assert(p.frames.every(v=>ok(v)&&v.hp===100&&v.stage!=='hold'&&!v.call&&v.screen.join(',')==='800,400'))
 p.outcome='CHECK-'+scope
}catch(e){
 p.outcome='HOLD';mark('hold',{reason:safe(e),at:seen()?.n,line:String(e.stack).match(/(?:smoke|pulse)\.mjs:\d+:\d+/)?.[0]})
 process.exitCode=2
}finally{
 try{
  if(active)await end()
  await shut()
  assert(page?.isClosed()&&opened&&(!opened.ctx.browser()||!opened.ctx.browser()?.isConnected()))
  mark('shutdown',{closed:page.isClosed(),connected:!!opened.ctx.browser()?.isConnected(),documents:p.documents})
 }catch(e){p.outcome='HOLD';mark('shutdown-error',{reason:safe(e)});process.exitCode=3}
 write()
}
