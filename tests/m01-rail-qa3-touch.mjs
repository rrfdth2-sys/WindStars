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
assert(badging.includes("package: name='art.windstars.realm.railpreview2' versionCode='3' versionName='0.4.0-m01-qa3'"));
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
assert(asset("index.html").includes(Buffer.from("m01-copper-railpreview-qa3")));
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
  assert((await status.textContent()).includes("试玩 QA 3"));
  assert.equal(await page.title(),"矿车试玩 · 铜脉线");
  const screen=await ctx.newCDPSession(page);
  const cap=async label=>{
    if(!out)return null;
    const capture=await screen.send("Page.captureScreenshot",{format:"png",fromSurface:true});
    const b=Buffer.from(capture.data,"base64");
    writeFileSync(path.join(path.dirname(out),label+".png"),b);
    return hash(b);
  };
  const first=await cap("qa3-start");
  const have=(id)=>btn(id).isVisible();
  const statusParts=s=>{
    const r=s.match(/([\d.]+) m\/s/), p=s.match(/(?:前进|倒车) · ([\d.]+) m/);
    return {v:Number(r?.[1]),m:Number(p?.[1]),back:s.includes("倒车 ·"),text:s};
  };
  const read=async()=>statusParts(await status.textContent());
  async function angle(label,minBank,side,gradeSide=0,still=true) {
    const text=await status.textContent();
    const bank=Number(text.match(new RegExp((side>0?"右倾":"左倾")+" ([0-9.]+)°"))?.[1]);
    const grade=gradeSide?Number(text.match(new RegExp((gradeSide>0?"上坡":"下坡")+" ([0-9.]+)%"))?.[1])*gradeSide:0;
    const camera=await page.locator("canvas#world").evaluate(c=>({rollDeg:Number(c.dataset.horizonDeg),quarterDeg:Number(c.dataset.viewQuarterDeg),
      heightM:Number(c.dataset.cameraHeightM)}));
    const frame={...statusParts(text),rollDeg:bank*side,gradePct:grade,camera};
    assert(bank>=minBank&&bank<=6.0,JSON.stringify({label,frame}));
    if(gradeSide)assert(grade*gradeSide>=5,"visible true grade: "+JSON.stringify(frame));
    assert(Math.abs(camera.rollDeg)<=1.13&&camera.quarterDeg>23&&camera.quarterDeg<56&&camera.heightM>1.7,
      "camera remains comfortably above and at a rear quarter: "+JSON.stringify(frame));
    return {label,...frame,screenshotSHA256:still?await cap("qa3-"+label):null};
  }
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
  const press=async id=>{
    assert(!held);const b=await btn(id).boundingBox();assert(b,id);
    await s.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{id:5,x:b.x+b.width/2,y:b.y+b.height/2}]});
    await s.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  };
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
    const screenshotSHA256=await cap("qa3-"+stage.replaceAll(" ","-"));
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
  const drive=await until(v=>v.v>=1.16&&v.m<7,"held forward");
  // Release before—not after—capture. Raster capture latency otherwise
  // prolongs the touch and produces a different approach speed.
  await off();
  const released=await until(v=>v.text.includes("滑行")&&v.v>0,"released forward throttle");
  const coast=await until(v=>v.text.includes("滑行")&&v.m>released.m+.12&&v.v>0&&v.v<released.v-.009,"release coasts");
  const moving=await cap("qa3-forward");
  await down("backward");
  const revBrake=await until(v=>!v.back&&v.v>0&&v.text.includes("反向制动"),"progressive opposing brake");
  const zero=await until(v=>!v.back&&v.v===0&&v.text.includes("准备换向"),"zero before going reverse");
  const reverse=await until(v=>v.back&&v.v>.16&&v.m<zero.m,"same hold starts reverse after dwell");
  await off(true);
  const canceled=await until(v=>v.text.includes("滑行")&&v.back&&v.v<reverse.v,"touchcancel cuts traction");
  await until(v=>v.v===0,"reverse running out");
  await down("forward");
  await until(v=>v.v>.75&&v.m>12.2&&v.m<15.2&&v.text.includes("右倾"),"banking right from same centerline");
  const rightMoving=await angle("right-bank-moving",4.1,1,0,false);
  const curve=await alight("arbitrary curve",8.15,18.69);
  // Capture the actual parked/reboarded bank, after sending the brake request.
  // Holding a control while reading the compositor changes the stop location.
  const rightBank=await angle("right-bank",1.0,1);

  await down("forward");
  const wait=await until(v=>!v.back&&v.v===0&&v.text.includes("已在道岔前停稳"),"no choice brakes before turnout");
  assert(wait.m<19.40&&wait.m>19.20);assert(await have("main")&&await have("siding"));
  await page.waitForTimeout(430);
  assert.equal((await read()).m,wait.m,"continued hold may not cross unapproved switch");
  const atWait=await cap("qa3-waiting-choice");
  const junction=await alight("arbitrary turnout approach",19.0,19.40);
  await press("main");await until(v=>v.text.includes("主线 · 翻坡"),"main accepted");
  await down("forward");
  const occupied=await until(v=>v.text.includes("道岔占用 · 已锁定")&&v.m<23.8,"turnout occupied");
  await off();
  await press("siding");
  const denied=await until(v=>v.text.includes("拒绝变轨")&&v.text.includes("主线 · 翻坡"),"occupied choice refused");
  const locked=await cap("qa3-interlocked");
  await down("forward");
  const rise=await until(v=>v.v>.82&&v.m>29.5&&v.m<34&&v.text.includes("上坡"),"true uphill run");
  const actualGrade=Number(rise.text.match(/上坡 ([\d.]+)%/)?.[1]);
  assert(actualGrade>7.0&&actualGrade<15.0);
  const slope=await alight("arbitrary uphill",28.0,36.8);
  const climbSHA256=await cap("qa3-climb");
  const onSlope=await cap("qa3-uphill");
  await down("forward");
  await until(v=>v.v>.97&&v.m>42.65&&v.m<46&&v.text.includes("左倾"),"descending left bank");
  const leftMoving=await angle("left-bank-moving",4.2,-1,-1,false);
  const descent=await alight("arbitrary downhill",38.0,50.9);
  const leftBank=await angle("left-bank",2.0,-1,-1);
  await down("backward");
  await until(v=>v.back&&v.v>1.0&&v.m<14.0,"return before junction and reset selection");
  await off();
  await down("forward");
  const unselected=await until(v=>!v.back&&v.v===0&&v.text.includes("已在道岔前停稳"),"outbound again without authorization");
  await off();
  await press("siding");await until(v=>v.text.includes("支线 · 采掘站"),"side accepted");
  await down("forward");
  const sid=await until(v=>v.v>.7&&v.m>31&&v.text.includes("支线 · 采掘站"),"side drivable");
  const onSide=await cap("qa3-siding");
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
    schema:"windstars.m01.rail-android-qa.v3",
    testedEntry:root, normalAnimationLoop:true, noQueryEntry:true, noDebugHook:true,
    APK:{package:"art.windstars.realm.railpreview2",label:"矿车试玩 2",versionCode:3,versionName:"0.4.0-m01-qa3",
      sizeBytes:body.length,sha256:hash(body),signerSHA256:signed.match(/certificate SHA-256 digest: ([a-f0-9]+)/i)?.[1],
      labelFromBadging:true,signed:true,zipalign16KiB:true,permissions:[],minSdk:26,targetSdk:35},
    web:{browser:browser.version(),mode:"production assets read directly from signed APK, offline, native touch events, realtime",
      requestedFiles:[...new Set(requests)].sort(),assets:names.sort().map(assetName=>({asset:assetName,sha256:hash(asset(assetName))})),
      forward:drive,coast,reversal:{brake:revBrake,stopped:zero,backward:reverse,cancel:canceled},
      egress:[straight,curve,junction,slope,descent],switch:{unselectedStop:wait,occupied,denied,unselectedAgain:unselected,siding:sid},
      coldRootLoads:2,syntheticSaveUnchanged:true,externalRequests:0,
      screenshots:{start:first,forward:moving,unselected:atWait,interlocked:locked,uphill:onSlope,siding:onSide}},
    trueAndroid:"NOT RUN; no device attached", QA1:"unchanged; installs alongside",QA2:"same ID + certificate, v3 > v2; actual Android overlay not run",releaseB25:"NOT MODIFIED",
  };
  result.rails3D={rightBank,leftBank,rightMoving,leftMoving,climb:{...rise,gradePct:actualGrade,screenshotSHA256:climbSHA256},
    qa2:{bankConfigured:0,signerUnchanged:true,baseCode:"427ac8fc94f3fc85fcc2c627a8bd3b9385508af1"}};
  assert.equal(result.APK.signerSHA256,"e6365abcb1734e60380b429b814d5390ace21dbc3a5fddc77d02bdc0893b3aea");
  const raw=JSON.stringify(result,null,2)+"\n";
  if(out)writeFileSync(out,raw,{flag:"wx"});
  console.log(raw);
}finally{await browser.close();}
