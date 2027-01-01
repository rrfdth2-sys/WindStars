// Direct integrated production entry, isolated headless touch option.
// Only supported UI operations after startup. Do not touch either save button.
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
let held=false,notify,observerFailure=false
const guard=f=>f.ground&&f.n>0&&f.health==='100%'&&!f.busy&&!f.unsafe&&f.ready&&f.webgl&&f.quality===2&&!f.adaptive&&
 f.drawn[0]>0&&f.drawn[1]>0&&f.guard.join(',')==='7784,5,2'&&f.actor.join(',')==='65,28'&&f.buffers.join(',')==='true,true'&&
 f.closeBoth&&f.viewport.join(',')==='844,390,844,390,1'&&f.solver.join(',')===[f.n,f.n,0].join(',')
const dist=(a,b)=>Math.hypot(a.p[0]-b.p[0],a.p[2]-b.p[2])
async function wait(test,ms=67000){
 const until=Date.now()+ms
 while(!test(frames.at(-1))){
  const left=Math.min(until-Date.now(),342000+start-Date.now())
  assert(left>0&&!observerFailure,'no qualifying frame before deadline')
  await new Promise((ok,no)=>{const timer=setTimeout(()=>no(Error('no new real frame')),left);notify=()=>{clearTimeout(timer);ok()}})
 }
 return frames.at(-1)
}
function observe(){
 const by=id=>document.getElementById(id),c=by('world'),report=q=>console.log('WSL876 '+JSON.stringify(q))
 for(const k of ['keydown','keyup','pointerdown','pointerup','pointercancel','click'])document.addEventListener(k,e=>{
  const key=e.code||e.target.closest('button')?.id||e.target.id||e.target.tagName
  const hit=e.code||document.elementFromPoint(e.clientX,e.clientY)?.closest('button')?.id||''
  report({event:k,control:key,hit,device:e.pointerType||'keyboard',id:e.pointerId,x:e.clientX,y:e.clientY,trusted:e.isTrusted,time:performance.now()})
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
    if(n>0&&g&&h&&y){
     last=n;lastOpen=open
     report({n,open,p:h.p,ground:h.grounded,busy:h.busy,anim:h.anim,health:by('hp')?.style.width,capsule:c.dataset.m02AvatarCollider,level:by('en').textContent,
      quality:by('quality').selectedIndex,adaptive:by('adaptive').checked,ready:document.body.dataset.ready==='1'&&!by('loading'),webgl:!!gl,
      viewport:[innerWidth,innerHeight,c.width,c.height,devicePixelRatio],actor:[h.bones,h.clips.length],bodies:h.bodies,colliders:h.colliders,
      drawn:[h.renderer.calls,h.renderer.triangles],guard:[g.owned,g.vehicles,g.lifts],active:m.active,buffers:m.buffers,solver:[s.steps,s.restored,s.bypass],
      unsafe:m.fallback||g.fallbacks||false,closeBoth:!!(!y.routeGrant&&y.receiver.closed&&y.receiver.bufferEnabled&&y.receiver.bufferSolid&&!y.receiver.authority&&!y.receiver.donorMounted),time:performance.now()})
    }
   }
   requestAnimationFrame(sample)
  }catch(e){report({observingError:String(e.message).slice(0,112)})}
 }
 sample()
}
async function release(){
 if(held){await page.keyboard.up('w');held=false;record('released')}
}
try{
 record('boot',{source:info.source,web:expected,main:build.indexSHA,launcher:info.launcher,profile:info.profile,empty:!existsSync(parent)})
 loaded=await openWorld({high:true,test});ctx=loaded.ctx;page=loaded.page
 assert(loaded.fresh&&page.url()===entry&&ctx.pages().length===1&&loaded.seen.has(info.index)&&loaded.seen.has(info.css)&&loaded.seen.has('liora.glb'))
 page.setDefaultTimeout(60000)
 record('opened',{fresh:loaded.fresh,entry:true,browser:ctx.browser().version(),seen:loaded.seen.size,...profile()})
 page.on('filechooser',()=>filePicker++);page.on('download',()=>download++);page.on('framenavigated',f=>{if(f===page.mainFrame())nav++})
 page.on('console',m=>{
  const s=m.text();if(!s.startsWith('WSL876 '))return
  const f=JSON.parse(s.slice(7))
  if(f.event){events.push(f);record('input',f)}
  else if(f.config){record('config',f)}
  else if(f.observingError){observerFailure=true;record('observerFailure',f)}
  else {frames.push(f);record('frame',f)}
  const fn=notify;notify=undefined;fn?.()
 })
 await page.evaluate(observe)
 const birth=await wait(f=>f&&!f.open&&f.ground&&f.n>0&&f.ready&&f.drawn[0]>0)
 assert(guard(birth)&&birth.level.startsWith('L0')&&Math.hypot(birth.p[0],birth.p[2]-115)<.12)
 record('grass',{n:birth.n,p:birth.p})
 await page.keyboard.press('m')
 await page.locator('dialog[open] #wayFast[aria-pressed="true"]').waitFor({state:'visible'})
 const select=page.locator('#site-6')
 const panel=await page.evaluate(()=>{
  const e=document.getElementById('site-6'),r=e?.getBoundingClientRect()
  const target=(x,y)=>e?.contains(document.elementFromPoint(x,y))
  let p
  if(r)for(const [a,b]of [[.5,.5],[.28,.32],[.65,.71],[.4,.15],[.8,.86]]){
   const x=Math.round(r.left+r.width*a),y=Math.round(r.top+r.height*b)
   if(target(x,y)){p={x,y};break}
  }
  return {title:e?.textContent.slice(0,46),disabled:!!e?.disabled,p,layers:[...document.querySelectorAll('#layerNav [data-layer]')].map(e=>e.dataset.layer),dialog:!!document.querySelector('dialog[open]')}
 })
 assert(panel.dialog&&!panel.disabled&&panel.title.includes('碧峡栈道')&&panel.layers.length===5)
 if(!panel.p){
  await select.scrollIntoViewIfNeeded()
  panel.p=await select.evaluate(e=>{const r=e.getBoundingClientRect(),x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2)
   return e.contains(document.elementFromPoint(x,y))?{x,y}:null})
 }
 record('map',panel);assert(panel.p)
 await page.touchscreen.tap(panel.p.x,panel.p.y)
 const near=f=>f&&!f.open&&f.level.startsWith('L0')&&Math.hypot(f.p[0]-107,f.p[2]-34.974)<.35
 const landing=await wait(f=>near(f)&&f.ground)
 assert(guard(landing))
 const settle=await wait(f=>near(f)&&f.ground&&f.anim==='idle'&&f.n>landing.n)
 assert(guard(settle))
 const touched=events.filter(v=>v.control==='site-6')
 assert(touched.length>=3&&touched.every(v=>v.trusted&&v.device==='touch'&&v.hit==='site-6')&&touched.map(t=>t.event).join(',')==='pointerdown,pointerup,click')
 assert(events.filter(v=>v.control==='KeyM'&&v.trusted).map(v=>v.event).join(',')==='keydown,keyup')
 record('landed',{arrival:landing.n,settled:settle.n,p:settle.p,committed:true})
 if(Date.now()-start<224000){
  held=true
  let moved
  try{await page.keyboard.down('w');moved=await wait(f=>f&&f.n>settle.n&&dist(f,settle)>.08,45000)}finally{await release()}
  const at=frames.at(-1).n
  const stopped=await wait(f=>f&&f.n>at&&f.ground&&!f.open&&f.anim==='idle')
  assert(guard(stopped)&&dist(stopped,settle)>.08&&dist(stopped,settle)<5)
  assert(events.filter(v=>v.control==='KeyW'&&v.trusted).map(v=>v.event).join(',')==='keydown,keyup')
  record('walked',{moving:moved.n,stopped:stopped.n,p:stopped.p,distance:dist(stopped,settle)})
 }else record('walkNotRun',{reason:'insufficient exit reserve'})
 assert(!filePicker&&!download&&!nav&&!observerFailure&&!loaded.errors.length)
 record('complete',{filePicker,download,nav,seen:loaded.seen.size,errors:loaded.errors.length})
}catch(e){record('hold',{reason:safe(e)});process.exitCode=2}
finally{
 try{await release()}catch(e){record('releaseIssue',{error:safe(e)})}
 if(ctx)await ctx.close()
 record('closed',{closed:!!ctx&&page.isClosed(),disconnected:!!ctx&&!ctx.browser()?.isConnected(),...profile()})
}
