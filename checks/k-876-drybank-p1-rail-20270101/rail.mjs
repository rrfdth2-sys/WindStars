// P1 production desktop entry. One new browser profile. Passive diagnostics only.
// Sole initial map hop; real W, touch controls and stick throughout the transfer.
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
process.umask(0o077)
const [work,browser]=process.argv.slice(2).map(v=>path.resolve(v))
const hash=b=>createHash('sha256').update(b).digest('hex')

const dir=path.join(work,'new')
const info=JSON.parse(fs.readFileSync(path.join(work,'identity.json')))
const boot=path.join(work,'DryBank','desktop.mjs')
assert.equal(hash(fs.readFileSync(boot)),info.app.launcher)
assert.equal(hash(fs.readFileSync(browser)),info.binary)
const {openWorld,entry,expected}=await import(pathToFileURL(boot))
assert.equal(expected,info.app.web)
assert(!fs.existsSync(dir))
fs.mkdirSync(dir,{mode:0o700})
const test={browser,directory:dir,viewport:{width:800,height:400},touch:true,args:[
 '--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run']}

const started=Date.now(),ms=()=>Date.now()-started
const fd=fs.openSync(path.join(work,'rail.jsonl'),'wx',0o600)
let app,ctx,page,frame,clicks=0,refusal=false,seenStamp=false
const last=()=>frame
const mark=(tag,v={},quiet=false)=>{
 const r={tag,ms:ms(),...v}
 fs.writeSync(fd,JSON.stringify(r)+'\n')
 if(!quiet)console.log(r.ms,tag,JSON.stringify(v).slice(0,176))
}
const log=mark
const safe=e=>String(e?.message||e).split('\n')[0].replace(/(?:file:|https?:|[/]workspace[/]|[/]home[/]|[/]tmp[/])\S+/g,'[local]').slice(0,170)
const pick='button[data-layer="L-2"]'

const tap=async selector=>{
 const el=page.locator(selector)
 const hit=()=>page.evaluate(sel=>{
  const n=document.querySelector(sel)
  if(!n||!n.checkVisibility({opacityProperty:true,visibilityProperty:true}))return
  const r=n.getBoundingClientRect()
  for(const fy of [.5,.3,.75,.15,.9])for(const fx of [.5,.32,.7]){
   const x=Math.round(r.x+fx*r.width),y=Math.round(r.y+fy*r.height)
   if(n.contains(document.elementFromPoint(x,y)))return {x,y,enabled:!n.disabled,text:n.innerText.trim().slice(0,65)}
  }
 },selector)
 let target=await hit()
 if(!target){await el.waitFor({state:'visible'});await el.scrollIntoViewIfNeeded();target=await hit()}
 assert(target?.enabled,'unavailable '+selector)
 log('tap',{selector,...target})
 await page.touchscreen.tap(target.x,target.y)
}

function observe(){
 const $=s=>document.querySelector(s),c=$('#world'),d=c.dataset
 const datum=k=>JSON.parse(d[k]||'null')
 const keyFor=t=>{
  const e=t.closest?.('button,#stick,input,summary')||t.closest?.('canvas')||t
  return e.dataset?.m02||e.dataset?.m02Destination||e.closest?.('details')?.dataset?.m04Cascade||e.dataset?.yard||e.dataset?.layer||e.id||e.tagName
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
  const shaft=datum('m02TideShaft')
  const panel=$('#m02-rail-controls:not([hidden])'),stick=$('#stick'),keys={}
  for(const e of panel?.querySelectorAll('button[data-m02]')||[]){
   const v=spot(e);if(v)keys[e.dataset.m02]={...v,text:e.innerText.slice(0,32)}
  }
  return {n:a.steps,at:performance.now(),p:h.p,anim:h.anim,act:h.action,charge:h.charge,ground:h.grounded,busy:h.busy,
   cap:d.m02AvatarCollider==='true',phase:d.m02RidePhase,rev:Number(d.m02RideRevision),station:d.m02Station,board:d.m02CanBoard==='true',service:d.m02DualActive,
   level:$('#en').textContent,dialog:!!$('dialog[open]'),driving:document.body.classList.contains('m02-riding'),
   stick:spot(stick),axis:stick.firstElementChild.style.transform,attack:spot($('#attack')),vista:spot($('[data-yard="vista"]')),
   keys,hint:$('#route')?.textContent,toast:$('#toast')?.textContent,hp:$('#hp')?.style.width,
   travel:t?.travel,body:t&&[t.position.x,t.position.y,t.position.z],port:shaft&&[shaft.noPublicRouting,shaft.closedPort,shaft.externalCap?.id],
   out:panel?.querySelector('output')?.innerText.slice(0,150)||'',car:trains[2],peers:trains.slice(0,2),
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
    label:t.tagName==='BUTTON'?t.innerText.slice(0,75):null,busy:h.busy,anim:h.anim,p:h.p,axis:$('#stick').firstElementChild.style.transform,car:datum('m02DualTrains')[2],station:d.m02Station}))
  },{passive:true,capture:true})
 }
 for(const kind of ['keydown','keyup'])document.addEventListener(kind,e=>{
  console.log('WS_key '+JSON.stringify({kind,code:e.code,trusted:e.isTrusted,repeat:e.repeat,at:e.timeStamp,received:performance.now(),
    n:c.__p0SealedRead().steps,phase:d.m02RidePhase,car:datum('m02DualTrains')[2]}))
 },{passive:true,capture:true})
 let last=-1
 function monitor(){
  const n=c.__p0SealedRead().steps
  if(last!==n){last=n;console.log('WS_frame '+JSON.stringify(sample()))}
  requestAnimationFrame(monitor)
 }
 const ready=document.body.dataset.ready
 if(ready==='1')monitor()
 return {ready,webgl2:!!c.getContext('webgl2'),coarse:matchMedia('(pointer:coarse)').matches,multi:navigator.maxTouchPoints,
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

let respond=()=>{}
const awaitFrame=(label,when,timeout=180000)=>new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>{respond=()=>{};reject(Error('frame timeout '+label))},Math.min(timeout,Math.max(1500,1510000-ms())))
 respond=()=>{
  const x=last()
  if(!x||!when(x))return
  clearTimeout(timer);respond=()=>{}
  mark(label,{n:x.n,p:x.p,car:x.car,phase:x.phase,anim:x.anim,hint:x.hint,out:x.out})
  resolve(x)
 }
 respond()
})
const point=(v,id)=>({x:v.x,y:v.y,id})
let cdp
const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
const end=()=>send('touchEnd')
const press=(v,id)=>{assert(center(v));return send('touchStart',point(v,id))}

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

async function open(){
 mark('launch',{source:info.desktop,web:expected,high:true,viewport:test.viewport})
 app=await openWorld({high:true,test});ctx=app.ctx;page=app.page
 assert(app.fresh&&page.url()===entry&&app.seen.has(info.entry)&&!app.seen.has(info.superseded))
 page.setDefaultTimeout(145000)
 mark('opened',{fresh:app.fresh,entry:page.url()===entry,p1:app.seen.has(info.entry),prior:app.seen.has(info.superseded),version:ctx.browser().version(),files:app.seen.size,errorCount:app.errors.length})
 page.on('framenavigated',f=>{if(f===page.mainFrame())mark('navigation')})
 page.on('pageerror',e=>mark('runtime',{msg:safe(e)}))
 page.on('console',m=>{
  const line=m.text(),match=line.match(/^WS_(frame|touch|key) (.+)$/)
  if(!match)return
  const [,tag,data]=match,v=JSON.parse(data)
  mark(tag,v,true)
  if(tag==='touch'&&v.kind==='click'&&v.key==='exit'){clicks++;mark('exit-received',{n:v.n,car:v.car,phase:v.phase,trusted:v.trusted})}
  if(tag==='frame'){
   if(!refusal&&v.out.includes('请先在任一站台停稳再下车')){refusal=true;mark('notice',{n:v.n,out:v.out})}
   if(v.hint?.includes('已收录 · 一滴过双檐'))seenStamp=true
   frame=v;respond()
  }
 })
 cdp=await ctx.newCDPSession(page)
 await page.waitForFunction(()=>document.body?.dataset.ready==='1'||document.querySelector('#loading')?.textContent?.includes('失败'),null,{timeout:275000})
 const report=await page.evaluate(observe)
 mark('ready',report)
 assert(report.ready==='1'&&report.webgl2&&report.coarse&&report.multi>=1&&report.q===2&&!report.adaptive)
 const meadow=await awaitFrame('meadow',v=>v.n>=24&&free(v))
 assert(ok(meadow)&&Math.hypot(meadow.p[0],meadow.p[2]-115)<.14)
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
 await page.locator('#ws-land:enabled').waitFor({state:'visible',timeout:135000})
 const preview=await page.locator('#ws-land').innerText()
 mark('pick',{rect,zoom,x,y,preview})
 const pos=preview.match(/传送至 L-2 · X ([-.\d]+) \/ Z ([-.\d]+)/)
 assert(pos&&Math.hypot(+pos[1]+90.02,+pos[2]+198.24)<.55,preview)
 await tap('#ws-land')
 const atLow=await awaitFrame('platform',v=>!v.dialog&&v.ground&&!v.busy&&v.level.includes('L-2')&&Math.abs(v.p[0]+90)<1)
 const stable=await awaitFrame('stable',v=>v.n>=atLow.n+12)
 assert(ok(stable)&&berth(stable)&&gap(atLow.p,stable.p)<.10&&Math.abs(stable.p[1]+25.574)<.12)
 return stable
}
async function train(){
 const initial=await board('sit')
 // Use an actual key and a simultaneous single touch. Trigger the tap early
 // to leave substantial headroom before the approach to the shaft switch.
 await page.keyboard.down('w')
 try{
  const moving=await awaitFrame('outbound',q=>q.car[2]>.025&&q.car[1]>1.86||q.n>initial.n+112||!ok(q))
  assert(ok(moving)&&seated(moving)&&moving.car[2]>.025)
  await choose('exit')
 }finally{await page.keyboard.up('w')}
 const rel=last().n
 const brake=await awaitFrame('braked',q=>q.n>=rel+12&&(q.car[2]===0&&q.tide?.[4]==='brake'||!q.busy||!ok(q)))
 mark('after-refusal',{refusal,clicks,side:brake.side,turn:brake.turn,permit:brake.permit,pins:brake.pins,tide:brake.tide})
 assert(ok(brake)&&seated(brake)&&brake.car[1]>home+.04&&brake.tide[1]===initial.tide[1]&&brake.turn==='main')
 await choose('auto')
 await tap('#m02-rail-controls:not([hidden]) button[data-m02-destination="m02.tide-ledge.b"]')
 const control=await awaitFrame('target',v=>seated(v)&&v.keys.auto?.text==='取消手动停靠'||v.n>=brake.n+100)
 assert(ok(control)&&seated(control)&&control.keys.auto.text==='取消手动停靠')
 await press(control.keys.back,12)
 try{
  const returned=await awaitFrame('docked',v=>near(v)&&v.tide[3]===-1||v.n>control.n+388||!ok(v),240000)
  assert(ok(returned)&&near(returned))
 }finally{await end()}
 const up=last().n
 const stop=await awaitFrame('stop',v=>v.n>=up+12&&seated(v)&&near(v))
 assert(ok(stop)&&stop.tide[1]===initial.tide[1]&&stop.tide[3]===-1&&stop.side==='low'&&stop.permit&&stop.turn==='main'&&stop.lift==='dock')
 assert.deepEqual(stop.pins,[true,false]);assert.deepEqual(stop.gate,[true,false])
 await choose('exit')
 const out=await awaitFrame('out',v=>v.n>stop.n&&berth(v))
 const stand=await awaitFrame('stand',v=>v.n>=out.n+18&&berth(v))
 assert(ok(stand)&&stand.tide[1]===initial.tide[1]&&stand.release?.[1])
 mark('role-release',{n:stand.n,p:stand.p,release:stand.release,travel:stand.travel,body:stand.body,car:stand.car,ground:stand.ground,stick:stand.stick,attack:stand.attack})
 return stand
}
let pointer=21
const reserve=()=>1510000-ms()
async function leg(name,X,Z,tol=.49){
 const dest=[X,-26,Z]
 for(let j=0;j<3;j++){
  const a=last(),s=a.stick,d=gap(dest,a.p),dx=(X-a.p[0])/d,dz=(Z-a.p[2])/d
  if(d<=tol)break
  if(reserve()<55000)throw Error('budget before '+name)
  assert(ok(a)&&free(a))
  const id=pointer++,amp=d>2?.373:d>1?.245:.17,lead=Math.min(d*.51,d>2?.53:d>1?.31:.14)
  const x=s.x+Math.round(s.w*amp*dx),y=s.y+Math.round(s.h*amp*dz)
  const before=ms()
  mark('walk',{name,j,n:a.n,p:a.p,d,dest,amp,lead,x,y})
  await press(s,id)
  try{
   await send('touchMove',{x,y,id})
   const release=await awaitFrame('release-'+name,v=>(X-v.p[0])*dx+(Z-v.p[2])*dz<=lead||
    v.n>a.n+145+Math.ceil(31*d)||!ok(v)||v.busy||Math.abs(v.p[1]+26)>1.4||Math.abs((X-v.p[0])*dz-(Z-v.p[2])*dx)>1.22,680000)
   assert(ok(release)&&!release.busy)
  }finally{await end()}
  const up=last().n
  const q=await awaitFrame('rest-'+name,v=>v.n>=up+12&&free(v))
  mark('arrive',{name,j,n:q.n,p:q.p,gap:gap(q.p,dest),elapsed:ms()-before,hint:q.hint,board:q.board})
  assert(ok(q)&&q.level.includes('L-2')&&gap(q.p,a.p)>.04&&gap(q.p,dest)<d)
 }
 assert(gap(dest,last().p)<=tol,name+' outside target')
 return last()
}
const panel='#wayList details[data-m04-cascade="dew"]'
async function menu(label){
 await tap('#map');await tap('#wayNavigate')
 await page.locator('#wayNavigate[aria-pressed="true"]').waitFor({state:'visible'})
 const r=await page.evaluate(sel=>{
  const q=document.querySelector(sel)
  return {n:document.querySelector('#world').__p0SealedRead().steps,open:q?.open,title:q?.querySelector('summary')?.innerText,
    button:q?.querySelector('button')?.innerText,enabled:!!q?.querySelector('button:enabled')}
 },panel)
 mark(label,r);assert(r.open&&r.enabled);return r
}
async function explore(){
 const edge=await leg('edge',-94.78,-198.24,.41)
 assert(!edge.board&&!edge.keys.board)
 await leg('turn',-97,-201)
 await leg('bend',-101,-200)
 await leg('west',-106,-200,.39)
 await leg('north-ramp',-106,-190,.45)
 const fork=await leg('fork',-106,-160,.42)
 assert(Math.abs(fork.p[1]+26)<.46)
 if(reserve()<150000)throw Error('budget before guide')
 const offer=await menu('guide')
 assert(offer.button.includes('沿北壁寻露'))
 await tap(panel+' button')
 await awaitFrame('guiding',x=>free(x)&&x.hint?.includes('沿干路找幼菌'))
 await leg('young',-100.2,-160,.45)
 await awaitFrame('young-seen',x=>free(x)&&x.hint?.includes('顺着菌群找双檐'),128000)
 await leg('watch',-96.8,-160,.42)
 await awaitFrame('dew-seen',x=>free(x)&&x.hint?.includes('沿干路回岔口'),145000)
 await leg('round',-106,-160,.53)
 const here=await awaitFrame('stamp',x=>free(x)&&seenStamp)
 await awaitFrame('stamp-end',x=>x.n>=here.n+12&&free(x)&&!x.hint?.includes('已收录 · 一滴过双檐'))
 const again=await menu('revisit')
 assert(again.title.includes('已收录 · 一滴过双檐')&&again.button.includes('再访双檐'))
 await tap('#close')
 await awaitFrame('back-on-foot',x=>x.n>again.n&&free(x)&&ok(x))
}
try{
 await open()
 await train()
 await explore()
 mark('complete',{n:last().n,p:last().p,clicks,refusal,seenStamp})
}catch(e){
 mark('hold',{reason:safe(e),n:last()?.n,p:last()?.p,car:last()?.car,phase:last()?.phase,clicks,refusal,seenStamp})
 process.exitCode=2
}finally{
 respond=()=>{}
 if(ctx){
  await ctx.close()
  mark('closed',{files:app.seen.size,errors:app.errors.map(safe),closed:page.isClosed(),disconnected:!ctx.browser()?.isConnected()})
 }
 fs.closeSync(fd)
}
