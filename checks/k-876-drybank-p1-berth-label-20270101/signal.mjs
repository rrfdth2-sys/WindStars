// P1 berth label candidate, production desktop path. One new browser profile. Passive diagnostics only.
// Sole initial map hop; hold each drive button at a fixed coordinate near the horizontal edge until arrival.
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
process.umask(0o077)
const [work,browser,runtime]=process.argv.slice(2).map(v=>path.resolve(v))
const hash=b=>createHash('sha256').update(b).digest('hex')

const dir=path.join(work,'new')
const info=JSON.parse(fs.readFileSync(path.join(work,'identity.json')))
const delta=JSON.parse(fs.readFileSync(path.join(work,'build.json')))
const boot=path.join(runtime,'label.mjs')
assert.equal(hash(fs.readFileSync(boot)),delta.launcher)
assert.equal(hash(fs.readFileSync(browser)),info.binary)
const {openWorld,entry,expected}=await import(pathToFileURL(boot))
assert.equal(info.app.web,delta.before);assert.equal(expected,delta.after)
assert(!fs.existsSync(dir))
fs.mkdirSync(dir,{mode:0o700})
const test={browser,directory:dir,viewport:{width:800,height:400},touch:true,args:[
 '--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run']}

const started=Date.now(),ms=()=>Date.now()-started
const fd=fs.openSync(path.join(work,'signal.jsonl'),'wx',0o600)
let app,ctx,page,frame,clicks=0,track,prevStage=-1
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
  return e.dataset?.m02||e.dataset?.m02Shaft||e.dataset?.m02Destination||e.dataset?.yard||e.dataset?.layer||e.id||e.tagName
 }
 const spot=e=>{
  if(!e||e.hidden||!e.getClientRects().length)return null
  const r=e.getBoundingClientRect(),x=Math.round(r.x+.5*r.width),y=Math.round(r.y+.5*r.height)
  const bounds={x,y,w:r.width,h:r.height,hit:e.contains(document.elementFromPoint(x,y)),disabled:!!e.disabled}
  if(e.dataset.m02&&['forward','back','auto','exit'].includes(e.dataset.m02)){
   const L=Math.ceil(r.left+2),R=Math.floor(r.right-2)
   Object.assign(bounds,{left:r.left,top:r.top,L,R,edges:[L,R].map(px=>e.contains(document.elementFromPoint(px,y)))})
   if(e.dataset.m02==='auto'){
    const range=document.createRange();range.selectNodeContents(e)
    const edge=range.getBoundingClientRect(),s=getComputedStyle(e)
    Object.assign(bounds,{font:s.fontSize,vis:s.visibility,opacity:s.opacity,scroll:e.scrollWidth,client:e.clientWidth,
     lineCount:range.getClientRects().length,textBox:[edge.left-r.left,edge.top-r.top,edge.width,edge.height]})
   }
  }
  return bounds
 }
 const sample=()=>{
  const a=c.__p0SealedRead(),s=c.__p0SolverRead(),g=c.__p0Guard53(),h=c.c03ReadOnly
  const y=datum('m02UnifiedYard'),b=y.receiver,l=datum('m02LiftRide'),t=datum('m02TideCall')
  const trains=datum('m02DualTrains'),q=datum('m02TideSwitch'),exit=datum('m02ShaftDismount')
  const shaft=datum('m02TideShaft')
  const panel=$('#m02-rail-controls:not([hidden])'),stick=$('#stick'),keys={}
  for(const e of panel?.querySelectorAll('button[data-m02],button[data-m02-shaft]')||[]){
   const v=spot(e);if(v)keys[e.dataset.m02||e.dataset.m02Shaft]={...v,text:e.innerText.slice(0,32)}
  }
  return {n:a.steps,at:performance.now(),p:h.p,anim:h.anim,act:h.action,charge:h.charge,ground:h.grounded,busy:h.busy,
   cap:d.m02AvatarCollider==='true',phase:d.m02RidePhase,rev:Number(d.m02RideRevision),station:d.m02Station,board:d.m02CanBoard==='true',service:d.m02DualActive,
   level:$('#en').textContent,dialog:!!$('dialog[open]'),driving:document.body.classList.contains('m02-riding'),
   stick:spot(stick),axis:stick.firstElementChild.style.transform,attack:spot($('#attack')),vista:spot($('[data-yard="vista"]')),
   choices:[...document.querySelectorAll('#m02-rail-controls:not([hidden]) button[data-m02-destination]')].filter(q=>q.getClientRects().length).map(q=>q.dataset.m02Destination),
   keys,gear:spot($('#settings')),pickerOpen:!!panel?.querySelector('[data-m02-picker]:not([hidden])'),hint:$('#route')?.textContent,toast:$('#toast')?.textContent,hp:$('#hp')?.style.width,
   travel:t?.travel,body:t&&[t.position.x,t.position.y,t.position.z],port:shaft&&[shaft.noPublicRouting,shaft.closedPort,shaft.externalCap?.id],
   out:panel?.querySelector('output')?.innerText.slice(0,150)||'',car:trains[2],peers:trains.slice(0,2),
   tide:t&&[t.id,t.body,t.live,t.direction,t.arm,t.reason,t.calling,t.fault],block:d.m02Blocker||'',
   rider:l?.rider,side:l?.side,turn:q?.real?.locked,sw:q,lift:l,
   reverse:datum('m02TideReverseBrake'),ends:datum('m02TideProofs')?.ports,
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
    lift:datum('m02LiftRide'),sw:datum('m02TideSwitch'),label:t.tagName==='BUTTON'?t.innerText.slice(0,75):null,busy:h.busy,anim:h.anim,p:h.p,axis:$('#stick').firstElementChild.style.transform,car:datum('m02DualTrains')[2],station:d.m02Station}))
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
 const layout=datum('m02TideShaft')
 return {ready,track:layout&&[layout.home,layout.signal,layout.reverseSignal,layout.deck,layout.rise,layout.stop,layout.center,layout.lowPort,layout.highPort],webgl2:!!c.getContext('webgl2'),coarse:matchMedia('(pointer:coarse)').matches,multi:navigator.maxTouchPoints,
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
 const timer=setTimeout(()=>{respond=()=>{};reject(Error('frame timeout '+label))},Math.min(timeout,Math.max(1500,948000-ms())))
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

const edgePoint=(v,side)=>{
 assert(['L','R'].includes(side)&&center(v)&&v.edges.every(Boolean))
 return {...v,x:v[side]}
}
const choose=async (k,side)=>{
 const v=last().keys[k];assert(center(v),k+' unavailable')
 const point=side?edgePoint(v,side):v
 mark('tap-'+k,{...v,n:last().n,side,targetX:point.x})
 await page.touchscreen.tap(point.x,point.y)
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
 mark('launch',{source:delta.candidateSource,p1:info.desktop,web:expected,high:true,viewport:test.viewport})
 app=await openWorld({high:true,test});ctx=app.ctx;page=app.page
 assert(app.fresh&&page.url()===entry&&app.seen.has(info.entry)&&!app.seen.has(info.superseded))
 page.setDefaultTimeout(145000)
 assert(app.seen.has(delta.changed));mark('opened',{labelServed:app.seen.has(delta.changed),fresh:app.fresh,entry:page.url()===entry,p1:app.seen.has(info.entry),prior:app.seen.has(info.superseded),version:ctx.browser().version(),files:app.seen.size,errorCount:app.errors.length})
 page.on('framenavigated',f=>{if(f===page.mainFrame())mark('navigation')})
 page.on('pageerror',e=>mark('runtime',{msg:safe(e)}))
 page.on('console',m=>{
  const line=m.text(),match=line.match(/^WS_(frame|touch|key) (.+)$/)
  if(!match)return
  const [,tag,data]=match,v=JSON.parse(data)
  mark(tag,v,true)
  if(tag==='touch'&&v.kind==='click'&&v.key==='exit'){clicks++;mark('exit-received',{n:v.n,car:v.car,phase:v.phase,trusted:v.trusted})}
  if(tag==='frame'){
   if(v.lift&&(prevStage!==v.lift.phase||v.n%300<6)){
    prevStage=v.lift.phase
    mark('checkpoint',{n:v.n,s:v.car[1],speed:v.car[2],y:v.lift.y,phase:v.lift.phase,side:v.lift.side,motion:v.lift.movingSteps,permit:v.lift.permit,turn:v.turn})
   }
   frame=v;respond()
  }
 })
 cdp=await ctx.newCDPSession(page)
 await page.waitForFunction(()=>document.body?.dataset.ready==='1'||document.querySelector('#loading')?.textContent?.includes('失败'),null,{timeout:275000})
 const report=await page.evaluate(observe)
 mark('ready',report);track=report.track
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

let id=20,carID,signal
const arrived=(v,x)=>v.car[2]===0&&Math.abs(v.car[1]-x)<1e-5
const stopped=(v,x)=>arrived(v,x)&&v.tide?.[4]==='brake'
const locked=(v,k)=>v.sw?.selected===k&&v.sw.authorized&&!v.sw.pending&&v.turn===k&&v.sw.real.seated===k&&v.sw.real.proved&&!v.sw.real.moving
const unsafe=v=>!ok(v)||v.phase!=='ride'||!v.busy||v.cap||v.service!==route||v.tide?.[1]!==carID||!v.tide?.[2]||v.tide[6]||v.tide[7]||v.block||
 !v.lift||['fault','emergencyBrake'].includes(v.lift.phase)||v.lift.movingWithPin!==0
const check=v=>{assert(!unsafe(v),'unsafe reading '+v.n);return v}
const settle=async(name,from,cond,limit=90)=>{
 const r=await awaitFrame(name,v=>unsafe(v)||v.n>=from.n+limit||v.n>=from.n+12&&cond(v))
 check(r);assert(cond(r)&&seated(r),'cannot confirm '+name)
 return r
}
async function drive(name,key,target,count){
 const begin=check(last())
 assert(seated(begin)&&begin.car[2]===0&&!stopped(begin,target))
 const a=begin.keys[key]
 const side=key==='back'?'L':'R',contact=edgePoint(a,side)
 mark('drive-'+name,{n:begin.n,key,target,point:a,from:begin.car[1],side,touchX:contact.x})
 await press(contact,++id)
 let arrival
 try{
  arrival=await awaitFrame('stop-'+name,v=>unsafe(v)||arrived(v,target)||v.n>=begin.n+count||
    v.n>begin.n+175&&Math.abs(v.car[1]-begin.car[1])<.001,Math.min(count*1100,1040000))
  check(arrival);assert(arrived(arrival,target),'stopped before '+name)
  if(key==='back'&&arrival.keys.auto?.text!=='手动停靠'){
   arrival=await awaitFrame('berth-short-label',v=>unsafe(v)||v.keys.auto?.text==='手动停靠'||v.n>arrival.n+36)
   check(arrival);assert(stopped(arrival,target)&&arrival.keys.auto?.text==='手动停靠')
  }
  mark('release-point-'+name,{n:arrival.n,point:arrival.keys[key],key,original:a})
 }finally{await end()}
 return settle('steady-'+name,last(),v=>stopped(v,target))
}
async function switchTo(branch){
 const a=check(last())
 assert(stopped(a,signal)&&center(a.keys[branch]))
 await choose(branch)
 const b=await awaitFrame('selected-'+branch,v=>unsafe(v)||locked(v,branch)||v.n>a.n+180)
 check(b);assert(locked(b,branch)&&stopped(b,signal)&&!b.sw.denied)
 return settle('lock-'+branch,b,v=>locked(v,branch)&&stopped(v,signal))
}
const samePoint=(a,b)=>center(a)&&center(b)&&a.x===b.x&&a.y===b.y
const clearHere=(v)=>stopped(v,signal)&&locked(v,'main')&&!v.pickerOpen&&!v.choices.length
async function picker(open,label){
 const begin=check(last())
 assert(stopped(begin,signal)&&center(begin.keys.auto))
 await choose('auto',open?'L':'R')
 const r=await settle(label,begin,v=>stopped(v,signal)&&v.pickerOpen===open&&(open?v.choices.includes(station):v.choices.length===0))
 assert(r.keys.auto.text==='手动停靠'&&locked(r,'main'))
 return r
}
async function gear(){
 const before=check(last());assert(clearHere(before)&&center(before.gear))
 await tap('#settings')
 await page.locator('dialog[open]').waitFor({state:'visible',timeout:95000})
 const panel=await page.evaluate(()=>({open:!!document.querySelector('dialog[open]'),quality:document.querySelector('#quality')?.selectedIndex,adaptive:document.querySelector('#adaptive')?.checked}))
 mark('settings-open',{n:last().n,...panel});assert(panel.open&&panel.quality===2&&!panel.adaptive)
 await tap('#close')
 await page.locator('dialog[open]').waitFor({state:'hidden',timeout:95000})
 await settle('settings-back',last(),v=>!v.dialog&&clearHere(v)&&center(v.gear))
}
try{
 await open()
 assert(track&&Math.abs(track[0]-home)<1e-5)
 signal=track[1];assert(Math.abs(signal-2.55)<.0001)
 const sit=await board('sit');carID=sit.tide[1]
 assert(locked(sit,'main')&&sit.lift?.permit)
 const at=await drive('signal-out','forward',signal,460)
 const fixed=await settle('unmoved-finger',at,clearHere)
 assert(samePoint(sit.keys.forward,fixed.keys.forward)&&samePoint(sit.keys.back,fixed.keys.back))
 assert(center(fixed.keys.main)&&center(fixed.keys.west)&&center(fixed.gear))
 mark('row-stable',{n:fixed.n,before:sit.keys.forward,after:fixed.keys.forward,west:fixed.keys.west,gear:fixed.gear})
 await picker(true,'picker-open')
 await picker(false,'picker-cancel')
 await switchTo('west')
 await switchTo('main')
 await gear()
 const prompt=await picker(true,'picker-reopen')
 await tap('#m02-rail-controls:not([hidden]) button[data-m02-destination="m02.tide-ledge.b"]')
 const control=await settle('target',prompt,v=>!v.pickerOpen&&!v.choices.length&&v.keys.auto?.text==='取消手动停靠')
 assert(clearHere(control))
 // Only a fresh right-edge contact should cancel an active manual stop.
 await choose('auto','R')
 const cancelled=await settle('active-cancel',control,v=>clearHere(v)&&v.keys.auto?.text==='手动停靠')
 assert(cancelled.keys.auto.w===control.keys.auto.w&&samePoint(control.keys.back,cancelled.keys.back))
 const pickAgain=await picker(true,'confirm-again')
 await tap('#m02-rail-controls:not([hidden]) button[data-m02-destination="m02.tide-ledge.b"]')
 const repeat=await settle('reconfirmed',pickAgain,v=>clearHere(v)&&v.keys.auto?.text==='取消手动停靠')
 assert(samePoint(repeat.keys.back,cancelled.keys.back))
 const stop=await drive('berth','back',home,460)
 assert(near(stop)&&stop.side==='low'&&stop.lift.permit&&locked(stop,'main')&&!stop.pickerOpen&&!stop.choices.length)
 assert.deepEqual(stop.lift.pins,[true,false]);assert.deepEqual(stop.lift.gate,[true,false])
 assert(!stop.keys.west&&!stop.keys.main&&center(stop.gear))
 assert(samePoint(stop.keys.back,repeat.keys.back)&&stop.keys.auto.text==='手动停靠'&&stop.keys.auto.w===repeat.keys.auto.w)
 mark('edge-arrival',{n:stop.n,before:repeat.keys.back,after:stop.keys.back})
 await choose('exit')
 const out=await awaitFrame('out',v=>v.n>stop.n&&berth(v))
 const stand=await awaitFrame('stand',v=>v.n>=out.n+18&&berth(v))
 assert(ok(stand)&&stand.tide[1]===carID&&stand.release?.[1])
 mark('complete',{n:stand.n,p:stand.p,ground:stand.ground,clicks})
}catch(e){
 mark('hold',{reason:safe(e),n:last()?.n,p:last()?.p,car:last()?.car,phase:last()?.phase,clicks})
 process.exitCode=2
}finally{
 respond=()=>{}
 if(ctx){
  await ctx.close()
  mark('closed',{files:app.seen.size,errors:app.errors.map(safe),closed:page.isClosed(),disconnected:!ctx.browser()?.isConnected()})
 }
 fs.closeSync(fd)
}
