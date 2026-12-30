// One fresh, local touch context, launching the unmodified compiled Web entry.
// The launcher exports the URL, validated files and manifest. Only the host
// supplies the mobile viewport and touch device. No bridge, saves or app hooks.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
const [work,browser]=process.argv.slice(2).map(x=>path.resolve(x))
const at=x=>path.join(work,'web1/runner',x)
const hash=b=>createHash('sha256').update(b).digest('hex')
const meta=JSON.parse(fs.readFileSync(path.join(work,'build.json')))
const {entry,expected,validate}=await import(pathToFileURL(at('play.mjs')))
const {chromium}=createRequire(at('play.mjs'))('./runtime/index.js')
const files=validate(), manifest=new Map(files.map(f=>['/'+f.name,f]))
assert(expected===meta.manifest&&files.length===101&&hash(fs.readFileSync(at('play.mjs')))===meta.launcher)
const dir=path.join(work,'touch'),profile=path.join(dir,'Profile')
fs.mkdirSync(dir)
const started=Date.now(),ms=()=>Date.now()-started
const p={scope:'One new Web profile, Chromium mobile emulation, bundled Playwright, locally served verified production index. SwiftShader only. No Android, native bridge, screenshots, imported saves or renderer measurement.',
 version:1,source:meta.source,manifest:expected,launcher:meta.launcher,viewport:[800,400],fresh:!fs.existsSync(profile),
 documents:0,asked:[],events:[],touch:[],frames:[],errors:[],missing:[],complete:false}
const write=()=>fs.writeFileSync(path.join(dir,'receipt.json'),JSON.stringify(p,null,1)+'\n')
const mark=(name,data={})=>{p.events.push({name,ms:ms(),...data});write();console.log(name,ms(),JSON.stringify(data).slice(0,174))}
const safe=e=>String(e?.message||e).split('\n')[0].replace(/(?:file:|https?:|\/workspace\/|\/home\/)\S+/g,'[local]').slice(0,168)
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp','.ktx2':'image/ktx2','.txt':'text/plain; charset=utf-8','.wasm':'application/wasm'}
let ctx,page
const trouble=e=>{p.errors.push(safe(e));write()}
const target='#wayList details[data-m04-cascade="dew"]',dew=target+' button'
const pick='button[data-layer="L-2"]'
const near=v=>!v.busy&&v.ground&&v.cap&&v.level.includes('L-2')&&Math.hypot(v.p[0]+106,v.p[2]+160)<.72&&Math.abs(v.p[1]+25.988)<.32
const guard=v=>v.high&&!v.lost&&!v.fallback&&v.n===v.solve&&v.n===v.restore&&!v.bypass&&v.buffers==='11'&&v.vehicles===5&&v.lifts===2
async function state(label){
 const v=await page.evaluate(()=>{
  const q=id=>document.getElementById(id),c=q('world'),d=c.dataset,h=c.c03ReadOnly,a=c.__p0SealedRead(),s=c.__p0SolverRead(),g=c.__p0Guard53(),y=JSON.parse(d.m02UnifiedYard||'null'),b=y?.receiver
  const paper=!!document.querySelector('dialog[open]'),elem=q('route'),r=elem.getBoundingClientRect()
  const slot=Object.keys(localStorage).find(k=>k.startsWith('windstars.mirror-perf.127k.')&&k.endsWith('.windstars.save.2'))
  const data=slot?JSON.parse(localStorage.getItem(slot)):null
  return {n:a.steps,p:h.p,ground:h.grounded,busy:h.busy,cap:d.m02AvatarCollider==='true',phase:d.m02RidePhase,
   paper,title:paper?q('title').innerText:'',layer:paper?document.querySelector('#layerNav [aria-pressed=true]')?.dataset.layer:null,
   place:q('name').innerText,level:q('en').textContent,route:elem.textContent,routeBox:[r.x,r.y,r.width,r.height],
   hintVisible:elem.getClientRects().length>0&&getComputedStyle(elem).visibility!=='hidden'&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth,
   notice:q('ws-travel-note')?.innerText||'',saveSlot:!!slot,visits:data?.visits?.length,quests:data?.quests?.length,unlockedCount:data?.unlocked?.length,
   solve:s.steps,restore:s.restored,bypass:s.bypass,buffers:a.buffers.map(Number).join(''),vehicles:g.vehicles,lifts:g.lifts,
   closed:!!(b?.closed&&b.bufferEnabled&&b.bufferSolid&&!b.authority&&!y.routeGrant&&!b.donorMounted),
   fallback:!!(a.fallback||g.fallbacks),active:a.active,colliders:h.colliders,bodies:h.bodies,
   high:q('quality').selectedIndex===2&&!q('adaptive').checked,lost:c.getContext('webgl2').isContextLost()}
 })
 mark(label,v)
 assert(guard(v),label+' source safeguards')
 return v
}
async function tap(selector){
 const el=page.locator(selector)
 await el.waitFor({state:'visible',timeout:22000})
 const hit=()=>el.evaluate(n=>{
  let r=n.getBoundingClientRect()
  for(const fy of [.5,.28,.74,.1,.9])for(const fx of [.5,.32,.67]){
   const x=Math.round(r.left+r.width*fx),y=Math.round(r.top+r.height*fy)
   if(n.contains(document.elementFromPoint(x,y)))return {x,y,text:n.innerText.slice(0,98),enabled:!n.disabled}
  }
 })
 let spot=await hit()
 if(!spot){await el.scrollIntoViewIfNeeded({timeout:6000});spot=await hit()}
 assert(spot?.enabled,selector+' not hittable')
 await page.touchscreen.tap(spot.x,spot.y)
 mark('tap',{selector,...spot})
}
async function walking(){
 await tap('#map')
 await page.locator('#wayFast[aria-pressed="true"]').waitFor({state:'visible'})
 await tap('#wayNavigate')
 await page.locator(target).waitFor({state:'visible'})
 const view=await page.evaluate(()=>{
  const q=s=>document.querySelector(s)
  return {panel:q('#wayList [data-m04-cascade]')?.innerText.replace(/\s+/g,' '),title:q('#title')?.innerText,
   layer:q('#layerNav [aria-pressed=true]')?.dataset.layer,clear:!q('#wayClear')?.disabled,
   tabs:[...document.querySelectorAll('#wayList details')].flatMap(n=>Object.keys(n.dataset).filter(k=>k.startsWith('m04')))}
 })
 mark('walking',view)
 assert(view.layer==='L-2'&&view.title.includes('星图导航')&&view.tabs.includes('m04Tour')&&view.tabs.includes('m04Cascade'))
 assert(!view.tabs.some(k=>['m04Bower','m04Roost','m04Windward','m04Prism','m04Lake','m04Quay'].includes(k)))
 return view
}
async function settled(prior,count,must){
 await page.waitForFunction(({n,must})=>{
  const c=document.getElementById('world'),a=c.__p0SealedRead(),s=c.c03ReadOnly
  return !document.querySelector('dialog[open]')&&a.steps>=n&&s.grounded&&!s.busy&&
   (!must||document.getElementById('route').textContent.includes(must))
 },{n:prior+count,must},{timeout:58000,polling:240})
}
try{
 assert(p.fresh)
 mark('start')
 ctx=await chromium.launchPersistentContext(profile,{executablePath:browser,headless:true,chromiumSandbox:false,
  hasTouch:true,isMobile:true,viewport:{width:800,height:400},deviceScaleFactor:1,locale:'zh-CN',serviceWorkers:'block',offline:true,
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking','--disable-dev-shm-usage','--disable-audio-output','--no-first-run']})
 page=ctx.pages()[0]||await ctx.newPage();page.setDefaultTimeout(24000)
 p.browser=ctx.browser()?.version()
 page.on('pageerror',trouble);page.on('crash',()=>trouble('renderer crash'))
 page.on('framenavigated',f=>{if(f===page.mainFrame()){p.documents++;mark('document',{production:f.url()===entry})}})
 page.on('console',msg=>{
   let s=msg.text()
   if(s.startsWith('WS_touch ')){p.touch.push(JSON.parse(s.slice(9)));write()}
   if(s.startsWith('WS_frame ')){p.frames.push(JSON.parse(s.slice(9)));if(p.frames.length%6===0)write()}
   if(msg.type()==='error')trouble(s)
 })
 await ctx.route('**/*',async route=>{
  try{
   const req=route.request(),url=new URL(req.url())
   if(url.origin!==new URL(entry).origin||req.method()!=='GET'||url.username||url.password||(req.isNavigationRequest()&&url.href!==entry))return route.abort()
   if(['/favicon.ico','/__windstars_installed_build.json'].includes(url.pathname))return route.fulfill({status:204})
   const f=manifest.get(decodeURIComponent(url.pathname))
   if(!f){p.missing.push(url.pathname.slice(0,100));write();return route.abort()}
   const body=fs.readFileSync(at('web/'+f.name))
   assert.equal(hash(body),f.sha256)
   if(!p.asked.includes(f.sha256))p.asked.push(f.sha256)
   return route.fulfill({status:200,body,contentType:types[path.extname(f.name)]??'application/octet-stream'})
  }catch(e){trouble(e);return route.abort().catch(()=>{})}
 })
 await page.goto(entry,{waitUntil:'domcontentloaded',timeout:70000})
 await page.waitForFunction(()=>document.body?.dataset.ready==='1'||document.getElementById('loading')?.textContent?.includes('失败'),null,{polling:350,timeout:90000})
 const info=await page.evaluate(()=>{
  const c=document.getElementById('world')
  for(const kind of ['pointerdown','pointerup','click'])document.addEventListener(kind,e=>{
   const t=e.target.closest?.('button,canvas,input,summary')||e.target
   console.log('WS_touch '+JSON.stringify({kind,key:t?.id||t?.dataset?.layer||t?.closest?.('[data-m04-cascade]')?.dataset.m04Cascade||t?.tagName,
    trusted:e.isTrusted,pointer:e.pointerType,off:!!t.disabled,x:e.clientX,y:e.clientY,n:c.__p0SealedRead().steps}))
  },{passive:true,capture:true})
  let past=-1
  const read=()=>{
   const n=c.__p0SealedRead().steps
   if(n!==past){
    past=n
    const s=c.c03ReadOnly
    console.log('WS_frame '+JSON.stringify({n,p:s.p,ground:s.grounded,busy:s.busy,level:document.getElementById('en').textContent,
     route:document.getElementById('route').textContent,map:!!document.querySelector('dialog[open]')}))
   }
   requestAnimationFrame(read)
  }
  if(document.body.dataset.ready==='1')requestAnimationFrame(read)
  return {ready:document.body.dataset.ready,coarse:matchMedia('(pointer:coarse)').matches,multi:navigator.maxTouchPoints,
   res:[innerWidth,innerHeight,c?.width,c?.height],q:document.getElementById('quality')?.selectedIndex,adaptive:document.getElementById('adaptive')?.checked}
 })
 mark('ready',info)
 assert(info.ready==='1'&&info.coarse&&info.multi>=1&&info.q===2&&!info.adaptive&&p.documents===1&&page.url()===entry)
 await settled(0,15)
 const meadow=await state('meadow')
 assert(!meadow.paper&&meadow.saveSlot&&meadow.visits===0&&meadow.quests===0&&meadow.ground&&!meadow.busy&&Math.hypot(meadow.p[0],meadow.p[2]-115)<.14)
 await tap('#map')
 await page.locator('#wayFast[aria-pressed="true"]').waitFor({state:'visible'})
 await tap(pick)
 await page.locator(pick+'[aria-pressed="true"]').waitFor({state:'visible'})
 const layer=await page.evaluate(()=>({layers:document.querySelectorAll('#layerNav [data-layer]').length,
  controls:[...document.querySelectorAll('#destinations button:not(#ws-land)')].map(b=>[b.id,b.disabled]),
  all:document.getElementById('chartBase')?.getAttribute('aria-pressed')==='true',blank:document.getElementById('ws-land')?.disabled}))
 mark('layer',layer);assert(layer.layers===5&&layer.all&&layer.blank&&layer.controls.length===6&&!layer.controls.some(x=>x[1]))
 const times=3
 for(let i=0;i<times;i++)await tap('#chartIn')
 const rect=await page.locator('#atlas').boundingBox(),zoom=3.65*1.5**times
 const x=Math.round(rect.x+rect.width*(.5+12*zoom/510)),y=Math.round(rect.y+rect.height*(.5+10*zoom/510))
 assert(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==='atlas',[x,y]))
 await page.touchscreen.tap(x,y)
 await page.locator('#ws-land:enabled').waitFor({state:'visible',timeout:16000})
 const preview=await page.locator('#ws-land').innerText()
 mark('pick',{rect,zoom,x,y,preview})
 const pos=preview.match(/传送至 L-2 · X ([-.\d]+) \/ Z ([-.\d]+)/)
 assert(pos&&Math.hypot(+pos[1]+106,+pos[2]+160)<.5,preview)
 await tap('#ws-land')
 await page.waitForFunction(()=>!document.querySelector('dialog[open]')||!!document.getElementById('ws-travel-note')?.textContent,null,{polling:220})
 const first=await state('arrival')
 assert(!first.paper&&!first.notice)
 await settled(first.n,16)
 const hold=await state('grounded')
 assert(near(hold)&&hold.closed&&hold.phase==='walk')
 const a=await walking()
 assert(a.panel.includes('菌檐垂露')&&a.panel.includes('沿北壁寻露'))
 await tap(dew)
 await settled(hold.n,4,'沿干路找幼菌')
 const start=await state('guided')
 assert(near(start)&&start.route.includes('沿干路找幼菌'))
 const b=await walking()
 assert(b.panel.includes('结束寻露指引'))
 await tap(dew)
 await settled(start.n,6)
 const off=await state('guide-ended')
 assert(near(off)&&!off.route.includes('沿干路找幼菌'))
 await tap('#map')
 await page.locator('#wayFast[aria-pressed="true"]').waitFor({state:'visible'})
 const again=await state('map-reopened')
 assert(again.paper&&again.layer==='L-2'&&again.title.includes('自由传送'))
 await tap('#close')
 await settled(again.n,6)
 const last=await state('closed')
 assert(near(last)&&last.closed&&!last.paper&&p.documents===1&&page.url()===entry&&!p.errors.length&&!p.missing.length)
 assert(Math.hypot(...last.p.map((x,i)=>x-hold.p[i]))<.16)
 for(const key of ['map','L-2','chartIn','atlas','ws-land','wayNavigate','dew','close']){
  for(const k of ['pointerdown','pointerup','click'])assert(p.touch.some(e=>e.key===key&&e.kind===k&&e.trusted&&e.pointer==='touch'&&!e.off),key+' '+k)
 }
 p.complete=true
 mark('complete',{documents:p.documents,assetsUsed:p.asked.length,entry:page.url()===entry})
}catch(e){p.hold=safe(e);console.log('HOLD',p.hold);process.exitCode=1}
finally{write();if(ctx)await ctx.close()}
