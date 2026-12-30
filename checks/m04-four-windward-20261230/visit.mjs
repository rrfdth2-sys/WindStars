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
const result={scope:'One fresh offline Linux Chromium session, normal mobile diagnostic Web map plus the four joined previews. Only Windward Pine on L+1. Travel to the existing summit landmark, W, first answer, re-observation, second answer and S. No Android, handset, Windows or natural long walk.',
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
const origin=[130,78.312,-142]
const yaw=Math.atan2(-130,-142)
const along=p=>(p[0]-130)*Math.sin(yaw)-(p[2]+142)*Math.cos(yaw)
const centre=p=>Math.hypot(p[0]-130,p[2]+142)
const watch=p=>Math.hypot(p[0]-130-5.34*Math.sin(yaw),p[2]+142+5.34*Math.cos(yaw))
const ledge=s=>!s.paper&&s.ground&&s.level.startsWith('L+1')&&Math.abs(s.p[1]-origin[1])<.45
async function leg(key,limit,label){
 const n=latest().steps
 step(label,{key,limit})
 const goal=eventUntil(label,s=>s.steps>n&&!s.paper&&(key==='w'?along(s.p)>=limit:along(s.p)<=limit),147000)
 try{await Promise.all([goal,page.keyboard.down(key)])}
 finally{await page.keyboard.up(key)}
}
async function atWatch(label,needle,timeout,n){
 step(label)
 const found=s=>s.steps>n&&ledge(s)&&watch(s.p)<.96&&s.route.includes(needle)
 const row=result.path.find(found)||await eventUntil(label,found,timeout)
 mark(label,row)
 return row
}
const panel='#wayList details[data-m04-windward="pine"]'
async function choose(name,word){
 step(name)
 await map('L+1')
 await hit('#wayNavigate')
 await at(panel).waitFor({state:'visible',timeout:21000})
 const caption=(await at(panel).innerText()).replace(/\s+/g,' ')
 const list=await at(panel+' button').allInnerTexts()
 const prompt={name,caption,buttons:list.map(b=>b.replace(/\s+/g,' ')),word,steps:latest().steps}
 ;(result.prompts??=[]).push(prompt);dump()
 if(name==='start'){
   assert(caption.includes('风栖坡')&&caption.includes('沿金环看偃松'))
 }else{
   assert(caption.includes('松梢向哪一簇花偏')&&caption.includes('金色长穗')&&caption.includes('冰蓝星花'))
 }
 const selector=panel+' button:has-text("'+word+'")'
 assert.equal(await at(selector).count(),1)
 await hit(selector)
 return prompt.steps
}
async function run(){
 step('open')
 const opened=await openWorld({test})
 ;({page,ctx,errors,seen}=opened)
 result.fresh=opened.fresh;result.browser=ctx.browser()?.version()
 assert(opened.fresh&&page.url()===entry)
 page.on('console',msg=>{
   const line=msg.text()
   if(line.startsWith('ridgeEvent ')){result.events.push(JSON.parse(line.slice(11)));dump()}
   if(line.startsWith('ridgePath ')){result.path.push({arrivalMs:Date.now()-started,...JSON.parse(line.slice(10))});dump();nextCheck?.()}
 })
 await page.evaluate(()=>{
  const c=document.getElementById('world')
  for(const event of ['click','wheel','keydown','keyup']){
   document.addEventListener(event,e=>{
    const b=e.target.closest?.('button,input,canvas')
    console.log('ridgeEvent '+JSON.stringify({type:event,trusted:e.isTrusted,key:e.code,x:e.clientX,y:e.clientY,
      delta:e.deltaY,id:b?.id,layer:b?.dataset?.layer,guide:b?.closest?.('[data-m04-windward]')?.dataset.m04Windward,caption:event==='click'?b?.innerText?.replace(/\s+/g,' ').slice(0,74):undefined,steps:c.__p0SealedRead().steps}))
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
    console.log('ridgePath '+JSON.stringify({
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
 step('summit landmark')
 await map('L0')
 await hit('#layerNav [data-layer="L+1"]')
 await at('#layerNav [data-layer="L+1"][aria-pressed="true"]').waitFor({state:'visible',timeout:14000})
 const siteButton='#destinations #site-3'
 await at(siteButton).waitFor({state:'visible',timeout:14000})
 result.preview=(await at(siteButton).innerText()).replace(/\s+/g,' ');dump()
 assert(result.preview.includes('星落山峰'))
 await hit(siteButton)
 step('summit')
 const b=await eventUntil('grounded at summit',s=>ledge(s)&&centre(s.p)<.60,88000)
 mark('summit',b)
 await choose('start','沿金环看偃松')
 const approach=await eventUntil('guide',s=>s.steps>b.steps&&ledge(s)&&centre(s.p)<1.08&&s.route.includes('向西南穿过金环'),66000)
 mark('guide',approach)
 // Same natural direction as the original summit button. Leave room for braking.
 await leg('w',4.91,'southwest')
 const up=result.events.find(e=>e.type==='keydown'&&e.key==='KeyW')
 await atWatch('watch','站稳看松梢',50000,(up?.steps??approach.steps))
 const question='步行导航里答题'
 await atWatch('question',question,92000,approach.steps)
 const first=await choose('first answer','金色长穗')
 const again=await atWatch('look again','再看看树梢向哪簇花偏',63000,first)
 await atWatch('second question',question,92000,again.steps)
 const second=await choose('second answer','冰蓝星花')
 await atWatch('return instruction','顺原路回圆心',59000,second)
 await leg('s',.56,'return to centre')
 step('stop for journal')
 const end=await eventUntil('stamp',s=>ledge(s)&&centre(s.p)<1.08&&s.route.includes('已收录 · 风写在松梢'),68000)
 mark('returned',end)
 const trusted=result.events.filter(e=>e.trusted)
 assert.equal(trusted.length,result.events.length)
 assert(trusted.some(e=>e.id==='site-3'&&e.type==='click'))
 assert(trusted.some(e=>e.layer==='L+1'&&e.type==='click'))
 assert.equal(trusted.filter(e=>e.id==='wayNavigate'&&e.type==='click').length,3)
 const choices=trusted.filter(e=>e.guide==='pine'&&e.type==='click')
 assert.equal(choices.length,3)
 for(const [i,w] of ['沿金环看偃松','金色长穗','冰蓝星花'].entries())assert(choices[i].caption.includes(w))
 for(const type of ['keydown','keyup'])assert.deepEqual(trusted.filter(e=>e.type===type).map(e=>e.key),['KeyM','KeyM','KeyW','KeyM','KeyM','KeyS'])
 assert.equal(errors.length,0)
 step('complete');result.status='COMPLETE';dump()
 // No image request during the walk. One optional compositor image only after
 // both the HUD journal and the trusted input record have been written to disk.
 const began=latest().steps
 try{
   const data=await page.screenshot({type:'jpeg',quality:94,timeout:24000})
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
