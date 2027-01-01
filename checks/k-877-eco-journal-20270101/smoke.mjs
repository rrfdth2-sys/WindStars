// Direct integrated production entry, isolated headless touch option.
// Only supported UI operations after startup. The two launches use one new profile and ordinary controls.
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
let held='',notify,observerFailure=false,opening=0
const guard=f=>f.ground&&f.n>0&&f.health==='100%'&&!f.busy&&!f.unsafe&&f.ready&&f.webgl&&f.quality===2&&!f.adaptive&&
 f.drawn[0]>0&&f.drawn[1]>0&&f.guard.join(',')==='7784,5,2'&&f.actor.join(',')==='65,28'&&f.buffers.join(',')==='true,true'&&
 f.closeBoth&&f.viewport.join(',')==='844,390,844,390,1'&&f.solver.join(',')===[f.n,f.n,0].join(',')
const dist=(a,b)=>Math.hypot(a.p[0]-b.p[0],a.p[2]-b.p[2])
async function wait(test,ms=150000){
 const until=Date.now()+ms
 while(!test(frames.at(-1))){
  const left=Math.min(until-Date.now(),985000+start-Date.now())
  assert(left>0&&!observerFailure,'no qualifying frame before deadline')
  await new Promise((ok,no)=>{const timer=setTimeout(()=>no(Error('no new real frame')),left);notify=()=>{clearTimeout(timer);ok()}})
 }
 return frames.at(-1)
}
function observe(){
 const by=id=>document.getElementById(id),c=by('world'),report=q=>console.log('WSL876 '+JSON.stringify(q))
 for(const k of ['keydown','keyup','pointerdown','pointerup','pointercancel','click'])document.addEventListener(k,e=>{
  const b=e.target.closest('button'),key=e.code||b?.id||b?.dataset.layer||b?.textContent?.slice(0,20)||e.target.id||e.target.tagName
  const hit=e.code||b?.contains(document.elementFromPoint(e.clientX,e.clientY))||false
  report({event:k,control:key,hit,device:e.pointerType||'keyboard',id:e.pointerId,x:e.clientX,y:e.clientY,trusted:e.isTrusted,time:performance.now()})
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
    if(n>0&&g&&h&&y){
     last=n;lastOpen=open
     report({n,open,hint:by('route').textContent,p:h.p,ground:h.grounded,busy:h.busy,anim:h.anim,health:by('hp')?.style.width,capsule:c.dataset.m02AvatarCollider,level:by('en').textContent,
      quality:by('quality').selectedIndex,adaptive:by('adaptive').checked,ready:document.body.dataset.ready==='1'&&!by('loading'),webgl:!!gl,
      viewport:[innerWidth,innerHeight,c.width,c.height,devicePixelRatio],actor:[h.bones,h.clips.length],bodies:h.bodies,colliders:h.colliders,
      drawn:[h.renderer.calls,h.renderer.triangles],guard:[g.owned,g.vehicles,g.lifts],active:m.active,buffers:m.buffers,solver:[s.steps,s.restored,s.bypass],
      unsafe:m.fallback||g.fallbacks||false,closeBoth:!!(!y.routeGrant&&y.receiver.closed&&y.receiver.bufferEnabled&&y.receiver.bufferSolid&&!y.receiver.authority&&!y.receiver.donorMounted),time:performance.now()})
    }
   }
   requestAnimationFrame(sample)
  }catch(e){report({observingError:String(e.message).slice(0,112)})}
 }
 sample()
}
async function release(){
 if(held){const k=held;held='';await page.keyboard.up(k);record('keyupSent',{key:k})}
}
const home=[130,78.312,-142],yaw=Math.atan2(-130,-142),watch=[130+5.34*Math.sin(yaw),78.312,-142-5.34*Math.cos(yaw)]
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
const uid='windstars.base.journal.windward',badge='已收录 · 风写在松梢'
const panel='#wayList [data-m04-windward="pine"]'
const prefix='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
async function storage(stage){
 const q=await page.evaluate(async prefix=>{
  const keys=Object.keys(localStorage).sort()
  const raw=localStorage.getItem(prefix+'windstars.save.2'),mirror=localStorage.getItem(prefix+'wind-stars-v1')
  const digest=async s=>s&&Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))).map(k=>k.toString(16).padStart(2,'0')).join('')
  const v=JSON.parse(raw),{stars,quests,items,unlocked,visits}=v
  return {keys:keys.filter(k=>/windstars[.]save[.]2$|wind-stars-v1$|wayfinding[.]1$|windstars[.]backup[.]/.test(k)),sha:await digest(raw),mirror:await digest(mirror),visits,stars,quests,items,unlocked,schema:v.saveSchemaVersion,layer:v.position?.layer,region:v.position?.region,offset:v.position?.xyz}
 },prefix)
 record('save',{stage,...q})
 assert(q.schema===2&&q.sha&&q.mirror)
 if(['earned','cold','revisit'].includes(stage))assert(q.layer==='L+1'&&q.region==='windstars.base.site.starfall'&&Math.hypot(q.offset[0],q.offset[2])<1.08)
 assert.deepEqual(q.keys,[prefix+'windstars.save.2',prefix+'wind-stars-v1','windstars.u01-g-copy-v2.wayfinding.1'].sort())
 return q
}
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
 await page.keyboard.press('m')
 await page.locator('dialog[open] #wayFast[aria-pressed="true"]').waitFor({state:'visible'})
}
async function menu(){
 await map()
 await tap('#wayNavigate','步行导航')
 const detail=page.locator(panel)
 await detail.waitFor({state:'attached'})
 const data=await detail.evaluate(p=>({heading:p.querySelector('summary').textContent,expanded:p.open,buttons:[...p.querySelectorAll('button')].map(b=>b.textContent.slice(0,50))}))
 record('panel',data);assert(data.expanded);return data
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
  const s=m.text();if(!s.startsWith('WSL876 '))return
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
async function walk(k,target){
 const from=frames.at(-1)
 assert(guard(from)&&!from.busy)
 const prior=events.length
 let moving
 try{
  held=k
  await page.keyboard.down(k)
  moving=await wait(f=>f&&!f.open&&f.n>from.n&&(gap(f.p,target)<.77||f.n>from.n+110||dist(f,from)>5.65),250000)
 }finally{await release()}
 const at=frames.at(-1).n
 const stop=await wait(f=>f&&f.n>at&&!f.open&&f.ground&&f.anim==='idle')
 const distance=dist(stop,from),remaining=gap(stop.p,target)
 record('leg',{key:k,from:from.n,to:stop.n,releasedAt:moving.n,distance,remaining,ground:stop.ground})
 const input=events.slice(prior).filter(e=>e.control==='Key'+k.toUpperCase())
 assert.deepEqual(input.map(e=>e.event),['keydown','keyup'])
 assert(input.every(e=>e.trusted))
 assert(guard(stop)&&distance>3.5&&distance<6.4&&remaining<(k==='w'? .96 : 1.08))
 return stop
}
try{
 const startWorld=await startPlay(true)
 assert(startWorld.level.startsWith('L0')&&gap(startWorld.p,[0,0,115])<.13)
 await map()
 await tap('#layerNav [data-layer="L+1"]','L+1')
 await tap('#site-3','星落山峰')
 const landed=await wait(f=>f&&!f.open&&f.level.startsWith('L+1')&&f.ground&&gap(f.p,home)<1.2&&f.anim==='idle')
 assert(guard(landed))
 const first=await menu()
 assert.equal(first.heading,'星落山峰 · 风栖坡')
 const initial=await storage('landed')
 assert(!initial.visits.includes(uid))
 await tap(panel+' button','沿金环看偃松')
 await wait(f=>f&&!f.open&&f.n>landed.n&&f.ground)
 const observed=await walk('w',watch)
 const quiz=await wait(f=>f&&f.n>=observed.n&&(f.hint.includes('答题')||f.n>observed.n+105),200000)
 assert(quiz.hint.includes('答题'))
 const mid=await menu()
 assert.equal(mid.heading,'松梢向哪一簇花偏？')
 const before=await storage('quiz')
 assert(!before.visits.includes(uid))
 await tap(panel+' button','冰蓝星花')
 await wait(f=>f&&!f.open&&f.ground&&f.n>quiz.n)
 const back=await walk('s',home)
 const stamped=await wait(f=>f&&f.n>=back.n&&(f.hint===badge||f.n>back.n+72))
 assert(stamped.hint===badge&&guard(stamped))
 record('earned',{p:stamped.p,n:stamped.n,observed:quiz.n})
 await map()
 const saved=await storage('earned')
 assert.deepEqual(saved.visits,[...before.visits,uid])
 for(const k of ['stars','items','quests','unlocked','mirror'])assert.deepEqual(saved[k],before[k],k)
 await closeAll()
 assert(Date.now()-start<810000,'no room to relaunch')
 const resume=await startPlay(false)
 assert(resume.level.startsWith('L+1')&&gap(resume.p,stamped.p)<.25&&guard(resume))
 const reopened=await menu()
 assert.equal(reopened.heading,badge)
 assert(reopened.buttons.some(x=>x.includes('重访风栖坡')))
 const cold=await storage('cold')
 for(const k of ['visits','stars','items','quests','unlocked','mirror'])assert.deepEqual(cold[k],saved[k],k)
 await tap(panel+' button','重访风栖坡')
 const revisit=await wait(f=>f&&!f.open&&f.ground&&f.n>resume.n)
 assert(guard(revisit))
 await map()
 const next=await storage('revisit')
 assert.deepEqual(next.visits,saved.visits)
 assert(events.every(x=>x.trusted))
 record('complete',{trusted:events.every(x=>x.trusted),coldMenu:true,revisitedStartOnly:true})
}catch(e){record('hold',{reason:safe(e),call:String(e.stack).match(/smoke\.mjs:\d+:\d+/)?.[0]});process.exitCode=2}
finally{
 try{await closeAll()}catch(e){record('closeIssue',{error:safe(e)});process.exitCode=3}
}
