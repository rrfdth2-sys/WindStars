// One fresh, local touch context, launching the unmodified compiled Web entry.
// The launcher exports the URL, validated files and manifest. Only the host
// supplies the mobile viewport and touch device. No bridge, saves or app hooks.
import fs from 'node:fs'
import {setTimeout as poll} from 'node:timers/promises'
import walk from './walk.mjs'
import straight from './straight.mjs'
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
 documents:0,asked:[],events:[],touch:[],views:[],errors:[],missing:[],complete:false}
const dataPath=path.join(dir,'frames.jsonl')
const rows=[]
const append=x=>{fs.appendFileSync(dataPath,JSON.stringify(x)+'\n');rows.push(x)}
const write=()=>fs.writeFileSync(path.join(dir,'receipt.json'),JSON.stringify(p,null,1)+'\n')
const mark=(name,data={})=>{p.events.push({name,ms:ms(),...data});write();console.log(name,ms(),JSON.stringify(data).slice(0,174))}
const safe=e=>String(e?.message||e).split('\n')[0].replace(/(?:file:|https?:|\/workspace\/|\/home\/)\S+/g,'[local]').slice(0,168)
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp','.ktx2':'image/ktx2','.txt':'text/plain; charset=utf-8','.wasm':'application/wasm'}
let ctx,page
const trouble=e=>{p.errors.push(safe(e));write()}
const pick='button[data-layer="L0"]'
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
    yawActor:h.controlYaw,draw:h.renderer,guide:$('#route')?.textContent,toast:$('#toast')?.textContent?.slice(0,100),
    yard:buttons(panel),rail:buttons(ra),hint:panel?.querySelector('output')?.textContent,railHint:ra?.querySelector('output')?.textContent,
    vista:show(vista)?vista.getAttribute('aria-pressed'):null,stage:k?.phase,seat:k?.seat.phase,car:stock[2],call:!!t?.calling,block:d.m02Blocker||'',
    coach:k?{id:k.id,v:k.v,s:k.s,brake:k.brake,total:k.travel.totalM,legs:k.legs,permitted:k.permitted,hold:k.hold,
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
// Observe only public WebGL program uniform values. No prototype wrapping,
// input replacement, canvas writes, private game-object queries or pixel reads.
let programs
async function scan(label){
 const group='scene-shaders'
 const r=seen(),entry={label,n:r.n,seat:r.seat,stage:r.stage,vista:r.vista,p:r.p,from:ms()}
 try{
  if(!programs){
   const info=await cdp.send('Runtime.evaluate',{expression:'WebGLProgram.prototype',objectGroup:group})
   const list=await cdp.send('Runtime.queryObjects',{prototypeObjectId:info.result.objectId,objectGroup:group})
   programs=list.objects.objectId
  }
  const probe=await cdp.send('Runtime.callFunctionOn',{objectId:programs,returnByValue:true,
   functionDeclaration:function(){
    const c=document.getElementById('world'),gl=c.getContext('webgl2'),readings=[]
    const map=new Map()
    for(let i=0;i<this.length;i++){
     const pr=this[i]
     if(!gl.isProgram(pr)||!gl.getProgramParameter(pr,gl.LINK_STATUS))continue
     const v=gl.getUniformLocation(pr,'viewMatrix')
     if(!v)continue
     const m=Array.from(gl.getUniform(pr,v))
     if(m.length!==16)continue
     const key=m.join(',')
     if(!map.has(key)){const a={m,programs:[]};map.set(key,a);readings.push(a)}
     map.get(key).programs.push(i)
    }
    return {n:c.__p0SealedRead().steps,count:this.length,readings,lost:gl.isContextLost()}
   }.toString()})
  assert(!probe.exceptionDetails&&probe.result.value)
  entry.sample=probe.result.value
  for(const a of entry.sample.readings){
   const m=a.m
   a.eye=[0,4,8].map(i=>-(m[i]*m[12]+m[i+1]*m[13]+m[i+2]*m[14]))
   a.forward=[-m[2],-m[6],-m[10]]
   a.yaw=Math.atan2(-m[2],m[10])
   a.distance=Math.hypot(...a.eye.map((x,i)=>x-r.p[i]))
  }
  entry.sample.readings.sort((a,b)=>b.programs.length-a.programs.length)
 }catch(e){entry.issue=safe(e)}
 entry.to=ms()
 p.views.push(entry)
 const a=entry.sample?.readings[0]
 mark('view',{label,n:entry.sample?.n||r.n,vista:r.vista,programs:a?.programs.length,yaw:a?.yaw,distance:a?.distance,issue:entry.issue})
}
async function drag(dx,label){
 const before=p.touch.length
 const a=await page.evaluate(dx=>{
  for(const y of [119,98,145,78,168,190,225,246,260,285,308,345])for(const x of [372,412,263,502,220,560,600]){
   if([0,.5,1].every(t=>document.elementFromPoint(x+dx*t,y)?.id==='world'))return{x,y}
  }
 },dx)
 assert(a,'No unobscured horizontal drag')
 const u={...a,id:next()}
 await send('touchStart',[u])
 await send('touchMove',[{...u,x:u.x+dx}])
 await end()
 await advance(12)
 const events=p.touch.slice(before).filter(x=>x.key==='world')
 const actual=events.filter(x=>x.kind==='pointermove').at(-1)
 const down=events.find(x=>x.kind==='pointerdown')
 mark('drag',{label,dx,n:seen().n,from:down?.x,to:actual?.x,count:events.length,
   trusted:events.length>0&&events.every(x=>x.trusted&&x.pointer==='touch')})
 return actual&&down?actual.x-down.x:0
}
async function turns(mode){
 await scan(mode+'-start')
 const right=await drag(82,mode+'-right');await scan(mode+'-right')
 const left=await drag(-82,mode+'-left');await scan(mode+'-left')
 if(Math.abs(right+left)>.2)await drag(-right-left,'neutral')
}
async function lookOutside(where){
 if(!enabled(seen().yard,'vista')){snap(where+'-no-vista');return false}
 if(seen().vista!=='true'){await act('vista');await advance(12)}
 snap(where+'-outside-attempt')
 if(seen().vista!=='true')return false
 await turns('outside-'+where)
 const remained=seen().vista==='true'
 if(remained){await act('vista');await advance(12)}
 await scan('back-inside-'+where)
 return remained&&seen().vista==='false'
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
 const target=[-55.49591,-201.292],zoom=1.5**4
 const startX=rect.x+rect.width*.36,startY=rect.y+rect.height*.24
 const deltaX=-target[0]*rect.width/510,deltaY=-target[1]*rect.height/510
 const pt={x:startX,y:startY,id:next()}
 const onAtlas=async (x,y)=>page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==='atlas',[x,y])
 assert(await onAtlas(pt.x,pt.y)&&await onAtlas(pt.x+deltaX,pt.y+deltaY))
 const before=p.touch.length
 await send('touchStart',[pt])
 await send('touchMove',[{...pt,x:pt.x+deltaX,y:pt.y+deltaY}])
 await end()
 for(let i=0;i<4;i++)await tap('#chartIn')
 const edges=p.touch.slice(before).filter(v=>v.key==='atlas'),down=edges.find(x=>x.kind==='pointerdown'),up=edges.find(x=>x.kind==='pointerup')
 assert(down&&up&&down.trusted&&up.trusted)
 const ox=-(up.x-down.x)*510/rect.width,oz=-(up.y-down.y)*510/rect.height
 const atlas=await page.locator('#atlas').boundingBox()
 const x=Math.round(atlas.x+atlas.width*(.5+(target[0]-ox)*zoom/510))
 const y=Math.round(atlas.y+atlas.height*(.5+(target[1]-oz)*zoom/510))
 assert(await onAtlas(x,y))
 await page.touchscreen.tap(x,y)
 await page.locator('#ws-land:enabled').waitFor({state:'visible',timeout:24000})
 const preview=await page.locator('#ws-land').innerText()
 mark('pick',{rect,atlas,ox,oz,zoom,x,y,preview})
 const pos=preview.match(/传送至 L0 · X ([-.\d]+) \/ Z ([-.\d]+)/)
 assert(pos&&Math.hypot(+pos[1]-target[0],+pos[2]-target[1])<.44,preview)
 await tap('#ws-land')
 const foot=await waitFor(r=>!r.dialog&&!r.busy&&r.ground&&r.stick&&r.cap&&Math.hypot(r.p[0]-target[0],r.p[2]-target[1])<.55,142,'stairs landing')
 await advance(18);snap('stairs-base')
 await walk(ui,[['ascent',-61.47016987,-203.5872842,.104,'steady',680],['foot-at-door',-61.76425,-202.82183,.082,'steady',260]])
 await ywait('passenger')
 await advance(12);snap('at-yard')
 await act('passenger')
 await ywait('deploy',1300);snap('arrived')
 await act('deploy')
 await advance(12);snap('bridge-out')
 await walk(ui,[['cross-plate','aisle',null,.065],['aisle-seat','stand',null,.115,'seat']])
 await ywait('sit');snap('seat-offer')
 await act('sit');await ywait('depart',144)
 await advance(18);snap('seated')
 await turns('inside-west')
 let outside=await lookOutside('west')
 await act('depart')
 await ywait('return',1700);await advance(12);snap('east-stop')
 if(!outside)outside=await lookOutside('east')
 await act('return')
 await ywait('stand',1700);await advance(12);snap('west-stop')
 if(!outside)outside=await lookOutside('west-again')
 if(programs)await cdp.send('Runtime.releaseObjectGroup',{objectGroup:'scene-shaders'}).catch(()=>{})
 assert(seen().coach.v===0&&seen().coach.door&&seen().coach.fixed&&!seen().coach.lock)
 await act('stand');await ywait('retract',150);await advance(12);snap('standing')
 await walk(ui,[['align-exit','aisle',null,.067],['walk-off','foot',null,.095]])
 await advance(12);snap('off-board')
 assert(seen().ground&&seen().coach.deck&&seen().cap&&!seen().busy)
 await act('retract');await advance(18);snap('safe-platform')
 assert(!seen().coach.door&&seen().ground&&!seen().busy)
 await straight(ui,[["ramp-align",-61.47016987,-203.5872842,0.105],["exit-stairs",-55.49591,-201.292,0.175,"steady",560],["guide-fork",-50.97,-206.88,0.19,"free",315]])
 await tap('#map');await tap('#wayNavigate')
 const choice='details[data-m04-tour="m04-six-walks"] button:has-text("松岭南站")'
 await tap(choice)
 await advance(12);snap('guide-on')
 await straight(ui,[["north",-51,-230.4,0.235,"run",580],["corner",-60.9,-231.04,0.19,"run",350],["stones",-63.9,-229.96,0.18,"free"],["western",-69.01,-220.15,0.19,"run"],["forest",-82.69,-206.11,0.19,"run",520],["top",-83.28,-201.54,0.19,"free"],["slope",-84.5,-184.97,0.2,"run",460],["lip",-84.53,-182.85,0.135],["approach",-86.6,-184.83,0.135],["first-rail",-89.49,-188.15,0.125,"free"],["button-zone",-93.87,-193.285,0.088,"steady",480],["station-center",-94.56,-194.12,0.155,"steady",260]])
 await advance(24);snap('walk-end')
 const done=await waitFor(r=>r.ground&&r.cap&&!r.busy&&enabled(r.rail,'call')&&!r.yard.length,132,'interchange')
 snap('rail-ready')
 assert(p.documents===1&&!p.errors.length&&!p.missing.length&&page.url()===entry)
 p.complete=true
 mark('complete',{n:done.n,entry:page.url()===entry,documents:p.documents,assetsUsed:p.asked.length,frames:rows.length,outside})
}catch(e){
 p.stopLine=e.stack?.match(/(?:window|straight|walk)\.mjs:(\d+)/)?.[0];p.hold=safe(e)
 if(seen())snap('break')
 console.log('HOLD',p.hold,p.stopLine);process.exitCode=1
}finally{write();if(ctx)await ctx.close()}
