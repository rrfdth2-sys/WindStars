// One local session, P1 entry -> actual file picker -> game restart -> two touch gestures.
// The page only reports its public UI and existing read-only telemetry. No mutable app state access.
import {readFileSync as read,writeFileSync,existsSync,appendFileSync,readdirSync}from 'node:fs'
import {dirname,join,resolve}from 'node:path'
import {createHash}from 'node:crypto'
import {pathToFileURL,fileURLToPath}from 'node:url'
import {setTimeout as poll}from 'node:timers/promises'
import assert from 'node:assert/strict'
import {right}from './lane.mjs'
const [profileRoot,browser,app,src]=process.argv.slice(2).map(x=>resolve(x))
const here=dirname(fileURLToPath(import.meta.url)),meta=JSON.parse(read(join(here,'launch.json')))
const sha=b=>createHash('sha256').update(b).digest('hex'),boot=join(app,'play.mjs')
const {openWorld,entry,validate,expected}=await import(pathToFileURL(boot))
assert.equal(process.env.HOME,profileRoot);assert.equal(expected,meta.web)
assert.equal(sha(read(boot)),meta.launcher);assert.equal(sha(read(browser)),meta.chromium)
assert.equal(sha(read(join(app,'web',meta.index))),meta.indexSHA)
assert.equal(sha(read(join(app,'web',meta.css))),JSON.parse(read(join(here,'rebuilt.json'))).css)
assert.equal(sha(read(join(app,'web','liora.glb'))),meta.hero)
assert.equal(validate().length,101)
const home=join(profileRoot,'.local/share/WindStars'),directory=join(home,meta.profile)
assert(!existsSync(home))
const test={directory,browser,touch:true,viewport:{width:844,height:390},args:[
 '--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run']}
const path=join(profileRoot,'record.jsonl'),start=Date.now(),ms=()=>Date.now()-start
writeFileSync(path,'',{flag:'wx'})
let ctx,page,cdp,opened,down=false,observeError=false,doc=0,navigations=0,pickers=0,downloads=0,closed=false
const frames=[],touch=[],errors=[]
const mark=(kind,data={})=>{
 const note={ms:ms(),doc,kind,...data}
 appendFileSync(path,JSON.stringify(note)+'\n')
 if(kind!=='frame'&&kind!=='pointer'||kind==='frame'&&frames.length%8===1)console.log(kind,note.ms,JSON.stringify(data).slice(0,295))
}
const clean=e=>String(e?.message||e).split('\n')[0].replace(/(?:file:|https?:|[/]workspace[/]|[/]home[/]|[/]tmp[/])\S+/g,'[local]').slice(0,180)
const native=JSON.parse(read(join(here,'fixture.json')))
const raw=JSON.stringify(native.data)
assert.equal(sha(raw),native.payload)
const backup=JSON.stringify({kind:'windstars-save',payload:raw,sha256:sha(raw)})
assert.equal(sha(backup),native.envelope)
const knots=Array.from({length:1701},(_,i)=>right(i/100-3))
function project(p){
 let dist=Infinity,j=0
 for(let i=0;i<knots.length;i++){
  const x=knots[i],r=(p[0]-x.x)**2+(p[2]-x.z)**2
  if(r<dist){j=i;dist=r}
 }
 return {d:j/100-3,lateral:Math.sqrt(dist),height:p[1]-knots[j].y}
}
const active=()=>frames.filter(x=>x.doc===doc),last=()=>frames.at(-1)?.doc===doc?frames.at(-1):undefined
const separation=(u,v)=>Math.hypot(...u.map((x,j)=>x-v[j]))
const status=q=>q&&q.n>0&&q.health===100&&!q.busy&&q.cap&&q.layers&&q.webgl&&q.ready&&q.high&&q.bounds.every(Boolean)&&
 q.actor.join(',')==='65,28'&&q.buffers.join(',')==='true,true'&&!q.failure&&q.guard.join(',')==='7784,5,2,608'&&
 q.solver.join(',')===[q.n,q.n,0].join(',')&&q.bodies===627&&q.screen.join(',')==='844,390,844,390,1'&&q.draw[0]>0&&q.draw[1]>0
const ensure=()=>{assert(ms()<735000,'soft cutoff');assert(!errors.length&&!opened?.errors?.length&&!observeError,'page observer/launcher fault')}
async function waitFor(test,label,stepLimit=250,wall=145000){
 const begin=ms(),n=last()?.n??0
 while(true){
  ensure()
  const x=last()
  if(x&&x.n>0){
   assert(status(x),'frame guard '+label+' '+JSON.stringify(x).slice(0,420))
   if(test(x))return x
   if(n&&x.n-n>stepLimit)throw Error('step bound '+label)
  }
  assert(ms()-begin<wall,'time bound '+label)
  await poll(20)
 }
}
function observer(id){
 const by=n=>document.getElementById(n),c=by('world'),json=k=>JSON.parse(c.dataset[k]||'null')
 const report=v=>console.log('WS_REAL '+JSON.stringify({id,...v}))
 const key=t=>{const b=t.closest?.('button,#stick,summary')||t;return b.id||b.dataset?.action||b.tagName}
 const check=()=>c.__p0SealedRead().steps
 for(const type of ['pointerdown','pointerup','pointercancel','gotpointercapture','lostpointercapture','click'])document.addEventListener(type,e=>{
  const target=e.target.closest?.('button,#stick,summary')||e.target
  report({kind:'pointer',type,n:check(),trusted:e.isTrusted,key:key(e.target),device:e.pointerType,pointer:e.pointerId,primary:e.isPrimary,stamp:e.timeStamp,at:performance.now(),x:e.clientX,y:e.clientY,
          underneath:key(document.elementFromPoint(e.clientX,e.clientY)||document.body),capture:target.hasPointerCapture?.(e.pointerId),axis:by('stick').firstElementChild.style.transform})
 },{capture:true,passive:true})
 const gl=c.getContext('webgl2'),gpu=gl?.getExtension('WEBGL_debug_renderer_info')
 const info={ready:document.body.dataset.ready,coarse:matchMedia('(pointer:coarse)').matches,points:navigator.maxTouchPoints,
  high:by('quality').selectedIndex===2&&!by('adaptive').checked,webgl:!!gl,renderer:gpu?gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL):null,stamp:performance.now(),
  css:[innerWidth,innerHeight],canvas:[c.width,c.height],script:document.querySelector('script[type="module"][src]')?.getAttribute('src')}
 let before=-1
 function monitor(){
  try{
   const a=c.__p0SealedRead(),n=a.steps
   if(n!==before){
    before=n
    const h=c.c03ReadOnly,k=c.__p0Guard53(),s=c.__p0SolverRead(),yard=json('m02UnifiedYard'),b=yard?.receiver,port=json('m02TideShaft'),ride=c.dataset.m02RidePhase
    const q={kind:'frame',at:performance.now(),n,p:h.p,ride,anim:h.anim,action:h.action,modelYaw:h.modelYaw,controlYaw:h.controlYaw,ground:h.grounded,busy:h.busy,actor:[h.bones,h.clips.length],cap:c.dataset.m02AvatarCollider==='true',
     bodies:h.bodies,colliders:h.colliders,health:parseFloat(by('hp').style.width),draw:[h.renderer.calls,h.renderer.triangles],screen:[innerWidth,innerHeight,c.width,c.height,devicePixelRatio],
     webgl:!!gl&&!gl.isContextLost(),ready:document.body.dataset.ready==='1',high:by('quality').selectedIndex===2&&!by('adaptive').checked,
     buffers:a.buffers,guard:[k.owned,k.vehicles,k.lifts,k.kinematic],solver:[s.steps,s.restored,s.bypass],failure:a.fallback||k.fallbacks||false,
     layers:port?.noPublicRouting===true&&port?.closedPort==='m02.ridge-link.run.end'&&port?.externalCap?.id==='m02.ridge-link.saddle.limit',
     bounds:[!!b?.closed,!!b?.bufferEnabled,!!b?.bufferSolid,!!b&&!b.authority,!yard?.routeGrant,!b?.donorMounted],
     dialog:!!document.querySelector('dialog[open]'),axis:by('stick').firstElementChild.style.transform,jump:by('jump')?.innerText,course:by('route')?.textContent?.slice(0,55),level:by('en')?.textContent?.slice(0,60)}
    report(q)
   }
   requestAnimationFrame(monitor)
  }catch(e){report({kind:'observerFault',error:String(e).slice(0,90)})}
 }
 if(id===2)requestAnimationFrame(monitor)
 else {
  const h=c.c03ReadOnly
  info.spawn={p:h.p,anim:h.anim,n:check(),ground:h.grounded,draw:h.renderer,actor:[h.bones,h.clips.length]}
 }
 return info
}
function onMessage(msg){
 if(!msg.text().startsWith('WS_REAL '))return
 const {kind,id,...q}=JSON.parse(msg.text().slice(8))
 if(id!==doc)return
 if(kind==='frame'){
   const v={doc,...q,...project(q.p)};frames.push(v);mark(kind,v)
 }else if(kind==='pointer'){
   const v={doc,...q};touch.push(v);mark(kind,v)
 }else {observeError=true;mark(kind,q)}
}


async function tap(selector,event){
 const el=page.locator(selector)
 await el.waitFor({state:'visible',timeout:70000})
 const hit=()=>el.evaluate(n=>{
  const r=n.getBoundingClientRect()
  for(const fy of [.5,.28,.74,.1,.9])for(const fx of [.5,.32,.67]){
   const x=Math.round(r.left+r.width*fx),y=Math.round(r.top+r.height*fy)
   if(n.contains(document.elementFromPoint(x,y)))return{x,y,text:n.innerText.slice(0,98),enabled:!n.disabled}
  }
 })
 let pt=await hit()
 if(!pt){await el.scrollIntoViewIfNeeded({timeout:20000});pt=await hit()}
 assert(pt?.enabled,'covered '+selector)
 mark('tap',{selector,...pt})
 // Resolve the target before starting the event wait. File-menu actions remain trusted touch taps.
 const completion=event?.()
 await page.touchscreen.tap(pt.x,pt.y)
 return completion
}
async function heldStart(name,points){
 ensure()
 assert(!down)
 down=true
 mark('contact-request',{name,points,n:last().n})
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points})
}
async function release(){
 if(!down)return
 mark('release-request',{n:last()?.n})
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 down=false
}
const ev=(k,kind,i=0)=>touch.filter(x=>x.doc===2&&x.key===k&&x.type===kind)[i]
const startN=(i=0)=>ev('stick','pointerdown',i)?.n
const upN=(i=0)=>ev('stick','pointerup',i)?.n
const snapshot=(name,x)=>mark('sample',{name,n:x.n,p:x.p,d:x.d,lateral:x.lateral,height:x.height,anim:x.anim,axis:x.axis,ground:x.ground,draw:x.draw})
async function targets(aim){
 const delta=aim-native.data.position.yaw
 const spots=await page.evaluate(d=>{
  const pos=(id,f,g)=>{
   const el=document.getElementById(id),r=el.getBoundingClientRect(),x=r.x+r.width*f,y=r.y+r.height*g
   return {x,y,w:r.width,h:r.height,hit:el.contains(document.elementFromPoint(x,y)),disabled:!!el.disabled}
  }
  return [pos('stick',.5+.395*Math.sin(d),.5-.395*Math.cos(d)),pos('jump',.5,.5)]
 },delta)
 assert(spots.every(x=>x.hit&&!x.disabled&&x.w>0),'covered input')
 mark('controls',{aim,delta,spots})
 return spots.map(({x,y},j)=>({x,y,id:j+1}))
}
async function loadFixture(){
 await tap('#settings')
 if(!await page.locator('#content').evaluate(x=>x.open))await tap('#content > summary')
 const chooser=await tap('#importSave',()=>page.waitForEvent('filechooser',{timeout:98000}))
 assert.equal(await chooser.element().getAttribute('id'),'saveFile')
 assert.equal(pickers,1)
 await chooser.setFiles({name:'WindStars-save.json',mimeType:'application/json',buffer:Buffer.from(backup)})
 const button='#previewPack [data-action="confirm"]'
 await page.locator(button).waitFor({state:'visible',timeout:47000})
 const preview=await page.locator('#previewPack').innerText()
 mark('import-offer',{bytes:Buffer.byteLength(backup),sha256:sha(backup),preview:preview.slice(0,135)})
 assert(preview.includes('恢复并重启')&&preview.includes('导入存档'))
 await tap(button,()=>page.waitForEvent('framenavigated',{predicate:f=>f===page.mainFrame(),timeout:120000}))
 doc=2
 await page.waitForLoadState('domcontentloaded')
 await page.waitForFunction(()=>document.body?.dataset.ready==='1'||document.getElementById('loading')?.textContent?.includes('失败'),null,{timeout:218000})
 assert.equal(page.url(),entry);assert.equal(navigations,1);assert.equal(ctx.pages().length,1)
 assert.equal(await page.locator('#loading').count(),0)
 const info=await page.evaluate(observer,doc)
 mark('restored-world',info)
 assert(info.ready==='1'&&info.high&&info.webgl&&info.coarse&&info.points>=1&&info.script.endsWith(meta.index))
}
async function drive(){
 const dry=await waitFor(x=>x.n>=24&&x.ground&&x.anim==='idle'&&!x.dialog&&!x.axis,'standing on dry ground',70)
 snapshot('dry',dry)
 assert(separation(dry.p,native.data.position.xyz)<.16&&dry.lateral>.3&&dry.height<-.1)
 const targets1=await targets(native.aim)
 try{
  await heldStart('run + jump',targets1)
  const air=await waitFor(x=>x.n>=startN()+30&&!!ev('jump','pointerdown'),'jump plus stick',64,78000)
  snapshot('air',air)
 }finally{await release()}
 const land=await waitFor(x=>x.n>=upN()+78&&x.ground&&x.anim==='idle'&&!x.axis,'rail stop',150,180000)
 snapshot('land',land)
 assert(active().some(x=>x.n>startN()&&x.n<=upN()+6&&x.anim==='jump'&&!x.ground),'no jump')
 assert(land.lateral<.16&&land.d>1&&land.d<4.25&&Math.abs(land.height)<.09,'not grounded close to rail')
 const [x,,z]=native.ref
 const straight=Math.atan2(x-land.p[0],land.p[2]-z)
 const [pt]=await targets(straight)
 try{
  await heldStart('straight over seam',[{...pt,id:3}])
  const moved=await waitFor(v=>v.d>=8,'cross',146,177000)
  snapshot('over',moved)
 }finally{await release()}
 const stopped=await waitFor(v=>v.n>=upN(1)+36&&v.ground&&!v.axis&&v.anim==='idle','after release',88,94000)
 snapshot('stop',stopped)
 const walk=active().filter(v=>v.n>startN(1)&&v.n<=upN(1)),band=walk.filter(v=>v.d>=4.38&&v.d<=5.58)
 const still=active().filter(v=>v.n>=upN(1)+20)
 const drift=Math.max(...still.map(v=>separation(v.p,stopped.p)))
 const checks={
  takeoff:active().some(v=>!v.ground&&v.height>1),
  realInputs:touch.filter(x=>x.doc===2&&/^pointer(down|up)$/.test(x.type)).length===6&&touch.filter(e=>/^pointer/.test(e.type)).every(e=>e.trusted&&e.device==='touch'&&e.type!=='pointercancel'),
  paired:ev('jump','pointerdown')?.n===startN()&&ev('jump','pointerup')?.n===upN(),
  controls:['stick','jump','stick'].every((k,i)=>['pointerdown','pointerup'].every(t=>ev(k,t,Number(i===2))?.device==='touch')),
  branchApproach:band.length>=2&&band.every(v=>v.lateral<.12&&Math.abs(v.height)<.16),
  noBypass:walk.every(v=>v.ground&&!v.dialog&&v.axis&&!v.busy&&v.lateral<.18&&Math.abs(v.height)<.18)&&walk.some(v=>v.d>=8),
  idle:stopped.d>8&&still.length>=3&&drift<.02&&still.every(v=>!v.axis&&v.ground),
  guards:active().every(v=>status(v)),oneFile:pickers===1&&navigations===1&&downloads===0
 }
 mark('route-audit',{checks,drift,landing:land.n,takeoff:startN(),release1:upN(),walkStart:startN(1),release2:upN(1),stop:stopped.n,window:band.map(v=>[v.n,v.d,v.lateral,v.height])})
 assert(Object.values(checks).every(Boolean),'route checks '+JSON.stringify(checks))
}
async function tidy(){
 if(closed)return
 closed=true
 await release().catch(e=>{errors.push(clean(e))})
 if(cdp)await cdp.detach().catch(e=>{errors.push(clean(e))})
 if(ctx)await ctx.close().catch(e=>{errors.push(clean(e))})
 mark('close',{opened:!!opened,down,navigations,pickers,downloads,frames:frames.length,observations:touch.length,issues:errors,launcherErrors:opened?.errors.map(clean)??[],observeError,files:opened?.seen.size,originalWeb:validate().length===101})
}
process.once('SIGTERM',()=>{tidy().finally(()=>process.exit(124))})
try{
 doc=1
 mark('opening',{source:meta.source,web:expected,profileFresh:!existsSync(home),grade:'Play-High',motion:'CDP touch only'})
 opened=await openWorld({high:true,test})
 ;({ctx,page}=opened)
 assert(opened.fresh&&page.url()===entry&&opened.seen.has('liora.glb')&&opened.seen.has(meta.css)&&opened.seen.has(meta.index))
 assert(ctx.pages().length===1&&readdirSync(home).join(',')===meta.profile)
 page.on('console',onMessage)
 page.on('pageerror',err=>errors.push(clean(err)))
 page.on('framenavigated',f=>{if(f===page.mainFrame())navigations++})
 page.on('filechooser',()=>pickers++)
 page.on('download',()=>downloads++)
 cdp=await ctx.newCDPSession(page)
 const info=await page.evaluate(observer,doc)
 mark('spawn',{version:ctx.browser().version(),fresh:opened.fresh,seen:opened.seen.size,...info})
 assert(info.ready==='1'&&info.webgl&&info.coarse&&info.points>=1&&info.script.endsWith(meta.index))
 await loadFixture()
 await drive()
 ensure()
 mark('completed')
}catch(e){
 errors.push(clean(e))
 mark('halt',{why:clean(e),n:last()?.n,down})
 process.exitCode=1
}finally{
 await tidy()
 if(errors.length||opened?.errors.length||down||observeError)process.exitCode=1
}
