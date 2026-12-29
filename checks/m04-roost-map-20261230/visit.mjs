// Single offline production entry. Only trusted keyboard / mouse input.
// Passive event and existing telemetry reads only. No save import, engine write,
// camera control, simulation clock change, synthetic DOM click or route shortcut.
import {join,resolve} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {readFileSync as read,writeFileSync as write,mkdirSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
process.umask(0o077)
const [site,browser,out]=process.argv.slice(2).map(v=>resolve(v))
const hash=x=>createHash('sha256').update(x).digest('hex')
const audit=JSON.parse(read(join(site,'audit.json')))
const boot=join(site,'runner/play.mjs')
assert.equal(hash(read(boot)),audit.launcher)
assert.equal(hash(read(browser)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
const {openWorld,entry,expected}=await import(pathToFileURL(boot))
assert.equal(expected,audit.manifest)
assert.equal(entry,'https://appassets.androidplatform.net/index.html')
assert(!existsSync(out))
mkdirSync(out,{mode:0o700})
const viewport={width:800,height:450}
const test={browser,directory:out,viewport,args:['--disable-background-networking','--disable-background-timer-throttling',
 '--disable-renderer-backgrounding','--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
const result={scope:'One fresh offline Linux Chromium session, normal mobile diagnostic Web map plus statically linked owl candidate. No Android, handset, Windows or natural long walk.',
 manifest:expected,entry,driver:hash(read(fileURLToPath(import.meta.url))),viewport,images:{},stages:[],events:[],states:[],path:[],errors:[],status:'RUNNING'}
const dump=()=>write(join(out,'run.json'),JSON.stringify(result,null,1)+'\n')
const started=Date.now()
let phase='init',ctx,page,errors,seen
function step(name,extra={}){
 phase=name
 const record={name,ms:Date.now()-started,...extra};result.stages.push(record)
 console.log('step',JSON.stringify(record).slice(0,218));dump()
}
function keep(name,data){
 assert.equal(data[0],255);assert.equal(data[1],216);assert(data.length>5000)
 write(join(out,name+'.jpg'),data,{flag:'wx'})
 result.images[name]={bytes:data.length,sha256:hash(data)}
 dump()
}
async function frame(name){
 const q=await page.evaluate(()=>{
  const c=document.querySelector('#world'),r=c.c03ReadOnly,s=c.__p0SealedRead()
  return {jpeg:c.toDataURL('image/jpeg',.955),p:r.p,steps:s.steps,route:document.querySelector('#route').textContent}
 })
 assert(q.jpeg.startsWith('data:image/jpeg;base64,'))
 keep(name,Buffer.from(q.jpeg.split(',')[1],'base64'))
 result.images[name].pose={p:q.p,steps:q.steps,route:q.route};dump()
}
async function state(label){
 const s=await page.evaluate(()=>{
  const q=id=>document.getElementById(id),c=q('world'),r=c.c03ReadOnly,a=c.__p0SealedRead()
  const g=c.__p0Guard53(),m=c.__p0SolverRead(),yard=JSON.parse(c.dataset.m02UnifiedYard||'null'),b=yard?.receiver
  return {p:r.p,ground:r.grounded,busy:r.busy,title:q('name').textContent,route:q('route').textContent,toast:q('toast').textContent,
   paper:!!document.querySelector('dialog[open]'),steps:a.steps,restored:m.restored,bypass:m.bypass,fallback:!!(a.fallback||g.fallbacks),
   buffers:a.buffers.map(Number),locked:!!(b?.closed&&b.bufferEnabled&&b.bufferSolid&&!b.authority&&!yard.routeGrant&&!b.donorMounted),
   quality:q('quality').selectedIndex,auto:q('adaptive').checked,hour:q('hour').textContent,weather:q('weather').selectedIndex,
   renderer:r.renderer,active:a.active,colliders:r.colliders,bodies:r.bodies,stars:q('count').textContent,canvas:[c.width,c.height],
   lost:c.getContext('webgl2').isContextLost(),offline:!navigator.onLine}
 })
 result.states.push({label,...s});dump()
 console.log('state',label,s.steps,s.p,s.title,s.route,s.renderer)
 assert(s.quality===2&&!s.auto&&s.offline&&!s.lost&&!s.busy&&!s.fallback&&!s.bypass&&s.locked)
 assert.deepEqual(s.buffers,[1,1])
 return s
}
const at=id=>page.locator(id)
const wait=(fn,arg=null,timeout=55000)=>page.waitForFunction(fn,arg,{timeout,polling:'raf'})
async function hit(selector){
 const l=at(selector)
 await l.waitFor({state:'visible',timeout:40000})
 await l.scrollIntoViewIfNeeded({timeout:40000})
 const q=await l.evaluate(el=>{
  const r=el.getBoundingClientRect()
  for(const u of [.5,.27,.73])for(const v of [.5,.24,.76]){
   const x=Math.round(r.left+r.width*u),y=Math.round(r.top+r.height*v)
   if(el.contains(document.elementFromPoint(x,y)))return {x,y,caption:el.innerText?.slice(0,74),disabled:!!el.disabled}
  }
 })
 assert(q&&!q.disabled,'unreachable '+selector)
 step('click '+selector,q);await page.mouse.click(q.x,q.y)
}
async function map(){
 await page.keyboard.press('m')
 await at('#wayFast[aria-pressed="true"]').waitFor({state:'visible',timeout:60000})
 assert(await at('#layerNav [data-layer="L0"][aria-pressed="true"]').isVisible())
}
async function move(k,limit){
 step(k==='w'?'outbound':'inbound',{limit})
 await page.keyboard.down(k)
 try{await wait(({k,limit})=>{
  const r=document.getElementById('world').c03ReadOnly
  return r.busy||(k==='w'?r.p[2]<=limit:r.p[2]>=limit)
 },{k,limit},140000)}finally{await page.keyboard.up(k)}
}
async function run(){
 step('open')
 const opened=await openWorld({test})
 ;({page,ctx,errors,seen}=opened)
 result.fresh=opened.fresh;result.browser=ctx.browser()?.version()
 assert(opened.fresh&&page.url()===entry)
 page.on('console',msg=>{
   const line=msg.text()
   if(line.startsWith('roostEvent ')){result.events.push(JSON.parse(line.slice(11)));dump()}
   if(line.startsWith('roostPath ')){result.path.push(JSON.parse(line.slice(10)));dump()}
 })
 await page.evaluate(()=>{
  const c=document.getElementById('world')
  for(const event of ['click','wheel','keydown','keyup']){
   document.addEventListener(event,e=>{
    const b=e.target.closest?.('button,input,canvas')
    console.log('roostEvent '+JSON.stringify({type:event,trusted:e.isTrusted,key:e.code,x:e.clientX,y:e.clientY,
      delta:e.deltaY,id:b?.id,owl:b?.closest?.('[data-m04-roost]')?.dataset.m04Roost,steps:c.__p0SealedRead().steps}))
   },{passive:true,capture:true})
  }
  let last=-1
  function read(){
   const n=c.__p0SealedRead().steps,r=c.c03ReadOnly
   if(n!==last){
    last=n
    console.log('roostPath '+JSON.stringify([n,...r.p,r.grounded,r.busy,document.getElementById('route').textContent]))
   }
   requestAnimationFrame(read)
  }
  requestAnimationFrame(read)
 })
 step('ready')
 await wait(()=>{const c=document.getElementById('world');return c.c03ReadOnly.grounded&&c.__p0SealedRead().steps>=12})
 const a=await state('spawn')
 assert.equal(a.title,'风语草原');assert(Math.hypot(a.p[0],a.p[2]-115)<.5)
 step('open atlas')
 await map()
 await at('#chartBase[aria-pressed="true"]').waitFor({state:'visible',timeout:15000})
 const rect=await at('#atlas').boundingBox()
 assert(rect&&rect.width>100)
 const {x,y,width:w,height:h}=rect
 // The initial L0 chart is 510 logical units, centre (0,0), east X, south Z.
 // Wheel zoom keeps the world point under an integer CSS pixel stationary.
 const ax=Math.round(x+w*(.5-112.5/510)),ay=Math.round(y+h*(.5-16/510))
 const uv=[(ax-x)*510/w-255,(ay-y)*510/h-255]
 assert(await page.evaluate(([a,b])=>document.elementFromPoint(a,b)?.id==='atlas',[ax,ay]))
 step('magnify',{rect,anchor:[ax,ay],uv})
 await page.mouse.move(ax,ay)
 for(let i=0;i<3;i++)await page.mouse.wheel(0,-250)
 await wait(()=>document.getElementById('chartIn').disabled,null,18000)
 const px=Math.round(ax+(-112.5-uv[0])*6*w/510),py=Math.round(ay+(-16-uv[1])*6*h/510)
 step('pick L0',{px,py})
 await page.mouse.click(px,py)
 await wait(()=>!document.getElementById('ws-land').disabled,null,12000)
 const text=await at('#ws-land').innerText(),xy=text.match(/传送至 L0 · X ([-.\d]+) \/ Z ([-.\d]+)/)
 result.preview=text;dump()
 assert(xy&&Math.abs(Number(xy[1])+112.5)<.48&&Math.abs(Number(xy[2])+16)<.52,text)
 try{keep('map',await page.screenshot({type:'jpeg',quality:88,timeout:9000}))}catch(e){result.mapFrameIssue=e.name;dump()}
 await hit('#ws-land')
 await wait(()=>!document.querySelector('dialog[open]')||!!document.getElementById('ws-travel-note'))
 const note=await page.evaluate(()=>document.getElementById('ws-travel-note')?.textContent)
 if(note){result.denial=note;dump();throw Error('Landing refused')}
 step('landing')
 await wait(()=>{const r=document.getElementById('world').c03ReadOnly;return r.grounded&&r.p[0]<-108&&document.getElementById('name').textContent==='银月森林'})
 const b=await state('forest')
 assert(Math.hypot(b.p[0]+112.5,b.p[2]+16)<.72&&Math.abs(b.p[1]-6.17)<.3)
 step('open walking guide')
 await map()
 await hit('#wayNavigate')
 const panel='#wayList details[data-m04-roost="silver"]'
 await at(panel).waitFor({state:'visible',timeout:10000})
 result.offer=(await at(panel).innerText()).replace(/\s+/g,' ');dump()
 assert(result.offer.includes('沿林径看双鸮'))
 await hit(panel+' button')
 await wait(()=>!document.querySelector('dialog[open]'))
 await move('w',-19.97)
 await wait(()=>document.getElementById('world').c03ReadOnly.grounded)
 const q=await state('watch')
 assert(Math.hypot(q.p[0]+112.5,q.p[2]+20.5)<1.12)
 step('watching')
 await frame('watch')
 await wait(()=>document.getElementById('route').textContent.includes('两只林鸮'),null,125000)
 const t=await state('turned')
 assert(t.ground)
 await frame('turned')
 let perf=false
 if(Date.now()-started<385000){
   const pt=await at('#ws-full-perf-run').evaluate(el=>{
     const r=el.getBoundingClientRect(),x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2)
     return document.elementFromPoint(x,y)===el?[x,y]:null
   })
   if(pt){step('diagnostics');await page.mouse.click(...pt);perf=true}
 }
 await move('s',-16.44)
 step('return checkpoint')
 await wait(()=>document.getElementById('route').textContent.includes('已收录'),null,50000)
 const end=await state('returned')
 assert(end.ground&&end.route.includes('月耳菌上的夜哨')&&Math.hypot(end.p[0]+112.5,end.p[2]+16)<1.12)
 if(perf){
   try{
     const raw=await at('#ws-full-perf-raw').inputValue({timeout:15000})
     const meter=JSON.parse(raw)
     assert.equal(meter.schema,'windstars.full-world-perf.v2')
     assert.equal(meter.stats.n,meter.frames.length)
     assert(Buffer.byteLength(raw)<2*1024*1024)
     write(join(out,'sample.json'),raw,{flag:'wx'})
     result.meter={status:meter.status,sha256:hash(raw),samples:meter.frames.length}
   }catch(e){result.meterIssue=e.name}
 }
 const trusted=result.events.filter(e=>e.trusted)
 assert(trusted.some(e=>e.id==='atlas'&&e.type==='click')&&trusted.some(e=>e.id==='ws-land'&&e.type==='click'))
 assert(trusted.some(e=>e.owl==='silver'&&e.type==='click')&&trusted.some(e=>e.id==='wayNavigate'))
 assert.deepEqual(trusted.filter(e=>e.type==='keydown').map(e=>e.key),['KeyM','KeyM','KeyW','KeyS'])
 assert.deepEqual(trusted.filter(e=>e.type==='keyup').map(e=>e.key),['KeyM','KeyM','KeyW','KeyS'])
 assert.equal(errors.length,0)
 step('complete');result.status='COMPLETE';dump()
}
try{await run()}
catch(e){
 result.failure={phase,name:e.name,reason:e.message.split('\n')[0].replace(/(\/workspace\/|\/home\/|https?:\/\/)\S+/g,'[private]').slice(0,180)}
 result.status='HOLD';console.log('STOP',JSON.stringify(result.failure))
 process.exitCode=1
}finally{
 result.errors=(errors??[]).map(s=>s.replace(/(\/workspace\/|\/home\/|https?:\/\/)\S+/g,'[private]').slice(0,170))
 result.loaded=seen?.size;dump()
 if(ctx){await ctx.close().catch(()=>{});result.closed=true;dump()}
}
