// Page-side passive observation. No control or simulation writes.
export function observe(){
 const $=id=>document.getElementById(id)
 const emit=q=>console.debug('WS876-OBS '+JSON.stringify(q))
 const now=()=>performance.now()
 const types=globalThis.PerformanceObserver?.supportedEntryTypes||[]
 let ready=false,step=-1,opened=false,prior=0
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
  emit({kind:'input',type,key,device:e.pointerType,trusted:e.isTrusted,stamp:e.timeStamp,received:now(),step})
 },{capture:true,passive:true})
 function sample(t){
  const c=$('world'),a=c.c03ReadOnly,s=c.__p0SealedRead(),v=c.__p0SolverRead()
  if(s.steps!==step){
   const y=JSON.parse(c.dataset.m02UnifiedYard||'null'),b=y?.receiver
   const safe=!!b&&!y.routeGrant&&b.closed&&b.bufferEnabled&&b.bufferSolid&&!b.authority&&!b.donorMounted
   const guard=c.__p0Guard53?.()
   step=s.steps
   emit({kind:'frame',ts:t,at:now(),gap:prior?t-prior:0,step,safe,guardFallback:!!s.fallback,active:s.active,sealed:s.total,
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
   ready=true;const at=now()
   emit({kind:'ready',at,navigation:performance.getEntriesByType('navigation').map(n=>[n.startTime,n.responseEnd,n.domContentLoadedEventEnd])})
   requestAnimationFrame(sample)
  }
 })
 changes.observe(document,{subtree:true,attributes:true,attributeFilter:['data-ready','open']})
}
