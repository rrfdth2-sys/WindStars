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
const candidateSlot="windstars.u01-g-return-first-lap-copy-v2.windstars.save.2";
const snapshot=JSON.parse(read(geo)),liftRide=true,both=true;
const automatic=process.env.WS_U01_AUTO_LOOP_TOUCH==="1";
const front=process.env.WS_S43_FRONT_CHECK??"",footpath=process.env.WS_S43_FOOTPATH==="1",stockMain=process.env.WS_S43_MAIN_PROOF==="1",stockCompare=process.env.WS_S43_MAIN_COMPARE==="1";
assert(!footpath||front==="bridge","old footpath witness requires exact bridge payload");
const pathStart=[322.8,111.4857142857],pathEnd=[319.2,107.3714285714];
mkdirSync(out,{recursive:true,mode:0o700});
const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{const p=join(web,name);return statSync(p).isFile()?[{name,sha256:hash(read(p)),bytes:statSync(p).size}]:[]});
const returnGeometry=files.find(x=>x.name==="v01f/return-closed.json")?.sha256;
if(automatic)assert.equal(returnGeometry,"33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868");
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
 const {ground,height}=await vite.ssrLoadModule("/src/land.ts");
 const {migrate}=await vite.ssrLoadModule("/src/core/save.ts");
 const foot=footpath?[pathStart[0],height(...pathStart)+.012,pathStart[1]]:[241.58919,24.25202,139.66470];
 fixture=migrate({open:[0,1],found:[5,20]});
 fixture.clock.hour=10.35;fixture.clock.flow=false;fixture.clock.mode=0;
 Object.assign(fixture.prefs,{quality:0,adaptive:false,volume:0,blur:false,shake:false});
 const bank=JSON.parse(read("studio/examples/m02/jade-west-return.geometry.json")).construction.stops[0];
 fixture.position=both?{region:"windstars.base.network.jade-valley",layer:"L0",xyz:bank.platform.center.map((v,i)=>v+(i===1?.015:0)),yaw:0}:{region:footpath?"windstars.base.network.creekwind":"windstars.base.site.meadow",layer:"L0",xyz:footpath?foot:[foot[0],foot[1]-ground(0,115),foot[2]-115],yaw:0};
 report.stage=automatic?"production isolated automatic first circuit":"production isolated manual first circuit";
}catch(e){report.error=String(e.stack??e);flush();throw e;}
finally{delete globalThis.location;delete globalThis.sessionStorage;await vite.close();}
const cli=process.env.CHROMIUM_BIN??"/usr/bin/chromium";
const browser=await chromium.launch({
  executablePath:cli,headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader",
   "--disable-background-timer-throttling","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding"]});
const ctx=await browser.newContext({viewport:{width:720,height:405},deviceScaleFactor:liftRide?.45:.65,hasTouch:true,isMobile:true,serviceWorkers:"block"});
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
page.on("pageerror",e=>report.faults.push(String(e)));
page.on("console",msg=>{if(msg.type()==="error"&&!msg.text().includes("Failed to load resource"))report.faults.push(msg.text());});
const saveKey="windstars.save.2",hold=ms=>new Promise(r=>setTimeout(r,ms));
const state=()=>page.locator("#world").evaluate(c=>{
 const d=c.dataset, ary=k=>d[k]?.split(",").map(Number)??[];
 return {autoLap:JSON.parse(d.m02AutomaticLap??"null"),lap:JSON.parse(d.m02ReturnLap??"null"),firstWheelHold:JSON.parse(d.m02ReturnFirstWheelHold??"null"),pilot:JSON.parse(d.m02S43Pilot??"null"),jade:JSON.parse(d.m02JadeMouth??"null"),exitRefused:d.s43ExitRefused??null,next:JSON.parse(d.m02S43Next??"null"),switch:JSON.parse(d.m02S43??"null"),lift:JSON.parse(d.m02LiftRide??"null"),x:ary("m02Cart")[0],s:+d.m02RailS,v:+d.m02Speed,p:ary("m02Player"),cart:ary("m02Cart"),
  sceneOwners:JSON.parse(d.m02DualTrains??"[]"),active:d.m02DualActive??null,phase:d.m02RidePhase,cruise:d.m02Cruise??null,board:d.m02CanBoard==="true",station:d.m02Station,ground:d.m02Feet==="true",
  collider:d.m02AvatarCollider==="true",target:d.m02Target??null,queries:+d.m02Queries,revision:+d.m02RideRevision,
  actualFixedMotion:ary("m02RailMotion"),seam:ary("m02SeamWitness"),blocker:d.m02Blocker??null,sourceBlocker:JSON.parse(d.m02S43Obstacle??"null"),
  protectedWater:d.m02ProtectedWater??null,buildWaterBridge:d.m02WaterBridge??null,label:document.querySelector("#m02-rail-controls output")?.textContent};
});
const where=q=>q.p.length?q.p:[0,0,0],pos=a=>[a[0],a[2]],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const by=k=>page.locator('#m02-rail-controls [data-m02="'+k+'"]');
const event=(type,x,y,id=17)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:x===undefined?[]:[{x,y,id,radiusX:6,radiusY:6,force:1}]});
const capture=async(name)=>{const p=join(out,name+".png");report.snapshots[name]=hash(await page.screenshot({path:p,timeout:22500}));flush();};
const walkHistory=[];
async function walk(goal,tol=.40,ms=25000){
 const b=await page.locator("#stick").boundingBox();assert(b,"ordinary walking joystick missing");
 const x=b.x+55,y=b.y+55,start=Date.now();let down=false,q;
 try{
  for(;Date.now()-start<ms;){
   q=await state();const dx=goal[0]-q.p[0],dz=goal[1]-q.p[2],g=Math.hypot(dx,dz);
   walkHistory.push([q.p,q.ground,q.collider]);
   if(g<=tol)return q;
   // Actual world camera yaw is zero from the normal save and is not changed
   // by riding. The existing touch stick maps screen-up to world -Z.
   const r=g<.90?9:g<2.10?16:27, u=x+r*dx/g,v=y+r*dz/g;
   if(!down){await event("touchStart",u,v);down=true;}else await event("touchMove",u,v);
   await hold(g<2.1?110:160);
  }
 } finally {if(down)await event("touchEnd");}
 throw Error("touch could not reach "+goal+"; actual "+JSON.stringify(q));
}
async function waitState(pred,timeout,label,observations=[]){
 const time=Date.now()+timeout;
 for(;;){
  const q=await state();observations.push(q);
  if(pred(q))return q;
  assert(Date.now()<time,label+": "+JSON.stringify(q));
  await hold(125);
 }
}

const drive=async(key,pred,label,wait=480000)=>{
 const bb=await by(key).boundingBox();assert(bb);
 await event("touchStart",bb.x+bb.width/2,bb.y+bb.height/2);
 const obs=[];
 let wheelKey="",wheelConsecutive=0;
 try{
   const q=await waitState(q=>{
     if(obs.length%60===0)log(label+" progress",{q});
     const wh=q.firstWheelHold;
     if(q.v===0&&q.lap?.firstLagValid&&wh?.missing===true&&Number.isFinite(wh.atM)){
       const k=JSON.stringify([wh.atM,wh.side,wh.xyz,wh.owner]);
       wheelConsecutive=k===wheelKey?wheelConsecutive+1:1;wheelKey=k;
       if(wheelConsecutive===4){
         log("persistent unsupported native running head; real run stopped",{q,samples:obs.length,wheelConsecutive});
         throw Error("4 consecutive zero-speed native wheel support holds");
       }
     }else{wheelKey="";wheelConsecutive=0;}
     if(pred(q))return true;
     const expectedJadeCap=q.blocker==="m02.jade-mouth.physical-buffer"&&q.jade?.newCap===true&&
       q.sourceBlocker?.name==="m02.return.jade-mouth.new-closed-stop"&&q.v===0&&q.s<q.jade.boundary-2;
     if(q.blocker&&!expectedJadeCap&&q.sourceBlocker?.name!=="m02.jade-bank.old-closed-receiver"&&q.blocker!=="s43.test-reverse-needs-brake"&&q.blocker!=="s43.stop-select"&&q.blocker!=="s43.native-pin-or-support"&&q.blocker!=="s43.physical-end-buffer"&&q.v===0)
       throw Error("actual host obstruction "+JSON.stringify(q));
     return pred(q);
   },wait,label,obs);
   log(label,{q,samples:obs.length});return q;
 }finally{await event("touchEnd");}
};
try{
 await page.addInitScript(({saveKey,fixture})=>{
   if(location.origin!=="https://appassets.androidplatform.net")return;
   localStorage.setItem(saveKey,JSON.stringify(fixture));
   localStorage.setItem("windstars.u01-g-copy-v2."+saveKey,JSON.stringify({...fixture,visits:["stock-G"]}));
 },{saveKey,fixture});
 await page.goto(origin+"/index.html",{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>document.body?.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:120000});
 assert.equal(await page.evaluate(()=>document.body?.dataset.ready),"1",await page.evaluate(()=>document.querySelector("#loading")?.textContent));
 const assemble=await state();
 assert(assemble.lap&&assemble.lap.retired.length===0&&assemble.lap.routeGranted===false);
 const start=await waitState(q=>q.ground&&q.collider&&q.board&&q.station==="m02.jade-west-return.bank",
     60000,"actual existing Jade bank station boarding");log("ordinary start pose at existing legal world station",start);
 await by("board").tap();
 const occupied=await waitState(q=>q.phase==="ride"&&q.lift?.side==="low",45000,"actual same production vehicle");
 assert(Math.abs(occupied.s-5.03)<.01);
 if(automatic){
   const same=q=>{assert.equal(q.revision,occupied.revision);assert.equal(q.lift?.id,occupied.lift.id);assert.equal(q.phase,"ride");assert.equal(q.collider,false);};
   const weather=async index=>{await page.locator("#settings").tap();await page.locator("#weather").selectOption({index});await page.locator("#close").tap();};
   const button=by("one-lap");
   await weather(2);await waitState(q=>q.pilot?.dry===false&&q.pilot.oldCap,25000,"wet native closure visible");
   await button.tap();await hold(850);
   const wet=await state();same(wet);
   assert.notEqual(wet.autoLap?.status,"running");assert.equal(wet.s,occupied.s);
   assert(wet.lap.retired.length===0&&wet.pilot.oldCap);log("automatic wet negative: no traction or mechanical authority",{q:wet});
   await weather(0);await waitState(q=>q.pilot?.dry&&q.autoLap,25000,"dry input in same guarded candidate");
   await button.tap();
   let sawLow=false,sawLift=false,sawHigh=false,sawWest=false,loops=0,parkTick=-1,parkM=-1;
   const end=await waitState(q=>{
     same(q);
     assert(q.lap.routeGranted===false);
     if(++loops%60===0)log("automatic actual-course progress",{q});
     if(q.autoLap?.status==="hold"){log("automatic rider hold",{q});throw Error("actual automatic hold");}
     if(q.autoLap?.westReady&&q.autoLap.status==="running"&&q.pilot?.active&&q.v===0&&q.s<q.switch.joinM){
       if(parkM!==q.s){parkM=q.s;parkTick=q.autoLap.hostTick;}
       if(q.autoLap.hostTick-parkTick>=240){log("stable immobility after real west release",{q});throw Error("same driver stayed parked after native WEST for 240 real fixed ticks");}
     }else{parkM=-1;parkTick=-1;}
     if(q.lift.side==="low"&&Math.abs(q.s-q.lift.seam)<.00007&&q.v===0)sawLow=true;
     if(q.lift.phase==="transfer"&&q.lift.owner===q.lift.id){sawLift=true;assert.deepEqual(q.lift.gate,[false,false]);}
     if(q.lift.side==="high"&&q.lift.y===19.73&&q.lift.permit){sawHigh=true;assert.equal(q.lift.movingWithPin,0);}
     if(q.pilot.active&&q.pilot.lock==="west"&&q.lap.retired.length===23)sawWest=true;
     return q.autoLap?.status==="finished";
   },3_600_000,"one autonomous round trip with exactly one user start input");
   log("automatic circuit reached same physical marker",{q:end});
   assert(sawLow&&sawLift&&sawHigh&&sawWest&&end.autoLap.custodySeen&&end.autoLap.issuedWest);
   assert(end.station==="m02.jade-west-return.bank"&&end.v===0&&Math.abs(end.s-end.lap.homeEnd)<.04);
   assert(Math.hypot(...occupied.cart.map((x,i)=>x-end.cart[i]))<.04);
   assert.equal(Object.keys(end.lap.nativeChecks).length,29);assert(end.lap.wheels>10000);
   await hold(1000);assert.equal((await state()).s,end.s);
   await by("exit").tap();
   const off=await waitState(q=>q.phase==="walk"&&q.ground&&q.collider,45000,"original station safe egress");
   assert(off.p.every((v,i)=>Math.abs(v-start.p[i])<.30));
   const saved=await page.evaluate(({saveKey,candidateSlot})=>({old:localStorage.getItem(saveKey),normal:localStorage.getItem("windstars.u01-g-copy-v2."+saveKey),copy:localStorage.getItem(candidateSlot)}),{saveKey,candidateSlot});
   assert.equal(saved.old,JSON.stringify(fixture));assert.equal(saved.normal,JSON.stringify({...fixture,visits:["stock-G"]}));assert(saved.copy);
   assert.deepEqual(report.faults,[]);
   report.result="PASS one measured autonomous dry circuit in production game; public OFF";
   report.saveIsolation="PASS original and normal G unchanged";flush();
 }else{
 const low=await drive("forward",q=>Math.abs(q.s-q.lift?.seam)<.00007&&q.v===0,"old Jade route continuously to actual low lift",480000);
 assert.equal(low.revision,occupied.revision);
 await waitState(q=>q.lift?.ready,55000,"actual aligned deck, same cart and passenger stopped");
 await by("lift").tap();
 const loaded=await waitState(q=>q.lift?.phase==="transfer",85000,"original actual lift locked and has same vehicle owner");
 assert.equal(loaded.lift.owner,occupied.lift.id);assert.deepEqual(loaded.lift.gate,[false,false]);
 log("same vehicle begins physical vertical custody",loaded);
 const carried=[];
 const high=await waitState(q=>{
   assert.equal(q.phase,"ride");assert.equal(q.collider,false);assert.equal(q.s,loaded.s);assert.equal(q.lift.id,occupied.lift.id);
   if(q.lift.phase==="transfer")carried.push(q.p[1]-q.cart[1]-.999);
   assert.notEqual(q.lift.phase,"fault");
   return q.lift.side==="high"&&q.lift.phase==="dock"&&q.lift.permit;
 },600000,"physical high berth aligned, stopped and locked");
 assert(high.lift.movingWithPin===0&&Math.abs(high.lift.y-19.73)<1e-5&&carried.length>10);
 assert(Math.max(...carried.map(Math.abs))<.00004);
 log("true high lift dock, original rider remained seated",high);
 const stopped=await drive("forward",q=>q.switch&&q.blocker==="s43.stop-select"&&q.v===0,"actual existing S43 approach at rest",650000);
 assert(stopped.s<stopped.switch.joinM-1.7&&stopped.lap.retired.length===0);
 const choose=page.locator("#m02-rail-controls [data-s43=west]");
 const weather=async index=>{await page.locator("#settings").tap();await page.locator("#weather").selectOption({index});await page.locator("#close").tap();};
 await weather(2);
 await waitState(q=>q.pilot?.dry===false&&q.pilot.oldCap,20000,"rain must keep real S43 stop");
 await choose.tap();
 const denied=await waitState(q=>q.pilot?.dry===false&&q.pilot.oldCap&&!q.pilot.active&&q.switch.read.locked==="main"&&q.lap.retired.length===0,20000,
    "weather negative: no original fixture moves");
 log("rain denied route and both held scopes stay closed",denied);
 await weather(0);
 await waitState(q=>q.pilot?.dry===true,20000,"actual dry state");
 await choose.tap();
 const gate=await waitState(q=>q.pilot?.active&&!q.pilot.oldCap&&q.pilot.lock==="west"&&q.switch.selector.authorized&&q.lap.retired.length===23,90000,
   "dry live lock, one current vehicle, approved interior fixtures only");
 assert.equal(gate.revision,occupied.revision);assert.equal(gate.lap.routeGranted,false);
 log("provable physical cap exchange for one current occupant, not public release",gate);
 const end=await drive("forward",q=>q.station==="m02.jade-west-return.bank"&&q.v===0&&Math.abs(q.s-q.lap?.homeEnd)<.04,
   "same vehicle manual complete measured return via true rails",3_600_000);
 assert.equal(end.revision,occupied.revision);assert.equal(end.lift.id,occupied.lift.id);assert.equal(end.phase,"ride");assert.equal(end.collider,false);
 assert(Math.abs(end.s-occupied.s-694.6870880156678)<.04);assert(Math.hypot(...occupied.cart.map((v,i)=>v-end.cart[i]))<.04);
 assert.equal(Object.keys(end.lap.nativeChecks).length,29);assert(end.lap.wheels>10000&&end.lap.maxHeadM<=.024);
 await by("exit").tap();
 const off=await waitState(q=>q.phase==="walk"&&q.collider&&q.ground,45000,"safe original same platform exit, not another slot");
 assert(off.p.every((v,i)=>Math.abs(v-start.p[i])<.30));
 const saved=await page.evaluate(({saveKey,candidateSlot})=>({old:localStorage.getItem(saveKey),normal:localStorage.getItem("windstars.u01-g-copy-v2."+saveKey),
   copy:localStorage.getItem(candidateSlot)}),{saveKey,candidateSlot});
 assert.equal(saved.old,JSON.stringify(fixture));assert.equal(saved.normal,JSON.stringify({...fixture,visits:["stock-G"]}));assert(saved.copy);
 assert.deepEqual(report.faults,[]);
 log("real lap completed: same ground and track marker, no respawn or reset",{end,off});
 report.result="PASS one manual dry original-station circuit in real production game, public OFF, automatic NOT RUN";
 report.saveIsolation="PASS original and normal G unchanged";flush();
 }
}catch(e){report.error=String(e.stack??e);flush();throw e;}
finally{await browser.close();}
