// Test-only DOMs. Runs exact source functions over the same launcher receipt and browser download callbacks.
// The throwaway HTML and startup script are never included with the QA overlay.
import {readFileSync as read,writeFileSync as write,readdirSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [tmp,esbuildPath,browser,dest]=process.argv.slice(2)
const es=createRequire(import.meta.url)(esbuildPath),sha=b=>createHash('sha256').update(b).digest('hex')
const report={result:'INCOMPLETE',scope:'Isolated Chromium DOMs, real SaveBook/manager/files modules, synthetic single star, no game boot or WebGL. Separate test profiles. Import preview and cancel only.',runs:[]}
const save=()=>write(dest,JSON.stringify(report,null,1)+'\n')
const base='https://appassets.androidplatform.net/index.html'
const directory=join(tmp,'Seat-test','Downloads','WindStars','Save-QA-20270101')
const prefix='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
const keys=[prefix+'windstars.save.2',prefix+'wind-stars-v1'].sort()
const inject=(src,a,b)=>{assert.equal(src.split(a).length,2);return src.replace(a,b)}
let input,exported,stock
for(const side of ['Seat','DryBank']){
 const app=join(tmp,side),dir=join(tmp,side+'-test'),old=side==='Seat'
 assert(!existsSync(dir))
 const html=read(join(app,'web/index.html'),'utf8')
 const entry=html.match(/src="\.\/(assets\/index-[^"]+\.js)"/)[1]
 const shell=html.replace(/<link rel="modulepreload"[^>]*>/g,'')
 const fixture=[
   "import {manage} from './src/core/manage';",
   "import {record,STAR_IDS} from './src/core/save';",
   "import {localRailCandidateStorage} from './src/core/m02-save-scope';",
   "import {prepareV2Copy} from './src/core/u01-v2-copy';",
   "if(localStorage.length||sessionStorage.length)throw Error('expected empty QA profile');",
   "const slot=prepareV2Copy(localRailCandidateStorage(localStorage,'windstars.mirror-perf.127k.'),location.href);",
   "const book=slot.book;slot.confirm(true,[],null);",
   old?"record(book.data.stars,STAR_IDS[0]);":"", // Only a synthetic progress specimen in the isolated test page.
   "if(!book.persist())throw Error('fixture persistence failed');",
   "manage({packs:[],slots:[],writable:true},{BOOK},{points:[]},()=>book.persist(),()=>{});".replace('{BOOK}','book'),
   "const el=id=>document.getElementById(id);",
   "el('settings').onclick=()=>document.querySelector('dialog').showModal();",
   "el('close').onclick=()=>document.querySelector('dialog').close();",
   "document.getElementById('loading').remove();document.body.dataset.ready='1';",
   "globalThis.qaLog=[];document.addEventListener('click',e=>{if(e.target instanceof HTMLButtonElement||e.target.tagName==='SUMMARY')globalThis.qaLog.push([e.target.id||e.target.dataset.action||e.target.tagName,e.isTrusted])},true);"
 ].join('\n')
 const js=es.buildSync({stdin:{contents:fixture,resolveDir:app,loader:'ts'},metafile:true,write:false,bundle:true,format:'iife',target:'es2022',platform:'browser',define:{'import.meta.env':JSON.stringify({VITE_WS_M02_UNIFIED:'1',VITE_WS_U01_V2_COPY:'1'})}})
 const emitted=js.outputFiles[0].contents
 assert.equal(Object.keys(js.metafile.inputs).filter(k=>k.endsWith('.ts')).length,7)
 write(join(app,'fixture.html'),shell)
 write(join(app,'fixture.js'),emitted)
 const launch=read(join(app,'save-qa.mjs'),'utf8')
 let adapter=inject(launch,'return route.fulfill({status:200,body,contentType:',"return route.fulfill({status:200,body:f.name==='index.html'?read(join(root,'fixture.html')):f.name==="+JSON.stringify(entry)+"?read(join(root,'fixture.js')):body,contentType:")
 adapter=inject(adapter,'timeout:720000','timeout:12000')
 write(join(app,'test-only.mjs'),adapter)
 assert(!launch.includes('fixture')&&!launch.includes('qaLog'))
 const api=await import(pathToFileURL(join(app,'test-only.mjs')))
 const result={side,launcher:sha(launch),fixture:sha(emitted),adapter:sha(adapter),stockHTML:sha(html),http:[],exportEvents:0,unexpectedRequests:0}
 report.runs.push(result);save()
 let ctx
 try{
  const boot=await api.openWorld({test:{directory:dir,browser,viewport:{width:1280,height:800},args:['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage','--disable-background-networking']}})
  ctx=boot.ctx
  const {page,errors}=boot
  assert(boot.fresh&&page.url()===base)
  result.version=ctx.browser().version()
  page.setDefaultTimeout(5500)
  page.on('request',req=>{
    if(new URL(req.url()).origin!==new URL(base).origin||req.method()!=='GET')result.unexpectedRequests++
    const t=req.headers()['x-windstars-save']
    if(t){
     assert.equal(req.postDataBuffer(),null)
     assert.equal(req.url(),new URL('/__windstars_installed_build.json',base).href)
     result.http.push(t==='WindStars-save.json'?'request':t==='WindStars-previous.json'?'previous':t==='WindStars-perf.json'?'other':'receipt')
    }
  })
  page.on('download',()=>result.exportEvents++)
  const click=id=>page.locator(id).click()
  const digest=async()=>page.evaluate(async keys=>{
    const entries=Object.keys(localStorage).sort()
    if(JSON.stringify(entries)!==JSON.stringify(keys))throw Error('unexpected stored keys')
    const pairs=[]
    for(const k of keys){
     const s=localStorage.getItem(k)
     const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))
     pairs.push({role:k.endsWith('save.2')?'main':'mirror',size:new TextEncoder().encode(s).length,sha256:Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')})
    }
    return pairs
  },keys)
  result.before=await digest()
  await click('#settings')
  await click('#content > summary')
  assert(await page.locator('#exportSave').isVisible()&&await page.locator('#importSave').isVisible())
  assert(!await page.locator('#exportPrevious').isVisible())
  const message=async part=>{await page.waitForFunction(part=>document.querySelector('#packStatus').textContent.includes(part),part);return await page.locator('#packStatus').innerText()}
  const ask=value=>page.evaluate(async v=>{const r=await fetch('/__windstars_installed_build.json',{headers:{'X-WindStars-Save':v},mode:'same-origin',cache:'no-store',credentials:'omit'});return r.headers.get('X-WindStars-Save')},value)
  if(old){
   assert(!existsSync(directory))
   result.unrequested=await ask('WindStars-save.json')
   result.diagnostic=await ask('WindStars-perf.json')
   assert.equal(result.unrequested,'unavailable')
   assert.equal(result.diagnostic,'unavailable')
   const before=result.http.length
   await page.locator('#exportSave').evaluate(el=>el.click())
   result.scriptClick=await message('请直接点按存档导出按钮')
   assert(result.http.length===before&&!existsSync(directory)&&!result.exportEvents)
   const download=page.waitForEvent('download')
   await click('#exportSave')
   const item=await download
   const suggested=item.suggestedFilename()
   assert(/^WindStars-save-[a-f0-9]{32}\.json$/.test(suggested)&&item.url().startsWith('blob:https://appassets.androidplatform.net/'))
   result.saved=await message('存档已保存')
   assert.deepEqual(readdirSync(directory),[suggested])
   input=join(directory,suggested)
   const data=read(input)
   exported=sha(data)
   const file=JSON.parse(data)
   assert(data.length>0&&data.length<=1048576&&file.kind==='windstars-save'&&sha(file.payload)===file.sha256)
   const payload=JSON.parse(file.payload)
   assert.deepEqual(payload.stars,['windstars.base.star.001'])
   assert.equal(file.sha256,result.before.find(x=>x.role==='main').sha256)
   report.download={bytes:data.length,sha256:exported,payloadSha256:file.sha256,kind:file.kind,schema:payload.saveSchemaVersion,stars:payload.stars.length,unlocked:payload.unlocked.length}
   result.consumed=await ask(suggested)
   assert.equal(result.consumed,'unavailable')
   result.reuseClick=await ask('WindStars-save.json')
   assert.equal(result.reuseClick,'unavailable')
   // Reproduce a path collision without overwriting any existing file. QA only.
   const collision=Buffer.from('reserved by isolated QA')
   let reserved
   page.once('download',next=>{
     assert(/^WindStars-save-[a-f0-9]{32}\.json$/.test(next.suggestedFilename()))
     reserved=join(directory,next.suggestedFilename())
     assert.notEqual(reserved,input)
     write(reserved,collision,{flag:'wx',mode:0o600})
   })
   await click('#exportSave')
   result.collision=await message('未确认文件保存')
   assert.equal(result.exportEvents,2)
   assert(read(reserved).equals(collision)&&sha(read(input))===exported&&readdirSync(directory).length===2)
   result.noClobber=true
  }else{
   assert(sha(read(input))===exported&&report.survivedClose)
   const choose=page.waitForEvent('filechooser')
   await click('#importSave')
   const picker=await choose
   assert(!picker.isMultiple())
   await picker.setFiles(input)
   const yes=page.locator('#previewPack [data-action="confirm"]')
   await yes.waitFor({state:'visible'})
   result.confirmLabel=await yes.innerText()
   result.preview=await page.locator('#previewPack p').innerText()
   assert(result.preview.includes('1 个观景点 / 1 枚星光')&&result.preview.includes('当前进度将先备份')&&result.confirmLabel==='恢复并重启')
   assert.deepEqual(await digest(),result.before)
   await click('#previewPack [data-action="cancel"]')
   result.cancel=await message('未变更')
   assert(!await yes.isVisible()&&result.exportEvents===0&&!result.http.length&&!existsSync(join(dir,'Downloads')))
   report.restore='NOT RUN by scope: preview and cancel only'
  }
  result.after=await digest()
  assert.deepEqual(result.after,result.before)
  result.events=await page.evaluate(()=>window.qaLog)
  assert.equal(result.events.filter(([id,trusted])=>id==='exportSave'&&trusted).length,old?2:0)
  assert.equal(result.events.filter(([id,trusted])=>id==='importSave'&&trusted).length,old?0:1)
  assert.deepEqual(errors,[])
  assert.equal(result.unexpectedRequests,0)
  save()
 }finally{
  if(ctx)await ctx.close()
 }
 if(old){assert(sha(read(input))===exported);report.survivedClose=true}
 result.closed=true
 save()
}
assert(sha(read(input))===exported)
report.result='PASS DOM ONLY'
save()
console.log('PASS isolated DOM',report.download.bytes,report.runs[1].preview)
