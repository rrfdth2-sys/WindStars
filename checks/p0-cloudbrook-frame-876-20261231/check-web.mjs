// One local original appassets origin, fresh profile. No game writes, clock patches or save fixture.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
const [dir,browser,app]=process.argv.slice(2).map(v=>resolve(v))
const {openWorld,entry,expected,validate}=await import(pathToFileURL(join(app,'trace.mjs')))
assert.equal(validate().length,101)
const sum=b=>createHash('sha256').update(b).digest('hex')
const viewport={width:800,height:450}
const test={browser,directory:dir,viewport,args:['--disable-background-networking','--disable-background-timer-throttling',
 '--disable-renderer-backgrounding','--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
const stats={scope:'Cloud Linux Chromium, software WebGL only. No hardware or phone data.',expected,viewport,complete:false,events:[],captures:[],problems:[]}
const save=()=>fs.writeFileSync(join(dir,'readout.json'),JSON.stringify(stats,null,1)+'\n')
const start=Date.now()
function record(k,data={}){const e={k,ms:Date.now()-start,...data};stats.events.push(e);save();console.log(k,e.ms)}
let page,ctx,x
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
 await page.mouse.click(v.x,v.y)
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

const raw='#ws-full-perf-raw'
const observed=()=>page.evaluate(()=>{
 const f=document.getElementById('world'),s=f.__p0SealedRead()
 return {active:s.active,steps:s.steps,quality:document.querySelector('#quality').selectedIndex,
  adaptive:document.querySelector('#adaptive').checked,running:!!globalThis.__wsF?.running,
  pending:document.querySelector('#ws-frame-land').textContent,
  raw:document.querySelector('#ws-full-perf-raw').value.length,
  guard:!!s.fallback,buffers:s.buffers,ready:document.body.dataset.ready}
})
async function done(reason){
 await page.waitForFunction(([q,reason])=>{
  const raw=document.querySelector(q).value
  return raw&&JSON.parse(raw).reason===reason
 },[raw,reason],{polling:260,timeout:72000})
 const r=await page.locator(raw).inputValue()
 const j=JSON.parse(r)
 const origin=await page.evaluate(()=>document.getElementById('world').__p0Frames55(0))
 const aligned=j.frames.filter(f=>f.phase==='game').map(f=>{
  const hit=origin.find(s=>s.ownerSteps===f.ownerSteps&&s.draw===f.draws&&s.tri===f.triangles&&s.steps===f.steps&&s.reads===f.queryCount)
  return hit&&hit.fixed===f.fixed&&hit.colliders===f.colliders&&hit.active===f.active&&hit.solverCalls===f.solverCalls&&Math.abs(hit.solver-f.solverMs)<.002&&Math.abs(hit.render-f.renderMs)<.002?hit.serial:null
 })
 fs.writeFileSync(join(dir,reason+'.json'),r,{flag:'wx'})
 const z={reason,bytes:Buffer.byteLength(r),sha256:sum(r),status:j.status,elapsedMs:j.elapsedMs,stats:j.stats,support:j.support,
  aligned,rawShown:false,untrustedBlocked:false,downloadMatched:false,received:false,post:await observed()}
 stats.captures.push(z);record('sample '+reason,{n:j.frames.length})
 await page.locator('#ws-perf-export').evaluate(el=>{el.click()})
 const files=()=>fs.existsSync(join(dir,'exports'))?fs.readdirSync(join(dir,'exports')):[]
 z.untrustedBlocked=!files().some(k=>k.includes(j.id))
 await tap('#ws-frame-show')
 z.rawShown=await page.locator(raw).isVisible()&&await page.locator(raw).inputValue()===r
 await tap('#ws-perf-export')
 await page.waitForFunction(()=>/已写入|保存失败|未能导出/.test(document.querySelector('#ws-perf-hint').textContent),null,{timeout:38000,polling:300})
 z.received=(await page.locator('#ws-perf-hint').textContent()).includes('已写入')
 z.downloadMatched=files().some(k=>k.includes(j.id)&&fs.readFileSync(join(dir,'exports',k),'utf8')===r)
 record('export '+reason,{matched:z.downloadMatched,received:z.received})
 await tap('#ws-perf-hide')
 return j
}
try{
 record('launch')
 x=await openWorld({high:true,test});({page,ctx}=x)
 page.setDefaultTimeout(48000)
 assert(page.url()===entry&&x.fresh)
 const idle=await observed()
 assert(idle.ready==='1'&&idle.quality===2&&!idle.adaptive&&!idle.running&&!idle.raw)
 record('idle',idle)
 await page.locator('#ws-full-perf-run').evaluate(el=>{el.click()})
 stats.untrustedStartBlocked=!(await observed()).running
 await tap('#ws-full-perf-run')
 await page.keyboard.down('w')
 record('KeyW pressed')
 await page.waitForFunction(()=>!globalThis.__wsF.running||globalThis.__wsF.row?.i>1||document.getElementById('world').__p0SealedRead().steps>=36,null,{polling:350,timeout:43000})
 await page.keyboard.up('w')
 record('KeyW released')
 const one=await done('manual')
 await tap('#ws-frame-gpu')
 await tap('#ws-frame-land')
 record('armed',await observed())
 await travel('L-1','crystal')
 record('destination')
 const two=await done('travel')
 stats.problems=x.errors.map(e=>e.slice(0,72))
 stats.inputSeen=one.frames.some(f=>f.input.includes('keyboard'))
 stats.landingSeen=two.jumps.length>0&&two.frames.some(f=>f.afterTravel===0&&f.layer==='L-1')
 stats.files=x.seen.size
 assert(stats.inputSeen&&stats.landingSeen&&stats.untrustedStartBlocked)
 assert(!x.errors.length&&ctx.pages().length===1&&page.url()===entry)
 for(const c of stats.captures)assert(c.status==='complete'&&c.aligned.length>0&&c.aligned.every(Boolean)&&c.rawShown&&c.untrustedBlocked&&c.downloadMatched&&c.received)
 stats.complete=true;record('finished')
}catch(e){
 stats.problem=String(e.message||e).split('\n')[0].replace(/(?:https?:|file:|\/[^ ]+\/)[^ ]+/g,'(local)').slice(0,100)
 record('failure');console.error(e);process.exitCode=1
}finally{await ctx?.close().catch(()=>{});save()}
