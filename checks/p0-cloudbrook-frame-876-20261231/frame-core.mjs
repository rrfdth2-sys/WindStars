// Browser-only recorder. Uses the existing CloudBrook frame clock and private v2 samples.
export function attachFrameRecorder({panel,run,copy,download,collapse,summary,raw,hint,renderer,world,locate}){
 const canvas=renderer.domElement,clock=()=>performance.now()
 const rounded=n=>Number.isFinite(n)?Math.round(n*1000)/1000:null
 const point=()=>{const p=locate();return {xyz:p.xyz,layer:p.layer,region:p.region,quality:p.quality,adaptive:p.adaptive,width:canvas.width,height:canvas.height,pixelRatio:renderer.getPixelRatio(),dpr:devicePixelRatio}}
 const btn=(id,label)=>{const b=document.createElement('button');b.type='button';b.id=id;b.textContent=label;b.style.cssText=run.style.cssText;panel.append(b);return b}
 const landing=btn('ws-frame-land','记录落地'),gpu=btn('ws-frame-gpu','GPU 计时关'),show=btn('ws-frame-show','看 JSON')
 const style=document.createElement('style')
 style.textContent='#ws-full-perf{top:clamp(5px,8vh,60px)!important;width:max-content;max-width:88vw!important;display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:2px}#ws-full-perf>button{order:1;font-size:12px!important}#ws-full-perf pre,#ws-full-perf textarea,#ws-full-perf span{flex-basis:100%;order:2;max-width:min(78vw,510px)!important;white-space:pre-wrap;overflow-wrap:anywhere}#ws-full-perf textarea{order:3;max-height:20vh!important}#ws-full-perf [aria-pressed=true]{background:#07655e!important}#ws-full-perf span:empty{display:none}#ws-full-perf span{font:12px/1.4 sans-serif}#ws-full-perf button:disabled{opacity:.6}'
 document.head.append(style)
 raw.setAttribute('aria-label','原始逐帧 JSON，只读')
 let live=null,armed=false,busy=false,requestGPU=false,record='',lastId='',row=null,prevRAF=null
 const allowed=e=>document.body.dataset.ready==='1'&&e?.isTrusted===true&&e.type==='click'&&e.target===e.currentTarget&&window.top===window&&isSecureContext&&location.href==='https://appassets.androidplatform.net/index.html'
 const controls=open=>{copy.hidden=download.hidden=show.hidden=summary.hidden=!open;raw.hidden=true;raw.style.display='none';show.textContent='看 JSON';collapse.textContent=open?'收起':'查看'}
 function resetUI(){
  controls(false);collapse.hidden=true
  run.textContent='记录 10 秒';copy.textContent='复制 JSON';landing.textContent='记录落地';hint.textContent=''
  landing.disabled=gpu.disabled=run.disabled=false
 }
 resetUI()
 function events(s){
  const ob=globalThis.PerformanceObserver
  for(const type of ['longtask','long-animation-frame','gc']){
   const caps=s.support
   caps[type]='unsupported'
   if(!ob?.supportedEntryTypes?.includes(type))continue
   try{
    const put=entries=>{for(const e of entries){
     if(!Number.isFinite(e.duration)||!Number.isFinite(e.startTime)||e.startTime+e.duration<s.start)continue
     if(s.events.length>=4096){s.eventLimit=true;break}
     s.events.push({type,atMs:rounded(e.startTime),durationMs:rounded(e.duration)})
    }}
    const o=new ob(list=>put(list.getEntries()))
    o.observe({type,buffered:false});s.obs.push(()=>{put(o.takeRecords());o.disconnect()});caps[type]='observed'
   }catch{caps[type]='observer-error'}
  }
 }
 function input(s){
  const types=new Map(),bag=new Set()
  s.consume=()=>{for(const v of types.values())bag.add(v);const a=[...bag];bag.clear();return a}
  for(const k of ['pointerdown','pointermove','pointerup','pointercancel','keydown','keyup','wheel','blur']){
   const listener=e=>{
    if(!e.isTrusted)return
    if(k==='blur'){types.clear();return}
    const ptr=k.startsWith('pointer')
    const key=ptr?'p'+e.pointerId:'k'+e.code
    const kind=ptr?(['mouse','touch','pen'].includes(e.pointerType)?e.pointerType:'pointer'):k==='wheel'?'wheel':'keyboard'
    if(k==='keyup'||k==='pointerup'||k==='pointercancel')types.delete(key)
    if(ptr&&e.target?.nodeType&&panel.contains(e.target)||k==='pointermove'&&!e.buttons&&!types.has(key))return
    if(k==='pointerdown'||k==='keydown')types.set(key,kind)
    bag.add(kind)
   }
   window.addEventListener(k,listener,{capture:true,passive:true})
   s.off.push(()=>window.removeEventListener(k,listener,true))
  }
 }
 function setupGPU(s){
  s.support.gpuRequested=requestGPU
  try{
   const gl=renderer.getContext()
   const ext=gl?.getExtension?.('EXT_disjoint_timer_query_webgl2')
   if(!ext||!gl.createQuery||!gl.getQueryParameter){s.support.gpu='unsupported';return}
   s.support.gpu=requestGPU?'enabled':'available-disabled'
   if(requestGPU)s.device={gl,ext,waiting:[],open:null}
  }catch{s.support.gpu='unavailable'}
 }
 function discard(d,why){
  if(!d)return
  for(const p of d.waiting.splice(0)){p.r.gpuStatus=why;try{d.gl.deleteQuery(p.q)}catch{}}
 }
 function poll(s){
  const d=s.device;if(!d||!d.waiting.length)return
  const {gl,ext}=d
  try{
   if(gl.isContextLost()){discard(d,'context-lost');s.support.gpu='context-lost';return}
   let n=0
   while(n<d.waiting.length&&gl.getQueryParameter(d.waiting[n].q,gl.QUERY_RESULT_AVAILABLE))n++
   if(!n)return
   if(gl.getParameter(ext.GPU_DISJOINT_EXT)){discard(d,'disjoint');return}
   for(let i=0;i<n;i++){
    const p=d.waiting[0],ns=gl.getQueryParameter(p.q,gl.QUERY_RESULT)
    if(Number.isFinite(ns)&&ns>=0){p.r.gpuMs=rounded(ns/1e6);p.r.gpuStatus='measured'}else p.r.gpuStatus='invalid'
    gl.deleteQuery(p.q);d.waiting.shift()
   }
  }catch{discard(d,'timer-error');s.support.gpu='timer-error'}
 }
 function gpuBegin(){
  if(!row||!live?.device)return
  const d=live.device,{gl,ext}=d
  if(live.support.gpu!=='enabled'){row.gpuStatus=live.support.gpu;return}
  let q=null
  try{
   if(d.waiting.length>=6){row.gpuStatus='backlog';return}
   if(gl.isContextLost()||gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY)){row.gpuStatus='busy-or-lost';return}
   q=gl.createQuery()
   if(!q){row.gpuStatus='no-query';return}
   gl.beginQuery(ext.TIME_ELAPSED_EXT,q);d.open={q,r:row};row.gpuStatus='pending'
  }catch{if(q)try{gl.deleteQuery(q)}catch{};row.gpuStatus='timer-error';live.support.gpu='timer-error'}
 }
 function gpuEnd(){
  const d=live?.device
  if(!d?.open)return
  const p=d.open;d.open=null
  try{d.gl.endQuery(d.ext.TIME_ELAPSED_EXT);d.waiting.push(p)}
  catch{p.r.gpuStatus='timer-error';live.support.gpu='timer-error';try{d.gl.deleteQuery(p.q)}catch{}}
 }
 function start(reason){
  if(live||busy)return
  resetUI();armed=false;record='';raw.value=''
  let s=live={start:clock(),reason,rows:[],events:[],off:[],obs:[],eventLimit:false,support:{cpuThreadMs:'unsupported',clock:'performance.now',gpu:'unsupported'},total:0,lastHint:0,jumps:[]}
  setupGPU(s);events(s);input(s)
  run.textContent='停止记录';landing.hidden=gpu.hidden=true;summary.hidden=false
  summary.textContent='正在记录 10 秒 · 保持游玩'
 }
 function annotate(s){
  s.events=s.events.filter(e=>e.atMs<s.stop)
  s.events.sort((a,b)=>a.atMs-b.atMs)
  let prev=s.start,i=0
  for(const r of s.rows){
   while(i<s.events.length&&s.events[i].atMs+s.events[i].durationMs<=prev)i++
   const tasks={longtask:0,gc:0},gaps={longtask:0,gc:0}
   for(let j=i;j<s.events.length;j++){
    const e=s.events[j],a=e.atMs,b=a+e.durationMs
    if(a>=r.endMs)break
    if(e.type in tasks){
     tasks[e.type]+=Math.max(0,Math.min(b,r.endMs)-Math.max(a,r.beginMs))
     gaps[e.type]+=Math.max(0,Math.min(b,r.beginMs)-Math.max(a,prev))
    }
   }
   for(const k of ['longtask','gc']){
    r[k+'OverlapMs']=s.support[k]==='observed'?rounded(tasks[k]):null
    r[k+'BeforeMs']=s.support[k]==='observed'?rounded(gaps[k]):null
   }
   prev=r.endMs
  }
 }
 const pct=(a,q)=>{a=a.filter(Number.isFinite).sort((x,y)=>x-y);return a.length?a[Math.ceil(q*a.length)-1]:null}
 function finish(status){
  if(!live)return
  gpuEnd()
  const s=live;live=null;row=null;s.stop=clock();busy=true
  for(const off of s.off)off()
  run.disabled=true;run.textContent='整理中'
  setTimeout(()=>{
   try{
    for(const close of s.obs)close()
    poll(s);discard(s.device,'pending-at-stop')
    annotate(s)
    const rows=s.rows,rendered=rows.filter(r=>r.phase!=='atlas')
    const gaps=rows.slice(1).map(r=>r.rafGapMs),elapsed=rounded(s.stop-s.start)
    const stats={frames:rows.length,rendered:rendered.length,fixed:s.total,simulatedSeconds:rounded(rows.reduce((v,r)=>v+r.fixed*r.fixedDtMs/1000,0)),
     rafP50:pct(gaps,.5),rafP95:pct(gaps,.95),simP95:pct(rendered.map(x=>x.simMs),.95),renderP95:pct(rendered.map(x=>x.renderMs),.95),
     validGpuFrames:rows.filter(x=>x.gpuStatus==='measured').length}
    lastId=crypto.randomUUID()
    const result={schema:'windstars.cloudbrook.frame.v1',recorder:'C876-01',id:lastId,build:'CloudBrook-876',source:'9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3',targetMs:10000,reason:s.reason,status,
     beginMs:rounded(s.start),endMs:rounded(s.stop),elapsedMs:elapsed,support:s.support,stats,
     units:'Monotonic milliseconds. Host spans are elapsed, nested and non-additive. GPU covers reflection, world and grade. Null means unavailable.',
     indexing:'rafGapMs precedes this callback. The next gap includes the effects of this callback. Fixed totals exclude out-of-frame travel. Active refers to the sealed roster.',
     jumps:s.jumps,events:s.events,eventLimit:s.eventLimit,frames:rows}
    record=JSON.stringify(result);raw.value=record
    summary.textContent=(status==='complete'?'记录完成':'部分记录')+' · '+rows.length+' 帧 / '+stats.fixed+' 步 · '+(elapsed/1000).toFixed(1)+' 秒\n帧距 P95 '+(stats.rafP95??'—')+' ms · 模拟 '+(stats.simP95??'—')+' ms · 提交 '+(stats.renderP95??'—')+' ms'
    collapse.hidden=false;controls(true);hint.textContent='仅保存在本机 · 可查看或导出 JSON'
    if(!rows.length)download.disabled=true;else download.disabled=false
   }catch{hint.textContent='记录未完成，请重新开始。'}
   finally{busy=false;run.disabled=false;run.textContent='再记 10 秒';landing.hidden=gpu.hidden=false}
  },260)
 }
 function begin(raf,last,acc,step,phase){
  const prior=prevRAF;prevRAF=raf
  const s=live;if(!s)return
  const begin=clock();poll(s)
  row={i:s.rows.length,phase,rafMs:rounded(raf),rafGapMs:prior===null?null:rounded(raf-prior),beginMs:rounded(begin),
    inputDeltaMs:rounded(raf-last),acceptedMs:0,accBeforeMs:rounded(acc*1000),fixedDtMs:step*1000,
    fixed:0,steps:0,solverCalls:0,railCalls:0,railMs:0,sweepCalls:0,sweepMs:0,planCalls:0,planMs:0,simMs:0,solverMs:0,renderMs:null,
    gpuMs:null,gpuStatus:phase==='atlas'?'not-rendered':s.device?'not-started':s.support.gpu,
    afterTravel:s.pending??null,gamepad:false}
  if(phase!=='atlas')s.pending=null
 }
 function stamp(sample){
  if(!row)return
  const v=sample
  Object.assign(row,{fixed:v.fixed,steps:v.steps,solverCalls:v.solverCalls,worldStepMs:v.rapier,solverMs:v.solver,simMs:v.sim,renderMs:v.render,
   stepRefreshMs:v.queryStep,stepRefreshes:v.queryStepCalls,otherRefreshMs:v.queryOther,otherRefreshes:v.queryOtherCalls,
   draws:v.draw,triangles:v.tri,colliders:v.colliders,cameraHeld:v.cameraHeld,cameraMoves:v.cameraMoves,meterMs:v.frame})
 }
 function owner(s,reads,readMs){
  if(row)Object.assign(row,{active:s.active,totalSealed:s.total,queryCount:reads,queryMs:readMs,sceneQueriesTotal:s.queries,
    fullIndexesTotal:s.fullIndexes,ownerSteps:s.steps,guardFallback:!!s.fallback,buffersOk:s.buffers?.length===2&&s.buffers.every(Boolean)})
 }
 function end(acc,dt,scale){
  const s=live,r=row;if(!s||!r)return
  row=null
  r.acceptedMs=r.phase==='game'?dt*1000:0
  r.accAfterMs=acc*1000;r.resolutionScale=scale
  r.input=s.consume();if(r.gamepad)r.input.push('gamepad')
  Object.assign(r,point())
  if(r.phase==='atlas')Object.assign(r,{draws:null,triangles:null,colliders:world.colliders.len(),gpuStatus:'not-rendered'})
  r.meterComplete=r.phase==='atlas'||r.draws!=null&&r.ownerSteps!=null
  s.total+=r.fixed;r.fixedTotal=s.total
  r.endMs=clock();r.callbackMs=r.endMs-r.beginMs
  for(const key of Object.keys(r))if(key.endsWith('Ms')&&key!=='fixedDtMs')r[key]=rounded(r[key])
  s.rows.push(r)
  if(r.endMs-s.start>=10000||s.rows.length>=3200){finish(r.endMs-s.start>=10000?'complete':'limit');return}
  const left=Math.ceil((10000-r.endMs+s.start)/1000)
  if(s.lastHint!==left){s.lastHint=left;summary.textContent='记录中 · 还剩 '+left+' 秒'}
 }
 function land(before,chosen,applied){
  if(!live&&!armed)return
  if(armed)start('travel')
  const s=live;if(!s)return
  const event={id:s.jumps.length,attemptMs:rounded(before),choiceMs:rounded(chosen-before),warpMs:rounded(applied-chosen),appliedMs:rounded(applied),...point(),ownerSteps:canvas.__p0SealedRead?.().steps??null}
  s.jumps.push(event);s.pending=event.id
 }
 const trusted=(node,fn)=>node.addEventListener('click',e=>{if(allowed(e))fn(e)})
 trusted(run,()=>{if(busy)return;if(live)finish('manual');else start('manual')})
 trusted(landing,()=>{
  if(live||busy)return
  armed=!armed;landing.textContent=armed?'取消等待':'记录落地'
  hint.textContent=armed?'打开地图并传送，成功落地自动开始 10 秒记录。':''
 })
 trusted(gpu,()=>{if(!live&&!busy){requestGPU=!requestGPU;gpu.textContent='GPU 计时'+(requestGPU?'开':'关');gpu.setAttribute('aria-pressed',String(requestGPU))}})
 trusted(collapse,()=>{controls(summary.hidden);hint.textContent=''})
 const reveal=()=>{raw.hidden=false;raw.style.display='block';show.textContent='隐藏 JSON'}
 trusted(show,()=>{if(raw.hidden)reveal();else{raw.hidden=true;raw.style.display='none';show.textContent='看 JSON'}})
 trusted(copy,async()=>{try{await navigator.clipboard.writeText(record);hint.textContent='已复制 JSON'}catch{reveal();raw.focus();raw.select();hint.textContent='已选中原文，按 Ctrl+C 复制。'}})
 trusted(download,()=>{
  if(!record||live||busy||download.disabled||download.hidden||navigator.userActivation?.isActive!==true)return
  try{
   const blob=new Blob([record],{type:'application/json'})
   if(blob.size>8388608)throw Error()
   const url=URL.createObjectURL(blob)
   try{const a=document.createElement('a');a.href=url;a.download='WindStars-Frame-'+lastId+'.json';a.click();hint.textContent='正在写入下载目录…'}
   finally{setTimeout(()=>URL.revokeObjectURL(url),30000)}
  }catch{reveal();hint.textContent='浏览器未能导出，请复制 JSON。'}
 })
 window.addEventListener('ws-frame-receipt',e=>{if(e.detail?.id===lastId){
  hint.textContent=e.detail.ok?'已写入 Downloads / WindStars / '+e.detail.name:'保存失败，请复制 JSON。'
  if(!e.detail.ok)reveal()
 }})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){if(live)finish('hidden');prevRAF=null}})
 return {begin,end,stamp,owner,land,gpuBegin,gpuEnd,get row(){return row},get running(){return !!live}}
}
