// Appended to the pinned production-launcher setup. Observe public DOM controls and read-only game meters.
import {appendFileSync} from 'node:fs'
const phases=[
  ['brief-right','right',null,18],
  ['dodge-right','right','dodge',30],
  ['dodge-left','left','dodge',30],
  ['q-right','right','Q',48],
  ['dodge-front','front','dodge',30]
]
const journal=v=>appendFileSync(join(out,'journal.jsonl'),JSON.stringify(v)+'\n',{mode:0o600})
const prefix='ws-c03-proof:'
page.on('console',m=>{
  const s=m.text()
  if(s.startsWith(prefix))journal(JSON.parse(s.slice(prefix.length)))
})
function observe(tag){
  const el=id=>document.getElementById(id),canvas=el('world')
  const points={},events=[],rows=[]
  const log=(k,v)=>console.debug(tag+JSON.stringify([k,v]))
  const step=()=>canvas.__p0SealedRead().steps
  for(const [key,id,xoff,yoff] of [['center','stick',0,0],['right','stick',42,0],['left','stick',-42,0],
      ['front','stick',0,-42],['dodge','dodge',0,0],['Q','Q',0,0]]){
    const e=el(id),r=e.getBoundingClientRect()
    const x=Math.round(r.left+r.width/2)+xoff,y=Math.round(r.top+r.height/2)+yoff
    points[key]={x,y,visible:e.contains(document.elementFromPoint(x,y))}
  }
  const {p,courtSkills,bones,clips,colliders}=canvas.c03ReadOnly
  const initial={p,courtSkills,bones,clips:clips.length,colliders,screen:[innerWidth,innerHeight],dpr:devicePixelRatio,
    points,step:step(),services:JSON.parse(canvas.dataset.m02DualTrains).length}
  log('initial',initial)
  const names=['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']
  function input(e){
    const received=performance.now(),target=e.target.closest('button,#stick')||e.target
    const {anim,age,p,modelYaw,controlYaw}=canvas.c03ReadOnly
    const x={type:e.type,id:e.pointerId,trusted:e.isTrusted,source:e.pointerType,primary:e.isPrimary,
      captured:target.hasPointerCapture(e.pointerId),key:target.id,x:e.clientX,y:e.clientY,step:step(),
      at:e.timeStamp,received,after:rows.length,anim,age,p,modelYaw,controlYaw,
      stick:el('stick').firstElementChild.style.transform}
    events.push(x);log('event',x)
  }
  for(const k of names)document.addEventListener(k,input,{capture:true,passive:true})
  let active=true,notify
  function frame(ts){
    if(!active)return
    const {p,anim,action,pose,age,busy,grounded,renderer,modelYaw,controlYaw}=canvas.c03ReadOnly
    const yard=JSON.parse(canvas.dataset.m02UnifiedYard),r=yard.receiver,snap=canvas.__p0SealedRead()
    const guarded=!busy&&!yard.routeGrant&&r.closed&&r.bufferEnabled&&r.bufferSolid&&!r.authority&&!r.donorMounted
    const row={n:rows.length+1,ts,observed:performance.now(),step:snap.steps,p,anim,action,pose,age,grounded,
      modelYaw,controlYaw,guarded,buffers:snap.buffers,quality:el('quality').selectedIndex,adaptive:el('adaptive').checked,
      px:[canvas.width,canvas.height],renderer,stick:el('stick').firstElementChild.style.transform,
      hp:parseFloat(el('hp').style.width),q:el('Q').title,feedback:el('charge-meter').textContent}
    rows.push(row);log('row',row)
    if(notify){const wake=notify;notify=null;wake()}
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  const next=()=>new Promise((res,rej)=>{
    const timer=setTimeout(()=>rej(Error('No next frame in 65 s')),65000)
    notify=()=>{clearTimeout(timer);res()}
  })
  return {initial,async ready({from,min}){
    for(let i=0;i<=12;i++){
      const up=events.slice(from).filter(x=>x.type==='pointerup'||x.type==='pointercancel').at(-1)
      const r=rows.at(-1)
      if(r&&r.anim==='idle'&&r.grounded&&!r.stick&&(!min||up&&r.step-up.step>=min))
        return {row:r,count:events.length}
      if(i<12)await next()
    }
    throw Error('Neutral grounded recovery not observed in frame budget')
  },finish(){
    active=false
    for(const k of names)document.removeEventListener(k,input,true)
    return {initial,events,rows}
  }}
}
let trace,phase='entry',failure=null,record={}
const marks=[]
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const mark=v=>{marks.push(v);journal(['mark',v])}
const bounded=(p,ms)=>new Promise((resolve,reject)=>{
  const handle=setTimeout(()=>reject(Error('Stopped at '+phase+' on wall-time limit')),ms)
  p.then(x=>{clearTimeout(handle);resolve(x)},e=>{clearTimeout(handle);reject(e)})
})
try{
  assert(fresh&&page.url()===launcher.entry&&seen.has('liora.glb'))
  const cdp=await ctx.newCDPSession(page)
  trace=await bounded(page.evaluateHandle(observe,prefix),70000)
  const start=await bounded(trace.evaluate(t=>t.initial),65000)
  assert(start.courtSkills&&start.bones===65&&start.clips===28&&start.services===3)
  assert(Math.hypot(start.p[0],start.p[2]-115)<.1&&Object.values(start.points).every(p=>p.visible))
  const ready=(from,min)=>bounded(trace.evaluate((t,s)=>t.ready(s),{from,min}),110000)
  let state=await ready(0,0)
  for(const [name,axis,button,min] of phases){
    phase=name
    const {row,count}=state
    assert(row.quality===2&&!row.adaptive&&row.guarded&&row.buffers.length===2&&row.buffers.every(Boolean))
    const schedule=[],jobs=[]
    mark({name,begin:count,step:row.step})
    // Real Chrome input pipeline. No page clocks, CDP timestamps or game variables are set.
    const t=performance.now()
    const send=(type,...keys)=>{
      const touchPoints=keys.map((key,id)=>{const {x,y}=start.points[key];return {x,y,id:id+1}})
      schedule.push([type,performance.now()-t])
      jobs.push(cdp.send('Input.dispatchTouchEvent',{type,touchPoints}))
    }
    const at=m=>sleep(Math.max(0,m-(performance.now()-t)))
    send('touchStart','center')
    await at(9);send('touchMove',axis)
    if(button){await at(24);send('touchStart',axis,button)}
    await at(button?78.5:76);send('touchEnd')
    mark({name,schedule})
    await bounded(Promise.all(jobs),65000)
    state=await ready(count,min)
    mark({name,end:state.count,step:state.row.step})
    console.log(name,count,state.count,row.step,state.row.step,state.row.anim,state.row.p.map(v=>+v.toFixed(4)))
  }
}catch(e){
  failure=String(e).split('\n')[0].slice(0,180)
  console.error('test stopped',phase,failure)
}finally{
  try{
    if(trace)try{record=await bounded(trace.evaluate(t=>t.finish()),16000)}
      catch(e){failure??='Readback stopped at '+phase}
    const result={manifest,driver,engine,viewport,entry:launcher.entry,loaded:seen.size,fresh,phases,marks,...record,errors,failure}
    writeFileSync(join(out,'record.json'),JSON.stringify(result)+'\n',{flag:'wx',mode:0o600})
    console.log('Recorded',record.rows?.length,record.events?.length,'errors',errors.length)
  }finally{await ctx.close()}
  if(failure||errors.length)process.exitCode=1
}
