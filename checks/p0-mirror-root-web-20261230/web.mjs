// Equivalent origin only, with no network, service workers, user profile, engine or game renderer.
import {join}from'node:path'
import {createRequire}from'node:module'
import {readFile,writeFile}from'node:fs/promises'
import assert from'node:assert/strict'
const [mobile,prior,w,executablePath]=process.argv.slice(2)
const {chromium}=createRequire(join(mobile,'web1/runner/play.mjs'))('./runtime/index.js')
const fields={attempts:1,browser:'NOT RUN',origin:'isolated offline HTTPS',records:[],sandboxRequested:true}
const src='https://grass-probe.invalid/',path='/v01f/grass-roots/window.wsrc'
const html='<!doctype html><meta charset=utf-8><title>Isolated WSRC</title><script type=module src="./probe.mjs"></script>'
let browser,stage='launch',mode='main'
const time=()=>performance.now()
try{
 browser=await chromium.launch({executablePath,chromiumSandbox:true,headless:true,timeout:12000})
 stage='security'
 const host=await browser.newBrowserCDPSession()
 const args=(await host.send('Browser.getBrowserCommandLine')).arguments
 assert(!args.some(x=>/^--(no-sandbox|disable-web-security|ignore-certificate-errors|disable-setuid-sandbox)(=|$)/.test(x)))
 fields.verifiedFlags=true;fields.version=browser.version()
 const context=await browser.newContext({offline:true,serviceWorkers:'block'})
 const hits=[]
 await context.route('**/*',async r=>{
   const req=r.request(),url=new URL(req.url())
   if(url.origin!==new URL(src).origin||url.search||url.hash||req.method()!=='GET'||url.username||url.password||
     (req.isNavigationRequest()&&url.href!==src+'index.html'))return r.abort()
   const f=url.pathname,headers={'Cache-Control':'no-store'}
   if(f==='/index.html')return r.fulfill({status:200,body:html,contentType:'text/html',headers})
   if(f==='/probe.mjs'||f==='/v01f/grass-roots/check.js'){
     const file=f==='/probe.mjs'?'probe.mjs':'check.js'
     return r.fulfill({status:200,body:await readFile(join(w,file)),contentType:'application/javascript',headers})
   }
   if(f==='/favicon.ico')return r.fulfill({status:204})
   if(f!==path)return r.abort()
   hits.push(mode)
   if(mode==='missing')return r.fulfill({status:404,body:'',contentType:'text/plain',headers})
   const body=await readFile(join(prior,'area/window.wsrc'))
   return r.fulfill({status:200,body,contentType:'application/octet-stream',headers})
 })
 stage='page'
 const page=await context.newPage()
 page.setDefaultTimeout(7000)
 await page.goto(src+'index.html',{waitUntil:'load',timeout:8000})
 const ses=await context.newCDPSession(page)
 await ses.send('Performance.enable',{timeDomain:'threadTicks'})
 fields.capabilities=await page.evaluate(async()=>{
   const api=await import('./probe.mjs')
   window.api16=api
   window.spawn16=()=>new Worker('./v01f/grass-roots/check.js')
   window.long16=[]
   const has=PerformanceObserver.supportedEntryTypes.includes('longtask')
   if(has)new PerformanceObserver(list=>window.long16.push(...list.getEntries())).observe({entryTypes:['longtask']})
   return {secure:isSecureContext,subtle:!!crypto.subtle,worker:typeof Worker==='function',longtask:has}
 })
 assert(fields.capabilities.secure&&fields.capabilities.subtle)
 const cpu=async()=>{
   const procs=(await host.send('SystemInfo.getProcessInfo')).processInfo
   const t=(await ses.send('Performance.getMetrics')).metrics
   return {cpu:procs.map(p=>[p.id,p.cpuTime]),main:t.find(r=>r.name==='ThreadTime')?.value,
    heap:t.find(r=>r.name==='JSHeapUsedSize')?.value,server:process.cpuUsage(),t:time()}
 }
 const ev=[]
 ses.on('Tracing.dataCollected',({value})=>{for(const r of value)if(r.name.endsWith('RunTask')||r.name.startsWith('ws16-'))ev.push(r)})
 await ses.send('Tracing.start',{categories:'toplevel,blink.user_timing',transferMode:'ReportEvents'})
 let index=0
 for(mode of ['main','transfer','cancel','missing']){
   if(mode==='transfer'&&!fields.capabilities.worker)continue
   stage=mode
   const a=await cpu()
   const v=await page.evaluate(async k=>await window.api16.measure16(k),mode)
   const b=await cpu()
   assert.equal(hits.length,++index)
   const proof=await page.evaluate(async({start,prepareMs})=>{
     const out=await window.api16.attest16()
     await new Promise(r=>setTimeout(r,30))
     const durations=window.long16.filter(v=>v.startTime<start+prepareMs&&v.startTime+v.duration>start).map(v=>v.duration)
     return {...out,longTasksMs:durations}
   },v)
   const base=new Map(a.cpu),matched=b.cpu.filter(([id])=>base.has(id))
   fields.records.push({...v,proof,rendererThreadMs:a.main!=null&&b.main!=null?(b.main-a.main)*1e3:null,
    matchedProcessCpuMs:matched.reduce((s,[id,c])=>s+(c-base.get(id))*1e3,0),pidCounts:[a.cpu.length,matched.length,b.cpu.length],
    serverCpuMs:(b.server.user+b.server.system-a.server.user-a.server.system)/1000,
    heapDelta:b.heap-a.heap,externalIntervalMs:b.t-a.t})
   if(['main','transfer'].includes(mode))assert(v.ready&&proof.singleBuffer)
   else assert(!v.ready&&v.fallBack)
 }
 const complete=new Promise(resolve=>ses.once('Tracing.tracingComplete',resolve))
 await ses.send('Tracing.end');await complete
 for(const rec of fields.records){
   const find=s=>ev.find(v=>v.name==='ws16-'+rec.mode+'-'+s)
   const a=find('begin'),b=find('end')
   const values=a&&b?ev.filter(v=>v.pid===a.pid&&v.tid===a.tid&&v.name.endsWith('RunTask')&&v.ph==='X'&&v.ts<b.ts&&v.ts+v.dur>a.ts).map(v=>v.dur/1000):[]
   rec.maxMainTaskMs=values.length?Math.max(...values):null;rec.tasks=values.length
 }
 fields.browser='PASS';fields.requests=hits
 await context.close()
}catch(e){
 const why=String(e)
 fields.stage=stage;fields.reason=/sandbox|namespace|Operation not permitted|zygote/i.test(why)?'sandbox_or_namespace':
  /timeout/i.test(why)?'timeout':/not found|ENOENT/.test(why)?'executable_missing':'unavailable'
 fields.browser=stage==='launch'?'NOT RUN':'HOLD'
 console.log('Stopped',stage,fields.reason)
}finally{
 if(browser)await browser.close().catch(()=>{})
 await writeFile(join(w,'browser.json'),JSON.stringify(fields,null,2)+'\n',{flag:'wx'})
 console.log('browser',fields.browser,fields.records.length)
}
