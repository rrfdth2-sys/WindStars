// Isolated no-WebGL Chromium menus. Only the test copy of the boot route gets an HTML+JS fixture.
// The game SaveBook, file, and menu logic come from the corresponding pinned source tree.
import {readFileSync as read,writeFileSync as write,readdirSync as ls,existsSync as exists} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [w,browser,mode]=process.argv.slice(2)
assert(['before','after'].includes(mode))
const after=mode==='after',sha=b=>createHash('sha256').update(b).digest('hex')
const ref=JSON.parse(read(join(w,'inputs.json'))),started=Date.now()
assert.equal(sha(read(browser)),ref.binary)
const es=createRequire(import.meta.url)(join(w,'candidate/coach/node_modules/esbuild/lib/main.js'))
const home=join(w,'dom-'+mode),oldHome=join(w,'dom-old')
const report={scope:'isolated Chromium DOM, synthetic single star via record(), no full game, no GPU, no player files',mode,runs:[]}
const dest=join(w,'dom-'+mode+'.json')
assert(!exists(dest)&&!exists(home))
const save=()=>write(dest,JSON.stringify(report,null,1)+'\n')
const base='https://appassets.androidplatform.net/index.html',endpoint=new URL('/__windstars_installed_build.json',base).href
const prefix='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
const keys={main:prefix+'windstars.save.2',mirror:prefix+'wind-stars-v1',backup:prefix+'windstars.backup.import'}
const hash=b=>({size:Buffer.byteLength(b),sha256:sha(b)})
const replace=(s,b,a)=>{assert.equal(s.split(b).length,2);return s.replace(b,()=>a)}
const exact=(name,obj)=>{const v=JSON.parse(obj);assert.equal(v.kind,'windstars-save');assert.equal(sha(v.payload),v.sha256)
 const data=JSON.parse(v.payload);assert.equal(data.saveSchemaVersion,2);assert.equal(data.worldId,'windstars')
 return {name,file:hash(obj),body:hash(v.payload),unlocked:data.unlocked.length,stars:data.stars.length}}
const exported=dir=>{const fs=ls(dir).filter(n=>/^WindStars-save-[0-9a-f]{32}\.json$/.test(n));assert.equal(fs.length,1);return join(dir,fs[0])}
const oldDir=join(oldHome,'Downloads','WindStars','Save-QA-20270101')
const wanted='导入存档 · 1 个观景点 / 1 枚星光。当前进度将先备份。'
const failed='操作未完成 · Error: 存档校验失败',cancelled='未变更'
const bad=join(w,'broken.json'),big=join(w,'oversize.json')
if(!after){
 write(bad,'{"kind":"windstars-save"}',{flag:'wx'})
 write(big,Buffer.alloc(1048577,32),{flag:'wx'})
}
const original=after?JSON.parse(read(join(w,'dom-before.json'))):null
const sample=()=>exact('seat',read(exported(oldDir)))
if(after){assert.equal(original.result,'REPRODUCED');assert.deepEqual(original.download,sample())}
async function fixture(side){
 const old=side==='Seat'
 const app=join(w,side),dir=old?oldHome:home,code=after?join(w,'candidate/coach'):app
 const launcher=after?'desktop.mjs':'save-qa.mjs'
 const launch=read(join(app,launcher),'utf8')
 const html=read(join(app,'web/index.html'),'utf8')
 const first=html.match(/src="\.\/(assets\/index-[^"]+\.js)"/)[1]
 const entry=after?JSON.parse(read(join(w,'build.json'))).index:first
 const shell=html.replace(/<link rel="modulepreload"[^>]*>/g,'').replace(first,entry)
 const contents=[
  "import {manage} from './src/core/manage';",
  "import {record,STAR_IDS} from './src/core/save';",
  "import {localRailCandidateStorage} from './src/core/m02-save-scope';",
  "import {prepareV2Copy} from './src/core/u01-v2-copy';",
  "const db=localRailCandidateStorage(localStorage,'windstars.mirror-perf.127k.');",
  "const slot=prepareV2Copy(db,location.href),book=slot.book;slot.confirm(true,[],null);",
  old?"record(book.data.stars,STAR_IDS[0]);":"",
  "if(!book.persist())throw Error('fixture save failed');",
  "manage({packs:[],slots:[],writable:true},book,{points:[]},()=>book.persist(),()=>{});",
  "const el=id=>document.getElementById(id);",
  "el('settings').onclick=()=>document.querySelector('dialog').showModal();",
  "el('close').onclick=()=>document.querySelector('dialog').close();",
  "el('loading').remove();document.body.dataset.ready='1';",
  "for(const kind of ['click','change'])document.addEventListener(kind,e=>{const a=e.target;if(a.matches('button,summary,#saveFile'))console.log('MENU '+JSON.stringify([kind,a.id||a.dataset.action||a.tagName,e.isTrusted]))},true);",
  // Test timing only. The controlled read returns the original File.text bytes unchanged.
  "window.holdRead=()=>{const real=File.prototype.text;File.prototype.text=async function(){File.prototype.text=real;await new Promise(r=>{window.releaseRead=r});return real.call(this)}};",
  // Only the conflict test uses a second SaveBook owning the same throwaway destination.
  "window.concurrentWrite=()=>{const other=prepareV2Copy(db,location.href);other.confirm(true,[],null);record(other.book.data.stars,STAR_IDS[1]);if(!other.book.persist())throw Error('conflict fixture failed')};"
 ].join('\n')
 const js=es.buildSync({stdin:{contents,resolveDir:code,loader:'ts'},metafile:true,write:false,bundle:true,format:'iife',target:'es2022',platform:'browser',define:{'import.meta.env':JSON.stringify({VITE_WS_M02_UNIFIED:'1',VITE_WS_U01_V2_COPY:'1'})}})
 assert.equal(Object.keys(js.metafile.inputs).filter(n=>n.endsWith('.ts')).length,7)
 const stem='only-'+mode
 write(join(app,stem+'.html'),shell,{flag:'wx'})
 write(join(app,stem+'.js'),js.outputFiles[0].contents,{flag:'wx'})
 let adapter=replace(launch,'return route.fulfill({status:200,body,contentType:',"return route.fulfill({status:200,body:f.name==='index.html'?read(join(root,'"+stem+".html')):f.name==="+JSON.stringify(entry)+"?read(join(root,'"+stem+".js')):body,contentType:")
 adapter=replace(adapter,'timeout:720000','timeout:16000')
 write(join(app,stem+'.mjs'),adapter,{flag:'wx'})
 const api=await import(pathToFileURL(join(app,stem+'.mjs')))
 const row={side,launcher:sha(launch),entry,source:sha(read(join(code,'src/core/manage.ts'))),fixture:sha(js.outputFiles[0].contents),adapter:sha(adapter),events:[],checkpoints:[],unexpected:0,http:[],downloads:0,navigations:0}
 report.runs.push(row);save()
 const clock=()=>Date.now()-started
 let ctx
 try{
  assert(!exists(dir))
  const boot=await api.openWorld({test:{directory:dir,browser,viewport:{width:1280,height:800},args:['--disable-gpu','--disable-webgl','--disable-dev-shm-usage','--disable-background-networking']}})
  ctx=boot.ctx
  const {page,errors}=boot
  assert(boot.fresh&&page.url()===base)
  row.browser=ctx.browser().version()
  page.setDefaultTimeout(9000)
  page.on('console',e=>{if(e.text().startsWith('MENU '))row.events.push([clock(),...JSON.parse(e.text().slice(5))])})
  page.on('framenavigated',f=>{if(f===page.mainFrame()){assert.equal(f.url(),base);row.navigations++}})
  page.on('download',()=>row.downloads++)
  page.on('request',req=>{
   if(new URL(req.url()).origin!==new URL(base).origin||req.method()!=='GET')row.unexpected++
   const t=req.headers()['x-windstars-save']
   if(t){
    assert.equal(req.postDataBuffer(),null)
    assert.equal(req.url(),endpoint)
    row.http.push(t==='WindStars-save.json'?'save':t==='WindStars-previous.json'?'previous':t==='WindStars-perf.json'?'other':'receipt')
   }
  })
  const one=sel=>page.locator(sel)
  const click=sel=>one(sel).click()
  const show=async()=>{await click('#settings');await click('#content > summary');assert(await one('#importSave').isVisible())}
  const status=async part=>{await page.waitForFunction(part=>document.querySelector('#packStatus').textContent.includes(part),part);return one('#packStatus').innerText()}
  const digest=async()=>{
   const {names,values}=await page.evaluate(keys=>({names:Object.keys(localStorage),values:Object.fromEntries(Object.entries(keys).map(([k,v])=>[k,localStorage.getItem(v)]))}),keys)
   const expected=Object.values(keys).filter(k=>k!==keys.backup||values.backup)
   assert.deepEqual(names.sort(),expected.sort())
   const r=JSON.parse(values.main)
   return {main:hash(values.main),mirror:hash(values.mirror),backup:values.backup&&hash(values.backup),stars:r.stars.length,ids:sha(JSON.stringify(r.stars))}
  }
  const snap=async label=>{
   const x=await page.evaluate(()=>{
    const $=s=>document.querySelector(s),yes=$('#previewPack [data-action=confirm]')
    return {status:$('#packStatus').textContent.trim(),preview:$('#previewPack p')?.textContent||'',yes:yes?.innerText||'',visible:!!yes?.checkVisibility({visibilityProperty:true,opacityProperty:true})&&!!yes?.getClientRects().length,enabled:!$('#importSave').disabled,selected:$('#saveFile').files.length}
   })
   const event={label,ms:clock(),...x,stored:await digest()}
   row.checkpoints.push(event);save();return event
  }
  const choose=async file=>{
   const event=page.waitForEvent('filechooser')
   await click('#importSave')
   const picker=await event
   assert(!picker.isMultiple())
   await picker.setFiles(file)
  }
  const waitPreview=async()=>{await one('#previewPack [data-action="confirm"]').waitFor({state:'visible'})}
  const cancel=async()=>{await click('#previewPack [data-action="cancel"]');await status(cancelled)}
  const yes='#previewPack [data-action="confirm"]'
  const seed=await digest()
  assert(!seed.backup&&seed.stars===+old)
  await show()
  const before=await snap('initial')
  assert(!before.visible&&before.enabled&&!(await one('#exportPrevious').isVisible()))
  if(old){
   assert(!exists(oldDir))
   const dl=page.waitForEvent('download')
   await click('#exportSave')
   await dl;await status('存档已保存')
   assert.deepEqual((await snap('old-export')).stored,seed)
   report.download=sample()
   assert.deepEqual(report.download.body,seed.main)
   assert(report.download.stars===1&&report.download.unlocked===1)
   assert.deepEqual(row.http,['save','receipt'])
   assert.equal(row.downloads,1)
  }else{
   const input=exported(oldDir)
   const initial=sha(read(input))
   const vacant=(r,msg)=>{
    assert(!r.visible&&!r.preview&&!r.yes&&r.enabled&&!r.selected)
    assert.equal(r.status,msg);assert.deepEqual(r.stored,seed)
   }
   const valid=(r,msg)=>{
    assert(r.visible&&r.preview===wanted&&r.yes==='恢复并重启'&&r.enabled&&!r.selected)
    assert.equal(r.status,msg);assert.deepEqual(r.stored,seed)
   }
   await choose(bad);await status('存档校验失败');vacant(await snap('invalid'),failed)
   await choose(input);await waitPreview();valid(await snap('valid-after-invalid'),after?'':failed)
   await cancel();vacant(await snap('user-cancelled'),cancelled)
   await choose(input);await waitPreview();valid(await snap('valid-after-cancel'),after?'':cancelled)
   await choose(big);await status('存档超过');vacant(await snap('oversize'),'操作未完成 · Error: 存档超过 1 MiB')
   await choose(input);await waitPreview();valid(await snap('valid-after-size'),after?'':'操作未完成 · Error: 存档超过 1 MiB')
   await cancel()
   // Separate controlled-latency negative. Never pass this off as a timed in-game race.
   await page.evaluate(()=>window.holdRead())
   await choose(input)
   await page.waitForFunction(()=>typeof window.releaseRead==='function')
   const held=await snap('original-read-pending')
   assert.equal(held.status,cancelled);assert(!held.visible&&!held.selected);assert.deepEqual(held.stored,seed)
   let pickers=0
   const seen=()=>pickers++
   page.on('filechooser',seen)
   if(!after){
    assert(held.enabled)
    await choose(bad)
    const pending=await snap('later-selection-ignored')
    assert.equal(pickers,1);assert(!pending.visible&&pending.selected===1)
   }else{
    assert(!held.enabled)
    const r=await one('#importSave').boundingBox();assert(r)
    await page.mouse.click(r.x+r.width/2,r.y+r.height/2)
    assert.equal(pickers,0)
    const guarded=await snap('busy-refuses-second-picker')
    assert(!guarded.visible&&!guarded.enabled&&!guarded.selected);assert.deepEqual(guarded.stored,seed)
   }
   page.off('filechooser',seen)
   await page.evaluate(()=>window.releaseRead())
   await waitPreview()
   const finish=await snap('slow-read-finished')
   if(after)valid(finish,'')
   else assert(finish.visible&&finish.selected===1&&finish.preview===wanted&&finish.status===cancelled)
   row.whileReading={controlled:true,secondPickers:pickers,selectedAtEnd:finish.selected}
   assert.equal(sha(read(input)),initial)
   assert(!row.downloads&&!row.unexpected&&!row.http.length&&!row.navigations)
   assert.deepEqual(await digest(),seed)
   if(after){
    const outDir=join(dir,'Downloads','WindStars','Desktop-DryBank-P1')
    assert(!exists(outDir))
    const ready=page.waitForEvent('domcontentloaded')
    await click(yes)
    await ready
    await page.waitForFunction(()=>document.body.dataset.ready==='1')
    assert.equal(row.navigations,1)
    await show()
    const reloaded=await snap('confirmed-reload')
    assert(!reloaded.visible&&!reloaded.selected&&reloaded.enabled)
    assert(!reloaded.status.includes('失败')&&!reloaded.status.includes('未变更'))
    assert.equal(reloaded.stored.stars,1)
    assert.deepEqual(reloaded.stored.main,original.download.body)
    assert.deepEqual(reloaded.stored.backup,seed.main)
    assert.deepEqual(reloaded.stored.mirror,original.runs[0].checkpoints[0].stored.mirror)
    assert(await one('#exportPrevious').isVisible())
    assert(!exists(outDir))
    const ask=name=>page.evaluate(async name=>{
      const r=await fetch('/__windstars_installed_build.json',{headers:{'X-WindStars-Save':name},mode:'same-origin',credentials:'omit',cache:'no-store'})
      return r.headers.get('X-WindStars-Save')
    },name)
    const name='WindStars-save.json', previous='WindStars-previous.json'
    row.denied=[await ask(name),await ask(previous),await ask('WindStars-perf.json')]
    assert.deepEqual(row.denied,['unavailable','unavailable','unavailable'])
    const n=row.http.length
    await one('#exportSave').evaluate(el=>el.click())
    await status('请直接点按存档导出按钮')
    assert(!exists(outDir)&&!row.downloads&&row.http.length===n)
    const rejected=await snap('script-cannot-export')
    assert.deepEqual(rejected.stored,reloaded.stored)
    // Only an actual, visible button click may acquire a fresh download ticket.
    const download=async(key,role,want)=>{
     const dl=page.waitForEvent('download')
     await click(key)
     const item=await dl,file=item.suggestedFilename()
     assert(new RegExp('^WindStars-'+role+'-[0-9a-f]{32}\\.json$').test(file))
     assert(item.url().startsWith('blob:https://appassets.androidplatform.net/'))
     await status('存档已保存')
     assert.equal(await ask(file),'unavailable')
     const p=join(outDir,file)
     const saved=exact(role,read(p))
     assert.deepEqual(saved.body,want)
     assert.equal(await ask(role==='save'?name:previous),'unavailable')
     assert.deepEqual((await snap('download-'+role)).stored,reloaded.stored)
     return {p,saved}
    }
    const back=await download('#exportPrevious','previous',seed.main)
    assert(!back.saved.stars)
    const live=await download('#exportSave','save',reloaded.stored.main)
    assert.equal(live.saved.stars,1)
    assert.equal(sha(read(live.p)),initial)
    assert.equal(ls(outDir).length,2)
    // Reserve the ticket's newly randomized path in this private test directory.
    const marker=Buffer.from('reserved desktop QA path')
    let reserved
    page.once('download',d=>{
     const fn=d.suggestedFilename()
     assert(/^WindStars-save-[0-9a-f]{32}\.json$/.test(fn))
     reserved=join(outDir,fn)
     assert(!exists(reserved))
     write(reserved,marker,{flag:'wx',mode:0o600})
    })
    await click('#exportSave')
    await status('未确认文件保存')
    assert.equal(row.downloads,3)
    const collision=await snap('reserved-path-visible-failure')
    assert.deepEqual(collision.stored,reloaded.stored)
    assert(read(reserved).equals(marker)&&ls(outDir).length===3)
    assert.deepEqual(exact('previous',read(back.p)),back.saved)
    assert.deepEqual(exact('save',read(live.p)),live.saved)
    row.saved=[back.saved,live.saved];row.noClobber=true
    // A new save preview may not mask an unrelated write failure.
    await choose(input);await waitPreview()
    const unrelated=await snap('keep-separate-download-error')
    assert.equal(unrelated.status,collision.status)
    assert(unrelated.visible&&unrelated.preview===wanted)
    assert.deepEqual(unrelated.stored,reloaded.stored)
    await cancel()
    await choose(input);await waitPreview()
    const validAgain=await snap('second-preview')
    assert(validAgain.visible&&validAgain.status===''&&validAgain.preview===wanted)
    assert.deepEqual(validAgain.stored,reloaded.stored)
    // Genuine original compare-before-write check against a second test SaveBook.
    await page.evaluate(()=>window.concurrentWrite())
    const changed=await snap('other-test-writer')
    assert(changed.stored.stars===2&&changed.stored.main.sha256!==reloaded.stored.main.sha256)
    assert.deepEqual(changed.stored.backup,seed.main)
    await click(yes);await status('另一页面已保存，请刷新')
    const conflict=await snap('conflicting-restore-blocked')
    assert.equal(conflict.status,'操作未完成 · Error: 另一页面已保存，请刷新')
    assert(conflict.visible&&conflict.preview===wanted)
    assert.deepEqual(conflict.stored,changed.stored)
    assert.equal(row.navigations,1)
    assert.equal(sha(read(input)),initial)
    assert.equal(row.events.filter(([,t,k,tr])=>t==='click'&&k==='exportSave'&&!tr).length,1)
    assert.equal(row.events.filter(([,t,k,tr])=>t==='click'&&k==='exportSave'&&tr).length,2)
    assert.equal(row.events.filter(([,t,k,tr])=>t==='click'&&k==='exportPrevious'&&tr).length,1)
    assert(row.http.filter(t=>t==='other').length===1)
    row.conflictPreserved=true
   }
  }
  assert.deepEqual(errors,[])
  assert(!row.unexpected)
  assert(row.events.some(([,t,k,tr])=>t==='click'&&k===(old?'exportSave':'importSave')&&tr))
  assert(row.events.every(([,t,k,tr])=>tr||((k==='saveFile'||(after&&k==='exportSave'))&&t==='click')))
  if(!old){
   const count=k=>row.events.filter(([,t,key,tr])=>t==='click'&&key===k&&tr).length
   assert.equal(count('importSave'),row.events.filter(([,t,k,tr])=>t==='change'&&k==='saveFile'&&tr).length)
   assert.equal(count('confirm'),after?2:0)
   assert.equal(row.navigations,after?1:0)
  }
  row.errors=errors;save()
 }finally{if(ctx){await ctx.close();row.closed=!ctx.browser()?.isConnected();assert(row.closed)}save()}
}
try{
 if(!after)await fixture('Seat')
 await fixture('DryBank')
 assert.deepEqual(sample(),after?original.download:report.download)
 report.elapsed=Date.now()-started;report.result=after?'PASS DOM ONLY':'REPRODUCED'
 save();console.log(report.result)
}catch(e){report.failure=String(e?.message||e).slice(0,106).replace(/[\/][^ ]+/g,'<local>');save();throw e}
