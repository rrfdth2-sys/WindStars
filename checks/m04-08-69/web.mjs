// Local offline production Web. The launcher validates every file and loads only its own origin.
// Only a new ephemeral profile is seeded, from the unedited native tide checkpoint.
import assert from "node:assert/strict"
import {readFileSync as read,writeFileSync as write,mkdirSync,existsSync} from "node:fs"
import {join,resolve} from "node:path"
import {pathToFileURL} from "node:url"
import {createHash} from "node:crypto"
import {createRequire} from "node:module"
process.umask(0o077)
const [bundle,approach,out]=process.argv.slice(2).map(s=>resolve(s))
assert(out&&!existsSync(out)&&process.env.CHROMIUM_BIN,"BUNDLE APPROACH NEW_OUT, export CHROMIUM_BIN")
const hash=b=>createHash("sha256").update(b).digest("hex")
const launcher=join(bundle,"play.mjs"),game=await import(pathToFileURL(launcher))
assert.equal(hash(read(launcher)),"74835e1e8358cdad4e3e2fe5bebf36153d75486025ab9c16707d0d385d6e6fd0")
assert.equal(game.expected,"c31c63591750b8ad8c40ad9c1b1fa4aa50005fad67406600d59c72d14632e55b")
const start=Date.now(),log=(...args)=>console.log(Math.round((Date.now()-start)/1000),...args)
const base=JSON.parse(read(approach)),seed=JSON.parse(read(approach+".slot.local.json"))
const home="m02.tide-ledge.b",owner="m02.ridge-tide",id=owner+".loaded"
const prefix="windstars.u01-g-m02-unified-copy-v2.",key=prefix+"windstars.save.2"
assert(base.end.station===home&&base.end.ground&&base.end.hp===100&&base.end.layer==="L-2")
assert(Object.keys(seed).length===base.savedKeys&&Object.keys(seed).every(k=>k.startsWith(prefix)))
assert(JSON.parse(seed[key]).position.layer==="L-2")
mkdirSync(out)
const {chromium}=createRequire(launcher)("./runtime/index.js")
const launch=chromium.launchPersistentContext
const viewport={width:960,height:540}
const args=["--disable-background-networking","--disable-background-timer-throttling","--disable-renderer-backgrounding",
 "--disable-audio-output","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]
chromium.launchPersistentContext=async function(dir,opt){
 const ctx=await launch.call(this,dir,{...opt,hasTouch:true,isMobile:true,locale:"zh-CN"})
 await ctx.addInitScript(({url,seed})=>{
  if(location.href!==url||self!==top)return
  if(localStorage.length||sessionStorage.length)throw Error("non-empty test profile")
  for(const [k,v] of Object.entries(seed))localStorage.setItem(k,v)
  const inputs=[]
  Object.defineProperty(window,"testInputs08",{value:inputs})
  document.addEventListener("click",e=>{
   const b=e.target.closest("#m02-rail-controls button")
   if(b)inputs.push(["tap",b.dataset.m02||b.dataset.m02Shaft,b.textContent,e.isTrusted,e.pointerType])
  },true)
  for(const type of ["keydown","keyup"])window.addEventListener(type,e=>{
   if(["KeyW","KeyS","KeyF"].includes(e.code))inputs.push([type,e.code,e.isTrusted])
  },true)
 },{url:game.entry,seed})
 return ctx
}
const {page,ctx,errors,seen,fresh}=await game.openWorld({high:true,test:{directory:out,browser:process.env.CHROMIUM_BIN,viewport,args}})
chromium.launchPersistentContext=launch
const data={status:"HOLD",entry:game.entry,manifest:game.expected,launcher:hash(read(launcher)),assets:seen.size,
   nativeTick:base.end.tick,browser:ctx.browser().version(),viewport,fresh,events:[],shots:{},errors}
const save=()=>write(join(out,"result.json"),JSON.stringify(data,null,2)+"\n",{mode:0o600})
try{
 assert(fresh&&page.url()===game.entry&&["liora.glb","index.html","scenery.glb"].every(k=>seen.has(k)))
 page.setDefaultTimeout(120000)
 const frame=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(true))))
 const readUI=()=>page.evaluate(()=>{
   const q=s=>document.querySelector(s),c=q("#world"),d=c.dataset,o=c.c03ReadOnly,ui=q("#m02-rail-controls")
   const j=k=>JSON.parse(d[k]??"null"),v=j("m02LiftRide"),t=j("m02TideShaft"),p=c.__p0SealedRead(),guard=c.__p0Guard53()
   const gl=c.getContext("webgl2"),ext=gl.getExtension("WEBGL_debug_renderer_info")
   const active=[...ui.querySelectorAll("button")].filter(b=>b.getClientRects().length).map(b=>b.textContent)
   return {quality:q("#quality").selectedIndex,size:[c.width,c.height],adaptive:q("#adaptive").checked,
    offline:!navigator.onLine&&!navigator.serviceWorker?.controller,weather:q("#weather").selectedIndex,
    gl:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),lost:gl.isContextLost(),
    p:o.p,ground:o.grounded,busy:o.busy,hp:parseFloat(q("#hp").style.width),bones:o.bones,
    bodies:o.bodies,colliders:o.colliders,active:p.active,steps:p.steps,controllers:p.controllers,buffers:p.buffers,fallback:p.fallback,
    vehicles:guard.vehicles,lifts:guard.lifts,owned:guard.owned,fullResets:guard.fallbacks,query:!!c.__p0Query56,
    authority:j("m02Unified").authority,owners:j("m02Unified").owners,closed:t.closedPort,noPublic:t.noPublicRouting,
    routable:j("m02RecoveredForge").routable,signal:t.signal,vehicle:t.id,owner:d.m02DualActive,phase:d.m02RidePhase,
    station:d.m02Station,revision:+d.m02RideRevision,board:d.m02CanBoard==="true",capsule:d.m02AvatarCollider==="true",
    s:+d.m02RailS,speed:+d.m02Speed,car:d.m02Cart,blocker:d.m02Blocker??null,brake:v?.brake,sw:j("m02TideSwitch"),
    buttons:active,slider:document.querySelectorAll('[data-m02="speed"]').length,
    text:ui.querySelector(":scope > output")?.textContent,inputs:window.testInputs08.slice(),
    keys:Object.keys(localStorage).sort(),session:Object.keys(sessionStorage).sort()}
 })
 const mark=(name,q)=>{
   const {inputs,...w}=q
   data.events.push({name,...w});data.inputs=inputs;save()
   log(name,q.steps,q.phase,q.s,q.speed,q.revision,q.buttons,q.text,q.sw?.real?.locked)
   assert(q.quality===2&&!q.adaptive&&q.offline&&!q.lost&&q.weather<=1&&q.hp===100&&q.bones===65)
   assert(q.bodies===1414&&q.colliders>20000&&q.query&&q.buffers.length===2&&q.buffers.every(Boolean))
   assert(q.vehicles===5&&q.lifts===2&&q.owned===7784&&q.authority==="native-services-only"&&q.owners.length===3)
   assert(q.closed==="m02.ridge-link.run.end"&&q.noPublic&&!q.routable&&q.vehicle===id&&q.owner===owner)
   assert(!q.slider&&q.keys.includes(key)&&q.keys.every(k=>k.startsWith(prefix)||k==="windstars.u01-g-copy-v2.wayfinding.1"))
   assert.deepEqual(errors,[])
 }
 const capture=async name=>{
   const image=await page.screenshot({path:join(out,name+".png"),timeout:75000})
   data.shots[name]={bytes:image.length,sha256:hash(image)}
   assert(image.length>8000);save()
 }
 const wait=async(name,condition,ms=100000)=>{
   const end=Date.now()+ms
   for(;;){
     const q=await readUI()
     if(condition(q)){mark(name,q);return q}
     if(q.blocker||Date.now()>end){mark(name+"-incomplete",q);throw Error(name+" stopped before target")}
     await frame()
   }
 }
 const tap=async selector=>page.locator("#m02-rail-controls "+selector).tap({timeout:120000})
 await page.evaluate(()=>{
   document.querySelector("#settings").click()
   for(const k of ["adaptive","flow"]){const check=document.getElementById(k);if(check.checked)check.click()}
   document.querySelector("#close").click()
 })
 await frame()
 const first=await wait("restored",q=>q.station===home&&q.ground&&q.capsule&&q.board&&!q.busy&&q.revision===0)
 data.restoreErrorM=Math.hypot(...first.p.map((x,i)=>x-base.end.p[i]))
 assert(data.restoreErrorM<.25&&first.buttons.includes("上车"))
 await tap('[data-m02="board"]')
 const seated=await wait("boarded",q=>q.phase==="ride"&&q.busy&&!q.capsule&&q.revision===1)
 assert(seated.car===first.car&&seated.buttons.includes("前进")&&seated.buttons.includes("后退"))
 await capture("seated")
 const drive=async(k,name,condition)=>{
   await page.keyboard.down(k)
   try{
     await wait(name+"-moving",q=>q.phase==="ride"&&q.speed*(k==="w"?1:-1)>0)
     return await wait(name+"-stopped",condition)
   }finally{await page.keyboard.up(k)}
 }
 const signal=await drive("w","signal",q=>q.phase==="ride"&&q.s===q.signal&&q.speed===0)
 assert(!signal.station&&signal.revision===1)
 await wait("brake-after-release",q=>q.phase==="ride"&&q.speed===0&&q.s===q.signal&&q.brake==="brake",30000)
 await page.keyboard.press("f");await frame()
 const refused=await wait("off-platform-refusal",q=>q.phase==="ride"&&q.s===q.signal&&q.text.includes("站台"))
 assert(!refused.capsule&&refused.revision===1&&refused.busy)
 for(const side of ["west","main"]){
   await tap('[data-m02-shaft="'+side+'"]')
   const stop=await wait("locked-"+side,q=>q.sw.selected===side&&q.sw.real.locked===side&&q.sw.real.seated===side&&
      !q.sw.real.moving&&q.sw.real.proved&&!q.sw.pending&&q.speed===0&&q.s===q.signal&&(side==="main"||q.sw.authorized))
   assert(stop.sw.denied===0)
   if(side==="west")await capture("switch")
 }
 const back=await drive("s","return",q=>q.station===home&&q.speed===0&&q.s===first.s)
 assert.equal(back.car,first.car)
 await tap('[data-m02="exit"]')
 const foot=await wait("alighted",q=>q.phase==="walk"&&q.station===home&&q.board&&q.ground&&q.capsule&&!q.busy&&q.revision===2)
 assert.equal(foot.car,first.car)
 for(const b of ["board","west","main","exit"])assert(data.inputs.some(a=>a[0]==="tap"&&a[1]===b&&a[3]&&a[4]==="touch"),b)
 for(const k of ["KeyW","KeyS","KeyF"])for(const t of ["keydown","keyup"])assert(data.inputs.some(a=>a[0]===t&&a[1]===k&&a[2]),k)
 assert.deepEqual(errors,[])
 data.status="PASS";save();log("PASS",data.inputs)
}finally{save();await ctx.close()}

