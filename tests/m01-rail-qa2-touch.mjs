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
assert(signed.includes("CN=WindStarsRailPreview2-QA")&&signed.includes("Verified using v2 scheme (APK Signature Scheme v2): true"));
const badging=run(path.join(tools,"aapt2"),["dump","badging",apk]);
assert(badging.includes("package: name='art.windstars.realm.railpreview2' versionCode='2' versionName='0.4.0-m01-qa2'"));
assert(badging.includes("application-label:'矿车试玩 2'")&&badging.includes("minSdkVersion:'26'")&&badging.includes("targetSdkVersion:'35'"));
const permissions=run(path.join(tools,"aapt2"),["dump","permissions",apk]);
assert(!permissions.includes("uses-permission:"));
run(path.join(tools,"zipalign"),["-c","-P","16","4",apk]);
const hash=(b)=>createHash("sha256").update(b).digest("hex");
const cache=new Map();
const asset=(name)=>{
  if(!cache.has(name))cache.set(name,execFileSync("unzip",["-p",apk,"assets/"+name],{maxBuffer:32*1024*1024}));
  return cache.get(name);
};
assert(asset("index.html").includes(Buffer.from("m01-copper-railpreview-qa2")));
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
  assert((await status.textContent()).includes("试玩 QA 2"));
  assert.equal(await page.title(),"矿车试玩 · 铜脉线");
  const cap=async label=>out?hash(await page.screenshot({path:path.join(path.dirname(out),label+".png")})):null;
  const first=await cap("qa2-start");
  const have=(id)=>btn(id).isVisible();
  const statusParts=s=>{
    const r=s.match(/([\d.]+) m\/s/), p=s.match(/(?:前进|倒车) · ([\d.]+) m/);
    return {v:Number(r?.[1]),m:Number(p?.[1]),back:s.includes("倒车 ·"),text:s};
  };
  const read=async()=>statusParts(await status.textContent());
  const until=async(test,description)=>{
    const end=Date.now()+43000;
    do{const v=await read();if(test(v))return v;await new Promise(r=>setTimeout(r,23));}while(Date.now()<end);
    throw Error(description+": "+JSON.stringify(await read()));
  };
  const s=await ctx.newCDPSession(page);
  let held="";
  const down=async(id)=>{
    assert(!held);const b=await btn(id).boundingBox();assert(b,id);held=id;
    await s.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{id:1,x:b.x+b.width/2,y:b.y+b.height/2}]});
  };
  const off=async(cancel=false)=>{
    if(!held)return;
    await s.send("Input.dispatchTouchEvent",{type:cancel?"touchCancel":"touchEnd",touchPoints:[]});held="";
  };
  const press=async(id)=>{assert(!held);await btn(id).tap({force:id==="main"||id==="siding"});};
  const riderReady=()=>page.waitForFunction(()=>document.querySelector('[data-rail="forward"]')?.disabled===false &&
    !document.querySelector('[data-rail="forward"]').hidden);
  const boardHere=async()=>{await press("board");await riderReady();assert((await read()).text.includes("驾驶"));};
  const alight=async(stage,min,max)=>{
    await off();
    const before=await read();
    assert(before.m>=min&&before.m<max,stage+" "+JSON.stringify(before));
    await press("exit");
    const holding=await until(v=>v.text.includes("停车")||v.text.includes("下车中"),stage+" stop request");
    const after=await until(v=>v.text.includes("步道")&&v.v===0,stage+" dismount");
    assert(after.m>=min&&after.m<max,stage+" "+JSON.stringify(after));
    assert(await have("board"));
    await page.waitForTimeout(390);
    const rest=await read();assert.equal(rest.m,after.m,"position holds after stepping off, even on a grade");
    assert.equal(rest.v,0);
    const screenshotSHA256=await cap("qa2-"+stage.replaceAll(" ","-"));
    await boardHere();
    const on=await read();assert(Math.abs(after.m-on.m)<.021);
    return {stage,before,holding,after,touchReboard:true,screenshotSHA256};
  };
  assert(!(await have("main"))&&!(await have("siding")));
  await down("right");
  await page.waitForFunction(()=>document.querySelector('[data-rail="board"]').dataset.on==="true");
  await off();await boardHere();
  assert.deepEqual(await page.locator("#rail-game footer button:visible").allTextContents(),["前进","后退","下车"]);

  await down("forward");
  await until(v=>!v.back&&v.v>.68&&v.m>3.44&&v.m<7.0,"move in straight");
  const straight=await alight("arbitrary straight",3.4,7.9);
  await down("forward");
  const drive=await until(v=>v.v>=1.20&&v.m<7,"held forward");
  const moving=await cap("qa2-forward");
  await off();
  const coast=await until(v=>v.text.includes("滑行")&&v.m>drive.m+.18&&v.v>0&&v.v<drive.v-.01,"release coasts");
  await down("backward");
  const revBrake=await until(v=>!v.back&&v.v>0&&v.text.includes("反向制动"),"progressive opposing brake");
  const zero=await until(v=>!v.back&&v.v===0&&v.text.includes("准备换向"),"zero before going reverse");
  const reverse=await until(v=>v.back&&v.v>.16&&v.m<zero.m,"same hold starts reverse after dwell");
  await off(true);
  const canceled=await until(v=>v.text.includes("滑行")&&v.back&&v.v<reverse.v,"touchcancel cuts traction");
  await until(v=>v.v===0,"reverse running out");
  await down("forward");
  await until(v=>v.v>.75&&v.m>9.6&&v.m<15,"move in curve");
  const curve=await alight("arbitrary curve",8.15,17.8);

  await down("forward");
  const wait=await until(v=>!v.back&&v.v===0&&v.text.includes("已在道岔前停稳"),"no choice brakes before turnout");
  assert(wait.m<19.40&&wait.m>19.20);assert(await have("main")&&await have("siding"));
  await page.waitForTimeout(430);
  assert.equal((await read()).m,wait.m,"continued hold may not cross unapproved switch");
  const atWait=await cap("qa2-waiting-choice");
  const junction=await alight("arbitrary turnout approach",19.0,19.40);
  await press("main");await until(v=>v.text.includes("主线 · 翻坡"),"main accepted");
  await down("forward");
  const occupied=await until(v=>v.text.includes("道岔占用 · 已锁定")&&v.m<23.8,"turnout occupied");
  await off();
  await press("siding");
  const denied=await until(v=>v.text.includes("拒绝变轨")&&v.text.includes("主线 · 翻坡"),"occupied choice refused");
  const locked=await cap("qa2-interlocked");
  await down("forward");
  await until(v=>v.v>.82&&v.m>29.5&&v.m<34,"uphill run");
  const slope=await alight("arbitrary uphill",28.0,36.8);
  const onSlope=await cap("qa2-uphill");
  await down("forward");
  await until(v=>v.v>.97&&v.m>40.2&&v.m<46,"downhill run");
  const descent=await alight("arbitrary downhill",38.0,50.9);
  await down("backward");
  await until(v=>v.back&&v.v>1.0&&v.m<14.0,"return before junction and reset selection");
  await off();
  await down("forward");
  const unselected=await until(v=>!v.back&&v.v===0&&v.text.includes("已在道岔前停稳"),"outbound again without authorization");
  await off();
  await press("siding");await until(v=>v.text.includes("支线 · 采掘站"),"side accepted");
  await down("forward");
  const sid=await until(v=>v.v>.7&&v.m>31&&v.text.includes("支线 · 采掘站"),"side drivable");
  const onSide=await cap("qa2-siding");
  await off();

  assert.equal(await page.evaluate(()=>localStorage.getItem("windstars.save.2")),"synthetic-do-not-touch-main-save");
  await Promise.all([page.waitForEvent("domcontentloaded"),btn("leave").tap()]);
  await ready();
  assert.equal(page.url(),root);assert((await status.textContent()).includes("铜脉线 · 步道"));
  assert.deepEqual(await page.evaluate(()=>[localStorage.getItem("windstars.save.2"),sessionStorage.getItem("m01.test")]),
    ["synthetic-do-not-touch-main-save","synthetic-new-app-test"]);
  assert.deepEqual(errors,[]);assert.deepEqual(badRequests,[]);
  assert.equal(requests.filter(x=>x==="index.html").length,2);
  const body=readFileSync(apk);
  const result={
    schema:"windstars.m01.rail-android-qa.v2",
    testedEntry:root, normalAnimationLoop:true, noQueryEntry:true, noDebugHook:true,
    APK:{package:"art.windstars.realm.railpreview2",label:"矿车试玩 2",versionCode:2,versionName:"0.4.0-m01-qa2",
      sizeBytes:body.length,sha256:hash(body),signerSHA256:signed.match(/certificate SHA-256 digest: ([a-f0-9]+)/i)?.[1],
      labelFromBadging:true,signed:true,zipalign16KiB:true,permissions:[],minSdk:26,targetSdk:35},
    web:{browser:browser.version(),mode:"production assets read directly from signed APK, offline, native touch events, realtime",
      requestedFiles:[...new Set(requests)].sort(),assets:names.sort().map(assetName=>({asset:assetName,sha256:hash(asset(assetName))})),
      forward:drive,coast,reversal:{brake:revBrake,stopped:zero,backward:reverse,cancel:canceled},
      egress:[straight,curve,junction,slope,descent],switch:{unselectedStop:wait,occupied,denied,unselectedAgain:unselected,siding:sid},
      coldRootLoads:2,syntheticSaveUnchanged:true,externalRequests:0,
      screenshots:{start:first,forward:moving,unselected:atWait,interlocked:locked,uphill:onSlope,siding:onSide}},
    trueAndroid:"NOT RUN; no device attached", QA1:"unchanged; installs alongside",releaseB25:"NOT MODIFIED",
  };
  assert(result.APK.signerSHA256);
  const raw=JSON.stringify(result,null,2)+"\n";
  if(out)writeFileSync(out,raw,{flag:"wx"});
  console.log(raw);
}finally{await browser.close();}
