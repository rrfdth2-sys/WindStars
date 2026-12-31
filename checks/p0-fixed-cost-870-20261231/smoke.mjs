// Single high-quality trial. No synthetic player position, clock or frame pacing.
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
const [dir,browser,app]=process.argv.slice(2).map(v=>resolve(v))
const launcher=pathToFileURL(join(app,'lab-only.mjs'))
const {openWorld,entry,expected,validate}=await import(launcher)
const proof=JSON.parse(fs.readFileSync(join(app,'stamp.json')))
assert.equal(expected,proof.labWeb)
assert.equal(validate().length,101)
const {chromium}=createRequire(launcher)('./runtime/index.js')
const orig=chromium.launchPersistentContext
const stats={proof,complete:false,events:[],captures:[],errors:[]}
const save=()=>fs.writeFileSync(join(dir,'readout.json'),JSON.stringify(stats)+'\n')
const start=Date.now()
function record(k,data={}){const e={k,ms:Date.now()-start,...data};stats.events.push(e);save();console.log(k,e.ms)}
let page,ctx
const tap=async(selector)=>{
 const el=page.locator(selector)
 await el.waitFor({state:'visible'})
 const hit=()=>el.evaluate(n=>{
  const r=n.getBoundingClientRect()
  for(const fy of [.5,.28,.74,.1,.9])for(const fx of [.5,.32,.67]){
   const x=Math.round(r.left+r.width*fx),y=Math.round(r.top+r.height*fy)
   if(n.contains(document.elementFromPoint(x,y)))return {x,y,enabled:!n.disabled}
  }
 })
 let v=await hit()
 if(!v){await el.scrollIntoViewIfNeeded();v=await hit()}
 assert(v?.enabled,selector+' not hittable')
 const began=Date.now()-start
 await page.touchscreen.tap(v.x,v.y)
 record('tap',{selector,began,...v})
}
async function travel(layer,name){
 await tap('#map')
 await page.locator('#wayFast[aria-pressed="true"]').waitFor({state:'visible'})
 await tap('#layerNav [data-layer="'+layer+'"]')
 await page.locator('#layerNav [data-layer="'+layer+'"][aria-pressed="true"]').waitFor({state:'visible'})
 await tap('#destinations [id="windstars.base.strata.'+name+'"]')
 await page.locator('dialog[open]').waitFor({state:'hidden'})
}
async function settled(zone){
 await page.waitForFunction(([zone,goal])=>{
  const c=document.getElementById('world'),s=c.__p0SealedRead(),v=c.c03ReadOnly,p=v.p
  return s.steps>=goal&&v.grounded&&!v.busy&&!document.querySelector('dialog[open]')&&
   (zone==='meadow'?Math.hypot(p[0],p[2]-115)<.1&&p[1]>0:
    Math.hypot(p[0]+144,p[2]+(zone==='crystal'?90:145))<.1&&(zone==='crystal'?p[1]<0&&p[1]>-20:p[1]<-20))
 },[zone,zone==='meadow'?42:(await page.evaluate(()=>document.querySelector('#world').__p0SealedRead().steps))+18],{timeout:140000})
}

async function capture(zone){
 const state=await page.evaluate(async()=>{
  const c=document.querySelector('#world'),r=window.__railObserver
  const snap=()=>{
   const a=c.__p0SealedRead(),b=c.__p0SolverRead(),g=c.__p0Guard53(),v=c.c03ReadOnly
   return {wall:performance.now(),n:a.steps,queries:a.queries,full:a.fullIndexes,active:a.active,
    checks:{...window.__armSession},p:v.p,health:parseFloat(document.querySelector('#hp').style.width),ground:v.grounded,
    ride:v.busy,buffers:a.buffers,fallback:a.fallback,owners:[g.vehicles,g.lifts,g.fallbacks],
    solved:[b.steps,b.restored,b.bypass],bodies:v.bodies,registered:v.colliders,
    high:document.querySelector('#quality').selectedIndex,adaptive:document.querySelector('#adaptive').checked,
    screen:[c.width,c.height],draws:r?.info.render.calls,triangles:r?.info.render.triangles,
    shadow:r?.shadowMap.type,lost:r?.getContext().isContextLost()}
  }
  const rows=[]
  for(let i=0;i<4;i++){await new Promise(requestAnimationFrame);rows.push(snap())}
  return rows
 })
 stats.captures.push({zone,state});record(zone)
 for(const q of state){
  assert.equal(q.high,2);assert(!q.adaptive&&q.health===100&&q.ground&&!q.ride&&!q.fallback)
  assert.deepEqual(q.screen,[800,400]);assert.deepEqual(q.owners,[5,2,0]);assert.deepEqual(q.buffers,[true,true])
  assert.deepEqual(q.solved,[q.n,q.n,0]);assert(q.checks.miss>0&&!q.checks.uncertain&&q.checks.miss<=q.checks.checks)
  assert(q.draws>0&&q.triangles>0&&q.shadow===2&&!q.lost)
 }
 assert(state[3].n>state[0].n&&state[3].checks.miss>state[0].checks.miss)
}
try{
 chromium.launchPersistentContext=async function(...args){
  const c=await orig.apply(this,args);ctx=c
  await c.addInitScript(()=>{
   if(window!==window.top||window.__THREE_DEVTOOLS__)return
   const hub=window.__THREE_DEVTOOLS__=new EventTarget()
   hub.addEventListener('observe',e=>{if(e.detail?.isWebGLRenderer&&e.detail.domElement?.id==='world')window.__railObserver=e.detail})
  })
  return c
 }
 record('start')
 const x=await openWorld({high:true,test:{directory:dir,browser,touch:true,viewport:{width:800,height:400},
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking','--disable-dev-shm-usage','--disable-audio-output','--no-first-run']}})
 chromium.launchPersistentContext=orig
 page=x.page;stats.errors=x.errors;stats.fresh=x.fresh;stats.version=ctx.browser()?.version()
 assert(x.fresh&&page.url()===entry&&ctx.pages().length===1&&!x.errors.length)
 page.setDefaultTimeout(68000)
 stats.documents=await page.evaluate(()=>performance.getEntriesByType('navigation').length)
 assert.equal(stats.documents,1)
 record('open',{loaded:x.seen.size})
 await settled('meadow')

 await capture('meadow')
 await travel('L-1','crystal')
 await settled('crystal')
 await capture('crystal')
 assert(!x.errors.length&&ctx.pages().length===1&&page.url()===entry)
 stats.complete=true
 record('finished')
}catch(e){
 stats.problem=String(e.message||e).split('\n')[0].replace(/(?:https?:|file:|\/[^ ]+\/)[^ ]+/g,'(local)').slice(0,120)
 record('failure');console.error(e);process.exitCode=1
}finally{
 chromium.launchPersistentContext=orig
 await ctx?.close().catch(()=>{})
 save()
}
