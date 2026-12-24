import {surveySeed} from "./m04b-seed.mjs"
// Private Chromium acceptance. Explicit slot allocation is independent of build permission.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,mkdirSync,existsSync} from 'node:fs'
import {extname,resolve,join,sep} from 'node:path'
import {inventory,sha} from './m04b-host.mjs'
import {loadForge} from '../tools/forge-loader.mjs'

const [base,output,native]=process.argv.slice(2)
assert.equal(process.env.WS_M04_B_BROWSER_SLOT,'allocated','HOLD. Obtain the exclusive Chromium slot before running.')
assert(base&&output&&native&&process.env.CHROMIUM_BIN,'need EVIDENCE_WEB NEW_OUTPUT PAIRED_RECEIPT and CHROMIUM_BIN')
const web=resolve(base),out=resolve(output),origin='https://appassets.androidplatform.net'
const journey=JSON.parse(read(native)),built=JSON.parse(read(web+'.receipt.json')).result
assert(!existsSync(out)&&existsSync(process.env.CHROMIUM_BIN))
assert.equal(sha(JSON.stringify(inventory(web))),built.sha256)
assert.equal(journey.mode,'paired')
assert.equal(journey.status,'NATIVE')
assert(journey.additions.length===2&&journey.afterWalk.buffersEnabled&&journey.walk.maxLoss===0)
const {views:survey}=journey
const poses=survey.poses.filter(p=>!p.name.startsWith('west-pan-'))
assert(poses.length===6&&poses.every(p=>p.stand))
const $=await loadForge('/src/core/save.ts')
const {start,legacy}=surveySeed($,journey.stops)
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm',
  '.png':'image/png','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.jpg':'image/jpeg','.webp':'image/webp','.bin':'application/octet-stream'}
mkdirSync(out,{mode:0o700})
const r={schema:'windstars.m04b.browser.1',status:'HOLD',lane:'M04-B',build:built,native:sha(read(native)),
 scope:'Same frame in one instrumented full-world Web build. Fresh synthetic v2 slot. Q0, no adaptive scaling. Timed frames separate from PNG capture. No movement or Android claims.',
 screenshots:[],windows:[],errors:[],android:'NOT RUN'}
const flush=()=>write(join(out,'chromium.json'),JSON.stringify(r,null,2)+'\n',{mode:0o600})
flush()
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,headless:true,
 args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--renderer-process-limit=1','--disable-gpu-shader-disk-cache','--disable-background-networking']})
try{
 r.chromium=browser.version()
 const ctx=await browser.newContext({viewport:{width:1117,height:628},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'})
 await ctx.addInitScript(({origin,legacy})=>{
   if(location.origin!==origin)return
   for(const [k,v] of Object.entries(legacy))if(localStorage.getItem(k)===null)localStorage.setItem(k,v)
 },{origin,legacy})
 await ctx.route('**/*',async route=>{
   const u=new URL(route.request().url())
   if(u.origin!==origin)return route.abort()
   const p=resolve(web,'.'+decodeURIComponent(u.pathname))
   if(!p.startsWith(web+sep))return route.abort()
   if(!existsSync(p))return route.fulfill({status:404})
   return route.fulfill({body:read(p),contentType:mime[extname(p)]??'application/octet-stream'})
 })
 const page=await ctx.newPage()
 page.on('pageerror',e=>r.errors.push(e.message.slice(0,400)))
 page.on('response',e=>{if(e.status()>=400)r.errors.push([e.status(),new URL(e.url()).pathname])})
 page.on('console',e=>{if(/Shader Error|GL_INVALID|CONTEXT_LOST|WebGLProgram: Shader Error|VALIDATE_STATUS/.test(e.text()))r.errors.push(e.text().slice(0,400))})
 await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded',timeout:90000})
 await page.waitForFunction(()=>document.body.dataset.ready==='1'||document.querySelector('#loading')?.textContent.includes('加载失败'),null,{timeout:300000,polling:300})
 const state=()=>page.evaluate(({legacy,slot})=>{
   const c=document.querySelector('#world')
   const a=c?.forgeColdReadOnly?.()
   return {ready:document.body.dataset.ready==='1',width:c.width,height:c.height,quality:document.querySelector('#quality')?.selectedIndex,
      adaptive:document.querySelector('#adaptive')?.checked,guard:a&&{armed:a.armed,active:a.activeForge,buffersEnabled:a.buffersEnabled,cold:a.cold},
      legacyIntact:Object.entries(legacy).every(([k,v])=>localStorage.getItem(k)===v),created:localStorage.getItem(slot)!==null,
      fixture:JSON.parse(c.dataset.m04bSurvey??'null')?.schema}
 },{legacy,slot:'windstars.u01-g-m02-unified-copy-v2.'+$.SLOT})
 r.before=await state();flush()
 assert(r.before.ready&&r.before.fixture==='windstars.m04b.frame.1'&&r.before.guard?.buffersEnabled&&r.before.legacyIntact&&r.before.created)
 assert(r.before.width===960&&r.before.height===540&&r.before.quality===0&&!r.before.adaptive)
 const measure=(name,mode,on=false)=>page.evaluate(request=>new Promise((resolve,reject)=>{
   const c=document.querySelector('#world')
   const timer=setTimeout(()=>reject(Error('frame fixture timeout')),180000)
   c.addEventListener('m04b-result',e=>{clearTimeout(timer);resolve(e.detail)},{once:true})
   c.dispatchEvent(new CustomEvent('m04b-measure',{detail:request}))
 }),{name,mode,on})
 for(const pose of poses){
   const frame=await measure(pose.name,'pair')
   assert.deepEqual(frame.view.eye,pose.eye)
   assert.deepEqual(frame.view.aim,pose.aim)
   assert(Math.abs(frame.view.hour-10.35)<.0001)
   assert(Math.hypot(...frame.view.player.map((x,i)=>x-start.xyz[i]))<.25)
   const {original,enabled}=frame
   assert.deepEqual(original.lights,enabled.lights)
   const delta={calls:enabled.allPass.calls-original.allPass.calls,triangles:enabled.allPass.triangles-original.allPass.triangles}
   assert.equal(delta.calls,enabled.draws.length)
   assert.equal(delta.triangles,enabled.draws.reduce((a,b)=>a+b.triangles,0))
   for(const [tag,record] of [['before',original],['after',enabled]]){
     assert(record.png.startsWith('data:image/png;base64,'))
     const bytes=Buffer.from(record.png.split(',')[1],'base64')
     const name=pose.name+'-'+tag+'.png'
     assert.equal(bytes.readUInt32BE(16),960)
     assert.equal(bytes.readUInt32BE(20),540)
     write(join(out,name),bytes,{flag:'wx',mode:0o600})
     delete record.png
     Object.assign(record,{file:name,bytes:bytes.length,sha256:sha(bytes)})
   }
   r.screenshots.push({...frame,delta});flush()
   const outside=pose.tile==='none'
   assert.equal(original.sha256===enabled.sha256,outside,'unexpected visual coverage at '+pose.name)
   if(outside)assert.equal(delta.calls,0)
   else assert(enabled.draws.some(d=>d.tile==='m04b/'+pose.tile))
   console.log('Raw pair',pose.name,delta)
 }
 for(const [name,mode] of [['fold-detail','steady'],['iron-detail','steady'],['fold-entry','pan'],['outside','steady']]){
   for(const on of [false,true]){
     const trace=await measure(name,mode,on)
     const times=trace.rows.map(row=>row.intervalMs).filter(Number.isFinite).sort((a,b)=>a-b)
     assert(times.length===(mode==='pan'?8:7)&&times.every(ms=>ms>0))
     assert(trace.rows.every(row=>row.allPass.calls>0&&row.prefix.calls===0&&(on||row.onscreen.length===0)))
     if(mode==='pan'&&on){
       const lods=new Set(trace.rows.flatMap(row=>row.onscreen.filter(d=>d.tile==='m04b/mica-brow').map(d=>d.lod)))
       assert(lods.has('near')&&lods.has('far'),'pan did not cross active tile edge')
     }
     if(name==='outside')assert(trace.rows.every(row=>row.onscreen.length===0))
     r.windows.push({name,...trace,medianFrameMs:(times[(times.length-1)>>1]+times[times.length>>1])*.5,maxFrameMs:times.at(-1)})
     flush()
   }
   const [a,b]=r.windows.slice(-2)
   const camera=series=>series.rows.map(({eye,aim})=>[eye,aim])
   assert.deepEqual(camera(a),camera(b))
   assert.deepEqual(a.lights,b.lights)
   console.log('Single-render windows',name,mode,a.rows.length,b.rows.length)
 }
 r.after=await state()
 assert.deepEqual(r.after,r.before)
 assert.equal(r.errors.length,0)
 r.status='PASS_WEBGL_SAME_FRAME'
} finally {
 flush()
 await browser.close()
}
console.log(JSON.stringify({status:r.status,rawPairs:r.screenshots.length,windows:r.windows.length,errors:r.errors}))
