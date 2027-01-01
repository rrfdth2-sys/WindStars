// One empty QA profile. Normal meadow spawn, R, one continuous forward press, braking,
// powered descent, fold and walk. Input via Chromium touchscreen only, probes read-only.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {homedir}from'node:os'
import {fileURLToPath,pathToFileURL}from'node:url'
import {createHash}from'node:crypto'
process.umask(0o077)
const [work,browser,runtime]=process.argv.slice(2).map(p=>path.resolve(p))
const here=path.dirname(fileURLToPath(import.meta.url))
const origin=JSON.parse(fs.readFileSync(path.join(here,'origin.json'))),info=origin.info
const boot=path.join(runtime,'P1-Driving-QA','driving.mjs')
const sha=b=>createHash('sha256').update(b).digest('hex')
assert.equal(sha(fs.readFileSync(boot)),info.launcher)
assert.equal(sha(fs.readFileSync(browser)),info.chromium)
assert.equal(homedir(),work)
const parent=path.join(work,'.local','share','WindStars'),dir=path.join(parent,info.profile)
assert(!fs.existsSync(parent))
const {openWorld,entry,expected}=await import(pathToFileURL(boot))
assert.equal(expected,info.web)
const center=[0,18.2981,115],dist=(p,q=center)=>Math.hypot(p[0]-q[0],p[2]-q[2])
const test={browser,directory:dir,viewport:{width:800,height:400},touch:true,args:[
 '--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run']}

const started=Date.now(),ms=()=>Date.now()-started
const fd=fs.openSync(path.join(work,'grass.jsonl'),'wx',0o600)
let app,page,ctx,cdp,frame,react=()=>{},contact=false,navigations=0,filesChosen=0,downloads=0
const mark=(tag,v={},quiet=false)=>{
 const e={tag,ms:ms(),...v}
 fs.writeSync(fd,JSON.stringify(e)+'\n')
 if(!quiet)console.log(e.ms,tag,JSON.stringify(v).slice(0,190))
}
const log=mark
const safe=e=>String(e?.message||e).split('\n')[0].replace(/(?:file:|https?:|[/]workspace[/]|[/]home[/]|[/]tmp[/])\S+/g,'[local]').slice(0,170)

const tap=async selector=>{
 const el=page.locator(selector)
 const hit=()=>page.evaluate(sel=>{
  const n=document.querySelector(sel)
  if(!n||!n.checkVisibility({opacityProperty:true,visibilityProperty:true}))return
  const r=n.getBoundingClientRect()
  for(const fy of [.5,.3,.75,.15,.9])for(const fx of [.5,.32,.7]){
   const x=Math.round(r.x+fx*r.width),y=Math.round(r.y+fy*r.height)
   if(n.contains(document.elementFromPoint(x,y)))return {x,y,enabled:!n.disabled,text:n.innerText.trim().slice(0,65),name:n.getAttribute('aria-label'),n:document.querySelector('#world').__p0SealedRead().steps}
  }
 },selector)
 let target=await hit()
 if(!target){await el.waitFor({state:'visible'});await el.scrollIntoViewIfNeeded();target=await hit()}
 assert(target?.enabled,'unavailable '+selector)
 log('tap',{selector,...target})
 await page.touchscreen.tap(target.x,target.y)
}


function observe(){
 const $=s=>document.querySelector(s),c=$('#world'),d=c.dataset,stick=$('#stick'),toast=$('#toast')
 const num=id=>Number.parseFloat($(id).style.width)
 const face=()=>({r:$('#R strong').textContent,run:$('#run').innerText,jump:$('#jump').innerText})
 const n=()=>c.__p0SealedRead().steps
 const key=t=>{const b=t?.closest?.('button,#stick,canvas')||t;return b?.dataset?.layer||b?.id||b?.tagName||''}
 const box=b=>{
  if(!b?.checkVisibility({opacityProperty:true,visibilityProperty:true}))return null
  const r=b.getBoundingClientRect(),x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2)
  return [x,y,r.width,r.height,b.contains(document.elementFromPoint(x,y))]
 }
 const emit=(k,v)=>console.log('WS_GRASS '+k+' '+JSON.stringify(v))
 for(const kind of ['pointerdown','pointermove','pointerup','pointercancel','click']){
  document.addEventListener(kind,e=>{
   const h=c.c03ReadOnly
   emit('touch',{n:n(),kind,key:key(e.target),under:key(document.elementFromPoint(e.clientX,e.clientY)),id:e.pointerId,
    touch:e.pointerType,trusted:e.isTrusted,x:e.clientX,y:e.clientY,p:h.p,ground:h.grounded,dialog:!!$('dialog[open]'),
    buttons:face(),anim:h.anim,pose:h.pose,action:h.action})
  },{capture:true,passive:true})
 }
 for(const k of ['keydown','keyup'])document.addEventListener(k,()=>emit('keyboard',{kind:k}),{capture:true,passive:true})
 new MutationObserver(()=>emit('notice',{n:n(),p:c.c03ReadOnly.p,text:toast.textContent.slice(0,98),style:toast.style.opacity})).observe(toast,{childList:true,characterData:true,subtree:true})
 emit('onAttach',{n:n(),text:toast.textContent.slice(0,98),style:toast.style.opacity})
 let prev=-1
 function monitor(){
  const t=n()
  if(t!==prev){
   prev=t
   const a=c.__p0SealedRead(),s=c.__p0SolverRead(),g=c.__p0Guard53(),h=c.c03ReadOnly
   const y=JSON.parse(d.m02UnifiedYard),b=y.receiver
   emit('frame',{n:t,p:h.p,anim:h.anim,action:h.action,pose:h.pose,ground:h.grounded,busy:h.busy,controlYaw:h.controlYaw,modelYaw:h.modelYaw,
    cap:d.m02AvatarCollider==='true',phase:d.m02RidePhase,buttons:face(),jumpBox:box($('#jump')),runBox:box($('#run')),rBox:box($('#R')),
    wingPct:num('#wings'),energyPct:num('#bar'),colliders:h.colliders,bodies:h.bodies,bones:h.bones,clips:h.clips.length,
    sealed:a,solver:s,guard:g,local:c.__p0LocalRead?.()??null,query56:c.__p0Query56?.()??null,
    level:$('#en').textContent,dialog:!!$('dialog[open]'),stick:box(stick),axis:stick.firstElementChild.style.transform,
    hp:$('#hp').style.width,
    closed:[b.closed,b.bufferEnabled,b.bufferSolid,!b.authority,!y.routeGrant,!b.donorMounted],
    quality:$('#quality').selectedIndex,adaptive:$('#adaptive').checked,size:[c.width,c.height]})
  }
  requestAnimationFrame(monitor)
 }
 monitor()
 return {ready:document.body.dataset.ready,coarse:matchMedia('(pointer:coarse)').matches,multi:navigator.maxTouchPoints,
  gl:!!c.getContext('webgl2'),css:[...document.styleSheets].some(s=>[...s.cssRules].some(r=>r.selectorText?.includes('data-m02-shaft')&&r.selectorText?.includes('auto')&&r.style?.minWidth?.includes('6em')))}
}
const survey=fs.readFileSync(path.join(here,'survey.json'))
assert.equal(sha(survey),origin.surveySHA)
const {grid,route:limits}=JSON.parse(survey)
assert.deepEqual(limits.x,[-3,3]);assert.deepEqual(limits.z,[78,116])
const estimate=v=>{
 const [x,y,z]=v.p
 const i=Math.min(46,Math.max(0,Math.floor(z)-70)),j=Math.min(9,Math.max(0,Math.floor(x)+5))
 const u=x+5-j,w=z-70-i
 const h=k=>grid[k][j+1]*(1-u)+grid[k][j+2]*u
 return y-(h(i)*(1-w)+h(i+1)*w)
}
const safeView=v=>v.quality===2&&!v.adaptive&&v.hp==='100%'&&v.size.join(',')==='800,400'&&
 v.sealed.buffers.join(',')==='true,true'&&v.closed.length===6&&v.closed.every(Boolean)&&v.phase==='walk'&&
 v.guard.vehicles===5&&v.guard.lifts===2&&v.guard.owned===7784&&v.cap&&!v.busy&&!v.dialog&&
 v.level.startsWith('L0')&&v.p.every(Number.isFinite)&&Math.abs(v.p[0])<=3&&v.p[2]>=78&&v.p[2]<=116&&v.p[1]>=3&&v.p[1]<28
const readyFeet=v=>safeView(v)&&v.ground&&v.stick?.[4]&&!v.axis&&v.anim==='idle'
const risk=v=>!safeView(v)
const frames=[]
const waitFor=(label,pred,limit=330000)=>new Promise((resolve,reject)=>{
 const cleanup=()=>{clearTimeout(timer);react=()=>{}}
 const timer=setTimeout(()=>{cleanup();reject(Error('frame deadline '+label))},Math.max(1000,Math.min(limit,1240000-ms())))
 react=()=>{
  if(!frame||!pred(frame))return
  cleanup()
  mark(label,{n:frame.n,p:frame.p,distance:dist(frame.p),ground:frame.ground,anim:frame.anim,pose:frame.pose,wing:frame.wingPct,energy:frame.energyPct,surveyAGL:estimate(frame),active:frame.sealed.active,fallback:frame.sealed.fallback})
  resolve(frame)
 }
 react()
})
async function open(){
 mark('start',{baseline:origin.previous,high:true,fresh:!fs.existsSync(parent),profile:info.profile,web:expected,source:info.qaSource,launcher:info.launcher})
 app=await openWorld({high:true,test});ctx=app.ctx;page=app.page
 assert(app.fresh&&ctx.browser().version()===origin.oldVersion&&page.url()===entry&&app.seen.has(info.entry)&&app.seen.has(info.css)&&fs.readdirSync(parent).join(',')===info.profile)
 page.setDefaultTimeout(135000)
 mark('opened',{fresh:app.fresh,entry:page.url()===entry,profileOnly:true,browser:ctx.browser().version(),files:app.seen.size,css:app.seen.has(info.css)})
 page.on('framenavigated',f=>{if(f===page.mainFrame())navigations++})
 page.on('download',()=>downloads++)
 page.on('filechooser',()=>filesChosen++)
 page.on('pageerror',e=>mark('runtime',{message:safe(e)}))
 page.on('console',m=>{
  const k=m.text().match(/^WS_GRASS (\w+) (.+)$/)
  if(!k)return
  const v=JSON.parse(k[2]);mark(k[1],v,k[1]==='frame'||k[1]==='touch')
  if(k[1]==='frame'){frame=v;frames.push({...v,ms:ms()});react()}
 })
 cdp=await ctx.newCDPSession(page)
 const report=await page.evaluate(observe)
 mark('ready',report);assert(report.ready==='1'&&report.gl&&report.css&&report.coarse&&report.multi>=1)
 const at=await waitFor('meadow',v=>v.n>=24&&readyFeet(v),230000)
 assert(dist(at.p)<.08&&Math.abs(at.p[1]-center[1])<.1&&Math.abs(estimate(at))<.08)
 assert(at.rBox?.[4]&&at.jumpBox?.[4]&&at.runBox?.[4]&&at.buttons.jump==='跃'&&at.buttons.r===''&&at.wingPct>99)
 assert(at.sealed.fallback===''&&!at.guard.fallbacks&&!at.solver.bypass&&at.local&&at.query56)
 return at
}
const liftFinger=async()=>{if(contact){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});contact=false}}
async function hold(which,v,dy=0){
 assert(!contact&&v[which]?.[4])
 const [x,cy,w,h]=v[which],y=cy+dy
 assert(Math.abs(dy)<.41*Math.min(w,h))
 const key=which==='stick'?'stick':'run'
 const verified=await page.evaluate(({x,y,key})=>{
  const b=document.getElementById(key),p=document.elementFromPoint(x,y)
  return b.contains(p)&&!b.disabled&&b.checkVisibility({opacityProperty:true,visibilityProperty:true})
 },{x,y,key})
 assert(verified,'held input not visible: '+key)
 mark('contact',{key,n:frame.n,x,y,offset:dy,verified})
 contact=true
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:44}]})
}
const previous=v=>frames[frames.length-2]
const velocity=v=>{
 const a=previous(v),f=60/(v.n-a.n)
 return v.p.map((q,i)=>(q-a.p[i])*f)
}
const slow=v=>{const [x,,z]=velocity(v);return Math.hypot(x,z)<1.25}
async function brake(v){
 // One in-gesture reverse deflection to brake over surveyed land, never another takeoff.
 const [x,y]=v.stick
 mark('brakeRequest',{n:v.n,x,y:y+40})
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+40,id:44}]})
 const stop=await waitFor('brakeRelease',q=>risk(q)||q.ground||q.p[2]<81||q.n-v.n>=30||
   (q.n>v.n&&velocity(q)[2]>=-9.5&&q.axis.endsWith(', 39px)')),180000)
 await liftFinger()
 assert(!risk(stop))
 const still=await waitFor('braked',q=>risk(q)||q.ground||q.n-stop.n>=168||
   (!q.axis&&q.n>=stop.n+30&&slow(q)),315000)
 assert(!risk(still)&&!still.axis&&slow(still))
 return still
}
async function down(at){
 assert(at.buttons.run==='俯冲'&&at.runBox?.[4]&&at.buttons.r==='收翼'&&slow(at))
 assert(at.p[2]>=79&&at.p[2]<=97&&Math.abs(at.p[0])<2.8)
 await hold('runBox',at)
 const begin=frame.n
 // Estimate stopping distance from measured descent and stock brakeTau. Terrain is
 // a planning aid only. Release early and use actual grounded + animation for contact.
 const lift=await waitFor('diveRelease',v=>risk(v)||v.ground||v.n-begin>150||
   (v.n>begin&&estimate(v)+Math.min(0,velocity(v)[1])*.55<5.2),270000)
 await liftFinger()
 assert(!risk(lift))
 const coast=await waitFor('nearLand',v=>risk(v)||v.ground||v.n-lift.n>=156||
   (v.n>=lift.n+12&&estimate(v)<5.7&&Math.abs(velocity(v)[1])<3.2),320000)
 assert(!risk(coast))
 return coast
}
async function route(){
 const at=await open()
 await tap('#R')
 const up=await waitFor('powered',v=>risk(v)||v.n>at.n+96||(!v.ground&&v.buttons.r==='收翼'&&v.anim==='flight'),195000)
 assert(!risk(up)&&!up.ground&&up.anim==='flight'&&up.buttons.r==='收翼'&&up.buttons.run==='俯冲'&&up.runBox?.[4])
 await hold('stick',up,-40)
 const n0=frame.n
 const turn=await waitFor('forwardLimit',v=>risk(v)||v.ground||v.n-n0>174||Math.abs(v.p[0])>2.2||
   v.p[2]<center[2]-24.65,320000)
 assert(!risk(turn)&&!turn.ground&&turn.buttons.r==='收翼')
 const braked=await brake(turn)
 let descent=braked
 if(!braked.ground&&estimate(braked)>6)descent=await down(braked)
 assert(safeView(descent)&&descent.rBox?.[4]&&descent.buttons.r==='收翼'&&
   (descent.ground||slow(descent)&&estimate(descent)<7))
 await tap('#R')
 const fold=await waitFor('folded',v=>risk(v)||v.n>descent.n+102||v.buttons.r!=='收翼',240000)
 assert(!risk(fold)&&fold.buttons.r!=='收翼')
 const contact=await waitFor('groundContact',v=>risk(v)||v.n>fold.n+192||v.ground,350000)
 assert(safeView(contact)&&contact.ground)
 const land=await waitFor('groundRest',v=>risk(v)||v.n>=contact.n+12&&readyFeet(v),185000)
 assert(readyFeet(land)&&land.buttons.jump==='跃'&&Math.abs(estimate(land))<.32)
 // Walk back up the meadow towards spawn, away from the lake. Do not teleport.
 await hold('stick',land,40)
 const beforeWalk=frame.n
 const stop=await waitFor('walkRelease',v=>risk(v)||v.n-beforeWalk>102||dist(v.p,land.p)>1.35,210000)
 await liftFinger()
 assert(!risk(stop)&&stop.n-beforeWalk<=102)
 const rest=await waitFor('walkRest',v=>risk(v)||v.n>=stop.n+12&&readyFeet(v),185000)
 assert(readyFeet(rest)&&rest.p[2]-land.p[2]>1.3&&Math.abs(estimate(rest))<.32)
 assert(!app.errors.length&&!filesChosen&&!downloads&&!navigations)
 mark('complete',{files:app.seen.size,errors:app.errors.length,filesChosen,downloads,navigations})
}
try{await route()}
catch(e){mark('hold',{reason:safe(e),line:String(e.stack).match(/grass\.mjs:(\d+)/)?.[1],n:frame?.n});process.exitCode=2}
finally{
 if(contact)await liftFinger().catch(()=>{})
 if(ctx)await ctx.close()
 mark('closed',{closed:!!ctx&&page.isClosed(),disconnected:!!ctx&&!ctx.browser()?.isConnected(),
  exportsMade:fs.existsSync(path.join(dir,'Downloads','WindStars')),expectedOnly:fs.existsSync(parent)&&fs.readdirSync(parent).join(',')===info.profile,
  errors:app?.errors.length,navigations,filesChosen,downloads})
 fs.closeSync(fd)
}
