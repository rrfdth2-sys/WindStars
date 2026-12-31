// One short, real Chromium session. No writes to controls, simulation, scene, clock, profile or game files.
// The stock launcher itself creates a fresh isolated profile and selects its own High setting.
import {appendFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const [dir,browser,app]=process.argv.slice(2).map(v=>resolve(v))
const {openWorld,entry,expected,validate}=await import(pathToFileURL(join(app,'play.mjs')))
assert.equal(expected,'df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e')
const catalog=validate()
assert.equal(catalog.length,101)
assert.equal(catalog.find(x=>x.name==='liora.glb').sha256,'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826')
const launch=Date.now(),report={expected,entry,launched:false,closed:false,pages:0,errors:0,frames:0,events:0,requests:0}
const log=x=>appendFileSync(join(dir,'web.jsonl'),JSON.stringify({...x,wall:Date.now()-launch})+'\n',{mode:0o600})
const save=()=>writeFileSync(join(dir,'meta.json'),JSON.stringify(report,null,1)+'\n')
function watch(){
 const e=id=>document.getElementById(id),canvas=e('world'),step=()=>canvas.__p0SealedRead().steps
 const send=x=>console.debug('C03/876 '+JSON.stringify(x))
 const controls={}
 for(const id of ['stick','jump','attack']){
  const n=e(id),r=n.getBoundingClientRect()
  const x=Math.round(r.left+r.width*(id==='stick'?.685:.5)),y=Math.round(r.top+r.height*.5)
  controls[id]={x,y,enabled:!n.disabled,visible:n.contains(document.elementFromPoint(x,y)),rect:[r.left,r.top,r.width,r.height]}
 }
 const {bones,clips,p,courtSkills,colliders,tail}=canvas.c03ReadOnly
 send({kind:'ready',controls,step:step(),p,bones,clips,courtSkills,colliders,tail})
 for(const type of ['pointerdown','pointerup','lostpointercapture','pointercancel']){
  document.addEventListener(type,v=>{
   const at=performance.now(),key=v.target.closest('#stick,button')?.id??'other'
   const {anim,pose,action,grounded,p,age}=canvas.c03ReadOnly
   send({kind:'event',step:step(),key,type,id:v.pointerId,trusted:v.isTrusted,primary:v.isPrimary,device:v.pointerType,
    x:v.clientX,y:v.clientY,at:v.timeStamp,received:at,anim,pose,action,grounded,p,age})
  },{capture:true,passive:true})
 }
 function frame(ts){
  const {anim,pose,action,p,age,grounded,busy,charge,courtSkills,renderer,colliders}=canvas.c03ReadOnly
  const s=canvas.__p0SealedRead(),y=JSON.parse(canvas.dataset.m02UnifiedYard||'null'),r=y?.receiver
  const safe=!!r&&!y.routeGrant&&r.closed&&r.bufferEnabled&&r.bufferSolid&&!r.authority&&!r.donorMounted
  send({kind:'frame',ts,step:s.steps,read:performance.now(),anim,pose,action,p,age,grounded,busy,charge,
    courtSkills,renderer,colliders,safe,pins:s.buffers,guardFallback:!!s.fallback,quality:e('quality').selectedIndex,
    adaptive:e('adaptive').checked,size:[canvas.width,canvas.height],hp:parseFloat(e('hp').style.width)})
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
let closing=false,finish,ctx,page,cdp,game,timer
const done=new Promise(r=>finish=r)
function fail(err){
 if(closing)return
 report.errors++;console.error(String(err.message??err).slice(0,160));finish('runtime error')
}
function point(n,id){const {x,y}=controls[n];return {x,y,id}}
function input(type,points,label,step){
 if(closing)return
 report.requests++
 log({kind:'send',type,label,step,points})
 cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points}).catch(fail)
}
let controls,phase='boot',startY,peak=-Infinity,deliveredJump=-1,prevStep=-1,releaseTimer,stickX
let sawAir=false,planted=false,walked=false,slash=false,down=new Set(),lastIdle=0
function tap(label,pt,step){
 input('touchStart',pt,label,step)
 releaseTimer=setTimeout(()=>input('touchEnd',[],label,prevStep),70)
}
function processRow(r){
 log(r)
 if(r.kind==='ready'){
  controls=r.controls;startY=r.p[1]
  if(r.bones!==65||r.clips.length!==28||!r.courtSkills||Math.hypot(r.p[0],r.p[2]-115)>.1||
      !Object.values(controls).every(t=>t.visible&&t.enabled))finish('control hit test')
  return
 }
 if(r.kind==='event'){
  report.events++
  if(!r.trusted||r.device!=='touch'||r.key==='other')finish('unrecognized input')
  if(r.type==='pointerdown'){down.add(r.id);if(r.key==='jump')deliveredJump=r.step}
  if(r.type==='pointerup'||r.type==='pointercancel')down.delete(r.id)
  console.log('event',r.step,r.key,r.type,r.trusted)
  return
 }
 report.frames++;prevStep=r.step
 const rise=r.p[1]-startY
 console.log('frame',r.step,phase,r.anim,r.grounded,r.p.map(n=>n.toFixed(2)).join(' '))
 if(r.quality!==2||r.adaptive||r.busy||!r.courtSkills||r.pins.length!==2||!r.pins.every(Boolean)||!r.safe||r.guardFallback||
   Math.hypot(r.p[0],r.p[2]-115)>4.5||r.hp<100){finish('safety gate');return}
 if(report.frames>62){finish('bounded frame window');return}
 if(phase==='boot'&&r.grounded&&r.anim==='idle'){
  phase='jump';tap('jump',[point('jump',1)],r.step)
 }else if(phase==='jump'&&deliveredJump>=0&&r.step>deliveredJump){
  if(!r.grounded&&rise>.55)sawAir=true
  if(sawAir&&!r.grounded&&rise<peak-.01&&r.step-deliveredJump>=46&&!down.size){
   phase='descending';tap('attack',[point('attack',2)],r.step)
  }
  if(sawAir&&r.grounded)finish('missed descent')
  peak=Math.max(peak,rise)
 }else if(phase==='descending'){
  if(r.grounded&&r.anim==='plungeLand'&&r.pose==='plungeLand')planted=true
  if(r.grounded&&r.anim==='idle'&&r.pose==='idle'&&!down.size){
   phase='resume';stickX=r.p[0];input('touchStart',[point('stick',3)],'stick',r.step)
  }
 }else if(phase==='resume'&&r.grounded&&r.anim==='walk'&&r.pose==='walk'&&r.p[0]-stickX>.085&&down.size===1){
  walked=true;phase='follow'
  tap('walk-attack',[point('stick',3),point('attack',4)],r.step)
 }else if(phase==='follow'){
  if(r.anim==='slash1'&&r.pose==='slash1'&&r.grounded)slash=true
  if(slash&&r.grounded&&r.anim==='idle'&&r.pose==='idle'&&!down.size){
   if(++lastIdle>=2)finish('recovered')
  }else lastIdle=0
 }
}
try{
 save()
 console.log('open-world')
 game=await openWorld({high:true,test:{directory:process.argv[5],browser,touch:true,viewport:{width:844,height:390},
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist',
    '--disable-background-networking','--disable-component-update','--disable-sync','--mute-audio','--disable-dev-shm-usage','--no-first-run']}})
 ctx=game.ctx;page=game.page
 report.launched=true;report.fresh=game.fresh;report.pages=ctx.pages().length;report.version=ctx.browser()?.version();report.launchMs=Date.now()-launch;save()
 assert(page.url()===entry&&game.fresh&&game.seen.has('liora.glb')&&ctx.pages().length===1&&!game.errors.length)
 cdp=await ctx.newCDPSession(page)
 page.on('console',m=>{
  if(closing||!m.text().startsWith('C03/876 '))return
  try{processRow(JSON.parse(m.text().slice(8)))}catch(e){fail(e)}
 })
 page.on('pageerror',fail);page.on('crash',()=>fail('crash'))
 timer=setTimeout(()=>finish('capture timeout'),334000)
 await page.evaluate(watch)
 report.reason=await done
}catch(e){fail(e);report.reason='launch or observer failure'}
finally{
 closing=true;clearTimeout(timer);clearTimeout(releaseTimer)
 Object.assign(report,{phase,planted,walked,slash,lastIdle,deliveredJump,sawAir,pressedAtEnd:down.size,
  resourceCount:game?.seen.size,launcherErrors:game?.errors.length,elapsedMs:Date.now()-launch})
 save()
 if(ctx){await ctx.close();report.closed=true}
 save();console.log('END',JSON.stringify(report))
}
