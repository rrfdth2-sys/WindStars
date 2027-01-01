// DryBank P1 Driving QA. One new temporary profile, one initial L0 selection near
// South station. Only the original tide minecart service is requested. No other line.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {homedir}from'node:os'
import {fileURLToPath,pathToFileURL}from'node:url'
import {createHash}from'node:crypto'
process.umask(0o077)
const [work,browser,runtime]=process.argv.slice(2).map(p=>path.resolve(p))
const here=path.dirname(fileURLToPath(import.meta.url))
const info=JSON.parse(fs.readFileSync(path.join(here,'identity.json')))
const boot=path.join(runtime,'P1-Driving-QA','driving.mjs')
const sha=b=>createHash('sha256').update(b).digest('hex')
assert.equal(sha(fs.readFileSync(boot)),info.launcher)
assert.equal(sha(fs.readFileSync(browser)),info.chromium)
assert.equal(homedir(),work)
const parent=path.join(work,'.local','share','WindStars'),dir=path.join(parent,info.profile)
assert(!fs.existsSync(parent))
const {openWorld,entry,expected}=await import(pathToFileURL(boot))
assert.equal(expected,info.web)
const test={browser,directory:dir,viewport:{width:800,height:400},touch:true,args:[
 '--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run']}

const started=Date.now(),ms=()=>Date.now()-started
const fd=fs.openSync(path.join(work,'high.jsonl'),'wx',0o600)
let app,ctx,page,frame,track,prevStage=-1,held=false,filesChosen=0,downloads=0,navigations=0
const touches=[]
const last=()=>frame
const mark=(tag,v={},quiet=false)=>{
 const r={tag,ms:ms(),...v}
 fs.writeSync(fd,JSON.stringify(r)+'\n')
 if(!quiet)console.log(r.ms,tag,JSON.stringify(v).slice(0,176))
}
const log=mark
const safe=e=>String(e?.message||e).split('\n')[0].replace(/(?:file:|https?:|[/]workspace[/]|[/]home[/]|[/]tmp[/])\S+/g,'[local]').slice(0,170)
const pick='button[data-layer="L0"]'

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
   keys,hint:$('#route')?.textContent,toast:$('#toast')?.textContent,hp:$('#hp')?.style.width,
   travel:t?.travel,body:t&&[t.position.x,t.position.y,t.position.z],port:shaft&&[shaft.noPublicRouting,shaft.closedPort,shaft.externalCap?.id],
   out:panel?.querySelector('output')?.innerText.slice(0,150)||'',car:trains[2],peers:trains.slice(0,2),
   tide:t&&[t.id,t.body,t.live,t.direction,t.arm,t.reason,t.calling,t.fault],block:d.m02Blocker||'',
   rider:l?.rider,side:l?.side,turn:q?.real?.locked,sw:q,lift:l,
   reverse:datum('m02TideReverseBrake'),ends:datum('m02TideProofs')?.ports,
   release:exit&&[exit.id,exit.capsuleEnabled],stage:t?.block,age:t?.age,active:a.active,registered:h.colliders,fallback:a.fallback,guardReason:g.reason,guardCount:g.fallbacks,buffers:a.buffers,unsafe:a.fallback||g.fallbacks||false,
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
const station='m02.silver-ridge.a',route='m02.ridge-tide',home=1.8
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
const center=v=>v&&v.hit&&!v.disabled&&v.h>=32&&v.w>=30
const ok=x=>x.high&&!x.unsafe&&x.closed.every(Boolean)&&x.buffers.length===2&&x.buffers.every(Boolean)&&x.guard.join(',')==='7784,5,2'&&x.solver.join(',')===[x.n,x.n,0].join(',')
const foot=x=>!x.dialog&&x.ground&&x.cap&&!x.busy&&!x.driving&&x.phase==='walk'&&center(x.stick)&&center(x.attack)&&!x.keys.forward&&!x.keys.back&&!x.keys.exit
const free=x=>foot(x)&&!x.axis&&x.anim==='idle'
const seated=x=>x.phase==='ride'&&x.busy&&!x.cap&&x.driving&&!x.stick&&!x.attack&&!x.keys.board&&['forward','back','exit'].every(k=>center(x.keys[k]))
let respond=()=>{}
const awaitFrame=(label,when,timeout=180000)=>new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>{respond=()=>{};reject(Error('frame timeout '+label))},Math.min(timeout,Math.max(1500,1370000-ms())))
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
async function open(){
 mark('start',{high:true,fresh:!fs.existsSync(parent),profile:info.profile,web:expected,source:info.qaSource,launcher:info.launcher})
 app=await openWorld({high:true,test});ctx=app.ctx;page=app.page
 assert(app.fresh&&ctx.browser().version()==='158.0.8127.0'&&page.url()===entry&&app.seen.has(info.entry)&&app.seen.has(info.css)&&fs.readdirSync(parent).join(',')===info.profile)
 page.setDefaultTimeout(135000)
 mark('opened',{fresh:app.fresh,entry:page.url()===entry,profileOnly:true,browser:ctx.browser().version(),files:app.seen.size,css:app.seen.has(info.css)})
 page.on('framenavigated',f=>{if(f===page.mainFrame())navigations++})
 page.on('download',()=>downloads++)
 page.on('filechooser',()=>filesChosen++)
 page.on('pageerror',e=>mark('runtime',{message:safe(e)}))
 page.on('console',m=>{
  const line=m.text(),match=line.match(/^WS_(frame|touch|key) (.+)$/)
  if(!match)return
  const [,tag,data]=match,v=JSON.parse(data)
  mark(tag,v,true)
  if(tag==='touch')touches.push(v)
  if(tag==='frame'){
   if(v.lift&&(prevStage!==v.stage+v.lift.phase||v.n%150<6)){
    prevStage=v.stage+v.lift.phase
    mark('checkpoint',{n:v.n,stage:v.stage,s:v.car[1],speed:v.car[2],y:v.lift.y,phase:v.lift.phase,side:v.lift.side,motion:v.lift.movingSteps,permit:v.lift.permit,turn:v.turn})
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
 if(await page.locator(pick).getAttribute('aria-pressed')!=='true')await tap(pick)
 await page.locator(pick+'[aria-pressed="true"]').waitFor({state:'visible'})
 const layer=await page.evaluate(()=>({layers:document.querySelectorAll('#layerNav [data-layer]').length,
   blank:document.querySelector('#ws-land').disabled,base:document.getElementById('chartBase')?.getAttribute('aria-pressed')}))
 mark('layer',layer);assert(layer.layers===5&&layer.blank)
 if(layer.base!=='true')await tap('#chartBase')
 const rect=await page.locator('#atlas').boundingBox()
 const target=[-88.50,29.4,-187.02],zoom=1.5**4
 const startX=rect.x+rect.width*.36,startY=rect.y+rect.height*.26
 const px=(t,size,origin)=>-t*size/510+(Math.round(origin+size/2)-origin-size/2)/zoom
 const deltaX=px(target[0],rect.width,rect.x),deltaY=px(target[2],rect.height,rect.y)
 const pt={x:startX,y:startY,id:35}
 const onAtlas=async(x,y)=>page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==='atlas',[x,y])
 assert(await onAtlas(pt.x,pt.y)&&await onAtlas(pt.x+deltaX,pt.y+deltaY))
 const before=touches.length
 held=true;await send('touchStart',pt)
 await send('touchMove',{...pt,x:pt.x+deltaX,y:pt.y+deltaY})
 await end();held=false
 for(let i=0;i<4;i++)await tap('#chartIn')
 const edges=touches.slice(before).filter(v=>v.key==='atlas'),down=edges.find(x=>x.kind==='pointerdown'),up=edges.find(x=>x.kind==='pointerup')
 assert(down&&up&&down.trusted&&up.trusted)
 const ox=-(up.x-down.x)*510/rect.width,oz=-(up.y-down.y)*510/rect.height
 const atlas=await page.locator('#atlas').boundingBox()
 const x=Math.round(atlas.x+atlas.width*(.5+(target[0]-ox)*zoom/510))
 const y=Math.round(atlas.y+atlas.height*(.5+(target[2]-oz)*zoom/510))
 assert(await onAtlas(x,y))
 await page.touchscreen.tap(x,y)
 await page.locator('#ws-land:enabled').waitFor({state:'visible',timeout:97000})
 const preview=await page.locator('#ws-land').innerText()
 mark('pick',{rect,atlas,ox,oz,zoom,x,y,preview})
 const pos=preview.match(/传送至 L0 · X ([-.\d]+) \/ Z ([-.\d]+)/)
 assert(pos&&Math.hypot(+pos[1]-target[0],+pos[2]-target[2])<.47,preview)
 await tap('#ws-land')
 const near=await awaitFrame('at-approach',v=>!v.dialog&&gap(v.p,target)<3.55&&v.level.startsWith('L0')&&v.ground)
 const start=await awaitFrame('rest-at-approach',v=>v.n>=near.n+18&&free(v))
 assert(ok(start)&&Math.abs(start.p[1]-target[1])<.89&&gap(start.p,target)<1.69&&start.car[0]===route&&Math.abs(start.car[1]-home)<1e-8&&start.car[2]===0)
 return start
}
const site=[-94.493,29.069,-194.039]
const offered=v=>free(v)&&center(v.keys.call)&&v.keys.call.text==='召唤潮汐矿车'
async function walk(start){
 for(let i=0;i<4;i++){
  const at=last(),s=at.stick,d=gap(at.p,site)
  if(offered(at)&&d<.60)break
  assert(ok(at)&&free(at)&&d>.07&&d<11.5)
  const power=d>=3.8?.92:d>=1.5?.70:Math.min(.6,.165+.32*d)
  const gain=Math.min(1,Math.max(0,(power-.12)/.88)),stride=gain*(.74+.26*gain)
  const stop=Math.max(.060,.275*(stride>=.84?4.62:stride<.56?2.8:3.1)*stride+.035)
  const point={x:s.x+s.w*.355*power*(site[0]-at.p[0])/d,y:s.y+s.h*.355*power*(site[2]-at.p[2])/d,id:i+40}
  assert(await page.evaluate(p=>document.querySelector('#stick').contains(document.elementFromPoint(p.x,p.y)),point))
  mark('walking',{n:at.n,p:at.p,d,power,point,stop})
  const t=ms();let best=d,improved=at.n
  held=true;await send('touchStart',point)
  const release=await awaitFrame('release',v=>{
   const g=gap(v.p,site)
   if(g<best-.025){best=g;improved=v.n}
   return !ok(v)||!v.cap||v.busy||v.n-start.n>442||v.n-improved>65||g<stop||g>best+.1||ms()-t>305000
  },335000)
  await end();held=false
  assert(ok(release)&&release.n-improved<=65&&release.n-start.n<=442&&ms()-t<320000)
  const rest=await awaitFrame('feet-rest',v=>v.n>=release.n+18&&free(v))
  assert(ok(rest)&&rest.level.startsWith('L0')&&Math.abs(rest.p[1]-site[1])<.92)
  if(offered(rest)&&gap(rest.p,site)<.64)break
 }
 const waiting=await awaitFrame('available',v=>offered(v)||v.n>start.n+425,105000)
 assert(offered(waiting)&&ok(waiting)&&Math.abs(waiting.p[1]-site[1])<.12&&gap(waiting.p,site)<1.15)
 return waiting
}
async function recall(waiting){
 assert(waiting.car[0]===route&&Math.abs(waiting.car[1]-home)<1e-8&&waiting.car[2]===0&&!waiting.board)
 assert(waiting.tide?.[0]===route+'.loaded'&&waiting.tide[2]&&!waiting.tide[6]&&!waiting.tide[7])
 const id=waiting.tide[1]
 await choose('call')
 const moving=await awaitFrame('called',v=>v.tide?.[6]&&v.car[2]>0||v.n-waiting.n>96)
 assert(moving.tide?.[6]&&moving.car[2]>0&&!moving.board&&!moving.keys.board&&moving.keys.call.disabled&&center(moving.keys['stop-tide']))
 const hold=v=>!ok(v)||!free(v)||v.tide?.[1]!==id||!v.tide?.[2]||gap(v.p,waiting.p)>.10||!!v.tide[7]||(!v.tide[6]&&!v.board)
 const endOfRun=await awaitFrame('call-checkpoint',v=>hold(v)||v.board||ms()>=1250000,1310000)
 assert(!hold(endOfRun),'service, safety or waiting state changed')
 if(!endOfRun.board){
  // Never revoke an occupied turnout or a moving elevator. Where space remains
  // on a clear line the visible emergency brake provides a safe timed cutoff.
  const v=endOfRun,s=v.car[1],clear=v.stage==='lower'&&s>14&&s<32||v.stage==='upper'&&s>42&&s<126
  if(clear&&!v.turn&&center(v.keys['stop-tide'])&&ms()<1290000){
   await choose('stop-tide')
   const brake=await awaitFrame('brake',q=>!q.tide[6]&&q.car[2]===0,65000)
   const still=await awaitFrame('brake-hold',q=>q.n>=brake.n+18,45000)
   assert(ok(still)&&still.car[2]===0&&still.car[1]===brake.car[1]&&still.tide[7]==='user-stop'&&!still.board)
  }
  throw Error('time limit before pickup')
 }
 assert(endOfRun.car[2]===0&&endOfRun.station===station&&center(endOfRun.keys.board))
 if(ms()>1240000)throw Error('at platform without time to board')
 await choose('board')
 const on=await awaitFrame('seated',q=>seated(q)&&q.car[2]===0)
 assert(on.tide[1]===id&&ok(on)&&on.station===station)
 const settled=await awaitFrame('seated-rest',v=>v.n>=on.n+18&&seated(v))
 assert(ok(settled)&&settled.car[2]===0&&settled.tide[1]===id)
 mark('pickup-only',{n:settled.n})
}
try{
 const start=await open()
 assert(track&&Math.abs(track[0]-home)<1e-5&&Math.abs(track[4]-58.435195)<.0001)
 const waiting=await walk(start)
 await recall(waiting)
}catch(e){
 mark('hold',{reason:safe(e),line:String(e.stack).match(/high\.mjs:(\d+)/)?.[1],n:last()?.n,p:last()?.p,car:last()?.car,phase:last()?.phase})
 process.exitCode=2
}finally{
 respond=()=>{}
 if(held)await end().catch(()=>{})
 if(ctx)await ctx.close()
 mark('closed',{closed:!!ctx&&page.isClosed(),disconnected:!!ctx&&!ctx.browser()?.isConnected(),
  exportsMade:fs.existsSync(path.join(dir,'Downloads','WindStars')),expectedOnly:fs.existsSync(parent)&&fs.readdirSync(parent).join(',')===info.profile,
  errors:app?.errors.length,navigations,filesChosen,downloads})
 fs.closeSync(fd)
}
