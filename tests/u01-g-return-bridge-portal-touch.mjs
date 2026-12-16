/* Exact delegated Web QA only. No developer commands, actor warps, native APK
 * or mutation callbacks. One ordinary v2 save is seeded before the first boot;
 * all later movement/boarding/map operations are real landscape mobile touch. */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {statSync,readFileSync as read,writeFileSync as write,mkdirSync,readdirSync} from "node:fs";
import {resolve,join,extname} from "node:path";
import {chromium} from "playwright";
import {createServer} from "vite";
const [paths,districtFile,reportPath,dockFile]=process.argv.slice(2);
assert(paths&&districtFile&&reportPath&&dockFile,"WEB DISTRICTS EVIDENCE_DIR required");
const web=resolve(paths),out=resolve(reportPath),geo=resolve(districtFile),origin="https://appassets.androidplatform.net";
const hash=b=>createHash("sha256").update(b).digest("hex");
const pine=process.env.WS_RETURN_EXPECT_NORTH_PINE==="1",pineBerthOnly=pine&&process.env.WS_RETURN_NORTH_PINE_BERTH_ONLY==="1",welded=process.env.WS_RETURN_EXPECT_NORTH_WELD==="1",assembly=process.env.WS_RETURN_EXPECT_NORTH_ASSEMBLY==="1",bayRelief=process.env.WS_RETURN_EXPECT_BAY_RELIEF==="1",relief=process.env.WS_RETURN_EXPECT_RELIEF==="1",inspection=process.env.WS_RETURN_EXPECT_NORTH_BORE==="1",onlyRoad=inspection&&process.env.WS_RETURN_NORTH_ROAD==="1";
const points=inspection?JSON.parse(read(dockFile)):null;
const dig=inspection?JSON.parse(read("studio/examples/m02/jade-s43-return-north-cw-main-inspection.candidate.json")):null;
// Previously measured grounded descent step 35 (not a forced in-process position).
// Load via the usual old-save code and physically walk the remaining flight.
const lowerLanding=[251.41579,20.75492,125.60804];
if(bayRelief)assert(relief&&inspection&&!onlyRoad&&hash(read(dockFile))==="a4153395031182a5fdd4f8366450c48dc5eb048672232c8fec535d6184bf97fa");
const dock=inspection?{...dig.geometry.berth,spawn:onlyRoad?[251.633,23.949,132.006]:bayRelief?lowerLanding:points.entry,region:"windstars.base.network.creekwind"}:JSON.parse(read(dockFile)),negative=process.env.WS_RETURN_EXPECT_UNCUT==="1",valley=process.env.WS_RETURN_EXPECT_VALLEY==="1",western=valley||process.env.WS_RETURN_EXPECT_WEST==="1";
const snapshot=JSON.parse(read(geo)),liftRide=true;
mkdirSync(out,{recursive:true,mode:0o700});
const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{const p=join(web,name);return statSync(p).isFile()?[{name,sha256:hash(read(p)),bytes:statSync(p).size}]:[]});
const report={schema:"windstars.m02.world-touch.v1",result:"HOLD",android:"NOT RUN",saveIsolation:"NOT RUN",
  source:{terrain:hash(read(geo)),route:hash(read(inspection?"studio/examples/m02/jade-s43-return-north-cw-main-underpass.candidate.json":"studio/examples/m02/jade-s43-return-bridge-portal.candidate.json")),
    ...(inspection?{inspection:hash(read("studio/examples/m02/jade-s43-return-north-cw-main-inspection.candidate.json")),onlyRoad}:{}),
    dock:hash(read(dockFile)),web:hash(JSON.stringify(files)),files:files.length,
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
 const {ground,sites}=await vite.ssrLoadModule("/src/land.ts");
 const {migrate,SITE_IDS}=await vite.ssrLoadModule("/src/core/save.ts");
 const foot=dock.spawn;
 fixture=migrate({open:[0,1],found:[5,20]});
 fixture.clock.hour=10.35;fixture.clock.flow=false;
 Object.assign(fixture.prefs,{quality:0,adaptive:false,volume:0,blur:false,shake:false});
 const {districtAt}=await vite.ssrLoadModule("/src/cartography/active.ts");
 const district=districtAt(foot[0],foot[2]);
 const locationRegion=district?"windstars.base.network."+district.id:dock.region;
 const i=SITE_IDS.indexOf(locationRegion),origin=i>=0?[sites[i][1],i===2?36:ground(sites[i][1],sites[i][2]),sites[i][2]]:[0,0,0];
 fixture.position={region:locationRegion,layer:"L0",xyz:foot.map((p,k)=>p-origin[k]),yaw:process.env.WS_RETURN_EXPECT_CAMERA==="1"?Math.PI/2+.0935:0};
 report.stage=negative?"production uncut-terrain negative":"production closed bridge-to-bore touch";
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
  const u=new URL(r.request().url()).pathname;if(!["/favicon.ico","/sw.js"].includes(u))report.faults.push("missing "+u);await r.fulfill({status:404,body:"undefined"});
 }
});
await ctx.route(/^https?:\/\/(?!appassets\.androidplatform\.net)/,r=>r.abort());
page.on("pageerror",e=>report.faults.push(String(e)));
page.on("console",msg=>{if(msg.type()==="error"&&!msg.text().includes("Failed to load resource"))report.faults.push(msg.text());});
const saveKey="windstars.save.2",hold=ms=>new Promise(r=>setTimeout(r,ms));
const state=()=>page.locator("#world").evaluate(c=>{
 const d=c.dataset, ary=k=>d[k]?.split(",").map(Number)??[];
 return {exitRefused:d.m02SampleExitRefused??null,assembled:JSON.parse(d.m02NorthAssembled??"null"),sample:JSON.parse(d.m02NorthBore??d.m02ReturnSample??"null"),clearance:JSON.parse(d.m02NorthBoreClearance??"null"),
  read:JSON.parse(d.m02ReturnPhysical??"null"),hit:JSON.parse(d.m02ReturnBlocker??"null"),join:JSON.parse(d.m02ReturnJoin??"null"),joins:JSON.parse(d.m02ReturnJoins??"null"),camera:JSON.parse(d.m02ReturnCamera??"null"),s:+d.m02RailS,v:+d.m02Speed,p:ary("m02Player"),cart:ary("m02Cart"),
  phase:d.m02RidePhase,board:d.m02CanBoard==="true",station:d.m02Station,ground:d.m02Feet==="true",
  collider:d.m02AvatarCollider==="true",queries:+d.m02Queries,revision:+d.m02RideRevision,
  actualFixedMotion:ary("m02RailMotion"),blocker:d.m02Blocker??null,label:document.querySelector("#m02-rail-controls output")?.textContent};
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
   if(g<=tol&&(goal.length<3||Math.abs(goal[2]-q.p[1])<.19))return q;
   // Actual world camera yaw is zero from the normal save and is not changed
   // by riding. The existing touch stick maps screen-up to world -Z.
   const r=g<.90?9:g<2.10?16:27, u=x+r*dx/Math.max(.005,g),v=y+r*dz/Math.max(.005,g);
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
 try{
   const q=await waitState(q=>{
     // A physics stop can clear the immediate text on the next zero-speed
     // step while the held-control interlock remains latched. Preserve the
     // first real missing axle witness rather than waiting for a timeout.
     if(assembly&&q.clearance?.unprovedSteel>0){
       log(label+" held by native axle steel proof",{q});
       throw Error("actual assembled native axle proof rejected "+JSON.stringify(q.clearance.events));
     }
     if(obs.length%60===0)log(label+" progress",{q});
     if(q.blocker&&q.v===0&&q.blocker!=="m02.sample.physical-end-buffer"&&q.blocker!=="m02.sample.physical-west-buffer"&&
       !(negative&&q.blocker==="m02.visible.obstruction")&&
       !(key==="back"&&q.s>19&&q.blocker==="m02.visible.obstruction"))
       throw Error("actual host obstruction "+JSON.stringify(q));
     return pred(q);
   },wait,label,obs);
   log(label,{q,samples:obs.length});return q;
 }finally{await event("touchEnd");}
};
try{
 await page.addInitScript(({saveKey,fixture})=>{
   if(location.origin==="https://appassets.androidplatform.net")localStorage.setItem(saveKey,JSON.stringify(fixture));
 },{saveKey,fixture});
 // Seed an ordinary v2 in private session storage, the same default SaveBook
 // offered to this independent preview. Original localStorage stays read-only.
 await page.addInitScript(({saveKey,fixture})=>{
   if(location.origin==="https://appassets.androidplatform.net")sessionStorage.setItem(saveKey,JSON.stringify(fixture));
 },{saveKey,fixture});
 await page.goto(origin+"/index.html",{waitUntil:"domcontentloaded"});
 const deadline=Date.now()+120000;
 while(await page.evaluate(()=>document.body?.dataset.ready)!=="1"){
   const error=await page.evaluate(()=>document.querySelector("#loading")?.textContent??"");
   assert(!error?.includes("加载失败")&&Date.now()<deadline,error??"load timeout");
   await hold(175);
 }
 const ready=await waitState(q=>q.sample&&q.phase==="walk"&&Number.isFinite(q.s),30000,"normal world boot");
 if(inspection){
   assert.equal(ready.sample.openings,44);assert.equal(ready.sample.links,0);assert.equal(ready.sample.publicStation,false);
   assert.equal(ready.sample.closedNative.length,2);
   if(assembly){assert.equal(ready.assembled.externalLinks,0);assert.equal(ready.assembled.public,false);
      assert.equal(ready.assembled.joins.length,pine?7:5);assert.equal(ready.assembled.withdrawnQaStops.length,pine?13:9);
      if(pine){assert.equal(ready.assembled.pine.sha,"de59faea7ca3807e446881b45f65275c492ad406cc42148949ea82394454fae2");
         assert.match(ready.assembled.ext[1].id,/old-pine-north-exit-bore.closed-east$/);}
      assert(Math.abs(ready.assembled.metres-(pine?83.0550548:71.5425584))<.015);
      if(welded){const w=ready.assembled.weld;assert.equal(w.sha,"97497b3e65de73a3797a95454e6a8037ae0c842bdd87454da9b9ae785a50e0dd");
        assert.deepEqual(w.sharedOrigin,[238,17,147]);assert.equal(w.owners.length,4);assert.equal(w.replacedHeads,24);}}

 } else {assert.equal(ready.sample.cut,!negative);assert.equal(ready.sample.triangles,negative?0:61);}
 log("ordinary-synthetic-v2-load",{q:ready,region:fixture.position.region});
 assert(Math.hypot(...ready.p.map((a,i)=>a-dock.spawn[i]))<.25,"normal save restore must land on measured approach: "+JSON.stringify(ready.p));
 if(inspection&&onlyRoad){
   assert.equal(ready.board,false,"no public access or rail control on the original old road");
   await walk([254.122,132.12],.24,60000);
   await walk([256.579,132.297],.24,60000);
   const end=await walk([260.324,132.444],.24,60000);
   const back=await walk([dock.spawn[0],dock.spawn[2]],.31,90000);
   assert(walkHistory.every(([p,,collider])=>collider&&p[1]>23&&Math.abs(p[2]-132.2)<1.2));
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),saveKey),JSON.stringify(fixture));
   assert.deepEqual(report.faults,[]);
   log("old cw-main on foot both ways above the intact tunnel roof",{actualGroundedEnd:end.ground,p:end.p,back:back.p,samples:walkHistory});
   report.result="PASS original cw-main surface traversal retained over isolated bore";
   report.saveIsolation="original v2 untouched";
 } else {
 if(inspection){
   const descend=points.surfaceToDock.slice(bayRelief?36:1);
   for(const [j,p] of descend.entries()){
     const landed=await walk([p[0],p[2],p[1]],.125,22000);
     if(j%5===0||j===descend.length-1)log("shaft real touch descent step",{j,target:p,ground:landed.ground,p:landed.p});
   }
 }
 if(!ready.board) await walk([dock.center[0],dock.center[2]],.27,45000);
 await waitState(q=>q.board&&q.collider&&q.ground,30000,"ready at dry boarding pad");
 await by("board").tap();
 const seated=await waitState(q=>q.phase==="ride"&&!q.collider&&q.station===dock.id,50000,"actual cartridge rider transfer");
 log("same-native-cart-boarded",seated);
 if(!western&&!inspection)assert(!await by("auto").isVisible(),"closed sample must not expose auto or new route");
 if(pineBerthOnly){
   await by("exit").tap();
   const off=await waitState(q=>q.phase==="walk"&&q.collider&&q.ground,50000,"same physical berth safe dismount");
   assert(Math.abs(off.p[1]-dock.center[1])<.14);
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),saveKey),JSON.stringify(fixture));
   assert.deepEqual(report.faults,[]);
   log("physical berth dismount foothold",{off});
   report.result="PASS focused same-payload physical berth dismount";
   report.saveIsolation="original v2 untouched";
 } else if(inspection){
   const north=await drive("forward",q=>q.blocker==="m02.sample.physical-end-buffer"&&q.v===0,"actual sealed north bulkhead",180000);
   assert.equal(north.hit.name,"sample.physical-end-buffer");
   await by("exit").tap();await waitState(q=>q.exitRefused==="closed"&&q.phase==="ride"&&!q.collider,16000,"north face refused alighting");
   if(pine)await by("auto").tap();
   const south=await drive("back",q=>pine?q.station===dock.id&&q.v===0:q.blocker==="m02.sample.physical-west-buffer"&&q.v===0,"actual entire closed bore to south bulkhead",340000);
   if(!pine)assert.equal(south.hit.name,"sample.physical-west-buffer");
   assert(north.s-south.s>(pine?34:assembly?66:15.5)&&south.read.railChecks>200&&south.read.maxHeadError<.024);
   assert.equal(south.revision,seated.revision);
   if(!pine){
   await by("exit").tap();await waitState(q=>q.exitRefused==="closed"&&q.phase==="ride"&&!q.collider,16000,"south face refused alighting");
   await by("auto").tap();
   }
   const home=pine?south:await drive("forward",q=>q.station===dock.id&&q.v===0,"same native cart returned to engineering berth",310000);
   assert(Math.abs(home.s-seated.s)<.04&&home.revision===seated.revision);
   if(assembly){
     const j=Object.values(home.joins??{});assert.equal(j.length,pine?4:5);
     assert(j.every(x=>x.forward>0&&x.reverse>0&&x.native.proved),JSON.stringify(j));
   }
   await by("exit").tap();
   const off=await waitState(q=>q.phase==="walk"&&q.collider&&q.ground,50000,"native safe berth dismount");
   assert(Math.abs(off.p[1]-dock.center[1])<.14);
   if(process.env.WS_RETURN_SCREENSHOT==="1")try{await capture("native-inspection-berth");}catch(e){report.screenshotError=String(e);}
   if(relief){
     assert.equal(home.sample.wallRelief.length,4);
     if(bayRelief){
       assert.equal(home.sample.bayRelief,"m02.north.cw-main.inspection.bottom-bay");
       let walked=off;
       for(const target of points.dockToSurface.slice(0,6)){
         walked=await walk([target[0],target[2],target[1]],.155,25000);
       }
       assert(walked.collider&&walked.ground);
       log("preserved physical bay foot access after real dismount",{fixedFoot:off.p,walked:walked.p});
     }
     const c=home.clearance;assert((pine||c.passageForward>0&&c.passageReverse>0)&&c.bayForward>0&&c.bayReverse>0&&c.expectedStops>0);
     log("full native directional clearance readout and bay ownership",{clearance:c,off});
     assert(c.unexpected===0&&c.unprovedSteel===0,"unexpected real production clearance readout "+JSON.stringify(c));
     report.result=pine?"PASS exact same-cart protected pine engineering continuation, both added joins bidirectional, new outer cap CLOSED, returned to existing berth":assembly?"PASS exact dry occupied North assembly, five real seams both ways; outer stops CLOSED":"PASS relief; native two-way bore and bay have no unexpected blocking shapes";
   } else {
   const up=points.dockToSurface.slice(1);
   for(const [j,p] of up.entries()){
     const landed=await walk([p[0],p[2],p[1]],.125,23000);
     if(j%5===0||j===up.length-1)log("shaft real touch ascent step",{j,target:p,ground:landed.ground,p:landed.p});
   }
   const finish=await waitState(q=>q.ground&&q.collider&&q.phase==="walk"&&Math.abs(q.p[1]-dock.spawn[1])<.20,35000,"back on existing ground");
   assert(Math.hypot(finish.p[0]-dock.spawn[0],finish.p[2]-dock.spawn[2])<.28);
   log("original outdoor approach recaptured on foot",{off,finish});
   report.result="PASS isolated North engineering bore from real surface via service stairs, physical stops both ways, returned on foot";
   }
 }else if(western){
   assert(seated.sample.joinM>(valley?21.51:6.75)&&seated.sample.joinM<(valley?21.55:6.77)&&seated.s>seated.sample.joinM);
   if(valley)assert(seated.sample.valleyJoinM>14.75&&seated.sample.valleyJoinM<14.79);
   const stopped=await drive("back",q=>q.blocker==="m02.sample.physical-west-buffer"&&q.v===0,"west-approach-real-seam-to-physical-closure",260000);
   assert(stopped.s<3&&stopped.s>=stopped.sample.westCap&&stopped.sample.westCap+.85>=stopped.s);
   assert.equal(stopped.hit.name,"sample.physical-west-buffer");assert(stopped.join?.proved&&stopped.join.checks===16);
   await by("exit").tap();const refused=await waitState(q=>q.exitRefused==="closed"&&q.phase==="ride"&&!q.collider,16000,"west non-dock no dismount");
   log("west-closure-refuses-exit",refused);
   await by("auto").tap();
   const home=await drive("forward",q=>q.station===dock.id&&q.v===0,"same-train-manual-return-to-dry-test-pad",260000);
   assert(Math.abs(home.s-seated.s)<.05&&home.join.proved);
   if(valley)for(const id of ["valley-to-west","west-to-portal"]){
    const j=home.joins?.[id];
    assert(j?.forward&&j?.reverse&&j?.native?.proved&&j.native.checks===16,JSON.stringify(home.joins));
   }
   await by("exit").tap();
   const left=await waitState(q=>q.phase==="walk"&&q.collider&&q.ground,50000,"native safe dismount after west return");
   assert(Math.hypot(left.p[0]-dock.center[0],left.p[2]-dock.center[2])<.35);
   log("only-dry-dock-safe-dismount",left);
   report.result="PASS WEST INTERNAL JOIN; EXTERNAL ENDS CLOSED";
 }else if(negative){
   const stopped=await drive("forward",q=>q.blocker==="m02.visible.obstruction"&&q.v===0,"uncut-native-hill-blocked",210000);
   assert(stopped.hit?.name.startsWith("terrain."),JSON.stringify(stopped.hit));assert(stopped.s>dock.sM+.3&&stopped.s<18);assert(stopped.read.railChecks>=4);
   report.result="EXPECTED REJECTION";
 }else{
   const stopped=await drive("forward",q=>q.blocker==="m02.sample.physical-end-buffer"&&q.v===0,"spanning-bridge-throat-then-real-end-buffer",390000);
   assert(stopped.s>18&&stopped.s<=stopped.sample.cap&&stopped.sample.cap-stopped.s<.85);
   assert(stopped.read.railChecks>400&&stopped.read.maxHeadError<.024);
   await by("exit").tap();
   const refused=await waitState(q=>q.phase==="ride"&&!q.collider&&q.exitRefused==="closed",12000,"no dismount in the bore");
   log("closed-end-refuses-dismount",refused);
   if(process.env.WS_RETURN_EXPECT_CAMERA==="1"){
     assert(refused.camera?.clearAtEye&&refused.camera.range>=0&&refused.camera.room>=refused.camera.range);
     assert(refused.camera.view[0]>.94&&Math.hypot(...refused.camera.eye.map((a,i)=>a-refused.p[i]-(i===1?.59:0)))<.05);
   }
   try{await capture("real-closed-end");}catch(e){report.screenshotError=String(e);}
   const home=await drive("back",q=>q.station===dock.id&&q.v===0,"real-reverse-and-berth",420000);
   assert(home.actualFixedMotion[1]<.045);
   await by("exit").tap();
   const left=await waitState(q=>q.phase==="walk"&&q.collider&&q.ground,50000,"native safe dismount");
   assert(Math.hypot(left.p[0]-dock.center[0],left.p[2]-dock.center[2])<.35);
   log("only-dry-dock-safe-dismount",left);
   report.result="PASS";
 }
 }
 assert.equal(await page.evaluate(k=>localStorage.getItem(k),saveKey),JSON.stringify(fixture));
 assert.deepEqual(report.faults,[]);
 report.saveIsolation="original v2 untouched";
}catch(e){report.result="HOLD";report.error=String(e.stack??e);process.exitCode=1;}
finally{flush();await browser.close();}
