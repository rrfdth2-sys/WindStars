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
const obstructionOnly=process.env.WS_M02_RETURN_OBSTRUCTION_ONLY==="1";
const startMode=process.env.WS_M02_RETURN_START??"old-road";
assert(["old-road","old-platform-save"].includes(startMode));
const clockBudgetScale=Number(process.env.WS_M02_RETURN_WALL_SCALE??1);
assert(clockBudgetScale>=1&&clockBudgetScale<=12,"test wall-clock scale must be 1 to 12");
const web=resolve(paths),out=resolve(reportPath),geo=resolve(districtFile),origin="https://appassets.androidplatform.net";
const hash=b=>createHash("sha256").update(b).digest("hex");
const stage=process.env.WS_M02_TEMPLATE??"", negative=process.env.WS_M02_TEMPLATE_OBSTRUCTION==="1", through=process.env.WS_M02_THROUGH==="1";
assert(!through||!stage&&!negative);
const throughRoute=through?JSON.parse(read("studio/examples/m02/village-south-extension.route.json")):null;
const throughEarth=through?JSON.parse(read("studio/examples/m02/village-south-extension.earthwork.json")):null;
const dual=process.env.WS_M02_DUAL_TEST??"";
assert(["","jade","creekwind"].includes(dual)&&(!dual||through));
const jade=true;
const candidateSlot="windstars.m02-jade-return.windstars.save.2";
assert(["","hillside","shore-span"].includes(stage)&&(!negative||stage));
const template=stage?JSON.parse(read("studio/examples/m02/"+stage+".ride.json")):undefined;
const earth=jade?JSON.parse(read("studio/examples/m02/jade-south.earthwork.json")):template??JSON.parse(read("studio/examples/m02/creekwind-south.earthwork.json"));
const route=jade?JSON.parse(read("studio/examples/m02/jade-south.route.json")):template??JSON.parse(read("studio/examples/m02/creekwind-south.route.json"));
const baseRegion=jade?"windstars.base.network.jade-valley":stage?"windstars.base.network.creekwind":"windstars.base.site.meadow";
const snapshot=JSON.parse(read(geo));
mkdirSync(out,{recursive:true,mode:0o700});
const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{const p=join(web,name);return statSync(p).isFile()?[{name,sha256:hash(read(p)),bytes:statSync(p).size}]:[]});
const report={schema:"windstars.m02.world-touch.v1",result:"HOLD",android:"NOT RUN",saveIsolation:"NOT RUN",
  source:{terrain:hash(read(geo)),route:hash(read("studio/examples/m02/jade-south.route.json")),
    earthwork:hash(read("studio/examples/m02/jade-south.earthwork.json")),web:hash(JSON.stringify(files)),files:files.length,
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
 const west=jade?earth.dryGroundLinks[0].to.slice(0,3):dual?earth.dryGroundLinks[0].endXYZ:through?first.center.map((v,i)=>i===1?v+.015:v+1.88*first.tangent[i]):
   template?template.accessWitness[0].start:earth.dryGroundLinks[0].endXYZ;
 fixture=migrate({open:[0,1],found:[5,20]});
 fixture.clock.hour=10.35;fixture.clock.flow=false;
 Object.assign(fixture.prefs,{quality:0,adaptive:false,volume:0,blur:false,shake:false});
 const savedFoot=startMode==="old-platform-save"?[first.center[0]-1.52,first.center[1]+.015,first.center[2]]:west;
 fixture.position={region:baseRegion,layer:"L0",xyz:stage||jade?[...savedFoot]:[west[0],west[1]-ground(0,115),west[2]-115],yaw:0};
 report.stage=dual?"dual-"+dual:through?"open-world-village-south-through":stage||"open-world-first-line";report.negative=negative;
 if(template)report.template={portLinks:template.map.links.length,access:template.accessWitness.map(a=>[a.stopId,a.kind]),protected:template.protectedOld};
}catch(e){report.error=String(e.stack??e);flush();throw e;}
finally{delete globalThis.location;delete globalThis.sessionStorage;await vite.close();}
const cli=process.env.CHROMIUM_BIN??"/usr/bin/chromium";
const browser=await chromium.launch({
  executablePath:cli,headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader",
   "--disable-background-timer-throttling","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding"]});
const ctx=await browser.newContext({viewport:{width:720,height:405},deviceScaleFactor:.65,hasTouch:true,isMobile:true,serviceWorkers:"block"});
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
 return {x:ary("m02Cart")[0],s:+d.m02RailS,v:+d.m02Speed,p:ary("m02Player"),cart:ary("m02Cart"),
  sceneOwners:JSON.parse(d.m02DualTrains??"[]"),active:d.m02DualActive??null,phase:d.m02RidePhase,cruise:d.m02Cruise??null,board:d.m02CanBoard==="true",station:d.m02Station,ground:d.m02Feet==="true",
  collider:d.m02AvatarCollider==="true",target:d.m02Target??null,queries:+d.m02Queries,revision:+d.m02RideRevision,
  rawObstruction:d.m02BridgeObstruction?JSON.parse(d.m02BridgeObstruction):null,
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
  for(;Date.now()-start<ms*clockBudgetScale;){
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
 const time=Date.now()+timeout*clockBudgetScale;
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
 await page.waitForFunction(()=>document.body?.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:135000});
 const observed=await page.evaluate(()=>[document.body.dataset.ready,document.querySelector("#loading")?.textContent]);
 assert.equal(observed[0],"1",String(observed[1]));
}
const add=JSON.parse(read("studio/examples/m02/jade-west-return.geometry.json")),newWest=add.map.stops[0].id,oldWest=vWest.id,nSeam=add.measurements.lengthM;
report.source.addition=hash(read("studio/examples/m02/jade-west-return.geometry.json"));
report.stage="jade-west-return-isolated";report.clockBudgetScale=clockBudgetScale;report.startMode=startMode;const choose=async(id)=>{
 await by("auto").tap();await page.locator('[data-m02-mode="AUTO"]').tap();await page.locator('[data-m02-destination="'+id+'"]').tap();
};
try{
 await page.addInitScript(({fixture,saveKey,candidateSlot})=>{
  if(location.origin!=="https://appassets.androidplatform.net")return;
  if(!sessionStorage.getItem(candidateSlot))sessionStorage.setItem(candidateSlot,JSON.stringify(fixture));
  for(const k of ["windstars.m02-dual."+saveKey,"windstars.m02-through."+saveKey,saveKey]){
    if(!sessionStorage.getItem(k))sessionStorage.setItem(k,JSON.stringify({...fixture,visits:["windstars.test."+k]}));
  }
  if(!localStorage.getItem(saveKey))localStorage.setItem(saveKey,JSON.stringify({...fixture,visits:["windstars.test.official"]}));
 },{fixture,saveKey,candidateSlot});
 await boot();
 const initial=await state();
 assert(initial.ground&&initial.collider&&!initial.board);
 assert.equal(initial.station,oldWest);
 assert.equal(await page.locator("#m02-rail-controls").count(),1);
 assert.equal(await page.locator("#world").getAttribute("data-m02-closed-outer-port"),"m02.jade-west-return.future-west");
 assert(initial.protectedWater?.length===64&&initial.seam[0]>=6&&initial.seam[1]<=.023);
 log("ordinary old Jade save, outside boarding contact; one source cart and mounted seam",initial);
 for(const p of startMode==="old-platform-save"?[pos(vWest.platform.center)]:westGoals)await walk(p,.34);
 await waitState(q=>q.board,8000,"legacy platform has ordinary boarding");
 await by("board").tap();
 const inCart=await waitState(q=>q.phase==="ride"&&!q.collider,10000,"same normal seated cart");
 log("old Jade West real boarding",inCart);
 await choose(newWest);
 if(obstructionOnly){
  const q=await waitState(q=>!!q.rawObstruction&&q.blocker==="m02.visible.obstruction",35000,"original live collider ID near outbound rail seam");
  log("native unchanged shape cast recorded first obstruction",q);
  assert(q.rawObstruction.at&&Number.isFinite(q.rawObstruction.handle)&&q.rawObstruction.owner);
  report.result="DIAGNOSTIC_ONLY first native obstruction; no physical gates changed or route admitted";flush();
 }else{
 const outbound=[];
 await waitState(q=>q.target===newWest&&q.s<nSeam-.07&&q.v<-.13,28000,"cross old to new geometry beyond seam",outbound);
 log("outbound crossed physical Jade West track seam",outbound.at(-1));
 await by("exit").tap();
 const mid=await waitState(q=>q.phase==="ride"&&q.v===0,15000,"midspan or midline exit brakes and keeps same rider");
 assert(!mid.collider&&mid.station==="");log("negative: an exit request away from stations did not teleport onto the bridge",mid);
 await choose(newWest);
 const arrived=await waitState(isAt(newWest),110000,"arrive West Bank at surveyed berth",outbound);
 assert(!arrived.blocker&&arrived.actualFixedMotion[1]<=.052);
 assert(Math.abs(arrived.s-(nSeam-add.map.stops[0].sM))<.045);
 log("west bank secured, no claim beyond closed western track",arrived);
 const back=await by("back").boundingBox();assert(back,"visible reverse at terminal");
 const clickPoint=[back.x+back.width/2,back.y+back.height/2];
 assert.equal(await page.locator('[data-m02-destination="m02.jade-west-return.future-west"]').count(),0);
 await event("touchStart",...clickPoint);await hold(1600);
 const denied=await state();await event("touchEnd");
 assert.equal(denied.station,newWest);assert.equal(denied.v,0);
 assert(Math.abs(denied.s-arrived.s)<.005);
 log("negative: pressed real reverse at closed west terminal; same cart held on surveyed berth",denied);
 await by("exit").tap();
 const dock=await waitState(q=>q.phase==="walk"&&q.ground&&q.collider,10000,"west safe landing");
 assert(dist(pos(dock.p),[141.03,201.60])<.17);log("west dismount onto audited deck",dock);
 for(const [x,z,t] of [[142.53,201.6,.19],[142.53,200.28,.20],[138.82,200.28,.20],[139.475,196,.24]])await walk([x,z],t,18000);
 const oldRoad=await state();assert(oldRoad.ground&&oldRoad.collider&&!oldRoad.board&&oldRoad.p[1]<8.18);
 log("walked from west deck onto actual jade-lane",oldRoad);
 for(const [x,z,t] of [[138.82,200.28,.18],[142.53,200.28,.22],[142.53,201.60,.22],[141.03,201.60,.35]])await walk([x,z],t,18000);
 await waitState(q=>q.board,9500,"west reboard only on owned dock");
 await by("board").tap();await waitState(q=>q.phase==="ride",10000,"board same cart at new west berth");
 await choose(oldWest);
 const inbound=[];
 await waitState(q=>q.target===oldWest&&q.s>nSeam+.07&&q.v>.13,40000,"cross new to old geometry beyond seam",inbound);
 log("inbound crossed physical Jade West track seam",inbound.at(-1));
 const returned=await waitState(isAt(oldWest),35000,"return to original stable Jade West station",inbound);
 assert(!returned.blocker&&Math.abs(returned.s-(nSeam+3.6))<.045&&returned.actualFixedMotion[1]<=.052);
 assert(!outbound.some(q=>q.blocker)&&!inbound.some(q=>q.blocker));
 await by("exit").tap();
 const finish=await waitState(q=>q.phase==="walk"&&q.collider&&q.ground,10000,"old platform release returned ordinary movement");
 assert(dist(pos(finish.p),pos(vWest.platform.center))<.16);
 const store=await page.evaluate(({saveKey,candidateSlot})=>({official:JSON.parse(localStorage.getItem(saveKey)),own:JSON.parse(sessionStorage.getItem(candidateSlot)),prior:["windstars.m02-dual."+saveKey,"windstars.m02-through."+saveKey,saveKey].map(k=>JSON.parse(sessionStorage.getItem(k))),debug:typeof window.debug}),{saveKey,candidateSlot});
 assert.deepEqual(store.official,{...fixture,visits:["windstars.test.official"]});
 assert.deepEqual(store.prior,["windstars.m02-dual."+saveKey,"windstars.m02-through."+saveKey,saveKey].map(k=>({...fixture,visits:["windstars.test."+k]})));
 assert.equal(store.own.position.region,baseRegion);assert.equal(store.own.position.layer,"L0");assert.equal(store.debug,"undefined");
 assert.equal(await page.locator("#m02-rail-controls").count(),1);
 report.walkTouchSamples=walkHistory.length;report.reverseSamples=outbound.length;report.forwardSamples=inbound.length;
 report.saveIsolation="PASS old v2 slots byte-identical, no position injected after first boot";
 assert.deepEqual(report.faults,[]);log("single original cart returned; original player save custody preserved",finish);
 report.result="PASS isolated native Web touch both directions, west bank access and rejected midline exit; no full network loop";flush();
 }
}catch(e){report.error=String(e.stack??e);report.walkTail=walkHistory.slice(-8);try{report.lastState=await state();}catch{}flush();throw e;}
finally{await browser.close();}
