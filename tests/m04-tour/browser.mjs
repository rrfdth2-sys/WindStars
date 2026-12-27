// Private, prebuilt production Web. Browser interaction, offline bytes and read-only diagnostics only.
// Run in the installed R8 source directory with the generated local V2 copies outside the checkout.
import {createRequire} from "node:module"
import {readFileSync,writeFileSync,appendFileSync,mkdirSync,existsSync,realpathSync} from "node:fs"
import {resolve,join,sep,extname} from "node:path"
import {createInterface} from "node:readline"
import assert from "node:assert/strict"
import {inventory,json,hash} from "../../tools/m04-a/pins.mjs"
const require=createRequire(resolve("package.json")), {chromium}=require("playwright")
const [tour,off,privateRoot,output,scenarioPath]=process.argv.slice(2)
assert(output&&process.env.CHROMIUM_BIN,"CHROMIUM_BIN=... node .../browser.mjs TOUR OFF PRIVATE_HANDOFF_DIR NEW_OUTPUT_DIR [INPUT_STEPS_JSON]")
const expected={tour:process.env.M04_TOUR_SHA256??"c58983ba0915b9d0fb7466f7a99fb2696b29d108af28a0929f9e4a95d5ca5263",defaultOff:"72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d"}
const root=realpathSync(privateRoot),out=resolve(output),build={tour:realpathSync(tour),off:realpathSync(off)}
const entry="https://appassets.androidplatform.net/index.html",origin=new URL(entry).origin
const scope="windstars.u01-g-m02-unified-copy-v2.",slot=scope+"windstars.save.2"
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",
  ".wasm":"application/wasm",".png":"image/png",".jpg":"image/jpeg",".gltf":"model/gltf+json",".glb":"model/gltf-binary"}
const fileName=name=>{assert(/^[\w-]+$/.test(name));return name}
const summary={},started=Date.now()
const firstTime=process.env.M04_TIMELINE==="1"
for(const [name,dir] of Object.entries(build)){
  const measured=inventory(dir)
  assert.equal(measured.sha256,expected[name==="tour"?"tour":"defaultOff"])
  assert.equal(measured.files,name==="tour"?96:95)
  assert.deepEqual(measured,json(dir+".receipt.json").result)
  summary[name]=measured
}
assert.deepEqual(json(tour+".receipt.json").source,json(off+".receipt.json").source)
mkdirSync(out,{mode:0o700})
const record=(kind,info={})=>{
  const line={t:+((Date.now()-started)/1000).toFixed(2),kind,...info}
  appendFileSync(join(out,"run.ndjson"),JSON.stringify(line)+"\n",{mode:0o600})
  console.log(line.t,kind,JSON.stringify(info).slice(0,680))
  return line
}
const write=(name,data)=>writeFileSync(join(out,name),data,{mode:0o600,flag:"wx"})
const viewport={width:1280,height:720},deviceScaleFactor=1,tablet=process.env.M04_TOUCH==="1"
const browser=await chromium.launch({headless:true,executablePath:resolve(process.env.CHROMIUM_BIN),
  args:["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader",
        "--disable-gpu-compositing","--disable-backgrounding-occluded-windows","--disable-background-timer-throttling","--disable-renderer-backgrounding"]})
record("environment",{...summary,viewport,deviceScaleFactor,tablet,browser:browser.version(),playwright:require("playwright/package.json").version,
  harness:hash(readFileSync(new URL(import.meta.url))),entry})
let page,context,session,mode,seedName,yaw,pitch,faults,loaded,initial
const pi=Math.PI,azimuth=(p,x,z)=>Math.atan2(x-p[0],p[2]-z)
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
const frames=n=>page.evaluate(async n=>{while(n-->0)await new Promise(requestAnimationFrame)},n)
const closed=async()=>assert(!await page.evaluate(()=>document.querySelector("dialog").open),"close the modal first")
const read=async()=>page.evaluate(()=>{
  const el=s=>document.querySelector(s),c=el("#world"),o=c.c03ReadOnly,d=c.dataset
  const pass=JSON.parse(sessionStorage.getItem("windstars.m04d.session.swallow-pass.v1")||"null")
  return {p:o.p,ground:o.grounded,anim:o.anim,busy:o.busy,health:parseFloat(el("#hp").style.width),layer:el("#en").textContent,
    hint:el("#route").textContent,notice:el("#toast").textContent,
    menu:el("dialog").open?el("dialog [data-m04-tour] summary")?.textContent??el("#title").textContent:null,
    quality:el("#quality").selectedIndex,adaptive:el("#adaptive").checked,size:[c.width,c.height],time:el("#hour").textContent,
    all:o.renderer,colliders:o.colliders,bodies:o.bodies,phase:d.m02RidePhase,station:d.m02Station,active:d.m02DualActive,
    revision:+d.m02RideRevision,found:pass?.discovered?.length??0,star:pass?.collected?.length??0}
})
async function state(id=""){
  const s=await read()
  record("state",{id,yaw,pitch,...s})
  return s
}
async function preflight(id="readback"){
  const t0=Date.now()
  const q=await page.evaluate(()=>{
    const c=document.querySelector("#world"),gl=c.getContext("webgl2"),buf=new Uint8Array(4)
    gl.readPixels(c.width/2,c.height/2,1,1,gl.RGBA,gl.UNSIGNED_BYTE,buf)
    return {pixel:[...buf],lost:gl.isContextLost(),frame:c.c03ReadOnly.renderer}
  })
  record("readback",{id,...q,ms:Date.now()-t0})
  assert(!q.lost&&q.pixel[3]===255)
}
async function quit(){
  if(context){
    const protections=await page.evaluate(prefix=>Object.keys(localStorage).filter(k=>!k.startsWith(prefix)),scope).catch(()=>["unknown"])
    record("close",{session,mode,seedName,loaded:loaded.size,faults,foreignLocalKeys:protections.length,parkingOnly:protections.every(k=>k==="windstars.m02-unified-yard.park.v1")})
    await context.close();context=page=undefined
    assert(!protections.some(k=>/^windstars\.(save|backup)/.test(k)),"unexpected localStorage save keys")
  }
}
async function open(which,name){
  await quit()
  assert(Object.hasOwn(build,which));mode=which;seedName=name
  assert(/^[\w-]+(?:\/[\w-]+)?$/.test(name))
  const local=name.startsWith("saved/"),base=local?join(out, name.split("/")[1]):join(root,name)
  const seed=name==="fresh"?{}:json(base+".slot.local.json")
  const poseIn=name==="fresh"?null:json(base+".pose.json"),pose=poseIn?.before??poseIn?.end??poseIn
  const loadedSlot=seed[slot]?JSON.parse(seed[slot]):null
  if(pose)assert(loadedSlot?.position&&pose.p?.length===3)
  for(const [k,v] of Object.entries(seed))assert(k.startsWith(scope)&&typeof v==="string")
  session=which+"-"+name
  loaded=new Set();faults=[];yaw=loadedSlot?.position?.yaw??0;pitch=.115
  record("opening",{session,yaw,goal:pose?.p})
  context=await browser.newContext({viewport,deviceScaleFactor,isMobile:tablet,hasTouch:tablet,serviceWorkers:"block",locale:"zh-CN",
    storageState:{cookies:[],origins:[{origin,localStorage:Object.entries(seed).map(([name,value])=>({name,value}))}]}})
  await context.route("**/*",async route=>{
    const u=new URL(route.request().url())
    if(u.origin!==origin){faults.push("outside origin");return route.abort()}
    const path=decodeURIComponent(u.pathname),file=resolve(build[mode],"."+path)
    assert(file.startsWith(build[mode]+sep))
    if(["/favicon.ico","/sw.js","/__windstars_installed_build.json"].includes(path))return route.fulfill({status:404})
    if(!existsSync(file)){faults.push("missing "+path);return route.fulfill({status:404})}
    loaded.add(path.slice(1))
    await route.fulfill({status:200,body:readFileSync(file),contentType:mime[extname(file)]??"application/octet-stream"})
  })
  page=await context.newPage()
  page.setDefaultTimeout(600000)
  page.on("pageerror",e=>{faults.push("error "+e.message.slice(0,160));console.error(faults.at(-1))})
  page.on("crash",()=>faults.push("crash"))
  page.on("console",m=>{if(m.type()==="error"&&!m.text().includes("404")){
    const e=m.text().slice(0,220);faults.push("console "+e);console.error(e)}})
  await page.goto(entry,{waitUntil:"domcontentloaded",timeout:300000})
  await page.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent.includes("失败"),
    null,{timeout:900000,polling:750})
  if(firstTime)record("loaded",{elapsed:Date.now()-started,files:loaded.size})
  const active=await page.evaluate(()=>({ok:document.body.dataset.ready==="1",message:document.querySelector("#loading")?.textContent}))
  assert(active.ok,"boot "+active.message)
  const renderer=await page.evaluate(()=>{
    const c=document.querySelector("#world"),gl=c.getContext("webgl2"),info=gl.getExtension("WEBGL_debug_renderer_info")
    const f=c.forgeColdReadOnly(),m=JSON.parse(c.dataset.m02RecoveredForge),u=JSON.parse(c.dataset.m02Unified)
    return {gl:gl.getParameter(gl.VERSION),gpu:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
      contextLost:gl.isContextLost(),debug:"debug" in window,retained:f.retained,active:f.activeForge,buffers:f.buffersEnabled,
      endBuffers:m.endBuffers,routable:m.routable,authority:u.authority,heroBones:c.c03ReadOnly.bones}
  })
  assert(!renderer.debug&&!renderer.contextLost&&renderer.buffers&&renderer.retained===52211&&!renderer.routable&&renderer.endBuffers>=2)
  assert(loaded.has("liora.glb")&&loaded.has("scenery.glb")&&loaded.has("index.html"))
  initial=await read()
  const error=pose?dist(initial.p,pose.p):null
  record("boot",{session,...renderer,loaded:loaded.size,error})
  if(pose)assert(error<.25,"restore mismatch "+error)
  await state("start")
}
async function configure(level=2){
  await closed()
  await page.keyboard.press("Escape")
  const q=page.locator("#quality")
  assert(await q.isVisible())
  if(await page.locator("#adaptive").isChecked())await page.locator("#adaptive").uncheck()
  if(await page.locator("#flow").isChecked())await page.locator("#flow").uncheck()
  await page.locator("#sun").fill("9.1")
  if(await page.locator("#weather").evaluate(e=>e.selectedIndex!==0))await page.locator("#weather").selectOption({index:0})
  if(+await q.evaluate(x=>x.selectedIndex)!==level)await q.selectOption({index:level})
  await page.locator("#close").click()
  await frames(2)
  const s=await state("settings")
  assert(s.quality===level&&!s.adaptive&&s.size[0]===(level?viewport.width:1050)&&s.size[1]===(level?viewport.height:590))
}
async function menu(opts=true){
  if(!await page.evaluate(()=>document.querySelector("dialog").open))await page.keyboard.press("m")
  if(await page.locator("#wayNavigate").getAttribute("aria-pressed")!=="true")await page.locator("#wayNavigate").click()
  const summary=page.locator("#wayList [data-m04-tour] summary")
  const visible=await summary.isVisible()
  if(visible&&opts&&!await page.locator("#wayList [data-m04-tour]").evaluate(d=>d.open))await summary.click()
  const list=await page.evaluate(()=>{
    const panel=document.querySelector("#wayList [data-m04-tour]")
    return {layer:document.querySelector('#layerNav [aria-pressed="true"]')?.dataset.layer,title:panel?.querySelector("summary")?.textContent??null,
      stamps:panel?.querySelector("small")?.textContent??null,buttons:[...panel?.querySelectorAll(".way-code")??[]].map(x=>x.textContent),
      clear:!document.querySelector("#wayClear").disabled}
  })
  record("map",list)
  return list
}
async function choose(badge){
  const panel=page.locator("#wayList [data-m04-tour]")
  if(!await panel.isVisible())await menu()
  if(!await panel.evaluate(e=>e.open))await panel.locator("summary").click()
  const b=panel.locator("button").filter({has:page.locator(".way-code",{hasText:new RegExp("^"+badge+"$")})})
  await b.click();await frames(2);return state("selected-"+badge)
}
async function closeMenu(){
  if(await page.evaluate(()=>document.querySelector("dialog").open))await page.keyboard.press("Escape")
  await closed()
}
async function layerSwitch(layer){
  await page.locator('#layerNav [data-layer="'+layer+'"]').click()
  const tourShown=await page.locator("#wayList [data-m04-tour]").isVisible()
  const title=await page.locator("#title").innerText()
  record("layer",{layer,tourShown,title})
  return tourShown
}
async function drag(dx,dy,steps=1){
  const x=viewport.width*.5,y=dy>300?215:dy< -300?495:viewport.height*.55
  assert(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==="world",[x,y]),"canvas covered")
  await page.mouse.move(x,y)
  await page.mouse.down({button:"right"})
  try{await page.mouse.move(x+dx,y+dy,{steps})}finally{await page.mouse.up({button:"right"})}
  yaw+=dx*.005;pitch=Math.min(1.39,Math.max(-1.32,pitch+dy*.004))
}
async function look(angle,tilt=.115,n=2){
  await closed()
  const dx=Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw))/.005,dy=(tilt-pitch)/.004
  const parts=Math.ceil(Math.max(Math.abs(dx)/600,Math.abs(dy)/435))||1
  if(Math.hypot(dx,dy)>.001)for(let j=0;j<parts;j++)await drag(dx/parts,dy/parts)
  await frames(n)
  return state("look")
}
async function aim(x,z,tilt=.115,n=2){const {p}=await read();return look(azimuth(p,x,z),tilt,n)}
async function shot(name,kind="hud"){
  fileName(name)
  const info={name,format:kind,session,yaw,pitch,...await read()}
  const data=kind==="world"?Buffer.from((await page.evaluate(()=>document.querySelector("#world").toDataURL("image/png"))).split(",")[1],"base64"):
    kind==="tab"?Buffer.from((await (await context.newCDPSession(page)).send("Page.captureScreenshot",{format:"png",fromSurface:false})).data,"base64"):
    await page.screenshot({timeout:420000,type:"png"})
  assert(data.length>7000,"empty screenshot")
  write(name+".png",data)
  record("shot",{...info,sha256:hash(data),bytes:data.length})
  return info
}
async function save(name){
  fileName(name)
  const s=await read()
  assert(!s.busy&&s.ground)
  await menu(false);await closeMenu()
  await frames(2)
  const v=await page.evaluate(prefix=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith(prefix))),scope)
  const at=JSON.parse(v[slot]).position
  assert(at?.xyz&&Math.abs(Math.atan2(Math.sin(yaw-at.yaw),Math.cos(yaw-at.yaw)))<.012,"yaw drift "+[yaw,at?.yaw])
  const sample=await read(),delta=dist(s.p,sample.p)
  assert(sample.ground&&delta<.02)
  write(name+".slot.local.json",JSON.stringify(v))
  write(name+".pose.json",JSON.stringify({p:sample.p,yaw:at.yaw,pitch,session}))
  record("save",{name,p:sample.p,delta,actualYaw:at.yaw,pitch,discrepancy:at.yaw-yaw})
  yaw=at.yaw
}
async function move(x,z,method="side",radius=.45){
  await closed()
  const start=await read();assert(!start.busy)
  const gap=p=>Math.hypot(x-p[0],z-p[2])
  let s=start,progress=0
  for(let it=0;it<5&&gap(s.p)>radius;it++){
    const len=gap(s.p),slow=len<1.35||method==="slow"
    // Strafe toward the waypoint while looking across the direction of travel.
    // A point reached by movement alone should not award an observation.
    const key=method==="forward"?"w":"d",angle=azimuth(s.p,x,z)-(key==="d"?pi/2:0)
    s=await look(angle,.115,1)
    const a=s.p,limit=slow ? .22 : .49,cut=Math.min(limit,len*.36)
    if(slow)await page.keyboard.down("Control")
    await page.keyboard.down(key)
    let log
    try{
      log=await page.evaluate(async({a,x,z,len,cut})=>{
        const c=document.querySelector("#world"),rows=[]
        let best=len,stale=0
        const dx=x-a[0],dz=z-a[2]
        for(let i=0;i<Math.min(180,18+12*len);i++){
          await new Promise(requestAnimationFrame)
          const o=c.c03ReadOnly,p=o.p,r=Math.hypot(x-p[0],z-p[2]),dot=(x-p[0])*dx+(z-p[2])*dz
          rows.push({p,ground:o.grounded,anim:o.anim,health:parseFloat(document.querySelector("#hp").style.width),
            hint:document.querySelector("#route").textContent})
          if(r<=cut||dot<=0||o.busy||rows.at(-1).health<100)break
          if(best-r>.015){best=r;stale=0}
          if(++stale>12)break
        }
        return rows
      },{a,x,z,len,cut})
    }finally{await page.keyboard.up(key);if(slow)await page.keyboard.up("Control")}
    await frames(3)
    s=await read()
    const trace=[a,...log.map(q=>q.p),s.p],ds=trace.slice(1).map((p,i)=>dist(trace[i],p))
    const metres=ds.reduce((n,x)=>n+x,0)
    progress+=metres
    record("walk",{goal:[x,z],key,slow,from:a,to:s.p,gap:gap(s.p),frames:log.length,metres,
      maxFrameStep:Math.max(...ds),airFrames:log.filter(q=>!q.ground).length,health:Math.min(...log.map(q=>q.health),s.health),
      hint:s.hint,trace:log})
    assert(!s.busy&&s.health===100&&log.every(q=>q.health===100))
    if(gap(s.p)>len-.01&&it>1)break
  }
  record("reach",{x,z,p:s.p,progress,error:gap(s.p),hint:s.hint,ground:s.ground})
  assert(gap(s.p)<=radius,"outside waypoint "+gap(s.p))
  return s
}
async function census(label){
  await closed()
  const data=await page.evaluate(async()=>{
    const c=document.querySelector("#world")
    c.requestRenderOwnerAudit()
    await new Promise(requestAnimationFrame)
    const audit=JSON.parse(c.dataset.wsRenderOwnerAudit)
    const total=c.c03ReadOnly.renderer,owners=audit.owners.filter(k=>/m04/i.test(k.name))
    return {total,main:{draws:audit.draws,triangles:audit.triangles},
      ownerCount:audit.owners.length,accounted:audit.owners.reduce((x,v)=>x+v.draws,0),
      additional:owners.reduce((s,v)=>({draws:s.draws+v.draws,triangles:s.triangles+v.triangles}),{draws:0,triangles:0}),
      owners:owners.map(({name,uniqueObjects,draws,triangles})=>({name,uniqueObjects,draws,triangles}))}
  })
  record("census",{label,session,...data})
  assert(data.total.calls>=data.main.draws&&data.main.draws===data.accounted&&data.total.triangles>=data.main.triangles)
  if(mode==="off")assert.equal(data.owners.length,0)
  return data
}
async function intervals(label,n=14){
  await closed()
  const rows=await page.evaluate(async n=>{
    const c=document.querySelector("#world"),list=[]
    let last=await new Promise(requestAnimationFrame)
    for(let i=0;i<n;i++){
      const now=await new Promise(requestAnimationFrame)
      const o=c.c03ReadOnly
      list.push([+(now-last).toFixed(2),o.renderer.calls,o.renderer.triangles,o.colliders])
      last=now
    }
    return list
  },n)
  const sort=rows.map(v=>v[0]).sort((a,b)=>a-b)
  record("intervals",{label,session,n,p50:sort[Math.ceil(n/2)-1],p95:sort[Math.ceil(.95*n)-1],rows})
}
async function performanceRun(label,pan=true){
  await closed()
  const run=page.locator("#ws-full-perf-run")
  await run.click()
  let i=0
  const start=Date.now()
  while(pan&&await run.innerText()==="停止记录"&&Date.now()-start<100000&&i++<50){
    await drag(36,0,5);await drag(-36,0,5)
  }
  await page.waitForFunction(()=>document.querySelector("#ws-full-perf-run").textContent==="再测 10秒",null,{polling:500,timeout:180000})
  const data=JSON.parse(await page.locator("#ws-full-perf-raw").inputValue())
  assert(data.status==="complete"&&data.frames.length>0&&data.frames.every(f=>f.draw>0&&f.tri>0))
  const columns=["raf","frame","sim","render","draw","tri","fixed","steps","colliders","cameraMoves"]
  const rows=data.frames.map(f=>columns.map(k=>+f[k].toFixed(3)))
  const {n,elapsedMs,cameraFrames,raf,render,sim,draw,tri}=data.stats
  record("pan",{label,session,n,elapsedMs,cameraFrames,raf,render,sim,draw,tri,columns,rows})
  return data
}
async function rail(id){
  const q=await page.evaluate(()=>{
    const c=document.querySelector("#world"),d=c.dataset,r=k=>JSON.parse(d["m02"+k]||"null"),o=c.c03ReadOnly
    return {active:d.m02DualActive,ride:d.m02RidePhase,revision:+d.m02RideRevision,station:d.m02Station,canBoard:d.m02CanBoard,s:+d.m02RailS,
      speed:+d.m02Speed,car:d.m02Cart,p:o.p,busy:o.busy,ground:o.grounded,health:parseFloat(document.querySelector("#hp").style.width),
      collider:d.m02AvatarCollider,hint:document.querySelector("#route").textContent,notice:document.querySelector("#toast").textContent,
      view:r("ReturnCamera"),fleet:r("DualTrains"),lift:r("LiftRide"),switch:r("TideSwitch"),blocked:d.m02Blocker,
      target:d.m02Target,site:r("TideShaft"),controls:[...document.querySelectorAll("#m02-rail-controls button")].filter(b=>b.offsetWidth&&!b.hidden).map(b=>[b.textContent,b.disabled])}
  })
  record("rail",{id,...q})
  console.log(q.controls,q.lift?.phase,q.lift?.side)
  return q
}
async function controls(){
  const q=await page.evaluate(()=>[...document.querySelectorAll("button, input, summary, select")].filter(e=>e.offsetWidth&&!e.hidden)
    .map(e=>[e.id,e.textContent.slice(0,36).trim(),e.disabled]))
  console.log(q.slice(0,60))
}
// Use the unmodified train buttons, W/S throttle and F brake. Verify the service identity at every stop.
const tide="m02.tide-ledge.b",ridge="m02.silver-ridge.b",owner="m02.ridge-tide"
const control=sel=>page.locator("#m02-rail-controls "+sel)
async function rideWait(label,condition,maxFrames=1600){
  const rows=await page.evaluate(async({condition,maxFrames})=>{
    const c=document.querySelector("#world"),d=c.dataset,read=n=>JSON.parse(d["m02"+n]||"null"),series=[]
    let count=0,previous,intervals=[],t0=performance.now(),last
    for(;count<maxFrames;count++){
      const stamp=await new Promise(requestAnimationFrame)
      if(last)intervals.push(stamp-last)
      last=stamp
      const site=read("TideShaft"),lift=read("LiftRide"),sw=read("TideSwitch"),info=c.c03ReadOnly
      const s=+d.m02RailS,v=+d.m02Speed,rev=+d.m02RideRevision
      const status={s,v,rev,station:d.m02Station,ride:d.m02RidePhase,phase:lift?.phase,side:lift?.side,
        moving:lift?.movingSteps,pin:lift?.movingWithPin,ready:lift?.ready,permit:lift?.permit,active:d.m02DualActive,
        hint:document.querySelector("#route").textContent,ground:info.grounded,p:info.p,
        calls:info.renderer.calls,tri:info.renderer.triangles,health:parseFloat(document.querySelector("#hp").style.width)}
      const end=(ok,reason)=>{
        const rows=intervals.sort((a,b)=>a-b),n=rows.length
        series.push([count,status])
        return {ok,reason,frames:count+1,elapsed:performance.now()-t0,p50:rows[Math.ceil(n/2)-1],p95:rows[Math.ceil(n*.95)-1],series}
      }
      if(status.health!==100||lift?.phase==="fault"||lift?.movingWithPin>0||status.active!=="m02.ridge-tide")
        return end(false,"health, lift or service")
      const still=Math.abs(v)<.00001,same=q=>still&&Math.abs(s-q)<.00011
      const pass=condition==="board"?status.ride==="ride"&&d.m02AvatarCollider==="false":
        condition==="exit"?status.ride==="walk"&&status.ground&&d.m02AvatarCollider==="true"&&d.m02CanBoard==="true":
        condition==="signal"?same(site.signal):
        condition==="deck"?same(site.deck)&&lift?.ready:
        condition==="west"||condition==="main"?sw.selected===condition&&sw.real.locked===condition&&!sw.real.moving&&sw.real.proved&&(condition==="main"||sw.authorized):
        condition==="moving"?lift?.phase==="transfer"&&lift.movingSteps>=30:
        condition==="high"||condition==="low"?lift?.side===condition&&lift.phase==="dock"&&lift.permit&&same(site.deck):
        condition==="out"?s>site.highPort+3.2:
        condition==="brake"?still&&lift?.brake==="brake":
        status.station===condition&&still
      if(pass)return end(true,"ok")
      if(!previous||previous.hint!==status.hint||previous.phase!==status.phase||count%60===0)series.push([count,status])
      previous=status
    }
    return {ok:false,reason:"frame budget",series}
  },{condition,maxFrames})
  record("ride-wait",{label,condition,...rows})
  assert(rows.ok,label+" "+rows.reason)
}
async function drive(condition,forward=true,maxFrames){
  const k=forward?"w":"s"
  await page.keyboard.down(k)
  try{await rideWait("drive-"+condition,condition,maxFrames)}finally{await page.keyboard.up(k)}
  return rail("stop-"+condition)
}
async function trainStage(id){
  await closed()
  if(id==="board"||id==="reboard"){
    const s=await rail(id+"-ready")
    assert(s.active===owner&&s.canBoard==="true"&&s.ground&&s.station===(id==="board"?tide:ridge))
    await control('[data-m02="board"]').click()
    await rideWait(id,"board",55)
    const b=await rail(id+"-done")
    assert.equal(b.revision,s.revision+1);assert.equal(b.car,s.car)
    return
  }
  if(id==="west"||id==="main"){
    await control('[data-m02-shaft="'+id+'"]').click()
    await rideWait("lock-"+id,id,120)
  }else if(id==="lift"){
    await control('[data-m02="lift"]').click()
    await rideWait("transfer","moving",120)
  }else if(id==="high"||id==="low"){
    await rideWait("dock",id,920)
  }else if(id==="brake"){
    await drive("out",true,220)
    await page.keyboard.press("f")
    await rideWait("braked","brake",140)
  }else if(id==="target"){
    await control('[data-m02="auto"]').click()
    await control('[data-m02-destination="'+ridge+'"]').click()
    await frames(2)
    const t=await rail("selected")
    assert.equal(t.target,ridge)
  }else if(id==="exit"){
    const q=await rail("exit-check")
    assert(q.busy&&q.speed===0&&[ridge,tide].includes(q.station))
    await page.keyboard.press("f")
    await rideWait("exit","exit",100)
    await frames(4)
  }else throw Error("unknown rail stage")
  return rail(id)
}
async function zoom(delta){
  await closed();await page.mouse.move(viewport.width*.5,viewport.height*.55)
  await page.mouse.wheel(0,delta);await frames(3);return state("zoom")
}

// One requested ownership census in the frame immediately after the uninstrumented interval sample.
// Pull the same frame from R8's own preserveDrawingBuffer canvas. Never hide or modify scene objects.
async function capture(label,n=8){
  fileName(label)
  const result=await page.evaluate(async n=>{
    const q=s=>document.querySelector(s),c=q("#world"),frame=()=>new Promise(requestAnimationFrame)
    if(q("dialog").open||document.hidden)throw Error("unavailable game surface")
    const rows=[]
    let prev=await frame()
    for(let j=0;j<n;j++){
      const t=await frame(),o=c.c03ReadOnly
      rows.push([+(t-prev).toFixed(2),o.renderer.calls,o.renderer.triangles,o.colliders])
      prev=t
    }
    c.requestRenderOwnerAudit()
    await frame()
    const o=c.c03ReadOnly,total=o.renderer,audit=JSON.parse(c.dataset.wsRenderOwnerAudit)
    const owners=audit.owners.filter(k=>/m04/i.test(k.name))
    const census={total,main:{draws:audit.draws,triangles:audit.triangles},ownerCount:audit.owners.length,
      accounted:audit.owners.reduce((s,k)=>s+k.draws,0),
      additional:owners.reduce((s,k)=>({draws:s.draws+k.draws,triangles:s.triangles+k.triangles}),{draws:0,triangles:0}),
      owners:owners.map(({name,draws,triangles,uniqueObjects})=>({name,draws,triangles,uniqueObjects}))}
    const data={p:o.p,ground:o.grounded,busy:o.busy,anim:o.anim,health:parseFloat(q("#hp").style.width),
      hint:q("#route").textContent,layer:q("#en").textContent,notice:q("#toast").textContent,
      time:q("#hour").textContent,flow:q("#flow").checked,weather:q("#weather").selectedIndex,
      quality:q("#quality").selectedIndex,adaptive:q("#adaptive").checked,size:[c.width,c.height],
      colliders:o.colliders,bodies:o.bodies,phase:c.dataset.m02RidePhase,
      station:c.dataset.m02Station,revision:+c.dataset.m02RideRevision}
    return {rows,census,data,bytes:c.toDataURL("image/png").split(",")[1]}
  },n)
  const {rows,census:c,data}=result,raw=Buffer.from(result.bytes,"base64")
  assert(raw.length>7000&&data.health===100&&c.total.calls>0&&c.total.triangles>0)
  write(label+".png",raw)
  record("shot",{name:label,format:"world",session,yaw,pitch,...data,sha256:hash(raw),bytes:raw.length})
  if(n){
    const a=rows.map(x=>x[0]).sort((a,b)=>a-b)
    record("intervals",{label,session,n,p50:a[Math.ceil(n*.5)-1],p95:a[Math.ceil(n*.95)-1],rows})
  }
  record("census",{label,session,...c})
  assert(c.total.calls>=c.main.draws&&c.main.draws===c.accounted&&c.total.triangles>=c.main.triangles)
  if(mode==="off")assert.equal(c.owners.length,0)
}
async function verifyVisit(value,stamp=""){
  const v=await menu()
  assert(v.title?.includes("已访 "+value+"/6"),"visit count "+v.title)
  if(stamp)assert(v.stamps.includes(stamp),"unreported stamp "+stamp)
  return v
}
async function focusTarget(key,tilt=.115,n=2){
  const targets={rock:[-29.75,124.7],petal:[-51.57,120.36],copper:[-89,-100.94],mica:[-111.85,-100],dye:[-125.65,-224.65]}
  if(key==="summit"){
    const {p}=await read(),face=Math.atan2(p[0]-149.7,-46.4-p[2]),phi=Math.asin((28.55-p[1]-1.46)/6.25)
    return look(face,phi,n)
  }
  assert(Object.hasOwn(targets,key));return aim(...targets[key],tilt,n)
}
// Only the normal in-game settings controls. Closing the dialog writes the usual private V2 copy.
// Region-relative xyz is intentionally not compared with world xyz. Verify world pose on the next boot.
async function profile(name,level=2){
  fileName(name);await closed()
  await page.keyboard.press("Escape")
  const before=await page.evaluate(()=>{
    const q=id=>document.getElementById(id)
    return {visible:document.querySelector("dialog").open&&!q("options").hidden,level:q("quality").selectedIndex,
      weather:q("weather").selectedIndex,adaptive:q("adaptive").checked,flow:q("flow").checked}
  })
  assert(before.visible)
  record("settings-open",before)
  if(before.flow)await page.locator("#flow").press("Space")
  await page.locator("#sun").fill("9.1")
  if(before.weather!==0)await page.locator("#weather").selectOption({index:0})
  if(before.adaptive)await page.locator("#adaptive").press("Space")
  if(before.level!==level)await page.locator("#quality").selectOption({index:level})
  await page.keyboard.press("Escape")
  await frames(2)
  const snapshot=await page.evaluate(prefix=>{
    const c=document.getElementById("world"),o=c.c03ReadOnly
    return {p:o.p,ground:o.grounded,busy:o.busy,menu:document.querySelector("dialog").open,
      size:[c.width,c.height],values:Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith(prefix)))}
  },scope)
  assert(!snapshot.menu&&!snapshot.busy&&snapshot.ground)
  const saved=JSON.parse(snapshot.values[slot]),at=saved.position
  assert(at?.xyz&&Math.abs(Math.atan2(Math.sin(yaw-at.yaw),Math.cos(yaw-at.yaw)))<.012,"camera yaw mismatch")
  assert(saved.prefs.quality===level&&!saved.prefs.adaptive&&!saved.clock.flow&&saved.clock.mode===0&&Math.abs(saved.clock.hour-9.1)<.001)
  assert.deepEqual(snapshot.size,[viewport.width,viewport.height])
  write(name+".slot.local.json",JSON.stringify(snapshot.values))
  write(name+".pose.json",JSON.stringify({p:snapshot.p,yaw:at.yaw,pitch,session}))
  record("save",{name,p:snapshot.p,actualYaw:at.yaw,pitch,discrepancy:at.yaw-yaw,settings:level})
  yaw=at.yaw
}
// Real touch events through the browser's input channel. The game still owns
// the camera, stick shaping, speed, floor contacts, save and journal.
async function finger(x,y,moves,whilePressed){
  assert(tablet,"M04_TOUCH=1 required")
  const client=await context.newCDPSession(page)
  const send=(type,a,b)=>client.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{id:1,x:a,y:b,radiusX:4,radiusY:4,force:.9}]})
  try{
    await send("touchStart",x,y)
    try{
      for(const [xx,yy] of moves)await send("touchMove",xx,yy)
      if(whilePressed)return await whilePressed()
    }finally{await send("touchEnd")}
  }finally{await client.detach()}
}
async function turnTouch(angle,tilt=.115,n=2){
  await closed()
  const dx=Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw))/.005,dy=(tilt-pitch)/.004
  const parts=Math.ceil(Math.max(Math.abs(dx)/440,Math.abs(dy)/280))||1
  const [x,y]=[viewport.width/2,viewport.height/2]
  assert(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==="world",[x,y]))
  if(Math.hypot(dx,dy)>.001)for(let k=0;k<parts;k++){
    const mx=dx/parts,my=dy/parts
    await finger(x,y,[[x+.45*mx,y+.45*my],[x+mx,y+my]])
    yaw+=mx*.005;pitch=Math.min(1.39,Math.max(-1.32,pitch+my*.004))
  }
  await frames(n)
  return state("touch-look")
}
async function stick(x,z,radius=.72){
  await closed()
  const rec=await page.locator("#stick").boundingBox()
  assert(rec&&rec.width>40&&rec.height>40,"missing touch controls")
  const cx=rec.x+rec.width/2,cy=rec.y+rec.height/2
  const gap=p=>Math.hypot(x-p[0],z-p[2])
  const start=await read()
  assert(start.ground&&start.health===100&&!start.busy&&gap(start.p)<8)
  let a=start
  for(let pass=0;pass<4&&gap(a.p)>radius;pass++){
    const dx=x-a.p[0],dz=z-a.p[2],len=gap(a.p),force=len<1.45?.495:.81
    const mx=(dx*Math.cos(yaw)+dz*Math.sin(yaw))/len*rec.width*.355*force
    const my=(dz*Math.cos(yaw)-dx*Math.sin(yaw))/len*rec.height*.355*force
    const rows=await finger(cx,cy,[[cx+mx,cy+my]],()=>page.evaluate(async({x,z,len,cut})=>{
      const c=document.querySelector("#world"),rows=[]
      let best=len,stale=0
      for(let i=0;i<110;i++){
        await new Promise(requestAnimationFrame)
        const o=c.c03ReadOnly,p=o.p,r=Math.hypot(x-p[0],z-p[2])
        const hp=parseFloat(document.querySelector("#hp").style.width)
        rows.push({p,ground:o.grounded,anim:o.anim,hp,r,hint:document.querySelector("#route").textContent})
        if(r<cut||hp<100||o.busy)break
        if(best-r>.01){best=r;stale=0}
        if(++stale>9)break
      }
      return rows
    },{x,z,len,cut:len<1.45?.29:.53}))
    await frames(4)
    const now=await read()
    record("stick",{from:a.p,to:now.p,goal:[x,z],gap:gap(now.p),yaw,force,hint:now.hint,ground:now.ground,rows})
    assert(rows.every(q=>q.hp===100)&&now.health===100&&!now.busy&&now.ground)
    if(gap(now.p)>len-.015&&pass>=1)throw Error("stick stopped making progress")
    a=now
  }
  assert(gap(a.p)<=radius,"missed approach "+gap(a.p))
  return a
}
async function touchMenu(expected,layer,stamp=""){
  assert(tablet)
  if(!await page.evaluate(()=>document.querySelector("dialog").open))await page.locator("#map").tap()
  if(await page.locator("#wayNavigate").getAttribute("aria-pressed")!=="true")await page.locator("#wayNavigate").tap()
  const panel=page.locator("#wayList [data-m04-tour]")
  await panel.waitFor({state:"visible",timeout:45000})
  if(!await panel.evaluate(d=>d.open))await panel.locator("summary").tap()
  const v=await menu(false)
  assert.equal(v.layer,layer)
  assert(v.title?.includes("已访 "+expected+"/6")&&(!stamp||v.stamps===stamp),v.title+" "+v.stamps)
  return v
}
async function touchChoice(badge){
  const panel=page.locator("#wayList [data-m04-tour]")
  await panel.locator("button").filter({has:page.locator(".way-code",{hasText:new RegExp("^"+badge+"$")})}).tap()
  await frames(2);await closed()
  return state("touch-select-"+badge)
}
async function touchBack(){
  await page.locator("#close").tap()
  await frames(2);await closed()
}
async function walkView(id,phase="walk"){
  assert(["walk","turn","exit","save","compare","off"].includes(phase))
  const data={petal:["meadow/petal","01","L0","霞荫花湾","windstars.base.site.meadow",[-48.4,124.5],[-51.57,120.36]],
    mica:["return/mica","↩","L-1","折光大矿厅","windstars.base.network.prism-atrium",[-109.4,-93.3],[-111.85,-100]]}
  assert(Object.hasOwn(data,id)&&tablet)
  const [hand,badge,layer,stamp,region,to,focus]=data[id]
  if(phase!=="walk"&&phase!=="off")assert(mode==="tour"&&seedName===hand&&page)
  if(phase==="walk"){
    await open("tour",hand)
    await frames(4)
    const first=await touchMenu(0,layer)
    assert(first.buttons.includes(badge))
    await touchChoice(badge)
    await turnTouch(1.35)
    await stick(...to)
    await frames(8)
    const q=await state("arrived-facing-away")
    assert(q.hint.includes(stamp)&&q.hint.includes("转身"))
    await shot(id+"-approach")
    await touchMenu(0,layer)
    await shot(id+"-zero")
    await touchBack()
    phase="turn"
  }
  if(phase==="turn"){
    await turnTouch(azimuth((await read()).p,...focus),.115,10)
    await shot(id+"-look")
    await touchMenu(1,layer,stamp)
    await shot(id+"-seen")
    phase="exit"
  }
  if(phase==="exit"){
    await touchChoice("×")
    const clear=await touchMenu(1,layer,stamp)
    assert(!clear.clear&&!clear.buttons.includes("×"))
    await shot(id+"-exit")
    await touchBack()
    phase="save"
  }
  if(phase==="save"){
    // Retain the real game write on dialog close, before enabling high quality.
    // Both passes therefore start with the stock device profile.
    const values=await page.evaluate(prefix=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith(prefix))),scope)
    const at=JSON.parse(values[slot]).position,now=await read()
    assert.equal(at.region,region);assert.equal(at.layer,layer)
    const yawError=Math.abs(Math.atan2(Math.sin(yaw-at.yaw),Math.cos(yaw-at.yaw)))
    assert(yawError<.025&&now.ground&&!now.busy&&now.health===100,"unexpected save")
    write(id+".slot.local.json",JSON.stringify(values))
    write(id+".pose.json",JSON.stringify({p:now.p,yaw:at.yaw,pitch,session}))
    record("persistence",{id,p:now.p,region,layer,savedYaw:at.yaw,yawError,cleared:true})
    yaw=at.yaw
    phase="compare"
  }
  if(phase==="compare"){
    await configure(2)
    await capture(id+"-on",4)
    await quit()
    phase="off"
  }
  if(phase==="off"){
    await open("off","saved/"+id)
    await configure(2)
    await capture(id+"-off",4)
    await quit()
  }
}
const ops={walkView,turnTouch,stick,touchMenu,touchChoice,touchBack,profile,capture,focus:focusTarget,verify:verifyVisit,zoom,train:trainStage,drive,rideWait,preflight,open,quit,configure,menu,choose,close:closeMenu,layer:layerSwitch,shot,state,drag,look,aim,move,save,census,intervals,perf:performanceRun,rail,controls,frames,
  key:k=>page.keyboard.press(k),click:s=>page.locator(s).click(),pause:async()=>{await closed();await page.keyboard.press("m")}}
async function run(commands){
  for(const [name,...args] of commands){
    assert(Object.hasOwn(ops,name),"unknown step "+name)
    record("input",{name,args})
    await ops[name](...args)
  }
}
try{
  if(scenarioPath)await run(json(scenarioPath))
  else{
    console.log("READY")
    for await(const line of createInterface({input:process.stdin,terminal:false})){
      if(line==="exit"){process.stdin.pause();break}
      try{await run(JSON.parse(line))}
      catch(e){record("HOLD",{message:String(e.stack).slice(0,580)});try{await state("interrupted")}catch{}}
      console.log("READY")
    }
  }
}finally{
  try{await quit()}finally{await browser.close();process.stdin.pause()}
}
