import assert from "node:assert/strict";
import {readFileSync,existsSync,writeFileSync} from "node:fs";
import {join,resolve} from "node:path";
import {createHash} from "node:crypto";
import {chromium} from "playwright";
const root=resolve(".studio-build/production-probe"),web=resolve(process.env.WS_APK_ASSETS??join(root,"web")),slot="windstars.save.2",trial="windstars.studio.trial.2";
const native="https://appassets.androidplatform.net", regular="https://windstars-p1-verification.test";
const suffix="/index.html?studio=2#showcase=jade-valley", url=native+suffix, names=new Set(), faults=[];
const sha=b=>createHash("sha256").update(b).digest("hex");
const types={html:"text/html",js:"application/javascript",json:"application/json",css:"text/css",wasm:"application/wasm",glb:"model/gltf-binary",ktx2:"image/ktx2",png:"image/png",bin:"application/octet-stream",gltf:"model/gltf+json"};
const runner=await chromium.launch({executablePath:process.env.CHROMIUM,args:["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const context=await runner.newContext({serviceWorkers:"block",viewport:{width:1024,height:540},isMobile:true,hasTouch:true});
await context.route("**/*",async route=>{
 const u=new URL(route.request().url());
 if(![native,regular].includes(u.origin))return route.abort();
 if(u.pathname==="/__fixture__")return route.fulfill({status:200,contentType:"text/html",body:"<!doctype html><title>Isolated fixture</title>"});
 const n=u.pathname.slice(1),p=join(web,n);if(!existsSync(p))return route.fulfill({status:404,body:"missing"});
 names.add(n);return route.fulfill({status:200,body:readFileSync(p),contentType:types[n.split(".").at(-1)]??"application/octet-stream"});
});
const page=await context.newPage();page.setDefaultTimeout(120000);
page.on("pageerror",e=>faults.push(e.message));page.on("console",m=>{if(m.type()==="error")faults.push(m.text());});
async function boot(u){
 await page.goto(u,{timeout:120000});
 await page.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent.includes("加载失败"));
 assert.equal(await page.locator("body").getAttribute("data-ready"),"1",await page.evaluate(()=>document.querySelector("#loading")?.textContent));
 assert(await page.evaluate(()=>window.debug===undefined&&!document.querySelector("#world").getContext("webgl2").isContextLost()));
}
try{
 await boot(native+"/index.html");
 const defaults=await page.evaluate(s=>JSON.parse(localStorage.getItem(s)),slot);
 assert(defaults?.prefs);
 const source={...defaults,position:{region:"windstars.base.network.prism-atrium",layer:"L-1",xyz:[-.65,.012,0],yaw:1.61},
  clock:{...defaults.clock,flow:false,hour:21.4667,mode:0},prefs:{...defaults.prefs,adaptive:false,quality:0,volume:.27,shake:false}};
 await page.goto(native+"/__fixture__");
 await page.evaluate(({slot,trial,source})=>{
  localStorage.setItem(slot,JSON.stringify(source));
  sessionStorage.setItem(trial,"deliberately invalid isolated dev-only fixture");
 },{slot,trial,source});
 await boot(url);
 await page.waitForFunction(()=>document.getElementById("name").textContent==="折光大矿厅");
 const logic=await page.evaluate(({slot,trial})=>({
   formal:JSON.parse(localStorage.getItem(slot)), isolated:sessionStorage.getItem(slot), devState:sessionStorage.getItem(trial),
   previewBanner:/隔离试走/.test(document.body.innerText)
 }),{slot,trial});
 assert.equal(logic.formal.position.region,source.position.region);
 assert.equal(logic.formal.position.layer,source.position.layer);
 assert.equal(logic.formal.prefs.volume,.27);
 assert.equal(logic.isolated,null);assert.equal(logic.previewBanner,false);
 const error=Math.hypot(...logic.formal.position.xyz.map((v,i)=>v-source.position.xyz[i]));
 assert(error<.36,error);
 const img=await page.screenshot({path:join(root,"native-origin-prism.png"),timeout:90000});
 await page.evaluate(()=>{
  window.p1Haptics=[];
  const ch=new MessageChannel();ch.port2.onmessage=e=>window.p1Haptics.push(e.data);
  window.postMessage("windstars-export-v1",location.origin,[ch.port1]);
 });
 await page.tap("#attack");
 await page.waitForFunction(()=>window.p1Haptics.includes("haptic:slash"));
 const enabled=await page.evaluate(()=>window.p1Haptics.slice());
 await page.waitForTimeout(750);
 await page.evaluate(()=>document.getElementById("touch-haptic").checked=false);
 await page.tap("#attack");
 await page.waitForTimeout(350);
 const disabled=await page.evaluate(()=>window.p1Haptics.slice());
 assert.deepEqual(disabled,enabled);
 assert.equal(await page.evaluate(s=>JSON.parse(localStorage.getItem(s)).position.region,slot),source.position.region);
 await boot(regular+"/index.html");
 await page.waitForFunction(()=>document.getElementById("name").textContent.length);
 assert(!(await page.locator("#name").textContent()).includes("折光大矿厅"));
 assert.deepEqual(faults,[]);
 const result={kind:"isolated production browser only",source:process.env.WS_SOURCE_COMMIT??null,native:{url,formalRegion:logic.formal.position.region,formalLayer:logic.formal.position.layer,positionErrorM:error,volume:logic.formal.prefs.volume,devTabDataIgnored:logic.devState!==null,formalSessionSlotUnused:true,slash:enabled,toggledOffEmitsNothing:true,screenshotSha256:sha(img)},plainWeb:{name:await page.locator("#name").textContent(),didNotOpenPrism:true},files:[...names].sort(),device:"NOT RUN"};
 writeFileSync(join(root,"receipt.json"),JSON.stringify(result,null,2)+"\n");console.log(JSON.stringify(result));
}finally{await runner.close()}
