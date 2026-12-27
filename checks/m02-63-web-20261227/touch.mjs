// Offline production launcher. Fresh, isolated profile. Identical isolated eight-key fixture, immutable production scripts.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,appendFileSync as append,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
const sha=b=>createHash('sha256').update(b).digest('hex'),json=f=>JSON.parse(read(f))
const [candidate,native,fixture,out,chrome]=process.argv.slice(2,7).map(s=>resolve(s))
const lane=process.argv[7]??'positive'
assert(['positive','estop','leave'].includes(lane))
const build=json(join(candidate,'result.json')),boot=join(candidate,'runner/play.mjs')
assert.equal(build.web,'84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb')
assert.equal(build.source,'c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513')
assert.equal(sha(read(boot)),'e5610cbb69c84a71b6b82b2be56aaf1bbc11fb2df9240c75741f478800ce75ec')
assert.equal(sha(read(chrome)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
assert.equal(sha(read(fixture)),'c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0')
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
const report={lane,observer:sha(read(new URL(import.meta.url))),start:new Date().toISOString(),base:'54946666744e73fb7a04f08e4ecc4f8946621537',web:build.web,launcher:sha(read(boot)),source:build.source,checkpoint,viewport,events:[],touches:[],boxes:{},images:{},status:'HOLD',android:'NOT RUN',deviceFPS:'NOT RUN'}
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
      if(b)input.push([document.querySelector('#world').__p0SealedRead().steps,type,b.dataset.m02,e.isTrusted,e.pointerType??null,e.clientX,e.clientY])
    },true)
  },{entry:game.entry,copy})
  return ctx
}
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
const {page,ctx,errors,seen,fresh}=await game.openWorld({high:false,test:{directory:out,browser:chrome,viewport,args}})
chromium.launchPersistentContext=launch
let cursor=0
const flush=async()=>{
  const [rows,inputs]=await page.evaluate(i=>[window.frames59?.slice(i)??[],window.events59??[]],cursor)
  if(rows.length)append(join(out,'frames.jsonl'),rows.map(r=>JSON.stringify(r)+'\n').join(''))
  report.observedFrames=cursor+=rows.length;report.touches=inputs
  if(rows.length)report.last=rows.at(-1)
  persist()
}
try{
  const cdp=await ctx.newCDPSession(page)
  const legacy=async()=>assert.deepEqual(await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),old),old.map(k=>copy[k]))
  assert(fresh&&page.url()===game.entry&&['index.html','liora.glb','scenery.glb'].every(k=>seen.has(k)))
  report.fresh=fresh;report.version=ctx.browser().version();report.assetCount=seen.size
  await legacy()
  report.environment=await page.evaluate((original)=>{
    const canvas=document.querySelector('#world'),d=canvas.dataset,gl=canvas.getContext('webgl2')
    const ext=gl.getExtension('WEBGL_debug_renderer_info'),ui=document.querySelector('#m02-rail-controls')
    const samples=[],control=k=>document.querySelector('#m02-rail-controls [data-m02="'+k+'"]')
    const active=k=>{const b=control(k);return !!b&&!b.disabled&&b.getClientRects().length>0}
    const read=()=>{
      const track=canvas.__p0Frames55(Math.max(0,(samples.at(-1)?.frame??1)-1)),f=track.at(-1)
      const p=canvas.__p0SealedRead(),g=canvas.__p0Guard53(),s=JSON.parse(d.m02DualTrains)
      const call=control('call'),motion=JSON.parse(call?.dataset.motion??'null')
      const hero=canvas.c03ReadOnly,m=canvas.__p0Motion83(),c=canvas.__p0Cabin85()
      const yard=JSON.parse(d.m02UnifiedYard??'null'),pick=k=>JSON.parse(d[k]??'null')
      return {frame:f?.serial,observed:performance.now(),wall:Date.now(),ownerSteps:f?.ownerSteps,legacy:Object.keys(original).filter(k=>localStorage.getItem(k)===original[k]).length,
        lift:pick("m02LiftRide"),switch:pick("m02TideSwitch"),proof:pick("m02TideProofs"),dismount:pick("m02ShaftDismount"),
        mounted:d.m02RidePhase==='ride',canBoard:d.m02CanBoard==='true',queries:+d.m02Queries,railMotion:d.m02RailMotion,
        yard:yard&&[yard.mine,yard.passenger,yard.occupiedAvatar,yard.dock?.open,yard.receiver?.bufferEnabled,yard.receiver?.bufferSolid],
        fallback:p.fallback??null,weather:document.querySelector('#weather').selectedIndex,hp:document.querySelector('#hp').style.width,
        perf:f&&[f.frame,f.sim,f.rapier,f.solver,f.readMs,f.reads,f.render,f.draw,f.tri],n:p.steps,fixed:f?.fixed,solves:f?.solverCalls,stock:s[2],other:s.slice(0,2),motion,stop:active('stop-tide'),tide:JSON.parse(d.m02TideCall??'null'),fleet:[g.vehicles,g.lifts,p.buffers,g.owned,g.fallbacks],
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
  },copy)
  console.log('environment',report.environment);persist()
  assert(report.environment.offline&&report.environment.coarse&&report.environment.closed==='m02.ridge-link.run.end'&&
    report.environment.noPublic&&report.environment.authority==='native-services-only')
  const take=async name=>{
    await flush();const pre=report.last.n
    const {data}=await cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false})
    const b=Buffer.from(data,'base64');assert(b.length>10000)
    write(join(out,name+'.png'),b,{flag:'wx'});await flush();report.images[name]={bytes:b.length,sha256:sha(b),pre,post:report.last.n};persist()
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
      if(q.frame-(report.last?.frame??0)>15){await flush();if(q.frame%160<16)console.log("progress",q.frame,q.n,q.stock,q.tide?.block,q.lift?.phase,q.lift?.y,q.text)}
      if(q.tide?.fault&&lane==="positive"){await flush();throw Error("call stopped "+q.tide.fault)}
      if(pred(q)){report.events.push({name,...q});console.log(name,q.frame,q.n,q.stock,q.text);persist();return q}
      if(!start)start=q.n
      if(q.n-start>cap){report.stop=q;console.log('stop',name,JSON.stringify(q));throw Error('incomplete '+name)}
    }
  }
  const a=await wait('ready',q=>q.call&&q.tide?.live&&q.foot&&q.capsule&&!q.busy&&!q.board,150)
  assert(Math.hypot(...a.xyz.map((x,i)=>x-[-94.5,29.068896,-194.057755][i]))<.12&&Math.abs(a.stock[1]-1.8)<1e-9&&a.stock[2]===0)
  await take('ready')
  await tap('call')
  const b=await wait('depart',q=>q.tide?.calling&&q.stop&&q.stock[2]>.16&&!q.board,120)
  if(lane==='positive'){
    await take('depart')
    const seenStates=new Set()
    const shot=async(k,pred)=>{if(pred&&!seenStates.has(k)){seenStates.add(k);await take(k)}}
    const started=b.n
    for(;;){
      const q=await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>done(window.frames59.at(-1)))))
      if(q.frame-(report.last?.frame??0)>12)await flush()
      if(q.frame-(report.progress??0)>=90){
        report.progress=q.frame;console.log("progress",q.frame,q.n,q.stock,q.tide?.block,q.lift?.phase,q.lift?.y,q.text)
      }
      if(q.tide?.fault||q.n-started>12600){await take("halt");throw Error("stopped "+q.tide?.fault)}
      await shot('points',q.switch?.real?.moving)
      await shot('west',q.switch?.real?.occupied&&q.switch.real.locked==='west')
      await shot('low',q.tide?.block==='lift'&&q.lift?.side==='low')
      await shot('rising',q.lift?.y>=25&&q.lift?.v>0)
      await shot('upper',q.tide?.block==='upper'&&q.stock[1]>43)
      await shot('approach',q.stock[1]>126&&q.stock[2]>0)
      if(!q.tide?.calling&&q.board&&q.canBoard&&q.stock[2]===0)break
    }
    await wait('high',q=>q.board&&q.canBoard&&q.capsule&&!q.busy&&q.foot,120)
    await take('high');await tap('board')
    const on=await wait('seated',q=>q.mounted&&q.busy&&!q.capsule&&q.exit,150)
    await take('seated');await tap('exit')
    const off=await wait('walk',q=>!q.mounted&&!q.busy&&q.phase==='walk'&&q.capsule&&q.foot&&q.board&&q.canBoard&&q.dismount,150)
    await wait('settled',q=>q.n-off.n>=48&&q.canBoard&&q.foot&&q.capsule&&!q.busy,160)
    await take('settled')
  }else{
    if(lane==='estop')await tap('stop-tide')
    else{
      report.keySteps=[]
      report.keySteps.push((await page.evaluate(()=>window.frames59.at(-1))).n)
      await page.keyboard.down('KeyW')
      try{await wait('leaving',q=>q.tide?.fault||q.n-report.keySteps[0]>=54,90)}
      finally{await page.keyboard.up('KeyW');report.keySteps.push((await page.evaluate(()=>window.frames59.at(-1))).n)}
    }
    const c=await wait('brake',q=>!!q.tide?.fault&&!q.tide.calling&&q.stock[2]===0,200)
    await wait('hold',q=>q.n-c.n>=48,120)
    await take('hold')
  }
  await legacy();report.unchanged=old.length;await flush()
  assert.equal(errors.length,0)
  report.status='CAPTURED'
}finally{
  await flush().catch(()=>{})
  report.end=new Date().toISOString();report.errorCount=errors.length;persist();await ctx.close()
}
