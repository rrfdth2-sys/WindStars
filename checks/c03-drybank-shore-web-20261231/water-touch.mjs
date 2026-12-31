// One isolated browser page. Stock controls, no writes to game state, input handlers or game timing.
import {readFileSync,appendFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const [dir,browser,app,temp]=process.argv.slice(2).map(x=>resolve(x))
const {openWorld,entry,expected,validate}=await import(pathToFileURL(join(app,'play.mjs')))
assert.equal(expected,'574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee')
const catalog=validate()
assert.equal(catalog.length,101)
assert.equal(catalog.find(x=>x.name==='liora.glb').sha256,'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826')
const t0=Date.now(),bound=Number(process.argv[6])*1000,limit=t0+bound-60000,file=join(dir,'web.jsonl')
const hash=v=>createHash('sha256').update(v).digest('hex')
const meta={entry,expected,launched:false,closed:false,frames:0,events:0,requests:0,errors:0}
const save=()=>writeFileSync(join(dir,'meta.json'),JSON.stringify(meta,null,1)+'\n')
let closing=false,finish,ctx,page,cdp,game,timer,latest,phase='launch',tick=0
const done=new Promise(r=>finish=r),keys=new Map()
let stop=false,why=''
const end=s=>{if(!stop){stop=true;why=s;finish(s)}}
const wait=ms=>new Promise(r=>{const timer=setTimeout(r,ms);timer.unref()})
const until=(p,ms)=>Promise.race([p,wait(ms).then(()=>{throw Error('bounded wait')})])
const log=x=>appendFileSync(file,JSON.stringify({...x,wall:Date.now()-t0,phase})+'\n',{mode:0o600})
const mark=(n,p={})=>{phase=n;log({kind:'phase',step:tick,...p});console.log('stage',n,tick)}
function fail(e){if(!closing){meta.errors++;const err=String(e.message||e).split('\n')[0].replace(/(?:file:|https?:|[/]workspace[/]|[/]home[/])\S+/g,'[local]').slice(0,128);log({kind:'failure',err});console.error(err);end('observer error')}}
function observe(){
 const $=id=>document.getElementById(id),c=$('world'),send=x=>console.debug('shore876 '+JSON.stringify(x))
 const h=c.c03ReadOnly
 send({kind:'ready',p:h.p,bones:h.bones,clips:h.clips,tail:h.tail})
 for(const kind of ['pointerdown','pointerup','pointermove','pointercancel','lostpointercapture','click'])document.addEventListener(kind,e=>{
  const node=e.target.closest?.('button,#stick,canvas')??e.target
  send({kind:'input',type:e.type,id:e.pointerId,key:node.id||node.dataset?.layer||node.tagName,device:e.pointerType,
   trusted:e.isTrusted,at:e.timeStamp,received:performance.now(),x:e.clientX,y:e.clientY,step:c.__p0SealedRead().steps,anim:c.c03ReadOnly.anim,p:c.c03ReadOnly.p})
 },{capture:true,passive:true})
 function read(ts){
  const a=c.c03ReadOnly,s=c.__p0SealedRead(),v=c.__p0SolverRead()
  const r=JSON.parse(c.dataset.m02UnifiedYard||'null'),b=r?.receiver
  const safe=!!b&&!r.routeGrant&&b.closed&&b.bufferEnabled&&b.bufferSolid&&!b.authority&&!b.donorMounted
  const spot=(id)=>{
   const e=$(id),box=e.getBoundingClientRect()
   const x=Math.round(box.left+box.width*.5),y=Math.round(box.top+box.height*.5)
   return [x,y,box.width,box.height,!e.hidden&&!e.disabled&&e.contains(document.elementFromPoint(x,y))]
  }
  return {kind:'frame',ts,read:performance.now(),step:s.steps,guide:$('route').textContent,axis:$('stick').firstElementChild.style.transform,age:a.age,cap:c.dataset.m02AvatarCollider??null,ctl:a.controlYaw,p:a.p,anim:a.anim,pose:a.pose,action:a.action,grounded:a.grounded,busy:a.busy,level:$('en').textContent,
   swim:$('run').textContent,rise:$('jump').textContent,renderer:a.renderer,quality:$('quality').selectedIndex,adaptive:$('adaptive').checked,
   size:[c.width,c.height],hp:parseFloat($('hp').style.width),dialog:document.querySelector('dialog').open,
   buttons:['stick','run','jump','attack'].map(spot),safe,pins:s.buffers,guard:!!s.fallback,
   queries:s.queries,active:s.active,solved:v.steps,restored:v.restored,bypass:v.bypass,colliders:a.colliders,bodies:a.bodies}
 }
 let prev=-1
 function frame(ts){
  const v=read(ts)
  if(v.step!==prev){prev=v.step;send(v)}
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
async function storage(name){
 const data=await page.evaluate(()=>{
  const prefix='windstars.mirror-perf.127k.',base=prefix+'windstars.u01-g-m02-unified-copy-v2.'
  const a=base+'windstars.save.2',b=base+'wind-stars-v1',w='windstars.u01-g-copy-v2.wayfinding.1'
  const all=Array.from({length:localStorage.length},(_,i)=>localStorage.key(i))
  const game=document.getElementById('world')
  return {step:game.__p0SealedRead().steps,p:game.c03ReadOnly.p,dialog:document.querySelector('dialog').open,
   slot:localStorage.getItem(a),mirror:localStorage.getItem(b),way:localStorage.getItem(w),n:all.length,
   known:all.every(k=>[a,b,w,prefix+'m02-unified-yard.park.v1'].includes(k))}
 })
 assert(data.known&&data.slot&&data.mirror)
 const s=JSON.parse(data.slot)
 const rec={kind:'store',name,step:data.step,p:data.p,dialog:data.dialog,n:data.n,known:data.known,slot:hash(data.slot),mirror:hash(data.mirror),way:data.way?hash(data.way):null,
  progress:Object.fromEntries(['visits','unlocked','stars','items','quests','enabled'].map(k=>[k,s[k].map(x=>hash(JSON.stringify(x)).slice(0,16)).sort()])),quality:s.prefs.quality,layer:s.position?.layer}
 log(rec);return rec
}
async function tap(selector,uv){
 const elem=page.locator(selector)
 await elem.waitFor({state:'visible',timeout:70000})
 const find=()=>elem.evaluate((node,pos)=>{
  const r=node.getBoundingClientRect()
  for(const [a,b]of pos?[pos]:[[.5,.5],[.3,.32],[.68,.75],[.46,.16],[.7,.95]]){
   const x=Math.round(r.left+r.width*a),y=Math.round(r.top+r.height*b)
   if(!node.disabled&&node.contains(document.elementFromPoint(x,y)))return {x,y,w:r.width,h:r.height,title:node.textContent.slice(0,52)}
  }
 },uv)
 let p=await find()
 if(!p){await elem.scrollIntoViewIfNeeded({timeout:70000});p=await find()}
 assert(p,'not hittable '+selector)
 log({kind:'tap',selector,...p})
 await page.touchscreen.tap(p.x,p.y)
}
async function menu(){
 mark('map')
 await tap('#map')
 await page.locator('dialog[open] #wayFast[aria-pressed="true"]').waitFor({state:'visible',timeout:60000})
 const view=await page.evaluate(()=>{
  const e=k=>document.getElementById(k)
  return {title:e('title').textContent,base:e('chartBase')?.getAttribute('aria-pressed'),
   mode:e('wayFast').getAttribute('aria-pressed'),layer:document.querySelector('#layerNav [data-layer][aria-pressed="true"]')?.dataset.layer,off:e('ws-land').disabled}
 })
 log({kind:'map',...view})
 assert(view.title.startsWith('自由传送')&&view.mode==='true'&&view.layer==='L0'&&view.off)
 mark('nearby-bank')
 await tap('[id="windstars.base.water.shallows"]')
 await page.locator('dialog[open]').waitFor({state:'hidden',timeout:85000})
 log({kind:'arrival',...await page.evaluate(()=>({msg:document.getElementById('toast').textContent,p:document.getElementById('world').c03ReadOnly.p}))})
 begin('settle')
}
let since=0,pointId=10,finger=null,releaseAt=-1,gotAttack=false,firstBank=null
const send=(type,touches,label)=>{
 if(closing||stop)return
 meta.requests++
 log({kind:'send',step:tick,type,touches,label})
 cdp.send('Input.dispatchTouchEvent',{type,touchPoints:touches}).catch(fail)
}
function hit(index,amount,move){
 const b=latest.buttons[index]
 assert(b[4]||move,'not hittable '+index)
 if(!move){assert(finger===null);finger=++pointId}
 const touch={id:finger,x:b[0],y:b[1]-Math.round(amount*b[3]*.355)}
 send(move?'touchMove':'touchStart',[touch],phase)
}
function release(){assert(finger!==null);send('touchEnd',[],phase);finger=null;releaseAt=tick}
function begin(next){mark(next);since=tick;stageStart=Date.now()}
let stageStart=t0,frameTime=[],shot=null,shots=[],lastSeen=-1,stoppedAt=0,walked=false
const caps={'settle':64,'walk-in':216,'outbound':132,'float':78,'dive':78,'neutral':130,'rise':84,'resurface':86,'return':230,'step-out':210,'dry':132,'recovery':90,'attack-ready':75,'attack':108}
function capture(label){
 if(shot||stop||closing)return
 const begin=tick,start=Date.now()
 const item={label,begin,wallStart:start-t0}
 log({kind:'request-image',...item})
 shot=cdp.send('Page.captureScreenshot',{format:'jpeg',quality:93,fromSurface:true,captureBeyondViewport:false})
 .then(result=>{
  const img=Buffer.from(result.data,'base64')
  assert(img[0]===255&&img[1]===216&&img.length>4000)
  writeFileSync(join(dir,label+'.jpg'),img,{flag:'wx',mode:0o600})
  const data={kind:'image',...item,end:tick,elapsed:Date.now()-start,sha256:hash(img),bytes:img.length}
  shots.push(data);log(data);console.log('shot',label,begin,tick)
 }).catch(()=>log({kind:'image-error',label,begin,end:tick})).finally(()=>{shot=null})
}
function pace(){
 const a=frameTime.slice(-12)
 if(a.length<3)return Infinity
 return Math.round((a.at(-1)-a[0])/(a.length-1))
}
function processRow(r){
 if(r.kind==='ready'){
  log(r);assert(r.bones===65&&r.clips.length===28&&!r.tail&&Math.hypot(r.p[0],r.p[2]-115)<.20);return
 }
 if(r.kind==='input'){
  meta.events++;log(r)
  if(r.type==='pointerdown')keys.set(r.id,r.key)
  if(r.type==='pointerup'||r.type==='pointercancel')keys.delete(r.id)
  if(!r.trusted||r.type!=='click'&&r.device!=='touch')throw Error('untrusted or non-touch')
  if(r.type==='pointercancel')throw Error('pointer cancelled')
  return
 }
 assert(r.kind==='frame')
 tick=r.step;latest=r;log(r);meta.frames++
 if(stop)return
 if(!r.safe||r.hp!==100||r.bypass||!r.pins.every(Boolean)||r.pins.length!==2||r.guard||r.busy||
    r.quality!==2||r.adaptive||r.size[0]!==844||r.size[1]!==390)throw Error('world guard '+tick)
 if(meta.frames>174){end('frame limit');return}
 console.log('obs',tick,phase,r.anim,r.pose,r.p.map(x=>x.toFixed(2)).join(','),r.swim,r.rise,r.level,Date.now()-t0)
 if(r.dialog||['launch','map','nearby-bank'].includes(phase))return
 if(!r.renderer?.calls)throw Error('missing draw')
 if(tick-since>caps[phase]||Date.now()-stageStart>365000){end('phase limit '+phase);return}
 frameTime.push(Date.now())
 if([4,12,24,48,72,96,120].includes(frameTime.length)){
  const timing={kind:'pace',estimatedIntervalMs:pace(),samples:frameTime.length,remainingMs:limit-Date.now(),step:tick}
  log(timing);console.log('rate-check',JSON.stringify(timing));save()
 }
 const [x,y,z]=r.p
 if(phase==='settle'){
  if(!r.grounded||r.anim!=='idle'||Math.hypot(x-22.364,z-59.364)>.35||y<=0)return
  if(firstBank===null){firstBank=tick;return}
  if(tick-firstBank<6||keys.size)return
  begin('walk-in');hit(0,.68,false);return
 }
 if(x<15||x>29||z<42||z>65||y< -5||y>3)throw Error('outside shore test area')
 if(phase==='walk-in'){
  if(r.anim==='walk')walked=true
  if(r.anim==='swim'&&r.swim==='潜水'){begin('outbound');hit(0,1,true)}
 }else if(phase==='outbound'&&z<=52){
  release();begin('float')
 }else if(phase==='float'&&tick-since>=12&&!keys.size&&r.swim==='潜水'&&r.anim==='swim'&&!r.grounded){
  begin('dive');hit(1,0,false)
 }else if(phase==='dive'&&(y< -1.43||r.grounded||tick-since>=54)){
  release();begin('neutral')
 }else if(phase==='neutral'&&!keys.size){
  if(!meta.depthRead){
   meta.depthRead={step:tick,p:r.p,swim:r.swim,rise:r.rise,level:r.level}
   if(r.rise==='升'&&(limit-Date.now())>Math.max(380000,pace()*58+120000))capture('depth')
   else log({kind:'image-skip',label:'depth',step:tick})
  }
  if(tick-since<18 || shot&&tick-since<60&&limit-Date.now()>340000)return
  if(r.rise!=='升'||r.anim!=='swim')throw Error('no rise control')
  begin('rise');hit(2,0,false)
 }else if(phase==='rise'&&(r.rise==='跃'||y>-.96||tick-since>=60)){
  release();begin('resurface')
 }else if(phase==='resurface'&&tick-since>=12&&!keys.size){
  begin('return');hit(0,-1,false)
 }else if(phase==='return'&&r.grounded&&r.swim==='奔跑'&&z>55.2){
  begin('step-out');hit(0,-.68,true)
 }else if(phase==='step-out'&&y>.14&&r.grounded&&r.anim==='walk'){
  release();begin('dry')
 }else if(phase==='dry'&&tick-since>=12&&!keys.size&&r.anim==='idle'&&r.grounded){
  if(!meta.footRead){
   meta.footRead={step:tick,p:r.p,level:r.level}
   if(limit-Date.now()>Math.max(130000,pace()*17+60000))capture('ashore')
   else log({kind:'image-skip',label:'ashore',step:tick})
  }
  if(shot&&tick-since<90&&limit-Date.now()>145000)return
  begin('recovery');hit(0,-.60,false)
 }else if(phase==='recovery'&&tick-since>=18&&r.anim==='walk'){
  release();begin('attack-ready')
 }else if(phase==='attack-ready'&&tick-releaseAt>=6&&!keys.size){
  begin('attack');hit(3,0,false)
  setTimeout(()=>{if(!closing&&!stop&&finger!==null)release()},85)
 }else if(phase==='attack'){
  if(r.anim==='slash1')gotAttack=true
  if(gotAttack&&r.anim==='idle'&&r.grounded&&!keys.size)end('observed walk, swim, dive, return and attack')
 }
 lastSeen=tick
}
let releasePending=false
async function freeTouches(){
 if(!cdp||releasePending)return
 releasePending=true
 const reason=finger===null&&!keys.size?'all released':'final release required'
 log({kind:'release-check',reason,step:tick,held:keys.size,finger})
 if(finger!==null||keys.size){
  try{await until(cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}),12000);finger=null}
  catch{await until(cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]}),5000).catch(()=>{})}
  log({kind:'release-attempt',step:tick,held:keys.size})
 }
 releasePending=false
}
process.on('SIGTERM',()=>{end('session terminated');void freeTouches()})
try{
 assert(bound>120000)
 timer=setTimeout(()=>end('time limit'),limit-Date.now())
 save()
 game=await openWorld({high:true,test:{directory:temp,browser,touch:true,viewport:{width:844,height:390},
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist',
    '--disable-background-networking','--disable-component-update','--disable-sync','--mute-audio','--disable-dev-shm-usage','--no-first-run']}})
 ctx=game.ctx;page=game.page
 Object.assign(meta,{launched:true,fresh:game.fresh,pages:ctx.pages().length,version:ctx.browser()?.version(),launchMs:Date.now()-t0})
 save()
 assert(page.url()===entry&&game.fresh&&game.seen.has('liora.glb')&&ctx.pages().length===1&&!game.errors.length)
 cdp=await ctx.newCDPSession(page)
 page.on('console',m=>{
  if(closing||!m.text().startsWith('shore876 '))return
  try{processRow(JSON.parse(m.text().slice(9)))}catch(e){fail(e)}
 })
 page.on('pageerror',fail);page.on('crash',()=>fail('crash'))
 if(!stop)await page.evaluate(observe)
 if(!stop)await storage('fresh')
 if(!stop)await menu()
 await done
 meta.reason=why
}catch(err){fail(err);meta.reason=why||'entry or observer failure'}
finally{
 stop=true;clearTimeout(timer)
 try{await freeTouches()}catch{meta.releaseError=true}
 if(shot)await until(shot,9000).catch(()=>{meta.imageOutstanding=true})
 if(page&&game?.fresh){
  try{await until(storage('end'),18000)}catch{meta.storageError=true}
 }
 closing=true
 Object.assign(meta,{phase,tick,firstBank,pressed:keys.size,finger,gotAttack,walked,shots,resources:game?.seen.size,launcherErrors:game?.errors.length,elapsedMs:Date.now()-t0})
 save()
 try{if(ctx){await until(ctx.close(),18500);meta.closed=true}}
 catch{meta.closeError=true}
 try{meta.hash=hash(readFileSync(file))}catch{}
 save();console.log('closed',JSON.stringify(meta))
}
