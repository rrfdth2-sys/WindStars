// DryBank. One fresh unmodified Chromium entry per arm. Read-only samples, trusted CDP gestures.
// The stock launcher itself creates a fresh isolated profile and selects its own High setting.
import {readFileSync,appendFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const arm=process.argv[6]
assert(['A','C'].includes(arm))
const info=JSON.parse(readFileSync(new URL('./build.json',import.meta.url)))
const [dir,browser,app]=process.argv.slice(2).map(v=>resolve(v))
const {openWorld,entry,expected,validate}=await import(pathToFileURL(join(app,'play.mjs')))
assert.equal(expected,info['web'+arm])
const catalog=validate()
assert.equal(catalog.length,101)
assert.equal(catalog.find(x=>x.name==='liora.glb').sha256,'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826')
const launch=Date.now(),report={arm,expected,entry,launched:false,closed:false,pages:0,errors:0,frames:0,events:0,requests:0}
const log=x=>appendFileSync(join(dir,'web.jsonl'),JSON.stringify({...x,wall:Date.now()-launch})+'\n',{mode:0o600})
const save=()=>writeFileSync(join(dir,'meta.json'),JSON.stringify(report,null,1)+'\n')
function watch(){
 const e=id=>document.getElementById(id),canvas=e('world'),step=()=>canvas.__p0SealedRead().steps
 const send=x=>console.debug('C03/876 '+JSON.stringify(x))
 const controls={}
 for(const id of ['stick','run','jump','attack']){
  const n=e(id),r=n.getBoundingClientRect()
  const x=Math.round(r.left+r.width*.5+(id==='stick'?-40:0)),y=Math.round(r.top+r.height*.5)
  controls[id]={x,y,enabled:!n.disabled,visible:n.contains(document.elementFromPoint(x,y)),rect:[r.left,r.top,r.width,r.height]}
 }
 const candidates=[[588,137],[566,164],[538,150],[532,185],[450,175]]
 const location=candidates.find(([x,y])=>document.elementFromPoint(x,y)===canvas)
 if(location)controls.look={x:location[0],y:location[1],enabled:true,visible:true}
 const {bones,clips,p,courtSkills,colliders,tail}=canvas.c03ReadOnly
 send({kind:'ready',controls,step:step(),p,bones,clips,courtSkills,colliders,tail})
 for(const type of ['pointerdown','pointermove','pointerup','lostpointercapture','pointercancel']){
  document.addEventListener(type,v=>{
   const at=performance.now(),key=v.target.closest('#stick,button,#world')?.id??'other'
   const {anim,pose,action,grounded,p,age}=canvas.c03ReadOnly
   send({kind:'event',step:step(),key,type,id:v.pointerId,trusted:v.isTrusted,primary:v.isPrimary,device:v.pointerType,
    x:v.clientX,y:v.clientY,at:v.timeStamp,received:at,anim,pose,action,grounded,p,age})
  },{capture:true,passive:true})
 }
 function frame(ts){
  const {anim,pose,action,p,age,grounded,busy,charge,courtSkills,renderer,colliders,controlYaw,modelYaw,bodies}=canvas.c03ReadOnly
  const s=canvas.__p0SealedRead(),y=JSON.parse(canvas.dataset.m02UnifiedYard||'null'),r=y?.receiver
  const safe=!!r&&!y.routeGrant&&r.closed&&r.bufferEnabled&&r.bufferSolid&&!r.authority&&!r.donorMounted
  send({kind:'frame',ts,step:s.steps,read:performance.now(),anim,pose,action,p,age,grounded,busy,charge,
    courtSkills,renderer,colliders,controlYaw,modelYaw,bodies,safe,pins:s.buffers,guardFallback:!!s.fallback,quality:e('quality').selectedIndex,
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
let controls,phase='boot',prevStep=-1,releaseTimer,startTick=-1,jumpTick=-1,landTick=-1,walkTick=-1
let sawJump=false,sawGlide=false,sawClimb=false,planted=false,walked=false,slash=false,looked=false,pressedAfter=false,settled=0,postIdle=0
let lastOrbit=-1,shots=[],down=new Map()
const axial=(right,id)=>{
 const [l,t,w,h]=controls.stick.rect
 return {x:Math.round(l+w*.5+(right?20:-40)),y:Math.round(t+h*.5),id}
}
const delay=ms=>new Promise(r=>setTimeout(r,ms))
function release(label){releaseTimer=setTimeout(()=>input('touchEnd',[],label,prevStep),70)}
function sweep(){
 const p=point('look',7)
 input('touchStart',[p],'look',prevStep)
 // The canvas handler computes camera heading from real pointer capture.
 // Dispatch using the browser's remote input endpoint, never direct event handlers.
 ;(async()=>{
  for(let i=1;i<=5&&!closing;i++){
   await delay(95)
   input('touchMove',[{id:p.id,x:p.x-60*i,y:p.y+11*i}],'orbit',prevStep)
  }
  await delay(105)
  input('touchEnd',[],'orbit-up',prevStep)
 })().catch(fail)
}
async function shutter(label){
 const begin=prevStep,t=Date.now()
 const response=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:94,fromSurface:true,captureBeyondViewport:false})
 const img=Buffer.from(response.data,'base64')
 assert(img.length>8000&&img[0]===255&&img[1]===216)
 const sig=createHash('sha256').update(img).digest('hex')
 writeFileSync(join(dir,label+'.jpg'),img,{flag:'wx',mode:0o600})
 const r={kind:'capture',label,begin,end:prevStep,elapsed:Date.now()-t,sha256:sig,bytes:img.length}
 shots.push(r);log(r);console.log('shot',label,begin,prevStep)
}
function processRow(r){
 log({...r,phase})
 if(r.kind==='ready'){
  controls=r.controls
  if(r.bones!==65||r.clips.length!==28||!r.courtSkills||Math.hypot(r.p[0],r.p[2]-115)>.1||!controls.look||
    !Object.values(controls).every(t=>t.visible&&t.enabled))finish('control hit test')
  return
 }
 if(r.kind==='event'){
  report.events++
  if(!r.trusted||r.device!=='touch'||r.key==='other'||r.type==='pointercancel'){finish('unrecognized input');return}
  if(r.type==='pointerdown'){
   down.set(r.id,r.key)
   if(r.key==='stick'&&startTick<0)startTick=r.step
   else if(r.key==='stick')walkTick=r.step
   if(r.key==='jump')jumpTick=r.step
   if(r.key==='attack')pressedAfter=true
  }
  if(r.type==='pointerup'){
   down.delete(r.id)
   if(r.key==='world'){lastOrbit=r.step;looked=true}
  }
  console.log('event',r.step,r.key,r.type,r.primary)
  return
 }
 report.frames++;prevStep=r.step
 console.log('frame',r.step,phase,r.anim,+r.grounded,r.p.map(v=>v.toFixed(3)).join(' '))
 if(r.quality!==2||r.adaptive||r.busy||!r.courtSkills||r.pins.length!==2||!r.pins.every(Boolean)||!r.safe||r.guardFallback||
  r.size[0]!==844||r.size[1]!==390||Math.hypot(r.p[0],r.p[2]-115)>10||r.hp!==100||!r.renderer.calls){
  finish('safety gate');return
 }
 if(report.frames>80){finish('bounded frame window');return}
 if(r.anim==='climb')sawClimb=true
 if(r.anim==='glide')sawGlide=true
 if(r.anim==='jump'&&r.pose==='jump'&&!r.grounded)sawJump=true
 if(phase==='boot'&&r.grounded&&r.anim==='idle'){
  phase='left'
  input('touchStart',[axial(false,1),point('run',2)],'west-sprint',r.step)
 }else if(phase==='left'&&startTick>=0&&r.step-startTick>=18&&down.size===2){
  phase='flight'
  input('touchStart',[axial(false,1),point('run',2),point('jump',3)],'add-jump',r.step)
  release('release-jump-and-run')
 }else if(phase==='flight'&&jumpTick>=0&&r.step>jumpTick&&down.size===0){
  if(r.grounded&&!planted){planted=true;landTick=r.step}
  settled=(r.grounded&&r.anim==='idle'&&r.pose==='idle')?settled+1:0
  if(planted&&settled>=3&&r.step-jumpTick>=78){
   phase='capture-landing'
   shutter('settle').then(()=>{if(!closing){phase='orbit';sweep()}}).catch(fail)
  }
 }else if(phase==='orbit'&&looked&&down.size===0&&r.step-lastOrbit>=12){
  phase='capture-orbit'
  shutter('angle').then(()=>{if(!closing){phase='after';input('touchStart',[axial(true,8)],'walk',prevStep)}}).catch(fail)
 }else if(phase==='after'&&walkTick>=0&&r.step-walkTick>=12&&down.size===1){
  walked=r.anim==='walk'||r.anim==='run'||r.pose==='walk'
  phase='strike'
  input('touchStart',[axial(true,8),point('attack',9)],'walk-attack',r.step)
  release('release-attack')
 }else if(phase==='strike'&&pressedAfter){
  if(r.anim==='slash1'&&r.pose==='slash1'&&r.grounded)slash=true
  if(!down.size&&r.grounded&&r.anim==='idle'&&r.pose==='idle'){
   if(++postIdle===2)finish(slash?'recovered':'settled-without-slash')
  }else postIdle=0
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
 timer=setTimeout(()=>finish('capture timeout'),418000)
 await page.evaluate(watch)
 report.reason=await done
}catch(e){fail(e);report.reason='launch or observer failure'}
finally{
 closing=true;clearTimeout(timer);clearTimeout(releaseTimer)
 Object.assign(report,{phase,shots,planted,walked,slash,settled,looked,startTick,jumpTick,sawJump,sawGlide,sawClimb,walkTick,pressedAfter,pressedAtEnd:down.size,
  resourceCount:game?.seen.size,launcherErrors:game?.errors.length,elapsedMs:Date.now()-launch})
 save()
 if(ctx){await ctx.close();report.closed=true}
 save();console.log('END',JSON.stringify(report))
}
