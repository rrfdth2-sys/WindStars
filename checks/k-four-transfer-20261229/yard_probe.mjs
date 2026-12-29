// Station-only independent CSS test. Never continuation evidence for the untouched game.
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
assert.equal(check.launcher,'ec60bbdbafce7d42a409619ec3c6e44c0c6cb600190f79b8a85328fcfccea3a0')
assert.equal(sha(read(boot)),check.launcher)
assert.equal(sha(read(browser)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
assert.equal(game.validate().length,101)
assert.equal(game.expected,'2d630d53ff26dfa9014c9b9ecd0d80ac5044a831c3d0d758c96b8661c06f4d2b')
assert.equal(sha(input),fixture.sha)
assert.equal(fixture.sha,'31005b8665855d0a4bf9d7e89547cf610cc737aecf7a8da782aa4c95b6576151')
assert(!existsSync(join(dir,'yard.json')))
const out={separate:true,notSameBuildEndToEnd:true,overlay:check,fixture:fixture.sha,entry:game.entry,
 script:sha(read(fileURLToPath(import.meta.url))),layout:[],noticeFrames:[],legs:[],photos:[],nav:[],events:[],ready:[],errors:[],crashes:0}
const store=()=>write(join(dir,'yard.json'),JSON.stringify(out,null,2)+'\n')
const viewport={width:740,height:360},directory=mkdtempSync(join(tmpdir(),'ws-four-station-button-'))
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
   phase:coach?.phase,brake:coach?.brake,door:coach?.door,same:coach?.same,total:coach?.travel.totalM,carS:coach?.s,carV:coach?.v,locked:coach?.lock,buffers:game.buffers,
   panel:geometry(root),controls,settings:peek(q('#settings')),map:peek(q('#map')),run:peek(run),copy:peek(copy),toolbar:geometry(perf),
   toast:[toast.textContent,Number(getComputedStyle(toast).opacity),geometry(toast),geometry(range)]}
 })
 out.layout.push({label,...data})
 console.log(label,data.step,data.phase,data.viewport,data.toast.slice(0,2),Object.keys(data.controls))
 return data
}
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
 // Real camera and game remain live. Only viewport and touch targets are changed.
 const turn=async(label,width,height)=>{
  if(width)await page.setViewportSize({width,height})
  const prev=out.layout.at(-1)?.step??0
  await page.waitForFunction(n=>document.querySelector('#world').__p0SealedRead().steps>n&&
    document.querySelector('#m02-unified-yard-controls [data-yard="passenger"]')?.getClientRects().length,prev,{timeout:90000})
  const item=await measure(label)
  assert(item.ground&&!item.coachVisible&&!item.tideVisible&&item.controls.passenger.hit)
  assert(Math.hypot(...item.p.map((v,i)=>v-fixture.landing[i]))<.25)
  store()
 }
 await turn('station')
 await snap('station')
 await turn('station-844',844,390)
 await turn('station-640',640,360)
 await turn('station-740',740,360)
 await tap(yard('passenger'))
 await page.waitForFunction(()=>JSON.parse(document.querySelector('#world').dataset.m02Coach??'null')?.phase==='calling',null,{timeout:60000})
 const entry=await measure('coach')
 await snap('coach')
 await page.waitForFunction(n=>document.querySelector('#world').__p0SealedRead().steps>=n+12,entry.step,{timeout:60000})
 await measure('coach-moved')
 out.end={errors:errors.length,pages:ctx.pages().length,manifest:game.validate().length,seen:seen.size}
}finally{
 await ctx.close()
 out.closed=true;store()
}
