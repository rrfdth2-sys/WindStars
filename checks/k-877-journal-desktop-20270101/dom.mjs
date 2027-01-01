// Isolated browser integration of the real menu, file codec and desktop bridge, without any game rendering.
import {readFileSync as read,writeFileSync as write,appendFileSync as append,existsSync as exists,readdirSync as files,lstatSync as stat,mkdirSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createHash}from 'node:crypto'
import {homedir}from 'node:os'
import {createRequire} from 'node:module'
import {dirname,join,resolve}from 'node:path'
import assert from 'node:assert/strict'
process.umask(0o077)
const [work,browser,app,source,src]=process.argv.slice(2,7).map(q=>resolve(q))
const stage=process.argv[7]
assert(['export','restore','cold','compile'].includes(stage))
const from=stage==='export',fresh=stage==='restore'
const here=dirname(fileURLToPath(import.meta.url)),require=createRequire(import.meta.url)
const J=JSON.stringify,sha=b=>createHash('sha256').update(b).digest('hex')
const fileHash=p=>sha(read(p))
const j=p=>JSON.parse(read(p))
const info=j(join(here,'launcher.json')),build=j(join(here,'build.json')),proof=j(join(work,'source-check.json'))
const {entry,expected,validate}=await import(pathToFileURL(join(app,'play.mjs')))
assert.equal(validate().length,101)
assert.equal(info.web,expected)
assert.equal(fileHash(join(app,'play.mjs')),info.launcher)
assert.equal(fileHash(browser),info.chromium)
assert.equal(fileHash(join(app,'desktop-save.mjs')),info.port)
const {installSavePort}=await import(pathToFileURL(join(app,'desktop-save.mjs')))
const {chromium}=require(join(app,'runtime/index.js'))
const {buildSync,version}=require(join(src,'node_modules/esbuild'))
const legacy=await import(pathToFileURL(join(app,'play.mjs')))
assert.equal(legacy.root,app)
const dirName=join(source,'.local','share','WindStars',info.profile)
const target=join(work,'blank')
const profile=from?join(dirName,'Profile'):join(target,'Profile')
assert.equal(homedir(),work)
const output=join(work,from?'source-download':'target-download')
const downloadDir=base=>join(base,'Downloads','WindStars','Desktop-DryBank-P1')
const exportFolder=downloadDir(join(work,'source-download'))
const origin=new URL(entry).origin
const shell=read(join(app,'web/index.html'),'utf8').replace(/<link rel="modulepreload"[^>]*>/g,'')
assert(shell.includes('./'+info.index)&&shell.includes('./'+info.css))
const css=read(join(app,'web',info.css))
assert.equal(sha(css),build.cssSHA)
const sourceCode=read(join(here,'menu.ts'),'utf8')
const bundle=ro=>{
 const result=buildSync({stdin:{contents:sourceCode,loader:'ts',resolveDir:src},absWorkingDir:src,target:'es2022',
  write:false,bundle:true,metafile:true,platform:'browser',format:'iife',
  define:{__SOURCE_ONLY__:J(ro),'import.meta.env':J({VITE_WS_M02_UNIFIED:'1',VITE_WS_U01_V2_COPY:'1'})}})
 const inputs=Object.keys(result.metafile.inputs).filter(x=>x!=='<stdin>'&&x!=='<define:import.meta.env>').sort()
 assert(inputs.every(k=>/^src\/(core\/[\w-]+|preview\/m04-tour\/notes)\.ts$/.test(k)),J(inputs))
 assert.equal(inputs.length,8)
 for(const k of ['core/remote','core/manage','core/files','core/save','core/protocol','core/u01-v2-copy','core/m02-save-scope','preview/m04-tour/notes'])assert(inputs.includes('src/'+k+'.ts'))
 const modules=Object.fromEntries(inputs.map(k=>[k,fileHash(join(src,k))]))
 const body=Buffer.from(result.outputFiles[0].contents)
 return {body,modules,sha:sha(body)}
}
const fromBundle=bundle(true),toBundle=bundle(false)
assert.deepEqual(fromBundle.modules,toBundle.modules)
const manifest={source:info.source,web:info.web,bridge:info.port,productionHTML:fileHash(join(app,'web/index.html')),mount:sha(sourceCode),
 shell:sha(shell),css:sha(css),esbuild:version,sourceDOM:fromBundle.sha,targetDOM:toBundle.sha,inputs:fromBundle.modules,
 game:false,realMenuAndBridge:true,worldMounted:false,hardware:false}
if(stage==='compile'){write(join(work,'dom-build.json'),J(manifest,null,1)+'\n',{flag:'wx'});console.log('compile OK',Object.keys(manifest.inputs).length);process.exit(0)}
assert.deepEqual(j(join(work,'dom-build.json')),manifest)
assert.equal(!exists(join(profile,'Default')),fresh)
if(!exists(output))mkdirSync(output,{mode:0o700})
if(fresh){assert(!exists(target));mkdirSync(target,{mode:0o700})}
const log=join(work,stage+'.jsonl')
write(log,'',{flag:'wx'})
let ctx,page,nav=0,doc=0,downloads=0,choosers=0,cdp
const t=Date.now(),record=(tag,fields={})=>append(log,J({ms:Date.now()-t,stage,doc,tag,...fields})+'\n')
const lastLog=tag=>read(join(work,tag+'.jsonl'),'utf8').trim().split('\n').map(x=>JSON.parse(x))
const prefix='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
const roles={main:prefix+'windstars.save.2',mirror:prefix+'wind-stars-v1',backup:prefix+'windstars.backup.import',guide:'windstars.u01-g-copy-v2.wayfinding.1'}
const rolesByKey=k=>Object.keys(roles).find(r=>roles[r]===k)??'unexpected'
const sum=b=>b==null?null:{bytes:Buffer.byteLength(b),sha:sha(b)}
const inputs=[],selected=[],wrote=[],mounted=[],tickets=[],requests=[],stream=[],errors=[]
const site='windstars.base.site.starfall',meadow='windstars.base.site.meadow'
const oldVisits=['windstars.base.trail.summit','windstars.base.journal.windward']
const expectedName=/^WindStars-(save|previous)-[0-9a-f]{32}\.json$/
const label='已收录 · 风写在松梢'
const brief=raw=>{
 if(!raw)return null
 const d=JSON.parse(raw)
 assert.equal(d.worldId,'windstars');assert.equal(d.saveSchemaVersion,2)
 assert.deepEqual(Object.keys(d).sort(),['worldId','saveSchemaVersion','unlocked','stars','quests','items','visits','enabled','position','clock','prefs'].sort())
 const fields=Object.fromEntries(Object.entries(d).map(([k,v])=>[k,sha(J(v))]))
 return {...sum(raw),fields,stars:d.stars,unlocked:d.unlocked,visits:d.visits,items:d.items,quests:d.quests,enabled:d.enabled,
   position:d.position,quality:d.prefs.quality,adaptive:d.prefs.adaptive}
}
function progress(s,earned){
 assert(s)
 for(const k of ['items','stars','quests','enabled'])assert.deepEqual(s[k],[])
 if(earned){
  assert.equal(s.sha,proof.oldReceipt)
  assert.equal(s.fields.prefs,proof.prefs)
  assert.deepEqual(s.visits,oldVisits)
  assert.deepEqual(s.unlocked,[meadow,site])
  assert.equal(s.position.region,site);assert.equal(s.position.layer,'L+1')
  assert.deepEqual(s.position.xyz,proof.offset)
  assert(s.quality===2&&!s.adaptive)
 }else{
  assert.equal(s.position,null)
  assert.deepEqual(s.visits,[])
  assert.deepEqual(s.unlocked,[meadow])
 }
}
const state=async (which,earned,previous)=>{
 const r=await page.evaluate(keys=>({extra:Object.keys(localStorage).filter(k=>!Object.values(keys).includes(k)).length,
  pairs:Object.fromEntries(Object.entries(keys).map(([k,v])=>[k,localStorage.getItem(v)]))}),roles)
 const {main,backup,guide,mirror}=r.pairs
 const q={main:brief(main),backup:brief(backup),mirror:sum(mirror),guide:sum(guide),extra:r.extra}
 record('state',{which,...q})
 assert.equal(q.extra,0)
 progress(q.main,earned)
 if(previous)progress(q.backup,false);else assert.equal(q.backup,null)
 if(from)assert.equal(q.guide.sha,proof.guide);else assert.equal(q.guide,null)
 if(earned)assert.equal(q.mirror.sha,proof.mirror)
 assert.deepEqual(q.mirror,sum(J({open:earned?[0,3]:[0],found:[]})))
 return q
}
function fileAt(dir,kind){
 const list=files(dir).filter(k=>k.startsWith('WindStars-'+kind+'-'))
 assert.equal(list.length,1);const name=list[0]
 assert(expectedName.test(name))
 const file=join(dir,name)
 assert(stat(file).isFile()&&!stat(file).isSymbolicLink()&&stat(file).size<=1048576)
 const b=read(file),env=JSON.parse(b)
 assert.equal(env.kind,'windstars-save')
 assert.equal(sha(env.payload),env.sha256)
 assert.deepEqual(Object.keys(env).sort(),['kind','payload','sha256'])
 assert(b.equals(Buffer.from(J(env))))
 return {file,receipt:{...sum(b),kind,nameHash:sha(name),main:brief(env.payload)}}
}
const wait=async fn=>{
 const start=Date.now()
 while(!fn()){assert(Date.now()-start<13000,'event deadline');await new Promise(r=>setTimeout(r,24))}
}

async function tap(selector,text=""){
 const loc=text?page.locator(selector).filter({hasText:text}):page.locator(selector)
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
 record('target',{selector,...target})
 assert(target.p&&!target.disabled&&target.label.includes(text),text)
 const last=inputs.length
 await page.touchscreen.tap(...target.p)
 const first=Date.now()
 while(inputs.length-last<3&&Date.now()-first<8500)await new Promise(done=>setTimeout(done,80))
 const trusted=inputs.slice(last)
 assert.deepEqual(trusted.map(e=>e.event),['pointerdown','pointerup','click'])
 assert(trusted.every(e=>e.device==='touch'&&e.trusted&&e.hit))
}

function issue(name,reason=''){
 const note={name,digest:sha(String(reason))}
 errors.push(note)
 record('error',note)
}
async function launch(){
 assert.equal(ctx,undefined)
 ctx=await chromium.launchPersistentContext(profile,{
  executablePath:browser,headless:true,chromiumSandbox:false,offline:true,serviceWorkers:'block',acceptDownloads:true,
  viewport:{width:1280,height:800},locale:'zh-CN',hasTouch:true,isMobile:true,deviceScaleFactor:1,
  args:['--disable-gpu','--disable-webgl','--disable-software-rasterizer','--disable-background-networking',
        '--disable-component-update','--disable-sync','--mute-audio','--no-first-run','--disable-dev-shm-usage']
 })
 page=ctx.pages()[0]??await ctx.newPage()
 page.setDefaultTimeout(10000)
 assert.equal(page.url(),'about:blank');assert.equal(ctx.pages().length,1)
 record('started',{version:ctx.browser().version(),newProfile:fresh,scope:from?'natural-970cda6':'isolated-receiver',
  sourceReadOnly:from,webglDisabled:true,offline:true,entryHTML:true,game:false,world:false,menu:from?manifest.sourceDOM:manifest.targetDOM,bridge:info.port})
 const port=installSavePort(page,output)
 page.on('pageerror',e=>{issue('pageerror',e.message);console.error(e.message.slice(0,160))})
 page.on('crash',()=>issue('crash'))
 page.on('framenavigated',f=>{
  if(f!==page.mainFrame()||f.url()!==entry)return issue('navigation')
  doc=++nav;record('opened',{entryMatches:true})
 })
 page.on('console',m=>{
  const s=m.text()
  if(m.type()==='error'){issue('console',s);console.error('page',s.slice(0,160))}
  if(!s.startsWith('QA877 '))return
  const v=JSON.parse(s.slice(6))
  if(v.event){inputs.push(v);record('input',v)}
  else if(v.mounted){mounted.push(v);record('mounted',v)}
  else if(v.selected){selected.push(v);record('selected',v)}
  else issue('unknown-event')
 })
 page.on('download',d=>{
  const name=d.suggestedFilename()
  if(!d.url().startsWith('blob:'+origin+'/')||!expectedName.test(name)||d.page()!==page)return issue('unexpected-download')
  downloads++
  const item={index:downloads,kind:name.split('-')[1],nameHash:sha(name),localBlob:true}
  stream.push(item);record('blob',item)
 })
 page.on('filechooser',()=>{choosers++;record('chooser',{index:choosers,physicalOSPicker:false})})
 cdp=await ctx.newCDPSession(page)
 await cdp.send('DOMStorage.enable')
 for(const evt of ['domStorageItemAdded','domStorageItemUpdated','domStorageItemRemoved','domStorageItemsCleared'])
  cdp.on('DOMStorage.'+evt,e=>{
   if(!e.storageId.isLocalStorage||e.storageId.securityOrigin!==origin)return issue('other-storage')
   const row={event:evt,role:rolesByKey(e.key),before:sum(e.oldValue),after:sum(e.newValue)}
   wrote.push(row);record('write',row)
  })
 await ctx.route('**/*',async route=>{
  try{
   const req=route.request(),url=new URL(req.url())
   assert(url.origin===origin&&req.method()==='GET'&&req.postDataBuffer()===null&&!url.username&&!url.password&&!url.search&&!url.hash)
   if(req.isNavigationRequest())assert.equal(url.href,entry)
   const offer=await port(req)
   if(offer){
    assert.equal(url.pathname,'/__windstars_installed_build.json')
    const header=req.headers()['x-windstars-save'],result=offer.headers['X-WindStars-Save']
    const kind=header==='WindStars-save.json'?'save':header==='WindStars-previous.json'?'previous':expectedName.test(header)?'receipt':'invalid'
    const code=expectedName.test(result)?'ticket':result
    const notice={kind,code,nameHash:sha(code==='ticket'?result:header),noBody:true,method:'GET',status:offer.status}
    tickets.push(notice);record('bridge',notice)
    return await route.fulfill(offer)
   }
   let contentType,body,asset
   if(url.href===entry){asset='shell';body=shell;contentType='text/html; charset=utf-8'}
   else if(url.pathname==='/'+info.index){asset='menu';body=from?fromBundle.body:toBundle.body;contentType='application/javascript'}
   else if(url.pathname==='/'+info.css){asset='css';body=css;contentType='text/css'}
   else if(url.pathname==='/favicon.ico')return await route.fulfill({status:204})
   else throw Error('unexpected origin or asset')
   requests.push(asset)
   return await route.fulfill({status:200,body,contentType,headers:{'Cache-Control':'no-store'}})
  }catch(e){issue('route',e.message);await route.abort().catch(()=>{})}
 })
 await page.goto(entry,{waitUntil:'domcontentloaded',timeout:16000})
}
async function ready(n){
 await wait(()=>mounted.length>=n||errors.length)
 assert.deepEqual(errors,[])
 assert.equal(mounted.length,n)
 assert.equal(nav,n)
 assert.equal(page.url(),entry)
 const pre=fresh&&n===1, last=mounted.at(-1)
 assert.deepEqual(last,{mounted:true,sourceReadOnly:from,existing:!pre,parsed:!pre,badge:pre?null:label,backup:!from&&!pre,secure:true,origin:true})
 const visibility=await page.evaluate(()=>({
  ready:document.body.dataset.ready,active:document.visibilityState,main:top===window,
  open:document.querySelector('dialog').open
 }))
 record('ready',visibility)
 assert.deepEqual(visibility,{ready:'1',active:'visible',main:true,open:false})
}
async function gear(backup){
 await tap('#settings')
 await page.locator('dialog[open] #options').waitFor({state:'visible'})
 await tap('#content > summary','世界扩展与存档')
 const panel=page.locator('#content[open]'),buttons=await panel.evaluate(d=>{
  const one=id=>{const b=d.querySelector('#'+id);return [b.textContent.trim(),!!b.getClientRects().length&&!b.hidden&&!b.disabled&&getComputedStyle(b).visibility==='visible']}
  return {current:one('exportSave'),load:one('importSave'),previous:one('exportPrevious')}
 })
 record('controls',buttons)
 assert.deepEqual(buttons,{current:['导出存档',true],load:['导入存档',true],previous:['导出上次备份',backup]})
}


async function saveToDisk(kind,expectedMain){
 const at=tickets.length,index=stream.length
 assert.equal(at,index*2)
 const previous=kind==='previous'
 await tap(previous?'#exportPrevious':'#exportSave',previous?'导出上次备份':'导出存档')
 await wait(()=>tickets.length>=at+2||errors.length||tickets[at]?.code==='unavailable')
 assert.deepEqual(errors,[])
 await page.waitForFunction(()=>document.getElementById('packStatus').textContent==='存档已保存到用户主目录的 Downloads/WindStars 文件夹')
 const status=await page.locator('#packStatus').innerText()
 const file=fileAt(downloadDir(output),kind),r=file.receipt
 const pair=tickets.slice(at)
 assert.deepEqual(pair,[
  {kind,code:'ticket',nameHash:r.nameHash,noBody:true,method:'GET',status:204},
  {kind:'receipt',code:'written',nameHash:r.nameHash,noBody:true,method:'GET',status:204}
 ])
 assert.deepEqual(stream.slice(index),[{index:index+1,kind,nameHash:r.nameHash,localBlob:true}])
 assert.deepEqual(r.main,expectedMain)
 record('written',{status,...r})
 return r
}
async function selectAndRestore(sourceFile,before){
 const when=wrote.length
 const [fc]=await Promise.all([page.waitForEvent('filechooser'),tap('#importSave','导入存档')])
 assert.equal(fc.page(),page);assert.equal(fc.isMultiple(),false)
 const slot=await fc.element().evaluate(b=>[b.id,b.type,b.accept])
 assert.deepEqual(slot,['saveFile','file','.json,application/json'])
 record('binding',{slot,via:'Playwright FileChooser.setFiles with on-disk path',physicalOSPicker:false,synthesized:false})
 await fc.setFiles(sourceFile.file)
 const yes='#previewPack [data-action="confirm"]'
 await page.locator(yes).waitFor({state:'visible'})
 await wait(()=>selected.length===1)
 const capture=selected[0]
 assert.deepEqual(capture,{selected:true,input:'saveFile',bytes:sourceFile.receipt.bytes,sha:sourceFile.receipt.sha,trusted:true})
 const preview=await page.locator('#previewPack').evaluate(p=>({
  detail:p.querySelector('p').textContent,
  actions:[...p.querySelectorAll('button')].map(b=>[b.textContent,!b.disabled&&!!b.getClientRects().length]),
  status:document.querySelector('#packStatus').textContent,
  ready:!document.querySelector('#importSave').disabled
 }))
 record('preview',preview)
 assert.equal(preview.detail,'导入存档 · 2 个观景点 / 0 枚星光。当前进度将先备份。')
 assert.deepEqual(preview.actions,[['恢复并重启',true],['取消',true]])
 assert(preview.ready&&!preview.status.includes('操作未完成'))
 assert.deepEqual(await state('before-confirm',false,false),before)
 assert.equal(wrote.length,when)
 record('consent-boundary',{priorWrites:when,whilePreview:0,sourceMain:sourceFile.receipt.main.sha,targetBefore:before.main.sha})
 await Promise.all([page.waitForEvent('domcontentloaded'),tap(yes,'恢复并重启')])
 await ready(2)
 const restored=await state('after-confirm-reload',true,true)
 assert.deepEqual(restored.main,sourceFile.receipt.main)
 assert.deepEqual(restored.backup,before.main)
 await gear(true)
 assert.deepEqual(wrote.slice(when).map(w=>w.role),['backup','main','mirror'])
 record('confirmed',{inOrder:wrote.slice(when).map(w=>w.role),main:restored.main.sha,backup:restored.backup.sha})
 return restored
}
let initial,receipt,restored,previous,sourceFile,ok=false,shutdown=false
try{
 if(!from){
  sourceFile=fileAt(exportFolder,'save')
  assert.deepEqual(sourceFile.receipt,lastLog('export').find(x=>x.tag==='complete').current)
  progress(sourceFile.receipt.main,true)
  record('verified-source-file',{sha:sourceFile.receipt.sha,bytes:sourceFile.receipt.bytes,nameHash:sourceFile.receipt.nameHash})
 }else assert(!exists(exportFolder))
 await launch()
 await ready(1)
 initial=await state('on-open',!fresh,!from&&!fresh)
 await gear(!from&&!fresh)
 if(fresh){
  assert.deepEqual(wrote.map(w=>w.role),['main','mirror'])
  restored=await selectAndRestore(sourceFile,initial)
  assert.deepEqual(restored,await state('after-reopen-settings',true,true))
 }else{
  if(!from){
   const {ms,stage:_,doc:__,tag,which,...after}=lastLog('restore').find(x=>x.which==='after-confirm-reload')
   assert.deepEqual(after,initial)
   assert.deepEqual(initial.main,sourceFile.receipt.main)
  }
  receipt=await saveToDisk('save',initial.main)
  if(!from){
   assert.equal(receipt.sha,sourceFile.receipt.sha)
   assert.notEqual(receipt.nameHash,sourceFile.receipt.nameHash)
   assert(read(sourceFile.file).equals(read(fileAt(downloadDir(output),'save').file)))
   previous=await saveToDisk('previous',initial.backup)
   assert.notEqual(previous.nameHash,receipt.nameHash)
   assert.equal(files(downloadDir(output)).length,2)
  }
  assert.deepEqual(await state('after-export',true,!from),initial)
  assert.deepEqual(wrote,[])
 }
 assert.equal(downloads,from?1:fresh?0:2)
 assert.equal(choosers,fresh?1:0)
 assert.equal(selected.length,choosers)
 assert.equal(nav,fresh?2:1)
 assert.equal(ctx.pages().length,1)
 assert.deepEqual(requests.sort(),Array(nav).fill(['shell','menu','css']).flat().sort())
 assert.deepEqual(errors,[])
 ok=true
}catch(e){
 const at=String(e.stack).split('\n').filter(s=>s.includes('dom.mjs:')).map(s=>s.split('dom.mjs:').pop().replaceAll(')',''))
 record('halt',{code:e.name,reason:sha(e.message),at})
 console.error(e);process.exitCode=2
}finally{
 if(ctx){
  const b=ctx.browser()
  await ctx.close()
  shutdown=!b.isConnected()&&page.isClosed()
  record('closed',{disconnected:!b.isConnected(),closed:page.isClosed(),errors:errors.length})
 }
}
if(ok){
 assert(shutdown&&!errors.length)
 if(!from)assert.deepEqual(fileAt(exportFolder,'save').receipt,sourceFile.receipt)
 if(receipt)assert.deepEqual(fileAt(downloadDir(output),'save').receipt,receipt)
 if(previous)assert.deepEqual(fileAt(downloadDir(output),'previous').receipt,previous)
 record('complete',{current:receipt,previous,closed:shutdown,requests,nav,taps:inputs.length/3,writes:wrote.length,downloads,
   choosers,sourceFileRetained:!from,settingsOnly:true,physicalOSPicker:false,game:false,actualRevisit:false})
 console.log(stage,'closed and checked')
}
