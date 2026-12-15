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
const stage=process.env.WS_M02_TEMPLATE??"", negative=process.env.WS_M02_TEMPLATE_OBSTRUCTION==="1";
assert(["","hillside","shore-span"].includes(stage)&&(!negative||stage));
const jade=process.env.WS_M02_JADE==="1";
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
if(template){report.source.route=hash(read("studio/examples/m02/"+stage+".ride.json"));
  report.source.earthwork=hash(read("studio/examples/m02/terrain-reuse-results.json"));
  report.source.exactBuilderCase=stage;
}
if(jade){report.source.route=hash(read("studio/examples/m02/jade-south.route.json"));report.source.earthwork=hash(read("studio/examples/m02/jade-south.earthwork.json"));}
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
 const west=jade?earth.dryGroundLinks[0].to.slice(0,3):template?template.accessWitness[0].start:earth.dryGroundLinks[0].endXYZ;
 fixture=migrate({open:[0,1],found:[5,20]});
 fixture.clock.hour=10.35;fixture.clock.flow=false;
 Object.assign(fixture.prefs,{quality:0,adaptive:false,volume:0,blur:false,shake:false});
 fixture.position={region:baseRegion,layer:"L0",xyz:stage||jade?[...west]:[west[0],west[1]-ground(0,115),west[2]-115],yaw:0};
 report.stage=jade?"jade-south-isolated":stage||"open-world-first-line";report.negative=negative;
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
const saveKey="windstars.save.2",candidateKey=jade?"windstars.m02-jade."+saveKey:saveKey,hold=ms=>new Promise(r=>setTimeout(r,ms));
const state=()=>page.locator("#world").evaluate(c=>{
 const d=c.dataset, ary=k=>d[k]?.split(",").map(Number)??[];
 return {x:ary("m02Cart")[0],s:+d.m02RailS,v:+d.m02Speed,p:ary("m02Player"),cart:ary("m02Cart"),
  phase:d.m02RidePhase,board:d.m02CanBoard==="true",station:d.m02Station,ground:d.m02Feet==="true",
  collider:d.m02AvatarCollider==="true",target:d.m02Target??null,queries:+d.m02Queries,revision:+d.m02RideRevision,
  actualFixedMotion:ary("m02RailMotion"),seam:ary("m02SeamWitness"),blocker:d.m02Blocker??null,
  protectedWater:d.m02ProtectedWater??null,buildWaterBridge:d.m02WaterBridge??null,line:d.m02JadeLine??null,oldColliders:+(d.m02JadeOldColliders??0),label:document.querySelector("#m02-rail-controls output")?.textContent};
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
const westGoals=[...outboundRamp(west).reverse(),pos(vWest.platform.center)];
const eastGoals=outboundRamp(east);
const isAt=(id)=>q=>q.station===id&&Math.abs(q.v)<1e-5;
async function boot(){
 await page.goto(origin+"/index.html",{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>document.body?.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:135000});
 const observed=await page.evaluate(()=>[document.body.dataset.ready,document.querySelector("#loading")?.textContent]);
 assert.equal(observed[0],"1",String(observed[1]));
}
try{
 await page.addInitScript(({saveKey,candidateKey,fixture,jade})=>{
   if(location.origin!=="https://appassets.androidplatform.net")return;
   if(!sessionStorage.getItem(candidateKey))sessionStorage.setItem(candidateKey,JSON.stringify(fixture));
   if(jade&&!sessionStorage.getItem(saveKey))sessionStorage.setItem(saveKey,JSON.stringify({...fixture,visits:["windstars.test.frozen-preview"]}));
   if(!localStorage.getItem(saveKey))localStorage.setItem(saveKey,JSON.stringify({...fixture,visits:["windstars.test.unmodified"]}));
 },{saveKey,candidateKey,fixture,jade});
 await boot();
 const initial=await state();
 log("ordinary old-region save boot",initial);
 assert.equal(initial.phase,"walk");assert(initial.collider);assert(!initial.board);
 assert(dist(pos(where(initial)),pos(firstFoot))<.18);
 if(jade){
   assert.equal(initial.line,"m02.jade-south.level");assert(initial.oldColliders>0);assert(/^[a-f0-9]{64}$/.test(initial.protectedWater));
   const checkRoad=async(p,reverse=false)=>{
    const a=earth.approaches.find(x=>x.stopId===p.id),l=earth.dryGroundLinks.find(x=>x.stopId===p.id);
    const vec=[pos(l.to),pos(a.landAt),...fromNose(p.id).reverse(),pos(a.platformNose),pos(p.platform.center)];
    if(reverse)vec.reverse();
    for(const g of vec){
      const q=await walk(g,.37);
      assert(q.ground&&q.collider&&q.line===initial.line&&q.protectedWater===initial.protectedWater);
      log("native route endpoint walk",{id:p.id,reverse,p:q.p});
    }
   };
   const board=async()=>{await waitState(q=>q.board,8500,"supported physical boarding");await by("board").tap();await waitState(q=>q.phase==="ride",9000,"seated");};
   const exit=async()=>{await by("exit").tap();return waitState(q=>q.phase==="walk"&&q.ground&&q.collider,13000,"normal native walking");};
   await checkRoad(vWest);await board();
   await by("auto").tap();
   const go=[];
   const there=await waitState(isAt(vEast.id),110000,"Jade east goal actual motion",go);
   assert(Math.abs(there.s-27.9)<.04&&there.actualFixedMotion[1]<=.052&&go.some(q=>q.v>.5));
   log("Jade east berth",there);await capture("jade-east-arrival");
   await page.locator("#map").tap();await page.locator("#chartIndex").tap();
   const m=page.locator("canvas[data-m02-rail]");
   await m.waitFor({state:"visible",timeout:14000});
   assert.equal(await m.getAttribute("data-m02-rail"),"2/1/1");
   await capture("jade-independent-atlas");await page.locator("#close").tap();
   await exit();await checkRoad(vEast,true);await checkRoad(vEast);await board();
   await by("auto").tap();
   const back=[];
   const home=await waitState(isAt(vWest.id),155000,"Jade bounded reverse",back);
   assert(Math.abs(home.s-3.6)<.04&&back.some(q=>q.v<-.35)&&back.every(q=>q.v>=-1.251));
   log("Jade west berth",home);await exit();await checkRoad(vWest,true);await capture("jade-original-road-return");
   const stores=await page.evaluate(({saveKey,candidateKey})=>({
      official:localStorage.getItem(saveKey),previous:sessionStorage.getItem(saveKey),
      reserved:JSON.parse(sessionStorage.getItem(candidateKey)),
   }),{saveKey,candidateKey});
   assert.equal(stores.official,JSON.stringify({...fixture,visits:["windstars.test.unmodified"]}));
   assert.equal(stores.previous,JSON.stringify({...fixture,visits:["windstars.test.frozen-preview"]}));
   assert.equal(stores.reserved.position.region,baseRegion);assert.equal(stores.reserved.position.layer,"L0");
   await boot();const an=await state();assert(an.ground&&an.collider&&an.line===initial.line);
   assert(Math.abs(an.s-3.6)<.002);
   assert.deepEqual(report.faults,[]);
   report.result="PASS Jade South in native Web with old road both ends";report.saveIsolation="PASS existing Jade L0 and untouched previous/ordinary save bytes";
   report.forwardSamples=go.length;report.reverseSamples=back.length;report.walkTouchSamples=walkHistory.length;flush();
 }else{

 if(template){
  assert.equal(initial.protectedWater,template.protectedOld.totalSamples+"/"+template.protectedOld.wetSamples);
  assert.equal(initial.buildWaterBridge,stage==="shore-span"?"1":"0");
 }
 await capture("01-west-on-foot");
 for(const g of westGoals){
  log("west approach",await walk(g,.39));
 }
 const board=await waitState(q=>q.board,5500,"west-supported boarding admission");
 assert(board.collider&&board.ground);log("west true fixture reached",board);
 await by("board").tap();
 const seated=await waitState(q=>q.phase==="ride",10000,"board through actual ground/collider");
 assert(!seated.collider);log("sat in real cart",seated);
 const ui=await page.evaluate(()=>[getComputedStyle(document.getElementById("skills")).display,
  getComputedStyle(document.getElementById("touch")).display,
  getComputedStyle(document.querySelector('[data-m02="auto"]')).whiteSpace,
  [...document.querySelectorAll("#m02-rail-controls button:not([hidden])")].map(b=>b.getBoundingClientRect().toJSON())]);
 assert.deepEqual(ui.slice(0,3),["none","none","nowrap"]);
 assert(ui[3].every(b=>b.height>=43.9&&b.left>=0&&b.right<=720&&b.bottom<=405));
 log("clean seated touch controls",{buttons:ui[3].length,left:ui[3][0].left,right:ui[3].at(-1).right});
 await capture("02-west-seated");
 if(negative){
  await by("auto").tap();
  const stop=await waitState(q=>q.blocker==="m02.visible.obstruction"&&q.v===0,22000,"actual locked construction obstruction intercepted");
  assert(stop.s<template.seamsM[0]-.45&&stop.v===0);
  assert(stop.label.includes("实体障碍"));await hold(1200);
  const after=await state();assert.equal(after.s,stop.s);assert.equal(after.v,0);
  log("physical barrier refused route while driving",after);
  await capture("03-real-seam-obstruction");
  report.result="PASS real template obstruction refused";assert.deepEqual(report.faults,[]);flush();
 }else{
 const btn=await by("forward").boundingBox();assert(btn);
 await event("touchStart",btn.x+btn.width*.5,btn.y+btn.height*.5);
 await waitState(q=>q.s>vWest.sM+.48&&q.v>.35,12000,"forward touch");
 await event("touchEnd");
 const s0=await state();const coast=await waitState(q=>q.s>s0.s+.25,8000,"release coasts");
 log("manual acceleration and lift-finger coast",{pressed:s0,released:coast});
 await by("exit").tap();
 let seatedStop=await waitState(q=>q.phase==="ride"&&q.v===0,11000,"non-platform exit safely brakes");
 assert(!seatedStop.collider&&seatedStop.station==="");
 log("midline exit held safely",seatedStop);
 await by("auto").tap();
 const observations=[];
 await waitState(q=>q.target===east.stopId&&(template?q.s>midM:q.x>249),46000,"normal auto traverses measured seam",observations);
 log(template?"verified template joint crossed":"real x248 boundary crossed",observations.at(-1));
 await capture("03-crossing-east");
 const beforeDisembark=await waitState(isAt(east.stopId),110000,"real east platform arrival",observations);
 assert(beforeDisembark.queries>10);
 assert(observations.every((q,i,a)=>i===0||q.s>=a[i-1].s-.015));
 // A screenshot may delay the next wall-clock observation for several
 // seconds. Verify actual host steps, not the spacing of observation polls.
 assert(beforeDisembark.actualFixedMotion[0]>Math.floor((vEast.sM-vWest.sM)/.052*.9));
 assert(beforeDisembark.actualFixedMotion[1]<=.052);
 if(template)assert(beforeDisembark.seam[0]>=template.seamsM.length*6&&beforeDisembark.seam[1]<=.023);
 log("arrived east with continuous fixed steps",beforeDisembark);
 assert.equal(await page.evaluate(k=>JSON.parse(sessionStorage.getItem(k)).position.region,saveKey),baseRegion);
 const boardAtlas=await page.locator("#map").boundingBox();assert(boardAtlas);await page.locator("#map").tap();await page.locator("#chartIndex").tap();
 await page.locator("canvas[data-m02-rail]").waitFor({state:"visible",timeout:14000});
 const counts=await page.locator("canvas[data-m02-rail]").getAttribute("data-m02-rail");log("existing map draws World-coordinate actual rail", {counts});
 const [stops,spans,vehicles]=counts.split("/").map(Number);
 assert.equal(stops,2);assert(spans>=1&&spans<=route.map.runs[0].edges.length);assert.equal(vehicles,1);
 await capture("04-world-map");
 await page.locator("#close").tap();
 await by("exit").tap();
 const unseated=await waitState(q=>q.phase==="walk"&&q.collider&&q.ground,13000,"east dismount verified native floor");
 assert(dist(pos(unseated.p),pos(vEast.platform.center))<.15);log("east actual platform regained ordinary walking",unseated);
 assert(await page.locator("#skills").isVisible());assert(await page.locator("#stick").isVisible());
 await capture("05-east-on-foot");
 if(eastGoals.length){
  const end=earth.dryGroundLinks.find(l=>l.stopId===east.stopId).endXYZ;
  for(const g of [...eastGoals,pos(end)])log("east approaches real dry ground",await walk(g,.42));
  await capture("06-actual-village-path");
  for(const g of [...eastGoals].reverse().concat([pos(vEast.platform.center)]))log("east return to boarding",await walk(g,.42));
 }else{
  const dock=template.accessWitness[1];assert.equal(dock.kind,"DOCK_ONLY");
  // Demonstrate real movement on the reversible test dock; do not claim
  // that this raised dry dock is linked to an existing pedestrian route.
  await walk(pos(dock.start),.42);await walk(pos(vEast.platform.center),.42);
  report.restraints="Natural access beyond the trial dock remains HOLD";
 }
 await waitState(q=>q.board,8500,"east reboard");
 await by("board").tap();
 await waitState(q=>q.phase==="ride",8500,"east seat");
 await by("auto").tap();
 const reverse=[];
 await waitState(q=>q.target===west.stopId&&q.v<-.25,15000,"direction-relative reverse from east",reverse);
 log("local bounded westbound",reverse.at(-1));
 await waitState(isAt(west.stopId),225000,"real west repeat route",reverse);
 assert(reverse.every(q=>q.v>=-1.251));assert(reverse.some(q=>template?q.s<Math.min(...template.seamsM):q.x<248));
 await by("exit").tap();
 const home=await waitState(q=>q.phase==="walk"&&q.collider&&q.ground,8500,"returned to exact west platform");
 assert(dist(pos(home.p),pos(vWest.platform.center))<.13);log("home platform",home);
 const active=await page.evaluate(k=>({official:JSON.parse(localStorage.getItem(k)),candidate:JSON.parse(sessionStorage.getItem(k)),
  raw:localStorage.getItem(k),dev:typeof window.debug,trial:sessionStorage.getItem("windstars.studio.trial.2")}),saveKey);
 assert.deepEqual(active.official,{...fixture,visits:["windstars.test.unmodified"]});
 assert.equal(active.raw,JSON.stringify({...fixture,visits:["windstars.test.unmodified"]}));
 assert.deepEqual(active.candidate.stars,fixture.stars);
 assert.equal(active.candidate.position.region,baseRegion);assert.equal(active.candidate.position.layer,"L0");
 assert.deepEqual([active.dev,active.trial],["undefined",null]);
 const before=home.p;await boot();
 const after=await waitState(q=>q.phase==="walk"&&q.ground&&q.collider,8500,"cold-start platform save");
 assert(Math.hypot(...after.p.map((x,i)=>before[i]-x))<.05);
 report.walkTouchSamples=walkHistory.length;report.forwardSamples=observations.length;report.reverseSamples=reverse.length;
 report.saveIsolation="PASS canonical v2 session with same old-world region, official data bytes untouched; no carriage pose persisted";
 assert.deepEqual(report.faults,[]);report.result=template?"PASS actual scoped L2 M02 engineering sample drive":"PASS actual scoped isolated L2 M02 World touch";flush();
 }
 }
}catch(e){report.error=String(e.stack??e);report.walkTail=walkHistory.slice(-8);flush();try{await capture("HOLD");}catch{}throw e;}
finally{await browser.close();}
