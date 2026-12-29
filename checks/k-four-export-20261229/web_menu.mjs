// One fresh, high-quality production menu run, in an exclusive non-blocking browser slot.
// No transfer fixture, game writes, browser storage writes, bridge or file mocks.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,existsSync,readdirSync,renameSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {setTimeout as poll} from 'node:timers/promises'
process.umask(0o077)
const [directory,browser,original]=process.argv.slice(2).map(s=>resolve(s))
const root=process.cwd(),boot=join(root,'play.mjs'),game=await import(pathToFileURL(boot))
const sha=b=>createHash('sha256').update(b).digest('hex')
assert.equal(sha(read(boot)),'8b334bd5a09ab33da5433b54ad540efe3b42529d5e2839b908e721efe93015cb')
assert.equal(game.expected,'5d1e3b814d05ebee782bb6971aaa27b447230bf8f9f05d1ddfe09a4361f44581')
assert.equal(sha(read(browser)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
assert.equal(sha(read(join(original,'src/core/save.ts'))),'f4d499313a275ac851865afacda5a8de9ecf3c6b2a7dbd5d23c464c7a227d371')
assert.equal(game.validate().length,101)
assert(!existsSync(join(directory,'Profile'))&&!existsSync(join(directory,'Downloads')))
const require=createRequire(join(original,'package.json'))
const bytes=require('esbuild').buildSync({entryPoints:[join(original,'src/core/save.ts')],platform:'node',format:'esm',bundle:true,write:false,logLevel:'silent'}).outputFiles[0].contents
const {decodeSave}=await import('data:text/javascript;base64,'+Buffer.from(bytes).toString('base64'))
const viewport={width:740,height:360},args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
const {chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext
const slot='windstars.u01-g-m02-unified-copy-v2.windstars.save.2'
const old=['windstars.save.2','wind-stars-v1','windstars.backup.pre2','windstars.backup.import','windstars.u01-g-copy-v2.windstars.save.2','windstars.u01-g-ridge-link-copy-v2.windstars.save.2']
const keys={old,slot,backup:slot.replace(/windstars.save.2$/,'windstars.backup.import')}
const result={result:'HOLD',scope:'production menu in isolated Chromium touch simulation, new game',entry:game.entry,manifest:game.expected,
  launcher:sha(read(boot)),script:sha(read(fileURLToPath(import.meta.url))),viewport,nav:[],boot:[],inputs:[],errors:0,crashes:0,
  responses:[],requests:[],downloads:[],snapshots:[],ready:[],messages:[],attempts:1,settledOnDisk:[],imports:0,bridgeInjected:false}
const file=join(directory,'web.json'),durable=join(directory,'Downloads','WindStars')
const store=()=>{write(file+'.tmp',JSON.stringify(result,null,2)+'\n');renameSync(file+'.tmp',file)}
let doc=0,phase='open',current=null
const set=k=>{phase=k;result.step=k;store();console.log(k,new Date().toISOString())}
const known=s=>s==='WindStars-save.json'?'ask-current':s==='WindStars-previous.json'?'ask-previous':/^WindStars-(save|previous)-[0-9a-f]{32}\.json$/.test(s||'')?'ticket':['written','busy','unavailable'].includes(s)?s:'other'
const storage=async({old,slot,backup})=>{
 const a=localStorage.getItem(slot),b=localStorage.getItem(backup),untouched=old.map(k=>localStorage.getItem(k)===null)
 const sum=async x=>x&&[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x)))].map(i=>i.toString(16).padStart(2,'0')).join('')
 return {current:await sum(a),backup:await sum(b),old:untouched,shake:a?JSON.parse(a).prefs.shake:null,backupShake:b?JSON.parse(b).prefs.shake:null}
}
chromium.launchPersistentContext=async function(dir,opts){
 assert(opts.offline&&opts.serviceWorkers==='block'&&opts.deviceScaleFactor===1)
 const c=await launch.call(this,dir,{...opts,isMobile:true,hasTouch:true,locale:'zh-CN'})
 await c.addInitScript(({entry,old,slot,backup})=>{
  if(location.href!==entry||self!==top)return
  const a=localStorage.getItem(slot),b=localStorage.getItem(backup),untouched=old.map(k=>localStorage.getItem(k)===null)
  const sum=async x=>x&&[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x)))].map(i=>i.toString(16).padStart(2,'0')).join('')
  Promise.all([sum(a),sum(b)]).then(([current,prior])=>console.log('wsSavedBoot '+JSON.stringify({current,backup:prior,old:untouched})))
  for(const type of ['pointerdown','pointerup','click','change']){
   document.addEventListener(type,e=>{
    const b=e.target?.closest?.('button,input,summary,a')
    const id=b?.dataset.action||b?.id||(b?.tagName==='SUMMARY'?b.parentElement.id:b?.tagName)
    console.log('wsSavedInput '+JSON.stringify({type,id,trusted:e.isTrusted,device:e.pointerType,active:navigator.userActivation?.isActive,
       step:document.querySelector('#world')?.__p0SealedRead?.().steps}))
   },{passive:true,capture:true})
  }
 },{entry:game.entry,...keys})
 const p=c.pages()[0]??await c.newPage()
 p.on('framenavigated',f=>{if(f===p.mainFrame()){doc++;result.nav.push(f.url()===game.entry)}})
 p.on('console',m=>{
  const s=m.text()
  if(s.startsWith('wsSavedBoot '))result.boot.push({doc,...JSON.parse(s.slice(12))})
  if(s.startsWith('wsSavedInput '))result.inputs.push({doc,...JSON.parse(s.slice(13))})
 })
 p.on('response',r=>{
  if(r.status()>=400||new URL(r.url()).origin!==new URL(game.entry).origin)result.errors++
  const key=r.request().headers()['x-windstars-save']
  if(key)result.responses.push({doc,request:known(key),reply:known(r.headers()['x-windstars-save']),status:r.status()})
 })
 p.on('request',r=>{const s=r.headers()['x-windstars-save'];if(s)result.requests.push({doc,kind:known(s),method:r.method()})})
 p.on('crash',()=>result.crashes++)
 p.on('download',d=>{current=d})
 return c
}
let page,ctx,errors,seen,fresh
const files=[]
const timeout=150000
const el=s=>page.locator(s)
const tap=async s=>{await el(s).waitFor({state:'visible',timeout});await el(s).tap({timeout})}
const until=async(test,ms=60000)=>{const start=Date.now();while(!test()){if(Date.now()-start>ms)throw Error('timed out');await poll(80)}}
const snap=async label=>{
 const q={label,doc,...await page.evaluate(storage,keys)}
 assert(q.old.every(Boolean)&&q.current)
 result.snapshots.push(q);store();return q
}
const ready=async()=>{
 await page.waitForFunction(()=>document.body?.dataset.ready==='1'||document.querySelector('#loading')?.textContent?.includes('失败'),null,{timeout:660000})
 const a=await page.evaluate(()=>({ready:document.body.dataset.ready,loading:!!document.querySelector('#loading'),
   quality:document.querySelector('#quality').selectedIndex,shake:document.querySelector('#shake').checked,
   view:[innerWidth,innerHeight,devicePixelRatio],touch:[matchMedia('(pointer:coarse)').matches,navigator.maxTouchPoints],
   offline:!navigator.onLine,lost:document.querySelector('#world').getContext('webgl2').isContextLost()}))
 result.ready.push({doc,...a})
 assert(a.ready==='1'&&!a.loading&&a.quality===2&&!a.lost&&a.touch[0]&&a.touch[1]>=1&&page.url()===game.entry)
 await until(()=>result.boot.length===doc,40000);store()
}
const menu=async()=>{
 await tap('#settings')
 await el('dialog[open]').waitFor({state:'visible',timeout})
 if(!await el('#content[open]').count())await tap('#content > summary')
 await el('#exportSave').waitFor({state:'visible',timeout})
}
async function exportAndRead(id,label){
 current=null;set(label)
 const requestStart=result.requests.length
 await tap('#'+id)
 await page.waitForFunction(n=>document.querySelector('#packStatus')?.textContent.includes('操作未完成')||
   (performance.getEntriesByType('resource').filter(r=>r.name.endsWith('/__windstars_installed_build.json')).length>=n&&document.querySelector('#packStatus')?.textContent.includes('已保存到')),requestStart+2,{timeout:70000}).catch(()=>{})
 const status=await el('#packStatus').innerText()
 if(status.includes('已保存到')||status.includes('操作未完成'))result.messages.push({label,status:status.slice(0,128)})
 store()
 if(status.includes('操作未完成'))throw Error('delivery failed')
 await until(()=>current&&result.responses.length>=requestStart+2,30000)
 const d=current,origin=d.url().startsWith('blob:'+new URL(game.entry).origin+'/')
 assert(origin&&known(d.suggestedFilename())==='ticket')
 const path=join(durable,d.suggestedFilename()),prior=id==='exportPrevious'
 assert(d.suggestedFilename().startsWith(prior?'WindStars-previous-':'WindStars-save-'))
 const native=await d.path(),raw=read(path),download=read(native)
 assert.deepEqual(raw,download)
 const envelope=JSON.parse(raw.toString('utf8'))
 assert.equal(envelope.kind,'windstars-save')
 assert.equal(sha(envelope.payload),envelope.sha256)
 const decoded=await decodeSave(raw.toString('utf8'))
 assert.deepEqual(decoded,JSON.parse(envelope.payload))
 const state=await snap(label)
 assert.equal(envelope.sha256,prior?state.backup:state.current)
 const row={label,doc,origin,prior,bytes:raw.length,file:sha(raw),artifact:sha(download),payload:envelope.sha256,
   schema:decoded.saveSchemaVersion,shake:decoded.prefs.shake,originalDecoder:true,liveSlotMatches:true,
   statusConfirmed:status.includes('已保存到'),grant:result.responses[requestStart]?.reply,receipt:result.responses[requestStart+1]?.reply}
 assert(row.grant==='ticket'&&row.receipt==='written'&&row.statusConfirmed)
 files.push({path,row});result.downloads.push(row);store()
 return {path,row}
}
try{
 set('opening')
 ;({page,ctx,errors,seen,fresh}=await game.openWorld({high:true,test:{directory,browser,viewport,args}}))
 result.engine=ctx.browser().version();result.fresh=fresh
 assert(fresh&&page.url()===game.entry&&doc===1)
 await ready();set('settings')
 await menu();const start=await snap('new-game')
 assert(!start.backup&&!await el('#exportPrevious').isVisible())
 const a=await exportAndRead('exportSave','first')
 set('change-shake-only')
 await tap('#shake')
 assert.notEqual(await el('#shake').isChecked(),a.row.shake)
 const b=await exportAndRead('exportSave','before-restore')
 assert.notEqual(a.row.shake,b.row.shake);assert.notEqual(a.row.payload,b.row.payload);assert.notEqual(a.path,b.path)
 set('choose-first-file')
 const choose=page.waitForEvent('filechooser',{timeout})
 await tap('#importSave')
 const chooser=await choose;assert.equal(await chooser.element().getAttribute('id'),'saveFile')
 assert.equal(sha(read(a.path)),a.row.file)
 await chooser.setFiles(a.path);result.imports++;result.importedSha=a.row.file
 await el('#previewPack button[data-action="confirm"]').waitFor({timeout})
 const preview=await el('#previewPack').innerText()
 assert(preview.includes('恢复并重启')&&preview.includes('当前进度将先备份'))
 result.confirmOffered=true;set('confirm-and-restart')
 const reloaded=page.waitForEvent('framenavigated',{predicate:f=>f===page.mainFrame(),timeout:180000})
 await tap('#previewPack button[data-action="confirm"]')
 await reloaded;await ready();assert.equal(doc,2)
 const restored=await snap('restored')
 assert.equal(result.boot[1].current,a.row.payload)
 assert.equal(result.boot[1].backup,b.row.payload)
 assert.equal(restored.shake,a.row.shake)
 assert.equal(restored.backupShake,b.row.shake)
 assert.equal(result.ready[1].shake,a.row.shake)
 set('backup-menu')
 await menu();assert(await el('#exportPrevious').isVisible())
 const backup=await exportAndRead('exportPrevious','backup')
 assert.equal(backup.row.file,b.row.file)
 assert.equal(backup.row.payload,b.row.payload)
 await tap('#close');await el('dialog[open]').waitFor({state:'hidden',timeout})
 await snap('finished')
 result.checks={manifest:game.validate().length,seen:seen.size,pages:ctx.pages().length,errors:errors.length}
 assert.deepEqual(result.nav,[true,true]);assert.equal(result.checks.pages,1)
 assert(!result.errors&&!result.crashes&&!errors.length)
 result.result='MENU PASS'
} catch(err){
 result.failure={phase,category:err.name,unconfirmed:result.messages.at(-1)?.status.includes('操作未完成')??false}
 console.error('STOP',phase,err.name,String(err.message).split('\n')[0].slice(0,175))
 process.exitCode=1
} finally {
 chromium.launchPersistentContext=launch
 if(ctx)await ctx.close()
 result.closed=!!ctx
 for(const {path,row} of files)result.settledOnDisk.push(existsSync(path)&&sha(read(path))===row.file)
 result.diskCount=existsSync(durable)?readdirSync(durable).length:0
 if(result.result==='MENU PASS'&&result.closed&&result.diskCount===3&&result.settledOnDisk.every(Boolean))result.result='PASS'
 else{result.result='HOLD';process.exitCode=1}
 store()
 console.log(result.result,result.step,result.downloads.length,result.imports,result.settledOnDisk)
}
