// Isolated DOM layout regression. No game code executes here. No WebGL or game state.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
process.umask(0o077)
const [runtime,browser,dir,baseline]=process.argv.slice(2).map(n=>resolve(n))
const here=dirname(fileURLToPath(import.meta.url)),file=join(dir,'dom.jsonl')
const read=p=>readFileSync(p),sha=b=>createHash('sha256').update(b).digest('hex')
const id=JSON.parse(read(join(here,'identity.json'))),build=JSON.parse(read(join(here,'build.json')))
assert.equal(sha(read(browser)),id.binary)
const versions={}
for(const [label,root,launcher,expected,bootHash]of [['before',baseline,'row.mjs',build.row,'091bc87eb70551e7d4e872599576f1b1a0579f720597166ee0079fbbbbcb5cf9'],['after',runtime,'label.mjs',build.after,build.launcher]]){
 const name=join(root,launcher)
 assert.equal(sha(read(name)),bootHash)
 const app=await import(pathToFileURL(name))
 const assets=app.desktopAssets()
 assert.equal(app.expected,expected)
 const get=n=>assets.patched.get(n)??read(join(root,'web',n))
 const ui=get(build.railChunk.name),html=get('index.html').toString(),css=get(build.changed)
 assert.equal(sha(ui),build.railChunk.sha256)
 assert.equal(sha(css),label==='before'?'f16c69f836e0763314cdefa908f9c0f345475d76b0b9549ab1ade86c004239f7':build.candidateCSS)
 assert(['手动停靠','取消手动停靠'].every(s=>ui.toString().includes(s)))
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
 const auto=select('auto'),short='手动停靠',long='取消手动停靠'
 auto.onclick=()=>{if(auto.textContent===long){auto.textContent=short;chooser.hidden=true}else chooser.hidden=!chooser.hidden}
 destination.onclick=()=>{chooser.hidden=true;auto.textContent=long}
 for(const key of shaft)key.onclick=()=>{for(const b of shaft)b.setAttribute('aria-pressed',String(b===key));chooser.hidden=true}
 gear.onclick=()=>dialog.showModal();close.onclick=()=>dialog.close()
 const snap=()=>{
  const keys={}
  for(const b of targets()){
   if(!b.getClientRects().length)continue
   const r=b.getBoundingClientRect(),x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2)
   const L=Math.ceil(r.left+2),R=Math.floor(r.right-2)
   const v=keys[name(b)]={x,y,left:r.left,top:r.top,w:r.width,h:r.height,hit:b.contains(document.elementFromPoint(x,y)),off:b.disabled,L,R,
     edges:[L,R].map(t=>b.contains(document.elementFromPoint(t,y))),pressed:b.getAttribute('aria-pressed')}
   if(b===auto){
    const s=getComputedStyle(b),range=document.createRange()
    range.selectNodeContents(b)
    const rect=range.getBoundingClientRect()
    Object.assign(v,{label:b.textContent,font:s.fontSize,visibility:s.visibility,opacity:s.opacity,display:s.display,
      min:s.minWidth,scroll:b.scrollWidth,client:b.clientWidth,text:[rect.left-r.left,rect.top-r.top,rect.width,rect.height],
      lines:range.getClientRects().length,wrap:s.whiteSpace})
   }
  }
  return {keys,active:[...held.values()],menu:!chooser.hidden,dialog:dialog.open}
 }
 window.labelFixture={
  snap,flush:()=>report.splice(0),
  state:(isLong,on,disabled=false,autoDisabled=false)=>{
   auto.textContent=isLong?long:short;auto.disabled=autoDisabled
   for(const b of shaft){b.hidden=!on;b.disabled=disabled}
   controls.querySelector('output').textContent=disabled?'0.31 m/s · 手动停靠 潮汐廊站':isLong?'0.00 m/s · 手动停靠已设定 · 潮汐廊站':'0.00 m/s · 潮汐廊站 · 已到站'
   return snap()
  },
  reset:()=>{chooser.hidden=true;for(const b of shaft)b.removeAttribute('aria-pressed')},
  unrelated:()=>{for(const b of shaft)b.remove();return snap()}
 }
 return {resolution:[innerWidth,innerHeight],touch:matchMedia('(pointer:coarse)').matches,multi:navigator.maxTouchPoints,
  scriptCount:document.scripts.length,noWorldBoot:!document.body.dataset.ready,has:CSS.supports('selector(:has(*))')}
}
const errors=[]
const log=o=>appendFileSync(file,JSON.stringify(o)+'\n')
try{
 assert.equal('Chromium '+app.version(),id.browser)
 for(const [width,height]of [[800,400],[640,360],[844,390],[432,280]]){
  for(const [version,v]of Object.entries(versions)){
   const ctx=await app.newContext({viewport:{width,height},deviceScaleFactor:1,offline:true,hasTouch:true,isMobile:true,locale:'zh-CN',serviceWorkers:'block'})
   const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message))
   await page.setContent(v.page)
   const init=await page.evaluate(createPanel,{markup:v.markup,main:v.main,west:v.west})
   const cd=await ctx.newCDPSession(page)
   const read=()=>page.evaluate(()=>window.labelFixture.snap())
   const state=(...v)=>page.evaluate(v=>window.labelFixture.state(...v),v)
   const clear=()=>page.evaluate(()=>window.labelFixture.reset())
   const flush=()=>page.evaluate(()=>window.labelFixture.flush())
   const point=(box,id,edge='x')=>({x:box[edge],y:box.y,id})
   const send=(type,...touchPoints)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints})
   const tap=async(key,edge='x',blocked=false)=>{const b=(await read()).keys[key];assert(b?.hit&&b.off===blocked,'unexpected '+key);await page.touchscreen.tap(b[edge],b.y)}
   const record=async(test,extra={})=>{
    const finish=await read(),events=await flush()
    log({width,height,version,test,...extra,finish,events})
    return {finish,events}
   }
   log({width,height,version,test:'layout',...init,browser:app.version(),asset:v.manifest,css:v.styles,originalTemplate:v.hash,fixtureOnly:true})
   assert(init.scriptCount===0&&init.noWorldBoot&&init.touch&&init.has)
   // Long to short is arrival. The opposite transition is a layout stress case.
   for(const key of ['forward','back'])for(const edge of ['L','R'])for(const arrival of [true,false]){
    await clear()
    const before=await state(arrival,arrival)
    const p=point(before.keys[key],21,edge)
    await send('touchStart',p)
    const during=await state(arrival,true,true)
    const hidden=await state(arrival,false)
    const changed=await state(!arrival,false)
    await send('touchEnd')
    const {events}=await record([arrival?'arrival':'longer',key,edge].join('-'),{p,before,during,hidden,changed})
    console.log(width,version,key,edge,arrival,hidden.keys[key].x,changed.keys[key].x,events.at(-1)?.key)
   }
   await clear()
   const off=await state(true,true,true,true)
   await tap('west','L',true);await tap('main','R',true);await tap('auto','L',true)
   await record('disabled',{off})
   for(const on of [true,false]){
    const base=await state(true,on)
    await tap('settings');const opened=await read()
    await tap('close')
    await record('gear-'+(on?'visible':'hidden'),{base,opened})
   }
   await clear()
   const original=await state(false,true)
   await tap('auto','L');const opened=await read()
   await tap('m02.tide-ledge.b');const chosen=await read()
   await tap('auto','R');const reset=await read()
   await tap('auto','R');const fresh=await read()
   await tap('auto','L')
   await record('choose-cancel',{original,opened,chosen,reset,fresh})
   await tap('west');const toWest=await read()
   await tap('main')
   await record('change-points',{toWest})
   await clear()
   const initial=await state(true,true)
   const f=point(initial.keys.forward,31,'R'),b=point(initial.keys.back,32,'L')
   await send('touchStart',f);await send('touchStart',f,b)
   const two=await read(),resized=await state(false,false)
   await send('touchCancel')
   const cleared=await read()
   await tap('auto','L');const reopened=await read()
   await tap('auto','R')
   await record('two-cancel-fresh',{initial,two,resized,cleared,reopened})
   await clear()
   await state(false,false)
   const other=await page.evaluate(()=>window.labelFixture.unrelated())
   await record('no-shaft',{other})
   await ctx.close()
  }
 }
 assert.equal(errors.length,0)
}finally{
 await app.close();log({test:'closed',closed:!app.isConnected(),errors:errors.length})
}
