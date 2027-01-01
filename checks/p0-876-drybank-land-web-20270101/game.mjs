// Single high-quality Chromium session. Original launcher, synthetic isolated profile, native controls only.
import {readFileSync as read,writeFileSync as write,appendFileSync as append} from 'node:fs'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
import {prepare,pins,sha} from './terrain.mjs'
import {observe} from './observe.mjs'
import {arm,prefix} from './probe.mjs'
const [app,browser,delta,dir,temp]=process.argv.slice(2,7).map(x=>resolve(x))
const q=await prepare(app,delta,true)
const start=Date.now(),hard=start+Number(process.argv[7])*1000,cutoff=hard-103000
const elapsed=()=>Date.now()-start,remaining=()=>cutoff-Date.now()
const timeline=join(dir,'web.jsonl')
let phase='boot',page,ctx,cdp,latest,game,terminating=false
const controls=new Set()
const meta={start:new Date(start).toISOString(),profile:'fresh requested',opened:false,closed:false,
 shots:[],steps:0,errors:[],flags:q.summary}
const save=()=>write(join(dir,'meta.json'),JSON.stringify(meta,null,1)+'\n')
const safeMessage=e=>String(e.message||e).split('\n')[0].replace(/(?:file:|https?:|[/]workspace[/]|[/]home[/])\S+/g,'[local]').slice(0,180)
const log=x=>append(timeline,JSON.stringify({...x,wall:elapsed(),phase})+'\n')
const mark=(stage,extra={})=>{phase=stage;log({kind:'stage',stage,...extra});console.log(phase,elapsed(),latest?.step)}
const limit=(promise,ms,label)=>new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>reject(Error('timeout '+label)),Math.max(1,ms))
 Promise.resolve(promise).then(v=>{clearTimeout(timer);resolve(v)},e=>{clearTimeout(timer);reject(e)})
})
let wake,disarm=false
const error=e=>{const reason=safeMessage(e);meta.errors.push(reason);log({kind:'failure',reason});save()}
async function nextFrame(predicate,ms=80000){
 const until=Date.now()+ms
 while(!latest||!predicate(latest)){
  assert(remaining()>0&&!terminating,'session bound')
  await limit(new Promise(done=>{wake=done}),Math.min(until-Date.now(),remaining()),'game frame')
 }
 return latest
}
function receive(r){
 log(r)
 if(r.kind==='frame'){
  latest=r
  meta.steps=r.step
  const fn=wake;wake=undefined;fn?.()
 }
 if(r.kind==='ready'){
  meta.navReady=r.at
  if(!disarm){disarm=true;cdp.send('Debugger.disable').catch(error)}
  save()
 }
}
async function before(ctx0,p0){
 ctx=ctx0;page=p0
 page.on('pageerror',error)
 page.on('crash',()=>error(Error('page crash')))
 page.on('console',m=>{
  const txt=m.text()
  if(txt.startsWith('WS876-OBS '))try{receive(JSON.parse(txt.slice(10)))}catch(e){error(e)}
 })
 cdp=await ctx.newCDPSession(page)
 await page.addInitScript(observe,true)
 await arm(cdp,q,receive)
 mark('navigation')
}
async function tap(selector){
 const el=page.locator(selector)
 await el.waitFor({state:'visible',timeout:50000})
 const find=()=>el.evaluate(node=>{
  const r=node.getBoundingClientRect()
  for(const [a,b]of [[.5,.5],[.28,.32],[.65,.71],[.4,.15],[.8,.86]]){
   const x=Math.round(r.left+a*r.width),y=Math.round(r.top+b*r.height)
   if(node.isConnected&&!node.disabled&&node.contains(document.elementFromPoint(x,y)))return {x,y,text:node.textContent.slice(0,48)}
  }
 })
 let p=await find()
 if(!p){await el.scrollIntoViewIfNeeded({timeout:50000});p=await find()}
 assert(p,'not hittable '+selector)
 log({kind:'tap',selector,...p})
 await page.touchscreen.tap(p.x,p.y)
}
const menuOpen=async()=>{
 await page.keyboard.press('m')
 await page.locator('dialog[open] #wayFast[aria-pressed="true"]').waitFor({state:'visible',timeout:60000})
}
const closed=async()=>page.locator('dialog[open]').waitFor({state:'hidden',timeout:70000})
async function free(){
 for(const key of [...controls].reverse()){
  try{await limit(page.keyboard.up(key),18000,'release '+key);controls.delete(key);log({kind:'released',key})}
  catch(e){error(e)}
 }
}
async function walk(origin){
 const distance=f=>Math.hypot(f.p[0]-origin.p[0],f.p[2]-origin.p[2])
 try{
  controls.add('w')
  await page.keyboard.down('w')
  meta.walk=await nextFrame(f=>f.step>origin.step&&distance(f)>.08,60000)
 }finally{await free()}
 const end=latest.step
 meta.stop=await nextFrame(f=>f.step>end&&f.grounded&&f.anim==='idle',70000)
 meta.displacement=distance(meta.stop)
 save()
}
async function view(){
 return page.evaluate(()=>{
  const c=document.getElementById('world'),a=c.c03ReadOnly,s=c.__p0SealedRead()
  return {p:a.p,step:s.steps,grounded:a.grounded,anim:a.anim,yaw:a.controlYaw,
   route:document.getElementById('route').textContent,level:document.getElementById('en').textContent,
   quality:document.getElementById('quality').selectedIndex,dialog:document.querySelector('dialog').open,
   renderer:a.renderer,size:[c.width,c.height]}
 })
}
async function shot(name){
 const before=await view()
 assert(before.quality===2&&!before.dialog&&before.grounded)
 const t=elapsed()
 const result=await limit(cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false}),105000,'snapshot')
 const bytes=Buffer.from(result.data,'base64')
 assert(bytes.length>10240&&bytes.length<3000000)
 write(join(dir,name+'.png'),bytes,{flag:'wx',mode:0o600})
 const item={name,hash:sha(bytes),bytes:bytes.length,width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20),t,
  done:elapsed(),before,after:await view()}
 meta.shots.push(item);log({kind:'screenshot',...item});save()
}
async function run(){
 save()
 game=await q.launch({directory:temp,browser,touch:true,viewport:{width:844,height:390},args:[
  '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist',
  '--disable-background-networking','--disable-component-update','--disable-sync','--mute-audio','--disable-dev-shm-usage','--no-first-run']},before)
 Object.assign(meta,{opened:true,launchMs:elapsed(),fresh:game.fresh,pages:ctx.pages().length,version:ctx.browser()?.version(),seen:game.seen.size})
 assert(page.url()===q.entry&&meta.pages===1&&game.fresh&&game.seen.has('liora.glb'))
 mark('ready')
 const notes=await page.evaluate(p=>performance.getEntriesByName(p,'mark').map(k=>JSON.parse(k.detail)),prefix)
 for(const m of notes)log({kind:'witness',...m})
 meta.notes=notes;console.log('witnesses',notes)
 save()
 meta.setup=await page.evaluate(()=>{
  const c=document.getElementById('world'),gl=c.getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info')
  return {viewport:[innerWidth,innerHeight,devicePixelRatio],size:[c.width,c.height],webgl2:!!gl,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,
   quality:document.getElementById('quality').selectedIndex,adaptive:document.getElementById('adaptive').checked,loading:!!document.querySelector('#loading'),
   saveKeys:localStorage.length,fonts:document.fonts.status}
 })
 const initial=await nextFrame(f=>f.level.startsWith('L0')&&f.grounded&&!f.dialog&&f.step>0&&f.quality===2&&!f.adaptive)
 assert(Math.hypot(initial.p[0],initial.p[2]-115)<.12&&meta.setup.quality===2&&!meta.setup.adaptive)
 meta.surface=initial;save()
 assert(remaining()>110000,'no route budget')
 mark('atlas')
 await menuOpen()
 const item=page.locator('#site-6')
 if(!await item.count())await tap('#layerNav [data-layer="L0"]')
 const title=await item.textContent({timeout:38000})
 assert(title.includes('碧峡栈道')&&await item.isEnabled())
 mark('ravine',{title})
 await tap('#site-6')
 await closed()
 const dest=await nextFrame(v=>v.level.startsWith('L0')&&v.grounded&&!v.dialog&&Math.hypot(v.p[0]-107,v.p[2]-34.974)<.35)
 meta.landing=dest;save()
 const step=dest.step
 meta.settled=await nextFrame(f=>f.step>step&&f.grounded&&f.anim==='idle')
 save()
 if(remaining()>120000){
  mark('screenshot')
  try{await shot('ravine')}catch(e){meta.shotError=safeMessage(e);save()}
 }
 if(remaining()>157000&&!meta.shotError){
  mark('walk')
  await walk(meta.settled)
 }
 mark('complete')
}
process.on('SIGTERM',()=>{terminating=true;void free()})
try{await limit(run(),remaining(),'session bound')}
catch(e){error(e)}
finally{
 terminating=true
 await free()
 Object.assign(meta,{stage:phase,held:controls.size,seen:game?.seen.size,launcherErrors:game?.errors.length})
 save()
 if(ctx){
  try{
   if(page&&!page.isClosed())await limit(page.close({runBeforeUnload:false}),30000,'close page')
   meta.pageClosed=!!page?.isClosed()
  }catch(e){meta.pageError=safeMessage(e)}
  try{await limit(ctx.close(),50000,'close context');meta.closed=true}
  catch(e){meta.closeError=safeMessage(e)}
 }
 meta.elapsed=elapsed();meta.rawHash=sha(read(timeline))
 save()
 console.log('receipt',meta.stage,meta.steps,meta.shots.length,meta.closed,meta.errors)
 if(meta.errors.length||!meta.closed||meta.held)process.exitCode=1
}
