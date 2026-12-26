// Independent offline R8 tour player. No server, Android build, profile import or saved actor injection.
import {createRequire} from "node:module"
import {existsSync,lstatSync,readdirSync,readFileSync,writeFileSync} from "node:fs"
import {createHash} from "node:crypto"
import {resolve,join,extname,sep} from "node:path"
import assert from "node:assert/strict"
const [dir,action,...rest]=process.argv.slice(2)
assert(dir&&(!action||["--check","--verify"].includes(action))&&!rest.length,
  "node tests/m04-tour/visit.mjs TOUR_DIR [--verify | --check]")
const entry="https://appassets.androidplatform.net/index.html",origin=new URL(entry).origin
const expected={files:96,bytes:28081188,sha256:"f203038edf1642255bab6333b3b36715030e16369870410ef6ae1a27a3c72478"}
const root=resolve(dir),sha=b=>createHash("sha256").update(b).digest("hex")
const contents=new Map(),names=[]
function scan(base){
  for(const f of readdirSync(join(root,base))){
    const rel=join(base,f),st=lstatSync(join(root,rel))
    assert(!st.isSymbolicLink(),"Link in Web package")
    if(st.isDirectory())scan(rel)
    else{assert(st.isFile());names.push(rel.split(sep).join("/"))}
  }
}
assert(lstatSync(root).isDirectory())
scan("")
assert.equal(names.length,expected.files,"Use the M04 tour output directory alone")
let bytes=0
const inventory=names.sort().map(name=>{
  const path=join(root,name),size=lstatSync(path).size
  bytes+=size;assert(bytes<=expected.bytes)
  const body=readFileSync(path)
  contents.set("/"+name,body)
  return {name,bytes:body.length,sha256:sha(body)}
})
const measured={files:names.length,bytes,sha256:sha(JSON.stringify(inventory))}
assert.deepEqual(measured,expected,"M04 private Web inventory mismatch")
console.log("M04 · 六境游记",measured)
if(action==="--verify")process.exit(0)
const require=createRequire(resolve("package.json")),{chromium}=require("playwright")
const smoke=action==="--check",bin=process.env.CHROMIUM_BIN
const localBrowser=bin?{executablePath:resolve(bin)}:existsSync(chromium.executablePath())?{}:{channel:"chrome"}
const browser=await chromium.launch({headless:smoke,...localBrowser,
  args:smoke?["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-gpu-compositing"]:[]})
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",
  ".wasm":"application/wasm",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",
  ".webp":"image/webp",".gltf":"model/gltf+json",".glb":"model/gltf-binary"}
try{
  const context=await browser.newContext({serviceWorkers:"block",locale:"zh-CN",
    viewport:smoke?{width:1280,height:720}:null})
  const files=new Set()
  let blocked=0
  await context.route("**/*",async route=>{
    const req=route.request(),url=new URL(req.url())
    if(url.origin!==origin||req.method()!=="GET"){blocked++;return route.abort()}
    const key=decodeURIComponent(url.pathname)
    const data=contents.get(key)
    if(!data)return route.fulfill({status:404})
    files.add(key)
    await route.fulfill({status:200,body:data,contentType:mime[extname(key)]??"application/octet-stream"})
  })
  const page=await context.newPage()
  const errors=[]
  page.on("pageerror",e=>errors.push(e.message.slice(0,120)))
  page.setDefaultTimeout(720000)
  await page.goto(entry,{waitUntil:"domcontentloaded"})
  await page.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent.includes("失败"),null,{polling:750})
  const ready=await page.evaluate(()=>{
    const c=document.querySelector("#world"),o=c?.c03ReadOnly
    return {ready:document.body.dataset.ready==="1",debug:"debug" in window,render:o?.renderer,health:parseFloat(document.querySelector("#hp").style.width),
      buffers:c?.forgeColdReadOnly?.().buffersEnabled,offline:location.href==="https://appassets.androidplatform.net/index.html"}
  })
  assert(ready.ready&&ready.offline&&!ready.debug&&ready.render?.calls>0&&ready.buffers&&ready.health===100)
  assert(files.has("/scenery.glb")&&files.has("/liora.glb")&&files.has("/index.html"))
  assert.deepEqual(errors,[]);assert.equal(blocked,0)
  if(smoke){
    await page.keyboard.press("m")
    await page.locator("#wayNavigate").click()
    const list=page.locator("#wayList [data-m04-tour]")
    if(!await list.evaluate(e=>e.open))await list.locator("summary").click()
    const state=await list.evaluate(el=>({title:el.querySelector("summary").textContent,
      entries:[...el.querySelectorAll(".way-code")].map(x=>x.textContent)}))
    assert(state.title.includes("已访 0/6"));assert.deepEqual(state.entries,["01","02","03"])
    const position=()=>page.evaluate(()=>document.querySelector("#world").c03ReadOnly.p)
    const p=await position(),ui={}
    const screenshot=process.env.M04_CHECK_SHOT
    if(screenshot){
      assert(screenshot.endsWith(".png")&&!existsSync(screenshot),"New private .png path required")
      const b=await page.screenshot({type:"png",timeout:420000})
      assert(b.length>7000)
      writeFileSync(screenshot,b,{flag:"wx",mode:0o600})
      Object.assign(ui,{bytes:b.length,sha256:sha(b)})
    }
    await page.locator('#layerNav [data-layer="L-1"]').click()
    assert(!await list.isVisible())
    await page.locator('#layerNav [data-layer="L0"]').click()
    assert(await list.isVisible())
    const again=await list.locator("summary").textContent()
    assert(again.includes("已访 0/6"))
    assert.deepEqual(await position(),p)
    assert.deepEqual(errors,[]);assert.equal(blocked,0)
    console.log(JSON.stringify({entry,version:browser.version(),loaded:files.size,blocked,errors,...ready,...state,p,ui,again,offLayerHidden:true,samePosition:true}))
  }else{
    console.log("按 M，进入步行导航，展开六境游记。关闭窗口即结束本次隔离试游。")
    if(!page.isClosed())await page.waitForEvent("close",{timeout:0})
  }
}finally{await browser.close()}
