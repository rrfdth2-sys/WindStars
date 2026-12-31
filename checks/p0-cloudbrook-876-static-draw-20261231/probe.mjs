// Mounted only inside one disposable offline context. No game or clock writes.
export function install(staticGate){
 if(window!==window.top||'__THREE_DEVTOOLS__' in window||'__staticPilot' in window)return
 const hub=window.__THREE_DEVTOOLS__=new EventTarget()
 let r=null,main=null,world=null,mirror=null,reflection=null
 hub.addEventListener('observe',e=>{
  const renderer=e.detail
  if(!renderer?.isWebGLRenderer||renderer.domElement?.id!=='world'||r)return
  r=renderer
  const initial=r.render
  r.render=function(s,c){
   if(c?.isPerspectiveCamera&&s?.isScene){
    const t=this.getRenderTarget()
    if(!t){world=s;main=c}
    else if(!this.shadowMap.autoUpdate){mirror=c;reflection=t}
   }
   return initial.apply(this,arguments)
  }
 })
 const now=()=>performance.now(),el=id=>document.getElementById(id)
 function check(ok,note){if(!ok)throw Error('guard '+note)}
 const view=c=>[...c.matrixWorldInverse.elements,...c.projectionMatrix.elements]
 const measure=()=>[r.info.render.calls,r.info.render.triangles,r.info.render.lines,r.info.render.points]
 const delta=(a,b)=>a.map((x,i)=>x-b[i])
 const cases=['A1','B','A2']
 let sun,gate,gl,original,reset,op=null,tests=0,inputs=[],observer=null,transit=null,response=[],direct
 const mark=(phase,section,profile,group,map)=>{if(observer)observer.push([phase,section,profile,...group.map(o=>map.get(o).slot)])}
 const counts=()=>Object.values(gate.stats())
 const turns=[]
  const stat=()=>{
  const c=el('world'),a=c.__p0SealedRead(),h=c.c03ReadOnly,v=c.__p0Guard53(),s=c.__p0SolverRead()
  return {n:a.steps,p:h.p,ground:h.grounded,anim:h.anim,busy:h.busy,buffers:a.buffers,guards:[v.vehicles,v.lifts],unsafe:!!(a.fallback||v.fallbacks),
   solver:[s.steps,s.restored,s.bypass],bodies:h.bodies,colliders:h.colliders,quality:el('quality').selectedIndex,adaptive:el('adaptive').checked,screen:[c.width,c.height],
   display:[r.shadowMap.type,sun.shadow.map?.width,sun.shadow.map?.height,reflection.width,reflection.height],hp:parseFloat(el('hp')?.style.width),menu:!!document.querySelector('dialog[open]')}
 }
 function safe(){
  const q=stat()
  check(q.quality===2&&!q.adaptive&&q.screen+''==='800,400'&&q.display+''==='2,1536,1536,768,480'&&q.hp===100&&!q.menu&&q.ground&&
    q.buffers.length===2&&q.buffers.every(Boolean)&&q.guards+''==='5,2'&&!q.unsafe&&q.solver+''===q.n+','+q.n+',0'&&!q.busy&&!gl.isContextLost(),'active high world')
  return q
 }
 function moving(enabled){
  check(!op&&!!transit!==enabled,'transit')
  if(enabled){
   observer=[]
   check(gate.enable(),'transit gate')
   transit={before:stat(),n:response.length}
   return true
  }
  check(gate.disable()&&r.renderBufferDirect===direct,'transit off')
  const res={...transit,after:stat(),groups:observer.length,saved:observer.reduce((n,x)=>n+x.length-4,0),turns:turns.slice(),touches:response.slice(transit.n)}
  observer=transit=null
  return res
 }
 function start(){
  check(r&&main&&world&&mirror&&reflection&&!r.info.autoReset&&r.shadowMap.enabled,'r180 owner')
  const lights=world.children.filter(x=>x.isDirectionalLight&&x.castShadow)
  check(lights.length===1&&lights[0].shadow.map,'sun')
  sun=lights[0];gl=r.getContext();direct=r.renderBufferDirect
  const a=now()
  gate=staticGate(r,world,main,mirror,reflection,sun,mark)
  const preparation=now()-a
  check(gate.known===786,gate.reason||'fixed selection')
  for(const typ of ['pointerdown','pointerup','pointermove','pointercancel'])el('world').addEventListener(typ,e=>{
   if(transit&&typ!=='pointermove'||transit&&e.buttons)turns.push([typ,e.isTrusted,e.pointerType,e.clientX,e.clientY,el('world').__p0SealedRead().steps])
  },{capture:true,passive:true})
  const reg=gl.getExtension('WEBGL_debug_renderer_info')
  document.addEventListener('click',e=>{const b=e.target.closest?.('button');if(b)inputs.push([b.id||b.dataset.layer,e.isTrusted,el('world').__p0SealedRead().steps])},{capture:true,passive:true})
  for(const typ of ['pointerdown','pointerup','pointercancel','click'])document.addEventListener(typ,e=>{
   const b=e.target.closest?.('button');if(!b)return
   const rec={which:b.id||b.dataset.layer||b.tagName,typ,gate:!!transit,trusted:e.isTrusted,kind:e.pointerType,stamp:e.timeStamp,at:now(),n:el('world').__p0SealedRead().steps}
   response.push(rec)
   if(typ==='click')requestAnimationFrame(()=>{
    const s=el('world').__p0SealedRead()
    Object.assign(rec,{raf:now(),menu:!!document.querySelector('dialog[open]'),layer:document.querySelector('#layerNav [aria-pressed=true]')?.dataset.layer,step:s.steps})
   })
  },{capture:true,passive:true})
  original=r.render;reset=r.info.reset
  r.render=draw;r.info.reset=begin
  return {attributes:gl.getContextAttributes(),touch:[navigator.maxTouchPoints,matchMedia('(pointer:coarse)').matches],renderer:reg?gl.getParameter(reg.UNMASKED_RENDERER_WEBGL):'unavailable',known:gate.known,limit:gate.limit,preparation,state:safe()}
 }
 function pixels(k,t=null){
  const w=t?t.width:gl.drawingBufferWidth,h=t?t.height:gl.drawingBufferHeight,b=new Uint8Array(w*h*4)
  if(t)r.readRenderTargetPixels(t,0,0,w,h,b)
  else gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,b)
  check(gl.getError()===gl.NO_ERROR&&!gl.isContextLost(),'read '+k)
  const v=new Uint32Array(b.buffer)
  let diff=0,max=0,varied=0
  const old=op.ref[k]
  if(old)check(old.length===v.length,'pixel shape')
  for(let i=0;i<v.length;i++){
   if(v[i]!==v[0])varied++
   if(old&&v[i]!==old[i]){
    diff++
    for(let j=4*i;j<4*i+4;j++)max=Math.max(max,Math.abs(b[j]-old.bufferBytes[j]))
   }
  }
  if(!old){op.ref[k]=v;v.bufferBytes=b}
  const result={w,h,diff,max,varied}
  op.hashes.push(crypto.subtle.digest('SHA-256',b).then(x=>{result.sha256=Array.from(new Uint8Array(x),x=>x.toString(16).padStart(2,'0')).join('')}))
  return result
 }
 function one(label,phase,s,c){
  const b=measure()
  const obs=[],source=[],events=[],prior=counts()
  let dispatched=0
  if(label==='A1'){
   r.renderBufferDirect=function(cam,sc,g,m,o,gr){
    if(o.parent===gate.root)source.push([dispatched,gate.slot(o)??-1])
    dispatched++
    return direct.apply(this,arguments)
   }
  }
  const di=gl.drawElementsInstanced,own=Object.hasOwn(gl,'drawElementsInstanced')
  if(label==='B'){
   gl.drawElementsInstanced=function(mode,count,type,offset,n){
    if(mode===gl.TRIANGLES&&count===36)events.push(n)
    return di.apply(this,arguments)
   }
  }
  if(label==='B'){observer=obs;check(gate.enable(),'install')}
  const shadow=r.shadowMap.render,stage=[]
  r.shadowMap.render=function(){
   const start=measure()
   try{return shadow.apply(this,arguments)}finally{stage.push(delta(measure(),start))}
  }
  try{original.call(r,s,c)}finally{
   r.shadowMap.render=shadow
   if(label==='A1')r.renderBufferDirect=direct
   if(label==='B'){if(own)gl.drawElementsInstanced=di;else delete gl.drawElementsInstanced}
   if(label==='B'){observer=null;check(gate.disable()&&r.renderBufferDirect===direct,'disable')}
  }
  const a={label,phase,draw:delta(measure(),b),view:view(c),runs:obs,source,events,change:delta(counts(),prior),shadowDraw:stage}
  console.log('FIXEDframe '+label+' '+phase+' '+a.draw.join(','))
  if(phase==='mirror')a.mirror=pixels('mirror',reflection)
  if(phase==='main'){a.sun=view(sun.shadow.camera);a.main=pixels('main');a.shadow=pixels('shadow',sun.shadow.map)}
  if(phase==='grade')a.grade=pixels('grade')
  op.records.push(a)
  console.log('FIXEDpixels '+label+' '+phase+' '+[a.mirror,a.shadow,a.main,a.grade].filter(Boolean).map(p=>p.diff).join(','))
 }
 function begin(){
  if(op){
   try{
    if(op.kind==='pixels'){
     if(!op.active){op.before=safe();op.active=true}
    }else{
     const at=now()
     if(op.row){
      op.row.wall=at-op.row.start
      check(op.row.end!==undefined,'grade missing')
      if(op.row.label==='B')check(op.gate.disable(),'timed restore')
      op.rows.push(op.row);op.row=null
     }
     if(op.rows.length===op.plan.length)finish()
     else{
      const label=op.plan[op.rows.length]
      if(label==='B')check(op.gate.enable(),'timed install')
      op.row={label,start:at,prior:counts(),n:el('world').__p0SealedRead().steps,segments:[]}
     }
    }
   }catch(e){fail(e)}
  }
  return reset.apply(this,arguments)
 }
 function draw(s,c){
  if(!op||(!op.row&&!op.active))return original.apply(this,arguments)
  const phase=c===main?'main':c===mirror?'mirror':c.isOrthographicCamera?'grade':'unknown'
  if(op.kind==='time'){
   const a=now(),x=original.apply(this,arguments),b=now(),row=op.row
   row.segments.push([phase,b-a])
   if(phase==='grade')try{
    row.end=b;row.submit=b-row.start;row.draw=measure();row.after=safe();row.change=delta(counts(),row.prior);delete row.prior
    row.view=view(main);row.sun=view(sun.shadow.camera)
    if(row.segments[0][0]==='mirror')row.mirror=view(mirror)
   }catch(e){fail(e)}
   return x
  }
  try{
   check(phase!=='unknown','extra pass')
   if(phase==='mirror'){
    check(r.getRenderTarget()===reflection&&s===world,'mirror id')
    for(const a of cases)one(a,phase,s,c)
   }else if(phase==='main'){
    check(!r.getRenderTarget()&&s===world,'main id')
    one('A1',phase,s,c)
   }else{
    const capture=s.children[0]?.material?.uniforms?.image?.value
    check(capture?.isFramebufferTexture&&!r.getRenderTarget(),'grade texture')
    one('A1',phase,s,c)
    for(const label of ['B','A2']){
     one(label,'main',world,main)
     r.copyFramebufferToTexture(capture)
     one(label,phase,s,c)
    }
    finish()
   }
  }catch(e){fail(e)}
 }
 function finish(){
  const before=op.before,after=safe(),p=op
  op=null;tests++
  if(p.kind==='pixels')Promise.all(p.hashes).then(()=>p.resolve({before,after,records:p.records})).catch(p.reject)
  else p.resolve({before,after,rows:p.rows})
 }
 function fail(e){if(!op)return;gate?.disable();op.gate?.disable();const p=op;op=null;p.reject(e)}
 function run(kind){
  return new Promise((resolve,reject)=>{
   check(!transit&&!op&&r.render===draw&&r.renderBufferDirect===direct,'reentry')
   const g=kind==='time'?gate:null
   if(g)check(g.known===gate.known,'timed candidates')
   op={kind,before:safe(),ref:{},records:[],hashes:[],plan:cases.flatMap(x=>[x,x,x,x]),rows:[],gate:g,resolve,reject}
  })
 }
 function close(){
  check(!op&&r.render===draw&&r.info.reset===begin,'rollback')
  r.render=original;r.info.reset=reset
  const totals=gate.stats();check(gate.dispose(),'release private materials')
  return {tests,inputs,response,totals,restored:r.renderBufferDirect===direct,state:safe()}
 }
 window.__staticPilot={ready:()=>!!(r&&world&&main&&reflection&&mirror&&r.shadowMap.enabled&&reflection.width===768&&world.children.some(x=>x.isDirectionalLight&&x.shadow?.map?.width===1536)),stat,start,run,close,moving}
}
