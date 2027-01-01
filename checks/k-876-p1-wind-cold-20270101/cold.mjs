// One cold boot of the verified, previously closed QA session. Read-only observation.
// Only trusted map tabs and the original walking stick. No teleport, restore calls or storage writes by this driver.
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
assert.equal(sha(fs.readFileSync(path.join(seed,'island.jsonl'))),origin.oldTrace)
assert.equal(sha(fs.readFileSync(path.join(dir,'Profile','Default','Local Storage','leveldb','000003.log'))),origin.singleLogSHA)
const {openWorld,entry,expected}=await import(pathToFileURL(boot))
assert.equal(expected,info.web)
const root='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
const slot=root+'windstars.save.2',compat=root+'wind-stars-v1'
const visit='windstars.base.trail.wind',star='windstars.base.star.030'
const center=[-72,40,-86],dist=(p,q=center)=>Math.hypot(p[0]-q[0],p[2]-q[2])
const test={browser,directory:dir,viewport:{width:800,height:400},touch:true,args:[
 '--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run']}

const started=Date.now(),ms=()=>Date.now()-started
const fd=fs.openSync(path.join(work,'cold.jsonl'),'wx',0o600)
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
 const $=s=>document.querySelector(s),c=$('#world'),d=c.dataset,stick=$('#stick'),toast=$('#toast')
 const n=()=>c.__p0SealedRead().steps
 const key=t=>{const b=t?.closest?.('button,#stick,canvas')||t;return b?.dataset?.layer||b?.id||b?.tagName||''}
 const box=b=>{
  if(!b?.checkVisibility({opacityProperty:true,visibilityProperty:true}))return null
  const r=b.getBoundingClientRect(),x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2)
  return [x,y,r.width,r.height,b.contains(document.elementFromPoint(x,y))]
 }
 const emit=(k,v)=>console.log('WS_WIND_COLD '+k+' '+JSON.stringify(v))
 for(const kind of ['pointerdown','pointermove','pointerup','pointercancel','click']){
  document.addEventListener(kind,e=>{
   const h=c.c03ReadOnly
   emit('touch',{n:n(),kind,key:key(e.target),under:key(document.elementFromPoint(e.clientX,e.clientY)),id:e.pointerId,
    touch:e.pointerType,trusted:e.isTrusted,x:e.clientX,y:e.clientY,p:h.p,ground:h.grounded,dialog:!!$('dialog[open]')})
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
   emit('frame',{n:t,p:h.p,anim:h.anim,ground:h.grounded,busy:h.busy,cap:d.m02AvatarCollider==='true',phase:d.m02RidePhase,
    level:$('#en').textContent,dialog:!!$('dialog[open]'),stick:box(stick),axis:stick.firstElementChild.style.transform,
    reward:$('#count').textContent,limit:$('#count').nextElementSibling.textContent.trim(),
    hud:$('#count').checkVisibility({opacityProperty:true,visibilityProperty:true}),wing:$('#wings').style.width,hp:$('#hp').style.width,
    solver:[s.steps,s.restored,s.bypass],guard:[g.owned,g.vehicles,g.lifts],buffers:a.buffers,
    closed:[b.closed,b.bufferEnabled,b.bufferSolid,!b.authority,!y.routeGrant,!b.donorMounted],unsafe:a.fallback||g.fallbacks||false,
    quality:$('#quality').selectedIndex,adaptive:$('#adaptive').checked,size:[c.width,c.height]})
  }
  requestAnimationFrame(monitor)
 }
 monitor()
 return {ready:document.body.dataset.ready,coarse:matchMedia('(pointer:coarse)').matches,multi:navigator.maxTouchPoints,
  gl:!!c.getContext('webgl2'),css:[...document.styleSheets].some(s=>[...s.cssRules].some(r=>r.selectorText?.includes('data-m02-shaft')&&r.selectorText?.includes('auto')&&r.style?.minWidth?.includes('6em')))}
}
function saveInfo(k,value){
 const sig={key:k===slot?'v2':'mirror',len:Buffer.byteLength(value),sha256:sha(value)},v=JSON.parse(value)
 if(k===compat)return{...sig,open:v.open,found:v.found}
 const {clock,position,...stable}=v
 assert.equal(JSON.stringify(v),value)
 const hash=x=>sha(JSON.stringify(x))
 return{...sig,rewardSHA:hash(origin.rewardKeys.map(k=>v[k])),stableSHA:hash(stable),
   fieldSHA:Object.fromEntries(origin.rewardKeys.map(k=>[k,hash(v[k])])),
   xz:position?[position.xyz[0],position.xyz[2]+115]:null,yaw:position?.yaw,
   version:v.saveSchemaVersion,stars:v.stars,visits:v.visits,open:v.unlocked,quests:v.quests.length,items:v.items.length,
   layer:v.position?.layer,region:v.position?.region}
}
const changed=e=>{
 if(!e.storageId.isLocalStorage||![slot,compat].includes(e.key))return
 assert.equal(new URL(e.storageId.securityOrigin).origin,new URL(entry).origin)
 if(e.newValue===undefined){mark('removed',{key:e.key===slot?'v2':'mirror'});return}
 mark('write',{...saveInfo(e.key,e.newValue),before:e.oldValue===undefined?null:sha(e.oldValue)})
}
const checkSave=async stage=>{
 const raw=await page.evaluate(([slot,mirror])=>{
  const q=document.querySelector('#world')
  return{n:q.__p0SealedRead().steps,main:localStorage.getItem(slot),mirror:localStorage.getItem(mirror),
   backup:localStorage.getItem(slot.replace('windstars.save.2','windstars.backup.import'))!==null,
   pre2:localStorage.getItem(slot.replace('windstars.save.2','windstars.backup.pre2'))!==null,
   count:document.querySelector('#count').textContent}
 },[slot,compat])
 const main=saveInfo(slot,raw.main),legacy=saveInfo(compat,raw.mirror)
 mark('saved',{stage,n:raw.n,main,legacy,count:raw.count,backup:raw.backup,pre2:raw.pre2})
 assert(!raw.backup&&!raw.pre2&&main.version===2&&main.quests===0&&main.items===0)
 assert.deepEqual(main.open,['windstars.base.site.meadow'])
 assert.deepEqual(main.stars,[star]);assert.deepEqual(main.visits,[visit])
 assert.equal(main.layer,'L+1');assert.equal(main.region,origin.v2.region)
 assert.deepEqual(legacy,origin.mirror)
 assert.equal(main.rewardSHA,origin.rewardSHA)
 assert.deepEqual(main.fieldSHA,origin.fieldSHA)
 assert.equal(raw.count,'1')
 return raw.n
}
const good=v=>v.quality===2&&!v.adaptive&&!v.unsafe&&v.hp==='100%'&&v.size.join(',')==='800,400'&&
 v.buffers.join(',')==='true,true'&&v.closed.every(Boolean)&&v.closed.length===6&&v.guard.join(',')==='7784,5,2'&&
 v.solver.join(',')===[v.n,v.n,0].join(',')&&v.phase==='walk'&&v.cap&&!v.busy
const free=v=>good(v)&&v.ground&&!v.dialog&&v.stick?.[4]&&!v.axis&&v.anim==='idle'
const island=v=>good(v)&&v.level.startsWith('L+1')&&Math.abs(v.p[1]-40)<.16&&dist(v.p)<8.5
const frames=[]
const waitFor=(label,pred,limit=330000)=>new Promise((resolve,reject)=>{
 const cleanup=()=>{clearTimeout(timer);react=()=>{}}
 const timer=setTimeout(()=>{cleanup();reject(Error('frame deadline '+label))},Math.max(1000,Math.min(limit,1240000-ms())))
 react=()=>{
  if(!frame||!pred(frame))return
  cleanup()
  mark(label,{n:frame.n,p:frame.p,distance:dist(frame.p),ground:frame.ground,count:frame.reward,anim:frame.anim})
  resolve(frame)
 }
 react()
})
async function open(){
 mark('start',{oldTrace:origin.oldTrace,singleLogSHA:origin.singleLogSHA,high:true,fresh:!fs.existsSync(parent),profile:info.profile,web:expected,source:info.qaSource,launcher:info.launcher})
 app=await openWorld({high:true,test});ctx=app.ctx;page=app.page
 assert(!app.fresh&&ctx.browser().version()===origin.oldVersion&&page.url()===entry&&app.seen.has(info.entry)&&app.seen.has(info.css)&&fs.readdirSync(parent).join(',')===info.profile)
 page.setDefaultTimeout(135000)
 mark('opened',{fresh:app.fresh,entry:page.url()===entry,profileOnly:true,browser:ctx.browser().version(),files:app.seen.size,css:app.seen.has(info.css)})
 page.on('framenavigated',f=>{if(f===page.mainFrame())navigations++})
 page.on('download',()=>downloads++)
 page.on('filechooser',()=>filesChosen++)
 page.on('pageerror',e=>mark('runtime',{message:safe(e)}))
 page.on('console',m=>{
  const k=m.text().match(/^WS_WIND_COLD (\w+) (.+)$/)
  if(!k)return
  const v=JSON.parse(k[2]);mark(k[1],v,k[1]==='frame'||k[1]==='touch')
  if(k[1]==='frame'){frame=v;frames.push({...v,ms:ms()});react()}
 })
 cdp=await ctx.newCDPSession(page)
 for(const type of ['domStorageItemAdded','domStorageItemUpdated','domStorageItemRemoved'])cdp.on('DOMStorage.'+type,changed)
 await cdp.send('DOMStorage.enable')
 const report=await page.evaluate(observe)
 mark('ready',report);assert(report.ready==='1'&&report.gl&&report.css&&report.coarse&&report.multi>=1)
 const recovered=await waitFor('restored',v=>v.n>=24&&free(v),230000)
 assert(island(recovered)&&recovered.reward==='1'&&dist(recovered.p)<1.8)
 assert(dist(recovered.p,origin.lastAvatar)<.15&&recovered.limit==='/ 30')
 await checkSave('beforeInput')
}

const active='#layerNav button[data-layer][aria-pressed="true"]'
async function chart(){
 await tap('#map')
 await page.locator('#wayFast[aria-pressed="true"]').waitFor({state:'visible'})
 const layer=await page.locator(active).getAttribute('data-layer')
 mark('chart',{layer,text:await page.locator('#title').innerText()})
 return layer
}
async function card(stage,number){
 const c=page.locator('#trailCard')
 await c.waitFor({state:'visible'})
 await c.scrollIntoViewIfNeeded()
 const data=await c.evaluate(node=>{
  const b=node.getBoundingClientRect(),x=Math.round(b.x+b.width/2),y=Math.round(b.y+b.height/2)
  const tab=document.querySelector('#layerNav button[aria-pressed="true"]')
  return{layer:tab?.dataset.layer,n:document.querySelector('#world').__p0SealedRead().steps,
   text:node.innerText,visible:node.checkVisibility({opacityProperty:true,visibilityProperty:true}),
   hit:node.contains(document.elementFromPoint(x,y)),center:[x,y],open:!!document.querySelector('dialog[open]')}
 })
 mark('journey',{stage,...data})
 assert(data.open&&data.visible&&data.hit&&data.layer==='L0'&&data.text.includes('循星之旅')&&data.text.includes(number+' / 7'))
}
const liftFinger=async()=>{if(contact){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});contact=false}}
async function walk(tag,away,id){
 const from=frame
 assert(island(from)&&free(from))
 const [sx,sy,w,h]=from.stick
 const target=away?[-72,40,-78.8]:center
 const m=dist(from.p,target),rad=Math.round(Math.min(w,h)*.36)
 const x=sx+Math.round((target[0]-from.p[0])*rad/m),y=sy+Math.round((target[2]-from.p[2])*rad/m)
 assert(Math.hypot(x-sx,y-sy)<=.4*Math.min(w,h))
 mark('stick',{leg:tag,n:from.n,origin:from.p,sx,sy,x,y})
 // The stick responds to a fresh finger pressed off-centre. No frame or clock changes.
 contact=true
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id}]})
 const stop=await waitFor(tag+'-release',v=>!island(v)||v.n-from.n>190||
   (away?dist(v.p)>6.04:(dist(v.p)<1.35||v.p[2]<-86)),595000)
 await liftFinger()
 assert(island(stop)&&stop.n-from.n<=190)
 const rest=await waitFor(tag+'-rest',v=>v.n>=stop.n+12&&free(v),180000)
 assert(island(rest)&&rest.reward==='1')
 if(away)assert(dist(rest.p)>6&&dist(rest.p)<8.5)
 else assert(dist(rest.p)<1.8)
 return rest
}
async function progress(stage){
 assert.equal(await chart(),'L+1')
 const at=await checkSave(stage)
 await tap('button[data-layer="L0"]')
 await page.locator('button[data-layer="L0"][aria-pressed="true"]').waitFor({state:'visible'})
 await card(stage,1)
 return at
}
async function route(){
 await open()
 const mapN=await progress('restored')
 await tap('#close')
 const ready=await waitFor('resume',v=>v.n>mapN&&free(v),170000)
 assert(island(ready)&&dist(ready.p)<1.8&&ready.reward==='1')
 await walk('leave',true,22)
 await checkSave('outside')
 await walk('return',false,23)
 await checkSave('backOnFoot')
 await progress('revisit')
 assert(!app.errors.length&&!filesChosen&&!downloads&&!navigations)
 mark('complete',{revisit:true,files:app.seen.size,errors:app.errors.length,filesChosen,downloads,navigations})
}
try{await route()}
catch(e){mark('hold',{reason:safe(e),line:String(e.stack).match(/cold\.mjs:(\d+)/)?.[1],n:frame?.n});process.exitCode=2}
finally{
 if(contact)await liftFinger().catch(()=>{})
 if(ctx)await ctx.close()
 mark('closed',{closed:!!ctx&&page.isClosed(),disconnected:!!ctx&&!ctx.browser()?.isConnected(),
  exportsMade:fs.existsSync(path.join(dir,'Downloads','WindStars')),expectedOnly:fs.existsSync(parent)&&fs.readdirSync(parent).join(',')===info.profile,
  errors:app?.errors.length,navigations,filesChosen,downloads})
 fs.closeSync(fd)
}
