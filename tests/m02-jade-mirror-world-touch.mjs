/* Exact delegated Web QA only. No developer commands, actor warps, native APK
 * or mutation callbacks. One ordinary v2 save is seeded before the first boot;
 * all later movement/boarding/map operations are real landscape mobile touch. */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {statSync,readFileSync as read,writeFileSync as write,mkdirSync,readdirSync} from "node:fs";
import {resolve,join,extname} from "node:path";
import {chromium} from "playwright";
import {createServer} from "vite";
const [paths,districtFile,reportPath]=process.argv.slice(2);
assert(paths&&districtFile&&reportPath,"WEB DISTRICTS EVIDENCE_DIR required");
const web=resolve(paths),out=resolve(reportPath),geo=resolve(districtFile),origin="https://appassets.androidplatform.net";
const hash=b=>createHash("sha256").update(b).digest("hex");
const candidateSlot="windstars.u01-g-jade-mirror-copy-v2.windstars.save.2";
const snapshot=JSON.parse(read(geo));
const stock=process.argv[5]==="--floating-bay";
const chart=process.argv[5]==="--berths";
assert(stock||chart||process.argv.length===5,"optional --floating-bay or --berths");
const plan=n=>JSON.parse(read("studio/examples/m02/"+n+".json"));
const silver=plan("silver-foothills.route").construction.stop,bay=plan("mirror-lake.route").construction.stops.at(-1);
mkdirSync(out,{recursive:true,mode:0o700});
const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{const p=join(web,name);return statSync(p).isFile()?[{name,sha256:hash(read(p)),bytes:statSync(p).size}]:[]});
const returnGeometry=files.find(x=>x.name==="v01f/return-closed.json")?.sha256;
assert.equal(returnGeometry,"33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868");
const report={schema:"windstars.m02.world-touch.v1",result:"HOLD",android:"NOT RUN",saveIsolation:"NOT RUN",
  source:{returnGeometry,next:hash(read("studio/examples/m02/jade-s43-return-foothill-next.candidate.json")),inner:hash(read("studio/examples/m02/jade-s43-return-inner-turn.candidate.json")),terrain:hash(read(geo)),route:hash(read("studio/examples/m02/creekwind-south.route.json")),
    earthwork:hash(read("studio/examples/m02/creekwind-south.earthwork.json")),web:hash(JSON.stringify(files)),files:files.length,
    bytes:files.reduce((n,f)=>n+f.bytes,0)},events:[],snapshots:{},faults:[]};
const flush=()=>{write(join(out,"receipt.json"),JSON.stringify(report,null,2)+"\n",{mode:0o600});};
const log=(name,q)=>{report.events.push({name,...q});flush();console.log(name,q);};
flush();
// Resolve the historic site origin with the same Forge fields, not an invented
// region or runtime relocation. The seed is a normal throwaway player save.
const vite=await createServer({root:resolve("."),configFile:false,appType:"custom",logLevel:"error",
  server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
  define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
globalThis.location={search:"?studio=2",hash:"",origin:"http://local-test",pathname:"/"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:snapshot,id:"creekwind",start:snapshot.find(q=>q.id==="creekwind").start})};
let fixture;
try{
 const {ground}=await vite.ssrLoadModule("/src/land.ts");
 const {migrate}=await vite.ssrLoadModule("/src/core/save.ts");
 fixture=migrate({open:[0,1],found:[5,20]});
 fixture.clock.hour=10.35;fixture.clock.flow=false;fixture.clock.mode=0;
 Object.assign(fixture.prefs,{quality:0,adaptive:false,volume:0,blur:false,shake:false});
 const bank=plan("jade-west-return.geometry").construction.stops[0];
 const home=(stock?silver:bank).platform.center.map((v,i)=>v+(i===1?.015:0));
 fixture.position=stock?{region:"windstars.base.site.meadow",layer:"L0",xyz:[home[0],home[1]-ground(0,115),home[2]-115],yaw:0}
   :{region:"windstars.base.network.jade-valley",layer:"L0",xyz:home,yaw:0};
 report.stage=chart?"Shared berth chart and directory, separate static candidate":stock?"Legacy silver foothills through original north coast to Float Bay":"Jade bank to Mirror north, ordinary touch reverse out and named service back";
}catch(e){report.error=String(e.stack??e);flush();throw e;}
finally{delete globalThis.location;delete globalThis.sessionStorage;await vite.close();}
const cli=process.env.CHROMIUM_BIN??"/usr/bin/chromium";
const browser=await chromium.launch({
  executablePath:cli,headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader",
   "--disable-background-timer-throttling","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding"]});
const ctx=await browser.newContext({viewport:{width:720,height:405},deviceScaleFactor:.45,hasTouch:true,isMobile:true,serviceWorkers:"block"});
const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);
const types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".wasm":"application/wasm",
  ".png":"image/png",".gltf":"model/gltf+json",".glb":"model/gltf-binary",".jpg":"image/jpeg",".txt":"text/plain"};
await ctx.route(origin+"/**",async r=>{
 const p=join(web,decodeURIComponent(new URL(r.request().url()).pathname)),t=types[extname(p)]??"application/octet-stream";
 try{assert(p.startsWith(web+"/"));await r.fulfill({status:200,contentType:t,body:read(p)});}catch(e){
  const u=new URL(r.request().url()).pathname;if(!["/favicon.ico","/sw.js","/__windstars_installed_build.json"].includes(u))report.faults.push("missing "+u);await r.fulfill({status:404,body:"undefined"});
 }
});
await ctx.route(/^https?:\/\/(?!appassets\.androidplatform\.net)/,r=>r.abort());
page.on("pageerror",e=>{console.log("pageerror",String(e).slice(0,280));report.faults.push(String(e));});
page.on("console",msg=>{if(msg.type()==="error"&&!msg.text().includes("Failed to load resource")){report.faults.push(msg.text());console.log("error",msg.text().slice(0,350));}});
const saveKey="windstars.save.2",hold=ms=>new Promise(r=>setTimeout(r,ms));
const state=()=>page.locator("#world").evaluate(c=>{
 const d=c.dataset,ary=k=>d[k]?.split(",").map(Number)??[];
 return {link:JSON.parse(d.m02JadeMirror??"null"),s:+d.m02RailS,v:+d.m02Speed,p:ary("m02Player"),cart:ary("m02Cart"),
  sceneOwners:JSON.parse(d.m02DualTrains??"[]"),active:d.m02DualActive??null,phase:d.m02RidePhase,cruise:d.m02Cruise??null,board:d.m02CanBoard==="true",station:d.m02Station,ground:d.m02Feet==="true",
  collider:d.m02AvatarCollider==="true",target:d.m02Target??null,queries:+d.m02Queries,revision:+d.m02RideRevision,
  fixed:ary("m02RailMotion"),blocker:d.m02Blocker??null,obstruction:JSON.parse(d.m02IntertieObstruction??"null"),
  ice:d.m02LakeProtectedWater,bank:d.m02JadeReturnProtectedWater,label:document.querySelector("#m02-rail-controls output")?.textContent};
});
const by=k=>page.locator('#m02-rail-controls [data-m02="'+k+'"]');
const event=(type,x,y,id=17)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:x===undefined?[]:[{x,y,id,radiusX:6,radiusY:6,force:1}]});
const capture=async(name)=>{const p=join(out,name+".png");report.snapshots[name]=hash(await page.screenshot({path:p,timeout:22500}));flush();};
const startClock=Date.now(),events=new Set();
async function until(pred,label,limit=60000){
 const t=Date.now();
 for(;;){
  const q=await state();
  if(pred(q))return q;
  if(q.link?.firstFault||q.obstruction||report.faults.length||Date.now()-t>=limit){log("hold "+label,q);throw Error(label+": "+q.link?.firstFault+" "+q.blocker);}
  await hold(220);
 }
}
const bankId="m02.jade-west-return.bank",mirrorId="m02.mirror-lake.north-bank";
try{
 await page.addInitScript(({saveKey,fixture})=>{
   if(location.origin!=="https://appassets.androidplatform.net")return;
   localStorage.setItem(saveKey,JSON.stringify(fixture));
   localStorage.setItem("windstars.u01-g-copy-v2."+saveKey,JSON.stringify({...fixture,visits:["stock-G"]}));
 },{saveKey,fixture});
 await page.goto(origin+"/index.html",{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>document.body?.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:120000});
 assert.equal(await page.evaluate(()=>document.body?.dataset.ready),"1",await page.evaluate(()=>document.querySelector("#loading")?.textContent));
 if(chart){
  const start=await until(q=>q.board&&q.ground&&q.station===bankId,"shared station pilot");
  const shared=await page.locator("#world").evaluate(c=>JSON.parse(c.dataset.m02SharedBerths));
  assert.equal(shared.schema,"windstars.rail.shared-berths.v1");
  assert.deepEqual(shared.berths.map(q=>q.id),[mirrorId,bankId]);
  assert(shared.berths.every(q=>!q.transferGranted&&q.gapM<=.001));
  assert.equal(shared.berths[0].services.length,2);
  assert.equal(shared.berths[1].services.length,1);
  await page.locator("#map").tap();await page.locator("#chartIndex").tap();
  const all=page.locator("#chartAll");await all.waitFor({state:"visible"});
  if(await all.getAttribute("aria-pressed")!=="true")await all.tap();
  await page.waitForFunction(()=>document.querySelector("#chartAll")?.getAttribute("aria-pressed")==="true");
  const atlas=page.locator("canvas[data-m02-rail]");await atlas.waitFor({state:"visible"});
  const paint=(await atlas.getAttribute("data-m02-rail")).split("/").map(Number);
  const list=await page.locator('[data-poi^="atlas/rail/"]').evaluateAll(rows=>rows.map(p=>[p.dataset.poi,p.querySelector("span")?.innerText]));
  log("dedicated shared-station map, not a traffic run",{paint,list,shared});
  for(const b of shared.berths)assert.deepEqual(list.filter(([key])=>key.endsWith("/"+b.id)).map(q=>q[0]),[b.markerId]);
  assert.equal(list.filter(([key])=>key.endsWith("/"+bay.id)).length,1);
  assert.equal(list.length,7);assert.equal(paint[0],7);assert.equal(paint[2],3);
  await capture("shared-index");
  await page.locator("#close").tap();
  const end=await until(q=>q.board&&q.ground&&q.station===bankId,"back from directory");
  assert.equal(start.s,end.s);assert.deepEqual(start.sceneOwners,end.sceneOwners);
  report.motionM=0;report.linkM=0;
 }else if(stock){
  const start=await until(q=>q.board&&q.ground&&q.station===silver.id,"original Silver berth");
  const owner="m02.silver-foothills";
  const others=q=>q.sceneOwners.filter(o=>o[0]!==owner);
  assert.equal(start.active,owner);
  assert.equal(start.sceneOwners.length,4);assert(start.link.held&&start.link.device.phase==="closed");
  assert.equal(start.ice,plan("mirror-lake.earthwork").protectedOld.terrainWaterRoadSha256);
  assert(Math.abs(start.s-silver.sM)<.01);
  log("original Silver berth, branch locked to stock",{s:start.s,cart:start.cart,owners:start.sceneOwners,ice:start.ice});
  await by("board").tap();
  const rider=await until(q=>q.phase==="ride"&&!q.collider,"Silver passenger");
  await by("auto").tap();
  const buttons=page.locator('#m02-rail-controls [data-m02-destination]');
  await page.locator('#m02-rail-controls [data-m02-mode="AUTO"]').tap();
  const visible=await buttons.evaluateAll(bs=>bs.map(b=>b.dataset.m02Destination));
  const silverM=plan("silver-foothills.earthwork").measuredLengthM;
  const shoreM=silverM+plan("north-ring.earthwork").measuredLengthM;
  const turnout=shoreM+14,far=shoreM+bay.sM;
  assert.deepEqual(visible,[silver.id,plan("north-ring.route").construction.stop.id,mirrorId,bay.id]);
  log("signed original route",{visible,turnout,far,seat:rider.revision});
  await page.locator('#m02-rail-controls [data-m02-destination="'+bay.id+'"]').tap();
  const originTime=Date.now();let progress=originTime,position=start.s,previous=start.s,notified=originTime;
  for(;;){
    const q=await state();
    if(q.phase!=="ride"||q.revision!==rider.revision||q.collider||q.blocker||report.faults.length||q.active!==owner||
      q.link?.device.phase!=="closed"||!q.link.held||Math.abs(q.v)>3.101||q.s+.002<previous||q.fixed[1]>.052||
      Date.now()-progress>20000||Date.now()-originTime>1800000){
      log("blocked old original service",q);await capture("hold-stock");throw Error("old berth stopped "+q.s+" "+q.blocker);
    }
    assert.deepEqual(others(q),others(start));
    if(q.s-position>.05){position=q.s;progress=Date.now();}
    if(previous<turnout&&q.s>=turnout){
      log("through normal locked turnout on original service",{s0:previous,s1:q.s,seat:q.revision,speed:q.v,queries:q.queries});
      await capture("old-point");events.add("old-point");
    }
    if(Date.now()-notified>=24000){console.log("stock",q.s,q.v,q.queries);notified=Date.now();}
    previous=q.s;
    if(q.station===bay.id&&q.v===0){
      assert(events.has("old-point")&&Math.abs(q.s-far)<.04&&q.queries>100);
      report.motionM=q.s-start.s;report.linkM=0;
      log("Float Bay, original service stop",{s:q.s,cart:q.cart,seat:q.revision,station:q.station,v:q.v,steps:q.fixed,queries:q.queries});
      await capture("old-bay");break;
    }
    await hold(290);
  }
  await by("exit").tap();
  const off=await until(q=>q.phase==="walk"&&q.ground&&q.collider,"dismount original service");
  assert(Math.hypot(off.p[0]-bay.platform.center[0],off.p[2]-bay.platform.center[2])<.45);
  log("Float Bay safe dismount",{p:off.p});
 }else{
 const start=await until(q=>q.board&&q.ground&&q.station===bankId,"actual Jade bank berth");
 assert(start.link.held&&start.link.device.phase==="closed"&&!start.link.authorized&&start.bank&&start.ice);
 log("in private G world at the actual Jade platform",{s:start.s,cart:start.cart,owners:start.sceneOwners,markers:start.link.markers,bank:start.bank,lake:start.ice});await capture("station");
 await by("board").tap();
 const rider=await until(q=>q.phase==="ride"&&!q.collider,"actual passenger");
 assert(Math.abs(rider.s-372.63728089)<.01);
 await by("points").tap();
 const locked=await until(q=>q.link?.ready,"native combined switch movement",40000);
 assert(locked.link.retired===23&&!locked.link.held&&locked.link.device.readings.every(q=>q.ready&&q.steel));
 log("engaged two pairs of blades and two independent locks",{device:locked.link.device,retired:locked.link.retired});
 const drive=async(sign,key,id)=>{
  const h=Date.now();let last=h,lastS=-100,progress=h;
  if(key==="auto")await by(key).tap();
  else{const b=await by(key).boundingBox();assert(b);await event("touchStart",b.x+b.width*.5,b.y+b.height*.52);}
  try{
   let seen=false;
   for(;;){
    const q=await state(),a=q.link;
    if(q.phase!=="ride"||q.revision!==rider.revision||q.collider||!a?.ready||q.obstruction||q.blocker||a.firstFault||report.faults.length||
       Date.now()-h>3600000||Date.now()-progress>18000){
       log("blocked intertie",q);await capture("hold");throw Error("did not pass "+q.s+" "+q.blocker+" "+a?.firstFault);
    }
    if(!seen&&Math.abs(q.v)>.005)seen=true;
    if(Math.abs(q.s-lastS)>.05){lastS=q.s;progress=Date.now();}
    if(Date.now()-last>=22000){
      log("running",{s:q.s,v:q.v,axles:a.wheels,pass:a.pass,back:a.back,timeS:Math.floor((Date.now()-startClock)/1000)});last=Date.now();
    }
    if(sign<0)for(const [d,n] of [[365,"jade-entry"],[274,"hollow-switch"],[167,"highway"],[85,"east-water"],[17,"north-switch"]]){
      if(q.s<=d&&!events.has(n)){events.add(n);await capture(n);}
    }
    if(seen&&q.v===0&&q.station===id){
      const trip={s:q.s,v:q.v,cart:q.cart,station:q.station,phase:q.phase,seat:q.revision,commands:key,fixed:q.fixed,
        wheels:a.wheels,pointCasts:a.pointCasts,errorM:a.errorM,queries:q.queries,readbacks:a.lockedReads,pass:a.pass,back:a.back,oldJoints:a.oldJoints,pins:a.pins};
      assert(q.fixed[1]<=.019168&&a.errorM<=.024&&a.wheels>10000&&a.pointCasts>700&&a.oldJoints>0&&a.pins>0);
      log(id+" arrived",trip);return q;
    }
    await hold(300);
   }
  }finally{if(key!=="auto")await event("touchEnd");}
 };
 const north=await drive(-1,"back",mirrorId);assert(north.link.back.every(v=>v===1));await capture("mirror-berth");
 const end=await drive(1,"auto",bankId);assert(end.link.pass.every(v=>v===1));await capture("returned");
 assert(Math.abs(end.s-start.s)<.04&&Math.hypot(...start.cart.map((a,i)=>a-end.cart[i]))<.04);
 await by("points").tap();await until(q=>q.link?.device.phase==="closed"&&!q.link.ready,"normal stock locked");
 await by("exit").tap();const off=await until(q=>q.phase==="walk"&&q.ground&&q.collider,"physical dismount");
 assert(off.p.every((x,i)=>Math.abs(x-start.p[i])<.30));assert.deepEqual(report.faults,[]);
 report.motionM=Math.abs(start.s-north.s)+Math.abs(end.s-north.s);report.linkM=end.link.builtM;
 log("retained original platforms and legacy save",{travel:report.motionM,seat:rider.revision,disembarked:off.p});
 }
 const saved=await page.evaluate(({saveKey,candidateSlot})=>({old:localStorage.getItem(saveKey),normal:localStorage.getItem("windstars.u01-g-copy-v2."+saveKey),
   copy:localStorage.getItem(candidateSlot),lap:localStorage.getItem("windstars.u01-g-return-first-lap-copy-v2."+saveKey)}),{saveKey,candidateSlot});
 assert.equal(saved.old,JSON.stringify(fixture));assert.equal(saved.normal,JSON.stringify({...fixture,visits:["stock-G"]}));assert(saved.copy);assert.equal(saved.lap,null);
 report.result=chart?"PASS shared markers in private map and station index; not a ride":stock?"PASS original service Silver berth to Float Bay in intertie Web, no transfer or new mileage":"PASS isolated dry G: Jade bank to Mirror north manual and named automatic return, not public or Android";
 report.saveIsolation="PASS ordinary and G/v2 copied slots unchanged; no write to first loop";assert.deepEqual(report.faults,[]);flush();

}catch(e){report.error=String(e.stack??e);flush();throw e;}
finally{await browser.close();}
