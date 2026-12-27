// Offline production launcher. Fresh, isolated profile. Only the preceding native stationary checkpoint is copied.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
const sha=b=>createHash('sha256').update(b).digest('hex'),json=f=>JSON.parse(read(f))
const [candidate,native,out,chrome]=process.argv.slice(2).map(s=>resolve(s))
const build=json(new URL('./build.json',import.meta.url)),boot=join(candidate,'runner/play.mjs')
const before=json(new URL('./before.json',import.meta.url))
assert.equal(sha(read(boot)),build.launcher)
assert.deepEqual(json(join(candidate,'result.json')),build)
const raw=read(join(native,'copy.local.json')),checkpoint=sha(raw),copy=JSON.parse(raw)
assert.equal(checkpoint,'4ba5b1188f3b2ef0d5e13b6ca620c286f044c9719fb5a9f95e9e9c90baf78a30')
const old=Object.keys(copy).filter(k=>!k.startsWith('windstars.u01-g-m02-unified-copy-v2.'))
assert(old.length===6&&Object.keys(copy).length===8)
const {chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext
const game=await import(pathToFileURL(boot)),viewport={width:844,height:390}
assert.equal(game.expected,build.web)
const report={web:build.web,launcher:build.launcher,source:build.source,checkpoint,viewport,events:[],touches:[],boxes:{},images:{},status:'HOLD',android:'NOT RUN',deviceFPS:'NOT RUN'}
mkdirSync(out,{mode:0o700})
const persist=()=>write(join(out,'web.json'),JSON.stringify(report,null,2)+'\n')
chromium.launchPersistentContext=async function(dir,options){
  const ctx=await launch.call(this,dir,{...options,isMobile:true,hasTouch:true,locale:'zh-CN'})
  await ctx.addInitScript(({entry,copy})=>{
    if(location.href!==entry||self!==top)return
    if(localStorage.length||sessionStorage.length)throw Error('browser profile is not fresh')
    for(const [k,v] of Object.entries(copy))localStorage.setItem(k,v)
    const input=[]
    Object.defineProperty(window,'events59',{value:input})
    for(const type of ['pointerdown','pointerup','pointercancel','click'])document.addEventListener(type,e=>{
      const b=e.target.closest('#m02-rail-controls button')
      if(b)input.push([document.querySelector('#world').__p0SealedRead().steps,type,b.dataset.m02,e.isTrusted,e.pointerType??null])
    },true)
  },{entry:game.entry,copy})
  return ctx
}
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
const {page,ctx,errors,seen,fresh}=await game.openWorld({high:false,test:{directory:out,browser:chrome,viewport,args}})
chromium.launchPersistentContext=launch
try{
  const cdp=await ctx.newCDPSession(page)
  const legacy=async()=>assert.deepEqual(await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),old),old.map(k=>copy[k]))
  assert(fresh&&page.url()===game.entry&&['index.html','liora.glb','scenery.glb'].every(k=>seen.has(k)))
  report.fresh=fresh;report.version=ctx.browser().version();report.assetCount=seen.size
  await legacy()
  report.environment=await page.evaluate(()=>{
    const canvas=document.querySelector('#world'),d=canvas.dataset,gl=canvas.getContext('webgl2')
    const ext=gl.getExtension('WEBGL_debug_renderer_info'),ui=document.querySelector('#m02-rail-controls')
    const samples=[],control=k=>document.querySelector('#m02-rail-controls [data-m02="'+k+'"]')
    const active=k=>{const b=control(k);return !!b&&!b.disabled&&b.getClientRects().length>0}
    const read=()=>{
      const track=canvas.__p0Frames55(Math.max(0,(samples.at(-1)?.frame??1)-1)),f=track.at(-1)
      const p=canvas.__p0SealedRead(),g=canvas.__p0Guard53(),s=JSON.parse(d.m02DualTrains)
      const call=control('call'),motion=JSON.parse(call?.dataset.motion??'null')
      const hero=canvas.c03ReadOnly
      return {frame:f?.serial,n:p.steps,fixed:f?.fixed,solves:f?.solverCalls,stock:s[0],other:s.slice(1),motion,
        xyz:hero.p,phase:d.m02RidePhase,owner:d.m02DualActive,station:d.m02Station,revision:+d.m02RideRevision,
        mode:d.m02StopMode,target:d.m02Target,call:active('call'),board:active('board'),exit:active('exit'),
        text:document.querySelector('#m02-rail-controls > output')?.textContent,foot:hero.grounded,busy:hero.busy,
        capsule:d.m02AvatarCollider==='true',cart:d.m02Cart.split(',').map(Number),block:d.m02Blocker,
        good:p.buffers.length===2&&p.buffers.every(Boolean)&&!p.fallback&&!g.fallbacks&&g.vehicles===5&&g.lifts===2&&
          g.owned===7784&&!gl.isContextLost()&&hero.bones===65&&parseFloat(document.querySelector('#hp').style.width)===100}
    }
    const sample=()=>{const q=read();if(q.frame&&samples.at(-1)?.frame!==q.frame)samples.push(q);requestAnimationFrame(sample)}
    Object.defineProperty(window,'frames59',{value:samples});requestAnimationFrame(sample)
    return {offline:!navigator.onLine&&!navigator.serviceWorker?.controller,viewport:[innerWidth,innerHeight],
      coarse:matchMedia('(pointer:coarse)').matches,quality:document.querySelector('#quality').selectedOptions[0].text,
      weather:document.querySelector('#weather').selectedIndex,renderer:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),
      closed:JSON.parse(d.m02TideShaft).closedPort,noPublic:JSON.parse(d.m02TideShaft).noPublicRouting,
      authority:JSON.parse(d.m02Unified).authority}
  })
  console.log('environment',report.environment);persist()
  assert(report.environment.offline&&report.environment.coarse&&report.environment.closed==='m02.ridge-link.run.end'&&
    report.environment.noPublic&&report.environment.authority==='native-services-only')
  const take=async name=>{
    const {data}=await cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false})
    const b=Buffer.from(data,'base64');assert(b.length>10000)
    write(join(out,name+'.png'),b,{flag:'wx'});report.images[name]={bytes:b.length,sha256:sha(b)}
  }
  const tap=async key=>{
    const b=await page.evaluate(k=>{
      const target=document.querySelector('#m02-rail-controls [data-m02="'+k+'"]')
      if(!target||target.disabled)throw Error('missing active button '+k)
      const {x,y,width,height}=target.getBoundingClientRect()
      if(!target.contains(document.elementFromPoint(x+width/2,y+height/2)))throw Error('occluded button '+k)
      return {x,y,width,height}
    },key)
    assert(b.width>=44&&b.height>=44)
    report.boxes[key]=b
    await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
  }
  const wait=async (name,pred,cap)=>{
    // Measure after the corresponding input. Capture latency is outside the action budget.
    let start=0
    for(;;){
      const q=await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>done(window.frames59.at(-1)))))
      if(!q)continue
      if(pred(q)){report.events.push({name,...q});console.log(name,q.frame,q.n,q.stock,q.text);persist();return q}
      if(!start)start=q.n
      if(!q.good||q.block||q.n-start>cap){report.stop=q;console.log('stop',name,JSON.stringify(q));throw Error('incomplete '+name)}
    }
  }
  const a=await wait('ready',q=>q.call&&q.foot&&q.capsule&&!q.busy&&!q.board,150)
  assert(Math.hypot(...a.xyz.map((x,i)=>x-before.at[i]))<.1&&a.stock[1]===3.6&&a.stock[2]===0)
  await take('ready');await tap('call')
  await wait('depart',q=>q.mode==='AUTO'&&q.target===before.id&&q.stock[2]>.1&&!q.call&&!q.board,120)
  await wait('approach',q=>q.stock[1]>74&&q.stock[2]>0,1950)
  await take('approach')
  const b=await wait('arrive',q=>q.station===before.id&&q.stock[2]===0&&q.board&&!q.busy&&!q.call,520)
  assert.equal(b.stock[1],before.sourceStop);await take('arrive');await tap('board')
  await wait('seated',q=>q.phase==='ride'&&q.busy&&!q.capsule&&q.exit,110)
  await take('seated');await tap('exit')
  await wait('alighted',q=>q.revision===2&&q.phase==='walk'&&q.board&&!q.busy&&q.capsule&&q.foot,110)
  await take('alighted');await legacy()
  const {frames,touches}=await page.evaluate(()=>({frames:window.frames59,touches:window.events59}))
  report.touches=touches;report.legacyPreserved=old.length
  assert(touches.every(e=>e[3]&&e[1]!=='pointercancel'))
  for(const event of ['pointerdown','pointerup','click'])assert.deepEqual(touches.filter(x=>x[1]===event&&(event==='click'||x[4]==='touch')).map(e=>e[2]),['call','board','exit'])
  persist()
  const lines=['frame\tstep\tfixed\tsolves\ts\tv\tlegs\ttick\ttravel\tx\ty\tz\tphase\tflags']
  for(const [i,q] of frames.entries()){
    assert(q.good&&!q.block&&q.fixed===q.solves&&q.motion&&q.owner===before.stock[0][0]&&q.motion[4]===0)
    assert.deepEqual(q.other,before.stock.slice(1))
    const [owner,s,v,legs]=q.stock,[tick,travel]=q.motion
    assert(v>=0&&v<=3.1&&s>=3.6&&s<=before.sourceStop&&Math.abs(s-3.6-travel)<1e-8)
    if(q.mode==='AUTO'||v)assert(!q.board&&!q.call&&q.phase==='walk'&&q.capsule&&q.foot&&!q.busy)
    if(i){
      const prev=frames[i-1]
      assert(q.frame===prev.frame+1&&q.n-prev.n===q.fixed&&s>=prev.stock[1]&&s-prev.stock[1]<=q.fixed*3.1/60+.00001)
    }
    lines.push([q.frame,q.n,q.fixed,q.solves,s.toFixed(9),v.toFixed(9),legs,tick,travel.toFixed(9),...q.cart,q.phase,
      [q.call,q.board,q.exit,q.busy,q.capsule,q.foot].map(Number).join('')].join('\t'))
  }
  const data=lines.join('\n')+'\n'
  write(join(out,'web.tsv'),data)
  report.trace=sha(data);report.frames=frames.length;report.steps=frames.reduce((sum,q)=>sum+q.fixed,0)
  report.solves=frames.reduce((sum,q)=>sum+q.solves,0);report.peak=Math.max(...frames.map(q=>q.stock[2]))
  assert.deepEqual(errors,[])
  report.status='PASS';persist()
}finally{
  if(report.status!=='PASS'){
    const out=await page.evaluate(()=>({samples:window.frames59?.length??0,touches:window.events59??[]})).catch(()=>null)
    if(out){report.touches=out.touches;report.observedFrames=out.samples}
  }
  report.errors=errors;persist()
  await ctx.close()
}
