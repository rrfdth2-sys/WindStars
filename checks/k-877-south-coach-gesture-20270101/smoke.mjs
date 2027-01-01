// Direct integrated production entry, isolated headless touch option.
// Only supported UI operations after startup. One clean profile. No refresh or cold restart here.
import {readFileSync as read,writeFileSync,appendFileSync,existsSync,readdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve,join}from 'node:path'
import {homedir}from 'node:os'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
process.umask(0o077)
const [work,browser,app,here]=process.argv.slice(2).map(x=>resolve(x))
const sha=b=>createHash('sha256').update(b).digest('hex')
const info=JSON.parse(read(join(here,'launcher.json')))
assert.equal(homedir(),work)
const log=join(work,'smoke.jsonl'),start=Date.now()
writeFileSync(log,'',{flag:'wx'})
const record=(tag,fields={})=>{
 const obj={ms:Date.now()-start,tag,...fields}
 appendFileSync(log,JSON.stringify(obj)+'\n')
 if(tag!=='touch')console.log(JSON.stringify(obj).slice(0,240))
}
const safe=e=>String(e?.message??e).split('\n')[0].replace(/(?:file:|https?:|[/]workspace[/]|[/]home[/]|[/]tmp[/])\S+/g,'[local]').slice(0,200)
const launch=join(app,'play.mjs')
assert.equal(sha(read(launch)),info.launcher)
const {openWorld,entry,root,expected}=await import(pathToFileURL(launch))
assert.equal(root,app);assert.equal(expected,info.web)
assert.equal(sha(read(browser)),info.chromium)
const parent=join(work,'.local','share','WindStars'),directory=join(parent,info.profile)
assert(!existsSync(parent))
const test={directory,browser,touch:true,viewport:{width:844,height:390},args:[
 '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist',
 '--disable-background-networking','--disable-component-update','--disable-sync','--mute-audio','--disable-dev-shm-usage','--no-first-run']}
let loaded,ctx,page,filePicker=0,download=0,nav=0
const profile=()=>({
 freshPath:existsSync(join(directory,'Profile','Default')),
 onlyExpected:readdirSync(parent).join(',')===info.profile,
 exportsMade:existsSync(join(work,'Downloads','WindStars'))||existsSync(join(directory,'Downloads','WindStars'))
})

const build=JSON.parse(read(join(here,'build.json')))
assert.equal(sha(read(join(app,'web',info.index))),build.indexSHA)
assert.equal(sha(read(join(app,'web',info.css))),build.cssSHA)
const events=[],frames=[]
let finger=false,cdp,notify,observerFailure=false,opening=0
const base=f=>f.n>0&&f.health==='100%'&&!f.busy&&!f.unsafe&&f.ready&&f.webgl&&f.quality===2&&!f.adaptive&&
 f.drawn[0]>0&&f.drawn[1]>0&&f.guard.join(',')==='7784,5,2'&&f.actor.join(',')==='65,28'&&f.buffers.join(',')==='true,true'&&
 f.closeBoth&&f.viewport.join(',')==='844,390,844,390,1'&&f.solver.join(',')===[f.n,f.n,0].join(',')
const guard=f=>base(f)&&f.ground
const dist=(a,b)=>Math.hypot(a.p[0]-b.p[0],a.p[2]-b.p[2])
async function wait(test,ms=150000){
 const until=Date.now()+ms
 while(!test(frames.at(-1))){
  const left=Math.min(until-Date.now(),945000+start-Date.now())
  assert(left>0&&!observerFailure,'no qualifying frame before deadline')
  await new Promise((ok,no)=>{const timer=setTimeout(()=>no(Error('no new real frame')),left);notify=()=>{clearTimeout(timer);ok()}})
 }
 return frames.at(-1)
}
function observe(){
 const by=id=>document.getElementById(id),c=by('world'),report=q=>console.log('WSL877 '+JSON.stringify(q))
 for(const k of ['keydown','keyup','pointerdown','pointermove','pointerup','pointercancel','click','wheel'])document.addEventListener(k,e=>{
  const b=e.target.closest('button'),key=e.code||b?.id||b?.dataset.layer||b?.textContent?.slice(0,20)||e.target.closest('#stick')?.id||e.target.id||e.target.tagName
  const part=b||e.target.closest('#stick')||e.target
  const hit=e.code||part?.contains(document.elementFromPoint(e.clientX,e.clientY))||false
  report({event:k,control:key,hit,device:e.pointerType||'other',id:e.pointerId,primary:e.isPrimary,
    x:e.clientX,y:e.clientY,trusted:e.isTrusted,n:c.__p0SealedRead().steps,open:!!document.querySelector('dialog[open]'),time:performance.now(),stamp:e.timeStamp})
 },{capture:true,passive:true})
 let last=-1,lastOpen=false
 const gl=c.getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info')
 report({config:true,loadedScript:[...document.scripts].find(s=>s.src.includes('/assets/index-'))?.getAttribute('src'),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,
   coarse:matchMedia('(pointer:coarse)').matches,screen:[innerWidth,innerHeight,devicePixelRatio]})
 function sample(){
  try{
   const m=c.__p0SealedRead(),n=m.steps,open=!!document.querySelector('dialog[open]')
   if(n!==last||open!==lastOpen){
    const h=c.c03ReadOnly,g=c.__p0Guard53(),s=c.__p0SolverRead(),y=JSON.parse(c.dataset.m02UnifiedYard||'null')
    const v=JSON.parse(c.dataset.m02Coach||'null'),btn=document.querySelector('#m02-unified-yard-controls button[data-yard=passenger]')
    if(n>0&&g&&h&&(!!y!==!!v)){
     const rail=by('m02-rail-controls')
     const station=c.dataset.m02Station,service=c.dataset.m02DualActive
     const ui={text:rail?.querySelector('output')?.textContent,visible:!!rail?.getClientRects().length,
       buttons:[...rail?.querySelectorAll('button')||[]].filter(b=>b.getClientRects().length&&!b.disabled).map(b=>b.textContent)}
     const mine=JSON.parse(c.dataset.m02DualTrains||'null')?.[2]
     last=n;lastOpen=open
     report({n,open,station,service,mine,ui,toast:by('toast').style.opacity==='1'?by('toast').textContent:'',hint:by('route').textContent,p:h.p,ground:h.grounded,busy:h.busy,anim:h.anim,action:h.action,pose:h.pose,age:h.age,modelYaw:h.modelYaw,controlYaw:h.controlYaw,charge:h.charge,axis:by('stick').firstElementChild.style.transform,energy:by('bar').style.width,phase:c.dataset.m02RidePhase,health:by('hp')?.style.width,capsule:c.dataset.m02AvatarCollider,level:by('en').textContent,
      quality:by('quality').selectedIndex,adaptive:by('adaptive').checked,ready:document.body.dataset.ready==='1'&&!by('loading'),webgl:!!gl,
      viewport:[innerWidth,innerHeight,c.width,c.height,devicePixelRatio],actor:[h.bones,h.clips.length],bodies:h.bodies,colliders:h.colliders,
      drawn:[h.renderer.calls,h.renderer.triangles],guard:[g.owned,g.vehicles,g.lifts],active:m.active,buffers:m.buffers,solver:[s.steps,s.restored,s.bypass],
      deck:y?.recovery?.landing?.normalY,platform:y?.grounded,offer:!!btn&&!btn.disabled&&!!btn.getClientRects().length,
      coach:v&&{phase:v.phase,berth:v.berth,brake:v.brake,speed:v.v,door:v.door,deck:v.deck,seat:v.seat?.phase,hold:v.hold,travel:v.travel?.totalM,legs:v.legs,point:v.point,lock:v.lock,same:v.same},
      unsafe:m.fallback||g.fallbacks||false,closeBoth:v?!!(v.receiver&&v.same&&!v.hold&&!v.shaft&&!v.donor):!!(!y.routeGrant&&y.receiver.closed&&y.receiver.bufferEnabled&&y.receiver.bufferSolid&&!y.receiver.authority&&!y.receiver.donorMounted),time:performance.now()})
    }
   }
   requestAnimationFrame(sample)
  }catch(e){report({observingError:String(e.message).slice(0,112)})}
 }
 sample()
}
async function release(){
 if(finger){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});finger=false}

}
async function startPlay(fresh){
 opening++;frames.length=events.length=0
 record('boot',{opening,source:info.source,web:expected,main:build.indexSHA,launcher:info.launcher,profile:info.profile,empty:!existsSync(parent)})
 loaded=await openWorld({high:true,test});ctx=loaded.ctx;page=loaded.page
 assert(loaded.fresh===fresh&&page.url()===entry&&ctx.pages().length===1&&loaded.seen.has(info.index)&&loaded.seen.has(info.css)&&loaded.seen.has('liora.glb'))
 page.setDefaultTimeout(95000)
 record('opened',{fresh:loaded.fresh,entry:true,browser:ctx.browser().version(),seen:loaded.seen.size,...profile()})
 page.on('filechooser',()=>filePicker++);page.on('download',()=>download++);page.on('framenavigated',f=>{if(f===page.mainFrame())nav++})
 page.on('console',m=>{
  const s=m.text();if(!s.startsWith('WSL877 '))return
  const f=JSON.parse(s.slice(7))
  if(f.event){events.push(f);record('input',f)}
  else if(f.config){record('config',f)}
  else if(f.observingError){observerFailure=true;record('observerFailure',f)}
  else {frames.push(f);record('frame',f)}
  const fn=notify;notify=undefined;fn?.()
 })
 await page.evaluate(observe)
 const born=await wait(f=>f&&!f.open&&f.ground&&f.n>0&&f.ready&&f.drawn[0]>0)
 assert(guard(born))
 record('world',{opening,n:born.n,p:born.p,ground:born.ground})
 return born
}
async function closeAll(){
 await release()
 if(ctx){
  const c=ctx;ctx=null
  await c.close()
  const closed=page.isClosed(),off=!c.browser()?.isConnected()
  record('closed',{opening,closed,disconnected:off,loadedErrors:loaded.errors.length,nav,download,filePicker,observerFailure,...profile()})
  assert(closed&&off&&profile().onlyExpected&&!profile().exportsMade)
  assert(!loaded.errors.length&&!nav&&!download&&!filePicker&&!observerFailure)
 }
}
const foot=f=>base(f)&&f.phase==='walk'&&f.capsule==='true'&&f.level.startsWith('L0')&&!f.coach&&!f.ui.visible&&
  f.mine?.[0]==='m02.ridge-tide'&&Math.abs(f.mine[1]-1.8)<1e-8&&f.mine[2]===0
const rest=f=>foot(f)&&f.ground&&!f.open&&!f.axis&&f.anim==='idle'
const last=()=>frames.at(-1)
const heading=(a,b)=>Math.atan2(b.p[0]-a.p[0],a.p[2]-b.p[2])
const mark=(tag,f)=>record(tag,{n:f.n,p:f.p,anim:f.anim,axis:f.axis,energy:f.energy,ground:f.ground})
const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
async function contact(points){
 finger=true
 await touch('touchStart',points)
}
async function surface(stage){
 const q=await page.evaluate(()=>{
  const one=id=>{
   const b=document.getElementById(id),r=b.getBoundingClientRect(),s=getComputedStyle(b)
   const x=Math.round(r.left+r.width*.5),y=Math.round(r.top+r.height*.5)
   const hit=document.elementFromPoint(x,y)
   let alpha=1
   for(let j=b;j;j=j.parentElement)alpha*=Number(getComputedStyle(j).opacity)
   return {x,y,w:r.width,h:r.height,alpha,visible:!!r.width&&!!r.height&&s.visibility==='visible'&&alpha>0,disabled:!!b.disabled,
    owns:b.contains(hit),hit:hit?.closest('button')?.id||hit?.id||hit?.tagName,under:!!hit?.closest('dialog[open]'),
    text:(b.getAttribute('aria-label')||b.title||b.innerText||'').trim().slice(0,32)}
  }
  return {modal:!!document.querySelector('dialog[open]'),title:document.getElementById('title').textContent,
   buttons:Object.fromEntries(['settings','map','close','stick','jump','run','dodge','attack'].map(k=>[k,one(k)]))}
 })
 record('surface',{stage,...q})
 const access=b=>b.visible&&b.owns&&!b.disabled
 if(q.modal){
  assert(q.title==='世界设置'&&access(q.buttons.close))
  for(const k of ['stick','jump','run','dodge','attack','settings','map'])assert(!q.buttons[k].owns,k+' leaked through settings')
 }else{
  for(const k of ['stick','jump','run','dodge','attack','settings','map'])assert(access(q.buttons[k]),k+' center inaccessible')
 }
 return q
}
async function drag(dx,id){
 const before=last();assert(rest(before))
 const point=await page.evaluate(dx=>{
  const c=document.querySelector('#world')
  for(const y of [174,204,150,227,117])for(const middle of [425,375,472,330]){
   const x=middle-dx/2
   if([0,.25,.5,.75,1].every(r=>document.elementFromPoint(x+r*dx,y)===c))return {x,y}
  }
 },dx)
 assert(point,'no clear canvas')
 point.id=id
 record('drag',{n:before.n,point,dx})
 try{
  await contact([point])
  await touch('touchMove',[{...point,x:point.x+dx}])
 }finally{await release()}
 const idle=await wait(f=>f.n>=before.n+12&&rest(f),80000)
 assert(dist(before,idle)<.04,'camera moved the player')
 mark('lookDone',idle)
}
async function controls(key,direction,id){
 const xy=await page.evaluate(({key,direction})=>{
  const get=(k,u)=>{
   const b=document.getElementById(k),r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height*u
   return {x,y,ok:!!r.width&&!b.disabled&&b.contains(document.elementFromPoint(x,y))}
  }
  return {primary:get('stick',.5-.355*.96*direction),second:key?get(key,.5):null}
 },{key,direction})
 assert(xy.primary.ok&&(!key||xy.second.ok))
 const from=last(),a={x:xy.primary.x,y:xy.primary.y,id}
 assert(rest(from));record('press',{key,direction,n:from.n,p:from.p,xy})
 let run
 try{
  await contact([a])
  run=await wait(f=>!foot(f)||!f.ground||f.n>=from.n+70||dist(f,from)>=1.10,110000)
  record('stride',{key,n:run.n,p:run.p,metres:dist(from,run),angle:heading(from,run),axis:run.axis,anim:run.anim})
  assert(foot(run)&&run.ground&&run.axis&&dist(from,run)>=1.10&&dist(from,run)<3.5)
  if(key)await contact([a,{x:xy.second.x,y:xy.second.y,id:id+1}])
 }finally{await release()}
 record('released',{key,n:last().n})
 // Require affirmative sampled feedback, allowing for queued input at the next real solver tick.
 const min=key==='jump'?72:key==='dodge'?30:18
 const done=await wait(f=>!foot(f)||f.n>run.n+210||f.n>=run.n+min&&rest(f)&&
   (!key||frames.some(v=>v.n>run.n&&v.anim===key)),235000)
 mark('settle',done)
 assert(done.n<=run.n+210&&rest(done))
 const stable=await wait(f=>f.n>=done.n+24,90000)
 const drift=Math.max(...frames.filter(f=>f.n>=done.n).map(f=>dist(done,f)))
 const segment=frames.filter(f=>f.n>run.n&&f.n<=done.n)
 record('rest',{key,n:stable.n,p:stable.p,drift,animations:[...new Set(segment.map(f=>f.anim))],
  high:Math.max(...segment.map(f=>f.p[1]))-run.p[1],energyLow:Math.min(...segment.map(f=>parseFloat(f.energy))),
  excess:dist(run,done),angle:heading(run,done)})
 assert(rest(stable)&&drift<.05)
 assert(foot(done)&&(!key||segment.some(f=>f.anim===key)))
 return {from,run,done,stable,segment}
}
async function tap(k,b){
 const count=events.length
 await page.touchscreen.tap(b.x,b.y)
 const began=Date.now()
 while(events.length<count+3&&Date.now()-began<60000)await new Promise(ok=>setTimeout(ok,55))
 const hit=events.slice(count)
 record('tap',{control:k,events:hit.map(v=>v.event)})
 assert.deepEqual(hit.map(e=>e.event),['pointerdown','pointerup','click'])
 assert(hit.every(e=>e.trusted&&e.device==='touch'&&e.hit&&e.control===k))
}
try{
 const first=await startPlay(true)
 assert(first.level.startsWith('L0')&&Math.hypot(first.p[0],first.p[2]-115)<.13)
 cdp=await ctx.newCDPSession(page)
 const settled=await wait(f=>f.n>=24&&rest(f))
 assert(settled.colliders===19374&&settled.bodies===627)
 const ready=await surface('spawn');assert(!ready.modal)
 await drag(72,10)
 const jump=await controls('jump',1,20)
 await drag(-144,30)
 const dodge=await controls('dodge',1,40)
 const old=last(),hud=await surface('after-dodge')
 assert(!hud.modal)
 await tap('settings',hud.buttons.settings)
 await page.locator('dialog[open] #options').waitFor({state:'visible'})
 const overlay=await surface('settings');assert(overlay.modal)
 await tap('close',overlay.buttons.close)
 await page.locator('dialog[open]').waitFor({state:'detached'})
 const post=await wait(f=>f.n>old.n+12&&rest(f),105000)
 assert(dist(old,post)<.05)
 const screen=await surface('back-to-world');assert(!screen.modal)
 const reverse=await controls('',-1,50)
 const moved=jump.segment.filter(f=>!f.ground)
 assert(moved.length&&moved.some(f=>f.anim==='jump')&&Math.max(...moved.map(f=>f.p[1]))-jump.run.p[1]>1)
 assert(dodge.segment.some(f=>f.anim==='dodge'&&parseFloat(f.energy)<92)&&dist(dodge.run,dodge.done)>2.3)
 assert(Math.abs(heading(jump.from,jump.run)-.36)<.12&&Math.abs(heading(dodge.from,dodge.run)+.36)<.12)
 assert(Math.abs(heading(dodge.run,dodge.done)+.36)<.13&&Math.abs(heading(reverse.from,reverse.run)-Math.PI+.36)<.12)
 assert(frames.every(f=>foot(f)))
 assert(events.every(e=>e.trusted&&e.device==='touch'&&e.hit))
 const downs=events.filter(e=>e.event==='pointerdown')
 assert.deepEqual(downs.map(e=>e.control),['world','stick','jump','world','stick','dodge','settings','close','stick'])
 assert(downs.every(e=>events.some(u=>u.event==='pointerup'&&u.id===e.id&&u.control===e.control)))
 assert(!events.some(e=>e.event==='pointercancel'))
 record('complete',{opening,inputs:events.length,samples:frames.length,first:first.n,last:last().n})
}catch(e){record('hold',{reason:safe(e),call:String(e.stack).match(/smoke\.mjs:\d+:\d+/)?.[0]});process.exitCode=2}
finally{
 try{await closeAll()}catch(e){record('closeIssue',{error:safe(e)});process.exitCode=3}
}
