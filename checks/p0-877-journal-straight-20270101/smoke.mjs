// Direct integrated production entry, isolated headless touch option.
// Only supported UI operations after startup. One clean profile. No refresh or cold restart here.
import {readFileSync as read,writeFileSync,appendFileSync,existsSync,readdirSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {dirname,resolve,join}from 'node:path'
import {homedir}from 'node:os'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
process.umask(0o077)
const [work,browser,app]=process.argv.slice(2).map(x=>resolve(x))
const here=dirname(fileURLToPath(import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex')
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
let held='',notify,observerFailure=false,opening=0
const guard=f=>f.ground&&f.n>0&&f.health==='100%'&&!f.busy&&!f.unsafe&&f.ready&&f.webgl&&f.quality===2&&!f.adaptive&&
 f.drawn[0]>0&&f.drawn[1]>0&&f.guard.join(',')==='7784,5,2'&&f.actor.join(',')==='65,28'&&f.buffers.join(',')==='true,true'&&
 f.closeBoth&&f.viewport.join(',')==='844,390,844,390,1'&&f.solver.join(',')===[f.n,f.n,0].join(',')
const dist=(a,b)=>Math.hypot(a.p[0]-b.p[0],a.p[2]-b.p[2])
async function wait(test,ms=150000){
 const until=Date.now()+ms
 while(!test(frames.at(-1))){
  const left=Math.min(until-Date.now(),610000+start-Date.now())
  assert(left>0&&!observerFailure,'no qualifying frame before deadline')
  await new Promise((ok,no)=>{const timer=setTimeout(()=>no(Error('no new real frame')),left);notify=()=>{clearTimeout(timer);ok()}})
 }
 return frames.at(-1)
}
function observe(){
 const by=id=>document.getElementById(id),c=by('world'),report=q=>console.log('WSL877 '+JSON.stringify(q))
 for(const k of ['keydown','keyup','pointerdown','pointerup','pointercancel','click','wheel'])document.addEventListener(k,e=>{
  const b=e.target.closest('button'),key=e.code||b?.id||b?.dataset.layer||b?.textContent?.slice(0,20)||e.target.id||e.target.tagName
  const hit=e.code||b?.contains(document.elementFromPoint(e.clientX,e.clientY))||false
  const a=e.target.id==="atlas"?e.target.getBoundingClientRect():null
  report({event:k,control:key,hit:hit||!!(a&&e.target===document.elementFromPoint(e.clientX,e.clientY)),device:e.pointerType||(k==='wheel'?'mouse':'keyboard'),id:e.pointerId,x:e.clientX,y:e.clientY,trusted:e.isTrusted,time:performance.now(),
   ...a&&{u:(e.clientX-a.x)*510/a.width-255,v:(e.clientY-a.y)*510/a.height-255,dy:e.deltaY,unit:e.deltaMode}})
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
     last=n;lastOpen=open
     report({n,open,toast:by('toast').style.opacity==='1'?by('toast').textContent:'',hint:by('route').textContent,p:h.p,ground:h.grounded,busy:h.busy,anim:h.anim,health:by('hp')?.style.width,capsule:c.dataset.m02AvatarCollider,level:by('en').textContent,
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
 if(held){const k=held;held='';await page.keyboard.up(k);record('keyupSent',{key:k})}
}
const home=[-61.76424,31.2439,-202.82184],gap=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
async function tap(selector,text){
 const loc=page.locator(selector).filter({hasText:text})
 await loc.waitFor({state:'attached'})
 const target=await loc.evaluate(b=>{
  function point(){
   const r=b.getBoundingClientRect()
   for(const [u,v] of [[.5,.5],[.3,.3],[.7,.7],[.2,.1],[.2,.86]]){
    const x=Math.round(r.left+u*r.width),y=Math.round(r.top+v*r.height)
    if(x>1&&x<innerWidth-1&&y>1&&y<innerHeight-1&&b.contains(document.elementFromPoint(x,y)))return [x,y]
   }
  }
  let p=point()
  if(!p){b.scrollIntoView({block:'center',inline:'center',behavior:'instant'});p=point()}
  return {label:b.textContent.slice(0,68),disabled:!!b.disabled,p}
 })
 record('target',target)
 assert(target.p&&!target.disabled&&target.label.includes(text),text)
 const last=events.length
 await page.touchscreen.tap(...target.p)
 const first=Date.now()
 while(events.length-last<3&&Date.now()-first<22000)await new Promise(done=>setTimeout(done,80))
 const trusted=events.slice(last)
 assert.deepEqual(trusted.map(e=>e.event),['pointerdown','pointerup','click'])
 assert(trusted.every(e=>e.device==='touch'&&e.trusted&&e.hit))
}
async function map(){
 await page.keyboard.press('m')
 await page.locator('dialog[open] #wayFast[aria-pressed="true"]').waitFor({state:'visible'})
}
async function startPlay(fresh){
 opening++;frames.length=events.length=0
 record('boot',{opening,source:info.source,web:expected,main:build.indexSHA,launcher:info.launcher,profile:info.profile,empty:!existsSync(parent)})
 loaded=await openWorld({high:true,test});ctx=loaded.ctx;page=loaded.page
 assert(loaded.fresh===fresh&&page.url()===entry&&ctx.pages().length===1&&loaded.seen.has(info.index)&&loaded.seen.has(info.css)&&loaded.seen.has('liora.glb'))
 page.setDefaultTimeout(65000)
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
// L+1 starts at (58,-93), zoom 1.38. Use chart-input's actual wheel anchor and
// client pixels. Only the built-in trusted map picker may request a landing.
async function chart(){
 const canvas=page.locator('canvas#atlas')
 await canvas.waitFor({state:'visible'})
 await canvas.scrollIntoViewIfNeeded()
 let x=58,z=-93,zoom=1.38
 async function target(){
  const r=await canvas.boundingBox()
  assert(r&&r.width>100&&r.height>100)
  const xy=[Math.round(r.x+r.width*(.5+(home[0]-x)*zoom/510)),Math.round(r.y+r.height*(.5+(home[2]-z)*zoom/510))]
  assert(await canvas.evaluate((c,p)=>document.elementFromPoint(...p)===c,xy))
  return xy
 }
 for(let i=0;i<4&&zoom<6;i++){
  const xy=await target()
  await page.mouse.move(...xy)
  const count=events.length
  await page.mouse.wheel(0,-250)
  const began=Date.now()
  while(events.length<=count&&Date.now()-began<12000)await new Promise(done=>setTimeout(done,45))
  const e=events.slice(count).find(a=>a.event==='wheel')
  assert(e?.trusted&&e.control==='atlas'&&e.dy<0&&e.unit===0&&e.hit)
  const next=Math.min(6,zoom*Math.exp(-Math.max(-250,e.dy)*.0025))
  x+=e.u*(1/zoom-1/next);z+=e.v*(1/zoom-1/next);zoom=next
 }
 assert.equal(zoom,6)
 await page.locator('#chartIn:disabled').waitFor({state:'attached'})
 const site=await target(),from=events.length
 await page.touchscreen.tap(...site)
 const began=Date.now()
 while(events.length<from+3&&Date.now()-began<10000)await new Promise(done=>setTimeout(done,60))
 const tap=events.slice(from)
 assert.deepEqual(tap.map(e=>e.event),['pointerdown','pointerup','click'])
 assert(tap.every(e=>e.hit&&e.control==='atlas'&&e.trusted&&e.device==='touch'))
 const px=tap.at(-1),aim=[x+px.u/zoom,z+px.v/zoom]
 const text=await page.locator('#ws-land').textContent()
 record('atlas',{site,zoom,aim,text})
 assert(text.includes('X '+aim[0].toFixed(1))&&text.includes('Z '+aim[1].toFixed(1)))
 assert(Math.hypot(aim[0]-home[0],aim[1]-home[2])<.55)
}
try{
 const first=await startPlay(true)
 assert(first.level.startsWith('L0')&&gap(first.p,[0,0,115])<.13)
 // The sixth solve precedes streaming. Wait for the actual settled grassland.
 const steady=await wait(f=>f&&!f.open&&f.ground&&f.n>=12&&f.level.startsWith('L0'))
 assert(guard(steady)&&steady.colliders===19636-262&&steady.bodies===627)
 await map()
 await tap('#layerNav [data-layer="L+1"]','L+1')
 await chart()
 await tap('#ws-land','传送至 L+1')
 const landed=await wait(f=>f&&!f.open&&f.n>first.n&&f.offer&&f.platform&&f.ground&&gap(f.p,home)<1,75000)
 assert(guard(landed)&&landed.deck>=.96)
 record('platform',{n:landed.n,p:landed.p,normalY:landed.deck})
 await tap('[data-yard="passenger"]','召唤客车')
 const parked=await wait(f=>f?.coach&&(f.coach.phase==='docked'||f.coach.hold),405000)
 const approach=frames.filter(f=>f.coach)
 assert(approach.some(f=>f.coach.speed>0)&&approach.every(f=>guard(f)&&!f.coach.door&&f.coach.deck&&f.coach.same&&!f.coach.hold))
 assert(parked.coach.phase==='docked'&&parked.coach.brake==='brake'&&parked.coach.speed===0&&parked.coach.travel>15&&parked.coach.legs===1)
 record('docked',{n:parked.n,p:parked.p,coach:parked.coach,frames:approach.length})
 await tap('[data-yard="deploy"]','开门放踏板')
 const open=await wait(f=>f?.coach?.door&&f.coach.phase==='docked',35000)
 assert(guard(open)&&open.coach.deck&&open.coach.speed===0)
 await tap('[data-yard="retract"]','收起踏板')
 const closed=await wait(f=>f?.coach&&!f.coach.door&&f.n>open.n,35000)
 assert(guard(closed)&&closed.coach.deck&&closed.coach.speed===0&&closed.coach.brake==='brake')
 assert(events.length>0&&events.every(x=>x.trusted))
 const logBook=await page.evaluate(()=>{
  const state=JSON.parse(localStorage.getItem('windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.windstars.save.2'))
  return {v:state?.saveSchemaVersion,notes:state?.visits?.filter(s=>s.startsWith('windstars.base.journal.')).length}
 })
 assert.deepEqual(logBook,{v:2,notes:0})
 record('complete',{trusted:true,high:true,landed:landed.n,parked:parked.n,deployed:open.n,retracted:closed.n,logBook})
}catch(e){record('hold',{reason:safe(e),call:String(e.stack).match(/smoke\.mjs:\d+:\d+/)?.[0]});process.exitCode=2}
finally{
 try{await closeAll()}catch(e){record('closeIssue',{error:safe(e)});process.exitCode=3}
}
