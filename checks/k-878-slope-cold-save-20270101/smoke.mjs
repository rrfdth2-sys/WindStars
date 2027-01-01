import {setTimeout as poll} from 'node:timers/promises'
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
process.umask(0o077)
const [dir,browser,app,proof]=process.argv.slice(2,6).map(v=>path.resolve(v))
const hash=b=>createHash('sha256').update(b).digest('hex')
const boot=path.join(app,'play.mjs')
const {openWorld,entry,expected,validate}=await import(pathToFileURL(boot))
const meta=JSON.parse(fs.readFileSync(path.join(proof,'launcher.json')))
assert.equal(expected,meta.web)
assert.equal(expected,'781bdc8e9b83e1d8d3b1b0cc7d8eeadac86451729c1a91cbcfea27db0089ac62')
assert.equal(hash(fs.readFileSync(boot)),meta.launcher)
assert.equal(hash(fs.readFileSync(browser)),meta.chromium)
assert.equal(process.env.HOME,dir)
const parent=path.join(dir,'.local','share','WindStars')
const directory=path.join(parent,meta.profile)
assert(fs.lstatSync(path.join(directory,'Profile','Default')).isDirectory())
const test={browser,directory,viewport:{width:800,height:400},touch:true,args:[
 '--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run']}
const round=Number(process.argv[6])
assert(round===1||round===2)
const prior=JSON.parse(fs.readFileSync(path.join(dir,'disk-'+(round-1)+'.json')))
const previous=JSON.parse(fs.readFileSync(path.join(dir,'lease.json'))).previous
assert.equal(entry,'https://appassets.androidplatform.net/index.html')
const prefix='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
const slot=prefix+'windstars.save.2'
const keys=[slot,prefix+'wind-stars-v1','windstars.u01-g-copy-v2.wayfinding.1']
const started=Date.now(),ms=()=>Date.now()-started
const p={scope:'878 Silver return, same-origin resume and natural saves. Linux Chromium SwiftShader.',
 round,previousDisk:prior.sha256,source:meta.source,web:expected,boot:hash(fs.readFileSync(boot)),driver:hash(fs.readFileSync(new URL(import.meta.url))),
 viewport:test.viewport,events:[],touch:[],frames:[],errors:[],runs:[],documents:0,outcome:'OPEN'}
let ctx,page,opened,doc=0,bootId=0,responding=false,firstFrame=0
const write=()=>{
 const f=path.join(dir,'receipt-'+round+'.json')
 fs.writeFileSync(f+'.part',JSON.stringify(p)+'\n')
 fs.renameSync(f+'.part',f)
}
const mark=(name,data={})=>{p.events.push({name,ms:ms(),doc,...data});write();console.log(name,ms(),JSON.stringify(data).slice(0,162))}
const safe=e=>String(e?.message||e).split('\n')[0].replace(/(?:file:|https?:|[/]workspace[/]|[/]home[/])\S+/g,'[local]').slice(0,170)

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
    floor:y?.grounded,modelYaw:h.modelYaw,controlYaw:h.controlYaw,sealed,cap:d.m02AvatarCollider==='true',phase:d.m02RidePhase,station:d.m02Station,board:d.m02CanBoard==='true',service:d.m02DualActive,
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
 // Passive listeners only. They run after launch. Context shutdown can detach a listener early.
 for(const [target,kind]of [[document,'visibilitychange'],[window,'pagehide']]){
  for(const capture of [true,false]){
   target.addEventListener(kind,event=>{
    const raw=localStorage.getItem('windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.windstars.save.2')
    const s=raw?JSON.parse(raw):null
    console.log('WS_life '+JSON.stringify({kind,capture,trusted:event.isTrusted,hidden:document.hidden,state:document.visibilityState,at:performance.now(),n:c.__p0SealedRead().steps,flow:s?.clock.flow,xz:s&&[s.position.xyz[0],s.position.xyz[2]+115],bytes:raw?new TextEncoder().encode(raw).length:0}))
   },{passive:true,capture})
  }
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
  if(ms()>=485000||ms()-start>=timeout||p.errors.length)throw Error('timeout or page issue '+label)
  await poll(45)
 }
}
const advance=k=>{const n=seen().n;return waitFor(v=>v.n>=n+k,k+24,'advance '+k)}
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
function monitorPage(){
 page.on('console',msg=>{
  const s=msg.text()
  if(s.startsWith('WS_life '))mark('lifecycle',JSON.parse(s.slice(8)))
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
 assert(!opened.fresh&&page.url()===entry&&opened.seen.has('liora.glb')&&opened.seen.has(meta.css)&&opened.seen.has(meta.index))
 assert(ctx.pages().length===1&&fs.readdirSync(parent).join(',')===meta.profile)
 page.setDefaultTimeout(100000)
 monitorPage()
 p.runs.push({bootId,version:ctx.browser().version(),fresh:opened.fresh,files:opened.seen.size,openedAt:ms()})
 cdp=await ctx.newCDPSession(page)
 const mon=(event,z)=>{
  if(z.storageId?.securityOrigin!==new URL(entry).origin||!z.storageId.isLocalStorage||!keys.includes(z.key))return
  const key=keys.indexOf(z.key)
  const info=s=>s?[Buffer.byteLength(s),hash(s)]:null
  const r={event,key,lastObserved:seen()?.n,previous:info(z.oldValue),current:info(z.newValue)}
  if(key===0&&z.newValue){
   const d=JSON.parse(z.newValue)
   if(d.position.region==='windstars.base.site.meadow')r.xz=[d.position.xyz[0],d.position.xyz[2]+115]
   r.layer=d.position.layer
  }
  mark('native-storage-change',r)
 }
 for(const event of ['domStorageItemUpdated','domStorageItemAdded','domStorageItemRemoved'])cdp.on('DOMStorage.'+event,z=>mon(event,z))
 await cdp.send('DOMStorage.enable')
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
 const mode=round===1?'page-first':'context-direct'
 mark('closing',{bootId,mode,n:seen()?.n})
 try{
  if(round===1&&!page.isClosed()){
   const closed=page.waitForEvent('close',{timeout:50000})
   await page.close({runBeforeUnload:true})
   await closed
   mark('window-closed',{closed:page.isClosed()})
  }
 }finally{
  await closing.close()
  responding=false
  if(run){run.closedAt=ms();run.files=opened.seen.size;run.clean=!opened.errors.length}
  p.errors.push(...opened.errors.map(safe))
  mark('closed',{bootId,errors:p.errors.length,closed:page.isClosed(),connected:!!opened.ctx.browser()?.isConnected()})
  assert.equal(p.errors.length,0)
 }
}
async function books(label){
 const read=await page.evaluate(()=>{
  const prefix='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
  return ['windstars.save.2','wind-stars-v1','navigation'].map(k=>localStorage.getItem(k==='navigation'?'windstars.u01-g-copy-v2.wayfinding.1':prefix+k))
 })
 assert(read.every(x=>x!==null),'missing test slot')
 const data=JSON.parse(read[0])
 const first=read.map(v=>[Buffer.byteLength(v),hash(v)])
 const xz=[data.position.xyz[0],data.position.xyz[2]+115]
 mark('storage-check',{xz,label,n:seen().n,fingerprints:read.map(v=>[Buffer.byteLength(v),hash(v)]),version:data.saveSchemaVersion,world:data.worldId,region:data.position.region,layer:data.position.layer,
  visits:data.visits.length,quests:data.quests.length,stars:data.stars.length,items:data.items.length,quality:data.prefs.quality,adaptive:data.prefs.adaptive})
 assert.deepEqual(first.slice(1),prior.fingerprints.slice(1))
 assert(data.position.yaw===0&&data.position.region==='windstars.base.site.meadow'&&data.position.layer==='L0')
 assert(data.worldId==='windstars'&&data.saveSchemaVersion===2&&data.prefs.quality===2&&!data.prefs.adaptive)
 return {first,xz}
}
const flat=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
async function aim(label,x,z,power=.40,depth=.15){
 const stick=await point('#stick'),start=seen()
 const gap=r=>Math.hypot(x-r.p[0],z-r.p[2])
 assert(start.ground&&start.cap&&!start.busy&&gap(start)<2.65)
 for(let turn=0;gap(seen())>depth&&turn<2;turn++){
  const f=seen(),d=gap(f)
  assert(f.ground&&f.cap&&!f.busy&&!f.axis&&!f.dialog&&!f.guide.includes('偏离'))
  const r=.355*Math.min(power,.185+d*.245)
  const pt={id:next(),x:stick.x+stick.w*r*(x-f.p[0])/d,y:stick.y+stick.h*r*(z-f.p[2])/d}
  mark('push',{label,n:f.n,turn,pt,d,from:f.p,x,z})
  try{
   await send('touchStart',[pt])
   await waitFor(q=>{
    assert(q.cap&&!q.busy&&!q.dialog&&!q.rideCSS&&!q.guide.includes('偏离'))
    const dot=(x-q.p[0])*(x-f.p[0])+(z-q.p[2])*(z-f.p[2])
    return q.n>f.n&&(gap(q)<=Math.min(.29,.065+.155*d)||dot<=0||q.n-f.n>=Math.max(68,Math.ceil(108*d)))
   },540,label)
  }finally{await end()}
  await advance(18)
  const endPose=seen()
  mark('release',{label,n:endPose.n,p:endPose.p,ground:endPose.ground,axis:endPose.axis,gap:gap(endPose),guide:endPose.guide})
  assert(endPose.ground&&endPose.cap&&!endPose.busy&&!endPose.axis&&!endPose.guide.includes('偏离'))
 }
 const f=seen()
 mark('leg',{label,start:start.n,n:f.n,d:flat(f.p,start.p),gap:gap(f),p:f.p,guide:f.guide})
 assert(gap(f)<depth+.11)
}
const dist=(xyz,xz)=>Math.hypot(xyz[0]-xz[0],xyz[2]-xz[1])
const still=q=>q.cap&&q.ground&&!q.busy&&!q.axis&&!q.dialog&&!q.rideCSS&&q.anim==='idle'
try{
 const foot=await openDoc()
 const cold=await books('cold')
 const stop=round===1?previous.position:JSON.parse(fs.readFileSync(path.join(dir,'receipt-1.json'))).events.find(z=>z.name==='ready-to-close').p
 mark('restore',{n:foot.n,p:foot.p,layer:foot.level,priorXZ:prior.latest.xz,fromDiskXZ:dist(foot.p,prior.latest.xz),fromStopXZ:flat(foot.p,stop),fromStopY:foot.p[1]-stop[1],fromColdSaveXZ:dist(foot.p,cold.xz)})
 assert(foot.level.startsWith('L0')&&still(foot)&&dist(foot.p,prior.latest.xz)<.08)
 assert(foot.stick&&foot.ui[0]==='hit'&&foot.ui[3]==='hit')
 if(round===1){
  assert(flat(foot.p,stop)>2&&flat(foot.p,stop)<2.4)
  await aim('short-slope',stop[0],stop[2],.47,.115)
  const hold=await waitFor(q=>still(q),54,'release-settled')
  assert(flat(hold.p,foot.p)>=2 && flat(hold.p,foot.p)<2.5)
  mark('steady',{n:hold.n,p:hold.p,fromCold:flat(hold.p,foot.p),axis:hold.axis,ground:hold.ground})
  const early=await books('released')
  await advance(252)
  const later=await books('natural')
  const final=seen()
  mark('idle-window',{start:hold.n,n:final.n,d:flat(hold.p,final.p),newPrimary:early.first[0][1]!==later.first[0][1],fromSave:dist(final.p,later.xz)})
  assert(still(final)&&flat(hold.p,final.p)<.05&&dist(final.p,later.xz)<.05)
  assert(early.first[0][1]!==later.first[0][1])
  assert(p.touch.some(t=>t.key==='stick'&&t.kind==='pointerup')&&p.touch.every(t=>t.key==='stick'&&t.trusted))
 }else{
  await advance(18)
  assert(flat(foot.p,stop)<.08&&p.touch.length===0)
  await books('recheck')
 }
 const q=seen()
 mark('ready-to-close',{n:q.n,p:q.p,level:q.level,ground:q.ground,axis:q.axis,anim:q.anim,mode:round===1?'page-first':'context-direct'})
 assert(still(q)&&p.documents===1&&p.frames.every(v=>ok(v)&&!v.busy&&v.cap&&v.hp===100&&!v.call&&!v.dialog&&v.screen.join(',')==='800,400'))
 p.outcome=round===1?'CHECK-PERIODIC':'CHECK-REOPEN'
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
