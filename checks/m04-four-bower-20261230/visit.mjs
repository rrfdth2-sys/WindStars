// Single offline production entry. Only trusted keyboard / mouse input.
// Passive event, existing telemetry and aggregate scan-line reads. No save import, engine write,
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
const result={scope:'One fresh offline Linux Chromium session, normal mobile diagnostic Web map plus the four joined previews. Only the gold-perch butterfly walk at default spawn is exercised. No teleport or view input. No Android, handset, Windows or natural long walk.',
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
 const goal=eventUntil(key,s=>s.steps>n&&!s.paper&&(key==='w'?s.p[2]<=limit:s.p[2]>=limit),194000)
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
   if(line.startsWith('bowerEvent ')){result.events.push(JSON.parse(line.slice(11)));dump()}
   if(line.startsWith('bowerPath ')){result.path.push(JSON.parse(line.slice(10)));dump();nextCheck?.()}
 })
 await page.evaluate(()=>{
  const c=document.getElementById('world')
  for(const event of ['click','wheel','keydown','keyup','pointerdown','pointerup']){
   document.addEventListener(event,e=>{
    const b=e.target.closest?.('button,input,canvas')
    console.log('bowerEvent '+JSON.stringify({type:event,trusted:e.isTrusted,key:e.code,x:e.clientX,y:e.clientY,
      delta:e.deltaY,id:b?.id,bower:b?.closest?.('[data-m04-bower]')?.dataset.m04Bower,steps:c.__p0SealedRead().steps}))
   },{passive:true,capture:true})
  }
  // Two one-dimensional counters only, no image, capture or readback of an area.
  // Predict the scan from the earlier 800x450 default-view native station. Do not
  // set camera, timing, controls, WebGL state, preserveDrawingBuffer or scene.
  const probe=(()=>{
   let line,done=false
   return (label,p)=>{
    const first=label.includes('蓝蝶起飞'),last=label.includes('蓝蝶落在金盏')
    if(done||(!first&&!last)||(line&&first))return
    const gl=c.getContext('webgl2')
    const result={phase:first?'lift':'settle',basis:'Native view estimate only, true canvas samples'}
    if(last)done=true
    try{
     if(!line){
       const pitch=.115,boom=2.576,focal=225/Math.tan(53*Math.PI/360)
       const dy=16.532-(p[1]+1.46),dz=106.268-p[2]
       const depth=boom-Math.sin(pitch)*dy-Math.cos(pitch)*dz
       const unit=focal/depth
       const x=Math.round(400+unit*(1.846-p[0]))
       const y=Math.round(225-unit*(Math.cos(pitch)*dy-Math.sin(pitch)*dz+.105))
       const half=Math.round(.70*unit)
       line={x,y,half,l:Math.max(432,x-half-44),r:Math.min(799,x+half+44)}
     }
     const {x,y,half,l,r}=line
     result.line=line
     if(c.width!==800||c.height!==450||y<0||y>449||l>=r||!gl||gl.isContextLost()||
        gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)!==null||gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING)!==null){
        return {...result,skipped:'canvas or framebuffer'}
     }
     const n=r-l+1,buf=new Uint8Array(n*4)
     gl.readPixels(l,449-y,n,1,gl.RGBA,gl.UNSIGNED_BYTE,buf)
     const band=(a,b)=>{
       let cool=0,blue=0,cyan=0,gold=0,valid=0,longest=0,run=0
       for(let j=a;j<b;j++){
        const i=4*(j-l),R=buf[i],G=buf[i+1],B=buf[i+2]
        if(buf[i+3]<128){run=0;continue}
        valid++
        const deep=B>=72&&B-R>=30&&B-G>=16
        const aqua=B>=112&&B-R>=30&&G-R>=25&&B>=G-20
        if(deep||aqua){cool++;longest=Math.max(longest,++run)}else run=0
        if(deep)blue++
        if(aqua)cyan++
        if(R>120&&R-B>45&&G-B>15)gold++
       }
       return {range:[a,b],valid,cool,blue,cyan,gold,longest}
     }
     const left=Math.max(l,Math.min(r+1,x-half)),right=Math.min(r+1,Math.max(l,x+half+1))
     const mid=Math.max(left,Math.min(right,x))
     result.bands=[band(l,left),band(left,mid),band(mid,right),band(right,r+1)]
     result.hud=[]
     for(const t of document.querySelectorAll('#hud>.right>*,#hud>.left, #skills, #way-hud, #context, #ws-full-perf button, #perf, #toast, #ws-coach-toast')){
       const b=t.getBoundingClientRect()
       if(!t.checkVisibility({opacityProperty:true,visibilityProperty:true})||b.width<=0||b.height<=0)continue
       const box=[b.left,b.top,b.right,b.bottom].map(Math.round)
       result.hud.push([t.id||t.className||t.tagName,box])
     }
     return result
    }catch(e){return {...result,skipped:e.name}}
   }
  })()
  let last=-1,prior=null
  function read(){
   const a=c.__p0SealedRead(),r=c.c03ReadOnly,paper=!!document.querySelector('dialog[open]')
   const q=id=>document.getElementById(id)
   const reject=q('ws-travel-note')?.textContent
   if(a.steps!==last||paper!==prior||reject){
    const m=c.__p0SolverRead(),g=c.__p0Guard53()
    const yard=JSON.parse(c.dataset.m02UnifiedYard||'null'),b=yard?.receiver
    last=a.steps;prior=paper
    console.log('bowerPath '+JSON.stringify({
     sample:!paper?probe(q('route').textContent,r.p):undefined,steps:a.steps,p:r.p,ground:r.grounded,busy:r.busy,route:q('route').textContent,paper,title:q('name').textContent,reject,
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
 step('natural spawn guide')
 await map()
 await hit('#wayNavigate')
 const panel='#wayList details[data-m04-bower="swallowtail"]'
 await at(panel).waitFor({state:'visible',timeout:15000})
 result.offer=(await at(panel).innerText()).replace(/\s+/g,' ');dump()
 assert(result.offer.includes('沿花坡寻蓝蝶'))
 await hit(panel+' button')
 const start=await eventUntil('bower guide',s=>s.steps>a.steps&&!s.paper&&s.route.includes('两丛花之间'),51000)
 mark('approach',start)
 await leg('w',107.83)
 step('watch')
 const watch=await eventUntil('stop',s=>!s.paper&&s.ground&&s.route.includes('站稳看花'),42000)
 mark('watch',watch)
 const flight=await eventUntil('takeoff',s=>!s.paper&&s.ground&&s.route.includes('蓝蝶起飞'),67000)
 mark('flight',flight)
 const landed=await eventUntil('perch',s=>s.ground&&!s.paper&&s.route.includes('蓝蝶落在金盏'),195000)
 mark('landed',landed)
 assert(Math.hypot(landed.p[0],landed.p[2]-107)<1.12&&Math.abs(landed.p[1]-14.12)<.86)
 // No screenshot or change to the camera during the walk.
 await leg('s',114.43)
 step('return checkpoint')
 const end=await eventUntil('stamp',s=>!s.paper&&s.ground&&s.route.includes('已收录'),51000)
 mark('returned',end)
 assert(end.route.includes('花粉渡风')&&Math.hypot(end.p[0],end.p[2]-115)<1.12)
 const trusted=result.events.filter(e=>e.trusted)
 assert(trusted.some(e=>e.bower==='swallowtail'&&e.type==='click')&&trusted.some(e=>e.id==='wayNavigate'))
 assert(!trusted.some(e=>['world','ws-land','atlas','settings','photo'].includes(e.id)||e.type==='wheel'))
 for(const type of ['keydown','keyup'])assert.deepEqual(trusted.filter(e=>e.type===type).map(e=>e.key),['KeyM','KeyW','KeyS'])
 assert.equal(errors.length,0)
 step('complete');result.status='COMPLETE';dump()
 // Label the interval around the optional HUD screenshot. No assumption that
 // its exact frame coincides with the stamp if software rasterisation is slow.
 const began=latest().steps
 try{
   const data=await page.screenshot({type:'jpeg',quality:94,timeout:46000})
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
