// Read-only production observers. The only fixture writes occur once, before the first station boot.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,mkdirSync,lstatSync,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
process.umask(0o077)
export const sha=b=>createHash('sha256').update(b).digest('hex')
export const base='54946666744e73fb7a04f08e4ecc4f8946621537'
const web='84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb'
const loader='e5610cbb69c84a71b6b82b2be56aaf1bbc11fb2df9240c75741f478800ce75ec'
const source='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513'
export const [candidate,chrome,work]=process.argv.slice(2,5).map(s=>resolve(s))
export const prefix='windstars.u01-g-m02-unified-copy-v2.',slot=prefix+'windstars.save.2'
const boot=join(candidate,'runner/play.mjs'),profile=join(work,'Profile')
assert.equal(sha(read(boot)),loader)
assert.equal(sha(read(chrome)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
assert.equal(JSON.parse(read(join(candidate,'result.json'))).source,source)
const game=await import(pathToFileURL(boot))
assert.equal(game.expected,web)
assert.equal(game.entry,'https://appassets.androidplatform.net/index.html')
const viewport={width:844,height:390}
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
export async function run(lane,old,body){
 const fresh=lane!=='resume',station=lane!=='empty'
 assert(['empty','station','resume'].includes(lane))
 if(fresh)mkdirSync(work,{mode:0o700})
 else{
   const previous=JSON.parse(read(join(work,'station.json')))
   assert.equal(previous.closed,true)
   assert.equal(previous.base,base)
   assert.equal(previous.checkpoint,sha(JSON.stringify(Object.entries(old))))
   assert(lstatSync(work).isDirectory()&&lstatSync(profile).isDirectory()&&lstatSync(join(profile,'Default')).isDirectory())
 }
 const dst=join(work,lane+'.json')
 assert(!existsSync(dst))
 const report={lane,base,source,web,loader,viewport,start:new Date().toISOString(),checkpoint:sha(JSON.stringify(Object.entries(old))),
   observer:sha(read(new URL(import.meta.url))),driver:sha(read(process.argv[1])),seeded:lane==='station',
   hardware:'NOT RUN',android:'NOT RUN',marks:[],inputs:[],frames:[],issues:[],status:'HOLD'}
 const save=()=>write(dst,JSON.stringify(report,null,2)+'\n')
 const note=(...v)=>{console.log(new Date().toISOString(),...v);save()}
 const {chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext
 chromium.launchPersistentContext=async function(directory,options){
   assert.equal(directory,profile)
   assert(options.offline&&options.serviceWorkers==='block')
   const ctx=await launch.call(this,directory,{...options,locale:'zh-CN'})
   await ctx.addInitScript(({entry,old,lane,slot,prefix})=>{
     if(self!==top||location.href!==entry)return
     const l=localStorage,prior=[l.length,sessionStorage.length]
     if(lane!=='resume'&&prior.some(Boolean))throw Error('non-empty profile')
     if(lane==='station')for(const [k,v] of Object.entries(old))l.setItem(k,v)
     const before={prior,exact:Object.keys(old).filter(k=>l.getItem(k)===old[k]).length,
       count:l.length,copyCount:Object.keys(l).filter(k=>k.startsWith(prefix)).length}
     const raw=l.getItem(slot)
     const store=raw&&JSON.parse(raw)
     const initial=raw?{position:store.position,quality:store.prefs.quality,adaptive:store.prefs.adaptive}:null
     Object.defineProperty(window,'readBefore68',{value:{...before,initial}})
   },{entry:game.entry,old,lane,slot,prefix})
   return ctx
 }
 let world
 try{
  note('opening',lane)
  world=await game.openWorld({high:true,test:{directory:work,browser:chrome,viewport,args}})
  const {ctx,page,errors,seen}=world
  page.setDefaultTimeout(50000)
  Object.assign(report,{fresh:world.fresh,version:ctx.browser().version(),errors,entry:page.url()})
  assert.equal(world.fresh,fresh)
  assert.equal(page.url(),game.entry)
  report.initial=await page.evaluate(({old,slot,prefix})=>{
   const q=s=>document.querySelector(s),c=q('#world'),d=c.dataset
   const visible=e=>!!e&&!!e.getClientRects().length&&getComputedStyle(e).visibility==='visible'
   const control=k=>q('#m02-rail-controls [data-m02="'+k+'"]')
   const active=k=>visible(control(k))&&!control(k).disabled
   const inputs=[],frames=[],gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info')
   const legacy=()=>Object.keys(old).filter(k=>localStorage.getItem(k)===old[k]).length
   const pick=k=>JSON.parse(d[k]??'null')
   const sample=()=>{
    const p=c.__p0SealedRead(),g=c.__p0Guard53(),h=c.c03ReadOnly,m=c.__p0Motion83(),b=c.__p0Cabin85()
    const f=c.__p0Frames55(Math.max(0,(frames.at(-1)?.frame??1)-1)).at(-1)
    const t=pick('m02TideCall')
    return {n:p.steps,frame:f?.serial,fixed:f?.fixed,solves:f?.solverCalls,xyz:h.p,ground:h.grounded,busy:h.busy,
     capsule:d.m02AvatarCollider==='true',phase:d.m02RidePhase,action:h.action,anim:h.anim,
     level:q('#quality').selectedIndex,adaptive:q('#adaptive').checked,size:[c.width,c.height],lost:gl.isContextLost(),
     old:legacy(),preview:!!d.androidPreviewBoundary,trial:[...document.querySelectorAll('[data-m02="trial"]')].filter(visible).length,
     active:p.active,guard:[g.vehicles,g.lifts,g.owned,...p.buffers],fallback:!!(p.fallback||g.fallbacks),
     failure:!!(m.revoked||m.revokes||m.refused||m.reason||b.failure),
     stock:pick('m02DualTrains')?.[2],call:active('call'),board:active('board'),stop:active('stop-tide'),
     tide:t&&[t.calling,t.live,t.arm,t.fault,t.travel,t.block,t.position.x,t.position.y,t.position.z,t.body],
     dialog:q('dialog').open}
   }
   const inspect=()=>{
    const h=c.c03ReadOnly,store=JSON.parse(localStorage.getItem(slot)??'null')
    const trialText=(document.body.innerText.match(/试玩边界|铁路试玩|全图探索已关闭|限制试验场|隔离试走|试验限位|封闭试验段|试验支线|试停/g)||[])
    const rail=q('#m02-rail-controls'),yard=pick('m02UnifiedYard'),shaft=pick('m02TideShaft')
    const test=k=>{
     const e=q('#'+k);if(!e)return null
     const r=e.getBoundingClientRect()
     return [k,visible(e),!e.disabled,e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))]
    }
    const perf=q('#ws-full-perf-run'),range=document.createRange()
    range.selectNodeContents(perf)
    return {...sample(),region:q('#name').textContent,layer:q('#en').textContent,route:q('#route').textContent,
      css:[range.getClientRects().length,visible(q('#ws-full-perf-copy'))],hud:['map','settings','F','dodge','E','Q','R','attack','stick','jump','run'].map(test),
      rig:[h.bones,h.clips.length,h.tail,h.colliders,h.bodies],draw:[h.renderer.calls,h.renderer.triangles],hp:q('#hp').style.width,
      quality:q('#quality').selectedOptions[0].text,rail:visible(rail),railText:visible(rail)?rail.innerText:null,trialText,
      trialButtons:[...document.querySelectorAll('[data-m02="trial"]')].map(e=>[e.hidden,visible(e)]),station:d.m02Station,owner:d.m02DualActive,
      trains:pick('m02DualTrains'),yard:[yard.mine.xyz,yard.passenger.xyz,!!yard.receiver?.bufferEnabled,!!yard.receiver?.bufferSolid],
      authority:pick('m02Unified').authority,closed:shaft.closedPort,noPublic:shaft.noPublicRouting,forge:pick('m02RecoveredForge').routable,
      count:localStorage.length,copyCount:Object.keys(localStorage).filter(k=>k.startsWith(prefix)).length,
      saved:store&&{position:store.position,quality:store.prefs.quality,adaptive:store.prefs.adaptive,
       vehicleFields:Object.keys(store).filter(k=>/vehicle|train|rail|cart|shaft|lift/i.test(k))}}
   }
   for(const type of ['keydown','keyup','pointerdown','pointermove','pointerup','pointercancel','click']){
    document.addEventListener(type,e=>{
     if(type==='pointermove'&&!e.buttons)return
     const target=e.target.closest?.('button,summary,canvas')
     const label=e.code||target?.dataset.m02||target?.id||target?.textContent.slice(0,22)
     inputs.push([c.__p0SealedRead().steps,type,label,e.isTrusted,e.clientX??null,e.clientY??null,e.button??null])
    },true)
   }
   function watch(){
     const x=sample()
     if(x.frame&&x.frame!==frames.at(-1)?.frame)frames.push(x)
     requestAnimationFrame(watch)
   }
   Object.defineProperty(window,'watch68',{value:{inspect,frames,inputs}})
   watch()
   return {...window.readBefore68,offline:!navigator.onLine&&!navigator.serviceWorker?.controller,viewport:[innerWidth,innerHeight],
    dpr:devicePixelRatio,renderer:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)}
  },{old,slot,prefix})
  const flush=async()=>{
   const rows=await page.evaluate(()=>({inputs:window.watch68.inputs,frames:window.watch68.frames}))
   Object.assign(report,rows,{assets:seen.size,essential:['index.html','liora.glb','scenery.glb','strokes.ktx2'].filter(k=>seen.has(k))})
   save()
  }
  const mark=async label=>{
   const s=await page.evaluate(()=>window.watch68.inspect())
   report.marks.push({label,...s});await flush();note(label,s.n,s.xyz,s.quality,s.size,s.stock,s.tide?.slice(0,6))
   return s
  }
  const wait=async(pred,cap=130)=>{
   const start=Date.now();let first
   while(Date.now()-start<75000){
    const s=await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(window.watch68.frames.at(-1)))))
    if(!s)continue
    first??=s.n
    if(pred(s))return s
    if(s.n-first>cap)break
   }
   await flush()
   throw Error('condition missing within observation budget')
  }
  const drag=async dx=>{
   const a=await page.evaluate(dx=>{
    const c=document.querySelector('#world')
    for(const y of [183,198,173,221,147,240])for(let x=450;x<innerWidth-28;x+=20)
     if(x+dx>6&&x+dx<innerWidth-6&&document.elementFromPoint(x,y)===c&&document.elementFromPoint(x+dx,y)===c)return [x,y]
    throw Error('no clear camera drag')
   },dx)
   await page.mouse.move(...a)
   await page.mouse.down({button:'right'})
   try{await page.mouse.move(a[0]+dx,a[1])}finally{await page.mouse.up({button:'right'})}
   return [a[0],a[1],dx]
  }
  const safe=async(name,fn)=>{
    try{return await fn()}catch(e){report.issues.push([name,String(e.message).split('\n')[0].slice(0,170)]);note('HOLD',name,report.issues.at(-1));return false}
  }
  try{
   await wait(s=>s.ground&&s.n>=36)
   await body({report,mark,page,ctx,wait,drag,safe,flush,note})
  }finally{
   await flush()
   const current=await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),Object.keys(old))
   assert.deepEqual(current,Object.values(old))
   report.legacyAtEnd=sha(JSON.stringify(Object.keys(old).map((k,i)=>[k,current[i]])))
   report.savedEndHash=sha(await page.evaluate(slot=>localStorage.getItem(slot),slot))
   assert.equal(report.legacyAtEnd,report.checkpoint)
   await page.close({runBeforeUnload:true})
   await ctx.close()
   report.closed=true
   assert.equal(errors.length,0)
  }
  report.status=report.issues.length?'HOLD':'CAPTURED'
 }catch(e){
  report.issues.push(['run',String(e.message).split('\n')[0].slice(0,200)])
  console.error(e);process.exitCode=1
 }finally{
  chromium.launchPersistentContext=launch
  if(world&&!report.closed)await world.ctx.close().catch(()=>{})
  report.end=new Date().toISOString()
  note(lane,report.status,report.frames.length,report.inputs.length,report.issues.length)
 }
}
