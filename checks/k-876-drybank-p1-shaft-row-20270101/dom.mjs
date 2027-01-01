// Isolated DOM layout regression. No game code executes here. No WebGL or game state.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
process.umask(0o077)
const [runtime,browser,dir]=process.argv.slice(2).map(n=>resolve(n))
const here=dirname(fileURLToPath(import.meta.url)),file=join(dir,'dom.jsonl')
const read=p=>readFileSync(p),sha=b=>createHash('sha256').update(b).digest('hex')
const id=JSON.parse(read(join(here,'identity.json'))),build=JSON.parse(read(join(here,'build.json')))
assert.equal(sha(read(browser)),id.binary)
const versions={}
for(const [label,launcher,expected,bootHash]of [['before','desktop.mjs',build.before,id.app.launcher],['after','row.mjs',build.after,build.launcher]]){
 const name=join(runtime,launcher)
 assert.equal(sha(read(name)),bootHash)
 const app=await import(pathToFileURL(name))
 const assets=app.desktopAssets()
 assert.equal(app.expected,expected)
 const get=n=>assets.patched.get(n)??read(join(runtime,'web',n))
 const ui=get(build.railChunk.name),html=get('index.html').toString(),css=get(build.changed)
 assert.equal(sha(ui),build.railChunk.sha256)
 assert.equal(sha(css),label==='before'?build.originalCSS:build.candidateCSS)
 const markup=ui.toString().match(/\.innerHTML='(<output aria-live="off"><\/output><div data-m02-actions>[^']+)'/)[1]
 const [main,west]=ui.toString().match(/\.m02Shaft=\w+,\w+\.textContent=\w+==="main"\?"([^"]+)":"([^"]+)"/).slice(1)
 assert.deepEqual([main,west],['← 潮汐廊原线','↱ 载车井·银岭'])
 const page=html.replace(/<script[^>]*><\/script>/g,'').replace(/<link rel="modulepreload"[^>]+>/g,'')
   .replace(/<link rel="stylesheet"[^>]+>/,()=>'<style>'+css.toString()+'</style>').replace(/<div id="loading">[\s\S]*?<\/div>/,'')
 assert(!page.includes('<script')&&!page.includes('src='))
 versions[label]={page,markup,main,west,hash:sha(markup),manifest:expected,styles:sha(css)}
}
assert.equal(versions.before.hash,versions.after.hash)
writeFileSync(file,'',{flag:'wx',mode:0o600})
const {chromium}=createRequire(import.meta.url)(join(runtime,'runtime/index.js'))
const app=await chromium.launch({executablePath:browser,headless:true,chromiumSandbox:false,args:[
 '--disable-background-networking','--disable-webgl','--disable-gpu','--disable-dev-shm-usage','--disable-audio-output','--no-first-run'
]})
function createPanel({markup,main,west}){
 const controls=document.createElement('section')
 controls.id='m02-rail-controls';controls.classList.add('m02-transport-panel')
 controls.setAttribute('aria-label','铁路乘车控制');controls.innerHTML=markup
 document.body.classList.add('m02-riding');document.body.append(controls)
 const select=k=>controls.querySelector('[data-m02="'+k+'"]')
 select('board').hidden=true;select('auto').textContent='手动停靠'
 const chooser=document.createElement('div')
 chooser.dataset.m02Picker='true';chooser.hidden=true;controls.prepend(chooser)
 const destination=document.createElement('button')
 destination.dataset.m02Destination='m02.tide-ledge.b';destination.type='button';destination.textContent='潮汐廊站';chooser.append(destination)
 const lift=document.createElement('button');lift.type='button';lift.hidden=true;lift.dataset.m02='lift';lift.textContent='启动升降机'
 select('exit').before(lift)
 const shaft=['main','west'].map(k=>{
  const b=document.createElement('button');b.type='button';b.dataset.m02Shaft=k
  b.textContent=k==='main'?main:west;b.hidden=true;select('exit').before(b);return b
 })
 const gear=document.querySelector('#settings'),close=document.querySelector('#close'),dialog=document.querySelector('dialog')
 const name=e=>{const b=e?.closest?.('button');return b?.dataset.m02||b?.dataset.m02Shaft||b?.dataset.m02Destination||b?.id||e?.id||e?.tagName||null}
 const targets=()=>[...controls.querySelectorAll('button'),gear,close]
 const report=[],held=new Map()
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel','gotpointercapture','lostpointercapture','click']){
  document.addEventListener(type,e=>{
   const t=e.target.closest?.('button')||e.target
   report.push({type,id:e.pointerId,key:name(e.target),under:name(document.elementFromPoint(e.clientX,e.clientY)),x:e.clientX,y:e.clientY,
    trusted:e.isTrusted,pointer:e.pointerType,primary:e.isPrimary,captured:t.hasPointerCapture?.(e.pointerId),disabled:!!t.disabled})
  },{passive:true,capture:true})
 }
 // Same pointer capture and release semantics. Fixture callbacks log UI only.
 for(const key of ['forward','back']){
  const b=select(key)
  b.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();b.setPointerCapture(e.pointerId);held.set(e.pointerId,key);chooser.hidden=true}
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>held.delete(e.pointerId)
 }
 select('auto').onclick=()=>chooser.hidden=!chooser.hidden
 destination.onclick=()=>{chooser.hidden=true}
 for(const key of shaft)key.onclick=()=>{for(const b of shaft)b.setAttribute('aria-pressed',String(b===key));chooser.hidden=true}
 gear.onclick=()=>dialog.showModal();close.onclick=()=>dialog.close()
 const snap=()=>{
  const keys={}
  for(const b of targets()){
   if(!b.getClientRects().length)continue
   const r=b.getBoundingClientRect(),x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2)
   keys[name(b)]={x,y,w:r.width,h:r.height,hit:b.contains(document.elementFromPoint(x,y)),off:b.disabled,pressed:b.getAttribute('aria-pressed')}
  }
  return {keys,active:[...held.values()],menu:!chooser.hidden,dialog:dialog.open}
 }
 window.rowFixture={
  snap,flush:()=>report.splice(0),
  show:(value,disabled=false)=>{for(const b of shaft){b.hidden=!value;b.disabled=disabled}controls.querySelector('output').textContent=disabled?'0.31 m/s · 前进':'0.00 m/s · 前进';return snap()},
  reset:()=>{chooser.hidden=true;for(const b of shaft)b.removeAttribute('aria-pressed')}
 }
 return {resolution:[innerWidth,innerHeight],touch:matchMedia('(pointer:coarse)').matches,multi:navigator.maxTouchPoints,
  scriptCount:document.scripts.length,noWorldBoot:!document.body.dataset.ready,has:CSS.supports('selector(:has(*))')}
}
const errors=[]
const log=o=>appendFileSync(file,JSON.stringify(o)+'\n')
try{
 assert.equal('Chromium '+app.version(),id.browser)
 for(const [width,height]of [[800,400],[640,360],[844,390]]){
  for(const [version,v]of Object.entries(versions)){
   const ctx=await app.newContext({viewport:{width,height},deviceScaleFactor:1,offline:true,hasTouch:true,isMobile:true,locale:'zh-CN',serviceWorkers:'block'})
   const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message))
   await page.setContent(v.page)
   const init=await page.evaluate(createPanel,{markup:v.markup,main:v.main,west:v.west})
   const cd=await ctx.newCDPSession(page)
   const read=()=>page.evaluate(()=>window.rowFixture.snap())
   const signal=(value,disabled=false)=>page.evaluate(([on,off])=>window.rowFixture.show(on,off),[value,disabled])
   const flush=()=>page.evaluate(()=>window.rowFixture.flush())
   const point=(box,id)=>({x:box.x,y:box.y,id})
   const send=(type,...touchPoints)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints})
   const tap=async key=>{const b=(await read()).keys[key];assert(b?.hit&&!b.off,'not visible '+key);await page.touchscreen.tap(b.x,b.y)}
   const record=async (test,extra={})=>{
    const finish=await read(),events=await flush()
    log({width,height,version,test,...extra,finish,events})
    return {finish,events}
   }
   log({width,height,version,test:'layout',...init,browser:app.version(),asset:v.manifest,css:v.styles,originalTemplate:v.hash,fixtureOnly:true})
   assert(init.scriptCount===0&&init.noWorldBoot&&init.touch&&init.has)
   for(const [key,show,abort] of [['forward',true,false],['back',true,false],['forward',false,false],['back',false,false],['forward',true,true]]){
    await page.evaluate(()=>window.rowFixture.reset())
    const before=await signal(!show)
    assert(before.keys[key].hit)
    await send('touchStart',point(before.keys[key],30))
    const during=await signal(show,true)
    const changed=await signal(show,false)
    await send(abort?'touchCancel':'touchEnd')
    const {events}=await record(key+(abort?'-cancel':show?'-appear':'-hide'),{before,during,changed})
    console.log(version,width,height,key,show,abort,before.keys[key].x,changed.keys[key].x,events.at(-1)?.type,events.at(-1)?.key)
   }
   await page.evaluate(()=>window.rowFixture.reset())
   const off=await signal(true,true)
   await page.touchscreen.tap(off.keys.west.x,off.keys.west.y)
   await record('disabled-branch',{off})
   for(const show of [false,true]){
    const base=await signal(show)
    await tap('settings');const opened=await read()
    await tap('close')
    await record('gear-'+(show?'visible':'hidden'),{base,opened})
   }
   await signal(true)
   await tap('auto');const picker=await read()
   await tap('auto')
   await record('manual-cancel',{picker})
   await tap('auto');await tap('m02.tide-ledge.b')
   await record('manual-pick')
   await tap('west');const toWest=await read()
   await tap('main')
   await record('branch-controls',{toWest})
   const standing=await signal(true)
   const f=point(standing.keys.forward,31),b=point(standing.keys.back,32)
   await send('touchStart',f)
   await send('touchStart',f,b)
   const two=await read()
   await send('touchEnd')
   const cleared=await read()
   await tap('auto')
   const fresh=await read()
   await tap('auto')
   await record('two-and-fresh',{two,cleared,fresh})
   await ctx.close()
  }
 }
 assert.equal(errors.length,0)
}finally{
 await app.close();log({test:'closed',closed:!app.isConnected(),errors:errors.length})
}
