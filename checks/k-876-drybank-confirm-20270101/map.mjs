// Cold reopen only. Same isolated DryBank profile and files, no additional travel.
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
process.umask(0o077)
const [work,browser]=process.argv.slice(2).map(f=>path.resolve(f))
const sha=b=>createHash('sha256').update(b).digest('hex')
const bytes=n=>fs.readFileSync(path.join(work,n))
const previous=bytes('transfer.jsonl'),rows=previous.toString('utf8').trimEnd().split('\n').map(n=>JSON.parse(n))
const first=rows.find(r=>r.tag==='store'&&r.label==='quay-earned')
assert(first&&first.main.visits===1&&first.main.unlocked===2&&first.stars===1&&first.outside===1&&!first.pre2)
const last=rows.at(-1)
assert(last.tag==='complete'&&rows.at(-2).tag==='closed'&&rows.at(-2).closed&&rows.at(-2).disconnected)
assert(rows.filter(r=>r.tag==='optional-hold').every(r=>r.location==='transfer.mjs:44:2'))
const own=JSON.parse(bytes('identity.json'))
assert.equal(sha(fs.readFileSync(browser)),own.binary)
assert.equal(sha(bytes('DryBank/save-qa.mjs')),own.builds.DryBank.launcher)
const guide='windstars.u01-g-copy-v2.wayfinding.1'
const js=fs.readdirSync(path.join(work,'DryBank/web/assets')).filter(n=>n.endsWith('.js')).map(n=>bytes('DryBank/web/assets/'+n)).filter(b=>b.includes(guide))
assert(js.length===1&&js[0].includes('JSON.stringify({target:this.target?.id??null,signs:this.signs})'))
const prefix='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
const roles={main:prefix+'windstars.save.2',mirror:prefix+'wind-stars-v1',backup:prefix+'windstars.backup.import'}
const start=Date.now(),stream=fs.openSync(path.join(work,'map.jsonl'),'wx',0o600)
const log=(tag,row)=>{fs.writeSync(stream,JSON.stringify({tag,ms:Date.now()-start,...row})+'\n');console.log(tag,JSON.stringify(row).slice(0,110))}
const clean=e=>String(e?.message||e).split('\n')[0].replace(/(?:file:|https?:|[/]workspace[/]|[/]home[/]|[/]tmp[/])\S+/g,'[local]').slice(0,135)
let run
try{
 const from=path.join(work,'DryBank','save-qa.mjs')
 const api=await import(pathToFileURL(from))
 assert.equal(api.expected,own.builds.DryBank.web)
 const directory=path.join(work,'empty-DryBank')
 assert(fs.existsSync(path.join(directory,'Profile','Default')))
 log('start',{prior:sha(previous),driver:sha(fs.readFileSync(new URL(import.meta.url))),web:api.expected,asset:sha(js[0]),guideKey:sha(guide)})
 run=await api.openWorld({high:true,test:{directory,browser,viewport:{width:800,height:400},touch:true,args:[
  '--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
  '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run']}})
 const {ctx,page}=run
 assert(!run.fresh&&page.url()===api.entry)
 log('boot',{fresh:run.fresh,version:ctx.browser().version(),files:run.seen.size})
 page.setDefaultTimeout(125000)
 page.on('console',m=>{
  if(m.text().startsWith('WScheck '))log('ui',JSON.parse(m.text().slice(8)))
 })
 const summary=s=>({bytes:Buffer.byteLength(s),sha256:sha(s)})
 await page.waitForFunction(()=>{
  const c=document.querySelector('#world'),v=c.c03ReadOnly
  return c.__p0SealedRead().steps>=18&&v.grounded&&v.anim==='idle'&&!v.busy
 })
 const r=await page.evaluate(roles=>{
  const $=s=>document.querySelector(s),c=$('#world'),a=c.__p0SealedRead(),g=c.__p0Guard53(),s=c.__p0SolverRead(),y=JSON.parse(c.dataset.m02UnifiedYard),b=y.receiver
  const gl=c.getContext('webgl2')
  for(const k of ['pointerdown','pointerup','click']){
   document.addEventListener(k,e=>console.log('WScheck '+JSON.stringify({kind:k,trusted:e.isTrusted,key:e.target.closest?.('button')?.id,type:e.pointerType,n:c.__p0SealedRead().steps})),{passive:true,capture:true})
  }
  const keys=Object.keys(localStorage)
  return {keys,pairs:Object.fromEntries(Object.entries(roles).map(([k,v])=>[k,localStorage.getItem(v)])),visible:{
   p:c.c03ReadOnly.p,n:a.steps,ground:c.c03ReadOnly.grounded,cap:c.dataset.m02AvatarCollider==='true',walk:c.dataset.m02RidePhase==='walk',
   high:$('#quality').selectedIndex===2&&!$('#adaptive').checked,gl:!!gl&&!gl.isContextLost(),screen:[c.width,c.height],
   name:$('#name').textContent,tip:$('#route').textContent,stars:Number($('#count').textContent),wings:$('#wings').style.width,
   guards:[a.buffers.length===2&&a.buffers.every(Boolean),b.closed,b.bufferEnabled,b.bufferSolid,!b.authority,!y.routeGrant,!b.donorMounted,!a.fallback&&!g.fallbacks],solver:[s.steps,s.restored,s.bypass]}}
 },roles)
 const keys=r.keys.map(sha).sort(),allowed=[...Object.values(roles),guide].map(sha).sort()
 log('keyHashes',{keys,allowed,guideNameOnly:true})
 assert.deepEqual(keys,allowed)
 const m=JSON.parse(r.pairs.main),fields=Object.fromEntries(Object.entries(m).map(([k,v])=>[k,sha(JSON.stringify(v))]))
 const changed=Object.keys(fields).filter(k=>fields[k]!==first.main.fields[k])
 const shift=Math.hypot(...first.p.map((v,i)=>v-r.visible.p[i]))
 log('quay',{...r.visible,shift,changed,main:summary(r.pairs.main),fields,mirror:summary(r.pairs.mirror),backup:summary(r.pairs.backup),counts:[m.stars.length,m.unlocked.length,m.visits.length,m.quests.length,m.items.length]})
 assert.deepEqual(m.visits,['windstars.base.trail.quay'])
 assert.deepEqual(m.unlocked,['windstars.base.site.meadow','windstars.base.site.quay'])
 assert.deepEqual(m.stars,['windstars.base.star.001'])
 assert.equal(m.position.region,'windstars.base.site.quay')
 assert.deepEqual(summary(r.pairs.mirror),first.mirror)
 assert.equal(sha(r.pairs.backup),first.backup.sha256)
 assert(r.visible.stars===1&&r.visible.high&&r.visible.gl&&r.visible.ground&&r.visible.cap&&r.visible.walk&&r.visible.guards.every(Boolean))
 assert(shift<.28&&changed.every(k=>['position','clock'].includes(k)))
 await page.locator('#map').tap()
 await page.locator('#wayFast[aria-pressed="true"]').waitFor({state:'visible'})
 const card=page.locator('#trailCard')
 await card.scrollIntoViewIfNeeded()
 const info=await card.evaluate(el=>{
  const r=el.getBoundingClientRect()
  return {text:el.innerText,visible:el.checkVisibility({visibilityProperty:true,opacityProperty:true}),viewport:r.bottom>0&&r.top<innerHeight&&r.left<innerWidth&&r.right>0}
 })
 log('map',info)
 assert(info.text.includes('1 / 7')&&info.text.includes('银月门')&&info.visible&&info.viewport)
 log('confirmed',{sameTestProfile:true})
}catch(e){log('hold',{why:clean(e),line:String(e.stack||'').match(/map\.mjs:\d+:\d+/)?.[0]});process.exitCode=1}
finally{
 if(run){await run.ctx.close();log('closed',{closed:run.page.isClosed(),disconnected:!run.ctx.browser()?.isConnected(),errors:run.errors.map(clean),files:run.seen.size})}
 fs.closeSync(stream)
}
