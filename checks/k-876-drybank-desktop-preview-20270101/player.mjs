// Sole full Web smoke. Real release assets, defaults and game controls. No test harness in the game.
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
process.umask(0o077)
const [w,browser]=process.argv.slice(2).map(x=>path.resolve(x))
const h=x=>createHash('sha256').update(x).digest('hex')
const read=x=>fs.readFileSync(path.join(w,x))
const id=JSON.parse(read('overlay.json')),prod=JSON.parse(read('build.json')),source=JSON.parse(read('inputs.json'))
const sum=b=>b==null?null:{bytes:Buffer.byteLength(b),sha256:h(b)}
const dir=path.join(w,'full-touch'),player=path.join(w,'desktop-only')
assert(!fs.existsSync(dir))
for(const [k,v]of Object.entries(id.added))assert.equal(h(fs.readFileSync(path.join(player,k))),v)
assert.equal(h(fs.readFileSync(browser)),source.binary)
assert(!fs.existsSync(path.join(player,'save-qa.mjs')))
const api=await import(pathToFileURL(path.join(player,'desktop.mjs')))
const entry=api.entry
assert.equal(entry,'https://appassets.androidplatform.net/index.html')
assert.equal(api.expected,prod.manifest)
const out=fs.openSync(path.join(w,'player.jsonl'),'wx',0o600)
const start=Date.now(),log=(tag,r={})=>{const event={tag,ms:Date.now()-start,...r};fs.writeSync(out,JSON.stringify(event)+'\n');if(tag!=='ui')console.log(tag,r.label||'',event.ms)}
const safe=s=>String(s).split('\n')[0].replace(/(?:[/](?:home|tmp|workspace)[/]|https?:|file:)\S+|WindStars-(?:previous|save)-[0-9a-f]{32}\.json/g,'[private]').slice(0,135)
const root='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
const keys={main:root+'windstars.save.2',mirror:root+'wind-stars-v1',backup:root+'windstars.backup.import'}
const file=f=>{
 const bytes=fs.readFileSync(f),e=JSON.parse(bytes)
 assert(e.kind==='windstars-save'&&h(e.payload)===e.sha256)
 const m=JSON.parse(e.payload)
 assert(m.saveSchemaVersion===2&&m.worldId==='windstars'&&m.prefs.quality===2&&!m.prefs.adaptive)
 return {file:sum(bytes),body:sum(e.payload),shake:m.prefs.shake,stars:m.stars.length,unlocked:m.unlocked.length}
}
const area=path.join(dir,'Downloads','WindStars','Desktop-DryBank-P1')
const files=()=>fs.readdirSync(area)
const pick=type=>{
 const found=files().filter(x=>new RegExp('^WindStars-'+type+'-[0-9a-f]{32}\\.json$').test(x))
 assert.equal(found.length,1);return path.join(area,found[0])
}
const yes='#previewPack [data-action="confirm"]'
let app,page,ctx,panel=0,sourceFile,previousFile,nav=0,lastStep=''
function observe(){
 const tick=()=>document.querySelector('#world').__p0SealedRead().steps
 for(const kind of ['pointerdown','pointerup','pointercancel','change','click'])document.addEventListener(kind,e=>{
  const el=e.target.closest('button,summary,input')||e.target
  console.log('WSreceipt '+JSON.stringify({kind,key:el.dataset.action||el.id||el.tagName,trusted:e.isTrusted,type:e.pointerType,n:tick(),active:navigator.userActivation.isActive}))
 },{capture:true,passive:true})
 const gl=document.querySelector('#world').getContext('webgl2')
 const ext=gl?.getExtension('WEBGL_debug_renderer_info')
 return {renderer:gl&&gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),size:[gl?.drawingBufferWidth,gl?.drawingBufferHeight],ready:document.body.dataset.ready,touch:matchMedia('(pointer:coarse)').matches,
  loaded:document.querySelector('script[type=module][src]')?.getAttribute('src')}
}
const ready=async()=>{
 panel++
 assert.equal(page.url(),entry)
 const r=await page.evaluate(observe)
 log('document',{panel,...r})
 assert(r.loaded==='./'+prod.index&&r.ready==='1'&&r.renderer&&r.size.every(n=>n>0)&&r.touch)
 await page.waitForFunction(()=>{
  const c=document.querySelector('#world'),v=c.c03ReadOnly
  return c.__p0SealedRead().steps>=18&&v.grounded&&v.anim==='idle'&&!v.busy&&!document.querySelector('dialog').open
 },null,{timeout:135000})
}
const state=async label=>{
 const {slot,names,...r}=await page.evaluate(keys=>{
  const $=s=>document.querySelector(s)
  const c=$('#world'),a=c.__p0SealedRead(),g=c.__p0Guard53(),s=c.__p0SolverRead(),y=JSON.parse(c.dataset.m02UnifiedYard),b=y.receiver,q=$('#previewPack [data-action="confirm"]')
  return {n:a.steps,p:c.c03ReadOnly.p,ground:c.c03ReadOnly.grounded,cap:c.dataset.m02AvatarCollider==='true',phase:c.dataset.m02RidePhase,
   quality:$('#quality').selectedIndex,adaptive:$('#adaptive').checked,shake:$('#shake').checked,stars:Number($('#count').textContent),position:$('#name').textContent,
   guards:[a.buffers.length===2&&a.buffers.every(Boolean),b.closed,b.bufferEnabled,b.bufferSolid,!b.authority,!y.routeGrant,!b.donorMounted,!a.fallback&&!g.fallbacks],
   solver:[s.steps,s.restored,s.bypass],modal:$('dialog').open,status:$('#packStatus').textContent.trim(),preview:$('#previewPack p')?.textContent||'',
   confirm:q?.innerText||'',shown:!!q?.checkVisibility({opacityProperty:true,visibilityProperty:true})&&q.getClientRects().length>0,
   enabled:!$('#importSave').disabled,selected:$('#saveFile').files.length,
   names:Object.keys(localStorage).sort(),slot:Object.fromEntries(Object.entries(keys).map(([k,v])=>[k,localStorage.getItem(v)]))}
 },keys)
 const allowed=Object.values(keys).filter(k=>k!==keys.backup||slot.backup)
 assert.deepEqual(names,allowed.sort())
 const m=JSON.parse(slot.main)
 const data={main:sum(slot.main),mirror:sum(slot.mirror),backup:sum(slot.backup),shake:m.prefs.shake,oldShake:slot.backup?JSON.parse(slot.backup).prefs.shake:null}
 log('state',{label,panel,...r,...data})
 assert(r.quality===2&&!r.adaptive&&r.ground&&r.cap&&r.phase==='walk'&&r.guards.every(Boolean))
 assert(r.solver[0]===r.n&&r.solver[1]===r.n&&r.solver[2]===0)
 assert(!r.stars&&m.unlocked.length===1&&!m.stars.length&&data.mirror.sha256===h(JSON.stringify({open:[0],found:[]})))
 return {...r,...{stored:data}}
}
const tap=async selector=>{
 lastStep=selector
 const el=page.locator(selector)
 await el.waitFor({state:'visible'})
 const hit=()=>el.evaluate(n=>{
  const r=n.getBoundingClientRect()
  for(const fy of [.5,.3,.75,.15,.9])for(const fx of [.5,.32,.7]){
   const x=Math.round(r.x+fx*r.width),y=Math.round(r.y+fy*r.height)
   if(n.contains(document.elementFromPoint(x,y)))return {x,y,enabled:!n.disabled,text:n.innerText.trim().slice(0,65)}
  }
 })
 let target=await hit()
 if(!target){await el.scrollIntoViewIfNeeded();target=await hit()}
 assert(target?.enabled,'unavailable '+selector)
 log('tap',{selector,...target})
 await page.touchscreen.tap(target.x,target.y)
}
const gear=async()=>{
 await tap('#settings')
 await page.locator('dialog[open] #content > summary').waitFor({state:'visible'})
 await tap('#content > summary')
 await page.locator('#content[open] #exportSave').waitFor({state:'visible'})
}
const choose=async(f,label)=>{
 const pending=page.waitForEvent('filechooser')
 await tap('#importSave')
 const chooser=await pending;assert(!chooser.isMultiple())
 log('choose',{label,file:sum(fs.readFileSync(f))})
 await chooser.setFiles(f)
}
const status=async text=>{
 await page.waitForFunction(s=>document.querySelector('#packStatus').textContent.includes(s),text,{timeout:90000,polling:350})
 const q=await page.locator('#packStatus').innerText()
 log('feedback',{q})
 return q
}

const run=async()=>{
 const test={directory:dir,browser,viewport:{width:800,height:400},touch:true,args:[
 '--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run']}
 log('launch',{launcher:id.added['desktop.mjs'],web:api.expected,binary:source.binary,driver:h(fs.readFileSync(new URL(import.meta.url)))})
 lastStep='boot'
 app=await api.openWorld({high:true,test})
 ctx=app.ctx;page=app.page
 log('opened',{fresh:app.fresh,version:ctx.browser().version(),count:app.seen.size,errors:app.errors.map(safe)})
 assert(app.fresh&&page.url()===entry&&app.seen.has(prod.index)&&!app.seen.has(prod.oldIndex))
 page.setDefaultTimeout(130000)
 page.on('console',e=>{if(e.text().startsWith('WSreceipt '))log('ui',{panel,...JSON.parse(e.text().slice(10))})})
 page.on('download',d=>log('download',{valid:d.url().startsWith('blob:'+new URL(entry).origin+'/')&&/^WindStars-(save|previous)-[0-9a-f]{32}\.json$/.test(d.suggestedFilename())}))
 page.on('framenavigated',f=>{if(f===page.mainFrame())log('navigation',{nav:++nav,valid:f.url()===entry})})
 page.on('request',r=>{
  const v=r.headers()['x-windstars-save']
  if(v)log('ticket',{kind:v==='WindStars-save.json'?'save':v==='WindStars-previous.json'?'previous':'receipt',valid:r.method()==='GET'&&r.postDataBuffer()===null&&r.url()===new URL('/__windstars_installed_build.json',entry).href})
  if(new URL(r.url()).origin!==new URL(entry).origin||r.method()!=='GET')log('unexpected')
 })
 const cdp=await ctx.newCDPSession(page)
 await cdp.send('DOMStorage.enable')
 for(const k of ['domStorageItemUpdated','domStorageItemAdded','domStorageItemRemoved','domStorageItemsCleared']){
  cdp.on('DOMStorage.'+k,z=>{
   if(!z.storageId.isLocalStorage)return
   const role=Object.keys(keys).find(n=>keys[n]===z.key)
   log('write',{role:role??'unexpected',change:k,...(role?{before:sum(z.oldValue),after:sum(z.newValue)}:{})})
  })
 }
 await ready()
 const spawn=await state('natural')
 assert(!spawn.modal&&!spawn.stored.backup&&!fs.existsSync(area))
 await gear()
 await tap('#exportSave')
 await status('存档已保存')
 const from=pick('save')
 sourceFile=file(from);log('export',sourceFile)
 const initial=await state('saved')
 assert(files().length===1&&initial.shake===sourceFile.shake)
 assert.deepEqual(initial.stored.main,sourceFile.body)
 // Distinguish source and pending local settings without editing a file or a key.
 await tap('#shake')
 await page.waitForFunction(value=>document.querySelector('#shake').checked!==value,initial.shake)
 const toggled=await state('toggled')
 assert(initial.shake!==toggled.shake)
 assert.deepEqual(toggled.stored,initial.stored)
 const beforeConfirm=r=>{
  assert(r.shake!==initial.shake&&r.enabled&&!r.selected&&r.modal)
  assert.deepEqual(r.stored,initial.stored)
 }
 const broken=path.join(dir,'invalid-no-payload.json')
 fs.writeFileSync(broken,'{"kind":"windstars-save"}',{flag:'wx',mode:0o600})
 await choose(broken,'invalid');await status('存档校验失败')
 const invalid=await state('invalid');beforeConfirm(invalid)
 assert(!invalid.preview&&!invalid.shown&&!invalid.confirm&&invalid.status==='操作未完成 · Error: 存档校验失败')
 const preview=async label=>{
  await choose(from,label)
  await page.locator(yes).waitFor({state:'visible'})
  const r=await state(label);beforeConfirm(r)
  assert(r.shown&&r.status===''&&r.preview==='导入存档 · 1 个观景点 / 0 枚星光。当前进度将先备份。'&&r.confirm==='恢复并重启')
  assert.deepEqual(file(from),sourceFile)
 }
 await preview('valid-after-error')
 await tap('#previewPack [data-action="cancel"]');await status('未变更')
 const no=await state('cancelled');beforeConfirm(no)
 assert(!no.preview&&!no.confirm&&!no.shown&&no.status==='未变更')
 await preview('valid-after-cancel')
 log('guards-passed')
 const reloaded=page.waitForEvent('domcontentloaded',{timeout:210000})
 await tap(yes)
 await reloaded
 assert.equal(nav,1)
 await page.waitForFunction(()=>document.body?.dataset.ready==='1'||document.querySelector('#loading')?.textContent?.includes('失败'),null,{timeout:265000})
 assert.equal(await page.locator('#loading').count(),0)
 await ready()
 const restored=await state('restored')
 assert(!restored.modal&&!restored.shown&&restored.stored.backup)
 assert.equal(restored.shake,initial.shake)
 assert.equal(restored.stored.shake,sourceFile.shake)
 assert.equal(restored.stored.oldShake,toggled.shake)
 assert.deepEqual(restored.stored.mirror,initial.stored.mirror)
 const displacement=Math.hypot(...restored.p.map((v,i)=>v-initial.p[i]))
 assert(displacement<.25)
 log('restored',{displacement})
 await gear()
 await tap('#exportPrevious')
 await status('存档已保存')
 previousFile=file(pick('previous'));log('backup',previousFile)
 assert.deepEqual(previousFile.body,restored.stored.backup)
 assert(previousFile.shake!==sourceFile.shake&&previousFile.unlocked===1&&previousFile.stars===0)
 assert.deepEqual(file(from),sourceFile)
 assert(files().length===2&&nav===1)
 log('passed')
}
try{await run()}
catch(e){log('hold',{lastStep,reason:safe(e?.message||e),at:String(e.stack||'').match(/player\.mjs:\d+:\d+/)?.[0]});process.exitCode=1}
finally{
 if(ctx){
  await ctx.close()
  const closed=page.isClosed(),disconnected=!ctx.browser()?.isConnected()
  log('closed',{closed,disconnected,files:app.seen.size,errors:app.errors.map(safe)})
  assert(closed&&disconnected&&!app.errors.length)
 }
 if(sourceFile){assert.deepEqual(file(pick('save')),sourceFile);if(previousFile)assert.deepEqual(file(pick('previous')),previousFile);log('on-disk',{source:true,previous:!!previousFile})}
 fs.closeSync(out)
}
