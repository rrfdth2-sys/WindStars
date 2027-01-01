// Direct integrated production entry, isolated headless touch option.
// Only supported UI operations after startup. One clean profile. No refresh or cold restart here.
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
const test={directory,browser,touch:true,viewport:{width:844,height:390},args:[
 '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist',
 '--disable-background-networking','--disable-component-update','--disable-sync','--mute-audio','--disable-dev-shm-usage','--no-first-run']}
let loaded,ctx,page,filePicker=0,download=0,nav=0
const profile=()=>({
 freshPath:existsSync(join(directory,'Profile','Default')),
 onlyExpected:readdirSync(parent).join(',')===info.profile,
 exportsMade:existsSync(join(work,'Downloads','WindStars'))||existsSync(join(directory,'Downloads','WindStars'))
})

const build=JSON.parse(read(join(here,'build.json')))
assert.equal(sha(read(join(app,'web',info.index))),build.indexSHA)
assert.equal(sha(read(join(app,'web',info.css))),build.cssSHA)
const events=[],frames=[]
let finger=false,cdp,held='',notify,observerFailure=false,opening=0
const guard=f=>f.ground&&f.n>0&&f.health==='100%'&&!f.busy&&!f.unsafe&&f.ready&&f.webgl&&f.quality===2&&!f.adaptive&&
 f.drawn[0]>0&&f.drawn[1]>0&&f.guard.join(',')==='7784,5,2'&&f.actor.join(',')==='65,28'&&f.buffers.join(',')==='true,true'&&
 f.closeBoth&&f.viewport.join(',')==='844,390,844,390,1'&&f.solver.join(',')===[f.n,f.n,0].join(',')
const dist=(a,b)=>Math.hypot(a.p[0]-b.p[0],a.p[2]-b.p[2])
async function wait(test,ms=150000){
 const until=Date.now()+ms
 while(!test(frames.at(-1))){
  const left=Math.min(until-Date.now(),840000+start-Date.now())
  assert(left>0&&!observerFailure,'no qualifying frame before deadline')
  await new Promise((ok,no)=>{const timer=setTimeout(()=>no(Error('no new real frame')),left);notify=()=>{clearTimeout(timer);ok()}})
 }
 return frames.at(-1)
}
function observe(){
 const by=id=>document.getElementById(id),c=by('world'),report=q=>console.log('WSL877 '+JSON.stringify(q))
 for(const k of ['keydown','keyup','pointerdown','pointerup','pointercancel','click','wheel'])document.addEventListener(k,e=>{
  const b=e.target.closest('button'),key=e.code||b?.id||b?.dataset.layer||b?.textContent?.slice(0,20)||e.target.closest('#stick')?.id||e.target.id||e.target.tagName
  const part=b||e.target.closest('#stick')||e.target
  const hit=e.code||part?.contains(document.elementFromPoint(e.clientX,e.clientY))||false
  const a=e.target.id==="atlas"?e.target.getBoundingClientRect():null
  report({event:k,control:key,hit:hit||!!(a&&e.target===document.elementFromPoint(e.clientX,e.clientY)),device:e.pointerType||(k==='wheel'?'mouse':'keyboard'),id:e.pointerId,x:e.clientX,y:e.clientY,trusted:e.isTrusted,time:performance.now(),
   ...a&&{u:(e.clientX-a.x)*510/a.width-255,v:(e.clientY-a.y)*510/a.height-255,dy:e.deltaY,unit:e.deltaMode}})
 },{capture:true,passive:true})
 let last=-1,lastOpen=false
 const gl=c.getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info')
 report({config:true,loadedScript:[...document.scripts].find(s=>s.src.includes('/assets/index-'))?.getAttribute('src'),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,
   coarse:matchMedia('(pointer:coarse)').matches,screen:[innerWidth,innerHeight,devicePixelRatio]})
 function sample(){
  try{
   const m=c.__p0SealedRead(),n=m.steps,open=!!document.querySelector('dialog[open]')
   if(n!==last||open!==lastOpen){
    const h=c.c03ReadOnly,g=c.__p0Guard53(),s=c.__p0SolverRead(),y=JSON.parse(c.dataset.m02UnifiedYard||'null')
    const v=JSON.parse(c.dataset.m02Coach||'null'),btn=document.querySelector('#m02-unified-yard-controls button[data-yard=passenger]')
    if(n>0&&g&&h&&(!!y!==!!v)){
     const rail=by('m02-rail-controls'),r=by('route'),rect=r.getBoundingClientRect()
     const style=getComputedStyle(r)
     const station=c.dataset.m02Station,service=c.dataset.m02DualActive
     const at=[rect.x,rect.y,rect.width,rect.height]
     const ui={text:rail?.querySelector('output')?.textContent,visible:!!rail?.getClientRects().length,
       buttons:[...rail?.querySelectorAll('button')||[]].filter(b=>b.getClientRects().length&&!b.disabled).map(b=>b.textContent)}
     const routeVisible=style.visibility!=="hidden"&&style.display!=='none'&&Number(style.opacity)>0&&rect.width>0&&rect.height>0&&
       rect.left>=0&&rect.right<=innerWidth+1&&rect.top>=0&&rect.bottom<=innerHeight+1
     const mine=JSON.parse(c.dataset.m02DualTrains||'null')?.[2]
     last=n;lastOpen=open
     report({n,open,at,routeVisible,station,service,mine,ui,toast:by('toast').style.opacity==='1'?by('toast').textContent:'',hint:by('route').textContent,p:h.p,ground:h.grounded,busy:h.busy,anim:h.anim,health:by('hp')?.style.width,capsule:c.dataset.m02AvatarCollider,level:by('en').textContent,
      quality:by('quality').selectedIndex,adaptive:by('adaptive').checked,ready:document.body.dataset.ready==='1'&&!by('loading'),webgl:!!gl,
      viewport:[innerWidth,innerHeight,c.width,c.height,devicePixelRatio],actor:[h.bones,h.clips.length],bodies:h.bodies,colliders:h.colliders,
      drawn:[h.renderer.calls,h.renderer.triangles],guard:[g.owned,g.vehicles,g.lifts],active:m.active,buffers:m.buffers,solver:[s.steps,s.restored,s.bypass],
      deck:y?.recovery?.landing?.normalY,platform:y?.grounded,offer:!!btn&&!btn.disabled&&!!btn.getClientRects().length,
      coach:v&&{phase:v.phase,berth:v.berth,brake:v.brake,speed:v.v,door:v.door,deck:v.deck,seat:v.seat?.phase,hold:v.hold,travel:v.travel?.totalM,legs:v.legs,point:v.point,lock:v.lock,same:v.same},
      unsafe:m.fallback||g.fallbacks||false,closeBoth:v?!!(v.receiver&&v.same&&!v.hold&&!v.shaft&&!v.donor):!!(!y.routeGrant&&y.receiver.closed&&y.receiver.bufferEnabled&&y.receiver.bufferSolid&&!y.receiver.authority&&!y.receiver.donorMounted),time:performance.now()})
    }
   }
   requestAnimationFrame(sample)
  }catch(e){report({observingError:String(e.message).slice(0,112)})}
 }
 sample()
}
async function release(){
 if(finger){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});finger=false}
 if(held){const k=held;held='';await page.keyboard.up(k);record('keyupSent',{key:k})}
}
const home=[-88.5,29.40,-187.02],gap=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
async function tap(selector,text){
 const loc=page.locator(selector).filter({hasText:text})
 await loc.waitFor({state:'attached'})
 const target=await loc.evaluate(b=>{
  function point(){
   const r=b.getBoundingClientRect()
   for(const [u,v] of [[.5,.5],[.3,.3],[.7,.7],[.2,.1],[.2,.86]]){
    const x=Math.round(r.left+u*r.width),y=Math.round(r.top+v*r.height)
    if(x>1&&x<innerWidth-1&&y>1&&y<innerHeight-1&&b.contains(document.elementFromPoint(x,y)))return [x,y]
   }
  }
  let p=point()
  if(!p){b.scrollIntoView({block:'center',inline:'center',behavior:'instant'});p=point()}
  return {label:b.textContent.slice(0,68),disabled:!!b.disabled,p}
 })
 record('target',target)
 assert(target.p&&!target.disabled&&target.label.includes(text),text)
 const last=events.length
 await page.touchscreen.tap(...target.p)
 const first=Date.now()
 while(events.length-last<3&&Date.now()-first<22000)await new Promise(done=>setTimeout(done,80))
 const trusted=events.slice(last)
 assert.deepEqual(trusted.map(e=>e.event),['pointerdown','pointerup','click'])
 assert(trusted.every(e=>e.device==='touch'&&e.trusted&&e.hit))
}
async function map(){
 await tap('#map','地图')
 await page.locator('dialog[open] #wayFast[aria-pressed="true"]').waitFor({state:'visible'})
}
async function startPlay(fresh){
 opening++;frames.length=events.length=0
 record('boot',{opening,source:info.source,web:expected,main:build.indexSHA,launcher:info.launcher,profile:info.profile,empty:!existsSync(parent)})
 loaded=await openWorld({high:true,test});ctx=loaded.ctx;page=loaded.page
 assert(loaded.fresh===fresh&&page.url()===entry&&ctx.pages().length===1&&loaded.seen.has(info.index)&&loaded.seen.has(info.css)&&loaded.seen.has('liora.glb'))
 page.setDefaultTimeout(65000)
 record('opened',{fresh:loaded.fresh,entry:true,browser:ctx.browser().version(),seen:loaded.seen.size,...profile()})
 page.on('filechooser',()=>filePicker++);page.on('download',()=>download++);page.on('framenavigated',f=>{if(f===page.mainFrame())nav++})
 page.on('console',m=>{
  const s=m.text();if(!s.startsWith('WSL877 '))return
  const f=JSON.parse(s.slice(7))
  if(f.event){events.push(f);record('input',f)}
  else if(f.config){record('config',f)}
  else if(f.observingError){observerFailure=true;record('observerFailure',f)}
  else {frames.push(f);record('frame',f)}
  const fn=notify;notify=undefined;fn?.()
 })
 await page.evaluate(observe)
 const born=await wait(f=>f&&!f.open&&f.ground&&f.n>0&&f.ready&&f.drawn[0]>0)
 assert(guard(born))
 record('world',{opening,n:born.n,p:born.p,ground:born.ground})
 return born
}
async function closeAll(){
 await release()
 if(ctx){
  const c=ctx;ctx=null
  await c.close()
  const closed=page.isClosed(),off=!c.browser()?.isConnected()
  record('closed',{opening,closed,disconnected:off,loadedErrors:loaded.errors.length,nav,download,filePicker,observerFailure,...profile()})
  assert(closed&&off&&profile().onlyExpected&&!profile().exportsMade)
  assert(!loaded.errors.length&&!nav&&!download&&!filePicker&&!observerFailure)
 }
}
// L0 starts at (0,0), zoom 1. Use chart-input's actual wheel anchor and
// client pixels. Only the built-in trusted map picker may request a landing.
async function chart(){
 const canvas=page.locator('canvas#atlas')
 await canvas.waitFor({state:'visible'})
 await canvas.scrollIntoViewIfNeeded()
 let x=0,z=0,zoom=1
 async function target(){
  const r=await canvas.boundingBox()
  assert(r&&r.width>100&&r.height>100)
  const xy=[Math.round(r.x+r.width*(.5+(home[0]-x)*zoom/510)),Math.round(r.y+r.height*(.5+(home[2]-z)*zoom/510))]
  assert(await canvas.evaluate((c,p)=>document.elementFromPoint(...p)===c,xy))
  return xy
 }
 for(let i=0;i<4&&zoom<6;i++){
  const xy=await target()
  await page.mouse.move(...xy)
  const count=events.length
  await page.mouse.wheel(0,-250)
  const began=Date.now()
  while(events.length<=count&&Date.now()-began<12000)await new Promise(done=>setTimeout(done,45))
  const e=events.slice(count).find(a=>a.event==='wheel')
  assert(e?.trusted&&e.control==='atlas'&&e.dy<0&&e.unit===0&&e.hit)
  const next=Math.min(6,zoom*Math.exp(-Math.max(-250,e.dy)*.0025))
  x+=e.u*(1/zoom-1/next);z+=e.v*(1/zoom-1/next);zoom=next
 }
 assert.equal(zoom,6)
 await page.locator('#chartIn:disabled').waitFor({state:'attached'})
 const site=await target(),from=events.length
 await page.touchscreen.tap(...site)
 const began=Date.now()
 while(events.length<from+3&&Date.now()-began<10000)await new Promise(done=>setTimeout(done,60))
 const tap=events.slice(from)
 assert.deepEqual(tap.map(e=>e.event),['pointerdown','pointerup','click'])
 assert(tap.every(e=>e.hit&&e.control==='atlas'&&e.trusted&&e.device==='touch'))
 const px=tap.at(-1),aim=[x+px.u/zoom,z+px.v/zoom]
 const text=await page.locator('#ws-land').textContent()
 record('atlas',{site,zoom,aim,text})
 assert(text.includes('X '+aim[0].toFixed(1))&&text.includes('Z '+aim[1].toFixed(1)))
 assert(Math.hypot(aim[0]-home[0],aim[1]-home[2])<.55)
}
const origin=[-94.556,29.069,-194.124]
const edge=[-89.49,29.31,-188.15]
const prompt='换乘客车 · 地图 → 步行导航',label='换乘银岭客车'
const menu='#wayList [data-m04-tour]'
const end=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
const free=f=>guard(f)&&!f.open&&f.capsule==='true'&&f.level.startsWith('L0')&&f.mine?.[0]==='m02.ridge-tide'&&Math.abs(f.mine[1]-1.8)<1e-8&&f.mine[2]===0
async function walkTo(goal,tag,limit,rate){
 const from=frames.at(-1)
 assert(free(from))
 for(let i=0;i<limit;i++){
  const a=frames.at(-1),d=gap(a.p,goal)
  if(d<.46||tag==='approach'&&a.hint===prompt&&gap(a.p,origin)<1.44)break
  assert(d>0&&d<12&&free(a))
  const power=Math.min(rate,d>=3.8?.92:d>=1.5?.70:Math.min(.6,.165+.32*d))
  const gain=Math.min(1,Math.max(0,(power-.12)/.88)),stride=gain*(.74+.26*gain)
  const stop=Math.max(.060,.275*(stride>=.84?4.62:stride<.56?2.8:3.1)*stride+.035)
  const point=await page.locator('#stick').evaluate((b,[dx,dz])=>{
   const r=b.getBoundingClientRect(),x=r.x+r.width*(.5+dx*.355),y=r.y+r.height*(.5+dz*.355)
   if(!b.contains(document.elementFromPoint(x,y))||!r.width||!r.height)return null
   return {x,y}
  },[power*(goal[0]-a.p[0])/d,power*(goal[2]-a.p[2])/d])
  assert(point);point.id=50+i
  record('stick',{reason:tag,from:a.p,to:goal,point,n:a.n,power,stop})
  let best=d,improved=a.n
  finger=true
  let rel
  try{
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
   rel=await wait(f=>{
    const delta=gap(f.p,goal)
    if(delta<best-.025){best=delta;improved=f.n}
    return !free(f)||f.n-from.n>355||f.n-improved>65||delta<stop||delta>best+.1
   },230000)
  }finally{await end();finger=false}
  assert(free(rel)&&rel.n-improved<=65&&rel.n-from.n<=355)
  const rest=await wait(f=>f.n>=rel.n+18&&free(f),75000)
  record('rest',{reason:tag,at:rest.p,hint:rest.hint,n:rest.n,releaseN:rel.n,remaining:gap(rest.p,goal)})
  assert(gap(rest.p,goal)<d)
 }
 return frames.at(-1)
}
async function navigation(stage){
 await map()
 await tap('#wayNavigate','步行导航')
 const node=page.locator(menu)
 await node.waitFor({state:'attached'})
 const here=await node.evaluate(b=>({open:b.open,heading:b.querySelector('summary')?.textContent,
  options:Array.from(b.querySelectorAll('button'),v=>v.textContent),canClear:!document.getElementById('wayClear').disabled}))
 record('menu',{stage,...here})
 assert(here.open&&here.heading.includes('六境游记')&&here.heading.includes('0/6'))
 return here
}
try{
 const first=await startPlay(true)
 assert(first.level.startsWith('L0')&&gap(first.p,[0,0,115])<.13)
 cdp=await ctx.newCDPSession(page)
 const settled=await wait(f=>f.n>=24&&free(f))
 assert(settled.colliders===19374&&settled.bodies===627)
 await map()
 const normal=await page.evaluate(()=>({level:document.querySelector('#layerNav [aria-pressed="true"]')?.dataset.layer,
  tabs:document.querySelectorAll('#layerNav [data-layer]').length,blank:document.getElementById('ws-land').disabled,
  base:document.getElementById('chartBase')?.getAttribute('aria-pressed')}))
 record('atMap',normal);assert(normal.level==='L0'&&normal.tabs===5&&normal.blank)
 if(normal.base!=='true')await tap('#chartBase','原图')
 await chart()
 await tap('#ws-land','传送至 L0')
 const landed=await wait(f=>f.n>settled.n&&gap(f.p,home)<3.55&&free(f),85000)
 const begin=await wait(f=>f.n>=landed.n+18&&free(f))
 assert(gap(begin.p,home)<1.69&&Math.abs(begin.p[1]-home[1])<.89)
 record('landed',{n:begin.n,p:begin.p})
 const high=await walkTo(origin,'approach',3,.92)
 assert(free(high)&&gap(high.p,origin)<1.6&&Math.abs(high.p[1]-origin[1])<.17)
 record('station',{n:high.n,p:high.p,ui:high.ui,hint:high.hint,routeVisible:high.routeVisible,service:high.service})
 assert(high.hint===prompt&&high.routeVisible&&high.ui.visible&&high.ui.text.includes('松岭南站'))
 const unlocked=await navigation('available')
 assert(!unlocked.canClear&&unlocked.options.some(x=>x.includes(label)&&x.includes('120 米')&&x.includes('勿穿轨')))
 await tap(menu+' button',label)
 const started=await wait(f=>f.n>high.n&&free(f)&&f.hint.includes('沿站坪走向东口'),75000)
 assert(started.routeVisible&&started.hint.startsWith('↘'))
 record('started',{passive:high.hint,active:started.hint,p:started.p,n:started.n})
 const moved=await walkTo([started.p[0]+1.04,29.14,started.p[2]+1.225],'onGuide',1,.60)
 assert(free(moved)&&dist(started,moved)>.64&&dist(started,moved)<3&&gap(moved.p,edge)<gap(started.p,edge)-.62)
 assert(moved.hint.includes('沿站坪走向东口')&&moved.routeVisible)
 const active=await navigation('active')
 assert(active.canClear&&active.heading.includes(label)&&active.options.some(x=>x.includes('结束指引')))
 await tap(menu+' button','结束指引')
 const stopped=await wait(f=>f.n>moved.n&&free(f)&&!f.hint.includes('沿站坪走向东口'))
 assert(stopped.routeVisible&&!stopped.hint.match(/^[↑↗→↘↓↙←↖]/)&&dist(stopped,moved)<.22)
 record('stopped',{n:stopped.n,p:stopped.p,hint:stopped.hint})
 const check=await navigation('reopen')
 assert(!check.canClear&&check.options.some(x=>x.includes(label))&&!check.heading.includes(label))
 await tap('#wayReturn','返回游戏')
 const final=await wait(f=>f.n>stopped.n&&free(f))
 assert(final.mine[2]===0&&!final.coach&&dist(stopped,final)<.12)
 assert(events.every(e=>e.trusted)&&events.filter(e=>e.control==='stick'&&e.event==='pointerdown').length>=2)
 record('complete',{trusted:true,high:true,approachM:dist(begin,high),guideM:dist(started,moved),final:final.n,
  clear:!check.canClear,stationLegsOnly:true,allGroundMissing:frames.filter(f=>!f.ground).map(f=>f.n)})
}catch(e){record('hold',{reason:safe(e),call:String(e.stack).match(/smoke\.mjs:\d+:\d+/)?.[0]});process.exitCode=2}
finally{
 try{await closeAll()}catch(e){record('closeIssue',{error:safe(e)});process.exitCode=3}
}
