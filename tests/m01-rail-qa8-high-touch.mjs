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
assert(badging.includes("package: name='art.windstars.realm.railpreview2' versionCode='8' versionName='0.4.0-m01-qa8'"));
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
assert(asset("index.html").includes(Buffer.from("m01-copper-railpreview-qa8")));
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
    globalThis.mechanics=[];let previous="";
    const spin=()=>{
      const d=document.querySelector("#world")?.dataset;
      if(d?.networkPhase){
        const a=[d.networkPhase,d.networkLeg,d.networkTarget,d.networkBedPort,d.networkGatePorts,d.networkBed,d.networkBedGap,
          d.networkLift,d.networkLiftY,d.networkCar,d.carHeadingDeg,d.networkCircuits,
          document.querySelector("#rail-game output")?.textContent];
        const k=a.join("|");if(k!==previous)mechanics.push(a);previous=k;
        if(mechanics.length>7000)mechanics.shift();
      }
      requestAnimationFrame(spin);
    };
    requestAnimationFrame(spin);
  });
  await page.goto(root,{waitUntil:"domcontentloaded"});
  const ready=()=>page.waitForFunction(()=>document.body.dataset.ready==="1");
  const btn=(id)=>page.locator('[data-rail="'+id+'"]');
  const status=page.locator("#rail-game output");
  await ready();
  assert.equal(page.url(),root);
  const globals=await page.evaluate(()=>[typeof globalThis.debug,typeof globalThis.tick]);
  assert.deepEqual(globals,["undefined","undefined"]);
  assert((await status.textContent()).includes("试玩 QA 8"));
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
      lane:c.terminalLane,canRotate:c.terminalCanRotate==="true",turn:show("turntable"),
      phase:c.networkPhase,leg:c.networkLeg,target:c.networkTarget,arrived:c.networkArrived,
      plan:c.networkPlan,bed:num("networkBed"),hubPort:c.networkBedPort,hubLock:c.networkBedLock==="true",
      gate:c.networkGatePorts,gap:num("networkBedGap"),lift:c.networkLift,liftY:num("networkLiftY"),circuit:c.networkCircuits,
      forkArrow:c.networkForkArrow,forkStatus:c.networkForkStatus,signs:c.networkPortSigns,coupling:c.networkLiftAssembly?.split(",").map(Number),
      rail:c.networkEdge,loc:c.networkCar?.split(",").map(Number),mechanical:c.networkOnDevice==="true"};
  });
  const until=async(fn,description,limit=85000)=>{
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
  const tell=(key,v)=>console.error(key,JSON.stringify(v));
  const close=async()=>{if(await page.locator(".network-chart:visible").count())await tap("network-map");};
  async function destination(to){
    await tap("network-auto");await tap("auto-"+to);
  }
  const start=await read();
  assert(start.stick&&!start.driveReady&&start.leg==="outbound"&&start.phase==="road"&&start.gate==="west-in");
  const b=await btn("joystick").boundingBox(),p=await point("joystick",6);
  await touch("touchStart",[p]);const clamp=b.width*.36;
  await touch("touchMove",[{...p,x:p.x+clamp*.629,y:p.y-clamp*.777}]);
  await until(q=>q.board&&q.grounded&&q.stick,"walking to entry wagon");
  await touch("touchEnd");await tap("board");
  const seated=await until(q=>q.riding&&!q.stick&&q.driveReady&&q.seatM<.0005,"actual seated controls");
  const box=await Promise.all(["forward","backward","exit"].map(id=>btn(id).boundingBox()));
  assert(Math.abs((box[0].x+box[2].x+box[2].width)/2-320)<3);
  await destination("ridge");
  const first=await until(q=>q.target==="ridge"&&q.v>.70&&q.plan.startsWith("outbound,fanout,toLift,ridge"),"start route by destination");
  await tap("network-map");
  const mapCanvas=page.locator(".network-chart canvas");
  await page.waitForFunction(()=>+document.querySelector(".network-chart canvas").dataset.stationCount===4);
  const atlas=await mapCanvas.evaluate(c=>({stations:+c.dataset.stationCount,trace:+c.dataset.traceCount,
    marker:c.dataset.vehicleMap,viewport:[c.width,c.height]}));
  assert(atlas.trace>4&&atlas.marker);
  await capture("qa8-network-atlas");await close();
  await destination("arrival");
  const redirected=await until(q=>q.target==="arrival"&&q.plan==="outbound,return","live destination changes before the rotary hub");
  await drive("backward");
  const manual=await until(q=>q.target===""&&q.text.includes("已切回手动"),"real brake touch immediately takes control from auto");
  const stopped=await until(q=>q.v===0&&q.target===""&&q.m>3.15,"manual brake stops moving wagon");
  await touch("touchEnd");
  await tap("network-map");
  await page.waitForFunction(()=>document.querySelector(".network-chart canvas").dataset.traceCount==="0");
  const cancelledMap=await mapCanvas.evaluate(c=>({stations:+c.dataset.stationCount,trace:+c.dataset.traceCount,marker:c.dataset.vehicleMap}));
  assert(cancelledMap.stations===4&&cancelledMap.marker);
  await close();
  await destination("ridge");
  const atHub=await until(q=>q.phase==="rotaryBusy"&&q.leg==="outbound"&&q.v===0&&!q.hubLock&&q.gate==="","outbound held in real rotary device");
  tell("HUB ROTARY",atHub);
  await drive("backward");
  const rotaryTakeover=await until(q=>q.phase==="rotaryBusy"&&q.target===""&&q.v===0&&!q.hubLock,
    "manual takeover during a previously authorized rotation does not unlock or propel");
  await touch("touchEnd");await capture("qa8-network-rotating");
  const eastExit=await until(q=>q.leg==="fanout"&&q.hubLock&&q.hubPort==="east-loop"&&q.gate==="east-loop"&&q.gap<.025,
    "rotary aligns only eastern outgoing rail");
  assert(eastExit.v===0&&eastExit.target==="");
  await destination("ridge");
  const liftApproach=await until(q=>q.leg==="toLift"&&q.lift==="low"&&q.v>.12&&q.forkArrow==="STRAIGHT"&&
    q.signs.includes("lift-low:open"),"automatic graph chose the real lift branch");
  assert(liftApproach.coupling[0]>.01&&liftApproach.coupling[1]>.002&&liftApproach.coupling[2]<.0001);
  tell("LIFT APPROACH",liftApproach);
  await tap("view");await tap("view-reset");await capture("qa8-fork-high-straight");
  await tap("view");
  const rising=await until(q=>q.phase==="liftBusy"&&q.lift==="rising"&&q.v===0&&q.liftY>142.22&&q.signs.includes("lift-low:occupied")&&q.signs.includes("lift-high:busy"),
    "physical platform and held car ascend in glass view");
  assert(rising.coupling[0]>.01&&rising.coupling[1]>.002&&rising.coupling[2]<.0001);
  await tap("view-reset");await capture("qa8-network-lift");
  const high=await until(q=>q.leg==="ridge"&&q.lift==="high"&&q.liftY>=144.79&&q.loc[1]>144.79&&q.phase==="road"&&q.signs.includes("lift-high:open"),
    "lift aligns and opens to real upper track");
  assert(high.coupling[0]>.01&&high.coupling[1]>.002&&high.coupling[2]<.0001);
  const bank=await until(q=>q.leg==="ridge"&&Math.abs(q.bank)>11.25&&q.v>.62&&q.safe&&Math.abs(q.horizon)<1.65,
    "high curve has true 11+ degree bank with comfortable horizon");
  const ridge=await until(q=>q.leg==="ridge"&&q.arrived==="ridge"&&q.v===0&&q.phase==="station"&&q.lift==="low",
    "arrive high at selected observation station, empty lift restored low");
  tell("RIDGE ARRIVED",{rising,high,bank,ridge});
  await capture("qa8-network-ridge");
  await destination("arrival");
  const descent=await until(q=>q.leg==="ridge"&&q.grade<-10&&q.v>.8&&q.target==="arrival"&&q.safe,
    "continue along physical downhill rail to return destination");
  const incoming=await until(q=>q.leg==="ridge"&&q.phase==="rotaryBusy"&&q.circuit==="0,1"&&q.hubPort==="north-in",
    "high loop really closes through northern inbound rotary socket");
  const returnStart=await until(q=>q.leg==="return"&&q.gate==="west-return"&&q.hubPort==="west-return"&&q.gap<.025&&q.v>=0,
    "only aligned return port can depart");
  const end=await until(q=>q.leg==="return"&&q.arrived==="arrival"&&q.v===0&&q.loc[0]<2.3&&q.phase==="station",
    "continuous course to distinct named return station");
  await tap("exit");const exited=await until(q=>!q.riding&&q.stick&&q.grounded&&!q.driveReady,"safe exit returns to joystick");
  await capture("qa8-network-arrival");
  const f=await page.evaluate(()=>mechanics);
  const spinning=f.filter(x=>x[0]==="rotaryBusy"),vertical=f.filter(x=>x[0]==="liftBusy"&&x[7]==="rising");
  assert(spinning.length>10&&vertical.length>10);
  assert(spinning.every(x=>x[4]===""||x[3]===x[4]));
  const near=(a,b)=>Math.hypot(...a.split(",").map((x,i)=>+x-(+b.split(",")[i])));
  let maxLiftStep=0,maxRotorStep=0;
  for(let i=1;i<vertical.length;i++)maxLiftStep=Math.max(maxLiftStep,near(vertical[i-1][9],vertical[i][9]));
  for(let i=1;i<spinning.length;i++)if(spinning[i][1]===spinning[i-1][1])maxRotorStep=Math.max(maxRotorStep,near(spinning[i-1][9],spinning[i][9]));
  assert(maxLiftStep<.35&&maxRotorStep<.08,"continuous platform movement, no position snap");
  const maxSpeed=Math.max(...f.map(x=>Number(x[12]?.match(/([\d.]+) m\/s/)?.[1]??0)));
  assert(maxSpeed<=3.1);
  await Promise.all([page.waitForEvent("domcontentloaded"),btn("leave").tap()]);
  await ready();
  const baseline=await read();
  assert(baseline.leg==="outbound"&&baseline.phase==="road"&&baseline.v===0&&baseline.target===""&&
    baseline.hubPort==="west-in"&&baseline.gate==="west-in"&&baseline.lift==="low");
  assert.equal(await page.evaluate(()=>localStorage.getItem("windstars.save.2")),"synthetic-do-not-touch-main-save");
  assert.deepEqual(errors,[]);assert.deepEqual(badRequests,[]);
  const body=readFileSync(apk);
  const result={schema:"windstars.rail.qa8.high-network-touch.v1",entry:root,exactSignedAPK:true,sha256:hash(body),size:body.length,
    android:"NOT RUN",b25:"NOT MODIFIED",zeroExternalRequests:true,syntheticSaveUnchanged:true,
    actual:{start,seated,first,atlas,redirected,manual,stopped,cancelledMap,atHub,rotaryTakeover,eastExit,liftApproach,rising,high,bank,ridge,descent,incoming,returnStart,end,exited,baseline},
    measured:{maxSpeed,maxLiftStep,maxRotorStep,liftRenderSamples:vertical.length,rotaryRenderSamples:spinning.length},screenshots:shots};
  const raw=JSON.stringify(result,null,2)+"\n";if(out)writeFileSync(out,raw,{flag:"wx"});console.log(raw);
}finally{await browser.close();}
