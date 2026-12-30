// Local Web build only. No native bridge, imported storage, synthetic stalls or internal control calls.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
const sha=b=>createHash('sha256').update(b).digest('hex')
const [base,out,browser]=process.argv.slice(2,5).map(x=>resolve(x))
const path=join(base,'play.mjs')
const manifest='d4dcadb10893b27b8d4a3a6c9ea29f1d9cf371773f6df2e8087ba6c7640521c7'
assert.equal(sha(readFileSync(path)),'8043d952d7e8f9cc781fc7dd9b6d1f5be2808c005354d3cf2b5096fd4d4e46e3')
const launcher=await import(pathToFileURL(path))
assert.equal(launcher.expected,manifest)
assert.equal(launcher.validate().length,101)
const engine=sha(readFileSync(browser)),driver=sha(readFileSync(new URL(import.meta.url)))
const viewport={width:844,height:390}
const args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
  '--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
  '--disable-audio-output','--disable-dev-shm-usage','--enable-angle-features=enableParallelCompileAndLink']
const {chromium}=createRequire(path)('./runtime/index.js')
const launch=chromium.launchPersistentContext.bind(chromium)
chromium.launchPersistentContext=(dir,opts)=>{
  assert.equal(dir,join(out,'Profile'))
  return launch(dir,{...opts,hasTouch:true,isMobile:true,locale:'zh-CN'})
}
mkdirSync(out,{mode:0o700})
// Mirror Perf defaults to high, adaptive disabled. Leave these settings untouched.
const {ctx,page,fresh,seen,errors}=await launcher.openWorld({test:{directory:out,browser,viewport,args}})
chromium.launchPersistentContext=launch
function observe(){
  const el=k=>document.getElementById(k),canvas=el('world')
  const step=()=>canvas.__p0SealedRead().steps
  const rows=[],events=[],points={}
  const {bones,clips,colliders,p,courtSkills}=canvas.c03ReadOnly
  for(const [key,dx] of [['stick',42],['center',0],['dodge',0]]){
    const e=el(key==='dodge'?'dodge':'stick'),r=e.getBoundingClientRect(),x=Math.round(r.left+r.width/2)+dx,y=Math.round(r.top+r.height/2)
    points[key]={x,y,visible:e.contains(document.elementFromPoint(x,y))}
  }
  points.camera={x:538,y:146,visible:document.elementFromPoint(538,146)===canvas}
  const initial={p,bones,clips:clips.length,colliders,courtSkills,points,step:step(),
    screen:[innerWidth,innerHeight],dpr:devicePixelRatio,services:JSON.parse(canvas.dataset.m02DualTrains).length}
  const listen=e=>events.push({type:e.type,id:e.pointerId,trusted:e.isTrusted,source:e.pointerType,primary:e.isPrimary,
    captured:(e.target.closest('button,#stick')||e.target).hasPointerCapture(e.pointerId),
    key:(e.target.closest('button,#stick')||e.target).id,x:e.clientX,y:e.clientY,step:step(),
    at:e.timeStamp,received:performance.now(),after:rows.length,anim:canvas.c03ReadOnly.anim})
  const names=['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']
  for(const k of names)document.addEventListener(k,listen,{capture:true,passive:true})
  let active=true,wake
  const frame=ts=>{
    if(!active)return
    const {p,anim,age,busy,grounded,renderer,charge}=canvas.c03ReadOnly
    const yard=JSON.parse(canvas.dataset.m02UnifiedYard),r=yard.receiver
    const guarded=!busy&&!yard.routeGrant&&r.closed&&r.bufferEnabled&&r.bufferSolid&&!r.authority&&!r.donorMounted
    const snap=canvas.__p0SealedRead()
    const row={n:rows.length+1,ts,observed:performance.now(),step:snap.steps,p,anim,age,grounded,charge,
      guarded,buffers:snap.buffers,quality:el('quality').selectedIndex,adaptive:el('adaptive').checked,
      px:[canvas.width,canvas.height],renderer,stick:el('stick').firstElementChild.style.transform,
      hp:parseFloat(el('hp').style.width)}
    rows.push(row)
    if(wake){wake(row);wake=null}
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  return {initial,next:n=>{
    if(rows.length>n)return rows.at(-1)
    return new Promise((ok,fail)=>{
      const timer=setTimeout(()=>fail(Error('No next frame after 180 s')),180000)
      wake=r=>{clearTimeout(timer);ok(r)}
    })
  },settle:async()=>{
    // Require post-release display samples, including a neutral input readback.
    for(let i=0;i<8;i++){
      const u=events.find(e=>e.type==='pointerup'&&e.key==='stick')
      if(u&&rows.length>=u.after+6&&rows.at(-1).anim==='idle')break
      await new Promise((ok,fail)=>{
        const timer=setTimeout(()=>fail(Error('No frame after drag')),90000)
        wake=()=>{clearTimeout(timer);ok()}
      })
    }
  },finish:()=>{
    active=false
    for(const k of names)document.removeEventListener(k,listen,true)
    return {initial,rows,events}
  }}
}
let trace,failure=null,phase='open',last
const marks=[]
try{
  assert(fresh&&page.url()===launcher.entry&&seen.has('liora.glb'))
  const cdp=await ctx.newCDPSession(page)
  trace=await page.evaluateHandle(observe)
  const start=await trace.evaluate(t=>t.initial)
  console.log('entry',JSON.stringify(start))
  assert(start.courtSkills&&start.bones===65&&start.clips===28&&start.services===3)
  assert(Math.hypot(start.p[0],start.p[2]-115)<.1&&Object.values(start.points).every(p=>p.visible))
  const next=async()=>{
    last=await trace.evaluate((t,n)=>t.next(n),last?.n||0)
    assert(last.quality===2&&!last.adaptive&&last.guarded&&last.buffers.length===2&&last.buffers.every(Boolean)&&last.renderer.calls>0)
    console.log(phase,last.step,last.anim,last.p.map(x=>+x.toFixed(3)))
  }
  const touch=(type,...keys)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:keys.map((key,id)=>{
    const {x,y}=start.points[key];return {x,y,id:id+1}
  })})
  for(let i=0;i<4;i++){await next();if(last.anim==='idle'&&last.grounded)break}
  assert(last.anim==='idle'&&last.grounded&&!last.stick)
  phase='right-plus-dodge'
  marks.push([phase,last.step])
  // No timestamp override or deliberate rendering stall. One drag and one overlapping dodge press.
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  const t=performance.now(),schedule=[]
  const send=(kind,...keys)=>{schedule.push([kind,performance.now()-t]);return touch(kind,...keys)}
  const first=send('touchStart','center')
  await wait(9)
  const drag=send('touchMove','stick')
  await wait(12)
  const dodge=send('touchStart','stick','dodge')
  await wait(55)
  const up=send('touchEnd')
  await Promise.all([first,drag,dodge,up])
  marks.push(['sent',schedule])
  await trace.evaluate(t=>t.settle())
}catch(err){
  failure=String(err).split('\n')[0]
  console.error('test stopped',phase,failure)
}finally{
  try{
    const record=trace?await trace.evaluate(t=>t.finish()):{}
    const result={manifest,driver,engine,viewport,entry:launcher.entry,loaded:seen.size,fresh,marks,...record,errors,failure}
    writeFileSync(join(out,'record.json'),JSON.stringify(result)+'\n',{flag:'wx',mode:0o600})
    console.log('observations',record.rows?.length,record.events?.length,'errors',errors.length)
    assert(!failure&&!errors.length)
  }finally{await ctx.close()}
}
