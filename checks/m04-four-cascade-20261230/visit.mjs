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
assert.equal(audit.manifest,'5f0af37a578a319171bc7a455ab38154b28ad043f61f6c61ea5f0ef3ad197011')
assert.equal(audit.launcher,'6e37f99ccb55579bf28f40bfc63dfb698845b72e15617425995f0591de34747f')
assert.equal(hash(read(browser)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
const {openWorld,entry,expected}=await import(pathToFileURL(boot))
assert.equal(expected,audit.manifest)
assert.equal(entry,'https://appassets.androidplatform.net/index.html')
assert(!existsSync(out))
mkdirSync(out,{mode:0o700})
const viewport={width:800,height:450}
const test={browser,directory:out,viewport,args:['--disable-background-networking','--disable-background-timer-throttling',
 '--disable-renderer-backgrounding','--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
const result={scope:'One fresh offline Linux Chromium session, normal mobile diagnostic Web map plus the four joined previews. Only the L-2 dry balcony guide is exercised. Map travel to fork only, then keyboard D, D, A. No Android, handset, Windows or natural long walk.',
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
async function map(layer){
 await page.keyboard.press('m')
 await at('#wayFast[aria-pressed="true"]').waitFor({state:'visible',timeout:60000})
 assert(await at('#layerNav [data-layer="'+layer+'"][aria-pressed="true"]').isVisible())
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
async function leg(key,limit,label){
 const n=latest().steps
 step(label,{key,limit})
 const goal=eventUntil(label,s=>s.steps>n&&!s.paper&&(key==='d'?s.p[0]>=limit:s.p[0]<=limit),148000)
 try{
   await Promise.all([goal,page.keyboard.down(key)])
 }finally{await page.keyboard.up(key)}
}
const near=(s,x,r)=>!s.paper&&s.ground&&Math.hypot(s.p[0]-x,s.p[2]+160)<r&&Math.abs(s.p[1]+26)<.46
async function checkpoint(name,x,line,timeout,r=.84){
 step(name)
 const row=await eventUntil(name,s=>near(s,x,r)&&s.route.includes(line),timeout)
 mark(name,row)
}
async function run(){
 step('open')
 const opened=await openWorld({test})
 ;({page,ctx,errors,seen}=opened)
 result.fresh=opened.fresh;result.browser=ctx.browser()?.version()
 assert(opened.fresh&&page.url()===entry)
 page.on('console',msg=>{
   const line=msg.text()
   if(line.startsWith('shelfEvent ')){result.events.push(JSON.parse(line.slice(11)));dump()}
   if(line.startsWith('shelfPath ')){result.path.push({arrivalMs:Date.now()-started,...JSON.parse(line.slice(10))});dump();nextCheck?.()}
 })
 await page.evaluate(()=>{
  const c=document.getElementById('world')
  for(const event of ['click','wheel','keydown','keyup']){
   document.addEventListener(event,e=>{
    const b=e.target.closest?.('button,input,canvas')
    console.log('shelfEvent '+JSON.stringify({type:event,trusted:e.isTrusted,key:e.code,x:e.clientX,y:e.clientY,
      delta:e.deltaY,id:b?.id,layer:b?.dataset?.layer,guide:b?.closest?.('[data-m04-cascade]')?.dataset.m04Cascade,steps:c.__p0SealedRead().steps}))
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
    console.log('shelfPath '+JSON.stringify({
     steps:a.steps,p:r.p,ground:r.grounded,busy:r.busy,route:q('route').textContent,paper,title:q('name').textContent,level:q('en').textContent,reject,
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
 await map('L0')
 await hit('#layerNav [data-layer="L-2"]')
 await at('#layerNav [data-layer="L-2"][aria-pressed="true"]').waitFor({state:'visible',timeout:12000})
 await at('#chartBase[aria-pressed="true"]').waitFor({state:'visible',timeout:12000})
 const rect=await at('#atlas').boundingBox()
 assert(rect&&rect.width>100)
 const {x,y,width:w,height:h}=rect
 // Stock L-2 layerFrame. No player navigation before this chart has been opened.
 const tx=-106,tz=-160
 const ax=Math.round(x+w*(.5+(tx+118)*3.65/510)),ay=Math.round(y+h*(.5+(tz+170)*3.65/510))
 const uv=[((ax-x)*510/w-255)/3.65-118,((ay-y)*510/h-255)/3.65-170]
 assert(await page.evaluate(([a,b])=>document.elementFromPoint(a,b)?.id==='atlas',[ax,ay]))
 step('magnify',{rect,anchor:[ax,ay],uv})
 await page.mouse.move(ax,ay)
 for(let i=0;i<3;i++)await page.mouse.wheel(0,-250)
 await wait(()=>document.getElementById('chartIn').disabled,null,15000)
 const px=Math.round(ax+(tx-uv[0])*14.6*w/510),py=Math.round(ay+(tz-uv[1])*14.6*h/510)
 step('pick L-2',{px,py})
 await page.mouse.click(px,py)
 await wait(()=>!document.getElementById('ws-land').disabled,null,12000)
 const text=await at('#ws-land').innerText(),xy=text.match(/传送至 L-2 · X ([-.\d]+) \/ Z ([-.\d]+)/)
 result.preview=text;dump()
 assert(xy&&Math.abs(Number(xy[1])-tx)<.37&&Math.abs(Number(xy[2])-tz)<.39,text)
 await hit('#ws-land')
 step('entrance')
 const b=await eventUntil('grounded at fork',s=>near(s,tx,.66)&&s.level.includes('L-2'),72000)
 mark('fork',b)
 step('open walking guide')
 await map('L-2')
 await hit('#wayNavigate')
 const panel='#wayList details[data-m04-cascade="dew"]'
 await at(panel).waitFor({state:'visible',timeout:18000})
 result.offer=(await at(panel).innerText()).replace(/\s+/g,' ');dump()
 assert(result.offer.includes('沿北壁寻露')&&result.offer.includes('菌檐垂露'))
 await hit(panel+' button')
 const approach=await eventUntil('guide',s=>s.steps>b.steps&&near(s,tx,1.18)&&s.route.includes('沿干路找幼菌'),68000)
 mark('guide',approach)
 // Leave space for normal key release and braking under variable frame times.
 await leg('d',-100.70,'east to first fan')
 await checkpoint('first',-100.2,'找到小扇菌',35000)
 await checkpoint('east',-100.2,'顺着菌群找双檐',71000)
 await leg('d',-97.28,'east to second shelf')
 await checkpoint('second',-96.8,'等菌檐凝露',35000)
 await checkpoint('falling',-96.8,'看水珠落到下一层菌盖',64000)
 await checkpoint('observed',-96.8,'沿干路回岔口',97000)
 await leg('a',-105.41,'west to fork')
 await checkpoint('returned',-106,'已收录 · 一滴过双檐',47000,1.18)
 const trusted=result.events.filter(e=>e.trusted)
 assert.equal(trusted.length,result.events.length)
 assert(trusted.some(e=>e.id==='atlas'&&e.type==='click')&&trusted.some(e=>e.id==='ws-land'&&e.type==='click'))
 assert(trusted.some(e=>e.layer==='L-2'&&e.type==='click'))
 assert(trusted.some(e=>e.guide==='dew'&&e.type==='click')&&trusted.some(e=>e.id==='wayNavigate'&&e.type==='click'))
 for(const type of ['keydown','keyup'])assert.deepEqual(trusted.filter(e=>e.type===type).map(e=>e.key),['KeyM','KeyM','KeyD','KeyD','KeyA'])
 assert.equal(errors.length,0)
 step('complete');result.status='COMPLETE';dump()
 // No image request during the walk. One optional compositor image only after
 // both the HUD journal and the trusted input record have been written to disk.
 const began=latest().steps
 try{
   const data=await page.screenshot({type:'jpeg',quality:94,timeout:21000})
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
