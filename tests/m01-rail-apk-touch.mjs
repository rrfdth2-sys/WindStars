import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

// This exercises the exact archive bytes under the Java shell's root origin.
// It is browser attestation, not an Android emulator/phone result.
const apk=process.argv[2];
assert(apk&&existsSync(apk),"pass the signed QA APK");
const out=process.env.M01_RAIL_QA_EVIDENCE;
const tools=process.env.BUILD_TOOLS_DIR;
assert(tools,"BUILD_TOOLS_DIR needs aapt2, apksigner and zipalign");
const run=(file,args)=>execFileSync(file,args,{encoding:"utf8",maxBuffer:32*1024*1024});
const safe=(p)=>/^[A-Za-z0-9_/. -]+$/.test(p)&&!p.split("/").includes("..");
const zipMembers=run("unzip",["-Z1",apk]).trim().split("\n");
const names=zipMembers.filter(f=>f.startsWith("assets/")&&!f.endsWith("/")).map(s=>s.substring(7));
assert(names.every(safe));assert(names.includes("index.html")&&names.includes("liora.glb"));
assert(!names.some(n=>n.endsWith(".map")||n==="sw.js"||n.includes("pavilion")||n==="scenery.glb"));
const signed=run(path.join(tools,"apksigner"),["verify","--verbose","--print-certs",apk]);
assert(signed.includes("CN=WindStarsRailPreview-QA")&&signed.includes("Verified using v2 scheme (APK Signature Scheme v2): true"));
const badging=run(path.join(tools,"aapt2"),["dump","badging",apk]);
assert(badging.includes("package: name='art.windstars.realm.railpreview' versionCode='1' versionName='0.4.0-m01-qa1'"));
assert(badging.includes("application-label:'矿车试玩'")&&badging.includes("minSdkVersion:'26'")&&badging.includes("targetSdkVersion:'35'"));
const permissions=run(path.join(tools,"aapt2"),["dump","permissions",apk]);
assert(!permissions.includes("uses-permission:"));
run(path.join(tools,"zipalign"),["-c","-P","16","4",apk]);
const hash=(b)=>createHash("sha256").update(b).digest("hex");
const cache=new Map();
const asset=(name)=>{
  if(!cache.has(name))cache.set(name,execFileSync("unzip",["-p",apk,"assets/"+name],{maxBuffer:32*1024*1024}));
  return cache.get(name);
};
assert(asset("index.html").includes(Buffer.from("m01-copper-railpreview-qa1")));
for(const file of names.filter(n=>n.endsWith(".js")))
  assert(!/testBlocker|m01c-rider-v1|__m01c_sim|m01-transit-v1|windstars\.save\.2/.test(asset(file).toString()),file);

const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM||"/usr/bin/chromium",
  args:[...(process.env.WS_BROWSER_SANDBOX?[]:["--no-sandbox"]),"--use-angle=swiftshader","--enable-unsafe-swiftshader"]
});
const root="https://appassets.androidplatform.net/index.html", requests=[],badRequests=[],errors=[];
const mime={html:"text/html",js:"application/javascript",css:"text/css",wasm:"application/wasm",glb:"model/gltf-binary"};
try{
  const ctx=await browser.newContext({viewport:{width:900,height:414},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:"block"});
  await ctx.route("**/*",async route=>{
    const uri=new URL(route.request().url()),name=uri.pathname.slice(1);
    if(uri.origin!==new URL(root).origin||uri.search||!names.includes(name)){
      badRequests.push(uri.origin+uri.pathname);await route.abort();return;
    }
    requests.push(name);
    await route.fulfill({status:200,headers:{"cache-control":"no-store"},
      contentType:mime[name.split(".").at(-1)]??"application/octet-stream",body:asset(name)});
  });
  const page=await ctx.newPage();
  page.on("pageerror",e=>{errors.push(e.message);console.error(e.message);});
  page.on("console",m=>{if(m.type()==="error"){errors.push(m.text());console.error(m.text());}});
  await page.addInitScript(()=>{
    localStorage.setItem("windstars.save.2","synthetic-do-not-touch-main-save");
    sessionStorage.setItem("m01.test","synthetic-new-app-test");
  });
  await page.goto(root,{waitUntil:"domcontentloaded"});
  const ready=()=>page.waitForFunction(()=>document.body.dataset.ready==="1");
  const btn=(id)=>page.locator('[data-rail="'+id+'"]');
  const status=page.locator("#rail-game output");
  await ready();
  assert.equal(page.url(),root);
  const globals=await page.evaluate(()=>[typeof globalThis.debug,typeof globalThis.tick]);
  assert.deepEqual(globals,["undefined","undefined"]);
  assert((await status.textContent()).includes("试玩 QA 1"));
  assert.equal(await page.title(),"矿车试玩 · 铜脉线");
  const cap=async label=>out?hash(await page.screenshot({path:path.join(path.dirname(out),label+".png")})):null;
  const first=await cap("rail-QA-launch");
  await btn("board").tap();
  await page.waitForFunction(()=>document.querySelector("#rail-game output").textContent.includes("走到金色站标"));
  const s=await ctx.newCDPSession(page), bounds=await btn("right").boundingBox();
  await s.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:bounds.x+bounds.width/2,y:bounds.y+bounds.height/2}]});
  await page.waitForFunction(()=>document.querySelector('[data-rail="board"]').dataset.on==="true");
  await s.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  await btn("board").tap();await btn("power").waitFor({state:"visible"});
  assert((await status.textContent()).includes("铜脉线 · 驾驶"));
  await btn("power").tap();
  await page.waitForFunction(()=>Number(document.querySelector("#rail-game output").textContent.match(/([\d.]+) m\/s/)?.[1])>.85);
  const moving=await status.textContent(), drive=await cap("rail-QA-driving");
  await btn("brake").tap();
  await page.waitForFunction(()=>document.querySelector("#rail-game output").textContent.includes("0.00 m/s"));
  const stopped=await status.textContent();
  assert((await btn("brake").getAttribute("data-on"))==="true");
  assert.equal(await page.evaluate(()=>localStorage.getItem("windstars.save.2")),"synthetic-do-not-touch-main-save");
  await Promise.all([page.waitForEvent("domcontentloaded"),btn("leave").tap()]);
  await ready();
  assert.equal(page.url(),root);assert((await status.textContent()).includes("铜脉线 · 站台"));
  assert.deepEqual(await page.evaluate(()=>[localStorage.getItem("windstars.save.2"),sessionStorage.getItem("m01.test")]),
    ["synthetic-do-not-touch-main-save","synthetic-new-app-test"]);
  assert.deepEqual(errors,[]);assert.deepEqual(badRequests,[]);
  assert.equal(requests.filter(x=>x==="index.html").length,2);
  const body=readFileSync(apk);
  const result={
    schema:"windstars.m01.rail-android-qa.v1",
    testedEntry:root, normalAnimationLoop:true, noQueryEntry:true, noDebugHook:true,
    APK:{package:"art.windstars.realm.railpreview",label:"矿车试玩",versionCode:1,versionName:"0.4.0-m01-qa1",
      sizeBytes:body.length,sha256:hash(body),signerSHA256:signed.match(/certificate SHA-256 digest: ([a-f0-9]+)/i)?.[1],
      labelFromBadging:true,signed:true,zipalign16KiB:true,permissions:[],minSdk:26,targetSdk:35},
    web:{browser:browser.version(),mode:"production assets read directly from signed APK, offline local interception, mobile touch",
      requestedFiles:[...new Set(requests)].sort(),assets:names.sort().map(assetName=>({asset:assetName,sha256:hash(asset(assetName))})),
      visibleSpeedWhileDriving:moving.match(/[\d.]+ m\/s/)?.[0],
      visibleSpeedAfterBrake:stopped.match(/[\d.]+ m\/s/)?.[0],
      coldRootLoads:2,syntheticSaveUnchanged:true,externalRequests:0,
      screenshots:{startSHA256:first,whileDrivingSHA256:drive}},
    trueAndroid:"NOT RUN; no device attached", releaseB25:"NOT MODIFIED",
  };
  assert(result.APK.signerSHA256);
  const raw=JSON.stringify(result,null,2)+"\n";
  if(out)writeFileSync(out,raw,{flag:"wx"});
  console.log(raw);
}finally{await browser.close();}
