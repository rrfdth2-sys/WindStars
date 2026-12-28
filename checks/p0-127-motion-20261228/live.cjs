// Starts the shipped play.mjs --high CLI. Keep the actual game clock untouched.
'use strict'
const {readFileSync:read,writeFileSync:write,existsSync:exists}=require('node:fs')
const {join,resolve}=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto')
const sha=b=>createHash('sha256').update(b).digest('hex'),json=p=>JSON.parse(read(p))
const {WS_OUT:out,CHROMIUM_BIN:chrome,WS_INPUT:fixture,WS_SEED:seed,WS_CASE:mode,HOME:home}=process.env
const root=process.cwd(),boot=join(root,'play.mjs'),entry='https://appassets.androidplatform.net/index.html'
const {chromium}=require(join(root,'runtime/index.js')),launch=chromium.launchPersistentContext
const {homedir}=require('node:os'),fresh=mode!=='reopen'
assert.equal(homedir(),home);assert.equal(process.argv[1],boot);assert.deepEqual(process.argv.slice(2),['--high'])
assert.equal(sha(read(chrome)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
assert.equal(sha(read(seed)),'c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0')
assert.equal(sha(read(fixture)),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')
const data=json(fixture),base='windstars.save.2',slot='windstars.u01-g-m02-unified-copy-v2.'+base
data.position={region:'windstars.base.site.silver',layer:'L0',xyz:[49.5,19.589317319238802,-182.057755],yaw:0}
const val=JSON.stringify(data),extra=JSON.stringify(json(seed)),copy=Object.fromEntries([[base,val],['wind-stars-v1','{"open":[0,1],"found":[5,20]}'],
 ['windstars.backup.pre2','{"open":[0],"found":[5]}'],['windstars.backup.import',val],
 ['windstars.u01-g-copy-v2.'+base,val],['windstars.u01-g-ridge-link-copy-v2.'+base,val],
 ['windstars.m02-coach47.windstars.u01-g-m02-unified-copy-v2.'+base,extra],['windstars.u01-g-jade-mirror-copy-v2.'+base,extra]])
const tide=['brake','away'].includes(mode)
assert.equal(sha(JSON.stringify(Object.entries(copy))),'aefb32a4f6eceb5d4a1c2602a654a16ec7e77aed68d774a9258c15e665ae70dc')
const rec={mode,boot:sha(read(boot)),command:'node play.mjs --high',audit:sha(read(__filename)),errors:[],states:[],start:new Date().toISOString()}
const save=()=>write(join(out,mode+'.json'),JSON.stringify(rec,null,2)+'\n')
const assets=new Set()
chromium.launchPersistentContext=async function(dir,opts){
 assert.equal(dir,join(home,'.local/share/WindStars/R8-63-Unified-Rail-Private/Profile'))
 assert.equal(exists(join(dir,'Default')),!fresh)
 assert(opts.offline&&opts.serviceWorkers==='block'&&!opts.headless)
 const ctx=await launch.call(this,dir,{...opts,headless:true,chromiumSandbox:false,executablePath:chrome,
  isMobile:true,hasTouch:true,locale:'zh-CN',viewport:{width:844,height:390},deviceScaleFactor:1,
  args:['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 rec.engine=ctx.browser().version()
 ctx.on('close',()=>{rec.closed=true;save()});ctx.browser().on('disconnected',()=>{rec.disconnected=true;save()})
 await ctx.addInitScript(({entry,tide,copy,slot})=>{
  if(location.href!==entry||self!==top)return
  if(tide){
   if(localStorage.length||sessionStorage.length)throw Error('expected fresh profile')
   for(const [k,v]of Object.entries(copy))localStorage.setItem(k,v)
  }
  const before=localStorage.getItem(slot),events=[]
  Object.defineProperty(window,'test127',{value:{events,before,copy:tide?copy:{}}})
  for(const type of ['keydown','keyup','pointerdown','pointerup','click'])document.addEventListener(type,e=>{
   const el=e.target.closest?.('button'),id=e.code||el?.dataset?.m02||el?.id
   if(id)events.push([document.querySelector('#world')?.__p0SealedRead?.().steps,type,id,e.isTrusted,e.pointerType])
  },true)
 },{entry,tide,copy,slot})
 const page=ctx.pages()[0]
 page.on('pageerror',e=>rec.errors.push(e.message.slice(0,180)))
 page.on('crash',()=>rec.errors.push('crash'))
 page.on('response',r=>{
  const u=new URL(r.url());if(u.origin!==new URL(entry).origin||r.status()>=400)rec.errors.push('non-local or failed response')
  else assets.add(u.pathname.slice(1))
 })
 async function exercise(){
  await page.waitForURL(entry,{timeout:360000,waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>document.body.dataset.ready==='1'&&!document.querySelector('dialog').open&&document.querySelector('#quality').selectedIndex===2,null,{timeout:600000})
  if(await page.locator('#adaptive').isChecked()){
   await page.locator('#settings').click();await page.locator('#adaptive').uncheck();await page.locator('#close').click()
  }
  const state=async label=>{
   const z=await page.evaluate(({label,slot})=>{
    const c=document.querySelector('#world'),d=c.dataset,s=c.__p0SealedRead(),g=c.__p0Guard53(),h=c.c03ReadOnly,j=k=>JSON.parse(d[k]??'null')
    const gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info')
    const k=window.test127,slotData=JSON.parse(localStorage.getItem(slot)??'null')
    const ok=id=>{const b=document.querySelector('#m02-rail-controls [data-m02="'+id+'"]');return b&&!b.disabled&&!!b.getClientRects().length}
    return {label,n:s.steps,full:s.fullIndexes,queries:s.queries,quality:document.querySelector('#quality').selectedIndex,adaptive:document.querySelector('#adaptive').checked,
     canvas:[c.width,c.height],graphics:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),lost:gl.isContextLost(),offline:!navigator.onLine,
     position:h.p,rig:[h.bones,h.clips.length],inventory:[h.colliders,h.bodies],guard:[g.vehicles,g.lifts,g.owned,s.active,...s.buffers],fallback:!!(g.fallbacks||s.fallback),
     train:j('m02DualTrains')[2],call:j('m02TideCall'),phase:d.m02RidePhase,owner:d.m02DualActive,locked:j('m02TideSwitch')?.real?.locked,canCall:!!ok('call'),canBoard:!!ok('board'),
     ground:h.grounded,free:d.m02AvatarCollider==='true'&&!h.busy,closed:j('m02TideShaft').noPublicRouting&&!j('m02RecoveredForge').routable,
     preserved:Object.entries(k.copy).filter(([key,v])=>localStorage.getItem(key)===v).length,events:k.events,
     save:slotData&&{p:slotData.position.xyz,quality:slotData.prefs.quality,adaptive:slotData.prefs.adaptive,region:slotData.position.region}}
   },{label,slot})
   rec.states.push(z);save();console.log('Observed',label,z.n,z.guard,z.inventory,z.train,z.call?.fault,z.canCall,z.free)
   assert.equal(z.quality,2);assert(!z.adaptive&&!z.lost&&z.closed&&z.offline&&!z.fallback)
   assert(z.guard[0]===5&&z.guard[1]===2&&z.guard[4]&&z.guard[5]&&z.preserved===(tide?8:0))
   return z
  }
  const advance=n=>page.waitForFunction(n=>document.querySelector('#world').__p0SealedRead().steps>=n,n,{timeout:300000})
  const tap=async id=>{
   const xy=await page.evaluate(id=>{
    const el=[...document.querySelectorAll('#m02-rail-controls [data-m02="'+id+'"]')].find(b=>!b.disabled&&b.getClientRects().length)
    if(!el)throw Error('No control '+id)
    const b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2
    if(!el.contains(document.elementFromPoint(x,y)))throw Error('covered '+id)
    return [x,y]
   },id)
   await page.touchscreen.tap(...xy)
  }
  await advance(48)
  const start=await state('start');assert(start.free&&start.ground)
  await page.screenshot({path:join(out,mode+'-entry.png'),timeout:90000})
  if(tide){
   assert(start.canCall&&!start.canBoard)
   await tap('call')
   await page.waitForFunction(()=>{const d=document.querySelector('#world').dataset;return JSON.parse(d.m02TideCall).calling&&JSON.parse(d.m02DualTrains)[2][2]>.25},null,{timeout:300000})
   const a=await state('moving');assert(a.call.calling&&!a.canBoard)
   if(mode==='brake'){
    await page.waitForFunction(()=>{const d=document.querySelector('#world').dataset;return JSON.parse(d.m02TideSwitch).real.locked==='west'&&JSON.parse(d.m02DualTrains)[2][2]>.85},null,{timeout:360000})
    await state('west');await tap('stop-tide')
   }else{
    // The Tide HUD is owned by a dispatcher only while in range or
    // actively dispatching. Once outside, observe the global trains, then
    // return on foot to get a new Tide panel before checking its fault.
    await page.waitForFunction(()=>{const d=document.querySelector('#world').dataset;return JSON.parse(d.m02TideSwitch).real.locked==='west'&&JSON.parse(d.m02DualTrains)[2][1]>5.7},null,{timeout:360000})
    const line=await state('west')
    const walk=async(code,limit,origin,threshold,outside)=>{
      await page.keyboard.down(code)
      try{await page.waitForFunction(({limit,origin,threshold,outside})=>{
       const c=document.querySelector('#world'),p=c.c03ReadOnly.p,dist=Math.hypot(p[0]-origin[0],p[2]-origin[2])
       return c.__p0SealedRead().steps>=limit||(outside?dist>threshold:dist<threshold)
      },{limit,origin,threshold,outside},{timeout:180000})}
      finally{await page.keyboard.up(code)}
    }
    const dist=b=>Math.hypot(b.position[0]-line.position[0],b.position[2]-line.position[2])
    await walk('KeyW',line.n+120,line.position,1.67,true)
    const left=await state('left')
    rec.awayM=dist(left);assert(rec.awayM>1.36)
    await page.waitForFunction(()=>{const d=document.querySelector('#world').dataset;return d.m02DualActive!=='m02.ridge-tide'&&JSON.parse(d.m02DualTrains)[2][2]===0},null,{timeout:150000})
    const parked=await state('parked-away')
    await advance(parked.n+60)
    const still=await state('held-away')
    assert.deepEqual(parked.train,still.train)
    // The deck stands above the surrounding terrain. Use the actual jump
    // action to step back onto it. Wait for landing before reading the HUD.
    assert(still.ground)
    await page.keyboard.press('Space')
    await walk('KeyS',still.n+82,line.position,1.02,false)
    await advance(still.n+96)
    const back=await state('back')
    assert(back.ground)
    rec.backM=dist(back);assert(rec.backM<1.36)
    assert.deepEqual(back.train,still.train)
   }
   await page.waitForFunction(()=>{const d=document.querySelector('#world').dataset,t=JSON.parse(d.m02TideCall);return t.fault&&!t.calling&&JSON.parse(d.m02DualTrains)[2][2]===0},null,{timeout:300000})
   const stopped=await state('stopped');await advance(stopped.n+60)
   const hold=await state('hold')
   assert.equal(hold.train[1],stopped.train[1]);assert.equal(hold.train[2],0)
   assert(hold.events.some(e=>e[1]==='click'&&e[2]==='call'&&e[3]))
   if(mode==='brake')assert(hold.call.fault==='user-stop'&&hold.events.some(e=>e[1]==='click'&&e[2]==='stop-tide'&&e[3]))
   else assert(hold.call.fault==='platform')
  }else if(fresh){
   await page.keyboard.down('KeyS')
   try{await advance(start.n+60)}finally{await page.keyboard.up('KeyS')}
   const n=await page.evaluate(()=>document.querySelector('#world').__p0SealedRead().steps);await advance(n+24)
   await page.keyboard.press('Escape');await page.locator('dialog[open] #close').click();await advance(n+42)
   const z=await state('saved')
   rec.distance=Math.hypot(start.position[0]-z.position[0],start.position[2]-z.position[2])
   assert(rec.distance>.5&&z.ground&&z.free&&z.save)
  }else{
   const end=json(join(out,'fresh.json')).states.at(-1)
   assert(start.save.region===end.save.region)
   rec.reloadDistance=Math.hypot(...start.position.map((x,i)=>x-end.position[i]));assert(rec.reloadDistance<.12)
  }
  assert(['index.html','liora.glb','scenery.glb'].every(k=>assets.has(k)))
  rec.assetCount=assets.size;assert.deepEqual(rec.errors,[]);rec.pass=true;save()
  await page.close({runBeforeUnload:true})
 }
 exercise().catch(async e=>{
  rec.errors.push(String(e.message).slice(0,200));console.error(e);process.exitCode=1;save()
  if(!page.isClosed())await page.close({runBeforeUnload:true}).catch(()=>{})
  await ctx.close().catch(()=>{})
 })
 return ctx
}
process.on('exit',code=>{rec.code=code;rec.end=new Date().toISOString();save()})
