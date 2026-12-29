// Passive driver for the actual "node play.mjs --high" CLI, using a private Linux HOME.
// Leave test=null. No app hooks, page writes, file mocks, port or download.saveAs().
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,existsSync,readdirSync,renameSync,lstatSync} from 'node:fs'
import {join,resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {homedir} from 'node:os'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {setTimeout as poll} from 'node:timers/promises'
process.umask(0o077)
const {WS_DATA:dir,WS_MODE:mode,WS_BROWSER:browser,WS_SOURCE:base}=process.env
const here=dirname(fileURLToPath(import.meta.url)),root=process.cwd(),boot=join(root,'play.mjs'),entry='https://appassets.androidplatform.net/index.html'
const sha=b=>createHash('sha256').update(b).digest('hex')
const build=JSON.parse(read(join(here,'build.json'))),fixtures=JSON.parse(read(join(here,'inputs-summary.json')))
assert.equal(sha(read(boot)),build.launcher)
assert.equal(build.launcher,'80bcf02b9efc87f0c4df355cbf7ce5002bdaf1606642bf27347db712ce0dbacf')
assert.equal(build.manifest,'41bd43c07a33c6ba583bd92fac18774ae8a87337bee21f25aa0d3a4fef0cdd16')
assert.equal(sha(read(join(root,'Play-High.cmd'))),build.cmd)
assert.equal(sha(read(browser)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
assert.equal(sha(read(join(base,'src/core/save.ts'))),'f4d499313a275ac851865afacda5a8de9ecf3c6b2a7dbd5d23c464c7a227d371')
assert.deepEqual(process.argv.slice(1),[boot,'--high'])
assert(['A','B','restart'].includes(mode))
const group=mode==='A'?'A':'B'
const home=join(dir,'home-'+group),downloads=join(home,'Downloads','WindStars')
assert.equal(homedir(),home)
const profile=join(home,'.local','share','WindStars',build.profile,'Profile')
const fresh=!existsSync(join(profile,'Default'))
assert.equal(fresh,mode!=='restart')
const require=createRequire(join(base,'package.json'))
const bytes=require('esbuild').buildSync({entryPoints:[join(base,'src/core/save.ts')],platform:'node',format:'esm',bundle:true,write:false,logLevel:'silent'}).outputFiles[0].contents
const {decodeSave}=await import('data:text/javascript;base64,'+Buffer.from(bytes).toString('base64'))
const {chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext
const viewport={width:872,height:520},timeout=210000
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
const prefix='windstars.u01-g-m02-unified-copy-v2.'
const keys={slot:prefix+'windstars.save.2',backup:prefix+'windstars.backup.import',mirror:prefix+'wind-stars-v1',
 old:['windstars.save.2','wind-stars-v1','windstars.backup.pre2','windstars.backup.import','windstars.u01-g-copy-v2.windstars.save.2','windstars.u01-g-ridge-link-copy-v2.windstars.save.2','wind-stars:quest:1:cloud-harbor:dawn','wind-stars:quest:1:cloud-harbor:dusk',prefix+'windstars.backup.pre2']}
const log=join(dir,mode+'.json')
assert(!existsSync(log))
const report={mode,profile:group,fresh,manifest:build.manifest,launcher:build.launcher,driver:sha(read(fileURLToPath(import.meta.url))),
 entry,cli:'node play.mjs --high',testArgument:false,viewport,androidBridgeInjected:false,storageWritesByDriver:0,
 events:[],menus:[],boot:[],nav:[],requests:[],responses:[],exports:[],imports:[],storage:[],world:[],actions:[],status:'HOLD',errors:[],crashes:0,downloads:[],photos:[]}
let doc=0,curr='',page,ctx,done=false
const store=()=>{write(log+'.tmp',JSON.stringify(report,null,1)+'\n');renameSync(log+'.tmp',log)}
const step=label=>{curr=label;report.actions.push({doc,label});store();console.log('STEP',mode,doc,label)}
const known=s=>s==='WindStars-save.json'?'ask-current':s==='WindStars-previous.json'?'ask-previous':/^WindStars-(save|previous)-[0-9a-f]{32}\.json$/.test(s||'')?'ticket':['written','busy','unavailable'].includes(s)?s:'other'
const stamp=s=>s===null?null:sha(s)
const missing=a=>a.length===keys.old.length&&a.every(v=>v===null)
const until=async(fn,ms=90000)=>{const start=Date.now();while(!fn()){if(Date.now()-start>ms)throw Error('timeout '+curr);await poll(100)}}
const at=s=>page.locator(s)
const click=async s=>{const t=at(s);await t.waitFor({state:'visible',timeout});await t.click({timeout})}
const fileTag=p=>sha(p.split('/').at(-1))
const capture=async name=>{
 const b=await page.screenshot({type:'png',timeout:180000})
 write(join(dir,mode+'-'+name+'.private.png'),b,{flag:'wx'})
 report.photos.push({doc,name,sha256:sha(b)});store()
}
function compact(d){
 if(!d)return null
 const fields=['unlocked','stars','quests','visits','items','enabled']
 return {schema:d.saveSchemaVersion,fieldHash:Object.fromEntries(fields.map(k=>[k,sha(JSON.stringify(d[k]))])),
 count:fields.map(k=>d[k].length),prefs:sha(JSON.stringify(d.prefs)),clock:sha(JSON.stringify(d.clock)),
 quality:d.prefs.quality,shake:d.prefs.shake,adaptive:d.prefs.adaptive,volume:d.prefs.volume,
 region:d.position?.region,layer:d.position?.layer,xyz:d.position?.xyz,yaw:d.position?.yaw}
}
const rawSlots=()=>page.evaluate(({slot,backup,old,mirror})=>({
 a:localStorage.getItem(slot),b:localStorage.getItem(backup),m:localStorage.getItem(mirror),old:old.map(k=>localStorage.getItem(k))
}),keys)
async function snap(label){
 const q=await rawSlots()
 assert(q.a&&missing(q.old))
 const d=JSON.parse(q.a),s={label,doc,current:stamp(q.a),backup:stamp(q.b),compat:stamp(q.m),old:q.old.map(stamp),data:compact(d)}
 report.storage.push(s);store()
 return s
}
const unchanged=(a,b)=>{for(const k of ['current','backup','compat','old'])assert.deepEqual(a[k],b[k],k)}
const compare=(a,b)=>{
 for(const k of ['schema','prefs','clock','region','layer','yaw','fieldHash','count'])assert.deepEqual(a[k],b[k],k)
 const delta=Math.hypot(...a.xyz.map((v,i)=>v-b.xyz[i]))
 assert(delta<=.25,'position drift')
 return delta
}
async function world(label){
 await page.waitForFunction(()=>document.body?.dataset.ready==='1'&&document.querySelector('#world')?.c03ReadOnly?.grounded&&
   document.querySelector('#quality')?.selectedIndex===2&&!document.querySelector('dialog')?.open&&
   document.querySelector('#world').__p0SealedRead().steps>=18&&
   Number.parseInt(document.querySelector('#count').textContent)===JSON.parse(localStorage.getItem('windstars.u01-g-m02-unified-copy-v2.windstars.save.2')||'{}').stars?.length,null,{timeout:780000})
 await until(()=>report.boot.length===doc)
 const state=await page.evaluate(()=>{
  const q=id=>document.getElementById(id),c=q('world'),h=c.c03ReadOnly,m=c.__p0SolverRead(),a=c.__p0SealedRead(),g=c.__p0Guard53()
  const yard=JSON.parse(c.dataset.m02UnifiedYard||'null'),r=yard?.receiver
  return {title:q('name').textContent,stars:q('count').textContent.trim(),quality:q('quality').selectedIndex,volume:+q('volume').value,adaptive:q('adaptive').checked,
   shake:q('shake').checked,world:h.p,ground:h.grounded,busy:h.busy,step:a.steps,solve:m.steps,restored:m.restored,bypass:m.bypass,fallback:!!(a.fallback||g.fallbacks),
   buffers:a.buffers.map(Number),vehicles:g.vehicles,lifts:g.lifts,locked:!!(r?.closed&&r.bufferEnabled&&r.bufferSolid&&!r.authority&&!yard.routeGrant&&!r.donorMounted),
   lost:c.getContext('webgl2').isContextLost(),view:[innerWidth,innerHeight,devicePixelRatio],offline:!navigator.onLine,controller:!!navigator.serviceWorker?.controller,
   main:self===top,ready:document.body.dataset.ready,active:!!document.querySelector('dialog[open]')}
 })
 report.world.push({label,doc,...state})
 const saved=await snap(label)
 assert.equal(page.url(),entry);assert(state.main&&state.ready==='1'&&!state.active&&!state.lost&&state.ground&&!state.busy)
 assert(state.quality===2&&state.step===state.solve&&state.solve===state.restored&&!state.bypass&&!state.fallback&&state.locked)
 assert.deepEqual(state.buffers,[1,1]);assert.deepEqual([state.vehicles,state.lifts],[5,2])
 assert.deepEqual(state.view,[viewport.width,viewport.height,1])
 assert.equal(Number.parseInt(state.stars),saved.data.count[1])
 assert.equal(state.volume,saved.data.volume);assert.equal(state.shake,saved.data.shake)
 assert.equal(state.adaptive,saved.data.adaptive)
 assert(report.boot.at(-1).old.every(Boolean))
 console.log('WORLD',mode,doc,label,state.stars,saved.data.region,saved.data.count.slice(0,3))
 return saved
}
async function menu(){
 step('open-settings')
 await click('#settings')
 await at('dialog[open]').waitFor({state:'visible',timeout})
 assert.equal(await at('#title').textContent(),'世界设置')
 if(!await at('#content[open]').count())await click('#content > summary')
 await at('#exportSave').waitFor({state:'visible',timeout})
 assert(await at('#importSave').isVisible())
 const hasBackup=!!(await rawSlots()).b
 const button=at('#exportPrevious')
 if(hasBackup)await button.waitFor({state:'visible',timeout:30000})
 const visible=await button.isVisible()
 report.menus.push({doc,hasBackup,visible,open:!!await at('#content[open]').count()})
 store()
 assert.equal(visible,hasBackup)
}
const status=()=>at('#packStatus').innerText()
const see=()=>at('#packStatus').evaluate(el=>{
 const r=el.getBoundingClientRect(),d=el.closest('dialog').getBoundingClientRect()
 return {role:el.getAttribute('role'),width:r.width,height:r.height,within:r.y>=d.y&&r.bottom<=d.bottom&&r.left>=d.left&&r.right<=d.right,
  visible:el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),opacity:getComputedStyle(el).opacity}
})
const actual=[]
function files(folder){
 if(!existsSync(folder))return []
 return readdirSync(folder).sort().map(k=>{const p=join(folder,k);assert(lstatSync(p).isFile());return {name:sha(k),file:sha(read(p))}})
}
async function decode(path){
 const bytes=read(path),text=bytes.toString('utf8'),envelope=JSON.parse(text)
 assert.equal(envelope.kind,'windstars-save')
 assert.equal(sha(envelope.payload),envelope.sha256)
 const v=await decodeSave(text)
 assert.deepEqual(v,JSON.parse(envelope.payload))
 return {file:sha(bytes),bytes:bytes.length,payloadHash:envelope.sha256,data:compact(v)}
}

const trace=[]
async function exportClick(label,previous=false){
 step(label)
 const start=actual.length,k=report.responses.length,e=report.events.length,prior=files(downloads)
 const target=previous?'exportPrevious':'exportSave'
 assert(await at('#'+target).isVisible())
 await click('#'+target)
 await page.waitForFunction(()=>{const t=document.getElementById('packStatus').textContent
  return t.includes('操作未完成')||t.includes('存档已保存到')||t.includes('请在系统中选择')||t.includes('已请求浏览器下载')},null,{timeout})
 const failed=async()=>{
  const value=await status()
  if(value.includes('操作未完成')||value.includes('请在系统中选择')||value.includes('已请求浏览器下载')){
   report.rejected={label,message:value.slice(0,120)};store()
   throw Error('Desktop export not confirmed')
  }
 }
 await failed()
 await until(()=>report.responses.length>=k+2&&actual.length>start)
 await failed()
 await page.waitForFunction(()=>document.querySelector('#packStatus').textContent.includes('存档已保存到用户主目录的 Downloads/WindStars 文件夹'),null,{timeout})
 const msg=await status(),box=await see()
 assert.equal(actual.length,start+1)
 const item=actual[start],name=item.suggestedFilename()
 assert.equal(known(name),'ticket');assert(name.startsWith(previous?'WindStars-previous-':'WindStars-save-'))
 assert(item.url().startsWith('blob:'+new URL(entry).origin+'/'))
 const permanent=join(downloads,name)
 const path=await item.path(),native=read(path),disk=read(permanent),meta=lstatSync(permanent)
 assert(!await item.failure())
 assert(path!==permanent&&meta.isFile()&&!meta.isSymbolicLink()&&meta.size>0&&meta.size<=1048576)
 assert(native.equals(disk))
 const state=await snap(label),env=await decode(permanent)
 assert.equal(env.payloadHash,previous?state.backup:state.current)
 const after=files(downloads)
 assert.equal(after.length,prior.length+1)
 assert(prior.every(x=>after.some(y=>y.name===x.name&&y.file===x.file)))
 const gestures=report.events.slice(e).filter(x=>x.id===target&&x.trusted)
 assert.deepEqual(gestures.map(x=>x.type),['pointerdown','pointerup','click'])
 assert(gestures[2].active)
 const cycle=report.responses.slice(k)
 assert.deepEqual(cycle.map(x=>x.reply),['ticket','written'])
 assert(cycle.every(x=>x.status===204&&x.doc===doc))
 const r={label,doc,target,previous,...env,artifact:sha(native),nameTag:fileTag(permanent),newFile:true,unchangedSiblings:prior.length,
   sameOriginBlob:true,mode:meta.mode&511,confirmed:msg,box,gestureStep:gestures[2].step}
 report.exports.push(r)
 trace.push({permanent,r})
 store()
 console.log('OUT',mode,label,r.file,r.bytes,r.box,r.data.count.slice(0,3))
 if(!box.within||!box.visible){
  await at('#packStatus').scrollIntoViewIfNeeded({timeout})
  r.afterScroll=await see();store()
  assert(r.afterScroll.visible&&r.afterScroll.within)
 }
 return r
}
async function choose(path,label,action){
 step(label)
 const chosen=sha(read(path))
 const before=await snap(label+'-before')
 const r={label,doc,action,file:chosen,nameTag:fileTag(path)}
 report.imports.push(r)
 const chooser=page.waitForEvent('filechooser',{timeout})
 await click('#importSave')
 const pick=await chooser
 assert.equal(await pick.element().getAttribute('id'),'saveFile')
 await pick.setFiles(path,{timeout})
 const confirm='#previewPack button[data-action="confirm"]',cancel='#previewPack button[data-action="cancel"]'
 if(action==='bad'){
  await page.waitForFunction(()=>document.querySelector('#packStatus').textContent.includes('存档校验失败'),null,{timeout})
  assert.equal(await at(confirm).count(),0)
  r.message=await status()
  unchanged(before,await snap(label+'-rejected'))
  r.unchanged=true;store();return
 }
 await at(confirm).waitFor({state:'visible',timeout})
 const preview=await at('#previewPack').innerText()
 const value=await decode(path)
 assert(preview.includes('恢复并重启')&&preview.includes('当前进度将先备份')&&preview.includes('取消'))
 assert(preview.includes(value.data.count[0]+' 个观景点')&&preview.includes(value.data.count[1]+' 枚星光'))
 r.preview=preview.replace(/\s+/g,' ');r.offered=value.payloadHash
 unchanged(before,await snap(label+'-preview'));r.unchangedAtPreview=true
 if(action==='cancel'){
  await click(cancel)
  await at(confirm).waitFor({state:'detached',timeout})
  assert.equal(await status(),'未变更')
  r.message=await status()
  unchanged(before,await snap(label+'-cancelled'))
  r.unchanged=true;store();return
 }
 assert.equal(action,'restore')
 store()
 const next=page.waitForEvent('framenavigated',{predicate:f=>f===page.mainFrame(),timeout})
 await click(confirm)
 await next
 await page.waitForLoadState('domcontentloaded',{timeout})
 assert.equal(doc,r.doc+1)
 const now=await world(label+'-live')
 const atBoot=report.boot.at(-1)
 assert.equal(atBoot.current,value.payloadHash)
 assert(atBoot.backup&&now.backup===atBoot.backup)
 r.previous=atBoot.backup;r.initial=value.payloadHash;r.delta=compare(value.data,now.data)
 r.worldDelta=distanceTo(value.data,report.world.at(-1))
 assert(r.worldDelta<=.25)
 store()
 return now
}
function distanceTo(data,s){
 const origin=data.region==='windstars.base.site.meadow'?[0,18.279682575062147,115]:[-15,.473215356,72]
 return Math.hypot(...data.xyz.map((v,i)=>v+origin[i]-s.world[i]))
}
async function deliverA(){
 const a=JSON.parse(read(join(dir,'A.json'))).exports[0]
 const folder=join(dir,'home-A','Downloads','WindStars')
 const list=readdirSync(folder).filter(k=>sha(k)===a.nameTag)
 assert.equal(list.length,1)
 const path=join(folder,list[0]);assert.equal(sha(read(path)),a.file)
 return {a,path}
}
async function rerender(a,old,tag){
 const s=await world(tag)
 const boot=report.boot.at(-1)
 assert.equal(boot.backup,old.payloadHash)
 assert.equal(s.backup,old.payloadHash)
 const delta=compare(a.data,s.data),dist=distanceTo(a.data,report.world.at(-1))
 assert(dist<.25)
 report[tag]={delta,dist,stableBackup:true}
 store();return s
}
async function run(){
 await page.waitForURL(entry,{waitUntil:'domcontentloaded',timeout})
 const marker=await world('initial')
 if(mode!=='restart'){
  assert(!report.boot[0].current&&!report.boot[0].backup)
  assert.equal(marker.data.count[1],0)
  await menu()
  assert(!await at('#exportPrevious').isVisible())
 }else assert(report.boot[0].current&&report.boot[0].backup)
 if(mode==='A'){
  const input=join(dir,'A.local.json')
  assert.equal(sha(read(input)),fixtures.A.file)
  await choose(input,'load-A','restore')
  await menu()
  step('preference')
  assert(await at('#shake').isChecked())
  await click('#shake');assert(!await at('#shake').isChecked())
  const a=await exportClick('primary')
  assert(a.data.count[1]===3&&a.data.count[2]===1&&!a.data.shake&&a.data.quality===2)
  await capture('saved')
  const b=await exportClick('repeat')
  assert.equal(b.file,a.file);assert.notEqual(b.nameTag,a.nameTag)
 }else if(mode==='B'){
  const {a,path}=await deliverA()
  const start=await exportClick('B-start')
  const input=join(dir,'B.local.json')
  assert.equal(sha(read(input)),fixtures.B.file)
  const prior=await choose(input,'load-B','restore')
  assert.equal(prior.backup,start.payloadHash)
  await menu()
  const before=await exportClick('B-before')
  assert(before.data.shake&&before.data.count[1]===1&&before.data.count[2]===1)
  assert.notEqual(before.data.fieldHash.quests,a.data.fieldHash.quests)
  assert.notEqual(before.data.fieldHash.stars,a.data.fieldHash.stars)
  const old=await exportClick('B-start-backup',true)
  assert.equal(old.file,start.file)
  await choose(join(dir,'invalid.local.json'),'damaged','bad')
  await choose(path,'cancel-A','cancel')
  assert.equal(report.imports.at(-1).nameTag,a.nameTag)
  const b=await snap('protected')
  assert.equal(b.current,before.payloadHash);assert.equal(b.backup,start.payloadHash)
  const restored=await choose(path,'restore-A','restore')
  assert.equal(report.imports.at(-1).nameTag,a.nameTag)
  assert.equal(restored.backup,before.payloadHash)
  await menu()
  const backup=await exportClick('B-original-backup',true)
  assert.equal(backup.file,before.file)
  await capture('backup')
  // Explicit export invokes the same save() used on pagehide, while the menu
  // pauses simulation. Pin its latest grounded pose, not a stale load-frame pose.
  const current=await exportClick('B-current-before-refresh')
  compare(a.data,current.data)
  step('reload')
  const beforeRefresh=await snap('before-refresh')
  assert.equal(beforeRefresh.current,current.payloadHash)
  assert.equal(beforeRefresh.backup,before.payloadHash)
  await page.reload({waitUntil:'domcontentloaded',timeout:300000})
  const stable=await rerender(a,before,'refreshed')
  assert.equal(report.boot.at(-1).current,beforeRefresh.current)
  assert.equal(stable.backup,before.payloadHash)
  await menu()
  const exit=await exportClick('B-before-restart')
  compare(a.data,exit.data)
 }else{
  const {a}=await deliverA()
  const prev=JSON.parse(read(join(dir,'B.json'))),old=prev.exports.find(x=>x.label==='B-before')
  const launch=report.boot[0]
  assert.equal(launch.backup,old.payloadHash)
  report.restart={delta:compare(a.data,marker.data),dist:distanceTo(a.data,report.world[0]),stableBackup:true,exactAtExit:launch.current===prev.exitSlot}
  assert(report.restart.dist<=.25)
  assert(report.restart.exactAtExit)
  await menu()
  assert(await at('#exportPrevious').isVisible())
  const backup=await exportClick('restart-backup',true)
  assert.equal(backup.file,old.file)
  const resumed=await exportClick('restart-current')
  report.restart.reexport=compare(a.data,resumed.data)
 }
 const end=await snap('end')
 report.exitSlot=end.current
 report.files=files(downloads);report.pages=ctx.pages().length
 assert(report.pages===1&&!report.errors.length&&!report.crashes)
 assert(report.nav.every(Boolean)&&report.nav.length===report.boot.length)
 assert.equal(report.downloads.length,report.exports.length)
 assert.equal(report.responses.length,2*report.exports.length)
 assert.equal(report.requests.length,2*report.exports.length)
 done=true;report.status='MENU PASS';step('closing')
}

function bind(p){
 page=p
 p.on('framenavigated',f=>{if(f===p.mainFrame()){doc++;report.nav.push(f.url()===entry)}})
 p.on('response',r=>{
  const u=new URL(r.url())
  if(r.status()>=400||u.origin!==new URL(entry).origin)report.errors.push('response-'+r.status())
  const req=r.request().headers()['x-windstars-save']
  if(req)report.responses.push({doc,status:r.status(),request:known(req),reply:known(r.headers()['x-windstars-save'])})
 })
 p.on('request',r=>{const req=r.headers()['x-windstars-save']
  if(req)report.requests.push({doc,kind:known(req),same:r.url()===new URL('/__windstars_installed_build.json',entry).href,method:r.method(),body:r.postData()!==null})})
 p.on('download',d=>{actual.push(d);report.downloads.push({doc,blob:d.url().startsWith('blob:'+new URL(entry).origin+'/'),kind:known(d.suggestedFilename())})})
 p.on('pageerror',()=>{report.errors.push('pageerror');store()})
 p.on('crash',()=>{report.crashes++;store()})
 p.on('console',m=>{
  const text=m.text()
  if(text.startsWith('wsSavedBoot ')){
   report.boot.push({doc,...JSON.parse(text.slice(12))});store();console.log('DOCUMENT',mode,doc,curr)
  }
  if(text.startsWith('wsSavedInput ')){
   report.events.push({doc,...JSON.parse(text.slice(13))});store()
  }
  if(m.type()==='error')report.errors.push('console')
 })
 p.once('close',()=>{report.pageClosed=true;store()})
}
chromium.launchPersistentContext=async function(folder,opts){
 assert.equal(resolve(folder),profile)
 assert(!opts.headless&&opts.chromiumSandbox&&opts.offline&&opts.serviceWorkers==='block'&&opts.viewport===null)
 assert.equal(opts.executablePath,'/usr/bin/chromium')
 // Only the cloud browser binary and display settings differ. Native download handling is untouched.
 ctx=await launch.call(this,folder,{...opts,executablePath:browser,headless:true,chromiumSandbox:false,viewport,deviceScaleFactor:1,locale:'zh-CN',args})
 chromium.launchPersistentContext=launch
 report.engine=ctx.browser()?.version()
 ctx.once('close',()=>{
  report.contextClosed=true
  report.filesAtClose=files(downloads)
  report.durable=trace.every(({permanent,r})=>existsSync(permanent)&&sha(read(permanent))===r.file)
  if(done&&report.pageClosed&&report.durable&&!report.crashes&&!report.errors.length)report.status='CLOSED'
  store()
 })
 await ctx.addInitScript(({entry,keys})=>{
  if(location.href!==entry||self!==top)return
  const slot=localStorage.getItem(keys.slot),prev=localStorage.getItem(keys.backup),old=keys.old.map(k=>localStorage.getItem(k)===null)
  const hex=async s=>s===null?null:[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(v=>v.toString(16).padStart(2,'0')).join('')
  Promise.all([hex(slot),hex(prev)]).then(([current,backup])=>console.log('wsSavedBoot '+JSON.stringify({current,backup,old})))
  for(const type of ['pointerdown','pointerup','click','change']){
   document.addEventListener(type,e=>{
    const t=e.target?.closest?.('button,input,summary,a')
    const id=t?.dataset.action||t?.id||(t?.tagName==='SUMMARY'?t.parentElement.id:t?.tagName)
    console.log('wsSavedInput '+JSON.stringify({type,id,trusted:e.isTrusted,device:e.pointerType,active:navigator.userActivation?.isActive,
       step:document.querySelector('#world')?.__p0SealedRead?.().steps}))
   },{capture:true,passive:true})
  }
 },{entry,keys})
 bind(ctx.pages()[0]??await ctx.newPage())
 step('launch')
 run().catch(async err=>{
  report.failure={phase:curr,type:err.name,code:err.code||null}
  report.status='HOLD';process.exitCode=1;store()
  console.error('STOP',mode,curr,err.name,String(err.message).split('\n')[0].slice(0,170),String(err.stack).match(/driver\.mjs:\d+:\d+/)?.[0])
  if(!page.isClosed())try{await capture('stopped')}catch{}
 }).finally(async()=>{
  if(!page.isClosed())await page.close({runBeforeUnload:true}).catch(()=>ctx.close().catch(()=>{}))
 })
 return ctx
}
process.once('exit',()=>{
 if(report.status!=='CLOSED')process.exitCode=1
 store()
})
