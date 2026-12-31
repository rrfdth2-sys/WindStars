// One isolated browser page. Stock controls, no writes to game state, captures or timing.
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
const t0=Date.now(),file=join(dir,'web.jsonl')
const hash=v=>createHash('sha256').update(v).digest('hex')
const meta={entry,expected,launched:false,closed:false,frames:0,events:0,requests:0,errors:0}
const save=()=>writeFileSync(join(dir,'meta.json'),JSON.stringify(meta,null,1)+'\n')
let closing=false,finish,ctx,page,cdp,game,timer,latest,phase='launch',tick=0
const done=new Promise(r=>finish=r),keys=new Map()
const log=x=>appendFileSync(file,JSON.stringify({...x,wall:Date.now()-t0,phase})+'\n',{mode:0o600})
const mark=(n,p={})=>{phase=n;log({kind:'phase',step:tick,...p});console.log('stage',n,tick)}
function fail(e){if(!closing){meta.errors++;console.error(String(e).slice(0,136));finish('capture error')}}
function observe(){
 const $=id=>document.getElementById(id),c=$('world'),send=x=>console.debug('shore876 '+JSON.stringify(x))
 const h=c.c03ReadOnly
 send({kind:'ready',p:h.p,bones:h.bones,clips:h.clips,tail:h.tail})
 for(const kind of ['pointerdown','pointerup','pointermove','pointercancel','lostpointercapture','click'])document.addEventListener(kind,e=>{
  const node=e.target.closest('button,#stick,canvas')??e.target
  send({kind:'input',type:e.type,id:e.pointerId,key:node.id||node.dataset?.layer||node.tagName,device:e.pointerType,
   trusted:e.isTrusted,x:e.clientX,y:e.clientY,step:c.__p0SealedRead().steps,anim:c.c03ReadOnly.anim,p:c.c03ReadOnly.p})
 },{capture:true,passive:true})
 function read(){
  const a=c.c03ReadOnly,s=c.__p0SealedRead(),v=c.__p0SolverRead()
  const r=JSON.parse(c.dataset.m02UnifiedYard||'null'),b=r?.receiver
  const safe=!!b&&!r.routeGrant&&b.closed&&b.bufferEnabled&&b.bufferSolid&&!b.authority&&!b.donorMounted
  const spot=(id)=>{
   const e=$(id),box=e.getBoundingClientRect()
   const x=Math.round(box.left+box.width*.5),y=Math.round(box.top+box.height*.5)
   return [x,y,box.width,box.height,!e.hidden&&!e.disabled&&e.contains(document.elementFromPoint(x,y))]
  }
  return {kind:'frame',step:s.steps,p:a.p,anim:a.anim,pose:a.pose,action:a.action,grounded:a.grounded,busy:a.busy,level:$('en').textContent,
   swim:$('run').textContent,rise:$('jump').textContent,renderer:a.renderer,quality:$('quality').selectedIndex,adaptive:$('adaptive').checked,
   size:[c.width,c.height],hp:parseFloat($('hp').style.width),dialog:document.querySelector('dialog').open,
   buttons:['stick','run','jump','attack'].map(spot),safe,pins:s.buffers,guard:!!s.fallback,
   solved:v.steps,restored:v.restored,bypass:v.bypass,colliders:a.colliders,bodies:a.bodies}
 }
 let prev=-1
 function frame(){
  const v=read()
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
 await elem.waitFor({state:'visible',timeout:32000})
 const find=()=>elem.evaluate((node,pos)=>{
  const r=node.getBoundingClientRect()
  for(const [a,b]of pos?[pos]:[[.5,.5],[.3,.32],[.68,.75],[.46,.16],[.7,.95]]){
   const x=Math.round(r.left+r.width*a),y=Math.round(r.top+r.height*b)
   if(!node.disabled&&node.contains(document.elementFromPoint(x,y)))return {x,y,w:r.width,h:r.height,title:node.textContent.slice(0,52)}
  }
 },uv)
 let p=await find()
 if(!p){await elem.scrollIntoViewIfNeeded({timeout:32000});p=await find()}
 assert(p,'not hittable '+selector)
 log({kind:'tap',selector,...p})
 await page.touchscreen.tap(p.x,p.y)
}
async function menu(){
 mark('map')
 await tap('#map')
 await page.locator('dialog[open] #atlas').waitFor({state:'visible',timeout:35000})
 const view=await page.evaluate(()=>{
  const e=k=>document.getElementById(k)
  return {title:e('title').textContent,base:e('chartBase').getAttribute('aria-pressed'),
   mode:e('wayFast').getAttribute('aria-pressed'),layer:document.querySelector('#layerNav [aria-pressed="true"]').dataset.layer,off:e('ws-land').disabled}
 })
 assert(view.title.startsWith('自由传送')&&view.mode==='true'&&view.layer==='L0'&&view.base==='true'&&view.off)
 mark('lake-refusal',view)
 const old=await storage('before-refusal')
 // Zoom at the default chart centre. Only confirm a deep, open-water L0 coordinate.
 let scale=1
 for(let i=0;i<2;i++){await tap('#chartIn');scale*=1.5}
 const b=page.locator('#ws-land')
 for(const [x,z]of [[-32,12],[-29,-18],[-12,-28]]){
  await tap('#atlas',[.5+x*scale/510,.5+z*scale/510])
  if(await b.isEnabled())break
 }
 const text=await b.textContent()
 const p=text.match(/传送至 L0 .*X ([-.\d]+) \/ Z ([-.\d]+)/)
 if(p&&await b.isEnabled()&&Math.hypot(+p[1],+p[2])<42&&+p[1]<-5){
  log({kind:'preview',x:+p[1],z:+p[2],text})
  await tap('#ws-land')
  const result=await page.evaluate(()=>({open:document.querySelector('dialog').open,note:document.getElementById('ws-travel-note')?.textContent||''}))
  log({kind:'reject',...result})
  if(!result.open)throw Error('unexpected travel during hazard tap')
  const after=await storage('after-refusal')
  assert(after.step===old.step&&after.slot===old.slot&&after.mirror===old.mirror&&JSON.stringify(after.p)===JSON.stringify(old.p))
  meta.rejected=result.note.includes('附近没有本层可站立的干地')
 }else{meta.rejected=null;log({kind:'miss',text:text.slice(0,60)})}
 mark('nearby-bank')
 await tap('[id="windstars.base.water.shallows"]')
 await page.locator('dialog[open]').waitFor({state:'hidden',timeout:40000})
 log({kind:'arrival',...await page.evaluate(()=>({msg:document.getElementById('toast').textContent,p:document.getElementById('world').c03ReadOnly.p}))})
 mark('settle')
}
let since=0,pointId=10,finger=null,releaseAt=-1,gotAttack=false,firstBank=null
const send=(type,touches,label)=>{
 if(closing)return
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
function begin(next){mark(next);since=tick}
function processRow(r){
 if(r.kind==='ready'){
  log(r);assert(r.bones===65&&r.clips.length===28&&!r.tail);return
 }
 if(r.kind==='input'){
  meta.events++;log(r)
  if(!r.trusted)throw Error('untrusted input')
  if(r.type==='pointerdown')keys.set(r.id,r.key)
  if(r.type==='pointerup'||r.type==='pointercancel')keys.delete(r.id)
  if(r.type==='pointercancel')throw Error('pointer cancelled')
  return
 }
 assert(r.kind==='frame')
 tick=r.step;latest=r;log(r)
 meta.frames++
 if(!r.safe||r.hp!==100||r.bypass||!r.pins.every(Boolean)||r.pins.length!==2||r.guard||r.busy||
  r.quality!==2||r.adaptive||!r.renderer?.calls||r.size[0]!==844||r.size[1]!==390)throw Error('guard')
 if(meta.frames>157){finish('observation bound');return}
 console.log('obs',tick,phase,r.anim,r.pose,r.p.map(x=>x.toFixed(2)).join(','),r.swim,r.rise)
 if(r.dialog||['launch','map','lake-refusal','nearby-bank'].includes(phase))return
 const [x,y,z]=r.p
 if(phase==='settle'){
  if(!r.grounded||r.anim!=='idle'||Math.hypot(x-22.364,z-59.364)>.35||y<=0)return
  if(firstBank===null){firstBank=tick;return}
  if(tick-firstBank<12)return
  begin('walk-in');hit(0,.68,false);return
 }
 if(x<16||x>28||z<43||z>65||y< -4||y>3)throw Error('outside shore test area')
 if(phase==='walk-in'&&r.anim==='swim'){
  begin('outbound');hit(0,1,true)
 }else if(phase==='outbound'&&z<52){
  release();begin('float')
 }else if(phase==='float'&&tick-since>=18&&!keys.size&&r.swim==='潜水'&&!r.grounded){
  begin('dive');hit(1,0,false)
 }else if(phase==='dive'&&(y< -1.43||r.grounded||tick-since>=60)){
  release();begin('neutral')
 }else if(phase==='neutral'&&tick-since>=36&&!keys.size){
  if(r.rise!=='升'||r.anim!=='swim')throw Error('no rise control')
  begin('rise');hit(2,0,false)
 }else if(phase==='rise'&&(r.rise==='跃'||y>-.96||tick-since>=60)){
  release();begin('resurface')
 }else if(phase==='resurface'&&tick-since>=12&&!keys.size){
  begin('return');hit(0,-1,false)
 }else if(phase==='return'&&r.grounded&&r.swim==='奔跑'&&z>55.2){
  begin('step-out');hit(0,-.68,true)
 }else if(phase==='step-out'&&y>.22&&r.grounded&&r.anim==='walk'){
  release();begin('dry')
 }else if(phase==='dry'&&tick-since>=12&&!keys.size&&r.anim==='idle'&&r.grounded){
  begin('recovery');hit(0,-.58,false)
 }else if(phase==='recovery'&&tick-since>=18&&r.anim==='walk'){
  release();begin('attack-ready')
 }else if(phase==='attack-ready'&&tick-releaseAt>=6&&!keys.size){
  begin('attack');hit(3,0,false)
  setTimeout(()=>{if(!closing&&finger!==null)release()},85)
 }else if(phase==='attack'){
  if(r.anim==='slash1')gotAttack=true
  if(gotAttack&&r.anim==='idle'&&r.grounded&&!keys.size)finish('observed walk, swim, dive, return and attack')
  if(tick-since>95)finish('recovery bound')
 }
}
try{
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
 timer=setTimeout(()=>finish('capture timeout'),715000)
 await page.evaluate(observe)
 await storage('fresh')
 await menu()
 meta.reason=await done
 await storage('end')
}catch(err){fail(err);meta.reason='launch, map or observer failed'}
finally{
 closing=true;clearTimeout(timer)
 Object.assign(meta,{phase,tick,firstBank,pressed:keys.size,gotAttack,resources:game?.seen.size,launcherErrors:game?.errors.length,elapsedMs:Date.now()-t0})
 save()
 if(ctx){await ctx.close();meta.closed=true}
 try{meta.hash=hash(readFileSync(file))}catch{}
 save();console.log('closed',JSON.stringify(meta))
}
