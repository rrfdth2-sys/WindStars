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
assert(badging.includes("package: name='art.windstars.realm.railpreview2' versionCode='5' versionName='0.4.0-m01-qa5'"));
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
assert(asset("index.html").includes(Buffer.from("m01-copper-railpreview-qa5")));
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
  if(process.env.M01_RAIL_QA_PHASE==="lamp"){
  await page.addInitScript(()=>{
    const p=WebGL2RenderingContext.prototype,names=new WeakMap();globalThis.qaLamp={};
    const get=p.getUniformLocation;
    p.getUniformLocation=function(program,name){
      const l=get.call(this,program,name);
      if(l&&/^spotLights\[0\]\./.test(name))names.set(l,name);
      return l;
    };
    for(const id of ["uniform1f","uniform3f","uniform1fv","uniform3fv"]){
      const fn=p[id];
      p[id]=function(loc,...v){
        const n=names.get(loc);
        if(n)qaLamp[n]=v.flatMap(x=>ArrayBuffer.isView(x)?Array.from(x):[x]);
        return fn.call(this,loc,...v);
      };
    }
  });
  }
  await page.goto(root,{waitUntil:"domcontentloaded"});
  const ready=()=>page.waitForFunction(()=>document.body.dataset.ready==="1");
  const btn=(id)=>page.locator('[data-rail="'+id+'"]');
  const status=page.locator("#rail-game output");
  await ready();
  assert.equal(page.url(),root);
  const globals=await page.evaluate(()=>[typeof globalThis.debug,typeof globalThis.tick]);
  assert.deepEqual(globals,["undefined","undefined"]);
  assert((await status.textContent()).includes("试玩 QA 5"));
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
      grounded:c.actorGrounded==="true",gaze:c.cameraDirection?.split(",").map(Number)};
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
  if(process.env.M01_RAIL_QA_PHASE==="lamp"){
  const lamp=async()=>await page.evaluate(()=>({...qaLamp}));
  const a=await lamp();
  assert.equal(a["spotLights[0].distance"][0],11.5);
  assert(a["spotLights[0].color"][0]>a["spotLights[0].color"][2]);
  assert(Math.abs(Math.acos(a["spotLights[0].coneCos"][0])-.43)<1e-5);
  await drag(190,174,350,0);
  await until(q=>q.yaw>120,"orbit after checking light");
  const b=await lamp();
  const dir=x=>x["spotLights[0].direction"];
  assert(dir(a)&&dir(b)&&Math.hypot(...dir(a).map((v,i)=>v-dir(b)[i]))>1.4);
  assert.deepEqual(a["spotLights[0].color"],b["spotLights[0].color"]);
  console.log(JSON.stringify({schema:"windstars.m01.rail.qa5.light-uniforms",apkSHA256:hash(readFileSync(apk)),viewSpaceLightFirst:a,viewSpaceLightReversedCamera:b,noShadowPassDeclared:true}));
    process.exitCode=0;
  }else{
  const angle=(a,b)=>Math.atan2(Math.sin((b-a)*Math.PI/180),Math.cos((b-a)*Math.PI/180))*180/Math.PI;
  const actualYaw=q=>Math.atan2(q.gaze[2],q.gaze[0])*180/Math.PI;
  async function nudge(dx,dz,extent=1){
    const q=await read(),c=await point("joystick",6),b=await btn("joystick").boundingBox();
    const lng=Math.hypot(q.gaze[0],q.gaze[2]),fx=q.gaze[0]/lng,fz=q.gaze[2]/lng;
    const x=(-fz*dx+fx*dz)*extent*b.width*.355,z=(fx*dx+fz*dz)*extent*b.width*.355;
    await touch("touchStart",[c]);
    const hold={...c,x:c.x+x,y:c.y-z};
    await touch("touchMove",[hold]);return hold;
  }
  const log=x=>console.error("CHECK",JSON.stringify(x));
  const start=await read();log({start});
  assert(start.mode==="third"&&start.stick&&!start.driveReady&&!start.board&&start.grounded);
  const phase=process.env.M01_RAIL_QA_PHASE??"full";
  assert(["full","branch"].includes(phase));
  let movement={};
  if(phase==="branch"){
    await nudge(1,0);
    await until(q=>q.board&&q.stick,"approach standing cart");
    await touch("touchEnd");await tap("board");
    await until(q=>q.riding&&q.driveReady,"board to test siding");
  }else{
  await capture("qa5-walk");
  const sameCamera=(a,b,d)=>Math.abs(angle(actualYaw(a),actualYaw(b)))<d;
  await drag(565,180,-67,0);
  const leftThird=await until(q=>angle(actualYaw(start),actualYaw(q))<-25,"left drag turns actual third person left");
  await drag(565,180,67,0);
  const rightThird=await until(q=>angle(actualYaw(leftThird),actualYaw(q))>25,"right drag turns actual third person right");
  await tap("view");log({tapView:await read()});
  const first=await until(q=>q.mode==="first"&&q.safe&&!q.own,"walking first-person");
  assert(sameCamera(rightThird,first,.15));
  await drag(565,180,-67,0);
  const leftFirst=await until(q=>angle(actualYaw(first),actualYaw(q))<-25,"left drag turns actual first person left");
  await drag(565,180,67,0);
  const rightFirst=await until(q=>angle(actualYaw(leftFirst),actualYaw(q))>25,"right drag turns actual first person right");
  assert(Math.abs(angle(actualYaw(start),actualYaw(leftThird))-angle(actualYaw(first),actualYaw(leftFirst)))<.2);
  await tap("view");const third=await until(q=>q.mode==="third"&&q.safe,"back to third");
  assert(sameCamera(rightFirst,third,.15));
  await tap("view-reset");

  // Dead zone, soft diagonal, cancellation and idle have distinct effects.
  await nudge(1,0,.067);
  await new Promise(r=>setTimeout(r,400));
  const dead=await read();assert(dead.walk===0&&Math.abs(dead.foot[0]-start.foot[0])<.002);
  await touch("touchEnd");
  await nudge(.80,.60,.49);
  const diagonal=await until(q=>q.grounded&&q.walk>.36&&q.walk<1.30&&q.foot[0]-start.foot[0]>.15&&q.foot[2]-start.foot[2]>.10,
    "partial diagonal moves two axes without snapping camera");
  assert(sameCamera(start,diagonal,.15));await touch("touchCancel");
  const cancelled=await until(q=>q.walk===0,"walk cancellation");
  await new Promise(r=>setTimeout(r,350));
  const still=await read();assert(Math.hypot(still.foot[0]-cancelled.foot[0],still.foot[2]-cancelled.foot[2])<.018);

  const delta=[3-still.foot[0],2.02-still.foot[2]],scale=Math.hypot(...delta);
  await nudge(delta[0]/scale,delta[1]/scale);
  const near=await until(q=>q.board&&q.stick&&!q.driveReady&&q.walk>1.35,"full-speed walk opens nearby board only");
  await touch("touchEnd");await tap("board");
  const boarded=await until(q=>q.riding&&q.driveReady&&!q.stick&&!q.board&&q.v===0,"seated toggles controls");
  assert(sameCamera(near,boarded,.16));
  assert.deepEqual(await page.locator("#rail-game footer button:visible").allTextContents(),["前进","后退","下车"]);
  await capture("qa5-rear");await drag(190,174,350,0);
  const facingFront=await until(q=>Math.abs(angle(actualYaw(boarded),actualYaw(q)))>165&&q.safe,"orbit sees fixed physical nose");
  await capture("qa5-front");await tap("view-reset");
  log({leftThird,rightThird,leftFirst,rightFirst,diagonal,cancelled,near,boarded,facingFront});
  const hold=await drive("forward");
  await until(q=>q.v>.7&&q.forwardHeld,"traction");
  await drag(565,180,97,19,{held:hold});
  const moving=await until(q=>q.forwardHeld&&q.v>1.22,"two fingers traction + actual look");
  await touch("touchEnd");
  const glide=await until(q=>q.v>.70&&!q.forwardHeld&&q.text.endsWith("滑行"),"release rolls");
  await tap("view");log({tapView:await read()});
  const firstMoving=await until(q=>q.mode==="first"&&q.safe&&!q.own&&q.v>.5,"switch moving first-person");
  assert(sameCamera(glide,firstMoving,.18));
  await drive("backward");
  const braking=await until(q=>q.v>.22&&!q.back&&q.text.includes("反向制动"),"opposite input builds brake, not reverse");
  const pause=await until(q=>q.v===0&&q.text.includes("停稳 · 准备换向"),"real dwell before reverse");
  const reversed=await until(q=>q.back&&q.v>.43&&q.m<pause.m-.06,"travel reverses on same chassis basis");
  assert(sameCamera(firstMoving,reversed,.18));
  assert(Math.abs(angle(braking.heading,reversed.heading))<20);
  await touch("touchCancel");
  const cancelledDrive=await until(q=>q.back&&q.text.endsWith("滑行"),"drive touch cancel releases throttle");
  await tap("exit");
  const egress=await until(q=>!q.riding&&q.stick&&!q.driveReady&&q.v===0&&q.grounded,"off-station safe dismount restores joystick");
  assert(sameCamera(reversed,egress,.18)&&Math.abs(egress.m-3)>.10&&egress.board);
  log({moving,glide,firstMoving,braking,pause,reversed,cancelledDrive,egress});
  await tap("board");await until(q=>q.riding&&q.driveReady&&q.v===0,"reboard off station");
  await tap("view");await tap("view-reset");
  movement={leftThird,rightThird,first,leftFirst,rightFirst,third,dead,diagonal,cancelled,still,near,boarded,
    facingFront,moving,glide,firstMoving,braking,pause,reversed,cancelledDrive,egress};
  }
  await drive("forward");
  const rightBank=await until(q=>q.bank>7.15&&q.v>.8&&q.safe&&q.seatM<.0005,"right bank unaffected");
  assert(Math.abs(rightBank.horizon)<1.2);
  const stopped=await until(q=>q.choices&&q.v===0&&q.m>19.10&&q.m<19.41&&q.text.includes("已在道岔前停稳"),"choice required");
  await touch("touchEnd");await tap("siding");
  await until(q=>q.text.includes("支线 · 采掘站"),"take siding");await drive("forward");
  await until(q=>q.choices&&q.text.includes("道岔占用"),"switch occupied");await touch("touchEnd");
  await tap("main");
  const lock=await until(q=>q.text.includes("拒绝变轨")&&q.text.includes("支线 · 采掘站"),"locked turnout refuses");
  await drive("forward");const siding=await until(q=>q.m>29.20&&q.m<31.1&&q.v>.75&&q.bank< -5.5&&q.safe,
    "reach siding bank past reported clip");
  await touch("touchEnd");await drive("backward");
  const clip=await until(q=>q.back&&q.m>=27.52&&q.m<=28.15&&q.v>.30&&q.safe,"reverse through actual reported siding pose");
  await touch("touchEnd");await capture("qa5-siding-reverse");await tap("exit");
  const clipExit=await until(q=>!q.riding&&q.stick&&q.grounded&&q.v===0,"protected siding bank egress");
  await capture("qa5-siding-egress");
  log({rightBank,stopped,lock,siding,clip,clipExit});
  assert.equal(await page.evaluate(()=>localStorage.getItem("windstars.save.2")),"synthetic-do-not-touch-main-save");
  await Promise.all([page.waitForEvent("domcontentloaded"),btn("leave").tap()]);
  await ready();
  assert.equal(page.url(),root);assert((await read()).stick);
  assert.deepEqual(await page.evaluate(()=>[localStorage.getItem("windstars.save.2"),sessionStorage.getItem("m01.test")]),
    ["synthetic-do-not-touch-main-save","synthetic-new-app-test"]);
  assert.deepEqual(errors,[]);assert.deepEqual(badRequests,[]);
  assert.equal(requests.filter(x=>x==="index.html").length,2);
  const body=readFileSync(apk);
  const result={
    schema:"windstars.m01.rail-android-qa.v5",testedEntry:root,normalAnimationLoop:true,noQueryEntry:true,noDebugHook:true,
    APK:{package:"art.windstars.realm.railpreview2",label:"矿车试玩 2",versionCode:5,versionName:"0.4.0-m01-qa5",
      sizeBytes:body.length,sha256:hash(body),signerSHA256:signed.match(/certificate SHA-256 digest: ([a-f0-9]+)/i)?.[1],
      signed:true,zipalign16KiB:true,permissions:[],minSdk:26,targetSdk:35},
    browser:{version:browser.version(),payload:"exact signed APK",externalRequests:0,coldRootLoads:2,assetSHA:names.sort().map(name=>({name,sha256:hash(asset(name))})),
      realTouch:{start,...movement,rightBank,stopped,lock,siding,clip,clipExit},phase,
      screenshots:shots,syntheticSaveUnchanged:true},
    android:"NOT RUN; no device attached",b25:"NOT MODIFIED",liftAndLoops:"deferred",
  };
  assert.equal(result.APK.signerSHA256,"e6365abcb1734e60380b429b814d5390ace21dbc3a5fddc77d02bdc0893b3aea");
  const raw=JSON.stringify(result,null,2)+"\n";
  if(out)writeFileSync(out,raw,{flag:"wx"});
  console.log(raw);
  }
}finally{await browser.close();}
