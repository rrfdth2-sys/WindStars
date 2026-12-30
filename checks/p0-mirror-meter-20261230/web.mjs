// Single nonblocking cloud Web integration check. No phone, no GPU timer, no source or APK write.
import fs from 'node:fs'
import {resolve,join} from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
process.umask(0o077)
const [mobile,bin,out]=process.argv.slice(2).map(p=>resolve(p))
const {chromium}=createRequire(join(mobile,'coach/package.json'))('playwright')
const sha=x=>createHash('sha256').update(x).digest('hex')
const apk=join(mobile,'verify-download','WindStars-127K-Mirror-Perf-1.apk')
const digest=sha(fs.readFileSync(apk)),browserHash=sha(fs.readFileSync(bin))
assert.equal(digest,'6a990be8405edff03d64217997953863407b9178d3220b8c54fb6941e0e1f723')
assert.equal(browserHash,'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
const list=fs.readFileSync(join(mobile,'web1/manifest.json'))
assert.equal(sha(list),'db820a4b9d664034641624fb3363d3fca04160c3b9b722d4a0f37273e2a20c45')
const map=new Map(JSON.parse(list).map(e=>[e.name,e.sha256]))
const entry='assets/index-hryKSARD.js',original=map.get(entry)
assert.equal(original,'3aa59758a681cef326f221303f15fd593bfdae4479bb9944243299fed61c00b5')
const gate='if(!k&&!W)return;if(W?.begin(),document.hidden)',dormant='if(!k)return;if(W?.begin(),document.hidden)'
const raw=execFileSync('unzip',['-p',apk,'assets/'+entry],{maxBuffer:2<<20})
const src=raw.toString(),candidate=src.replace(gate,dormant)
assert.equal(sha(raw),original)
assert.equal(src.split(gate).length,2)
assert.equal(candidate.replace(dormant,gate),src)
assert(src.includes('function h3(V){try{ki(V)}')&&src.includes('requestAnimationFrame(h3)'))
const origin='https://appassets.androidplatform.net'
const mime={png:'image/png',webp:'image/webp',jpg:'image/jpeg',json:'application/json',js:'application/javascript',css:'text/css',html:'text/html',wasm:'application/wasm',glb:'model/gltf-binary',ktx2:'image/ktx2',ogg:'audio/ogg',svg:'image/svg+xml',woff2:'font/woff2'}
const data={apk:digest,browserHash,original,candidate:sha(candidate),oneBrowser:true,clockChanged:false,resolutionChanged:false,arms:[],done:false}
const save=()=>fs.writeFileSync(join(out,'observed.json'),JSON.stringify(data)+'\n')
const report=(key,value='')=>{console.log(key,value);save()}
const init=()=>{
 if(self!==top)return
 const w=window.__watchMeter={rows:[],ready:0,pre:0,errors:0,clicked:0,events:[],fresh:localStorage.length===0}
 const ui=window.__THREE_DEVTOOLS__=new EventTarget()
 ui.addEventListener('observe',e=>{const r=e.detail;if(r.isWebGLRenderer&&r.domElement.id==='world')w.r=r})
 document.addEventListener('click',e=>{if(e.isTrusted&&e.target.id==='ws-full-perf-run')w.clicked++},true)
 for(const name of ['pointerdown','pointermove','pointerup'])document.addEventListener(name,e=>{
    if(e.isTrusted&&e.target.id==='world'&&e.pointerType==='touch')w.events.push(name)
 },true)
 const raf=window.requestAnimationFrame
 window.requestAnimationFrame=function(fn){
   if(fn.name!=='h3')return raf.call(window,fn)
   return raf.call(window,function(stamp){
     const c=document.getElementById('world')
     if(document.body.dataset.ready!=='1'||!c?.__p0SealedRead)return fn.call(this,stamp)
     const b=c.__p0SealedRead(),begin=performance.now()
     const result=fn.call(this,stamp)
     const end=performance.now(),a=c.__p0SealedRead()
     const held=c.c03ReadOnly?.grounded
     const i=w.ready++
     if(i>=5&&w.rows.length<8){
       w.rows.push({i,rafMs:stamp-w.prevRAF,entryGapMs:begin-w.prevBegin,priorWallMs:w.prevWall,callbackWallMs:end-begin,ownerBefore:b.steps,ownerAfter:a.steps,solves:a.steps-b.steps,
         grounded:held,active:a.active,pins:a.buffers.length===2&&a.buffers.every(Boolean),fallback:!!a.fallback,registered:a.total,
         calls:w.r?.info.render.calls,tri:w.r?.info.render.triangles,warm:c.__p0Warm59?.().state??null})
     }
     w.prevBegin=begin;w.prevWall=end-begin;w.prevRAF=stamp
     return result
   })
 }
}
const opts={headless:true,executablePath:bin,chromiumSandbox:false,timeout:24000,args:[
 '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking','--disable-dev-shm-usage','--disable-audio-output','--no-first-run','--enable-angle-features=enableParallelCompileAndLink']}
const browser=await chromium.launch(opts)
try{
 data.version=browser.version()
 for(const arm of ['A','B']){
   const ctx=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:800,height:400},deviceScaleFactor:1,locale:'zh-CN',serviceWorkers:'block',offline:true})
   const o={arm,errors:0,unknown:0,assets:0,entryLoads:0}
   data.arms.push(o)
   try{
     const seen=new Set()
     await ctx.route('**/*',async route=>{
       const url=new URL(route.request().url()),name=decodeURIComponent(url.pathname.slice(1))
       if(url.origin!==origin||name.includes('..'))return route.abort()
       if(name==='__windstars_installed_build.json')return route.fulfill({contentType:'application/json',body:'{"versionName":"127K.Mirror.Perf.1","versionCode":1}'})
       if(!map.has(name)){o.unknown++;return route.fulfill({status:404,body:''})}
       const bytes=name===entry?raw:execFileSync('unzip',['-p',apk,'assets/'+name],{maxBuffer:33554432})
       assert.equal(sha(bytes),map.get(name))
       seen.add(name);o.assets=seen.size
       if(name===entry)o.entryLoads++
       await route.fulfill({body:arm==='B'&&name===entry?candidate:bytes,contentType:mime[name.split('.').pop()]??'application/octet-stream',headers:{'Cache-Control':'no-store'}})
     })
     await ctx.addInitScript(init)
     const page=await ctx.newPage()
     page.setDefaultTimeout(30000)
     page.on('pageerror',e=>{o.errors++;console.error('pageerror',String(e).slice(0,140));save()})
     await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded',timeout:50000})
     report('open',arm)
     await page.waitForFunction(()=>document.body?.dataset.ready==='1',null,{polling:500,timeout:145000})
     report('ready',arm)
     await page.waitForFunction(()=>window.__watchMeter.rows.length===8,null,{polling:300,timeout:68000})
     o.read=await page.evaluate(()=>{
       const w=window.__watchMeter,c=document.querySelector('#world'),gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info')
       return {rows:w.rows,renderer:!!w.r,swift:/SwiftShader/i.test(ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):''),offline:!navigator.onLine,fresh:w.fresh,quality:document.querySelector('#quality').selectedIndex,adaptive:document.querySelector('#adaptive').checked,size:[c.width,c.height],dpr:devicePixelRatio,history:c.__p0Frames55().length,clicked:w.clicked,events:w.events.slice()}
     })
     report('external sample',arm+' '+o.read.rows.map(f=>f.solves).join(',')+' idle history '+o.read.history)
     const r=o.read
     assert(r.swift&&r.fresh&&r.offline&&r.renderer&&r.quality===2&&!r.adaptive&&r.dpr===1)
     assert.deepEqual(r.size,[800,400])
     assert.equal(r.clicked,0);assert.equal(r.events.length,0)
     assert(arm==='B'?r.history===0:r.history>0)
     assert(r.rows.every(v=>v.pins&&!v.fallback&&v.registered===7784&&v.grounded&&v.solves>0&&v.calls>0&&v.tri>0))
     if(arm==='B'){
       const target=await page.evaluate(()=>{
          const b=document.getElementById('ws-full-perf-run'),r=b.getBoundingClientRect(),x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2)
          const drag=[[445,188],[415,194],[471,174],[398,189]].find(([x,y])=>document.elementFromPoint(x,y)?.id==='world'&&document.elementFromPoint(x+22,y)?.id==='world')
          return {x,y,visible:b.contains(document.elementFromPoint(x,y)),drag}
       })
       assert(target.visible)
       const session=await ctx.newCDPSession(page)
       await page.touchscreen.tap(target.x,target.y)
       if(target.drag){
          const [x,y]=target.drag
          const emit=(type,dx)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:dx===null?[]:[{x:x+dx,y,id:7}]})
          await emit('touchStart',0)
          for(const dx of [10,20,22,12,0])await emit('touchMove',dx)
          await emit('touchEnd',null)
       }
       await page.waitForFunction(()=>document.getElementById('ws-full-perf-raw').value.length>0,null,{polling:500,timeout:43000})
       const end=await page.evaluate(()=>{
         const w=window.__watchMeter,c=document.getElementById('world')
         return {json:document.getElementById('ws-full-perf-raw').value,text:document.getElementById('ws-full-perf-summary').textContent,history:c.__p0Frames55().length,clicks:w.clicked,events:w.events.slice()}
       })
       fs.writeFileSync(join(out,'web-formal.json'),end.json)
       const q=JSON.parse(end.json)
       o.formal={n:q.frames.length,status:q.status,history:end.history,elapsed:q.stats.elapsedMs,clicks:end.clicks,events:end.events,cam:q.stats.cameraFrames,
         count:q.frames.reduce((n,f)=>n+f.fixed,0),held:q.frames.filter(f=>f.cameraHeld).length,summary:end.text.startsWith('记录完成 · '+q.frames.length+' 帧'),draw:q.stats.draw.p50,tri:q.stats.tri.p50}
       report('formal',JSON.stringify(o.formal))
       assert(o.formal.summary&&end.clicks===1&&end.history===q.frames.length&&q.status==='complete'&&q.stats.n===q.frames.length)
       assert(q.frames.every(f=>f.fixed===f.steps&&f.steps===f.solverCalls&&f.tri>0&&f.draw>0))
     }
     assert.equal(o.errors,0);assert.equal(o.entryLoads,1)
   }finally{await ctx.close();save()}
 }
 data.done=true
 report('done')
}finally{await browser.close();save()}
