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
assert(badging.includes("package: name='art.windstars.realm.railpreview2' versionCode='7' versionName='0.4.0-m01-qa7'"));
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
assert(asset("index.html").includes(Buffer.from("m01-copper-railpreview-qa7")));
for(const file of names.filter(n=>n.endsWith(".js")))
  assert(!/testBlocker|m01c-rider-v1|__m01c_sim|m01-transit-v1|windstars\.save\.2/.test(asset(file).toString()),file);

const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM||"/usr/bin/chromium",
  args:[...(process.env.WS_BROWSER_SANDBOX?[]:["--no-sandbox"]),"--use-angle=swiftshader","--enable-unsafe-swiftshader"]
});
const root="https://appassets.androidplatform.net/index.html", requests=[],badRequests=[],errors=[];
const mime={html:"text/html",js:"application/javascript",css:"text/css",wasm:"application/wasm",glb:"model/gltf-binary"};
try{
  const ctx=await browser.newContext({viewport:{width:640,height:304},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:"block"});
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
    // Observe the actual rendered DOM output. Never invoke a game/debug API.
    globalThis.railFrames=[];
    const sample=()=>{
      const c=document.querySelector("#world")?.dataset;
      if(c?.terminalStage){
        const t=[c.terminalStage,c.terminalCar,c.terminalDeckYawDeg,c.carHeadingDeg,c.terminalLock,
          c.terminalGapM,c.terminalAngularRate,c.terminalOnDeck];
        const p=railFrames[railFrames.length-1];
        if(!p||p.join("|")!==t.join("|"))railFrames.push(t);
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await page.goto(root,{waitUntil:"domcontentloaded"});
  const ready=()=>page.waitForFunction(()=>document.body.dataset.ready==="1");
  const btn=(id)=>page.locator('[data-rail="'+id+'"]');
  const status=page.locator("#rail-game output");
  await ready();
  assert.equal(page.url(),root);
  const globals=await page.evaluate(()=>[typeof globalThis.debug,typeof globalThis.tick]);
  assert.deepEqual(globals,["undefined","undefined"]);
  assert((await status.textContent()).includes("试玩 QA 7"));
  assert.equal(await page.title(),"矿车试玩 · 双轨折返线");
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
      stage:c.terminalStage,cpuYaw:num("terminalDeckYawDeg"),locked:c.terminalLock==="true",
      onDeck:c.terminalOnDeck==="true",yawRate:num("terminalAngularRate"),gap:num("terminalGapM"),
      shift:num("terminalCentreM"),car:c.terminalCar?.split(",").map(Number),
      lane:c.terminalLane,canRotate:c.terminalCanRotate==="true",turn:show("turntable")};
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
  const tap=async id=>{await btn(id).tap({force:["main","siding","turntable"].includes(id)});};
  const drive=async id=>{const p=await point(id,1);await touch("touchStart",[p]);return p;};
  const drag=async(x,y,dx,dy,{cancel=false,held=null}={})=>{
    const p={id:8,x,y},carry=held?[held]:[];
    await touch("touchStart",[...carry,p]);
    for(const f of [.28,.62,1])await touch("touchMove",[...carry,{...p,x:x+f*dx,y:y+f*dy}]);
    if(cancel)await touch("touchCancel");else if(!held)await touch("touchEnd");
  };
  const angle=(a,b)=>Math.atan2(Math.sin((b-a)*Math.PI/180),Math.cos((b-a)*Math.PI/180))*180/Math.PI;
  const tell=(k,q)=>console.error(k,JSON.stringify(q));
  const started=await read();
  assert(started.stage==="outbound"&&started.lane==="OUT"&&started.locked&&started.stick&&!started.board&&!started.driveReady);
  async function mount(){
    const b=await btn("joystick").boundingBox(),p=await point("joystick",6);
    assert(b.x>=16&&b.x<innerWidth/3); // uses the recorded browser viewport below
    await touch("touchStart",[p]);
    const r=b.width*.36;await touch("touchMove",[{...p,x:p.x+r*.629,y:p.y-r*.777}]);
    await until(q=>q.board&&q.stick&&q.grounded&&!q.driveReady,"analog touch walking approaches actual stationary car");
    await touch("touchEnd");await tap("board");
    return until(q=>q.driveReady&&q.riding&&q.seatM<.0005,"mounted through ordinary interaction");
  }
  const innerWidth=640;
  async function footer(labels,hasTurn){
    const ids=["forward","backward","exit"];
    assert.deepEqual(await page.locator("#rail-game footer button:visible").allTextContents(),labels);
    const b=await Promise.all(ids.map(id=>btn(id).boundingBox()));
    const p=await btn("view").boundingBox(),m=hasTurn?await btn("turntable").boundingBox():null;
    const lo=Math.min(...b.map(x=>x.x)),hi=Math.max(...b.map(x=>x.x+x.width));
    assert(Math.abs((lo+hi)/2-innerWidth/2)<=3.25,"driving row centered");
    assert(b.every(v=>v.y>=230&&v.y+v.height<=298&&v.width>=44&&v.height>=44));
    assert(b[0].x+b[0].width<=b[1].x&&b[1].x+b[1].width<=b[2].x);
    assert(p.x>innerWidth*.58&&p.y<58,"camera still upper right");
    if(m)assert(m.y+m.height<=b[0].y-3.1,"turntable prompt on its own row");
    return {b,lo,hi,view:p,prompt:m};
  }
  const boarded=await mount();
  const centeredControls=await footer(["前进","制动","下车"],false);
  const hold=await drive("forward");
  await until(q=>q.v>.82&&q.forwardHeld,"outbound propulsion");
  await drag(383,138,-65,0,{held:hold});
  const look=await until(q=>q.forwardHeld&&q.v>.8&&Math.abs(angle(boarded.yaw,q.yaw))>22,"camera drag does not cancel traction");
  await touch("touchEnd");await drive("backward");
  await until(q=>q.v===0&&q.text.includes("单向轨不倒车"),"opposite button only brakes");
  const brakes=await read();await new Promise(r=>setTimeout(r,420));const heldBrake=await read();
  assert.equal(heldBrake.m,brakes.m);assert(!heldBrake.back&&heldBrake.heading===brakes.heading);await touch("touchEnd");
  await tap("view-reset");await drive("forward");
  const outLane=await until(q=>q.m>17&&q.m<23&&q.v>1.3&&q.lane==="OUT","outbound lane actual world travel");
  const early=await until(q=>q.turn&&q.m>27.1&&q.v>.75&&!q.canRotate&&q.stage==="outbound","early turntable request not eligible");
  await touch("touchEnd");await tap("turntable");
  const earlyReject=await until(q=>q.text.includes("矿车先停稳在转盘中心")&&q.stage==="outbound"&&!q.canRotate,
    "early rotation refused");
  const withPrompt=await footer(["前进","制动","下车"],true);
  await drive("forward");
  const stop=await until(q=>q.stage==="centered"&&q.v===0&&q.canRotate&&q.onDeck&&Math.abs(q.shift)<.04&&q.locked,
    "cart fully enters then stops centered");
  await touch("touchEnd");await tap("view-reset");
  tell("CENTER",stop);await capture("qa7-arrival");
  await tap("turntable");
  const spin=await until(q=>q.stage==="rotating"&&!q.locked&&q.v===0&&Math.abs(angle(stop.cpuYaw,q.cpuYaw))>19,
    "player requests continuous physical rotation");
  const duringInput=await drive("forward");
  const spinThrottle=await until(q=>q.stage==="rotating"&&!q.forwardHeld&&q.v===0&&Math.abs(angle(stop.cpuYaw,q.cpuYaw))>34,
    "early traction gesture ignored while deck rotates");
  await touch("touchEnd");await tap("exit");
  const spinExit=await until(q=>q.riding&&!q.stick&&q.text.includes("转盘上不能下车")&&!q.locked,
    "no unsafe dismount on the unlocked deck");
  tell("SPIN",spinExit);
  await capture("qa7-turning");
  const aligned=await until(q=>q.stage==="return"&&q.onDeck&&q.locked&&q.v===0&&q.lane==="RETURN"&&q.gap<.025,
    "aligned and locked to return lane, no automatic departure");
  assert(Math.abs(angle(stop.cpuYaw,aligned.cpuYaw)+140)<.45);
  assert(Math.hypot(aligned.car[0]-stop.car[0],aligned.car[2]-stop.car[2])<.075);
  await tap("view-reset");await capture("qa7-aligned");
  const samples=await page.evaluate(()=>railFrames);
  const spinSamples=samples.filter(q=>q[0]==="rotating"||q[0]==="latching");
  assert(spinSamples.length>10);
  const parse=s=>s.split(",").map(Number),offset=p=>Math.hypot(p[0]-36,p[2]+2.6);
  const drift=Math.max(...spinSamples.map(q=>offset(parse(q[1]))));
  const tracking=Math.max(...spinSamples.map(q=>Math.abs(angle(+q[2],+q[3]))));
  for(let i=1;i<spinSamples.length;i++)
    assert(Math.hypot(...parse(spinSamples[i][1]).map((x,j)=>x-parse(spinSamples[i-1][1])[j]))<.032);
  assert(drift<.041&&tracking<.006&&spinSamples.every(q=>q[4]==="false"));
  assert(spinSamples.some(q=>q[0]==="latching"&&Math.abs(+q[6])<.015));
  await drive("forward");
  const depart=await until(q=>q.stage==="return"&&q.lane==="RETURN"&&q.locked&&q.v>.70&&q.m>7.08&&!q.onDeck,
    "drives over aligned socket without position reset");
  const backLane=await until(q=>q.m>15.5&&q.m<26&&q.v>1.5&&q.lane==="RETURN"&&q.locked&&q.safe,
    "return carriage follows its actual second track");
  assert(Math.abs(outLane.car[2]-backLane.car[2])>4.8);
  const end=await until(q=>q.stage==="return"&&q.v===0&&q.text.includes("归谷站 · 已到达"),"stops at the distinct return arrival");
  await touch("touchEnd");await tap("exit");
  const arrived=await until(q=>q.stick&&!q.driveReady&&!q.riding&&q.grounded,"stand safely at the arrival platform");
  tell("RETURN",{aligned,depart,backLane,end,arrived,drift,tracking,spinFrames:spinSamples.length});
  await capture("qa7-return");
  await Promise.all([page.waitForEvent("domcontentloaded"),btn("other-sample").tap()]);
  await ready();
  const legacy=await read();assert(legacy.text.includes("铜脉线")&&legacy.stick&&legacy.arrow==="WARN"&&!legacy.driveReady);
  await mount();const legacyControls=await footer(["前进","后退","下车"],false);
  await capture("qa7-junction-centered-controls");
  assert.deepEqual(await page.evaluate(()=>[localStorage.getItem("windstars.save.2"),sessionStorage.getItem("m01.test")]),
    ["synthetic-do-not-touch-main-save","synthetic-new-app-test"]);
  assert.deepEqual(errors,[]);assert.deepEqual(badRequests,[]);
  assert.equal(requests.filter(x=>x==="index.html").length,2);
  const body=readFileSync(apk);
  const result={
    schema:"windstars.m01.rail-android-qa.v7",testedEntry:root,normalAnimationLoop:true,noQueryEntry:true,noDebugHook:true,
    APK:{package:"art.windstars.realm.railpreview2",label:"矿车试玩 2",versionCode:7,versionName:"0.4.0-m01-qa7",
      sizeBytes:body.length,sha256:hash(body),signerSHA256:signed.match(/certificate SHA-256 digest: ([a-f0-9]+)/i)?.[1],
      signed:true,zipalign16KiB:true,permissions:[],minSdk:26,targetSdk:35},
    browser:{version:browser.version(),width:640,height:304,payload:"exact signed APK",externalRequests:0,coldRootLoads:2,
      assetSHA:names.sort().map(name=>({name,sha256:hash(asset(name))})),
      actualTouch:{started,boarded,look,brakes,heldBrake,outLane,early,earlyReject,stop,spin,spinThrottle,spinExit,aligned,depart,backLane,end,arrived,legacy},
      layout:{centeredControls,withPrompt,legacyControls},rotation:{drift,tracking,spinFrames:spinSamples.length,samples},
      screenshots:shots,syntheticSaveUnchanged:true},
    android:"NOT RUN; no device attached",b25:"NOT MODIFIED",automaticOperations:"not in this stage",lift:"not in this stage",
  };
  assert.equal(result.APK.signerSHA256,"e6365abcb1734e60380b429b814d5390ace21dbc3a5fddc77d02bdc0893b3aea");
  const raw=JSON.stringify(result,null,2)+"\n";
  if(out)writeFileSync(out,raw,{flag:"wx"});
  console.log(raw);
}finally{await browser.close();}
