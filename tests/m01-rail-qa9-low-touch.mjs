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
assert(badging.includes("package: name='art.windstars.realm.railpreview2' versionCode='9' versionName='0.4.0-m01-qa9'"));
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
assert(asset("index.html").includes(Buffer.from("m01-copper-railpreview-qa9")));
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
  await page.goto(root,{waitUntil:"domcontentloaded"});
  const ready=()=>page.waitForFunction(()=>document.body.dataset.ready==="1");
  const btn=(id)=>page.locator('[data-rail="'+id+'"]');
  const status=page.locator("#rail-game output");
  await ready();
  assert.equal(page.url(),root);
  const globals=await page.evaluate(()=>[typeof globalThis.debug,typeof globalThis.tick]);
  assert.deepEqual(globals,["undefined","undefined"]);
  assert((await status.textContent()).includes("试玩 QA 9"));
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
      phase:c.networkPhase,leg:c.networkLeg,target:c.networkTarget,arrived:c.networkArrived,
      port:c.networkBedPort,locked:c.networkBedLock==="true",gatePorts:c.networkGatePorts,
      onDevice:c.networkOnDevice==="true",edge:c.networkEdge,bed:num("networkBed"),ord:num("networkOrdinal"),
      turn:num("networkTurn"),held:c.networkBedHeld==="true",role:c.networkPortRole,
      forkArrow:c.networkForkArrow,forkStatus:c.networkForkStatus,signs:c.networkPortSigns,
      position:c.networkCar?.split(",").map(Number),circuits:c.networkCircuits,
      options:[...document.querySelectorAll('[data-rail^="net-"]')].filter(b=>!b.hidden).map(b=>b.dataset.rail)};
  });
  const until=async(fn,description,limit=70000)=>{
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
  assert.equal(started.backwardLabel,"后退");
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
  const atHub=await move(q=>q.phase==="rotaryReady"&&q.v===0&&q.port==="west-in","west hub stopped",90000);
  if(process.env.M01_QA9_CLOSURE_ONLY){
    await tap("net-return");
    await until(q=>q.phase==="rotaryDocked"&&q.port==="west-return"&&q.gatePorts==="west-return","real fourth socket for direct western return");
    const arrival=await move(q=>q.arrived==="arrival"&&q.v===0&&q.phase==="station","distinct lower return station");
    await tap("net-closure");
    const curve=await move(q=>q.leg==="closure"&&q.edge==="west.closure.turn.a"&&q.v>.7&&q.bank>8,"physical west loop repeats on short route");
    await tap("view-reset");await capture("qa9-direct-closure-bank");
    const home=await move(q=>q.leg==="closure"&&q.arrived==="home"&&q.signed===0&&q.phase==="station",
      "physical final stop on the original departure marker",90000);
    const error=Math.hypot(...home.position.map((x,i)=>x-started.position[i]));
    assert(error<.001);
    await capture("qa9-direct-original-station");
    await tap("exit");
    const foot=await until(q=>q.grounded&&q.stick&&!q.riding,"departure footing still usable");
    assert.deepEqual(errors,[]);assert.deepEqual(badRequests,[]);
    const data={schema:"windstars.m01.qa9.direct-west-closure-touch.v1",apkSha256:hash(readFileSync(apk)),
      nativeAndroid:"NOT RUN",start:started.position,finish:home.position,error,arrival,curve,foot,screenshots:shots};
    const raw=JSON.stringify(data,null,2)+"\n";if(out)writeFileSync(out,raw,{flag:"wx"});console.log(raw);
  }else{

  assert(atHub.options.includes("net-turn-right")&&atHub.options.includes("net-turn-left"));
  await tap("view");await tap("view-reset");await capture("qa9-west-wait");
  const turns=[];
  const angle=(a,b)=>Math.atan2(Math.sin((b-a)*Math.PI/180),Math.cos((b-a)*Math.PI/180))*180/Math.PI;
  let prev=atHub;
  for(const [button,port,sign] of [["right","east-loop",1],["right","north-in",1],["left","east-loop",-1]]){
    await tap("net-turn-"+button);
    const moving=await until(q=>q.phase==="rotaryBusy"&&!q.locked&&q.v===0&&q.gatePorts==="","all sockets shut while occupied rotor turns");
    assert(!moving.options.includes("net-turn-left")&&!moving.options.includes("net-turn-right"));
    const done=await until(q=>q.phase==="rotaryDocked"&&q.port===port&&q.locked&&q.held&&q.v===0,"continued signed physical rotation");
    assert(angle(prev.bed,done.bed)*sign>12&&done.turn===sign);
    assert(Math.hypot(...done.position.map((v,i)=>v-prev.position[i]))<.07);
    await tap("view-reset");
    if(port==="north-in"){
      assert(done.role==="in"&&done.gatePorts===""&&done.signs.includes("north-in:inbound"));
      await drive("forward");
      const held=await until(q=>q.text.includes("仅进场")&&q.phase==="rotaryDocked"&&q.v===0,"wrong way gate denies traction");
      await touch("touchEnd");assert.deepEqual(held.position,done.position);
      await capture("qa9-north-no-depart");
    }else{
      assert(done.gatePorts==="east-loop"&&done.signs.includes("east-loop:open"));
      if(turns.length===0)await capture("qa9-east-aligned");
    }
    turns.push({moving,done});prev=done;
  }
  const east=turns.at(-1).done;
  assert.deepEqual(turns.map(x=>x.done.ord),[1,2,1]);
  await tap("view");await tap("view-reset");
  const movingOut=await move(q=>q.phase==="road"&&q.leg==="fanout"&&q.m>4.65&&q.m<5.53&&q.v>.85,
    "moving across platform cannot aim rotary again");
  assert(!movingOut.options.includes("net-turn-right"));
  await drive("backward");
  const partlyOutside=await until(q=>q.phase==="road"&&q.v===0&&q.m>4.64&&q.m<8.36,
    "stopped partly over the rail/platform seam");
  assert(partlyOutside.signed===0&&!partlyOutside.back);
  await until(q=>q.signed===0&&!q.back&&q.text.includes("不能倒车"),"reverse dwell ends with a visible mechanical-zone denial");
  await new Promise(r=>setTimeout(r,430));const seam=await read();
  assert(seam.signed===0&&!seam.back&&Math.abs(seam.m-partlyOutside.m)<.013);
  await touch("touchEnd");assert(!partlyOutside.options.includes("net-turn-left"));
  const fork=await move(q=>q.phase==="forkReady"&&q.v===0&&q.leg==="fanout","station stopped for low route");
  assert.deepEqual(fork.options.sort(),["net-bypass","net-toLift"]);
  await tap("view");await tap("view-reset");
  assert(fork.forkArrow==="WARN"&&fork.forkStatus==="hold");
  await capture("qa9-fork-wait");
  await tap("net-bypass");
  const selected=await until(q=>q.phase==="road"&&q.leg==="bypass"&&q.target===""&&q.forkArrow==="RIGHT"&&q.forkStatus==="opened",
    "actual fork pointer settled to right-hand low route");
  await capture("qa9-fork-low-right");
  await tap("view");
  const banking=await move(q=>q.leg==="bypass"&&q.edge==="ring.low.right"&&q.v>.3&&Math.abs(q.bank)>11&&q.seatM<.0005,
    "low loop visible bank");
  await capture("qa9-low-bank");
  const forwardAtPhoto=await move(q=>q.leg==="bypass"&&q.m>38.4&&q.m<39.05&&q.signed>2.4,
    "move toward photographed shared rail");
  const backward=await drive("backward");
  const progressive=await until(q=>q.signed>0&&q.signed<forwardAtPhoto.signed&&q.driver==="REVERSAL_BRAKE",
    "real opposite button first brakes while still moving forward");
  const deadStop=await until(q=>q.signed===0&&q.driver==="DWELL","real zero-speed reversal dwell");
  const reversed=await until(q=>q.signed<-.32&&q.back&&q.edge==="ring.common.rejoin","sealed render moving backward on shared rail");
  assert(Math.abs(angle(reversed.heading,deadStop.heading))<8,"vehicle never flips end-for-end when reversing");
  await touch("touchEnd");
  note("measured live brake/dwell/reverse",{progressive:progressive.signed,stopped:deadStop.signed,back:reversed.signed,m:reversed.m});
  let rest=await until(q=>q.signed===0,"coast to rest after reverse");
  // The 97-way geometry test independently samples the exact 41.100m
  // pose. Hands-on touch parks nearby without writing position into the
  // production page. Explicit opposite braking avoids the coast lag.
  for(let i=0;i<10&&Math.abs(rest.m-41.10)>.115;i++){
    const d=41.10-rest.m,sign=d>0?1:-1;
    const near=await (async()=>{
      await drive(sign>0?"forward":"backward");
      const sample=await until(q=>q.signed*sign>=.15&&
        sign*(q.m-rest.m)>=Math.max(.012,Math.min(.10,Math.abs(d)-.14)),"touch coarse approach to the production camera witness");
      await touch("touchEnd");
      return sample;
    })();
    await drive(sign>0?"backward":"forward");
    rest=await until(q=>q.signed===0,"real opposite touch brakes at photo");
    await touch("touchEnd");
    note("photo position correction",{from:near.m,stopped:rest.m,edge:rest.edge});
  }
  assert(Math.abs(rest.m-41.10)<=.13&&rest.edge==="ring.common.rejoin",
    "stop by the QA8 location in actual production visuals: "+JSON.stringify({m:rest.m,edge:rest.edge,position:rest.position}));
  await tap("view-reset");await drag(390,160,-166,-29);await capture("qa9-shared-rejoin-stop");
  await drive("backward");
  const boundary=await until(q=>q.signed===0&&q.back&&q.backing>0&&Math.abs(q.m-q.backing)<.038,
    "guard stops backing before re-entering a branch from shared return");
  assert(boundary.edge==="ring.common.rejoin");
  await new Promise(r=>setTimeout(r,375));const heldBoundary=await read();
  assert(heldBoundary.signed===0&&Math.abs(heldBoundary.m-boundary.m)<.015);
  await touch("touchEnd");
  await capture("qa9-protected-reverse-limit");
  const north=await move(q=>q.leg==="bypass"&&q.phase==="rotaryReady"&&q.port==="north-in"&&q.v===0&&q.circuits==="1,0",
    "low loop returned on north inlet",100000);
  assert(north.options.includes("net-return")&&north.options.includes("net-turn-left"));
  assert(!north.gatePorts.split(",").includes("west-return"),"wrong exit stays physically gated before rotation");
  await capture("qa9-low-north-hub");
  await tap("net-return");
  const west=await until(q=>q.phase==="rotaryDocked"&&q.leg==="return"&&q.port==="west-return"&&q.locked&&q.v===0,
    "fourth port aligns to return lane");
  assert(west.options.includes("net-turn-right")&&west.signs.includes("west-return:open"));
  await capture("qa9-low-return-aligned");
  const arrived=await move(q=>q.arrived==="arrival"&&q.phase==="station"&&q.v===0&&q.leg==="return"&&q.text.includes("归谷站"),
    "reach real arrival stop",75000);
  assert(arrived.options.includes("net-closure"));await tap("net-closure");
  const underway=await move(q=>q.leg==="closure"&&q.edge==="west.closure.turn.a"&&q.signed>.75&&q.bank>8,
    "actual west crossover loop and bank");
  await tap("view-reset");await capture("qa9-west-closure-curve");
  const home=await move(q=>q.leg==="closure"&&q.arrived==="home"&&q.signed===0&&q.phase==="station",
    "closed route returns to the physical departure berth",95000);
  const homeError=Math.hypot(...home.position.map((x,i)=>x-started.position[i]));
  assert(homeError<.001,"same physical departure stop");
  await capture("qa9-same-departure-station");
  await tap("exit");
  const exited=await until(q=>q.stick&&q.grounded&&!q.riding&&!q.driveReady,"safe offboard at actual original departure station");
  await capture("qa9-low-arrival-exit");
  assert.deepEqual(errors,[]);assert.deepEqual(badRequests,[]);
  assert.equal(requests.filter(x=>x==="index.html").length,1);
  assert.equal(await page.evaluate(()=>localStorage.getItem("windstars.save.2")),"synthetic-do-not-touch-main-save");
  const evidence={schema:"windstars.m01.rail-low-loop-touch.v1",entry:root,apkSha256:hash(readFileSync(apk)),
    chromium:browser.version(),android:"NOT RUN",externalRequests:0,androidPermissionCount:0,signerSHA256:signed.match(/certificate SHA-256 digest: ([a-f0-9]+)/i)?.[1],
    checkpoints:{started,aboard,atHub,east,turns,movingOut,partlyOutside,seam,fork,selected,banking,forwardAtPhoto,progressive,deadStop,reversed,
      photoStop:rest,boundary,heldBoundary,north,west,arrived,underway,home,exited},homeError,screenshots:shots};
  const raw=JSON.stringify(evidence,null,2)+"\n";
  if(out)writeFileSync(out,raw,{flag:"wx"});
  console.log(raw);
  }
}finally{await browser.close();}
