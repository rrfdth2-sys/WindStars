// Unmodified launcher and product. A single retained QA profile, no game or storage setters.
// Standing jump, real R, R fold into glide, natural landing, then walking. No map used here.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {homedir}from'node:os'
import {fileURLToPath,pathToFileURL}from'node:url'
import {createHash}from'node:crypto'
process.umask(0o077)
const [work,browser,runtime,seed]=process.argv.slice(2).map(p=>path.resolve(p))
const here=path.dirname(fileURLToPath(import.meta.url))
const origin=JSON.parse(fs.readFileSync(path.join(here,'origin.json'))),info=origin.info
const boot=path.join(runtime,'P1-Driving-QA','driving.mjs')
const sha=b=>createHash('sha256').update(b).digest('hex')
assert.equal(sha(fs.readFileSync(boot)),info.launcher)
assert.equal(sha(fs.readFileSync(browser)),info.chromium)
assert.equal(homedir(),seed)
const parent=path.join(seed,'.local','share','WindStars'),dir=path.join(parent,info.profile)
assert(fs.existsSync(path.join(dir,'Profile','Default')))
assert.equal(sha(fs.readFileSync(path.join(seed,'island.jsonl'))),origin.previousOrigin)
assert.equal(sha(fs.readFileSync(path.join(dir,'Profile','Default','Local Storage','leveldb','000003.log'))),origin.singleLogSHA)
const {openWorld,entry,expected}=await import(pathToFileURL(boot))
assert.equal(expected,info.web)
const center=[-72,40,-86],dist=(p,q=center)=>Math.hypot(p[0]-q[0],p[2]-q[2])
const test={browser,directory:dir,viewport:{width:800,height:400},touch:true,args:[
 '--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run']}

const started=Date.now(),ms=()=>Date.now()-started
const fd=fs.openSync(path.join(work,'wing.jsonl'),'wx',0o600)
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
 const emit=(k,v)=>console.log('WS_WING '+k+' '+JSON.stringify(v))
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
   emit('frame',{n:t,p:h.p,anim:h.anim,action:h.action,pose:h.pose,ground:h.grounded,busy:h.busy,
    cap:d.m02AvatarCollider==='true',phase:d.m02RidePhase,buttons:face(),jumpBox:box($('#jump')),rBox:box($('#R')),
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
const safeView=v=>v.quality===2&&!v.adaptive&&v.hp==='100%'&&v.size.join(',')==='800,400'&&
 v.sealed.buffers.join(',')==='true,true'&&v.closed.length===6&&v.closed.every(Boolean)&&v.phase==='walk'&&
 v.guard.vehicles===5&&v.guard.lifts===2&&v.guard.owned===7784&&v.cap&&!v.busy&&!v.dialog&&
 v.level.startsWith('L+1')&&Math.abs(v.p[1]-40)<.16&&dist(v.p)<7
const readyFeet=v=>safeView(v)&&v.ground&&v.stick?.[4]&&!v.axis&&v.anim==='idle'
const risk=v=>dist(v.p)>=7||v.p[1]<39.82||v.p[1]>47.5||!v.cap||v.busy||v.dialog
const frames=[]
const waitFor=(label,pred,limit=330000)=>new Promise((resolve,reject)=>{
 const cleanup=()=>{clearTimeout(timer);react=()=>{}}
 const timer=setTimeout(()=>{cleanup();reject(Error('frame deadline '+label))},Math.max(1000,Math.min(limit,1240000-ms())))
 react=()=>{
  if(!frame||!pred(frame))return
  cleanup()
  mark(label,{n:frame.n,p:frame.p,distance:dist(frame.p),ground:frame.ground,anim:frame.anim,pose:frame.pose,wing:frame.wingPct,energy:frame.energyPct})
  resolve(frame)
 }
 react()
})
async function open(){
 mark('start',{priorTrace:origin.priorTrace,singleLogSHA:origin.singleLogSHA,high:true,fresh:!fs.existsSync(parent),profile:info.profile,web:expected,source:info.qaSource,launcher:info.launcher})
 app=await openWorld({high:true,test});ctx=app.ctx;page=app.page
 assert(!app.fresh&&ctx.browser().version()===origin.oldVersion&&page.url()===entry&&app.seen.has(info.entry)&&app.seen.has(info.css)&&fs.readdirSync(parent).join(',')===info.profile)
 page.setDefaultTimeout(135000)
 mark('opened',{fresh:app.fresh,entry:page.url()===entry,profileOnly:true,browser:ctx.browser().version(),files:app.seen.size,css:app.seen.has(info.css)})
 page.on('framenavigated',f=>{if(f===page.mainFrame())navigations++})
 page.on('download',()=>downloads++)
 page.on('filechooser',()=>filesChosen++)
 page.on('pageerror',e=>mark('runtime',{message:safe(e)}))
 page.on('console',m=>{
  const k=m.text().match(/^WS_WING (\w+) (.+)$/)
  if(!k)return
  const v=JSON.parse(k[2]);mark(k[1],v,k[1]==='frame'||k[1]==='touch')
  if(k[1]==='frame'){frame=v;frames.push({...v,ms:ms()});react()}
 })
 cdp=await ctx.newCDPSession(page)
 const report=await page.evaluate(observe)
 mark('ready',report);assert(report.ready==='1'&&report.gl&&report.css&&report.coarse&&report.multi>=1)
 const at=await waitFor('readyOnIsland',v=>v.n>=24&&readyFeet(v),230000)
 assert(dist(at.p,[origin.savedXZ[0],40,origin.savedXZ[1]])<.15&&dist(at.p)<origin.maxApproachRadius)
 assert(at.rBox?.[4]&&at.jumpBox?.[4]&&at.buttons.jump==='跃'&&at.buttons.r===''&&at.wingPct>99)
 assert(at.sealed.fallback===''&&!at.guard.fallbacks&&!at.solver.bypass&&at.local&&at.query56)
 return at
}
const liftFinger=async()=>{if(contact){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});contact=false}}
async function walk(at){
 assert(readyFeet(at)&&dist(at.p)<5.6)
 const [sx,sy,w,h]=at.stick
 // Aim at the known interior. At the exact centre the fixed heading is north.
 const d=dist(at.p),rad=Math.round(Math.min(w,h)*.36)
 const x=sx+Math.round(d>.25?(center[0]-at.p[0])*rad/d:0),y=sy+Math.round(d>.25?(center[2]-at.p[2])*rad/d:-rad)
 assert(Math.hypot(x-sx,y-sy)<=.4*Math.min(w,h))
 mark('stick',{n:at.n,origin:at.p,sx,sy,x,y})
 contact=true
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:44}]})
 const stop=await waitFor('walkRelease',v=>risk(v)||v.n-at.n>96||dist(v.p,at.p)>1.35,260000)
 await liftFinger()
 assert(!risk(stop)&&stop.n-at.n<=96)
 const rest=await waitFor('walkRest',v=>risk(v)||v.n>=stop.n+12&&readyFeet(v),160000)
 assert(readyFeet(rest)&&dist(rest.p,at.p)>1.35)
}
async function route(){
 const at=await open()
 await tap('#jump')
 const jump=await waitFor('jumpAir',v=>risk(v)||v.n>at.n+60||(!v.ground&&v.p[1]>40.28),165000)
 assert(!risk(jump)&&!jump.ground&&jump.p[1]>40.28)
 const touchdown=await waitFor('jumpContact',v=>risk(v)||v.n>jump.n+130||v.ground,320000)
 assert(safeView(touchdown)&&touchdown.ground)
 const stance=await waitFor('jumpRest',v=>risk(v)||v.n>=touchdown.n+12&&readyFeet(v),160000)
 assert(readyFeet(stance)&&dist(stance.p)<1.95&&stance.rBox?.[4]&&stance.buttons.r==='')
 await tap('#R')
 const up=await waitFor('powered',v=>risk(v)||v.n>stance.n+85||(!v.ground&&v.buttons.r==='收翼'&&v.anim==='flight'),200000)
 assert(!risk(up)&&!up.ground&&up.anim==='flight'&&up.buttons.r==='收翼')
 const fold=await waitFor('beforeFold',v=>risk(v)||v.n>up.n+60||v.p[1]>42.3&&v.n>=up.n+18,200000)
 assert(!risk(fold)&&fold.rBox?.[4]&&fold.buttons.r==='收翼')
 await tap('#R')
 // No further input until natural touchdown, regardless of the counter outcome.
 const descent=await waitFor('folded',v=>risk(v)||v.n>fold.n+96||v.buttons.r!=='收翼',230000)
 assert(!risk(descent)&&descent.buttons.r!=='收翼')
 const grounded=await waitFor('wingContact',v=>risk(v)||v.n>descent.n+180||v.ground,400000)
 assert(safeView(grounded)&&grounded.ground)
 const land=await waitFor('wingRest',v=>risk(v)||v.n>=grounded.n+12&&readyFeet(v),200000)
 assert(readyFeet(land)&&land.buttons.jump==='跃')
 await walk(land)
 assert(!app.errors.length&&!filesChosen&&!downloads&&!navigations)
 mark('complete',{files:app.seen.size,errors:app.errors.length,filesChosen,downloads,navigations})
}
try{await route()}
catch(e){mark('hold',{reason:safe(e),line:String(e.stack).match(/wing\.mjs:(\d+)/)?.[1],n:frame?.n});process.exitCode=2}
finally{
 if(contact)await liftFinger().catch(()=>{})
 if(ctx)await ctx.close()
 mark('closed',{closed:!!ctx&&page.isClosed(),disconnected:!!ctx&&!ctx.browser()?.isConnected(),
  exportsMade:fs.existsSync(path.join(dir,'Downloads','WindStars')),expectedOnly:fs.existsSync(parent)&&fs.readdirSync(parent).join(',')===info.profile,
  errors:app?.errors.length,navigations,filesChosen,downloads})
 fs.closeSync(fd)
}
