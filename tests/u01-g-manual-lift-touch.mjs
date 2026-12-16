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
const stage=process.env.WS_M02_TEMPLATE??"", negative=process.env.WS_M02_TEMPLATE_OBSTRUCTION==="1", through=process.env.WS_M02_THROUGH==="1";
assert(!through||!stage&&!negative);
const throughRoute=through?JSON.parse(read("studio/examples/m02/village-south-extension.route.json")):null;
const throughEarth=through?JSON.parse(read("studio/examples/m02/village-south-extension.earthwork.json")):null;
const dual=process.env.WS_M02_DUAL_TEST??"";
assert(["","jade","creekwind"].includes(dual)&&(!dual||through));
const jade=dual==="jade";
const fieldLift=process.env.WS_M02_LIFT_FIELD_SMOKE==="1";
const liftRide=process.env.WS_M02_LIFT_RIDE_SMOKE==="1";
const liftPinOnly=liftRide&&process.env.WS_M02_LIFT_PIN_FOCUSED==="1";
const autoTransfer=process.env.WS_U01_G_AUTO_LIFT==="1";
const fullUpper=false;
const liftMeadow=liftRide&&(fullUpper||process.env.WS_M02_LIFT_MEADOW_SMOKE==="1");
const liftNear=liftRide&&process.env.WS_M02_LIFT_RIDE_NEAR_STATION==="1";
const jointLift=process.env.WS_U01_G_MANUAL_LIFT==="1";
assert(jointLift&&jade&&liftRide&&liftPinOnly&&liftNear&&(!liftMeadow||fullUpper),"joint focused same-cart Web only");
const candidateSlot=jointLift?(autoTransfer?"windstars.u01-g-auto-lift-copy-v2.windstars.save.2":"windstars.u01-g-manual-lift-copy-v2.windstars.save.2"):liftRide?"windstars.m02-lift-ride.windstars.save.2":fieldLift?"windstars.m02-lift-field.windstars.save.2":dual?"windstars.m02-dual.windstars.save.2":through?"windstars.m02-through.windstars.save.2":"windstars.save.2";
assert(["","hillside","shore-span"].includes(stage)&&(!negative||stage));
const template=stage?JSON.parse(read("studio/examples/m02/"+stage+".ride.json")):undefined;
const earth=jade?JSON.parse(read("studio/examples/m02/jade-south.earthwork.json")):template??JSON.parse(read("studio/examples/m02/creekwind-south.earthwork.json"));
const route=jade?JSON.parse(read("studio/examples/m02/jade-south.route.json")):template??JSON.parse(read("studio/examples/m02/creekwind-south.route.json"));
const baseRegion=jade?"windstars.base.network.jade-valley":stage?"windstars.base.network.creekwind":"windstars.base.site.meadow";
const snapshot=JSON.parse(read(geo));
mkdirSync(out,{recursive:true,mode:0o700});
const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{const p=join(web,name);return statSync(p).isFile()?[{name,sha256:hash(read(p)),bytes:statSync(p).size}]:[]});
const report={schema:"windstars.m02.world-touch.v1",result:"HOLD",android:"NOT RUN",saveIsolation:"NOT RUN",
  source:{terrain:hash(read(geo)),route:hash(read("studio/examples/m02/creekwind-south.route.json")),
    earthwork:hash(read("studio/examples/m02/creekwind-south.earthwork.json")),web:hash(JSON.stringify(files)),files:files.length,
    bytes:files.reduce((n,f)=>n+f.bytes,0)},events:[],snapshots:{},faults:[]};
if(through){
 report.source.route=hash(read("studio/examples/m02/village-south-extension.route.json"));
 report.source.earthwork=hash(read("studio/examples/m02/village-south-extension.earthwork.json"));
 report.source.firstLineRoute=hash(read("studio/examples/m02/creekwind-south.route.json"));
 report.source.firstLineWorks=hash(read("studio/examples/m02/creekwind-south.earthwork.json"));
}
if(template){report.source.route=hash(read("studio/examples/m02/"+stage+".ride.json"));
  report.source.earthwork=hash(read("studio/examples/m02/terrain-reuse-results.json"));
  report.source.exactBuilderCase=stage;
}
if(dual){
 report.source.jadeRoute=hash(read("studio/examples/m02/jade-south.route.json"));
 report.source.jadeWorks=hash(read("studio/examples/m02/jade-south.earthwork.json"));
}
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
 const first=route.construction.stops[0].platform;
 const west=liftNear?route.construction.stops[1].platform.center.map((v,i)=>v+(i===1?.015:0)):liftRide?earth.dryGroundLinks[1].from.slice(0,3):fieldLift?[198,8.055,196]:jade?earth.dryGroundLinks[0].to.slice(0,3):dual?earth.dryGroundLinks[0].endXYZ:through?first.center.map((v,i)=>i===1?v+.015:v+1.88*first.tangent[i]):
   template?template.accessWitness[0].start:earth.dryGroundLinks[0].endXYZ;
 fixture=migrate({open:[0,1],found:[5,20]});
 fixture.clock.hour=10.35;fixture.clock.flow=false;
 Object.assign(fixture.prefs,{quality:0,adaptive:false,volume:0,blur:false,shake:false});
 fixture.position={region:baseRegion,layer:"L0",xyz:stage||jade?[...west]:[west[0],west[1]-ground(0,115),west[2]-115],yaw:0};
 report.stage=dual?"dual-"+dual:through?"open-world-village-south-through":stage||"open-world-first-line";report.negative=negative;
 if(template)report.template={portLinks:template.map.links.length,access:template.accessWitness.map(a=>[a.stopId,a.kind]),protected:template.protectedOld};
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
 return {lift:JSON.parse(d.m02LiftRide??"null"),x:ary("m02Cart")[0],s:+d.m02RailS,v:+d.m02Speed,p:ary("m02Player"),cart:ary("m02Cart"),
  sceneOwners:JSON.parse(d.m02DualTrains??"[]"),active:d.m02DualActive??null,phase:d.m02RidePhase,cruise:d.m02Cruise??null,board:d.m02CanBoard==="true",station:d.m02Station,ground:d.m02Feet==="true",
  collider:d.m02AvatarCollider==="true",target:d.m02Target??null,queries:+d.m02Queries,revision:+d.m02RideRevision,
  actualFixedMotion:ary("m02RailMotion"),seam:ary("m02SeamWitness"),blocker:d.m02Blocker??null,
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
const center=r=>[(r.left[0]+r.right[0])/2,(r.left[2]+r.right[2])/2];
const [vWest,vEast]=route.construction.stops;
const west={stopId:vWest.id,...earth.approaches.find(a=>a.stopId===vWest.id)},east={stopId:vEast.id,...earth.approaches.find(a=>a.stopId===vEast.id)};
const firstFoot=jade?earth.dryGroundLinks[0].to:template?template.accessWitness[0].start:earth.dryGroundLinks[0].endXYZ;
const fromNose=(id)=>{
 const s=template?.stairways.find(a=>a.stopId===id);
 if(template)return s?s.path.map(pos):[];
 const strip=earth.strips.find(s=>s.kind==="approach"&&s.stopId===id).rows;
 return [.25,.50,.75].map(u=>center(strip[Math.round(u*(strip.length-1))]));
};
const outboundRamp=(stop)=>stop.platformNose?[pos(stop.platformNose),...fromNose(stop.stopId),pos(stop.landAt)]:[];
const midM=template?template.seamsM.reduce((a,b)=>a+b,0)/template.seamsM.length:0;
const westGoals=[...(jade?[pos(west.landAt)]:[]),...outboundRamp(west).reverse(),pos(vWest.platform.center)];
const eastGoals=outboundRamp(east);
const isAt=(id)=>q=>q.station===id&&Math.abs(q.v)<1e-5;
async function boot(){
 await page.goto(origin+"/index.html",{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>document.body?.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:liftRide?240000:135000});
 const observed=await page.evaluate(()=>[document.body.dataset.ready,document.querySelector("#loading")?.textContent]);
 assert.equal(observed[0],"1",String(observed[1]));
}
async function loadedLiftJourney(){
 const field=await page.evaluate(()=>JSON.parse(document.querySelector('canvas[data-m02-lift-field]').dataset.m02LiftField));
 assert.deepEqual(field.physicalPorts,[true,true]);assert.equal(field.status,"ISOLATED_TOUCH_TRIAL");
 assert.deepEqual(field.hits,[]);
 if(jointLift){
   const joint=await page.evaluate(()=>{const d=document.querySelector("canvas[data-m02-lift-field]").dataset;
     return {mode:d.u01RailTransferMode,owners:JSON.parse(d.m02DualTrains),lake:d.m02LakeProtectedWater,jade:d.m02ProtectedWater};});
   assert.equal(joint.mode,"manual-same-vehicle");assert.equal(joint.owners.length,4);assert(joint.owners.some(x=>x[0]==="m02.silver-foothills"));
   assert(joint.jade&&joint.lake&&joint.jade!==joint.lake);
   assert.equal(joint.owners.filter(x=>x[0]==="m02.jade-west-return").length,1);
   assert.equal(joint.owners.some(x=>x[0]==="m02.creekwind-south"),false,"no duplicate upper cart");
   log("joint sole minecart, other three services and water seals",joint);
 }
 log("exact production shaft, fixed port probes",field);
 for(const goal of liftNear?[]:[...outboundRamp(east).reverse(),pos(vEast.platform.center)]){const q=await walk(goal,.42,85000);log("walked real access",{p:q.p,ground:q.ground});}
 await waitState(q=>q.board&&q.station===vEast.id,55000,"real Jade east station board");
 await by("board").tap();log("native seated",await waitState(q=>q.phase==="ride"&&q.lift,65000,"native seated"));
 const stationMenu=async(wanted)=>{
   await by("auto").tap();
   await page.locator('#m02-rail-controls [data-m02-picker="true"]').waitFor({state:"visible",timeout:45000});
   const selector="#m02-rail-controls [data-m02-destination]:visible";
   const offered=await page.locator(selector).evaluateAll(bs=>bs.map(b=>b.getAttribute("data-m02-destination")));
   assert.deepEqual(offered.sort(),[...wanted].sort(),"only stations on the physically same current side");
   assert.equal(await page.getByRole("button",{name:"自动驾驶",exact:true}).isVisible(),false);
   return offered;
 };
 if(liftMeadow){
   const offered=await stationMenu([vWest.id,vEast.id]);
   log("low side cannot plan Meadow before lift authority",{offered});
   await by("auto").tap();
 }
 const drive=async(key,pred,label)=>{
   const b=await by(key).boundingBox();assert(b);
   const samples=[];await event("touchStart",b.x+b.width/2,b.y+b.height/2);
   try{const q=await waitState(q=>{if(samples.length%50===0)log(label+" progress",{q});
     if(liftMeadow&&q.v===0&&q.blocker){log(label+" guarded stop",{q});throw Error("physical blockage: "+JSON.stringify(q));}
     return pred(q);},liftMeadow?800000:420000,label,samples);log(label,{q,n:samples.length});return q;}
   finally{await event("touchEnd");}
 };
 const travel=async(goal,heightM)=>{
   const orders=[];
   await waitState(q=>q.lift?.ready,55000,"fully contained, zero speed and explicit brake");
   await by("lift").tap();
   const v=await waitState(q=>{
     assert.notEqual(q.lift?.phase,"fault",JSON.stringify(q.lift));
     return q.lift?.phase==="transfer";
   },85000,"chocks/doors actually secure",orders);
   log("actual closed gates and transfer start",{q:v});
   assert.equal(v.lift.owner,v.lift.id);assert.deepEqual(v.lift.gate,[false,false]);
   assert.deepEqual(v.lift.pins,[false,false]);
   await by("forward").tap(); // no queued input survives moving custody
   await by("exit").tap(); // a mid-air exit must not reactivate the player capsule
   const refused=await state();
   assert.equal(refused.phase,"ride");assert.equal(refused.s,v.s);assert.equal(refused.collider,false);
   assert.equal(await by("lift").isVisible(),false);
   const end=await waitState(q=>{
     if(orders.length%80===0)log("lift moving toward "+goal,{q});
     assert.notEqual(q.lift?.phase,"fault",JSON.stringify(q.lift));
     return q.lift?.side===goal&&q.lift?.phase==="dock"&&q.lift?.permit;
   },600000,"arrive with correct port mechanically locked",orders);
   assert.equal(end.lift.id,v.lift.id);assert.equal(end.lift.owner,v.lift.id);
   if(liftPinOnly)assert.equal(end.lift.movingWithPin,0,"continuous native moving-frame pin count");
   assert.equal(end.s,v.s); assert.equal(end.v,0);assert.equal(end.phase,"ride");
   assert(Math.abs(end.lift.y-heightM)<.00001);
   assert(orders.every(q=>q.s===v.s&&q.phase==="ride"&&q.collider===false&&q.lift.id===v.lift.id));
   const carried=orders.filter(q=>q.lift.phase==="transfer");
   assert(carried.length>10);const error=Math.max(...carried.map(q=>Math.abs(q.p[1]-q.cart[1]-.999)));
   assert(error<.00004);
   log("same vehicle, complete physical loaded "+goal,{q:end,probes:orders.length,maxPassengerErrorM:error});
   return end;
 };
 if(autoTransfer){
   const started=await state();
   const liftSelector=by("lift");
   const select=async id=>{
     await by("auto").tap();
     await page.locator('[data-m02-destination="'+id+'"]').tap();
     const ready=await waitState(q=>q.target===id,35000,"accepted original real station");
     assert.equal(await liftSelector.isVisible(),false,"automatic plan does not offer a second lift invoker");
     return ready;
   };
   const lap=async(id,origin,goal)=>{
     const before=await select(id), frames=[];
     const stages=new Set();
     const end=await waitState(q=>{
       if(q.blocker||q.lift?.phase==="fault")throw Error("Actual auto lift blocked "+JSON.stringify(q));
       const stage=q.lift.side+"/"+q.lift.phase+(q.lift.phase==="transfer"&&q.lift.y>3&&q.lift.y<16?"-mid":"");
       if(!stages.has(stage)){stages.add(stage);log("auto "+stage,{target:id,s:q.s,cart:q.cart,p:q.p,shaft:q.lift});}
       return q.station===id&&q.v===0&&!q.target&&q.lift.side===goal;
     },900000,"fully automatic "+origin+" → "+goal,frames);
     log("actual auto named berth witnessed before full assertion", {target:id,end,stages:[...stages]});
     const carried=frames.filter(q=>q.lift.phase==="transfer"),
       docked=frames.find(q=>q.lift.side===goal&&q.lift.phase==="dock"&&q.lift.permit);
     assert(carried.length>10&&docked);
     assert.equal(docked.lift.pins[goal==="low"?0:1],true);
     assert.equal(docked.lift.movingWithPin,0);
     assert(frames.some(q=>q.lift.phase==="securing"&&q.v===0&&q.lift.deckFit&&q.lift.rider));
     assert(carried.every(q=>q.lift.id===before.lift.id&&q.lift.owner===before.lift.id&&q.phase==="ride"&&
       q.lift.custody==="deck"&&q.v===0&&Math.abs(q.lift.seam-q.s)<.00006&&Math.abs(q.p[1]-q.cart[1])<1.3&&
       q.lift.gate.every(x=>!x)&&q.lift.pins.every(x=>!x)));
     assert(Math.abs(end.lift.y-before.lift.y)>19.7299);
     assert.equal(end.lift.movingWithPin,0);
     log("exact production automatic loaded "+origin+" → "+goal,{end,docked,transferring:carried.length,frames:frames.length});
     return end;
   };
   const meadow="m02.east-meadow";
   const high=await lap(meadow,"low","high");
   assert(high.lift.movingSteps>1000);
   const low=await lap(vEast.id,"high","low");
   assert(low.lift.movingSteps>2000);
   assert(Math.abs(low.s-started.s)<.00006);
   assert.deepEqual(low.sceneOwners.slice(1),started.sceneOwners.slice(1));
   const saved=await page.evaluate(({candidateSlot,saveKey})=>({official:localStorage.getItem(saveKey),own:localStorage.getItem(candidateSlot),ordinary:localStorage.getItem("windstars.u01-g-copy-v2."+saveKey)}),{candidateSlot,saveKey});
   assert.equal(saved.official,JSON.stringify({...fixture,visits:["windstars.test.unmodified"]}));
   assert(saved.own);assert.equal(saved.ordinary,JSON.stringify({...fixture,visits:["windstars.test.prior-u01"]}));
   assert.deepEqual(report.faults,[]);
   report.result="PASS exact production browser touch, named-station automatic same occupied cart, both directions, actual lift and lock";
   report.saveIsolation="PASS original and ordinary U01 saves unchanged; auto lift separate";
   flush();return;
 }
 await drive("forward",q=>q.lift&&Math.abs(q.s-q.lift.seam)<.00007&&q.v===0,"actual low approach drives onto deck");
 const high=await travel("high",19.73);
 await drive("forward",q=>q.s>high.lift.joint[1]+2&&q.v>.2,"same cart physically exits high side");
 if(fullUpper){
   const meadow="m02.east-meadow", mid="m02.creekwind-sw", far=throughRoute.construction.stop.id;
   const offered=await stationMenu([meadow,mid,far]);
   assert.equal(field.commissionedHigh,"full-existing-three-stations");
   const select=async id=>{
     await page.locator('[data-m02-destination="'+id+'"]').tap();
     await waitState(q=>q.v===0&&q.target===id,85000,"accepted manual original station");
   };
   await select(far);
   const at=await drive("forward",isAt(far),"same cart reaches original South Field by real entire Creekwind track");
   assert(at.s-high.lift.joint[1]>160&&at.lift.id===high.lift.id);
   assert(at.seam[0]>100&&at.seam[1]<.023,"original six-point physical seam remained authorized");
   assert.deepEqual(at.sceneOwners.slice(1),JSON.parse(JSON.stringify(report.events[0].owners.slice(1))));
   const legSeam=at.seam[0];
   await by("exit").tap();
   const foot=await waitState(q=>q.phase==="walk"&&q.collider&&q.ground,85000,"South Field grounded dismount");
   assert(dist(pos(foot.p),pos(throughRoute.construction.stop.platform.center))<.16);
   await waitState(q=>q.board&&q.station===far,85000,"South Field can reboard same train");
   await by("board").tap();
   await waitState(q=>q.phase==="ride",85000,"same South Field carriage");
   await stationMenu([meadow,mid,far]);await select(mid);
   const back=await drive("back",isAt(mid),"same train physically reverses the seam to Creekwind southwest platform");
   assert(back.s<at.s-18&&back.lift.id===high.lift.id&&back.seam[0]>legSeam+80&&back.seam[1]<.023);
   await by("exit").tap();
   const midFoot=await waitState(q=>q.phase==="walk"&&q.collider&&q.ground,85000,"Creekwind southwest grounded dismount");
   assert.deepEqual(report.faults,[]);
   const saved=await page.evaluate(({candidateSlot,saveKey})=>({official:localStorage.getItem(saveKey),own:localStorage.getItem(candidateSlot),ordinary:localStorage.getItem("windstars.u01-g-copy-v2."+saveKey)}),{candidateSlot,saveKey});
   assert.equal(saved.official,JSON.stringify({...fixture,visits:["windstars.test.unmodified"]}));
   assert(saved.own);assert.equal(saved.ordinary,JSON.stringify({...fixture,visits:["windstars.test.prior-u01"]}));
   const own=JSON.parse(saved.own);
   assert.equal(own.position.region,"windstars.base.network.creekwind");
   assert.equal(own.position.layer,"L0");
   log("published original three stations, shared cart, fixed seam and preserved existing Creekwind ID",{offered,forwardSeam:at.seam,reverseSeam:back.seam,foot,midFoot,savedRegion:own.position.region});
   report.result="PASS exact U01 optional full original high-side service, same cart into South Field and through seam again";
   report.saveIsolation="PASS ordinary save untouched; dedicated optional session";
   flush();return;
 }
 // Controlled reversal after the full cart clears the high rail joint.
 await drive("back",q=>q.lift&&Math.abs(q.s-q.lift.seam)<.00007&&q.v===0,"same cart reverses and boards from high side");
 const low=await travel("low",0);
 const exitLow=await drive("back",q=>q.s<low.lift.joint[0]-2&&q.v<-.2,"same cart physically exits low side");
 if(jointLift){
   const bank="m02.jade-west-return.bank";
   const offered=await stationMenu([vWest.id,vEast.id,bank]);
   await page.locator('#m02-rail-controls [data-m02-destination="'+bank+'"]').tap();
   await waitState(q=>q.v===0&&q.target===bank,85000,"accepted physical west bank destination");
   const stop=await drive("back",isAt(bank),"same train drives Jade West span into the original terminal");
   assert.equal(stop.lift.id,high.lift.id);
   assert(stop.seam[0]>100&&stop.seam[1]<.023);
   assert(stop.sceneOwners.some(x=>x[0]==="m02.silver-foothills"&&x[2]===0));
   await by("exit").tap();
   const foot=await waitState(q=>q.phase==="walk"&&q.collider&&q.ground,85000,"physical west bank deck and exit");
   log("G west bank grounded and independent foothills untouched",{foot,offered});
 }
 if(liftPinOnly){
   assert.equal(exitLow.lift.movingWithPin,0);assert(exitLow.lift.movingSteps>2000);
   log("native full shaft pins remained retracted on all moving ticks",{
     checked:exitLow.lift.movingSteps,earlyPins:exitLow.lift.movingWithPin});
   assert.deepEqual(report.faults,[]);
   report.result="PASS focused production shaft both ways and actual pin/lock/no-motion ordering";
   report.saveIsolation="prior actual dismount and save tests reused; not repeated here";
   if(jointLift){
     const saved=await page.evaluate(({candidateSlot,saveKey})=>({official:localStorage.getItem(saveKey),own:localStorage.getItem(candidateSlot),ordinary:localStorage.getItem("windstars.u01-g-copy-v2."+saveKey)}),{candidateSlot,saveKey});
     assert.equal(saved.official,JSON.stringify({...fixture,visits:["windstars.test.unmodified"]}));
     assert(saved.own);assert.equal(saved.ordinary,JSON.stringify({...fixture,visits:["windstars.test.prior-u01"]}));
     report.saveIsolation="PASS original save untouched, separate manual-transfer session";
   }
   flush();return;
 }
 await drive("back",isAt(vWest.id),"park at original Jade west station");
 await by("exit").tap();await waitState(q=>q.phase==="walk"&&q.collider&&q.ground,65000,"safe native dismount");
 try{await capture("real-jade-loaded-return");}catch{}
 const saved=await page.evaluate(({candidateSlot,saveKey})=>({official:localStorage.getItem(saveKey),own:JSON.parse(sessionStorage.getItem(candidateSlot)),debug:typeof window.debug}),{candidateSlot,saveKey});
 assert.equal(saved.official,JSON.stringify({...fixture,visits:["windstars.test.unmodified"]}));
 assert.equal(saved.own.position.region,baseRegion);assert.equal(saved.own.position.layer,"L0");assert.equal(saved.debug,"undefined");
 assert.deepEqual(report.faults,[]);
 report.result="PASS two-way exact production Web loaded same-cart touch journey; no registered cross-region edge";
 report.saveIsolation="PASS old production save unchanged";
 flush();
}
try{
 await page.addInitScript(({saveKey,candidateSlot,through,dual,fixture})=>{
   if(location.origin!=="https://appassets.androidplatform.net")return;
   if(!sessionStorage.getItem(candidateSlot))sessionStorage.setItem(candidateSlot,JSON.stringify(fixture));
   if(through&&!sessionStorage.getItem(saveKey))sessionStorage.setItem(saveKey,JSON.stringify({...fixture,visits:["windstars.test.frozen-preview"]}));
   if(dual){
     for(const name of ["jade","through"]){
       const k="windstars.m02-"+name+"."+saveKey;
       if(!sessionStorage.getItem(k))sessionStorage.setItem(k,JSON.stringify({...fixture,visits:["windstars.test.prior-"+name]}));
     }
   }
   if(!localStorage.getItem("windstars.u01-g-copy-v2."+saveKey))localStorage.setItem("windstars.u01-g-copy-v2."+saveKey,JSON.stringify({...fixture,visits:["windstars.test.prior-u01"]}));
   if(!localStorage.getItem(saveKey))localStorage.setItem(saveKey,JSON.stringify({...fixture,visits:["windstars.test.unmodified"]}));
 },{saveKey,candidateSlot,through,dual,fixture});
 await boot();
 await loadedLiftJourney();
}catch(e){report.error=String(e.stack??e);flush();throw e;}
finally{await browser.close();}
