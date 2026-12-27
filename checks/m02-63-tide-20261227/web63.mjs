// Offline production launcher. Fresh, isolated profile. Identical isolated eight-key fixture, immutable production scripts.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
const sha=b=>createHash('sha256').update(b).digest('hex'),json=f=>JSON.parse(read(f))
const [candidate,native,fixture,out,chrome]=process.argv.slice(2).map(s=>resolve(s))
const build=json(new URL('./build.json',import.meta.url)),boot=join(candidate,'runner/play.mjs')
assert.deepEqual(json(join(candidate,'result.json')),build)
const data=json(join(native,'input.json')),SLOT='windstars.save.2'
assert.equal(sha(read(join(native,'input.json'))),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')
data.position={region:'windstars.base.site.silver',layer:'L0',xyz:[49.5,19.589317319238802,-182.057755],yaw:0}
const seed=JSON.stringify(data),extra=JSON.stringify(json(fixture))
const copy=Object.fromEntries([[SLOT,seed],['wind-stars-v1','{"open":[0,1],"found":[5,20]}'],
 ['windstars.backup.pre2','{"open":[0],"found":[5]}'],['windstars.backup.import',seed],
 ['windstars.u01-g-copy-v2.' + SLOT,seed],['windstars.u01-g-ridge-link-copy-v2.' + SLOT,seed],
 ['windstars.m02-coach47.windstars.u01-g-m02-unified-copy-v2.'+SLOT,extra],['windstars.u01-g-jade-mirror-copy-v2.'+SLOT,extra]])
const old=Object.keys(copy),checkpoint=sha(JSON.stringify(Object.entries(copy)))
assert.equal(checkpoint,'aefb32a4f6eceb5d4a1c2602a654a16ec7e77aed68d774a9258c15e665ae70dc')
const {chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext
const game=await import(pathToFileURL(boot)),viewport={width:844,height:390}
assert.equal(game.expected,build.web)
const report={web:build.web,launcher:sha(read(boot)),source:build.source,checkpoint,viewport,events:[],touches:[],boxes:{},images:{},status:'HOLD',android:'NOT RUN',deviceFPS:'NOT RUN'}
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
      const hero=canvas.c03ReadOnly,m=canvas.__p0Motion83(),c=canvas.__p0Cabin85()
      return {frame:f?.serial,perf:f&&[f.frame,f.sim,f.rapier,f.solver,f.readMs,f.reads,f.render,f.draw,f.tri],n:p.steps,fixed:f?.fixed,solves:f?.solverCalls,stock:s[2],other:s.slice(0,2),motion,stop:active('stop-tide'),tide:JSON.parse(d.m02TideCall??'null'),fleet:[g.vehicles,g.lifts,p.buffers,g.owned,g.fallbacks],
        xyz:hero.p,phase:d.m02RidePhase,owner:d.m02DualActive,station:d.m02Station,revision:+d.m02RideRevision,
        mode:d.m02StopMode,target:d.m02Target,trialHidden:!!control('trial')&&control('trial').hidden&&control('trial').getClientRects().length===0,call:active('call'),board:active('board'),exit:active('exit'),
        text:document.querySelector('#m02-rail-controls > output')?.textContent,foot:hero.grounded,busy:hero.busy,
        capsule:d.m02AvatarCollider==='true',cart:d.m02Cart.split(',').map(Number),block:d.m02Blocker,
        active:p.active,fullIndexes:p.fullIndexes,revokes:m.revokes,refused:m.refused,cabinFailure:c.failure,
        good:!m.revokes&&!m.refused&&!m.reason&&!m.revoked&&!c.failure&&!m.run&&!c.live&&p.active>=106&&p.active<7784&&p.buffers.length===2&&p.buffers.every(Boolean)&&!p.fallback&&!g.fallbacks&&g.vehicles===5&&g.lifts===2&&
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
      if(q.n-start>cap){report.stop=q;console.log('stop',name,JSON.stringify(q));throw Error('incomplete '+name)}
    }
  }
  const a=await wait('ready',q=>q.call&&q.tide?.live&&q.foot&&q.capsule&&!q.busy&&!q.board,150)
  assert(Math.hypot(...a.xyz.map((x,i)=>x-[-94.5,29.068896,-194.057755][i]))<.12&&a.stock[1]===1.8&&a.stock[2]===0)
  await take('ready')
  await tap('call')
  const b=await wait('depart',q=>q.tide?.calling&&q.stop&&q.stock[2]>.16&&!q.board,120)
  await tap('stop-tide')
  const c=await wait('brake',q=>q.tide?.fault==='user-stop'&&!q.tide.calling&&q.stock[2]===0,160)
  const h=await wait('hold',q=>q.n-c.n>=35,120)
  await take('hold')
  await legacy();report.unchanged=old.length
  const [frames,clicks]=await page.evaluate(()=>[window.frames59,window.events59])
  report.touches=clicks;report.observedFrames=frames.length
  report.samples=frames.map(q=>[q.frame,q.n,q.stock[1],q.stock[2],q.tide?.block,q.tide?.fault,q.tide?.arm,q.tide?.calling,q.active,q.good,q.foot,q.capsule,q.busy,q.board,q.tide?.body,q.tide?.live])
  persist()
  assert.deepEqual(clicks.map(q=>q.slice(1,4)),['call','stop-tide'].flatMap(k=>['pointerdown','pointerup','click'].map(t=>[t,k,true])))
  assert(frames.every(q=>q.good&&!q.block&&q.foot&&q.capsule&&!q.busy&&!q.board&&q.phase==='walk'&&q.tide?.live&&q.tide?.body===a.tide.body))
  for(const q of frames)assert.deepEqual(q.other,a.other)
  assert(b.stock[1]>a.stock[1]&&c.stock[1]>b.stock[1]&&h.stock[1]===c.stock[1]&&h.stock[2]===0&&h.tide.fault==='user-stop'&&!h.tide.calling)
  assert.equal(errors.length,0);report.status='PASS'
}finally{
  if(report.status!=='PASS'){
    const last=await page.evaluate(()=>({samples:window.frames59?.length??0,touches:window.events59??[],last:window.frames59?.at(-1)})).catch(()=>null)
    if(last){report.touches=last.touches;report.observedFrames=last.samples;report.last=last.last}
  }
  report.errorCount=errors.length;persist();await ctx.close()
}

