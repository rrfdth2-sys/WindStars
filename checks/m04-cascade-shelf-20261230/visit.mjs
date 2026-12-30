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
assert.equal(audit.manifest,'48934ecf0f3970b09884738708e0c1296ad7d2f44a537e9a2541445c035ee59c')
assert.equal(audit.launcher,'abc3684441455b192bfa47b3cb31d92603d5fcf1926ba2edb84a0b7df333e402')
assert.equal(hash(read(browser)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
const {openWorld,entry,expected}=await import(pathToFileURL(boot))
assert.equal(expected,audit.manifest)
assert.equal(entry,'https://appassets.androidplatform.net/index.html')
assert(!existsSync(out))
mkdirSync(out,{mode:0o700})
const viewport={width:800,height:450}
const test={browser,directory:out,viewport,args:['--disable-background-networking','--disable-background-timer-throttling',
 '--disable-renderer-backgrounding','--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
const result={scope:'One fresh offline Linux Chromium session, diagnostic map opens the native watch position directly. No Web walk, interaction, return, Android, handset or Windows claim.',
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
async function frame(name){
 const q=await page.evaluate(()=>{
  const c=document.querySelector('#world'),r=c.c03ReadOnly,s=c.__p0SealedRead()
  return {jpeg:c.toDataURL('image/jpeg',.955),p:r.p,steps:s.steps,route:document.querySelector('#route').textContent}
 })
 assert(q.jpeg.startsWith('data:image/jpeg;base64,'))
 keep(name,Buffer.from(q.jpeg.split(',')[1],'base64'))
 result.images[name].pose={p:q.p,steps:q.steps,route:q.route};dump()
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
   if(line.startsWith('shelfPath ')){result.path.push(JSON.parse(line.slice(10)));dump();nextCheck?.()}
 })
 await page.evaluate(()=>{
  const c=document.getElementById('world')
  for(const event of ['click','wheel','keydown','keyup']){
   document.addEventListener(event,e=>{
    const b=e.target.closest?.('button,input,canvas')
    console.log('shelfEvent '+JSON.stringify({type:event,trusted:e.isTrusted,key:e.code,x:e.clientX,y:e.clientY,
      delta:e.deltaY,id:b?.id,layer:b?.dataset?.layer,steps:c.__p0SealedRead().steps}))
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
     steps:a.steps,p:r.p,ground:r.grounded,busy:r.busy,route:q('route').textContent,paper,title:q('name').textContent,reject,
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
 await hit('#layerNav [data-layer="L-2"]')
 await at('#layerNav [data-layer="L-2"][aria-pressed="true"]').waitFor({state:'visible',timeout:12000})
 await at('#chartBase[aria-pressed="true"]').waitFor({state:'visible',timeout:12000})
 const rect=await at('#atlas').boundingBox()
 assert(rect&&rect.width>100)
 const {x,y,width:w,height:h}=rect
 // Stock L-2 layerFrame. No player navigation before this chart has been opened.
 const tx=-96.7757339477539,tz=-159.99990844726562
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
 step('watch point')
 const b=await eventUntil('grounded at shelf',s=>!s.paper&&s.ground&&Math.hypot(s.p[0]-tx,s.p[2]-tz)<.5&&Math.abs(s.p[1]+26)<.26,58000)
 mark('balcony',b)
 const c=await eventUntil('steady ground',s=>s.steps>=b.steps+8&&s.ground&&!s.paper,31000)
 mark('still',c)
 const trusted=result.events.filter(e=>e.trusted)
 assert(trusted.some(e=>e.id==='atlas'&&e.type==='click')&&trusted.some(e=>e.id==='ws-land'&&e.type==='click'))
 assert(trusted.some(e=>e.layer==='L-2'&&e.type==='click'))
 assert.deepEqual(trusted.filter(e=>e.type==='keydown').map(e=>e.key),['KeyM'])
 assert.deepEqual(trusted.filter(e=>e.type==='keyup').map(e=>e.key),['KeyM'])
 step('watch canvas')
 await frame('ledge')
 const f=result.images.ledge.pose.p
 result.horizontalDifference=Math.hypot(f[0]-tx,f[2]-tz)
 assert(result.horizontalDifference<.5&&Math.abs(f[1]+26)<.26)
 assert.equal(errors.length,0)
 step('captured');result.status='WATCH ONLY';dump()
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
