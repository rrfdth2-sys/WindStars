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
const audit=JSON.parse(read(join(site,'production.json')))
const boot=join(site,'CloudBrook-Private/play.mjs')
assert.equal(hash(read(boot)),audit.isolatedLauncher)
assert.equal(audit.manifest,'df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e')
assert.equal(audit.isolatedLauncher,'9b253ca6be0a06f9103151fb4a3fd347fc44bd819c2a81d2ce52f1fc73577974')
assert.equal(hash(read(browser)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
const {openWorld,entry,expected}=await import(pathToFileURL(boot))
assert.equal(expected,audit.manifest)
assert.equal(entry,'https://appassets.androidplatform.net/index.html')
assert(!existsSync(out))
mkdirSync(out,{mode:0o700})
const viewport={width:800,height:450}
const test={browser,directory:out,viewport,args:['--disable-background-networking','--disable-background-timer-throttling',
 '--disable-renderer-backgrounding','--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
const result={scope:'One fresh offline Linux Chromium session, original five-journal 876-file private build at fresh default high quality. Trusted chart drag, magnify, pick, navigation and local W/S. No Android, handset, Windows or natural long walk.',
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

// All motion decisions are made outside the page, from observed complete frames.
const latest=()=>result.path.at(-1)
let nextCheck
function eventUntil(label,test,limit){
 return new Promise((yes,no)=>{
   let timeout
   const finish=(err,row)=>{
    clearTimeout(timeout)
    nextCheck=undefined
    if(err)no(err);else yes(row)
   }
   if(nextCheck)throw Error('overlapping checks')
   nextCheck=()=>{
     const s=latest()
     if(!s)return
     if(s.reject||s.busy||s.fallback||s.lost)return finish(Error(s.reject||'busy or renderer fault'))
     if(test(s))finish(null,s)
   }
   timeout=setTimeout(()=>finish(Error('No qualifying telemetry: '+label)),limit)
   nextCheck()
 })
}
function mark(label,s){
 result.states.push({label,...s})
 dump()
 console.log('mark',label,s.steps,s.p,s.ground,s.paper,s.route,s.renderer)
 assert(!s.paper&&!s.busy&&!s.lost&&!s.fallback&&!s.bypass&&s.locked)
 assert.deepEqual(s.buffers,[1,1]);assert.equal(s.quality,2);assert.equal(s.auto,false)
}
async function leg(key,limit){
 const n=latest().steps
 step(key==='w'?'outbound':'inbound',{limit})
 const goal=eventUntil(key,s=>s.steps>n&&!s.paper&&(key==='w'?s.p[2]<=limit:s.p[2]>=limit),215000)
 try{
   await Promise.all([goal,page.keyboard.down(key)])
 }finally{await page.keyboard.up(key)}
}
async function run(){
 step('open')
 const opened=await openWorld({test})
 ;({page,ctx,errors,seen}=opened)
 result.fresh=opened.fresh;result.browser=ctx.browser()?.version()
 assert(opened.fresh&&page.url()===entry)
 page.on('console',msg=>{
   const line=msg.text()
   if(line.startsWith('brookEvent ')){result.events.push(JSON.parse(line.slice(11)));dump()}
   if(line.startsWith('brookPath ')){result.path.push(JSON.parse(line.slice(10)));dump();nextCheck?.()}
 })
 await page.evaluate(()=>{
  const c=document.getElementById('world')
  for(const event of ['click','wheel','pointerdown','pointerup','keydown','keyup']){
   document.addEventListener(event,e=>{
    const b=e.target.closest?.('button,input,canvas')
    console.log('brookEvent '+JSON.stringify({type:event,trusted:e.isTrusted,key:e.code,x:e.clientX,y:e.clientY,
      delta:e.deltaY,id:b?.id,brook:b?.closest?.('[data-m04-brook]')?.dataset.m04Brook,steps:c.__p0SealedRead().steps}))
   },{passive:true,capture:true})
  }
  let last=-1,prior=null
  function read(){
   const a=c.__p0SealedRead(),r=c.c03ReadOnly,paper=!!document.querySelector('dialog[open]')
   const q=id=>document.getElementById(id)
   const reject=q('ws-travel-note')?.textContent
   if(a.steps!==last||paper!==prior||reject){
    const m=c.__p0SolverRead(),g=c.__p0Guard53()
    const yard=JSON.parse(c.dataset.m02UnifiedYard||'null'),b=yard?.receiver
    last=a.steps;prior=paper
    console.log('brookPath '+JSON.stringify({
     steps:a.steps,p:r.p,ground:r.grounded,busy:r.busy,route:q('route').textContent,toast:q('toast').textContent,paper,title:q('name').textContent,reject,
     restored:m.restored,bypass:m.bypass,fallback:!!(a.fallback||g.fallbacks),buffers:a.buffers.map(Number),
     locked:!!(b?.closed&&b.bufferEnabled&&b.bufferSolid&&!b.authority&&!yard.routeGrant&&!b.donorMounted),
     renderer:r.renderer,quality:q('quality').selectedIndex,auto:q('adaptive').checked,active:a.active,colliders:r.colliders,bodies:r.bodies,
     hour:q('hour').textContent,weather:q('weather').selectedIndex,canvas:[c.width,c.height],lost:c.getContext('webgl2').isContextLost()
    }))
   }
   if(!reject)requestAnimationFrame(read)
  }
  requestAnimationFrame(read)
 })
 step('ready')
 const a=await eventUntil('spawn',s=>s.steps>=12&&s.ground&&!s.paper,50000)
 mark('spawn',a)
 assert.equal(a.title,'风语草原');assert(Math.hypot(a.p[0],a.p[2]-115)<.5)
 step('open atlas')
 await map()
 await at('#chartBase[aria-pressed="true"]').waitFor({state:'visible',timeout:15000})
 const rect=await at('#atlas').boundingBox()
 assert(rect&&rect.width>100)
 const {x,y,width:w,height:h}=rect
 // Drag left once on original L0 (510 units). The creek is east of the original window.
 // Zoom around the actual integer pointer position, leaving the same world point under it.
 const left=Math.round(x+w*.265),right=Math.round(x+w*.775),mid=Math.round(y+h*.47)
 const ox=(right-left)*510/w
 const onMap=async(a,b)=>assert(await page.evaluate(([u,v])=>document.elementFromPoint(u,v)?.id==='atlas',[a,b]))
 await onMap(right,mid);await onMap(left,mid)
 step('pan east',{rect,left,right,mid,ox})
 await page.mouse.move(right,mid);await page.mouse.down()
 await page.mouse.move(left,mid,{steps:4});await page.mouse.up()
 await at('#chartBase[aria-pressed="false"]').waitFor({state:'visible',timeout:12000})
 const ax=Math.round(x+w*(.5+(341.464-ox)/510)),ay=Math.round(y+h*(.5+84.848/510))
 const uv=[ox+(ax-x)*510/w-255,(ay-y)*510/h-255]
 await onMap(ax,ay)
 step('magnify',{rect,anchor:[ax,ay],uv})
 await page.mouse.move(ax,ay)
 for(let i=0;i<3;i++)await page.mouse.wheel(0,-250)
 await wait(()=>document.getElementById('chartIn').disabled,null,18000)
 const px=Math.round(ax+(341.464-uv[0])*6*w/510),py=Math.round(ay+(84.848-uv[1])*6*h/510)
 await onMap(px,py)
 step('pick L0',{px,py})
 await page.mouse.click(px,py)
 await wait(()=>!document.getElementById('ws-land').disabled,null,12000)
 const text=await at('#ws-land').innerText(),xy=text.match(/传送至 L0 · X ([-.\d]+) \/ Z ([-.\d]+)/)
 result.preview=text;dump()
 assert(xy&&Math.abs(Number(xy[1])-341.464)<.48&&Math.abs(Number(xy[2])-84.848)<.48,text)
 await hit('#ws-land')
 step('entrance')
 const b=await eventUntil('grounded at entrance',s=>!s.paper&&s.ground&&Math.hypot(s.p[0]-341.464,s.p[2]-84.848)<.85&&Math.abs(s.p[1]-18.617)<.5,87000)
 mark('cw-east',b)
 step('open walking guide')
 await map();await hit('#wayNavigate')
 const panel='#wayList details[data-m04-brook="creekwind-brook"]'
 await at(panel).waitFor({state:'visible',timeout:15000})
 result.offer=(await at(panel).innerText()).replace(/\s+/g,' ');dump()
 assert(result.offer.includes('去溪边观鹿'))
 await hit(panel+' button')
 const approach=await eventUntil('brook guide',s=>s.steps>b.steps&&!s.paper&&s.route.includes('下坡到苇湾'),48000)
 mark('approach',approach)
 await leg('w',77.36)
 step('watch')
 const q=await eventUntil('in range',s=>!s.paper&&s.ground&&Math.hypot(s.p[0]-341.469,s.p[2]-76.961)<1.22,39000)
 mark('bank',q)
 const t=await eventUntil('stag raises head',s=>s.ground&&!s.paper&&(s.route.includes('回上溪渡口')||s.toast.includes('鹿角映水')),225000)
 mark('raised',t)
 assert(Math.hypot(t.p[0]-341.469,t.p[2]-76.961)<1.22)
 // No canvas or compositor read before the return stamp.
 await leg('s',84.33)
 step('return checkpoint')
 const end=await eventUntil('stamp',s=>!s.paper&&s.ground&&s.toast.includes('已收录 · 芦汀见鹿'),50000)
 mark('returned',end)
 assert(Math.hypot(end.p[0]-341.464,end.p[2]-84.848)<1.32)
 const trusted=result.events.filter(e=>e.trusted)
 assert(trusted.some(e=>e.id==='atlas'&&e.type==='click')&&trusted.some(e=>e.id==='ws-land'&&e.type==='click'))
 assert(trusted.some(e=>e.brook==='creekwind-brook'&&e.type==='click')&&trusted.some(e=>e.id==='wayNavigate'))
 assert.deepEqual(trusted.filter(e=>e.type==='keydown').map(e=>e.key),['KeyM','KeyM','KeyW','KeyS'])
 assert.deepEqual(trusted.filter(e=>e.type==='keyup').map(e=>e.key),['KeyM','KeyM','KeyW','KeyS'])
 assert.equal(errors.length,0)
 step('complete');result.status='COMPLETE';dump()
 // Label the interval around the optional HUD screenshot. No assumption that
 // its exact frame coincides with the stamp if software rasterisation is slow.
 const began=latest().steps
 try{
   const data=await page.screenshot({type:'jpeg',quality:94,timeout:12500})
   keep('return',data)
   result.images.return.steps=[began,latest().steps];dump()
 }catch(err){result.frameError=err.name;dump()}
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
