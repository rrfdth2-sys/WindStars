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
assert(badging.includes("package: name='art.windstars.realm.railpreview2' versionCode='6' versionName='0.4.0-m01-qa6'"));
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
assert(asset("index.html").includes(Buffer.from("m01-copper-railpreview-qa6")));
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
  await page.addInitScript(()=>{
    // Passive DOM observations only; no command into production state.
    globalThis.signalSamples=[];let previous="";
    const loop=()=>{
      const t=document.querySelector("#rail-game output")?.textContent,d=document.querySelector("#world")?.dataset;
      if(d?.signalStatus){
        const a=[d.signalStatus,d.signalArrow,d.signalBranch,d.signalTravel,d.signalLeverRad,t];
        const sig=JSON.stringify(a);
        if(previous!==sig)signalSamples.push(a);previous=sig;
        if(signalSamples.length>2400)signalSamples.shift();
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  await page.goto(root,{waitUntil:"domcontentloaded"});
  const ready=()=>page.waitForFunction(()=>document.body.dataset.ready==="1");
  const btn=(id)=>page.locator('[data-rail="'+id+'"]');
  const status=page.locator("#rail-game output");
  await ready();
  assert.equal(page.url(),root);
  const globals=await page.evaluate(()=>[typeof globalThis.debug,typeof globalThis.tick]);
  assert.deepEqual(globals,["undefined","undefined"]);
  assert((await status.textContent()).includes("试玩 QA 6"));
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
      choices:show("main")&&show("siding"),driveReady:show("forward"),board:show("board"),
      exit:show("exit"),stick:show("joystick"),foot:c.actorFoot?.split(",").map(Number),
      walk:num("actorWalkMps"),heading:num("carHeadingDeg"),
      grounded:c.actorGrounded==="true",gaze:c.cameraDirection?.split(",").map(Number),
      arrow:c.signalArrow,signalBranch:c.signalBranch,signalStatus:c.signalStatus,
      lever:num("signalLeverRad"),signalTravel:c.signalTravel==="true",screen:c.signalScreen?.split(",").map(Number),
      bearings:c.signalApproachBearingsDeg?.split(",").map(Number)};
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
  const tap=async id=>{await btn(id).tap({force:id==="main"||id==="siding"});};
  const drive=async id=>{const p=await point(id,1);await touch("touchStart",[p]);return p;};
  const drag=async(x,y,dx,dy,{cancel=false,held=null}={})=>{
    const p={id:8,x,y},carry=held?[held]:[];
    await touch("touchStart",[...carry,p]);
    for(const f of [.28,.62,1])await touch("touchMove",[...carry,{...p,x:x+f*dx,y:y+f*dy}]);
    if(cancel)await touch("touchCancel");else if(!held)await touch("touchEnd");
  };
  const yawDelta=(a,b)=>Math.atan2(Math.sin((b-a)*Math.PI/180),Math.cos((b-a)*Math.PI/180))*180/Math.PI;
  const inside=q=>q.screen&&Math.abs(q.screen[0])<.95&&Math.abs(q.screen[1])<.95&&q.screen[2]<1&&q.screen[2]>-1;
  const tell=(k,v)=>console.error(k,JSON.stringify(v));
  const tests={},negativeFrame=process.env.M01_QA6_REJECT_FRAME==="1";
  for(const route of negativeFrame?["main"]:["main","siding"]){
    if(route==="siding"){
      await Promise.all([page.waitForEvent("domcontentloaded"),btn("leave").tap()]);
      await ready();
    }
    const start=await read();
    assert(start.arrow==="WARN"&&start.signalStatus==="hold"&&start.stick&&!start.board&&!start.driveReady);
    const b=await btn("joystick").boundingBox(),p=await point("joystick",6);
    const k=b.width*.36;await touch("touchStart",[p]);await touch("touchMove",[{...p,x:p.x+k*.629,y:p.y-k*.777}]);
    await until(q=>q.board&&q.stick&&!q.driveReady&&q.grounded,"walking brings boarding within reach");
    await touch("touchEnd");await tap("board");
    await until(q=>q.riding&&q.driveReady&&q.seatM<.0005,"ride after boards naturally");
    await tap("view");
    await until(q=>q.mode==="first"&&q.safe,"first person to witness sign");
    await drive("forward");
    const approach=await until(q=>q.m>15.15&&q.m<19.3&&q.choices&&q.v>.40&&q.arrow==="WARN","slow/choose on approach");
    await touch("touchEnd");await tap("view-reset");
    const approachAim=await until(q=>q.arrow==="WARN"&&inside(q)&&Math.abs(yawDelta(q.heading,q.yaw))<10,
      "warning plate projects into the forward driver view");
    if(route==="main"&&!negativeFrame)await capture("qa6-approach-warn");
    await drive("forward");
    const stop=await until(q=>q.m>19.10&&q.m<19.41&&q.choices&&q.v===0&&q.arrow==="WARN"&&q.signalStatus==="hold",
      "no arrow and no motion through unselected switch");
    await touch("touchEnd");await tap("view-reset");await until(inside,"stop sign actually visible");
    assert.deepEqual(await page.locator(".rail-choice button:visible").allTextContents(),["↑ 主线","← 支线"]);
    if(route==="main"&&!negativeFrame)await capture("qa6-stop-no-route");
    const desired=route==="main"?"STRAIGHT":"LEFT",other=route==="main"?"siding":"main";
    await tap(route);
    const selected=await until(q=>q.arrow===desired&&q.signalBranch===route&&q.signalStatus==="opened"&&q.v===0&&inside(q),
      "physical "+desired+" only after pointer settles");
    assert(selected.bearings&&Math.abs(selected.bearings[0])<5&&selected.bearings[1]<-12);
    assert(Math.abs(selected.lever-(route==="main"?-.49:.49))<.005);
    const intermediate=(await page.evaluate(()=>signalSamples)).filter(p=>p[0]==="travel"&&p[1]==="WARN"&&p[3]==="true"&&p[5].includes("0.00 m/s"));
    assert(intermediate.length>0,"actual animation retains warning at zero speed until settled");
    if(!negativeFrame)await capture("qa6-open-"+route);
    tell(route+" stopped",{m:stop.m,arrow:selected.arrow,bearings:selected.bearings,screen:selected.screen,travelFrames:intermediate.length});
    const go=await drive("forward");
    await until(q=>q.forwardHeld&&q.v>.76,"selected route gets real traction");
    await drag(520,163,-45,0,{held:go});
    const concurrent=await until(q=>q.forwardHeld&&q.v>.66&&Math.abs(yawDelta(selected.yaw,q.yaw))>16&&q.safe,"separate camera finger");
    const occupied=await until(q=>q.signalStatus==="locked"&&q.arrow===desired&&q.v>.18&&q.choices,"occupied locked signal holds actual arrow");
    await touch("touchEnd");
    if(negativeFrame){
      await tap("exit");
      const safeStop=await until(q=>q.stick&&q.grounded&&q.v===0&&q.signalStatus==="locked"&&q.m>20.05&&q.m<25.7,
        "safely stop and exit by physically locked junction");
      await tap("board");await until(q=>q.driveReady&&q.riding&&q.v===0,"reboard a parked cart");
      await tap("view-reset");
      await drag(500,170,88,0);
      const framed=await until(q=>q.choices&&q.signalStatus==="locked"&&inside(q)&&q.v===0,"physical locked plate in frame");
      await tap(other);
      const refused=await until(q=>q.signalStatus==="denied"&&q.arrow===desired&&q.signalBranch===route&&inside(q)&&q.v===0,
        "physical rejected sign remains its real route");
      assert.equal(refused.lever,selected.lever);
      assert(refused.text.includes("拒绝变轨"));
      await capture("qa6-rejected");
      tests[route]={selected,occupied,safeStop,framed,refused};
      break;
    }
    await tap(other);
    const denied=await until(q=>q.signalStatus==="denied"&&q.arrow===desired&&q.signalBranch===route&&Math.abs(q.lever-selected.lever)<.005,
      "refused request does not flip physical plate/lever");
    assert(denied.text.includes("拒绝变轨"));
    if(route==="main"){
      await tap("view-reset");
      const q=await read();if(inside(q))await capture("qa6-rejected");
    }
    await drive("forward");
    const passed=await until(q=>q.m>26&&q.m<30&&q.v>.70&&(route==="main"||q.bank<-2)
      &&q.safe&&q.signalBranch===route,"continuous traversal of confirmed route");
    await touch("touchEnd");await tap("exit");
    const egress=await until(q=>q.v===0&&q.stick&&!q.riding&&!q.driveReady&&q.grounded,"off-station stop restores on-foot controls");
    assert(Math.abs(yawDelta(passed.yaw,egress.yaw))<.20);
    tests[route]={start,approach,approachAim,stop,selected,actuationFrames:intermediate,concurrent,occupied,denied,passed,egress};
    tell(route,{stop:stop.m,arrow:selected.arrow,bearings:selected.bearings,screen:selected.screen,
      lever:selected.lever,denied:denied.m,passed:passed.m,egress:egress.m});
  }
  assert.equal(await page.evaluate(()=>localStorage.getItem("windstars.save.2")),"synthetic-do-not-touch-main-save");
  assert.deepEqual(errors,[]);assert.deepEqual(badRequests,[]);
  assert.equal(requests.filter(x=>x==="index.html").length,negativeFrame?1:2);
  const body=readFileSync(apk);
  const result={
    schema:"windstars.m01.rail-android-qa.v6",testedEntry:root,normalAnimationLoop:true,noQueryEntry:true,noDebugHook:true,
    APK:{package:"art.windstars.realm.railpreview2",label:"矿车试玩 2",versionCode:6,versionName:"0.4.0-m01-qa6",
      sizeBytes:body.length,sha256:hash(body),signerSHA256:signed.match(/certificate SHA-256 digest: ([a-f0-9]+)/i)?.[1],
      signed:true,zipalign16KiB:true,permissions:[],minSdk:26,targetSdk:35},
    browser:{version:browser.version(),payload:"exact signed APK",externalRequests:0,coldRootLoads:negativeFrame?1:2,assetSHA:names.sort().map(name=>({name,sha256:hash(asset(name))})),
      routes:tests,screenshots:shots,syntheticSaveUnchanged:true},
    android:"NOT RUN; no device attached",b25:"NOT MODIFIED",
    network:"not part of this package; future layout is outbound and inbound tracks with verified turntable",
  };
  assert.equal(result.APK.signerSHA256,"e6365abcb1734e60380b429b814d5390ace21dbc3a5fddc77d02bdc0893b3aea");
  const raw=JSON.stringify(result,null,2)+"\n";
  if(out)writeFileSync(out,raw,{flag:"wx"});
  console.log(raw);
}finally{await browser.close();}
