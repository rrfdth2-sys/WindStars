// Page-side passive observation. No control or simulation writes.
export function observe(audit=false){
 const $=id=>document.getElementById(id)
 const emit=q=>console.debug('WS876-OBS '+JSON.stringify(q))
 const now=()=>performance.now()
 const types=globalThis.PerformanceObserver?.supportedEntryTypes||[]
 const heap=()=>performance.memory?.usedJSHeapSize??null
 let ready=false,step=-1,opened=false,prior=0,until=Infinity,first=false,high=false,landing=false
 function loading(){
  const el=$('loading')
  if(!el||!el.textContent.trim())return false
  emit({kind:'loading',at:now(),text:el.textContent.trim().replace(/\s+/g,' '),heap:heap()})
  return true
 }
 const born=new MutationObserver(()=>{if(loading())born.disconnect()})
 born.observe(document,{childList:true,subtree:true})
 document.addEventListener('DOMContentLoaded',()=>{born.disconnect();emit({kind:'dom',at:now(),loading:!!$('loading')})},{once:true})
 emit({kind:'nav',at:now(),types,origin:performance.timeOrigin})
 for(const type of ['longtask','long-animation-frame','paint','first-input','event'])if(types.includes(type)){
  const o=new PerformanceObserver(list=>{
   for(const k of list.getEntries()){
    if(type==='event'&&!['click','keydown','pointerdown','pointerup'].includes(k.name))continue
    emit({kind:'perf',type,name:k.name,start:k.startTime,duration:k.duration,
     blocked:k.blockingDuration,renderStart:k.renderStart,processingStart:k.processingStart,processingEnd:k.processingEnd})
   }
  })
  o.observe({type,buffered:true,...(type==='event'?{durationThreshold:16}:{})})
 }
 for(const type of ['keydown','keyup','pointerdown','pointerup','click'])document.addEventListener(type,e=>{
  if(!e.isTrusted)return
  const node=e.target?.closest?.('button,#map,canvas')??e.target
  const key=e.code||node?.id||node?.dataset?.layer||node?.tagName||'?'
  if(!audit&&!['KeyM','map','site-6'].includes(key))return
  emit({kind:'input',type,key,device:e.pointerType,trusted:e.isTrusted,stamp:e.timeStamp,received:now(),step})
 },{capture:true,passive:true})
 function sample(t){
  const c=$('world'),a=c?.c03ReadOnly
  if(!a||!c.__p0SealedRead||!c.__p0SolverRead){if(now()<until)requestAnimationFrame(sample);return}
  const s=c.__p0SealedRead(),v=c.__p0SolverRead()
  const q=$('quality').selectedIndex,highFrame=q===2&&!$('adaptive').checked&&s.steps>0
  const ravine=Math.abs(a.p[0]-107)<.35&&Math.abs(a.p[2]-34.974)<.35&&a.grounded
  if(!audit&&first&&(!highFrame||high)&&(!ravine||landing)){
   if(now()<until&&!landing)requestAnimationFrame(sample)
   return
  }
  if(s.steps!==step){
   const y=JSON.parse(c.dataset.m02UnifiedYard||'null'),b=y?.receiver
   const safe=!!b&&!y.routeGrant&&b.closed&&b.bufferEnabled&&b.bufferSolid&&!b.authority&&!b.donorMounted
   const guard=c.__p0Guard53?.()
   step=s.steps
   first=true;if(highFrame)high=true;if(ravine)landing=true
   emit({kind:'frame',heap:heap(),loading:!!$('loading'),ts:t,at:now(),gap:prior?t-prior:0,step,safe,guardFallback:!!s.fallback,active:s.active,sealed:s.total,
    pins:s.buffers,restored:v.restored,solved:v.steps,bypass:v.bypass,bodies:a.bodies,colliders:a.colliders,
    vehicles:guard?.vehicles,lifts:guard?.lifts,bones:a.bones,clips:a.clips.length,alive:parseFloat($('hp').style.width),
    p:a.p,grounded:a.grounded,busy:a.busy,anim:a.anim,yaw:a.controlYaw,dialog:!!document.querySelector('dialog')?.open,
    quality:$('quality').selectedIndex,adaptive:$('adaptive').checked,level:$('en').textContent,route:$('route').textContent,
    renderer:a.renderer,size:[c.width,c.height]})
  }
  prior=t
  requestAnimationFrame(sample)
 }
 const changes=new MutationObserver(()=>{
  const open=!!document.querySelector('dialog')?.open
  if(open!==opened){
   opened=open
   const updated=now()
   emit({kind:'menu',open,updated,title:$('title')?.textContent||''})
   requestAnimationFrame(()=>requestAnimationFrame(()=>emit({kind:'menuWindow',open,updated,next:now(),current:!!document.querySelector('dialog')?.open})))
  }
  if(!ready&&document.body?.dataset.ready==='1'){
   ready=true;const at=now();until=at+120000
   emit({kind:'ready',at,heap:heap(),loading:!!$('loading'),quality:$('quality')?.selectedIndex,navigation:performance.getEntriesByType('navigation').map(n=>[n.startTime,n.responseEnd,n.domContentLoadedEventEnd])})
   requestAnimationFrame(sample)
  }
 })
 changes.observe(document,{subtree:true,attributes:true,attributeFilter:['data-ready','open']})
}
