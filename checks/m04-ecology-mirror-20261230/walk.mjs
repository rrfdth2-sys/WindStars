// External Linux adapter for the unmodified node play.mjs --high path.
// New offline profile, no game-state writes, clock hooks, teleports or imported data.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {homedir} from 'node:os'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
process.umask(0o077)
const cwd=process.cwd(),boot=join(cwd,'play.mjs'),out=resolve(process.env.ECO_OUT),mode=process.env.ECO_MODE,exe=process.env.ECO_BROWSER
const sha=b=>createHash('sha256').update(b).digest('hex'),base='41bd43c07a33c6ba583bd92fac18774ae8a87337bee21f25aa0d3a4fef0cdd16'
const edition=mode==='before'?{manifest:base,launcher:'80bcf02b9efc87f0c4df355cbf7ce5002bdaf1606642bf27347db712ce0dbacf'}:JSON.parse(read(join(cwd,'../audit.json')))
assert.equal(sha(read(boot)),edition.launcher)
assert(read(boot,'utf8').includes(edition.manifest))
assert.deepEqual(process.argv.slice(1),[boot,'--high'])
assert.equal(sha(read(exe)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
assert.equal(homedir(),join(out,'home'))
const {chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext
const viewport={width:992,height:600},entry='https://appassets.androidplatform.net/index.html'
const report={mode,...{manifest:edition.manifest,launcher:edition.launcher},driver:sha(read(fileURLToPath(import.meta.url))),entry,viewport,
 scope:'Fresh offline Linux Chromium. High preset, no imported data. Native full-world recorder on software graphics. No hardware inference.',
 errors:[],images:{},states:[],events:[],status:'RUNNING'}
const log=join(out,'run.json')
assert(!existsSync(log))
const save=()=>write(log,JSON.stringify(report,null,1)+'\n')
let ctx,page,done=false
let phase='launch'
function step(name){phase=name;console.log(name);save()}
const at=s=>page.locator(s)
async function state(label){
 const row=await page.evaluate(()=>{
  const q=k=>document.getElementById(k),c=q('world'),r=c.c03ReadOnly,a=c.__p0SealedRead(),g=c.__p0Guard53(),m=c.__p0SolverRead()
  const s=JSON.parse(c.dataset.m02UnifiedYard||'null'),b=s?.receiver
  return {p:r.p,grounded:r.grounded,busy:r.busy,renderer:r.renderer,colliders:r.colliders,bodies:r.bodies,
    frame:a.steps,restored:m.restored,bypass:m.bypass,fallback:!!(a.fallback||g.fallbacks),buffers:a.buffers.map(Number),
    locked:!!(b?.closed&&b.bufferEnabled&&b.bufferSolid&&!b.authority&&!s.routeGrant&&!b.donorMounted),
    title:q('name').textContent,route:q('route').textContent,quality:q('quality').selectedIndex,auto:q('adaptive').checked,flow:q('flow').checked,
    sun:q('sun').value,hour:q('hour').textContent,weather:q('weather').selectedIndex,canvas:[c.width,c.height],
    stars:q('count').textContent,offline:!navigator.onLine,dialog:document.querySelector('dialog').open,
    lost:c.getContext('webgl2').isContextLost(),time:Math.round(performance.now())}
 })
 report.states.push({label,...row});save()
 console.log(label,row.p.map(v=>v.toFixed(3)),row.frame,row.hour,row.route,row.renderer)
 assert(row.quality===2&&row.restored===row.frame&&!row.bypass&&!row.fallback&&row.locked&&!row.busy&&!row.lost)
 assert.deepEqual(row.buffers,[1,1])
 if(label!=='spawn'){
  assert(!row.flow&&!row.auto&&row.weather===0)
  assert.deepEqual(row.canvas,[viewport.width,viewport.height])
 }
 return row
}
async function click(loc){
 await loc.waitFor({state:'visible'})
 const r=await loc.boundingBox()
 assert(r&&r.width&&r.height)
 await page.mouse.click(r.x+r.width*.5,r.y+r.height*.5)
}
async function snap(label){
 console.log('capture',label)
 const b=await page.screenshot({type:'jpeg',quality:94,timeout:600000})
 write(join(out,label+'.jpg'),b,{flag:'wx'})
 report.images[label]={sha256:sha(b),bytes:b.length}
 await state(label)
}
async function census(){
 await page.evaluate(()=>document.getElementById('world').requestRenderOwnerAudit())
 await page.waitForFunction(()=>!!document.getElementById('world').dataset.wsRenderOwnerAudit,null,{timeout:560000})
 const result=await page.evaluate(()=>JSON.parse(document.getElementById('world').dataset.wsRenderOwnerAudit))
 const {scope,draws,triangles,owners}=result
 report.census={scope,draws,triangles,ownerCount:owners.length,local:owners.filter(o=>/m04d|bower|ecology|bloom|butterfly|fern|flower/i.test(o.name))}
 write(join(out,'census.private.json'),JSON.stringify(result))
 save()
}
async function advance(n){await page.waitForFunction(n=>document.querySelector('#world').__p0SealedRead().steps>=n,n,{timeout:450000})}
async function walk(z,name){
 const initial=await state('depart-'+name)
 let q=initial
 for(let i=0;i<3;i++){
  if(Math.abs(z-q.p[2])<.76&&Math.abs(q.p[0])<.64&&q.grounded)break
  const dir=Math.sign(z-q.p[2]),key=dir<0?'w':'s'
  assert(Math.abs(q.p[0])<1.03&&dir!==0&&q.frame-initial.frame<315)
  const brake=z-dir*(i?.16:.44)
  if(i)await page.keyboard.down('Control')
  await page.keyboard.down(key)
  try{
   await page.waitForFunction(({brake,dir,n})=>{
     const c=document.getElementById('world'),r=c.c03ReadOnly
     return (r.p[2]-brake)*dir>=0||r.busy||c.__p0SealedRead().steps>=n+210
   },{brake,dir,n:q.frame},{timeout:1080000})
  }finally{
   await page.keyboard.up(key)
   if(i)await page.keyboard.up('Control')
  }
  const released=await state('release-'+name+'-'+i)
  await advance(released.frame+24)
  q=await state('settle-'+name+'-'+i)
 }
 assert(q.grounded&&Math.hypot(q.p[0],z-q.p[2])<1.06,'walking endpoint')
 return q
}
async function map(label,check){
 step(label)
 await page.keyboard.press('m')
 await click(at('#wayNavigate'))
 const panel=at('#wayList details[data-m04-bower="swallowtail"]')
 await panel.waitFor({state:'visible',timeout:360000})
 const btn=panel.getByRole('button')
 await btn.scrollIntoViewIfNeeded()
 const title=(await panel.innerText()).replace(/\s+/g,' ')
 console.log('MAP',title)
 report.menus??=[];report.menus.push(title);save()
 assert(title.includes(check))
 // Map is paused. A direct compositor image does not change camera or time.
 await snap(label)
 return btn
}
async function hint(text,n,limit){
 await page.waitForFunction(({text,stop})=>{
  const c=document.getElementById('world')
  return document.getElementById('route').textContent.includes(text)||c.__p0SealedRead().steps>=stop
 },{text,stop:n+limit},{timeout:1100000})
 const a=await state('hint-'+text)
 assert(a.route.includes(text),a.route)
 return a
}
async function measure(){
 step('native-meter')
 await click(at('#ws-full-perf-run'))
 await page.waitForFunction(()=>document.getElementById('ws-full-perf-raw').value.includes('"complete"'),null,{timeout:550000})
 const {schema,status,resolution,dpr,renderScale,frames}=JSON.parse(await at('#ws-full-perf-raw').inputValue())
 const keys=['raf','frame','sim','render','steps','draw','tri']
 report.measurement={schema,status,resolution,dpr,renderScale,frames:frames.map(f=>Object.fromEntries(keys.map(k=>[k,f[k]])))}
 assert.equal(status,'complete')
 assert.deepEqual(resolution,[viewport.width,viewport.height]);save()
}
async function run(){
 await page.waitForFunction(()=>document.body?.dataset.ready==='1'&&document.querySelector('#world')?.c03ReadOnly?.grounded&&
  document.querySelector('#quality')?.selectedIndex===2&&!document.querySelector('dialog')?.open&&
  document.querySelector('#world').__p0SealedRead().steps>=18,null,{timeout:720000})
 assert.equal(page.url(),entry)
 const a=await state('spawn')
 assert.equal(a.title,'风语草原');assert(Math.hypot(a.p[0],a.p[2]-115)<.5&&Number(a.stars)===0)
 step('fixed-daylight')
 await page.keyboard.press('Escape')
 await click(at('#flow'))
 await click(at('#adaptive'))
 await click(at('#sun'))
 report.chosenTime=await at('#sun').inputValue()
 await click(at('#close'))
 await page.waitForFunction(()=>!document.querySelector('dialog').open&&document.querySelector('#world').width===innerWidth)
 await state('daylight')
 step('slope')
 // Real right-drag. Character stays still and yaw does not change.
 await page.mouse.move(615,272);await page.mouse.down({button:'right'})
 await page.mouse.move(615,334,{steps:1});await page.mouse.up({button:'right'})
 await state('tilt')
 step('slope-frame')
 await advance(report.states.at(-1).frame+12)
 await state('slope')
 await advance(report.states.at(-1).frame+12)
 await state('meadow')
 assert(+report.chosenTime===12)
 await snap('slope')
 step('owner-count')
 await census()
 if(mode==='after'){
 const button=await map('choose','沿花坡寻蓝蝶')
 await click(button)
 await at('dialog[open]').waitFor({state:'detached'})
 step('downhill')
 const edge=await walk(107,'edge')
 step('butterfly')
 const air=await hint('蓝蝶起飞',edge.frame,96)
 await snap('flight')
 const landed=await hint('蓝蝶落在金盏',air.frame,276)
 await advance(landed.frame+6)
 await snap('landed')
 step('uphill')
 const back=await walk(115,'home')
 if(!back.route.includes('已收录'))console.log('checking field note in atlas')
 await map('journal','已收录 · 花粉渡风')
 await page.keyboard.press('Escape')
 await at('dialog[open]').waitFor({state:'detached'})
 await state('return')
 }
 step('end-record')
 await measure()
 await state('finish')
 done=true;step('complete')
}
chromium.launchPersistentContext=async function(folder,opts){
 assert(resolve(folder).startsWith(homedir()+'/')&&!existsSync(join(folder,'Default')))
 assert(!opts.headless&&opts.chromiumSandbox&&opts.offline&&opts.serviceWorkers==='block'&&opts.viewport===null)
 report.fresh=true
 const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
 ctx=await launch.call(this,folder,{...opts,executablePath:exe,headless:true,chromiumSandbox:false,viewport,deviceScaleFactor:1,locale:'zh-CN',args})
 chromium.launchPersistentContext=launch
 report.engine=ctx.browser()?.version()
 page=ctx.pages()[0]??await ctx.newPage()
 page.on('pageerror',err=>{report.errors.push(err.name);console.error(err.message.slice(0,150))})
 page.on('crash',()=>report.errors.push('crash'))
 page.on('console',m=>{
  const s=m.text()
  if(s.startsWith('ecoEvent '))report.events.push(JSON.parse(s.slice(9)))
  if(s.startsWith('ecoPath ')){report.path??=[];report.path.push(JSON.parse(s.slice(8)));save();if(report.path.length%3===0)console.log(phase,report.path.at(-1).slice(0,4))}
  if(m.type()==='error'){report.errors.push('console');console.error(s.slice(0,160))}
 })
 await ctx.addInitScript(entry=>{
  if(location.href!==entry||self!==top)return
  for(const type of ['keydown','keyup','click','change','pointerdown','pointerup']){
   document.addEventListener(type,e=>{
    const t=e.target?.closest?.('button,input,summary,canvas')
    console.log('ecoEvent '+JSON.stringify({type,key:e.code,id:t?.id,label:t?.closest?.('[data-m04-bower]')?t.innerText?.slice(0,70):undefined,
     trusted:e.isTrusted,step:document.querySelector('#world')?.__p0SealedRead?.().steps}))
   },{capture:true,passive:true})
  }
  let prior=-1
  function sample(){
   const c=document.querySelector('#world'),r=c?.c03ReadOnly
   if(r&&document.body.dataset.ready==='1'){
    const n=c.__p0SealedRead().steps
    if(prior!==n){prior=n;console.log('ecoPath '+JSON.stringify([n,...r.p,r.grounded,r.busy,document.querySelector("#route").textContent]))}
   }
   requestAnimationFrame(sample)
  }
  requestAnimationFrame(sample)
 },entry)
 ctx.once('close',()=>{report.closed=true;report.status=done&&!report.errors.length?'CLOSED':'HOLD';save()})
 step('ready-wait')
 run().catch(async err=>{
  report.failure={phase,name:err.name};process.exitCode=1;save()
  console.error('STOP',phase,String(err.stack).slice(0,430))
  if(!page.isClosed())try{await page.screenshot({path:join(out,'failed.jpg'),type:'jpeg',timeout:16000})}catch{}
 }).finally(async()=>{if(!page.isClosed())await page.close({runBeforeUnload:true}).catch(()=>ctx.close().catch(()=>{}))})
 return ctx
}
process.once('exit',()=>{if(report.status!=='CLOSED')process.exitCode=1;save()})
