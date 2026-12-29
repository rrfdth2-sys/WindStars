// Optional independent CSS test. Never continuation evidence for the untouched game.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,mkdtempSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
process.umask(0o077)
const root=process.cwd(),boot=join(root,'play.mjs'),game=await import(pathToFileURL(boot))
const home=process.env.WS_USER_TEST,dir=process.env.WS_LAYOUT,browser=process.env.CHROMIUM_BIN
const fixture=JSON.parse(read(join(home,'fixture.json'))),input=read(join(home,'station.local.json'))
const check=JSON.parse(read(join(root,'check.json')))
const sha=b=>createHash('sha256').update(b).digest('hex')
assert.equal(check.launcher,'32e18185585c93b28e150b79250ed22b3f77505c08153a8d62e066260c07dd18')
assert.equal(sha(read(boot)),check.launcher)
assert.equal(sha(read(browser)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
assert.equal(game.validate().length,101)
assert.equal(game.expected,'989b0bf735ea97fecefd5bd5056dbbf1b2e9e4e1e7283e55438114f55e052659')
assert.equal(sha(input),fixture.sha)
assert.equal(fixture.sha,'31005b8665855d0a4bf9d7e89547cf610cc737aecf7a8da782aa4c95b6576151')
assert(!existsSync(join(dir,'layout.json')))
const out={separate:true,notSameBuildEndToEnd:true,overlay:check,fixture:fixture.sha,entry:game.entry,
 script:sha(read(fileURLToPath(import.meta.url))),layout:[],noticeFrames:[],legs:[],photos:[],nav:[],events:[],ready:[],errors:[],crashes:0}
const store=()=>write(join(dir,'layout.json'),JSON.stringify(out,null,2)+'\n')
const viewport={width:740,height:360},directory=mkdtempSync(join(tmpdir(),'ws-four-coach-toast-'))
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
const {chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext
chromium.launchPersistentContext=async function(folder,opts){
 assert(opts.offline&&opts.serviceWorkers==='block')
 const c=await launch.call(this,folder,{...opts,isMobile:true,hasTouch:true,locale:'zh-CN'})
 await c.addInitScript(entry=>{
  if(location.href!==entry||self!==top)return
  for(const type of ['pointerdown','pointerup','click','change'])document.addEventListener(type,e=>{
   const t=e.target?.closest?.('button,input,summary,#stick')??e.target
   console.log('wsTouch '+JSON.stringify({type,id:t.dataset?.yard||t.dataset?.m02||t.id||t.parentElement?.id,device:e.pointerType,trusted:e.isTrusted,
    title:t.tagName==='BUTTON'?t.textContent.trim().slice(0,30):undefined,step:document.querySelector('#world')?.__p0SealedRead?.().steps}))
  },{capture:true,passive:true})
 },game.entry)
 const p=c.pages()[0]??await c.newPage()
 p.on('framenavigated',f=>{if(f===p.mainFrame())out.nav.push(f.url()===game.entry)})
 p.on('console',m=>{if(m.text().startsWith('wsTouch '))out.events.push({doc:out.nav.length,...JSON.parse(m.text().slice(8))})})
 p.on('response',r=>{if(r.status()>=400||new URL(r.url()).origin!==new URL(game.entry).origin)out.errors.push(r.status())})
 p.on('crash',()=>out.crashes++)
 return c
}
const {page,ctx,errors,seen,fresh}=await game.openWorld({high:true,test:{directory,browser,viewport,args}})
chromium.launchPersistentContext=launch
out.fresh=fresh
const at=s=>page.locator(s),mark=(name,data)=>{if(name==='ready')out.ready.push(data)}
const tap=async s=>{const t=at(s);await t.waitFor({state:'visible',timeout:32000});await t.tap({timeout:45000})}
const yard=k=>'#m02-unified-yard-controls [data-yard="'+k+'"]'
async function snap(name){
 try{
  const b=await page.screenshot({type:'png',timeout:45000})
  write(join(dir,name+'.private.png'),b)
  out.photos.push({name,digest:sha(b)})
 }catch{out.photos.push({name,missing:true})}
 store()
}
const ready=async()=>{
 await page.waitForFunction(()=>document.body?.dataset.ready==='1'||document.querySelector('#loading')?.textContent?.includes('失败'),null,{timeout:600000})
 const info=await page.evaluate(()=>{
   const c=document.querySelector('#world'),j=k=>JSON.parse(c.dataset[k]??'null'),h=c.c03ReadOnly,gl=c.getContext('webgl2')
   return {ready:document.body.dataset.ready,loading:document.querySelector('#loading')?.textContent?.slice(0,60),high:document.querySelector('#quality')?.selectedIndex,
    adaptive:document.querySelector('#adaptive')?.checked,offline:!navigator.onLine&&!navigator.serviceWorker?.controller,
    touch:[matchMedia('(pointer:coarse)').matches,navigator.maxTouchPoints],view:[innerWidth,innerHeight,devicePixelRatio],size:[c.width,c.height],lost:gl?.isContextLost(),
    p:h?.p,deck:j('m02UnifiedYard')?.originalStation,controls:document.querySelector('#importSave')?.hidden}
 })
 mark('ready',{...info,entry:page.url()===game.entry})
 assert(info.ready==='1'&&!info.loading&&info.high===2&&info.touch[0]&&info.touch[1]>0&&!info.lost&&page.url()===game.entry)
 if(out.nav.length>1)assert(!info.adaptive)
 return info
}

async function measure(label){
 const data=await page.evaluate(()=>{
  const q=s=>document.querySelector(s),canvas=q('#world')
  const root=q('#m02-unified-yard-controls'),perf=q('#ws-full-perf'),run=q('#ws-full-perf-run'),copy=q('#ws-full-perf-copy'),toast=q('#toast')
  const geometry=b=>{const {left,top,width,height}=b.getBoundingClientRect();return [left,top,width,height]}
  const peek=b=>{
    const box=geometry(b),[x,y,w,h]=box
    const p=document.elementFromPoint(x+w/2,y+h/2)
    return {box,label:b.innerText.trim(),hidden:b.hidden,display:getComputedStyle(b).display,
     hit:w>0&&h>0&&(b===p||b.contains(p)),disabled:b.disabled}
  }
  const game=canvas.__p0SealedRead(),s=canvas.dataset
  const range=document.createRange();range.selectNodeContents(toast)
  const controls=Object.fromEntries([...root.querySelectorAll('button')].filter(b=>b.getClientRects().length).map(b=>[b.dataset.yard,peek(b)]))
  const coach=JSON.parse(s.m02Coach??"null"),yard=JSON.parse(s.m02UnifiedYard??"null")
  const rail=q('#m02-rail-controls'),active=s.m02DualActive==='m02.ridge-tide'
  const kButtons=Object.fromEntries([...rail?.querySelectorAll('button')??[]].filter(b=>b.getClientRects().length).map(b=>[b.dataset.m02,peek(b)]))
  return {step:game.steps,kButtons,tideVisible:active&&!!rail?.getClientRects().length,stock:JSON.parse(s.m02DualTrains)[2],ground:canvas.c03ReadOnly.grounded,p:canvas.c03ReadOnly.p,quality:q('#quality').selectedIndex,adaptive:q('#adaptive').checked,
   offline:!navigator.onLine,viewport:[innerWidth,innerHeight,devicePixelRatio],coachVisible:root.matches('.m02-coach-panel:not([hidden])'),
   phase:coach?.phase,brake:coach?.brake,door:coach?.door,same:coach?.same,total:coach?.travel.totalM,locked:coach?.lock,buffers:game.buffers,
   panel:geometry(root),controls,settings:peek(q('#settings')),map:peek(q('#map')),run:peek(run),copy:peek(copy),toolbar:geometry(perf),
   toast:[toast.textContent,Number(getComputedStyle(toast).opacity),geometry(toast),geometry(range)]}
 })
 out.layout.push({label,...data})
 console.log(label,data.step,data.phase,data.viewport,data.toast.slice(0,2),Object.keys(data.controls))
 return data
}
import walk from './walk.mjs'
import drive from './driving.mjs'
import {setTimeout as delay} from 'node:timers/promises'
let row=null,seq=0,drag=0
const cdp=await ctx.newCDPSession(page)
const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
const end=async()=>{if(drag){await send('touchEnd',[]);drag=0}}
const point=async s=>at(s).evaluate(b=>{
 const {x,y,width:w,height:h}=b.getBoundingClientRect(),m=x+w/2,n=y+h/2,p=document.elementFromPoint(m,n)
 if(!(w>0&&h>0&&(b===p||b.contains(p))))throw Error('occluded')
 return {x:m,y:n,w,h}
})
const enabled=(list,k)=>list?.some(([name,on])=>name===k&&on===1)
const waitFor=async(fn,budget=150)=>{
 let last=row?.n,at=Date.now()
 const start=last
 for(;;){
  if(row&&row.n!==last){last=row.n;at=Date.now()}
  assert(!errors.length&&!out.crashes&&Date.now()-at<160000&&(!row||start===undefined||row.n-start<budget))
  if(row&&fn(row))return
  await delay(32)
 }
}
const advance=count=>{const at=row.n+count;return waitFor(q=>q.n>=at,count+96)}
const waitBtn=(k,limit=100)=>waitFor(q=>enabled(q.yard,k),limit)
try{
 assert(fresh&&page.url()===game.entry)
 await ready()
 await tap('#settings')
 if(!await at('#content[open]').count())await tap('#content > summary')
 const choose=page.waitForEvent('filechooser',{timeout:50000})
 await tap('#importSave')
 const picker=await choose
 assert.equal(await picker.element().getAttribute('id'),'saveFile')
 await picker.setFiles({name:'station.json',mimeType:'application/json',buffer:input})
 await at('#previewPack button[data-action="confirm"]').waitFor({timeout:32000})
 const restart=page.waitForEvent('framenavigated',{predicate:f=>f===page.mainFrame(),timeout:85000})
 await tap('#previewPack button[data-action="confirm"]')
 await restart;await ready()
 assert.deepEqual(out.nav,[true,true])
 page.on('console',m=>{
  if(m.text().startsWith('wsNotice '))out.noticeFrames.push(JSON.parse(m.text().slice(9)))
  if(m.text().startsWith('wsSpot '))row={doc:out.nav.length,...JSON.parse(m.text().slice(7))}
 })
 await page.evaluate(()=>{
  const c=document.querySelector('#world')
  let prev=-1
  const captured=new Set()
  // Toast fades on a wall timer. Sample it in its own real browser frame as well
  // as at the external milestone. Slow software rendering may delay the latter.
  const notice=step=>{
   const toast=document.querySelector('#toast'),txt=toast.textContent
   if(!/客车已停稳|此处不开门|已回银岭/.test(txt)||captured.has(txt))return
   const opacity=Number(getComputedStyle(toast).opacity)
   if(opacity<=.06)return
   const geom=b=>{const {left,top,width,height}=b.getBoundingClientRect();return [left,top,width,height]}
   const range=document.createRange();range.selectNodeContents(toast)
   const run=document.querySelector('#ws-full-perf-run'),copy=document.querySelector('#ws-full-perf-copy')
   const box=geom(toast),top=document.elementFromPoint(box[0]+box[2]/2,box[1]+box[3]/2)
   const phase=JSON.parse(c.dataset.m02Coach??'null')?.phase
   console.log('wsNotice '+JSON.stringify({step,phase,viewport:[innerWidth,innerHeight,devicePixelRatio],
     toast:[txt,opacity,box,geom(range)],run:geom(run),copy:geom(copy),hidden:copy.hidden,center:top?.id||top?.parentElement?.id}))
   captured.add(txt)
  }
  function readFrame(){
   const n=c.__p0SealedRead().steps
   notice(n)
   if(n!==prev){
    const root=document.querySelector('#m02-unified-yard-controls')
    const d=JSON.parse(c.dataset.m02Coach??'null'),h=c.c03ReadOnly
    const yard=[...root.querySelectorAll('button')].filter(b=>b.getClientRects().length).map(b=>[b.dataset.yard,b.disabled?0:1])
    const active=c.dataset.m02DualActive==='m02.ridge-tide'
    const available=k=>{const b=document.querySelector('#m02-rail-controls [data-m02="'+k+'"]');return !!b?.getClientRects().length&&!b.disabled}
    const fixedHigh=document.querySelector('#quality').selectedIndex===2&&!document.querySelector('#adaptive').checked
    const call=active&&JSON.parse(c.dataset.m02TideCall??"null")?.calling
    console.log('wsSpot '+JSON.stringify({n,p:h.p,active,call,fixedHigh,canCall:available('call'),canStop:available('stop-tide'),ground:h.grounded,busy:h.busy,dialog:!!document.querySelector('dialog[open]'),yard,
     coach:d&&{sill:d.sill,stand:d.stand,foot:d.foot},hint:root.querySelector('output')?.textContent}))
    prev=n
   }
   requestAnimationFrame(readFrame)
  }
  readFrame()
 })
 await waitBtn('passenger')
 assert(Math.hypot(...row.p.map((v,i)=>v-fixture.landing[i]))<.25)
 await measure('before');store()
 await tap(yard('passenger'));await advance(12)
 await measure('approach');store()
 await waitBtn('deploy',1020);await advance(6)
 await measure('arrived');await snap('arrived')
 await tap(yard('deploy'));await advance(12)
 await measure('deployed')
 await walk({seen:()=>row,point,mark:()=>{},send,next:()=>++seq,hold:id=>{drag=id},end,advance,waitFor,snap:()=>{},enabled},
  [['aisle','aisle',null,.065],['window','stand',null,.115,'seat']])
 await waitBtn('sit')
 await tap(yard('sit'));await waitBtn('depart');await advance(6)
 await measure('seated');store()
 await tap(yard('depart'));await advance(12)
 await measure('eastbound');store()
 await waitBtn('return',1500);await advance(6)
 await measure('east');await snap('east')
 for(const [width,height] of [[844,390],[640,360],[740,360]]){
  await page.setViewportSize({width,height})
  await advance(12)
  await measure('east-'+width)
 }
 await tap(yard('return'));await advance(24)
 await measure('inbound');store()
 await waitBtn('stand',1520);await advance(6)
 await measure('returned');await snap('returned')
 await tap(yard('stand'));await waitBtn('retract');await advance(12)
 const inputApi={seen:()=>row,point,mark:(k,d)=>{if(k==='leg'){out.legs.push(d);store()}},send,next:()=>++seq,hold:id=>{drag=id},end,advance,waitFor,snap:()=>{},enabled}
 await walk(inputApi,[['aisle-exit','aisle',null,.067],['station-walk','foot',null,.095]])
 await advance(12);await tap(yard('retract'));await advance(18)
 await measure('retracted')
 await drive(inputApi,[["ramp-align",-61.47016987,-203.5872842,0.105],["exit-stairs",-55.49591,-201.292,0.175,"steady",560],["guide-fork",-50.97,-206.88,0.19,"free",315]])
 await drive(inputApi,[["north",-51,-230.4,0.235,"run",580],["corner",-60.9,-231.04,0.19,"run",350],["stones",-63.9,-229.96,0.18,"free"],["western",-69.01,-220.15,0.19,"run"],["forest",-82.69,-206.11,0.19,"run",520],["top",-83.28,-201.54,0.19,"free"],["slope",-84.5,-184.97,0.2,"run",460],["lip",-84.53,-182.85,0.135],["approach",-86.6,-184.83,0.135],["first-rail",-89.49,-188.15,0.125,"free"]])
 await drive(inputApi,[['k-station',-94.53,-194.095,.175,'steady',580]])
 await advance(18)
 await waitFor(q=>q.active&&q.canCall&&q.ground&&!q.busy,100)
 await measure('k-call');await snap('k-call')
 await tap('#m02-rail-controls [data-m02="call"]')
 await waitFor(q=>q.active&&q.call&&q.canStop,100);await advance(18)
 await measure('k-stop');await snap('k-stop')
 out.end={errors:errors.length,pages:ctx.pages().length,manifest:game.validate().length,seen:seen.size}
}finally{
 await end().catch(()=>{});await ctx.close()
 out.closed=true;store()
}
