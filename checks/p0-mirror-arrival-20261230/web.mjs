// Single nonblocking cloud Web integration check. No phone, no GPU timer, no source or APK write.
import fs from 'node:fs'
import {resolve,join} from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
process.umask(0o077)
const [mobile,bin,out,overlay]=process.argv.slice(2).map(p=>resolve(p))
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
const raw=execFileSync('unzip',['-p',apk,'assets/'+entry],{maxBuffer:2<<20})
const src=raw.toString()
assert.equal(sha(raw),original)
const require=createRequire(join(mobile,'coach/package.json')),esbuild=require('esbuild')
const meter=fs.readFileSync(join(overlay,'src/cartography/m02-full-world-perf.local.ts'),'utf8')
const main=fs.readFileSync(join(overlay,'src/main.ts'),'utf8')
assert.equal(sha(meter),'430d81ed19a67b008772c19c79afabcc489742554c747d9f2c02abf0bd50679c')
assert.equal(sha(main),'be663a3dd60c4a885d264e20fd3102dcab9f4622f5526f63158ba20a78314ad8')
const body=esbuild.transformSync(meter.replace(/^import .*$/gm,'').replace('export function createFullWorldPerf','function createFullWorldPerf'),
 {loader:'ts',target:'es2022',define:{'import.meta.env.VITE_WS_PRIVATE_P0_BENCH55':'"1"'}}).code
assert(!body.includes('import.meta')&&body.includes('traceFrames55('))
const sourceMeter=src.slice(src.indexOf('function pc(n,l,t)'),src.indexOf('const u3=n8.features'))
assert(sourceMeter.length>7000&&sourceMeter.includes('if(!k&&!W)return;'))
let candidate=src
const edits=[]
function replace(a,b){
 assert.equal(candidate.split(a).length,2,a.slice(0,52));candidate=candidate.replace(a,()=>b)
 edits.push([a,b])
}
replace(sourceMeter,'function pc(...args){const output=L4,traceFrames55=fc;\n'+body+'\nreturn createFullWorldPerf(...args)}')
const attach='xl.addEventListener("close",()=>document.getElementById("ws-travel-note")?.remove())'
replace(attach,'const __arrival=w.arrival(xl,()=>bt,()=>k.grounded&&!P.air&&!P.fly&&!P.swim&&!P.glide&&!P.climb&&!E?.busy()&&c1(P.v.x,P.v.z)<=.1);'+attach)
const mapStart='function p2(V="travel",ol,_l,e1){'
replace(mapStart,mapStart+'__arrival.opening(V);')
const panel='Ml("journey").replaceChildren(f3,w1),'
replace(panel,panel+'__arrival.control(Ml("journey"),w1),')
const lo=src.indexOf('w1.id="destinations"'),hi=src.indexOf('Ml("journey").append(j2)',lo)
const ar=[...src.slice(lo,hi).matchAll(/\.onclick=(\(\)=>(?:nn|gt)\(.*?\))(?=,z1\.scrollIntoView|,w1\.append|,o1\?w1\.insertBefore)/g)]
assert.equal(ar.length,5)
for(const [i,kind] of ['pin','site','marker','point','court'].entries()){
 assert(main.includes(' = record("'+kind+'",'))
 replace('.onclick='+ar[i][1],'.onclick=__arrival.wrap(Il,"'+kind+'",'+ar[i][1]+')')
}
let back=candidate
for(const [a,b] of edits.toReversed())back=back.replace(b,()=>a)
assert.equal(sha(back),original)
const render=src.indexOf('function ki(V){if(!d3')
assert(render>0&&candidate.endsWith(src.slice(render)))
esbuild.transformSync(candidate,{loader:'js',target:'esnext'})
if(process.argv[6]==='--check'){
 console.log('no browser launched',edits.length,'edits, inverse exact,',sha(candidate));process.exit(0)
}
const origin='https://appassets.androidplatform.net'
const mime={png:'image/png',webp:'image/webp',jpg:'image/jpeg',json:'application/json',js:'application/javascript',css:'text/css',html:'text/html',wasm:'application/wasm',glb:'model/gltf-binary',ktx2:'image/ktx2',ogg:'audio/ogg',svg:'image/svg+xml',woff2:'font/woff2'}
const o={apk:digest,browserHash,original,candidate:sha(candidate),main:sha(main),meter:sha(meter),inMemoryEdits:edits.length,oneBrowser:true,clockChanged:false,resolutionChanged:false,errors:0,unknown:0,entryLoads:0,assets:0,done:false}
const save=()=>fs.writeFileSync(join(out,'observed.json'),JSON.stringify(o)+'\n')
const report=(k,v='')=>{o.stage=k;console.log(k,v);save()}
const init=()=>{
 if(self!==top)return
 const t=window.__watchArrival={events:[],fresh:localStorage.length===0}
 for(const capture of [true,false])document.addEventListener('click',e=>{
   const b=e.target.closest?.('button')
   if(!b||!['map','ws-arrival','windstars.base.strata.crystal','ws-perf-export'].includes(b.id)&&b.dataset.layer!=='L-1')return
   const now=performance.now(),c=document.getElementById('world'),s=c?.__p0SealedRead?.()
   t.events.push({id:b.id||b.dataset.layer,at:now,steps:s?.steps,phase:capture?'before':'after',trusted:e.isTrusted})
 },capture)
}
const opts={headless:true,executablePath:bin,chromiumSandbox:false,timeout:24000,args:[
 '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking','--disable-dev-shm-usage','--disable-audio-output','--no-first-run','--enable-angle-features=enableParallelCompileAndLink']}
const browser=await chromium.launch(opts)
try{
 o.version=browser.version()
   const ctx=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:800,height:400},deviceScaleFactor:1,locale:'zh-CN',serviceWorkers:'block',offline:true})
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
       await route.fulfill({body:name===entry?candidate:bytes,contentType:mime[name.split('.').pop()]??'application/octet-stream',headers:{'Cache-Control':'no-store'}})
     })
     await ctx.addInitScript(init)
     const page=await ctx.newPage()
     page.setDefaultTimeout(30000)
     page.on('pageerror',e=>{o.errors++;console.error('pageerror',String(e).slice(0,140));save()})
     await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded',timeout:50000})
     report('open')
     await page.waitForFunction(()=>document.body?.dataset.ready==='1',null,{polling:500,timeout:145000})
     report('ready')
     await page.waitForFunction(()=>{
       const c=document.getElementById('world')
       return c?.c03ReadOnly?.grounded&&c.__p0Frames55?.().length>=4
     },null,{polling:400,timeout:57000})
     o.before=await page.evaluate(()=>{
       const c=document.getElementById('world'),gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info')
       const s=c.__p0SealedRead()
       return {swift:/SwiftShader/i.test(ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):''),offline:!navigator.onLine,fresh:window.__watchArrival.fresh,quality:document.querySelector('#quality').selectedIndex,adaptive:document.querySelector('#adaptive').checked,size:[c.width,c.height],dpr:devicePixelRatio,history:c.__p0Frames55().length,pins:s.buffers.length===2&&s.buffers.every(Boolean),fallback:s.fallback,steps:s.steps}
     })
     report('grounded')
     const r=o.before
     assert(r.swift&&r.fresh&&r.offline&&r.pins&&!r.fallback&&r.quality===2&&!r.adaptive&&r.dpr===1)
     assert.deepEqual(r.size,[800,400])
     const tap=async selector=>{
       const b=page.locator(selector)
       await b.scrollIntoViewIfNeeded({timeout:15000})
       await b.tap({timeout:18000})
     }
     await tap('#map')
     const button=page.locator('#mapPanel #ws-arrival')
     await button.waitFor({state:'visible'})
     o.control=await button.evaluate(b=>{const r=b.getBoundingClientRect();return {width:r.width,height:r.height,initial:b.getAttribute('aria-pressed')}})
     report('map',JSON.stringify(o.control))
     await tap('#ws-arrival')
     assert.equal(await button.getAttribute('aria-pressed'),'true')
     await tap('#layerNav [data-layer="L-1"]')
     assert.equal(await button.getAttribute('aria-pressed'),'true')
     report('armed')
     await tap('#destinations [id="windstars.base.strata.crystal"]')
     report('confirm')
     await page.waitForFunction(()=>document.getElementById('ws-full-perf-raw').value.length>0,null,{polling:450,timeout:60000})
     const end=await page.evaluate(()=>{
       const c=document.getElementById('world'),s=c.__p0SealedRead(),w=window.__watchArrival
       return {json:document.getElementById('ws-full-perf-raw').value,text:document.getElementById('ws-full-perf-summary').textContent,
         visible:!!document.getElementById('ws-perf-export').offsetWidth,notice:document.getElementById('ws-perf-hint').textContent,
         history:c.__p0Frames55().length,events:w.events,pins:s.buffers.length===2&&s.buffers.every(Boolean),fallback:s.fallback,steps:s.steps}
     })
     fs.writeFileSync(join(out,'web-arrival.json'),end.json)
     const q=JSON.parse(end.json),a=q.arrival
     o.after={events:end.events,history:end.history,pins:end.pins,fallback:end.fallback,steps:end.steps,rows:q.frames.length,status:q.status,reason:a?.reason,summary:end.text.startsWith('此趟'),visible:end.visible,notice:end.notice.includes('立即导出')}
     report('report',q.frames.length+' '+a?.reason)
     assert.equal(q.mode,'arrival')
     assert.equal(q.status,'complete')
     assert.equal(q.first.region,'风语草原');assert.equal(q.last.region,'辉晶洞窟')
     assert.equal(a.confirm.outcome,'accepted');assert.equal(a.confirm.steps,1)
     assert(a.priorWorld.length===4&&a.paused.length>=1&&a.firstRAF.index===0)
     assert(q.frames.every(f=>f.draw>0&&f.tri>0&&f.steps===f.fixed&&f.steps===f.solverCalls))
     assert(end.pins&&!end.fallback&&o.after.visible&&o.after.notice&&o.after.summary)
     const clicks=end.events.filter(e=>e.id==='windstars.base.strata.crystal')
     assert.equal(clicks.length,2);assert(clicks[0].at<=a.confirm.start&&a.confirm.end<=clicks[1].at)
     assert.equal(clicks[1].steps-clicks[0].steps,a.confirm.steps)
     assert(end.events.every(e=>e.trusted))
     await tap('#ws-perf-export')
     o.noPort=await page.evaluate(()=>{
       const raw=document.getElementById('ws-full-perf-raw')
       return {revealed:!raw.hidden,selected:raw.selectionStart===0&&raw.selectionEnd===raw.value.length,noPort:document.getElementById('ws-perf-hint').textContent.includes('通道不可用')}
     })
     report('no Android bridge',JSON.stringify(o.noPort))
     assert(o.noPort.revealed&&o.noPort.selected&&o.noPort.noPort)
     assert.equal(o.entryLoads,1);assert.equal(o.errors,0)
     o.done=true;report('done')
   }finally{await ctx.close();save()}
}finally{await browser.close();save()}
