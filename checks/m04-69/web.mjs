// Test only. Use the real offline launcher and an empty temporary browser profile for each check.
// The only handoffs allowed are saved by native.mjs while standing on the candidate walk.
import assert from "node:assert/strict"
import {readFileSync as read,writeFileSync as write,mkdirSync,existsSync} from "node:fs"
import {resolve,join} from "node:path"
import {pathToFileURL} from "node:url"
import {createHash} from "node:crypto"
import {createRequire} from "node:module"
process.umask(0o077)
const [bundle,native,out]=process.argv.slice(2,5).map(x=>resolve(x)),site=process.argv[5]
const sites={camp:["01","L0","风语草原"],petalshade:["01","L0","霞荫花湾"],"mica-brow":["03","L-1","折光大矿厅"]}
assert(process.env.CHROMIUM_BIN&&out&&!existsSync(out)&&Object.hasOwn(sites,site),"BUNDLE NATIVE NEW_OUT camp|petalshade|mica-brow")
const launcher=join(bundle,"play.mjs"),game=await import(pathToFileURL(launcher))
assert.equal(game.expected,"c31c63591750b8ad8c40ad9c1b1fa4aa50005fad67406600d59c72d14632e55b")
const hash=b=>createHash("sha256").update(b).digest("hex")
const prefix="windstars.u01-g-m02-unified-copy-v2.",key=prefix+"windstars.save.2"
const nav="windstars.u01-g-copy-v2.wayfinding.1",parking="windstars.m02-unified-yard.park.v1"
const [badge,layer,stamp]=sites[site],camp=site==="camp"
const seed=camp?{}:JSON.parse(read(join(native,site+".slot.local.json")))
const pose=camp?null:JSON.parse(read(join(native,site+".pose.json")))
if(!camp){
  assert(Object.keys(seed).every(k=>k.startsWith(prefix)))
  const slot=JSON.parse(seed[key])
  assert(pose.ground&&pose.stand&&pose.hp===100&&pose.stamp===stamp&&pose.layer===layer&&pose.tick>0)
  assert.equal(slot.position.region,pose.region)
  // Save positions are relative to the region. Compare world coordinates after WorldCore.restore.
  assert(slot.position.layer===layer&&slot.position.xyz.length===3&&slot.position.xyz.every(Number.isFinite))
  assert(Math.abs(slot.position.yaw-pose.yaw)<.0001)
}
mkdirSync(out)
const save=(name,value)=>write(join(out,name+".json"),JSON.stringify(value,null,2)+"\n",{flag:"wx"})
const {chromium}=createRequire(launcher)("./runtime/index.js")
const launch=chromium.launchPersistentContext
const viewport={width:960,height:540}
const args=["--disable-background-networking","--disable-background-timer-throttling","--disable-renderer-backgrounding",
  "--disable-audio-output","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]
chromium.launchPersistentContext=async function(profile,options){
  const ctx=await launch.call(this,profile,{...options,hasTouch:true,isMobile:true,locale:"zh-CN"})
  await ctx.addInitScript(({url,seed})=>{
    if(location.href!==url||window!==top)return
    if(localStorage.length||sessionStorage.length)throw Error("requires empty test profile")
    for(const [k,v] of Object.entries(seed))localStorage.setItem(k,v)
    const events=[]
    Object.defineProperty(window,"testTouch69",{value:events})
    document.addEventListener("click",e=>{
      const b=e.target.closest("button,summary")
      if(b)events.push([b.id||b.querySelector(".way-code")?.textContent||b.tagName,e.isTrusted,e.pointerType])
    },true)
  },{url:game.entry,seed})
  return ctx
}
const start=Date.now(),log=(...s)=>console.log(Math.round((Date.now()-start)/1000),site,...s)
const {page,ctx,errors,seen,fresh}=await game.openWorld({high:true,test:{directory:out,browser:process.env.CHROMIUM_BIN,viewport,args}})
chromium.launchPersistentContext=launch
try{
  assert(fresh&&page.url()===game.entry)
  assert(["liora.glb","scenery.glb","index.html"].every(k=>seen.has(k)))
  page.setDefaultTimeout(75000)
  const tick=n=>page.evaluate(async n=>{while(n-->0)await new Promise(requestAnimationFrame)},n)
  const panel=page.locator("#wayList [data-m04-tour]")
  const map=async()=>{
    await page.locator("#map").tap()
    await panel.waitFor({state:"visible"})
    if(!await panel.evaluate(e=>e.open))await panel.locator("summary").tap()
    const data=await panel.evaluate(el=>({title:el.querySelector("summary").textContent,stamps:el.querySelector("small")?.textContent,
      buttons:[...el.querySelectorAll(".way-code")].map(b=>b.textContent),
      current:document.querySelector('#layerNav [aria-pressed="true"]')?.dataset.layer,
      clear:!document.querySelector("#wayClear").disabled}))
    log("map",data)
    return data
  }
  const choose=async badge=>{
    await panel.locator("button").filter({has:page.locator(".way-code",{hasText:new RegExp("^"+badge+"$")})}).tap()
    assert(!await page.locator("dialog").evaluate(e=>e.open))
  }
  const status=async()=>page.evaluate(()=>{
    const q=x=>document.querySelector(x),c=q("#world"),gl=c.getContext("webgl2"),ext=gl.getExtension("WEBGL_debug_renderer_info")
    const z=c.__p0SealedRead(),g=c.__p0Guard53(),o=c.c03ReadOnly,u=JSON.parse(c.dataset.m02Unified)
    const y=JSON.parse(c.dataset.m02TideShaft),m=JSON.parse(c.dataset.m02RecoveredForge)
    return {p:o.p,quality:q("#quality").selectedIndex,size:[c.width,c.height],adaptive:q("#adaptive").checked,
      hint:q("#route").textContent,notice:q("#toast").textContent,offline:!navigator.onLine&&!navigator.serviceWorker?.controller,
      ground:o.grounded,busy:o.busy,hp:parseFloat(q("#hp").style.width),bones:o.bones,ride:c.dataset.m02RidePhase,
      colliders:o.colliders,bodies:o.bodies,active:z.active,buffers:z.buffers,total:z.total,steps:z.steps,fallback:z.fallback,
      vehicles:g.vehicles,lifts:g.lifts,protected:g.owned,fullResets:g.fallbacks,owners:u.owners.length,authority:u.authority,
      noPublicRouting:y.noPublicRouting,closedPort:y.closedPort,endBuffers:m.endBuffers,routable:m.routable,
      query:!!c.__p0Query56,oldCold:!!c.forgeColdReadOnly,debug:"debug" in window,
      gpu:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),contextLost:gl.isContextLost()}
  })
  const check=r=>{
    assert(r.offline&&r.quality===2&&!r.contextLost&&!r.debug&&!r.oldCold&&r.query)
    assert(r.bodies===1414&&r.colliders>20000&&r.colliders<23000&&r.active<7784)
    assert(r.ground&&!r.busy&&r.hp===100&&r.ride==="walk")
    assert(r.total===7784&&r.protected===7784&&r.buffers.length===2&&r.buffers.every(Boolean)&&!r.fallback&&!r.fullResets)
    assert(r.vehicles===5&&r.lifts===2&&r.owners===3&&r.authority==="native-services-only")
    assert(r.noPublicRouting&&r.closedPort==="m02.ridge-link.run.end"&&!r.routable&&r.endBuffers>=2)
  }
  await page.evaluate(()=>{
    document.querySelector("#settings").click()
    for(const id of ["adaptive","flow"]){
      const e=document.getElementById(id)
      if(e.checked)e.click()
    }
    document.querySelector("#close").click()
  })
  await tick(3)
  const initial=await status()
  log("ready",initial)
  save("initial",initial)
  check(initial)
  const errorM=camp?Math.hypot(initial.p[0],initial.p[2]-115):Math.hypot(...initial.p.map((x,i)=>x-pose.p[i]))
  assert(errorM<.25)
  const before=await map()
  assert(before.current===layer&&before.title.includes("已访 0/6")&&before.buttons.includes(badge))
  await choose(badge)
  await tick(camp?2:10)
  const capture=await page.evaluate(async()=>{
    const c=document.querySelector("#world")
    c.requestRenderOwnerAudit()
    await new Promise(requestAnimationFrame)
    const a=JSON.parse(c.dataset.wsRenderOwnerAudit)
    return {draws:a.draws,triangles:a.triangles,accounted:a.owners.reduce((n,o)=>n+o.draws,0),
      visible:a.owners.filter(o=>/m04/i.test(o.name)).map(({name,draws,triangles,uniqueObjects})=>({name,draws,triangles,uniqueObjects})),
      bytes:c.toDataURL("image/png").split(",")[1]}
  })
  const image=Buffer.from(capture.bytes,"base64");delete capture.bytes
  capture.png={bytes:image.length,sha256:hash(image)}
  write(join(out,"world.png"),image,{flag:"wx"})
  save("capture",capture)
  const during=await status()
  log("scene",during.hint,during.notice,capture)
  check(during)
  assert(capture.draws===capture.accounted&&image.length>8000)
  if(!camp)assert(capture.visible.some(o=>o.name.includes(site)&&o.draws>0&&o.triangles>0))
  const after=await map()
  assert(after.title.includes("已访 "+(camp?0:1)+"/6")&&after.buttons.includes("×")&&after.clear)
  if(!camp)assert(after.stamps===stamp)
  if(camp)assert(before.buttons.includes("03")&&during.hint.includes("双岩"))
  const screen=await page.screenshot({path:join(out,"map.png")})
  await choose("×")
  const storage=await page.evaluate(({prefix,nav,parking})=>{
    const keys=Object.keys(localStorage).sort(),session=Object.keys(sessionStorage).sort()
    return {keys,external:keys.filter(k=>!k.startsWith(prefix)),session,parking:keys.includes(parking),
      preference:JSON.parse(localStorage.getItem(nav)??"null"),inputs:window.testTouch69}
  },{prefix,nav,parking})
  log("keys",storage)
  save("storage",storage)
  assert.deepEqual(storage.external,[nav])
  assert.deepEqual(storage.preference,{target:null,signs:true})
  assert(storage.keys.includes(key)&&!storage.keys.some(k=>k.includes("m04")))
  assert(storage.inputs.some(([n,trusted])=>n===badge&&trusted)&&storage.inputs.some(([n,trusted])=>n==="×"&&trusted))
  assert.deepEqual(errors,[])
  const result={status:"PASS",site,entry:game.entry,profile:"fresh ephemeral",launcher:hash(read(launcher)),manifest:game.expected,
    browser:ctx.browser().version(),viewport,touch:true,restoredNativeTick:pose?.tick??null,errorM,assets:seen.size,
    initial,before,during,capture,after,mapImage:{bytes:screen.length,sha256:hash(screen)},storage,errors}
  save("web",result);log("PASS")
}finally{await ctx.close()}
