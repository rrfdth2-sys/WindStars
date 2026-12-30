// Single disposable offline page. The APK stays read-only, no Web server or external site.
import {readFileSync,appendFileSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {insert,names,subset} from './taps.mjs'
import {fine,railParts,railFile} from './fine.mjs'
const [dir,job,binary,pw]=process.argv.slice(2)
const {chromium}=createRequire(import.meta.url)(resolve(pw))
const sha=v=>createHash('sha256').update(v).digest('hex')
const raw=readFileSync(join(dir,'manifest.json'))
assert.equal(sha(raw),'9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff')
const files=new Map()
for(const {name,sha256}of JSON.parse(raw)){const b=readFileSync(join(dir,'web',name));assert.equal(sha(b),sha256);files.set('/'+name,b)}
const one=(s,k,v)=>{assert.equal(s.split(k).length,2,k);return s.replace(k,()=>v)}
const entry='/assets/index-hryKSARD.js'
let s=insert(fine(files.get(entry).toString(),one),one)
s=one(s,'globalThis.timerMark(0);','globalThis.timerMark(0,V);')
s=one(s,'requestAnimationFrame(h3)}_p().catch(Q5);',`globalThis.passiveSnapshot=()=>{
 const h0=i.__p0SealedRead(),guard=i.__p0Guard53()
 return {step:h0.steps,queries:h0.queries,indexes:h0.fullIndexes,active:h0.active,registered:k.world.colliders.len(),total:h0.total,pins:h0.buffers,
 fallback:!!h0.fallback||!!guard.fallbacks,plans:guard.plans,vehicles:guard.vehicles,lifts:guard.lifts,
 width:i.width,height:i.height,quality:h,adaptive:gl("adaptive").checked,ground:k.grounded,health:P.health,anim:P.anim,position:F.toArray(),busy:E?.busy(),
 draws:a.info.render.calls,triangles:a.info.render.triangles}
};requestAnimationFrame(h3)}_p().catch(Q5);`)
files.set(entry,Buffer.from(s))
files.set('/'+railFile,Buffer.from(railParts(files.get('/'+railFile).toString(),one)))
const origin='https://appassets.androidplatform.net'
function init({names,subset}){
 let n=0,last=null,time=0,active=false,observe=false,keys=[],held=false
 const w=[],detail=[],mut=new MutationObserver(()=>{})
 window.addEventListener('keydown',e=>{if(e.code==='KeyW'&&e.isTrusted){keys.push([n,1]);held=true}},true)
 window.addEventListener('keyup',e=>{if(e.code==='KeyW'&&e.isTrusted){keys.push([n,0]);held=false}},true)
 globalThis.fineMark=label=>{if(active)detail.push([label,performance.now()])}
 globalThis.timerMark=(i,t)=>{
  if(i===0){
   active=document.body.dataset.ready==='1'&&n<26
   time=t;w.length=0;detail.length=0
   observe=active&&n>=10&&n<14
  }
  if(!active)return
  if(i===11&&observe)mut.observe(document.body,{childList:true,attributes:true,attributeOldValue:true,subtree:true})
  w[i]=performance.now()
  if(i===12&&observe){
   activeRecords=mut.takeRecords();mut.disconnect()
  }
  if(i!==19)return
  active=false
  const stats=globalThis.passiveSnapshot()
  const delta=last===null?null:Math.round((time-last)*1000);last=time
  const cuts=Object.fromEntries(names.map((key,j)=>[key,Math.round((w[j+1]-w[j])*1000)]))
  const other={}
  for(let k=0;k<detail.length;k++){
   const [name,t0]=detail[k]
   const bound=w.find(v=>v>t0)
   const stop=name==='summary'?w[12]:name==='sound'?w[15]:name==='miniMap'?w[16]:detail[k+1]?.[1]??bound
   other[name]=Math.round((stop-t0)*1000)
  }
  const dom={}
  if(observe){
   const latest=new Map()
   for(const m of activeRecords.toReversed()){
    if(m.type==='childList'){dom.children=(dom.children??0)+1;continue}
    const key=m.attributeName,k=key.startsWith('data-')?'dataset':key.startsWith('aria-')?'aria':key
    let row=latest.get(m.target)
    if(!row){row=new Map();latest.set(m.target,row)}
    const changedTo=row.has(key)?row.get(key):m.target.getAttribute(key)
    row.set(key,m.oldValue)
    const pair=dom[k]??=[0,0];pair[0]++;pair[1]+=+(m.oldValue===changedTo)
   }
   activeRecords=[]
  }
  const data={frame:++n,ts:Math.round(time*1000),delta,held,keys:[...keys],...stats,cuts,other,
    prior:subset.reduce((v,k)=>v+cuts[k],0),observed:observe,dom}
  console.log('WS-PRESENT '+JSON.stringify(data))
 }
 let activeRecords=[]
}
const types={'.js':'application/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.wasm':'application/wasm','.json':'application/json','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.png':'image/png','.ktx2':'image/ktx2'}
let browser,records=[],served=new Set,errors=[],warnings=0,misses=0,reason='timeout',finish
const stop=new Promise(r=>finish=r)
const meta=()=>writeFileSync(join(job,'meta.json'),JSON.stringify({reason,recorded:records.length,requests:served.size,misses,errors:errors.length,warnings,version:browser?.version(),playwright:createRequire(import.meta.url)(resolve(pw,'package.json')).version})+'\n')
const end=setTimeout(()=>finish('timeout'),137000)
try{
 browser=await chromium.launch({executablePath:binary,headless:true,timeout:18000,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist','--disable-background-networking','--disable-component-update','--disable-sync','--mute-audio']})
 const ctx=await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true,isMobile:true,serviceWorkers:'block',locale:'zh-CN'})
 await ctx.route('**/*',async route=>{
  const u=new URL(route.request().url())
  const b=u.origin===origin&&files.get(u.pathname)
  if(!b){misses++;await route.abort();return}
  served.add(u.pathname)
  await route.fulfill({status:200,contentType:types[u.pathname.slice(u.pathname.lastIndexOf('.'))]??'application/octet-stream',body:b})
 })
 const page=await ctx.newPage()
 const onError=e=>{errors.push(String(e));console.log('error',String(e).slice(0,167));finish('error')}
 page.on('pageerror',onError);page.on('crash',()=>onError('page crashed'))
 let down=false,up=false
 page.on('console',msg=>{
  const v=msg.text()
  if(msg.type()==='error'){onError(v);return}
  if(msg.type()==='warning')warnings++
  if(!v.startsWith('WS-PRESENT '))return
  const x=JSON.parse(v.slice(11));records.push(x)
  appendFileSync(join(job,'raw.ndjson'),JSON.stringify(x)+'\n')
  console.log('web',x.frame,x.step,x.quality,x.width,x.height,x.prior,x.cuts.railUI,x.held,x.observed,JSON.stringify(x.keys))
  meta()
  if(x.fallback||x.quality!==2||x.adaptive||x.pins.length!==2||!x.pins.every(Boolean)||x.health!==100||x.busy){finish('controls');return}
  if(x.frame===14&&!down){down=true;page.keyboard.down('w').catch(onError)}
  if(x.held&&records.filter(t=>t.held).length>=3&&!up){up=true;page.keyboard.up('w').catch(onError)}
  if(x.keys.length===2&&!x.held&&records.filter(t=>t.keys.length===2&&!t.held).length>=2)finish('done')
  if(x.frame===26)finish('window')
 })
 await page.addInitScript(init,{names,subset})
 await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded',timeout:50000})
 reason=await stop
}finally{
 clearTimeout(end)
 meta()
 if(browser)await browser.close()
}
console.log(reason,records.length,served.size,misses,errors.length)
assert.equal(reason,'done');assert(!errors.length&&!misses)
