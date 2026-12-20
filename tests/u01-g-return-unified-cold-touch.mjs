/* Read-only closed production-world smoke. No driver or staged save mutation after boot. */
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
const candidateSlot="windstars.u01-g-return-cold-copy-v2.windstars.save.2";
const snapshot=JSON.parse(read(geo)),liftRide=true;
const footpath=true;
const pathStart=[254.12,132.12];
mkdirSync(out,{recursive:true,mode:0o700});
const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{const p=join(web,name);return statSync(p).isFile()?[{name,sha256:hash(read(p)),bytes:statSync(p).size}]:[]});
const report={schema:"windstars.m02.world-touch.v1",result:"HOLD",android:"NOT RUN",saveIsolation:"NOT RUN",
  source:{closed:hash(read(join(web,"v01f/return-closed.json"))),terrain:hash(read(geo)),route:hash(read("studio/examples/m02/creekwind-south.route.json")),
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
 fixture.position={region:footpath?"windstars.base.network.creekwind":"windstars.base.site.meadow",layer:"L0",xyz:footpath?foot:[foot[0],foot[1]-ground(0,115),foot[2]-115],yaw:0};
 report.stage="production combined civil cold mount; no movement authority";
}catch(e){report.error=String(e.stack??e);flush();throw e;}
finally{delete globalThis.location;delete globalThis.sessionStorage;await vite.close();}
const cli=process.env.CHROMIUM_BIN??"/usr/bin/chromium";
const browser=await chromium.launch({
  executablePath:cli,headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader",
   "--disable-background-timer-throttling","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding"]});
const ctx=await browser.newContext({viewport:{width:720,height:405},deviceScaleFactor:liftRide?.45:.65,hasTouch:true,isMobile:true,serviceWorkers:"block"});
const page=await ctx.newPage();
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
const saveKey="windstars.save.2",pause=ms=>new Promise(r=>setTimeout(r,ms));
const legacy={...fixture,visits:["stock-G"]};
try{
 await page.addInitScript(({saveKey,fixture,legacy})=>{
    localStorage.setItem(saveKey,JSON.stringify(fixture));
    localStorage.setItem("windstars.u01-g-copy-v2."+saveKey,JSON.stringify(legacy));
    localStorage.setItem("windstars.u01-g-s43-test-copy-v2."+saveKey,JSON.stringify(legacy));
 },{saveKey,fixture,legacy});
 await page.goto(origin+"/index.html",{waitUntil:"domcontentloaded"});
 const until=Date.now()+240000;
 while(await page.evaluate(()=>document.body.dataset.ready)!=="1"){
  const err=await page.evaluate(()=>document.querySelector("#loading")?.textContent??"");
  assert(!err.includes("加载失败")&&Date.now()<until,err);
  await pause(180);
 }
 const q=await page.locator("#world").evaluate(el=>{
   const d=el.dataset,get=k=>JSON.parse(d[k]??"null");
   return {civil:get("m02ReturnClosed"),lift:get("m02LiftField"),s43:get("m02S43"),owners:get("m02DualTrains"),
      phase:d.m02RidePhase, player:d.m02Player,ground:d.m02Feet,collider:d.m02AvatarCollider};
 });
 log("actual sealed combined civil host",q);
 assert.equal(q.civil.terrainApplied,true);assert.equal(q.civil.cutHalves,445);
 assert(q.civil.jadeHold&&q.civil.oldS43Hold&&q.civil.movementGranted===false&&q.civil.authorized===false&&q.civil.railsMapped===false);
 assert([q.civil.mouths.jade,q.civil.mouths.s43].every(m=>m.native.proved&&m.missingOld&&m.missingNew&&m.nearCap&&m.authority===false));
 assert.equal(q.civil.mouths.mechanical.locked,"main");assert.equal(q.civil.mouths.mechanical.railProved,true);
 assert.equal(q.civil.physicalObjects,6441);assert.equal(q.civil.heldFixtures.length,22);
 assert.equal(q.civil.seams.length,29);assert(q.civil.seams.every(s=>s.proved&&s.negativeWhenMissingMate));
 assert.equal(q.civil.oldRoadRays,13);assert(q.civil.oldRoadMaxM<=.00005);
 assert(q.lift.physicalPorts.every(Boolean)&&q.lift.hits.length===0&&q.lift.activeRailEdges===0);
 assert.equal(q.phase,"walk");assert.equal(q.collider,"true");assert.equal(q.ground,"true");
 const saved=await page.evaluate(({saveKey,candidateSlot})=>["", "windstars.u01-g-copy-v2.","windstars.u01-g-s43-test-copy-v2."].map(p=>localStorage.getItem(p+saveKey)).concat(localStorage.getItem(candidateSlot)),{saveKey,candidateSlot});
 assert.deepEqual(saved.slice(0,3),[fixture,legacy,legacy].map(x=>JSON.stringify(x)));assert(saved[3]);
 assert.deepEqual(report.faults,[]);
 report.result="PASS production Chromium full closed construction, both retained old mouths and true lift in the same old world; no carriage authority";
 report.saveIsolation="PASS original and older candidate slots byte-identical";
 flush();
}catch(e){report.error=String(e.stack??e);flush();throw e;}finally{await browser.close();}
