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
const kind=process.env.M01_RAIL_REENTRY_MODE??"auto";
assert(["baseline","auto","manual"].includes(kind));
const code=kind==="baseline"?9:10;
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
assert(badging.includes("package: name='art.windstars.realm.railpreview2' versionCode='"+code+"' versionName='0.4.0-m01-qa"+code+"'"));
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
assert(asset("index.html").includes(Buffer.from("m01-copper-railpreview-qa"+code)));
for(const file of names.filter(n=>n.endsWith(".js")))
  assert(!/testBlocker|m01c-rider-v1|__m01c_sim|m01-transit-v1|windstars\.save\.2/.test(asset(file).toString()),file);

const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM||"/usr/bin/chromium",
  args:[...(process.env.WS_BROWSER_SANDBOX?[]:["--no-sandbox"]),"--use-angle=swiftshader","--enable-unsafe-swiftshader"]
});
const root="https://appassets.androidplatform.net/index.html", requests=[],badRequests=[],errors=[];
const mime={html:"text/html",js:"application/javascript",css:"text/css",wasm:"application/wasm",glb:"model/gltf-binary"};
try{
  const ctx=await browser.newContext({viewport:{width:536,height:271},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:"block"});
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
  assert((await status.textContent()).includes("试玩 QA "+code));
  assert.match(await page.title(),/矿车试玩/);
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
      bearings:c.signalApproachBearingsDeg?.split(",").map(Number),
      signed:num("networkDriveSignedMps"),backing:num("networkBackingLimit"),driver:c.networkDriveStage,
      backwardLabel:document.querySelector('[data-rail="backward"]')?.textContent,
      callPort:c.networkCallPort,onDevice:c.networkOnDevice==="true",phase:c.networkPhase,leg:c.networkLeg,target:c.networkTarget,arrived:c.networkArrived,
      port:c.networkBedPort,locked:c.networkBedLock==="true",gatePorts:c.networkGatePorts,
      edge:c.networkEdge,bed:num("networkBed"),ord:num("networkOrdinal"),
      turn:num("networkTurn"),held:c.networkBedHeld==="true",role:c.networkPortRole,
      forkArrow:c.networkForkArrow,forkStatus:c.networkForkStatus,signs:c.networkPortSigns,
      position:c.networkCar?.split(",").map(Number),circuits:c.networkCircuits,
      options:[...document.querySelectorAll('[data-rail^="net-"]')].filter(b=>!b.hidden).map(b=>b.dataset.rail)};
  });
  const until=async(fn,description,limit=170000)=>{
    const end=Date.now()+limit;
    do{const q=await read();if(fn(q))return q;await new Promise(r=>setTimeout(r,32));}while(Date.now()<end);
    throw Error(description+": "+JSON.stringify(await read()));
  };
  const point=async(id,key)=>{
    const b=await btn(id).boundingBox();assert(b,id);
    return {id:key,x:b.x+b.width/2,y:b.y+b.height/2};
  };
  const touch=(type,list=[])=>s.send("Input.dispatchTouchEvent",{type,touchPoints:list});
  const tap=async id=>{await btn(id).tap({force:["main","siding","turntable"].includes(id)});};
  const drive=async id=>{const p=await point(id,1);await touch("touchStart",[p]);return p;};
  const drag=async(x,y,dx,dy,{cancel=false,held=null}={})=>{
    const p={id:8,x,y},carry=held?[held]:[];
    await touch("touchStart",[...carry,p]);
    for(const f of [.28,.62,1])await touch("touchMove",[...carry,{...p,x:x+f*dx,y:y+f*dy}]);
    if(cancel)await touch("touchCancel");else if(!held)await touch("touchEnd");
  };
  function note(stage,q){console.error(stage, JSON.stringify(q));}
  const started=await read();
  assert(started.phase==="road"&&started.leg==="outbound"&&started.stick&&!started.driveReady);

  const b=await btn("joystick").boundingBox(),finger=await point("joystick",6);
  await touch("touchStart",[finger]);
  await touch("touchMove",[{...finger,x:finger.x+b.width*.36*.629,y:finger.y-b.width*.36*.777}]);
  await until(q=>q.board&&q.stick&&q.grounded,"reach real wagon via joystick");
  await touch("touchEnd");await tap("board");
  const aboard=await until(q=>q.riding&&q.driveReady&&q.seatM<.0005,"ordinary boarding");
  const move=async(fn,desc,limit)=>{
    await drive("forward");const q=await until(fn,desc,limit);
    await touch("touchEnd");note(desc,q);return q;
  };
  const select=async id=>{await tap("network-auto");await tap("auto-"+id);};
  // Depart through and leave the table in west-return alignment using
  // actual production controls, not a test hook or a synthetic initial pose.
  await select("arrival");
  const arrival=await until(q=>q.arrived==="arrival"&&q.phase==="station"&&q.port==="west-return"&&q.v===0,
    "real first trip leaves empty turntable on west return");
  await tap("net-closure");
  const home=await move(q=>q.leg==="closure"&&q.arrived==="home"&&q.v===0,"physical return to the same starting station",170000);
  assert.deepEqual(home.position,started.position);
  await tap("net-outbound");
  let result;
  if(kind==="baseline"){
    await select("ridge");
    const stuck=await until(q=>q.leg==="outbound"&&q.m>37&&q.m<41&&q.v===0&&q.target==="ridge"&&q.port==="west-return",
      "reproduce reported QA9 stalled seated approach");
    assert(stuck.gatePorts==="west-return"&&!stuck.options.length);
    await new Promise(r=>setTimeout(r,3500));const later=await read();
    assert.deepEqual(stuck.position,later.position);assert.equal(later.target,"ridge");
    await capture("qa9-stuck-real-apk");
    result={stuck,later};
  }else{
    let waiting=null;
    if(kind==="manual"){
      waiting=await move(q=>q.leg==="outbound"&&q.m>37&&q.v===0&&q.port==="west-return"&&q.options.includes("net-call-hub"),
        "stand outside, manual call appears after a complete stop");
      await tap("view");await tap("view-reset");await capture("qa10-approach-call-offered");
      await tap("net-call-hub");
    }else await select("ridge");
    const spin=await until(q=>q.phase==="rotaryCall"&&q.callPort==="west-in"&&q.v===0&&!q.held&&!q.onDevice&&q.gatePorts==="",
      "empty table moves only after the wagon is safely outside");
    const observations=[];
    const aligned=await until(q=>{
      if(q.phase==="rotaryCall"){observations.push(q);return false;}
      return q.leg==="outbound"&&q.locked&&q.port==="west-in"&&q.gatePorts==="west-in"&&!q.held;
    },"true western inbound port is the sole gate opened after alignment");
    assert(observations.length>5);
    assert(observations.every(q=>q.callPort==="west-in"&&q.v===0&&!q.onDevice&&!q.held&&q.gatePorts===""&&!q.options.includes("net-call-hub")));
    assert(observations.some(q=>Math.abs(q.bed-spin.bed)>3));
    assert(observations.every(q=>Math.hypot(...q.position.map((p,i)=>p-spin.position[i]))<.001));
    assert(!aligned.options.includes("net-call-hub"));
    if(kind==="manual"){
      assert(waiting&&Math.hypot(...waiting.position.map((p,i)=>p-spin.position[i]))<.001);
      await capture("qa10-call-safe-locked");
      const entered=await move(q=>q.phase==="rotaryReady"&&q.onDevice&&q.v===0&&q.port==="west-in",
        "board only after positive matching entry alignment");
      assert(!entered.options.includes("net-call-hub")&&entered.options.includes("net-turn-left")&&entered.options.includes("net-turn-right"));
      await tap("net-turn-right");
      const loaded=await until(q=>q.phase==="rotaryBusy"&&q.onDevice&&q.held&&q.gatePorts==="","existing loaded arrows still work");
      result={waiting,spin,observations,aligned,entered,loaded};
    }else{
      assert(spin.target==="ridge"&&aligned.target==="ridge");
      const entered=await until(q=>q.leg==="outbound"&&q.phase==="rotaryBusy"&&q.onDevice&&q.held&&q.target==="ridge",
        "automatic trip continues, boards, and selects a real exit without a tap");
      const upper=await until(q=>q.leg==="ridge"&&q.arrived==="ridge"&&q.v===0,
        "original failing destination reached automatically after the same real re-entry",190000);
      await capture("qa10-auto-real-destination");
      result={spin,observations,aligned,entered,upper};
    }
  }
  assert.deepEqual(errors,[]);assert.deepEqual(badRequests,[]);
  assert.equal(await page.evaluate(()=>localStorage.getItem("windstars.save.2")),"synthetic-do-not-touch-main-save");
  const evidence={schema:"windstars.m01.qa10.exact-rotary-reentry-touch.v1",mode:kind,entry:root,apkSha256:hash(readFileSync(apk)),
      android:"NOT RUN",chromium:browser.version(),started,aboard,arrival,home,result,screenshots:shots};
  const raw=JSON.stringify(evidence,null,2)+"\n";
  if(out)writeFileSync(out,raw,{flag:"wx"});
  console.log(raw);
}finally{await browser.close();}
