// P1 production desktop entry. One new browser profile. Passive diagnostics only.
// Sole initial map hop; real touch controls and stick throughout the transfer.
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
const boot=path.join(runtime,'desktop.mjs')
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
const fd=fs.openSync(path.join(work,'lift.jsonl'),'wx',0o600)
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
  return {x,y,w:r.width,h:r.height,hit:e.contains(document.elementFromPoint(x,y)),disabled:!!e.disabled}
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
   keys,hint:$('#route')?.textContent,toast:$('#toast')?.textContent,hp:$('#hp')?.style.width,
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
 const timer=setTimeout(()=>{respond=()=>{};reject(Error('frame timeout '+label))},Math.min(timeout,Math.max(1500,1570000-ms())))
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

let id=20,carID,signal,reverseSignal,deck,rise
const arrived=(v,x)=>v.car[2]===0&&Math.abs(v.car[1]-x)<1e-5
const stopped=(v,x)=>arrived(v,x)&&v.tide?.[4]==='brake'
const locked=(v,k)=>v.sw?.selected===k&&v.sw.authorized&&!v.sw.pending&&v.turn===k&&v.sw.real.seated===k&&v.sw.real.proved&&!v.sw.real.moving
const fit=(v,side)=>stopped(v,deck)&&v.lift?.phase==='dock'&&v.lift.side===side&&v.lift.ready&&v.lift.permit&&v.lift.deckFit&&v.lift.rider&&center(v.keys.lift)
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
 mark('drive-'+name,{n:begin.n,key,target,point:a,from:begin.car[1]})
 await press(a,++id)
 let arrival
 try{
  arrival=await awaitFrame('stop-'+name,v=>unsafe(v)||arrived(v,target)||v.n>=begin.n+count||
    v.n>begin.n+175&&Math.abs(v.car[1]-begin.car[1])<.001,Math.min(count*1100,1040000))
  check(arrival);assert(arrived(arrival,target),'stopped before '+name)
  // The station controls reflow when the route keys appear. Follow the
  // held button to its current visible centre before letting go.
  const release=arrival.keys[key]
  assert(center(release))
  if(Math.hypot(a.x-release.x,a.y-release.y)>3){
   mark('follow-'+name,{n:arrival.n,from:a,to:release,key})
   await send('touchMove',point(release,id))
  }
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
async function travel(goal){
 const start=check(last()),from=goal==='high'?'low':'high'
 assert(fit(start,from)&&locked(start,'west'))
 mark('request-'+goal,{n:start.n,p:start.p,y:start.lift.y,observed:start.lift.movingSteps,button:start.keys.lift})
 const beganAt=ms()
 await choose('lift')
 const acquiring=await awaitFrame('secure-'+goal,v=>unsafe(v)||v.lift.phase!=='dock'||v.n>start.n+130)
 check(acquiring);assert(acquiring.lift.phase!=='dock','no acquisition')
 const move=await awaitFrame('motion-'+goal,v=>unsafe(v)||v.lift.movingSteps>start.lift.movingSteps||v.n>start.n+210)
 check(move);assert(move.lift.phase==='transfer'&&!move.lift.permit&&stopped(move,deck))
 const arrival=await awaitFrame('arrival-'+goal,v=>unsafe(v)||fit(v,goal)||v.n>start.n+3420,1180000)
 check(arrival)
 assert(fit(arrival,goal)&&locked(arrival,'west')&&arrival.lift.movingSteps>start.lift.movingSteps)
 const final=await settle('proved-'+goal,arrival,v=>fit(v,goal)&&locked(v,'west'))
 const dy=final.lift.y-start.lift.y,body=final.body[1]-start.body[1],rider=final.p[1]-start.p[1]
 mark('verified-'+goal,{n:final.n,beganAt,elapsed:ms()-beganAt,motionSteps:final.lift.movingSteps-start.lift.movingSteps,dy,body,rider,permit:final.lift.permit})
 assert(Math.abs(dy-(goal==='high'?rise:-rise))<.0001&&Math.abs(dy-body)<.001&&Math.abs(dy-rider)<.001)
 return final
}
async function exitToRoad(){
 await drive('signal-back','back',signal,2540)
 assert(last().reverse?.v===0&&last().reverse?.brake==='brake'&&Math.abs(last().reverse.s-reverseSignal)<1e-5)
 await switchTo('main')
 const setup=last()
 await choose('auto')
 await tap('#m02-rail-controls:not([hidden]) button[data-m02-destination="m02.tide-ledge.b"]')
 const control=await awaitFrame('target',v=>unsafe(v)||seated(v)&&v.keys.auto?.text==='取消手动停靠'||v.n>=setup.n+190)
 check(control);assert(seated(control)&&control.keys.auto.text==='取消手动停靠')
 const stop=await drive('berth','back',home,370)
 assert(near(stop)&&stop.side==='low'&&stop.lift.permit&&locked(stop,'main')&&stop.lift.phase==='dock')
 assert.deepEqual(stop.lift.pins,[true,false]);assert.deepEqual(stop.lift.gate,[true,false])
 await choose('exit')
 const out=await awaitFrame('out',v=>v.n>stop.n&&berth(v))
 const stand=await awaitFrame('stand',v=>v.n>=out.n+18&&berth(v))
 assert(ok(stand)&&stand.tide[1]===carID&&stand.release?.[1])
 const thumb=stand.stick
 mark('foot-control',{n:stand.n,p:stand.p,released:stand.release,ground:stand.ground,stick:thumb,attack:stand.attack})
 await press(thumb,++id)
 try{
  await send('touchMove',{x:thumb.x-24,y:thumb.y,id})
  const go=await awaitFrame('step-west',v=>!ok(v)||v.busy||v.p[0]<stand.p[0]-1.58||v.n>stand.n+220)
  assert(ok(go)&&!go.busy)
 }finally{await end()}
 const up=last().n
 const dry=await awaitFrame('walk-done',v=>v.n>=up+18&&free(v))
 assert(ok(dry)&&!dry.service&&!dry.board&&dry.p[0]<stand.p[0]-1.45&&dry.level.includes('L-2'))
}
try{
 const start=await open()
 assert(track&&Math.abs(track[0]-home)<1e-5)
 ;[,signal,reverseSignal,deck,rise]=track
 assert(Math.abs(signal-2.55)<.0001&&Math.abs(deck-36.0833076)<.0001&&Math.abs(rise-58.4351948)<.0001)
 const sit=await board('sit');carID=sit.tide[1]
 assert(locked(sit,'main')&&sit.lift?.permit)
 await drive('signal-out','forward',signal,350)
 await switchTo('west')
 const t0=ms()
 const onDeck=await drive('deck','forward',deck,2460)
 const ready=await settle('ready-low',onDeck,v=>fit(v,'low')&&locked(v,'west'))
 const driveMs=ms()-t0
 const t1=ms()
 const upper=await travel('high')
 const upMs=ms()-t1,remaining=1570000-ms()
 mark('budget',{n:upper.n,driveMs,upMs,remaining})
 if(remaining<Math.max(90000,.86*upMs))throw Error('upper dock reached; insufficient time for loaded descent')
 const lower=await travel('low')
 if(1570000-ms()<Math.max(50000,.74*driveMs))throw Error('lower dock reached; insufficient time for return rail')
 await exitToRoad()
 mark('complete',{n:last().n,p:last().p,clicks})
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
