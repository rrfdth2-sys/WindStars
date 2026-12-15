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
const earth=JSON.parse(read("studio/examples/m02/creekwind-south.earthwork.json"));
const route=JSON.parse(read("studio/examples/m02/creekwind-south.route.json"));
const snapshot=JSON.parse(read(geo));
mkdirSync(out,{recursive:true,mode:0o700});
const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{const p=join(web,name);return statSync(p).isFile()?[{name,sha256:hash(read(p)),bytes:statSync(p).size}]:[]});
const report={schema:"windstars.m02.world-touch.v1",result:"HOLD",android:"NOT RUN",saveIsolation:"NOT RUN",
  source:{terrain:hash(read(geo)),route:hash(read("studio/examples/m02/creekwind-south.route.json")),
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
 const west=earth.dryGroundLinks[0].endXYZ;
 fixture=migrate({open:[0,1],found:[5,20]});
 fixture.clock.hour=10.35;fixture.clock.flow=false;
 Object.assign(fixture.prefs,{quality:0,adaptive:false,volume:0,blur:false,shake:false});
 fixture.position={region:"windstars.base.site.meadow",layer:"L0",xyz:[west[0],west[1]-ground(0,115),west[2]-115],yaw:0};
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
  phase:d.m02RidePhase,board:d.m02CanBoard==="true",station:d.m02Station,ground:d.m02Feet==="true",
  collider:d.m02AvatarCollider==="true",target:d.m02Target??null,queries:+d.m02Queries,revision:+d.m02RideRevision,
  actualFixedMotion:ary("m02RailMotion"),label:document.querySelector("#m02-rail-controls output")?.textContent};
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
const west=earth.approaches.find(a=>a.stopId==="m02.east-meadow");
const east=earth.approaches.find(a=>a.stopId==="m02.creekwind-sw");
const vWest=route.construction.stops.find(s=>s.id===west.stopId),vEast=route.construction.stops.find(s=>s.id===east.stopId);
const westPad=earth.strips.find(s=>s.kind==="approach"&&s.stopId===west.stopId).rows;
const eastPad=earth.strips.find(s=>s.kind==="approach"&&s.stopId===east.stopId).rows;
const fromNose=(strip)=>[.25,.50,.75].map(u=>center(strip[Math.round(u*(strip.length-1))]));
const isAt=(id)=>q=>q.station===id&&Math.abs(q.v)<1e-5;
async function boot(){
 await page.goto(origin+"/index.html",{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>document.body?.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:135000});
 const observed=await page.evaluate(()=>[document.body.dataset.ready,document.querySelector("#loading")?.textContent]);
 assert.equal(observed[0],"1",String(observed[1]));
}
try{
 await page.addInitScript(({saveKey,fixture})=>{
   if(location.origin!=="https://appassets.androidplatform.net")return;
   if(!sessionStorage.getItem(saveKey))sessionStorage.setItem(saveKey,JSON.stringify(fixture));
   if(!localStorage.getItem(saveKey))localStorage.setItem(saveKey,JSON.stringify({...fixture,visits:["windstars.test.unmodified"]}));
 },{saveKey,fixture});
 await boot();
 const initial=await state();
 log("ordinary old-region save boot",initial);
 assert.equal(initial.phase,"walk");assert(initial.collider);assert(!initial.board);
 assert(dist(pos(where(initial)),pos(earth.dryGroundLinks[0].endXYZ))<.18);
 await capture("01-west-on-foot");
 for(const g of [pos(west.landAt),...fromNose(westPad).reverse(),pos(west.platformNose),pos(vWest.platform.center)]){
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
 await waitState(q=>q.target===east.stopId&&q.x>249,40000,"normal auto traverses world seam",observations);
 log("real x248 boundary crossed",observations.at(-1));
 await capture("03-crossing-east");
 const beforeDisembark=await waitState(isAt(east.stopId),110000,"real east platform arrival",observations);
 assert(beforeDisembark.queries>10);
 assert(observations.every((q,i,a)=>i===0||q.s>=a[i-1].s-.015));
 // A screenshot may delay the next wall-clock observation for several
 // seconds. Verify actual host steps, not the spacing of observation polls.
 assert(beforeDisembark.actualFixedMotion[0]>1150);
 assert(beforeDisembark.actualFixedMotion[1]<=.052);
 log("arrived east with continuous fixed steps",beforeDisembark);
 assert.equal(await page.evaluate(k=>JSON.parse(sessionStorage.getItem(k)).position.region,saveKey),"windstars.base.site.meadow");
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
 for(const g of [pos(east.platformNose),...fromNose(eastPad),pos(east.landAt),pos(earth.dryGroundLinks[1].endXYZ)]){
  log("east approaches real village path",await walk(g,.42));
 }
 await capture("06-actual-village-path");
 for(const g of [pos(east.landAt),...fromNose(eastPad).reverse(),pos(east.platformNose),pos(vEast.platform.center)]){
  log("east return to boarding",await walk(g,.42));
 }
 await waitState(q=>q.board,8500,"east reboard");
 await by("board").tap();
 await waitState(q=>q.phase==="ride",8500,"east seat");
 await by("auto").tap();
 const reverse=[];
 await waitState(q=>q.target===west.stopId&&q.v<-.25,15000,"direction-relative reverse from east",reverse);
 log("local bounded westbound",reverse.at(-1));
 await waitState(isAt(west.stopId),225000,"real west repeat route",reverse);
 assert(reverse.every(q=>q.v>=-1.251));assert(reverse.some(q=>q.x<248));
 await by("exit").tap();
 const home=await waitState(q=>q.phase==="walk"&&q.collider&&q.ground,8500,"returned to exact west platform");
 assert(dist(pos(home.p),pos(vWest.platform.center))<.13);log("home platform",home);
 const active=await page.evaluate(k=>({official:JSON.parse(localStorage.getItem(k)),candidate:JSON.parse(sessionStorage.getItem(k)),
  raw:localStorage.getItem(k),dev:typeof window.debug,trial:sessionStorage.getItem("windstars.studio.trial.2")}),saveKey);
 assert.deepEqual(active.official,{...fixture,visits:["windstars.test.unmodified"]});
 assert.equal(active.raw,JSON.stringify({...fixture,visits:["windstars.test.unmodified"]}));
 assert.deepEqual(active.candidate.stars,fixture.stars);
 assert.equal(active.candidate.position.region,"windstars.base.site.meadow");assert.equal(active.candidate.position.layer,"L0");
 assert.deepEqual([active.dev,active.trial],["undefined",null]);
 const before=home.p;await boot();
 const after=await waitState(q=>q.phase==="walk"&&q.ground&&q.collider,8500,"cold-start platform save");
 assert(Math.hypot(...after.p.map((x,i)=>before[i]-x))<.05);
 report.walkTouchSamples=walkHistory.length;report.forwardSamples=observations.length;report.reverseSamples=reverse.length;
 report.saveIsolation="PASS canonical v2 session with same old-world region, official data bytes untouched; no carriage pose persisted";
 assert.deepEqual(report.faults,[]);report.result="PASS actual scoped isolated L2 M02 World touch";flush();
}catch(e){report.error=String(e.stack??e);report.walkTail=walkHistory.slice(-8);flush();try{await capture("HOLD");}catch{}throw e;}
finally{await browser.close();}
