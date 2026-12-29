// External Linux adapter for the unmodified node play.mjs --high path.
// Synthetic start via built-in file picker only. No direct slot access, runtime state changes or clock hooks.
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
 scope:'Original high entry in a fresh Linux profile, followed by a synthetic local position via Settings import. Separate native plate, separate document. No continuous route from natural spawn. Software renderer only.',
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
const input=join(cwd,"../local-input.private.json")
const fixture=sha(read(input))
assert.equal(fixture,"f1a8920ac96a4892a4d2e61707be7482f36187e5466b455060e48e80cb6131b5")
report.fixtureSHA256=fixture
let doc=1
const image=(name,data)=>{
 assert(data.startsWith('data:image/jpeg;base64,'))
 const b=Buffer.from(data.slice(data.indexOf(',')+1),'base64')
 assert(b.length>16000&&b[0]===255&&b[1]===216)
 write(join(out,name+'.jpg'),b,{flag:'wx'})
 report.images[name]={bytes:b.length,sha256:sha(b)}
 save()
}
async function plates(){
 step('isolated-plate')
 const view=await ctx.newPage()
 report.plateErrors=[]
 try{
  const base='https://roost.invalid/'
  const script=read(join(cwd,'../plate.private.js'))
  report.plateJS=sha(script)
  const allowed={'scenery.glb':'model/gltf-binary','strokes.ktx2':'image/ktx2','basis/basis_transcoder.js':'text/javascript','basis/basis_transcoder.wasm':'application/wasm'}
  view.on('pageerror',e=>{report.plateErrors.push(e.name);console.error('PLATE',e.message.slice(0,140))})
  view.on('console',m=>{if(m.type()==='error'){report.plateErrors.push('console');console.error('PLATE',m.text().slice(0,190))}})
  await view.route(base+'**',r=>{
   const k=r.request().url().slice(base.length)
   if(k==='')return r.fulfill({contentType:'text/html',body:'<!doctype html><html><meta charset=utf-8><body style="margin:0"><canvas></canvas><script src="/plate.js"></script></body></html>'})
   if(k==='plate.js')return r.fulfill({contentType:'text/javascript',body:script})
   if(k==='favicon.ico')return r.fulfill({status:204})
   if(Object.hasOwn(allowed,k))return r.fulfill({contentType:allowed[k],body:read(join(cwd,'web',k))})
   return r.abort()
  })
  await view.goto(base,{waitUntil:'domcontentloaded',timeout:80000})
  await view.waitForFunction(()=>window.pair?.after||window.pairError,undefined,{timeout:150000})
  const pair=await view.evaluate(()=>window.pair)
  assert(pair?.before&&pair?.after)
  for(const k of ['before','after']){image(k,pair[k].png);delete pair[k].png}
  report.plate=pair
  console.log('PAIRED',pair.before.main,pair.after.main)
 }catch(e){report.plateFailure=e.name;console.error('PLATE-HOLD',e.message.slice(0,190))}
 finally{save();await view.close().catch(()=>{});await page.bringToFront()}
}
async function click(s){
 const loc=typeof s==='string'?at(s):s
 await loc.waitFor({state:'visible',timeout:180000})
 await loc.scrollIntoViewIfNeeded()
 const r=await loc.boundingBox()
 assert(r&&r.width>0&&r.height>0)
 await page.mouse.click(r.x+r.width*.5,r.y+r.height*.5)
}
async function ready(){
 await page.waitForFunction(()=>document.body?.dataset.ready==='1'&&document.querySelector('#world')?.c03ReadOnly?.grounded&&
  document.querySelector('#quality')?.selectedIndex===2&&!document.querySelector('dialog')?.open&&
  document.querySelector('#world').__p0SealedRead().steps>=12,null,{timeout:420000})
 assert.equal(page.url(),entry)
}
async function run(){
 await ready()
 const a=await state('spawn')
 assert.equal(a.title,'风语草原');assert(Math.hypot(a.p[0],a.p[2]-115)<.5)
 step('settings')
 await page.keyboard.press('Escape')
 await at('dialog[open]').waitFor({state:'visible'})
 if(!await at('#content[open]').count())await click('#content > summary')
 step('import-file')
 const chooser=page.waitForEvent('filechooser',{timeout:180000})
 await click('#importSave')
 const pick=await chooser
 assert.equal(await pick.element().getAttribute('id'),'saveFile')
 await pick.setFiles(input)
 const ok='#previewPack button[data-action="confirm"]'
 await at(ok).waitFor({state:'visible'})
 step('confirmed-synthetic-start')
 const next=page.waitForEvent('framenavigated',{predicate:f=>f===page.mainFrame(),timeout:180000})
 await click(ok)
 await next;doc=2
 await page.waitForLoadState('domcontentloaded')
 await ready()
 const p=await state('forest')
 assert.equal(p.title,'银月森林')
 assert(Math.hypot(p.p[0]+112.5,p.p[1]-6.17,p.p[2]+16)<.25)
 step('open-walk')
 await page.keyboard.press('m')
 await click('#wayNavigate')
 const panel=at('#wayList details[data-m04-roost="silver"]')
 await panel.waitFor({state:'visible'})
 report.offer=(await panel.innerText()).replace(/\s+/g,' ')
 assert(report.offer.includes('沿林径看双鸮'));save()
 await click(panel.getByRole('button'))
 await at('dialog[open]').waitFor({state:'detached'})
 step('W')
 await page.keyboard.down('w')
 try{
  await page.waitForFunction(()=>{const r=document.querySelector('#world').c03ReadOnly;return r.p[2]<=-20.03||r.busy},null,{timeout:300000})
 }finally{await page.keyboard.up('w')}
 const q=await state('watch')
 assert(Math.abs(q.p[2]+20.5)<1.12&&Math.abs(q.p[0]+112.5)<.7)
 step('watch-frame')
 // The production canvas already preserves its native drawing buffer. Read
 // one unedited frame with no DOM overlays, no alteration of the camera.
 const pic=await page.evaluate(()=>document.getElementById('world').toDataURL('image/jpeg',.955))
 image('walk',pic)
 step('listening')
 await page.waitForFunction(()=>document.querySelector('#route').textContent.includes('两只林鸮'),null,{timeout:215000})
 await state('turned')
 step('S')
 await page.keyboard.down('s')
 try{
  await page.waitForFunction(()=>document.querySelector('#world').c03ReadOnly.p[2]>=-16.4,null,{timeout:210000})
 }finally{await page.keyboard.up('s')}
 await page.waitForFunction(()=>document.querySelector('#route').textContent.includes('已收录'),null,{timeout:130000})
 await state('returned')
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
 await plates()
 page.on('pageerror',err=>{report.errors.push(err.name);console.error(err.message.slice(0,150))})
 page.on('crash',()=>report.errors.push('crash'))
 page.on('console',m=>{
  const s=m.text()
  if(s.startsWith('ecoEvent '))report.events.push({...JSON.parse(s.slice(9)),doc})
  if(s.startsWith('ecoPath ')){report.path??=[];report.path.push([...JSON.parse(s.slice(8)),doc]);save();if(report.path.length%3===0)console.log(phase,report.path.at(-1).slice(0,4))}
  if(m.type()==='error'){report.errors.push('console');console.error(s.slice(0,160))}
 })
 await ctx.addInitScript(entry=>{
  if(location.href!==entry||self!==top)return
  for(const type of ['keydown','keyup','click','change','pointerdown','pointerup']){
   document.addEventListener(type,e=>{
    const t=e.target?.closest?.('button,input,summary,canvas')
    console.log('ecoEvent '+JSON.stringify({type,key:e.code,id:t?.id,label:t?.closest?.('[data-m04-roost]')?t.innerText?.slice(0,70):undefined,
     xy:type.startsWith("pointer")?[e.clientX,e.clientY,e.button]:undefined,trusted:e.isTrusted,step:document.querySelector('#world')?.__p0SealedRead?.().steps}))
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
 }).finally(async()=>{if(!page.isClosed())await page.close({runBeforeUnload:true}).catch(()=>ctx.close().catch(()=>{}))})
 return ctx
}
process.once('exit',()=>{if(report.status!=='CLOSED')process.exitCode=1;save()})
