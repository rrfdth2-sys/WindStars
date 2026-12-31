// One original local Seat high-quality session. Only the diagnostic renderer hook is added.
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
import {install} from './probe.mjs'
import {treeGate} from '../p0-near-tree-870-20261231/gate.mjs'
const [dir,browser,app]=process.argv.slice(2).map(v=>resolve(v))
const launcher=pathToFileURL(join(app,'play.mjs'))
const {openWorld,entry,expected,validate}=await import(launcher)
assert.equal(expected,'029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917')
assert.equal(validate().length,101)
const {chromium}=createRequire(launcher)('./runtime/index.js')
const orig=chromium.launchPersistentContext
const stats={web:expected,complete:false,events:[],captures:[],errors:[]}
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
try{
 const content='('+install.toString()+')('+treeGate.toString()+')'
 chromium.launchPersistentContext=async function(...args){
  const c=await orig.apply(this,args);ctx=c
  await c.addInitScript({content})
  return c
 }
 record('start')
 const x=await openWorld({high:true,test:{directory:dir,browser,touch:true,viewport:{width:800,height:400},
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking','--disable-dev-shm-usage','--disable-audio-output','--no-first-run']}})
 chromium.launchPersistentContext=orig
 page=x.page;stats.errors=x.errors;stats.fresh=x.fresh;stats.version=ctx.browser()?.version()
 assert(x.fresh&&page.url()===entry&&ctx.pages().length===1&&!x.errors.length)
 page.setDefaultTimeout(68000)
 page.on('console',m=>{if(m.text().startsWith('NEAR'))console.log(m.text(),Date.now()-start)})
 stats.documents=await page.evaluate(()=>performance.getEntriesByType('navigation').length)
 assert.equal(stats.documents,1)
 record('open',{loaded:x.seen.size})
 await settled('meadow')
 await page.waitForFunction(()=>window.__nearTreeProbe?.ready(),null,{timeout:36000})
 stats.init=await page.evaluate(()=>window.__nearTreeProbe.start())
 record('armed',{known:stats.init.known})
 for(const [zone,layer]of [['meadow','L0'],['crystal','L-1'],['shore','L-2']]){
  const row={zone};stats.captures.push(row)
  if(layer!=='L0'){
   await page.evaluate(()=>window.__nearTreeProbe.moving(true))
   await travel(layer,zone)
   await settled(zone)
   row.transit=await page.evaluate(()=>window.__nearTreeProbe.moving(false))
  }
  record(zone)
  row.pixels=await page.evaluate(()=>window.__nearTreeProbe.run('pixels'))
  const d=row.pixels.records
  row.identical=d.every(v=>['main','mirror','shadow','grade'].every(k=>!v[k]||(
    v[k].diff===0&&v[k].varied>0&&d.find(q=>q.label==='A1'&&q.phase===v.phase)[k].sha256===v[k].sha256)))
  record(zone+'-read',{same:row.identical})
  assert.equal(x.errors.length,0)
  // Even a pixel difference must be recorded. Timings here do not qualify a failing candidate.
  row.timing=await page.evaluate(()=>window.__nearTreeProbe.run('time'))
  record(zone+'-time',{count:row.timing.rows.length})
 }
 stats.close=await page.evaluate(()=>window.__nearTreeProbe.close())
 assert(stats.close.inputs.every(x=>x[1]))
 assert(stats.close.restored)
 stats.complete=x.errors.length===0&&ctx.pages().length===1&&page.url()===entry
 record('closed')
}catch(e){
 stats.problem=String(e.message||e).split('\n')[0].replace(/(?:https?:|file:|\/[^ ]+\/)[^ ]+/g,'(local)').slice(0,120)
 record('failure');console.error(e);process.exitCode=1
}finally{
 chromium.launchPersistentContext=orig
 await ctx?.close().catch(()=>{})
 save()
}
