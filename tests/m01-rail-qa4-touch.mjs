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
assert(badging.includes("package: name='art.windstars.realm.railpreview2' versionCode='4' versionName='0.4.0-m01-qa4'"));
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
assert(asset("index.html").includes(Buffer.from("m01-copper-railpreview-qa4")));
for(const file of names.filter(n=>n.endsWith(".js")))
  assert(!/testBlocker|m01c-rider-v1|__m01c_sim|m01-transit-v1|windstars\.save\.2/.test(asset(file).toString()),file);

const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM||"/usr/bin/chromium",
  args:[...(process.env.WS_BROWSER_SANDBOX?[]:["--no-sandbox"]),"--use-angle=swiftshader","--enable-unsafe-swiftshader"]
});
const root="https://appassets.androidplatform.net/index.html", requests=[],badRequests=[],errors=[];
const mime={html:"text/html",js:"application/javascript",css:"text/css",wasm:"application/wasm",glb:"model/gltf-binary"};
try{
  const ctx=await browser.newContext({viewport:{width:860,height:398},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:"block"});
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
  assert((await status.textContent()).includes("试玩 QA 4"));
  assert.equal(await page.title(),"矿车试玩 · 铜脉线");
  const s=await ctx.newCDPSession(page),shots={};
  const capture=async name=>{
    if(!out)return null;
    const r=await s.send("Page.captureScreenshot",{format:"png",fromSurface:true});
    const b=Buffer.from(r.data,"base64");writeFileSync(path.join(path.dirname(out),name+".png"),b);
    return shots[name]=hash(b);
  };
  const read=()=>page.evaluate(()=>{
    const t=document.querySelector("#rail-game output").textContent,c=document.querySelector("#world").dataset;
    const num=k=>Number(c[k]), show=id=>{
      const a=document.querySelector('[data-rail="'+id+'"]');return a&&!a.hidden&&!a.disabled;
    };
    return {text:t,m:Number(t.match(/(?:前进|倒车) · ([\d.]+) m/)?.[1]),
      v:Number(t.match(/([\d.]+) m\/s/)?.[1]),back:t.includes("倒车 ·"),riding:t.includes(" · 驾驶"),
      bank:Number(t.match(/(?:左倾|右倾) ([\d.]+)°/)?.[1]??0)*(t.includes("左倾")?-1:1),
      grade:Number(t.match(/(?:上坡|下坡) ([\d.]+)%/)?.[1]??0)*(t.includes("下坡")?-1:1),
      mode:c.cameraMode,yaw:num("cameraYawDeg"),pitch:num("cameraPitchDeg"),arm:num("cameraArmM"),
      safe:c.cameraClear==="true",retracted:c.cameraRetracted==="true",own:c.ownLayer==="true",
      horizon:num("horizonDeg"),eyeBodyY:num("eyeBodyY"),seatM:num("seatAnchorM"),
      forwardHeld:document.querySelector('[data-rail="forward"]')?.dataset.on==="true",
      choices:show("main")&&show("siding"),driveReady:show("forward")};
  });
  const until=async(fn,description,limit=47000)=>{
    const end=Date.now()+limit;
    do{const q=await read();if(fn(q))return q;await new Promise(r=>setTimeout(r,32));}while(Date.now()<end);
    throw Error(description+": "+JSON.stringify(await read()));
  };
  const point=async(id,key)=>{
    const b=await btn(id).boundingBox();assert(b,id);
    return {id:key,x:b.x+b.width/2,y:b.y+b.height/2};
  };
  const touch=(type,list=[])=>s.send("Input.dispatchTouchEvent",{type,touchPoints:list});
  const tap=async id=>{await touch("touchStart",[await point(id,70)]);await touch("touchEnd");};
  const drive=async id=>{const p=await point(id,1);await touch("touchStart",[p]);return p;};
  const drag=async(x,y,dx,dy,{cancel=false,held=null}={})=>{
    const p={id:8,x,y},carry=held?[held]:[];
    await touch("touchStart",[...carry,p]);
    for(const f of [.28,.62,1])await touch("touchMove",[...carry,{...p,x:x+f*dx,y:y+f*dy}]);
    if(cancel)await touch("touchCancel");else if(!held)await touch("touchEnd");
  };
  const mount=async()=>{await tap("board");return until(q=>q.riding&&q.driveReady&&q.v===0,"mounted with interaction ready");};
  assert((await read()).mode==="third");
  await drive("right");
  await page.waitForFunction(()=>document.querySelector('[data-rail="board"]').dataset.on==="true");
  await touch("touchEnd");await mount();
  const start=await read();assert(start.safe&&start.own&&Math.abs(start.yaw-39)<.15);
  assert.deepEqual(await page.locator("#rail-game footer button:visible").allTextContents(),["前进","后退","下车"]);
  await capture("qa4-seated-default");

  await drag(550,175,-102,-48);
  const wall=await until(q=>q.retracted&&q.safe&&q.arm>2.2&&q.arm<5.65,"real scene abutment retracts arm");
  assert(wall.mode==="third");
  await capture("qa4-obstacle-arm");
  await tap("view-reset");await until(q=>Math.abs(q.yaw-39)<.15,"reset after wall");
  await drag(210,118,350,166);
  const yawLeft=await until(q=>q.yaw<-125&&q.safe,"negative side of orbit");
  await capture("qa4-orbit-left");
  await tap("view-reset");await until(q=>Math.abs(q.yaw-39)<.15,"reset to reverse orbit");
  await drag(630,210,-270,-118,{cancel:true});
  const yawRight=await until(q=>q.yaw>153&&q.safe,"positive side of orbit and cancel");
  await capture("qa4-orbit-right");
  const stable=await read();assert.equal(stable.yaw,yawRight.yaw);
  // No pointer is carried into the next mode, and resetting has no traction side effects.
  await tap("view-reset");await until(q=>Math.abs(q.yaw-39)<.15&&q.v===0,"final reset");

  const hold=await drive("forward");
  await until(q=>q.v>.87&&q.forwardHeld,"traction engaged for two-finger test");
  await drag(580,161,-85,28,{held:hold});
  const dual=await until(q=>q.forwardHeld&&q.v>.70&&Math.abs(q.yaw-39)>30&&q.safe,"camera drag independent of held traction");
  await touch("touchEnd");
  const glide=await until(q=>q.v>.55&&!q.forwardHeld&&q.text.endsWith("滑行"),"release causes a real glide");
  await tap("view");
  const first=await until(q=>q.mode==="first"&&q.v>.30&&q.safe&&!q.own,"moving seat switches to first-person");
  assert(first.eyeBodyY>1.38&&first.seatM<.0005);
  await drag(510,191,-118,40);
  const look=await until(q=>q.mode==="first"&&q.yaw>47&&!q.own&&q.safe,"drag first-person look");
  await capture("qa4-first-person");
  await drive("forward");
  await until(q=>q.mode==="first"&&q.v>1.05&&q.m<14.4,"continue in first-person");
  await touch("touchEnd");await tap("view");
  const third=await until(q=>q.mode==="third"&&q.v>.35&&q.own&&q.safe,"restore third-person while moving");
  await tap("view-reset");
  await until(q=>Math.abs(q.yaw-39)<.15,"reset while gliding");

  async function exitReboard(min,max,expectedBank){
    const before=await read();
    assert(before.m>=min&&before.m<max);
    await tap("exit");
    await until(q=>!q.riding&&q.v===0&&q.safe,"controllably alight off station");
    const rest=await read();
    assert(rest.m>=min&&rest.m<max&&rest.bank*expectedBank>1,JSON.stringify(rest));
    await capture(expectedBank>0?"qa4-right-bank-egress":"qa4-left-bank-egress");
    const ready=await mount();
    assert(Math.abs(ready.m-rest.m)<.025&&ready.safe&&ready.seatM<.0005);
    return {before,rest,ready};
  }
  await drive("forward");
  const rightBank=await until(q=>q.bank>=7.2&&q.m>=11.95&&q.m<15.2&&q.v>.5&&q.safe&&q.seatM<.0005,"right-leaning rail under moving vehicle");
  assert(Math.abs(rightBank.horizon)<1.2);
  await touch("touchEnd");
  const rightExit=await exitReboard(10,18.65,1);
  await drive("forward");
  const stopped=await until(q=>q.choices&&q.v===0&&q.m>19.1&&q.m<19.41&&q.text.includes("已在道岔前停稳"),"unselected turnout still stops");
  await touch("touchEnd");await tap("main");
  await until(q=>q.text.includes("主线 · 翻坡"),"main route selected");
  await drive("forward");
  await until(q=>q.choices&&q.text.includes("道岔占用"),"occupancy interlocking");
  await touch("touchEnd");await tap("siding");
  const lock=await until(q=>q.text.includes("拒绝变轨")&&q.text.includes("主线 · 翻坡"),"opaque to camera changes: occupied switch denied");

  await drive("forward");
  const slope=await until(q=>q.grade>9&&q.v>.6&&q.safe,"existing true uphill");
  const leftBank=await until(q=>q.grade<-8&&q.bank<-7.0&&q.m>=42.6&&q.m<49&&q.v>.65&&q.safe&&q.seatM<.0005,"opposite bank, real descent");
  assert(Math.abs(leftBank.horizon)<1.2);await touch("touchEnd");
  const leftExit=await exitReboard(41,51.3,-1);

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
    schema:"windstars.m01.rail-android-qa.v4",
    testedEntry:root,normalAnimationLoop:true,noQueryEntry:true,noDebugHook:true,
    APK:{package:"art.windstars.realm.railpreview2",label:"矿车试玩 2",versionCode:4,versionName:"0.4.0-m01-qa4",
      sizeBytes:body.length,sha256:hash(body),signerSHA256:signed.match(/certificate SHA-256 digest: ([a-f0-9]+)/i)?.[1],
      signed:true,zipalign16KiB:true,permissions:[],minSdk:26,targetSdk:35},
    browser:{version:browser.version(),payload:"exact signed APK",externalRequests:0,coldRootLoads:2,assetSHA:names.sort().map(name=>({name,sha256:hash(asset(name))})),
      realTouch:{start,wall,yawLeft,yawRight,dual,glide,first,look,third,rightBank,rightExit,stopped,lock,slope,leftBank,leftExit},
      screenshots:shots,syntheticSaveUnchanged:true},
    android:"NOT RUN; no device attached",b25:"NOT MODIFIED",liftAndLoops:"deferred",
  };
  assert.equal(result.APK.signerSHA256,"e6365abcb1734e60380b429b814d5390ace21dbc3a5fddc77d02bdc0893b3aea");
  const raw=JSON.stringify(result,null,2)+"\n";
  if(out)writeFileSync(out,raw,{flag:"wx"});
  console.log(raw);
}finally{await browser.close();}
