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
const test={directory,browser,touch:true,viewport:{width:800,height:400},args:[
 '--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run']}
let loaded,ctx,page,filePicker=0,download=0,nav=0
const profile=()=>({
 freshPath:existsSync(join(directory,'Profile','Default')),
 onlyExpected:readdirSync(parent).join(',')===info.profile,
 exportsMade:existsSync(join(work,'Downloads','WindStars'))||existsSync(join(directory,'Downloads','WindStars'))
})
function readUI(){
 const $=s=>document.querySelector(s),canvas=$('#world'),d=canvas.dataset
 const box=e=>{
  if(!e||e.hidden||!e.getClientRects().length||!e.checkVisibility({visibilityProperty:true,opacityProperty:true}))return null
  const r=e.getBoundingClientRect(),x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2)
  return {x,y,w:r.width,h:r.height,hit:e.contains(document.elementFromPoint(x,y)),disabled:!!e.disabled,
   inView:r.top>=0&&r.left>=0&&r.bottom<=innerHeight&&r.right<=innerWidth,label:e.innerText?.slice(0,35)}
 }
 const map=JSON.parse(d.m02DualTrains||'[]'),control=$('#m02-rail-controls:not([hidden])')
 const button=k=>box(control?.querySelector('button[data-m02="'+k+'"]'))
 const a=canvas.__p0SealedRead(),s=canvas.__p0SolverRead(),h=canvas.c03ReadOnly,g=canvas.__p0Guard53()
 return {n:a.steps,phase:d.m02RidePhase,position:h.p,ground:h.grounded,health:$('#hp')?.style.width,avatar:d.m02AvatarCollider,
  station:d.m02Station,board:button('board'),gear:box($('#settings')),stick:box($('#stick')),attack:box($('#attack')),
  drive:['forward','back','auto','exit'].map(button),shaft:[...control?.querySelectorAll('button[data-m02-shaft]')||[]].map(x=>[x.hidden,x.disabled]),
  turn:JSON.parse(d.m02TideSwitch||'null')?.real?.locked,cart:map[2],buffers:a.buffers,guard:[g.owned,g.vehicles,g.lifts],
  solver:[s.steps,s.restored,s.bypass],unsafe:a.fallback||g.fallbacks||false,
  gearOpen:!!$('dialog[open]'),quality:$('#quality')?.selectedIndex,adaptive:$('#adaptive')?.checked,
  coarse:matchMedia('(pointer:coarse)').matches,size:[innerWidth,innerHeight,canvas.width,canvas.height],
  worldReady:document.body.dataset.ready,level:$('#en')?.innerText,
  details:!!$('#content')?.open,export:box($('#exportSave')),import:box($('#importSave')),backup:box($('#exportPrevious')),
  hasWebGL:!!canvas.getContext('webgl2'),hasLabelCSS:[...document.styleSheets].some(sh=>[...sh.cssRules].some(r=>r.selectorText?.includes('data-m02-shaft')&&r.selectorText?.includes('auto')&&r.style?.minWidth?.includes('6em')))}
}
const snapshot=async tag=>{const q=await page.evaluate(readUI);record(tag,q);return q}
const good=b=>b?.hit&&b.inView&&!b.disabled
const guard=q=>q.worldReady==='1'&&q.coarse&&q.quality===2&&!q.adaptive&&q.hasWebGL&&q.hasLabelCSS&&q.buffers.length===2&&q.buffers.every(Boolean)&&q.solver.join(',')===[q.n,q.n,0].join(',')&&!q.unsafe
const tap=async sel=>{
 const e=page.locator(sel)
 await e.waitFor({state:'visible'})
 await e.scrollIntoViewIfNeeded()
 const v=await e.evaluate(b=>{
  const r=b.getBoundingClientRect()
  for(const fy of [.5,.25,.75])for(const fx of [.5,.2,.8]){
   const x=Math.round(r.left+fx*r.width),y=Math.round(r.top+fy*r.height)
   if(b.contains(document.elementFromPoint(x,y)))return {x,y,active:!b.disabled}
  }
 })
 assert(v?.active,'unavailable '+sel)
 record('tap',{sel,...v})
 await page.touchscreen.tap(v.x,v.y)
}
try{
 record('boot',{launcher:sha(read(launch)),web:expected,profile:info.profile,fresh:!existsSync(parent),high:true,
  invocation:'direct integrated openWorld, isolated HOME'})
 loaded=await openWorld({high:true,test});page=loaded.page;ctx=loaded.ctx
 assert(loaded.fresh&&page.url()===entry&&loaded.seen.has(info.css)&&loaded.seen.has(info.index))
 page.setDefaultTimeout(135000)
 record('opened',{entry:page.url()===entry,browser:ctx.browser().version(),fresh:loaded.fresh,css:loaded.seen.has(info.css),...profile()})
 page.on('filechooser',()=>filePicker++)
 page.on('download',()=>download++)
 page.on('framenavigated',f=>{if(f===page.mainFrame())nav++})
 page.on('console',m=>{if(m.text().startsWith('WSDRIVE '))record('touch',JSON.parse(m.text().slice(8)))})
 await page.evaluate(()=>{
  const key=e=>{const b=e.closest('button,summary')||e;return b.dataset?.m02||b.dataset?.layer||b.id||b.tagName}
  for(const t of ['pointerdown','pointerup','pointercancel','click'])document.addEventListener(t,e=>{
   const under=document.elementFromPoint(e.clientX,e.clientY)
   console.log('WSDRIVE '+JSON.stringify({kind:t,id:e.pointerId,device:e.pointerType,trusted:e.isTrusted,key:key(e.target),hit:under&&key(under),x:e.clientX,y:e.clientY}))
  },{passive:true,capture:true})
 })
 await page.waitForFunction(()=>{const c=document.querySelector('#world');return c.__p0SealedRead().steps>=24&&c.c03ReadOnly.grounded&&!c.c03ReadOnly.busy})
 const meadow=await snapshot('meadow')
 assert(guard(meadow)&&good(meadow.stick)&&good(meadow.gear)&&good(meadow.attack)&&meadow.phase==='walk')
 await tap('#settings')
 await page.locator('dialog[open]').waitFor({state:'visible'})
 if(!await page.locator('#content').evaluate(e=>e.open))await tap('#content > summary')
 const exp=page.locator('#exportSave'),imp=page.locator('#importSave')
 await exp.waitFor({state:'visible'});await imp.waitFor({state:'visible'})
 await exp.scrollIntoViewIfNeeded();await imp.scrollIntoViewIfNeeded()
 const menu=await snapshot('menu')
 assert(menu.gearOpen&&menu.details&&good(menu.export)&&good(menu.import)&&!menu.backup)
 assert.equal(menu.export.label,'导出存档');assert.equal(menu.import.label,'导入存档')
 await tap('#close')
 await page.locator('dialog[open]').waitFor({state:'hidden'})
 await tap('#map')
 await page.locator('#wayFast[aria-pressed="true"]').waitFor({state:'visible'})
 const layers=await page.locator('#layerNav [data-layer]').evaluateAll(list=>list.map(e=>e.dataset.layer))
 record('world-map',{layers,fast:true})
 assert.equal(layers.length,5)
 await tap('button[data-layer="L-2"]')
 await page.locator('button[data-layer="L-2"][aria-pressed="true"]').waitFor({state:'visible'})
 await tap('#chartIn');await tap('#chartIn')
 const rect=await page.locator('#atlas').boundingBox(),zoom=3.65*1.5**2
 const x=Math.round(rect.x+rect.width*(.5+27.9*zoom/510)),y=Math.round(rect.y+rect.height*(.5-28.3*zoom/510))
 assert(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==='atlas',[x,y]))
 await page.touchscreen.tap(x,y)
 await page.locator('#ws-land:enabled').waitFor({state:'visible'})
 const preview=await page.locator('#ws-land').innerText()
 record('preview',{preview,x,y})
 assert.equal(preview,'传送至 L-2 · X -90.2 / Z -198.3')
 await tap('#ws-land')
 await page.waitForFunction(()=>{const c=document.querySelector('#world');return c.c03ReadOnly.grounded&&c.dataset.m02CanBoard==='true'&&c.dataset.m02Station==='m02.tide-ledge.b'})
 const platform=await snapshot('berth')
 assert(guard(platform)&&good(platform.board)&&platform.cart[2]===0)
 const controls='#m02-rail-controls:not([hidden]) '
 await tap(controls+'button[data-m02="board"]')
 await page.waitForFunction(()=>document.querySelector('#world').dataset.m02RidePhase==='ride')
 const on=await snapshot('seat')
 assert(guard(on)&&on.ground&&!on.stick&&!on.attack&&on.drive.every(good)&&good(on.gear)&&on.cart[2]===0)
 assert.deepEqual(on.drive.map(v=>v.x),[288,342,427,512])
 assert.equal(on.drive[2].w,112)
 await tap(controls+'button[data-m02="exit"]')
 await page.waitForFunction(()=>{const c=document.querySelector('#world');return c.c03ReadOnly.grounded&&c.dataset.m02RidePhase==='walk'&&c.dataset.m02CanBoard==='true'})
 const off=await snapshot('off')
 assert(guard(off)&&good(off.stick)&&good(off.gear)&&good(off.attack)&&good(off.board)&&off.cart[2]===0&&!off.drive.some(Boolean))
 assert(filePicker===0&&download===0&&nav===0&&loaded.errors.length===0)
 record('complete',{filePicker,download,nav,files:loaded.seen.size,errors:loaded.errors.length})
}catch(e){
 record('hold',{reason:safe(e)})
 process.exitCode=2
}finally{
 if(ctx)await ctx.close()
 record('closed',{closed:!!ctx&&page.isClosed(),disconnected:!!ctx&&!ctx.browser()?.isConnected(),...profile()})
}
