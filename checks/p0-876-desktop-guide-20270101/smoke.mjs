// Direct integrated production entry, isolated headless desktop session.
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
const test={directory,browser,touch:false,viewport:{width:1280,height:720},args:[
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
 f.closeBoth&&f.viewport.join(',')==='1280,720,1280,720,1'&&f.solver.join(',')===[f.n,f.n,0].join(',')
const dist=(a,b)=>Math.hypot(a.p[0]-b.p[0],a.p[2]-b.p[2])
async function wait(test,ms=95000){
 const until=Date.now()+ms
 while(!test(frames.at(-1))){
  const left=Math.min(until-Date.now(),880000+start-Date.now())
  assert(left>0&&!observerFailure,'no qualifying frame before deadline')
  await new Promise((ok,no)=>{const timer=setTimeout(()=>no(Error('no new real frame')),left);notify=()=>{clearTimeout(timer);ok()}})
 }
 return frames.at(-1)
}
function observe(){
 const by=id=>document.getElementById(id),c=by('world'),report=q=>console.log('WSL876 '+JSON.stringify(q))
 for(const k of ['keydown','keyup','pointerdown','pointermove','pointerup','pointercancel','click','wheel'])document.addEventListener(k,e=>{
  if(k==='pointermove'&&e.buttons!==2)return
  const key=e.code||e.target.closest('button')?.id||e.target.id||e.target.tagName
  const hit=e.code||document.elementFromPoint(e.clientX,e.clientY)?.closest('button')?.id||''
  report({event:k,control:key,hit,device:e.pointerType||'keyboard',id:e.pointerId,x:e.clientX,y:e.clientY,buttons:e.buttons,dy:e.deltaY,trusted:e.isTrusted,time:performance.now()})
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
     const hud=by('route'),rect=hud.getBoundingClientRect(),style=getComputedStyle(hud)
     last=n;lastOpen=open
     report({n,open,p:h.p,actorYaw:h.controlYaw,route:hud.textContent,area:by('name').textContent,
      hud:[rect.x,rect.y,rect.width,rect.height,hud.scrollWidth,hud.scrollHeight,style.visibility,style.opacity],ground:h.grounded,busy:h.busy,anim:h.anim,health:by('hp')?.style.width,capsule:c.dataset.m02AvatarCollider,level:by('en').textContent,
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
 if(held){await page.keyboard.up(held);record('released',{key:held});held=false}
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

 const checkClock=()=>assert(Date.now()-start<880000,'bounded session')
 const tap=async(selector,title='')=>{
  checkClock()
  const loc=page.locator('dialog[open] '+selector)
  await loc.waitFor({state:'visible'})
  const point=el=>{
   const r=el.getBoundingClientRect()
   for(const [a,b] of [[.5,.5],[.26,.32],[.7,.72],[.1,.1],[.9,.9]]) {
    const x=Math.round(r.left+r.width*a),y=Math.round(r.top+r.height*b)
    if(el.contains(document.elementFromPoint(x,y)))return {x,y,title:el.textContent.slice(0,64),disabled:el.disabled,pressed:el.getAttribute('aria-pressed')}
   }
  }
  let p=await loc.evaluate(point)
  if(!p){await loc.scrollIntoViewIfNeeded();p=await loc.evaluate(point)}
  record('point',{selector,p})
  assert(p&&!p.disabled&&p.title.includes(title),selector)
  await page.mouse.move(p.x,p.y)
  await page.mouse.down()
  try{}finally{await page.mouse.up()}
  return p
 }
 const travel='windstars.base.strata.crystal'
 await page.keyboard.press('m')
 await page.locator('dialog[open] #wayFast[aria-pressed="true"]').waitFor({state:'visible'})
 await tap('#layerNav [data-layer="L-1"]','L-1')
 await tap('[id="'+travel+'"]','辉晶洞窟')
 const cave=f=>f&&!f.open&&f.level.startsWith('L-1')
 const settled=(n)=>wait(f=>cave(f)&&f.ground&&f.anim==='idle'&&f.n>n)
 const landing=await wait(f=>cave(f)&&f.ground)
 const settle=await settled(landing.n)
 record('landed',{n:landing.n,p:landing.p,settle:settle.n,route:settle.route})
 assert(guard(landing)&&guard(settle)&&Math.hypot(settle.p[0]+144,settle.p[2]+90)<.3)
 assert(events.some(e=>e.control===travel&&e.trusted&&e.event==='click'))
 const [sx,sz]=[-124.84080424531362,-95]
 const range=f=>Math.hypot(f.p[0]-sx,f.p[2]-sz)
 const near=f=>guard(f)&&cave(f)&&range(f)<9.4
 const direct=f=>f.route.startsWith('✧ ')&&f.route.length>4&&f.hud[2]>0&&f.hud[3]>0&&f.hud[6]==='visible'&&Number(f.hud[7])>0
 const walk=async(key,goal,max)=>{
  checkClock()
  const from=frames.at(-1)
  let motion
  try{
   held=key
   await page.keyboard.down(key)
   motion=await wait(f=>f.n>from.n&&(goal(f)||f.n-from.n>max||f.busy||!cave(f)),465000)
  }finally{await release()}
  const f=await settled(frames.at(-1).n)
  record('move',{key,from:from.n,trigger:motion.n,stop:f.n,p:f.p,ground:f.ground,dist:range(f),hint:f.route})
  assert(guard(f)&&dist(f,from)>.04,'walk')
  return f
 }
 const east=await walk('d',f=>f.p[0]>=-122.73,350)
 assert(near(east)&&east.p[0]>sx+.45,'outside target region')
 let front=east
 if(Date.now()-start<659000)front=await walk('w',f=>f.p[2]<=-94.44,81)
 assert(near(front)&&front.p[0]>sx+.25)
 const aim=Math.atan2(sx-front.p[0],front.p[2]-sz)
 const cdp=await ctx.newCDPSession(page)
 const fix=async()=>{const n=frames.at(-1).n;return await settled(n)}
 let intendedYaw=0
 const turn=async(target,dy=0)=>{
  checkClock()
  const f=frames.at(-1)
  const dx=Math.round((target-intendedYaw)/.005)
  const x=640,y=358
  assert(Math.abs(dx)<=605&&Math.abs(dy)<200)
  assert.equal(await page.evaluate(()=>document.elementFromPoint(640,358)?.id),'world')
  await page.mouse.move(x,y)
  try {
   await page.mouse.down({button:'right'})
   await page.mouse.move(x+dx,y+dy)
  } finally {await page.mouse.up({button:'right'})}
  const before=intendedYaw
  intendedYaw+=dx*.005
  const a=await fix()
  record('turn',{before,target,dx,dy,intendedYaw,n:a.n,p:a.p,route:a.route})
  assert(near(a),'view rotation')
 }
 const shots=[]
 async function take(name){
  checkClock()
  const early=frames.at(-1)
  assert(near(early),'off course')
  let timer,started=Date.now()
  const result=await Promise.race([cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false}),new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('screenshot timeout '+name)),55000))]).finally(()=>clearTimeout(timer))
  const buffer=Buffer.from(result.data,'base64'),late=frames.at(-1)
  assert(buffer.readUInt32BE(16)===1280&&buffer.readUInt32BE(20)===720)
  writeFileSync(join(work,name+'.png'),buffer,{flag:'wx'})
  const q={name,bytes:buffer.length,sha256:sha(buffer),waitMs:Date.now()-started,n:[early.n,late.n],pos:late.p,intendedYaw,actorYaw:late.actorYaw,route:late.route,hud:late.hud,valid:near(late)&&direct(early)&&direct(late)&&dist(early,late)<.08}
  record('shot',q);shots.push(q)
  assert(q.valid,'HUD or view changed')
 }
 const away=aim+2.69
 const offset=aim+.67
 await turn(aim,-27)
 await take('center')
 await turn(offset,30)
 await page.mouse.move(640,358)
 await page.mouse.wheel(0,-970)
 await fix()
 await take('read')
 await turn(away)
 await take('away')
 await turn(offset)
 await take('back')
 async function toggle(to){
  await page.keyboard.press('m')
  await tap('#wayNavigate','步行导航')
  await page.locator('dialog[open] #waySigns[aria-pressed="'+!to+'"]').waitFor({state:'visible'})
  await tap('#waySigns',to?'路牌：关':'路牌：开')
  const active=page.locator('dialog[open] #waySigns[aria-pressed="'+to+'"]')
  await active.waitFor({state:'visible'})
  record('switch',{to,label:await active.textContent()})
  await tap('#close')
  await fix()
  await take(to?'on':'off')
 }
 await toggle(false);await toggle(true)
 assert(events.every(e=>e.trusted))
 assert(!filePicker&&!download&&!nav&&!observerFailure&&!loaded.errors.length)
 record('complete',{filePicker,download,nav,seen:loaded.seen.size,errors:loaded.errors.length,shots:shots.length,review:'manual image review required'})
}catch(e){record('hold',{reason:safe(e)});process.exitCode=2}
finally{
 try{await release()}catch(e){record('releaseIssue',{error:safe(e)})}
 if(ctx)await ctx.close()
 record('closed',{closed:!!ctx&&page.isClosed(),disconnected:!!ctx&&!ctx.browser()?.isConnected(),...profile()})
}
