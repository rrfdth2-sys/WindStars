// Bound test of the packaged UI + download handler, without a game loop, GPU or user data.
import {readFileSync as read,mkdtempSync,rmSync,readdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const root=resolve(process.argv[2],'app'),browser=resolve(process.argv[3])
const text=n=>read(join(root,n),'utf8')
const sha=s=>createHash('sha256').update(s).digest('hex')
const launcher=pathToFileURL(join(root,'trace.mjs'))
const {entry,validate}=await import(launcher.href)
const {handleTrace}=await import(new URL('./save-trace.mjs',launcher))
const {chromium}=createRequire(launcher)('./runtime/index.js')
const list=validate()
assert.equal(list.length,101)
const code=text('trace/assets/index-Dwu4ngRO.js'),runner=text('trace.mjs')
function between(s,a,b){
  const i=s.indexOf(a),j=s.indexOf(b,i+a.length)
  assert(i>=0&&j>i&&s.lastIndexOf(a)===i)
  return s.slice(i,j)
}
const adapter=between(code,'function Xf()','const y5=x0.features')
const panel=between(code,'function Hf(n,l,t){','const w=n.step,M=n.physicsPipeline')+'}'
assert(panel.endsWith('globalThis.__wsF=L;}'))
const quality=between(runner,"const menu=document.querySelector('dialog'),quality=", '      });')
const bindings='const '+between(code,'M0="windstars"','function j3(')
const book=between(code,'const k3="wind-stars-v1"','const Fp={ox')
const copy=between(code,'const rw="windstars.m02-through."','const Jn=new km')
const open=between(code,'const l=dw(L6(localStorage,',',t=l?.book')
const checkSave=bindings+book+copy+open+';l.confirm(true,[],null);return l.book.writable'
const pageHTML=text('trace/index.html').replace(/<script[^>]*><\/script>/g,'').replace(/<link rel="modulepreload"[^>]+>/g,'')
const style=list.find(f=>f.name.endsWith('.css')&&pageHTML.includes(f.name))
assert(style&&!pageHTML.includes('<script'))
const tmp=mkdtempSync(join(tmpdir(),'w01-dom-')),exportDir=join(tmp,'out')
const counts={written:0,denied:0}
console.log=(...v)=>{if(String(v[0]).includes('已保存本机记录'))counts.written++}
console.warn=(...v)=>{if(String(v[0]).includes('未能写入'))counts.denied++}
let ctx
try{
  ctx=await chromium.launchPersistentContext(join(tmp,'empty'),{executablePath:browser,headless:true,
    viewport:{width:1280,height:720},serviceWorkers:'block',offline:true,acceptDownloads:true,
    args:['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage','--disable-background-networking']})
  const page=ctx.pages()[0]??await ctx.newPage()
  const errors=[],blocked=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.setDefaultTimeout(4500)
  await ctx.route('**/*',async route=>{
    const url=route.request().url()
    if(url===entry)return route.fulfill({body:pageHTML,contentType:'text/html; charset=utf-8'})
    if(url===new URL(style.name,entry).href)return route.fulfill({body:text('trace/'+style.name),contentType:'text/css'})
    blocked.push(new URL(url).pathname)
    return route.abort()
  })
  await page.goto(entry,{waitUntil:'load'})
  const storage=await page.evaluate(fn=>{
    if(localStorage.length!==0)throw Error('not empty')
    const prefix='windstars.drybank876.wintrace1.'
    const suffix='windstars.u01-g-m02-unified-copy-v2.windstars.save.2'
    const names=['windstars.save.2','wind-stars-v1','windstars.backup.pre2','windstars.backup.import',suffix,
      ...['windstars.mirror-perf.127k.','windstars.cloudbrook876.','windstars.drybank876.trace1.'].flatMap(p=>[p+suffix,p+'windstars.save.2',p+'m02-unified-yard.park.v1'])]
    for(const [i,n] of names.entries())localStorage.setItem(n,'QA-'+i)
    const ops=[]
    const store={get length(){return localStorage.length},key:i=>localStorage.key(i)}
    for(const k of ['getItem','setItem','removeItem'])store[k]=(...a)=>{ops.push([k,a[0]]);return localStorage[k](...a)}
    const open=new Function('localStorage',fn)
    const initial=open(store),value=localStorage.getItem(prefix+suffix),again=open(store)
    return {initial,again,created:!!value&&value===localStorage.getItem(prefix+suffix),
      references:names.length,untouched:names.every((n,i)=>localStorage.getItem(n)==='QA-'+i),
      calls:ops.length,oldValueAccess:ops.filter(([k,n])=>!n.startsWith(prefix)).length,
      writes:ops.filter(o=>o[0]==='setItem').length,enumeratesNamesForFiltering:true}
  },checkSave)
  assert(storage.initial&&storage.again&&storage.created&&storage.untouched&&storage.oldValueAccess===0&&storage.writes===1)
  // A DOM fixture using the shipped HTML + CSS. Only local settings dialog open/close and test observations are provided.
  await page.evaluate(()=>{
    document.getElementById('loading').remove()
    document.body.dataset.ready='1'
    document.getElementById('settings').onclick=()=>document.querySelector('dialog').showModal()
    document.getElementById('close').onclick=()=>document.querySelector('dialog').close()
    window.qaClicks=[]
    document.addEventListener('click',e=>{
      if(e.target.closest('#ws-full-perf'))window.qaClicks.push([e.target.id,e.isTrusted])
    },true)
  })
  await page.evaluate(quality=>new Function(quality)(),quality)
  const settings=await page.evaluate(()=>({quality:document.querySelector('#quality').value,
    index:document.querySelector('#quality').selectedIndex,adaptive:document.querySelector('#adaptive').checked,closed:!document.querySelector('dialog').open}))
  assert(settings.index===2&&!settings.adaptive&&settings.closed)
  await page.evaluate(body=>new Function(body)(),adapter+'\n'+panel+
    '\nHf({colliders:{len:()=>0}},{domElement:document.querySelector("#world"),getPixelRatio:()=>1,getContext:()=>null},()=>({region:"QA-DOM-only",xyz:null,layer:null,quality:2,adaptive:false}))')
  const button=id=>page.locator('#'+id)
  const run=button('ws-full-perf-run'),land=button('ws-frame-land'),save=button('ws-perf-export'),hint=button('ws-perf-hint')
  const show=button('ws-frame-show'),raw=button('ws-full-perf-raw')
  assert.equal(await run.innerText(),'记录 10 秒')
  assert.equal(await button('ws-frame-gpu').innerText(),'GPU 计时关')
  assert(!await save.isVisible()&&!await raw.isVisible()&&!await page.evaluate(()=>window.__wsF.running))
  await run.evaluate(b=>b.click())
  assert(!await page.evaluate(()=>window.__wsF.running))
  const tick=()=>page.evaluate(()=>{
    const d=window.__wsF,t=performance.now()
    d.begin(t,t,0,1/60,'atlas')
    d.end(0,0,1)
  })
  await run.click()
  assert(await page.evaluate(()=>window.__wsF.running))
  await tick()
  await new Promise(resolve=>setTimeout(resolve,10050))
  await tick()
  await save.waitFor({state:'visible'})
  await show.click()
  assert(await raw.isVisible())
  const content=await raw.inputValue(),j=JSON.parse(content)
  assert(j.status==='complete'&&j.elapsedMs>=10000&&j.frames.length===2&&j.targetMs===10000&&j.reason==='manual')
  assert(j.recorder==='D876-W01'&&!j.support.gpuRequested&&j.frames.every(f=>f.region==='QA-DOM-only'&&f.phase==='atlas'))
  await show.click()
  assert(!await raw.isVisible())
  const attempt=async directory=>{
    const event=page.waitForEvent('download')
    await save.click()
    const file=await event
    assert(file.suggestedFilename()==='WindStars-Frame-'+j.id+'.json')
    return await handleTrace(page,file,directory)
  }
  assert(await attempt(exportDir))
  assert((await hint.innerText()).includes('已写入 Downloads / WindStars / DryBank-876-W01 / '))
  const first=readdirSync(exportDir)[0]
  assert.equal(read(join(exportDir,first),'utf8'),content)
  assert(await attempt(exportDir))
  const names=readdirSync(exportDir)
  assert(names.length===2&&names.includes(first.slice(0,-5)+'-1.json')&&names.every(n=>read(join(exportDir,n),'utf8')===content))
  const deny=join(tmp,'file-not-folder')
  writeFileSync(deny,'QA',{flag:'wx'})
  assert(!await attempt(deny))
  assert(await raw.isVisible()&&await raw.inputValue()===content&&(await hint.innerText()).includes('保存失败')&&read(deny,'utf8')==='QA')
  assert.deepEqual(counts,{written:2,denied:1})
  await land.click()
  assert.equal(await land.innerText(),'取消等待')
  await land.click()
  assert.equal(await land.innerText(),'记录落地')
  await land.click()
  await page.evaluate(()=>{const t=performance.now();window.__wsF.land(t,t,t)})
  assert(await page.evaluate(()=>window.__wsF.running))
  await tick()
  await run.click()
  await save.waitFor({state:'visible'})
  const partial=JSON.parse(await raw.inputValue())
  assert(partial.status==='manual'&&partial.reason==='travel'&&partial.jumps.length===1&&partial.frames.length===1)
  const clicks=await page.evaluate(()=>window.qaClicks)
  assert(clicks[0][1]===false&&clicks.slice(1).every(c=>c[1]))
  assert.deepEqual(errors,[])
  assert.deepEqual(blocked,[])
  const result={fixture:'Isolated offline Chromium, shipped DOM/CSS and compiled recorder, save and settings fragments. Stub dialog open/close, three synthetic atlas observations, one synthetic landing signal. No game, GPU, Windows, Android, FPS or real profile.',
    chromium:ctx.browser()?.version()??'headless',runtimeFragments:{panel:sha(panel),recorder:sha(adapter),save:sha(checkSave),high:sha(quality)},
    trustedButtons:clicks.slice(1).map(c=>c[0]),untrustedStartRejected:true,settings,storage,
    defaultRecording:false,defaultGPU:false,timer:{observations:j.frames.length,status:j.status,elapsedMs:j.elapsedMs,targetMs:j.targetMs},
    record:{schema:j.schema,recorder:j.recorder,build:j.build,source:j.source,bytes:Buffer.byteLength(content),rawSha256:sha(content)},
    download:{...counts,identicalToVisibleJSON:true,protectedDuplicate:true,failedDestinationPreserved:true,fallbackRevealed:true},
    landing:{cancel:true,reason:partial.reason,signalCount:partial.jumps.length,manualStop:partial.status},
    unexpectedRequests:blocked.length,errors:errors.length}
  process.stdout.write(JSON.stringify(result))
}finally{
  if(ctx)await ctx.close()
  rmSync(tmp,{recursive:true,force:true})
}
