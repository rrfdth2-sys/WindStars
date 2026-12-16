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
const lake=process.env.WS_M02_LAKE==="1",north=process.env.WS_M02_NORTH_RING==="1",foothill=process.env.WS_M02_FOOTHILLS==="1";
assert(!foothill||north);
assert(!north||lake);
assert(!process.argv.includes("--direct-to-bay")||(north&&!foothill));
const northInput=north?JSON.parse(read("studio/examples/m02/north-ring.route.json")):null;
const northGround=north?JSON.parse(read("studio/examples/m02/north-ring.earthwork.json")):null;
const foothillInput=foothill?JSON.parse(read("studio/examples/m02/silver-foothills.route.json")):null;
const foothillGround=foothill?JSON.parse(read("studio/examples/m02/silver-foothills.earthwork.json")):null;
const routeMapCount=foothill?JSON.parse(read("studio/examples/m02/mirror-lake.route.json")).map.runs[0].edges.length:0;
assert(!lake||!dual&&!through&&!stage&&!negative);
const candidateSlot=dual?"windstars.m02-dual.windstars.save.2":through?"windstars.m02-through.windstars.save.2":"windstars.save.2";
assert(["","hillside","shore-span"].includes(stage)&&(!negative||stage));
const template=stage?JSON.parse(read("studio/examples/m02/"+stage+".ride.json")):undefined;
const earth=lake?JSON.parse(read("studio/examples/m02/mirror-lake.earthwork.json")):jade?JSON.parse(read("studio/examples/m02/jade-south.earthwork.json")):template??JSON.parse(read("studio/examples/m02/creekwind-south.earthwork.json"));
const route=lake?JSON.parse(read("studio/examples/m02/mirror-lake.route.json")):jade?JSON.parse(read("studio/examples/m02/jade-south.route.json")):template??JSON.parse(read("studio/examples/m02/creekwind-south.route.json"));
const baseRegion=jade?"windstars.base.network.jade-valley":stage?"windstars.base.network.creekwind":"windstars.base.site.meadow";
const berthRegion=lake?"windstars.base.site.mirror":baseRegion;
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
if(north){
 report.source.northRoute=hash(read("studio/examples/m02/north-ring.route.json"));
 report.source.northEarth=hash(read("studio/examples/m02/north-ring.earthwork.json"));
}
if(foothill){
 report.source.foothillRoute=hash(read("studio/examples/m02/silver-foothills.route.json"));
 report.source.foothillEarth=hash(read("studio/examples/m02/silver-foothills.earthwork.json"));
}
if(lake){report.source.route=hash(read("studio/examples/m02/mirror-lake.route.json"));
 report.source.earthwork=hash(read("studio/examples/m02/mirror-lake.earthwork.json"));
 report.source.exactBuilderCase=foothill?"silver-foothills":north?"north-ring":"mirror-lake";assert.equal(report.source.terrain,"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4");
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
 const west=foothill?foothillGround.dryGroundLinks[0].endXYZ:north?northGround.dryGroundLinks[0].endXYZ:jade?earth.dryGroundLinks[0].to.slice(0,3):dual?earth.dryGroundLinks[0].endXYZ:through?first.center.map((v,i)=>i===1?v+.015:v+1.88*first.tangent[i]):
   template?template.accessWitness[0].start:earth.dryGroundLinks[0].endXYZ;
 fixture=migrate({open:[0,1],found:lake?[5,13,20]:[5,20]});
 fixture.clock.hour=10.35;fixture.clock.flow=false;
 Object.assign(fixture.prefs,{quality:0,adaptive:false,volume:0,blur:false,shake:false});
 fixture.position={region:baseRegion,layer:"L0",xyz:stage||jade?[...west]:[west[0],west[1]-ground(0,115),west[2]-115],yaw:0};
 report.stage=foothill?"silver-foothills":north?"north-ring-feeder":lake?"mirror-lake-shore":dual?"dual-"+dual:through?"open-world-village-south-through":stage||"open-world-first-line";report.negative=negative;
 if(template)report.template={portLinks:template.map.links.length,access:template.accessWitness.map(a=>[a.stopId,a.kind]),protected:template.protectedOld};
}catch(e){report.error=String(e.stack??e);flush();throw e;}
finally{delete globalThis.location;delete globalThis.sessionStorage;await vite.close();}
const cli=process.env.CHROMIUM_BIN??"/usr/bin/chromium";
const browser=await chromium.launch({
  executablePath:cli,headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader",
   "--disable-background-timer-throttling","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding"]});
const ctx=await browser.newContext({viewport:{width:720,height:405},deviceScaleFactor:.65,hasTouch:true,isMobile:true,serviceWorkers:"block"});
const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);
// The shared software renderer can stall wall-clock reads. Never
// change simulation time, input velocity or physical gates to compensate.
if(lake){page.setDefaultTimeout(95000);report.renderer="Chromium WebGL, ANGLE SwiftShader";report.client=browser.version();}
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
  actualFixedMotion:ary("m02RailMotion"),seam:ary("m02SeamWitness"),blocker:d.m02Blocker??null,
  protectedWater:d.m02ProtectedWater??null,buildWaterBridge:d.m02WaterBridge??null,label:document.querySelector("#m02-rail-controls output")?.textContent};
});
const where=q=>q.p.length?q.p:[0,0,0],pos=a=>[a[0],a[2]],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const by=k=>page.locator('#m02-rail-controls [data-m02="'+k+'"]');
const event=(type,x,y,id=17)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:x===undefined?[]:[{x,y,id,radiusX:6,radiusY:6,force:1}]});
const capture=async(name)=>{const p=join(out,name+".png");report.snapshots[name]=hash(await page.screenshot({path:p,timeout:lake?150000:22500}));flush();};
const walkHistory=[];
async function walk(goal,tol=.40,ms=lake?95000:25000){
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
 const time=Date.now()+timeout*(lake?3:1);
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
const firstFoot=foothill?foothillGround.dryGroundLinks[0].endXYZ:north?northGround.dryGroundLinks[0].endXYZ:jade?earth.dryGroundLinks[0].to:template?template.accessWitness[0].start:earth.dryGroundLinks[0].endXYZ;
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
async function foothillsJourney(){
 const terrace=foothillInput.construction.stop,near=northInput.construction.stop,
   d=foothillGround.measuredLengthM,trail=pos(firstFoot);
 const start=await state();assert(start.ground&&start.collider&&!start.board&&Math.abs(start.s-terrace.sM)<.001);
 assert(dist(pos(start.p),trail)<.18);
 const pins=await page.locator("#world").evaluate(c=>[c.dataset.m02FoothillsLink,c.dataset.m02NorthLink,
   c.dataset.m02FoothillsProtected,+c.dataset.m02LakeOldColliders]);
 assert.equal(pins[0],foothillInput.map.links[0].id);
 assert.equal(pins[1],northInput.map.links[0].id);
 assert.equal(pins[2],foothillGround.protectedOld.terrainWaterRoadSha256);
 assert(pins[3]>0);
 log("west original path and two registered seams",{p:start.p,pins});
 const approach=foothillGround.approaches[0],apron=foothillGround.strips.find(s=>s.kind==="approach"),
   toe=pos(approach.landAt),nose=pos(approach.platformNose);
 const route=[nose,...[.26,.48,.70,.90].map(u=>center(apron.rows[Math.round((apron.rows.length-1)*u)])),toe];
 const along=(u)=>[toe[0]+u*(trail[0]-toe[0]),toe[1]+u*(trail[1]-toe[1])];
 const fromBank=[along(.92),along(.75),along(.5),along(.25),along(.055)];
 const traverse=async(goals,tol)=>{for(const g of goals)await walk(g,tol);};
 const safelyWalk=async(goals)=>{
   const j=walkHistory.length;await traverse(goals,.26);
   const samples=walkHistory.slice(j),drop=samples.filter(q=>!q[1]);
   assert(samples.length>5&&drop.length===0&&samples.every(q=>q[2]),JSON.stringify({samples:samples.length,drop}));
   return {samples:samples.length,stepsOffGround:drop.length,p:samples.at(-1)[0]};
 };
 log("original west hillside walked downhill on touch without jumping",await safelyWalk(fromBank));
 await traverse(route.slice().reverse().concat([pos(terrace.platform.center)]),.30);
 const station=await waitState(q=>q.board&&q.station===terrace.id&&q.ground&&q.collider,28000,"west level-step actually connects",[]);
 log("arrived at foothill boarding platform from old path",station);
 await capture("01-foothills-walk-to-cart");
 const getOn=async id=>{
   await by("board").tap();
   const r=await waitState(q=>q.phase==="ride"&&!q.collider&&q.station===id,22000,"seated at "+id);
   assert(r.v===0);return r;
 };
 const choose=async id=>{
   await by("auto").tap();
   await page.locator('[data-m02-mode="AUTO"]').tap();
   await page.locator('[data-m02-destination="'+id+'"]').tap();
 };
 const leave=async s=>{
   await by("exit").tap();
   const a=await waitState(q=>q.phase==="walk"&&q.station===s.id&&q.ground&&q.collider,24000,"actual supported platform after alight "+s.id);
   assert(dist(pos(a.p),pos(s.platform.center))<.15);
   assert(await page.locator("#stick").isVisible());return a;
 };
 await getOn(terrace.id);
 const out=[],back=[];
 await choose(near.id);
 const live=await waitState(q=>q.s>7&&q.v>.6&&q.target===near.id,42000,"foothill vehicle pulling away",out);
 log("toward already built north ring",live);
 await page.locator("#map").tap();await page.locator("#chartIndex").tap();
 const all=page.locator("#chartAll");await all.waitFor({state:"visible",timeout:46000});
 if(await all.getAttribute("aria-pressed")!=="true")await all.tap();
 await page.waitForFunction(()=>document.querySelector("#chartAll")?.getAttribute("aria-pressed")==="true",null,{timeout:46000});
 const canvas=page.locator("canvas[data-m02-rail]");
 const counts=await canvas.getAttribute("data-m02-rail"),active=JSON.parse(await canvas.getAttribute("data-m02-selected-atlases"));
 const edges=foothillInput.map.runs[0].edges.length+northInput.map.runs[0].edges.length+routeMapCount;
 assert.equal(counts,"4/"+edges+"/1");assert.deepEqual(active,[foothillInput.map.id]);
 const pause=await state();await capture("02-foothills-four-stops-native-atlas");
 assert.equal((await state()).s,pause.s);log("four-stop native map only one live cart",{counts,active});
 await page.locator("#close").tap();
 const pass=await waitState(q=>q.s>d+.11,300000,"must physically cross the new registered seam",out);
 assert(pass.v>.5&&!pass.blocker&&pass.seam[0]>12&&pass.seam[1]<=.023);
 log("native foothill seam crossed east",pass);
 const there=await waitState(isAt(near.id),100000,"old North Ring station must actually receive cart",out);
 assert(there.queries>100&&Math.abs(there.s-d-near.sM)<.04&&there.actualFixedMotion[1]<=.052);
 assert(out.every((a,i,arr)=>!a.blocker&&(i===0||a.s>=arr[i-1].s-.015)));
 log("existing North Ring stop arrived",there);
 const land=await leave(near);await walk([land.p[0]+1.55,land.p[2]],.31);await walk(pos(near.platform.center),.29);
 await waitState(q=>q.board&&q.station===near.id&&q.ground&&q.collider,30000,"reached old walking path and re-board spot");
 const backOn=await getOn(near.id);log("already built station safely alighted and reboarded",backOn);
 await choose(terrace.id);
 const ret=await waitState(q=>q.s<d-.11&&q.v<-.20,130000,"must physically cross new seam from the other side",back);
 assert(ret.seam[0]>there.seam[0]&&ret.seam[1]<=.023&&!ret.blocker);log("native foothill seam crossed west",ret);
 const end=await waitState(isAt(terrace.id),360000,"park at the foothill after return",back);
 assert(Math.abs(end.s-terrace.sM)<.04&&end.actualFixedMotion[1]<=.052&&end.queries>there.queries);
 assert(back.every((a,i,arr)=>!a.blocker&&a.v>=-1.251&&(i===0||a.s<=arr[i-1].s+.015)));
 log("foothill arrived back",end);
 const feet=await leave(terrace);
 await traverse(route,.30);await walk(along(.035),.16);
 const beforeClimb=await state();assert(beforeClimb.ground&&beforeClimb.collider);
 log("original west hillside walked uphill on touch without jumping",await safelyWalk([along(.22),along(.48),along(.73),along(.95),trail]));
 const home=await state();assert(home.ground&&home.collider&&dist(pos(home.p),trail)<.58);
 await capture("03-foothills-player-back-on-original-hillside");
 const save=await page.evaluate(k=>({base:localStorage.getItem(k),trial:JSON.parse(sessionStorage.getItem(k)),debug:typeof window.debug}),saveKey);
 assert.equal(save.base,JSON.stringify({...fixture,visits:["windstars.test.unmodified"]}));
 assert.deepEqual(save.trial.stars,fixture.stars);assert.equal(save.trial.position.layer,"L0");
 assert.equal(save.trial.position.region,baseRegion);assert.equal(save.debug,"undefined");
 await boot();
 const restored=await waitState(q=>q.phase==="walk"&&q.ground&&q.collider,24000,"cold restore at the old foothill ring");
 const reload=Math.hypot(...restored.p.map((x,i)=>home.p[i]-x));assert(reload<.05);
 log("normal old foothill path restored after cold reload",{reloadM:reload,returnedXZErrorM:dist(pos(home.p),pos(start.p)),home:home.p,foot:feet.p,restored:restored.p});
 assert.deepEqual(report.faults,[]);
 report.forwardSamples=out.length;report.reverseSamples=back.length;report.walkTouchSamples=walkHistory.length;
 report.result="PASS L2 new foothill route to original North Ring and back, both unmodified hillside walks, re-board and cold restore";
 report.saveIsolation="PASS locally preserved original slot, disposable v2 session only";
 flush();
}
async function northJourney(){
 const spec=northInput.map,west=northInput.construction.stop,middle=vWest,omega=northGround.measuredLengthM;
 const head=await state();
 assert(head.collider&&head.ground&&!head.board&&Math.abs(head.s-west.sM)<.001);
 assert(dist(pos(head.p),pos(firstFoot))<.18);
 const pinned=await page.locator("#world").evaluate(c=>({old:+c.dataset.m02LakeOldColliders,link:c.dataset.m02NorthLink,
   shore:c.dataset.m02ProtectedWater,addition:c.dataset.m02NorthProtected}));
 assert(pinned.old>0&&pinned.link===spec.links[0].id);
 assert.equal(pinned.shore,earth.protectedOld.terrainWaterRoadSha256);
 assert.equal(pinned.addition,northGround.protectedOld.terrainWaterRoadSha256);
 log("north-ring old trail start; original world and one admitted seam", {p:head.p,...pinned});
 const ramp=(terrain,id)=>{
   const a=terrain.approaches.find(v=>v.stopId===id);
   const rows=terrain.strips.find(t=>t.kind==="approach"&&t.stopId===id).rows;
   return [pos(a.platformNose),...[.20,.40,.60,.80].map(u=>center(rows[Math.round((rows.length-1)*u)])),pos(a.landAt)];
 };
 const journey=async(goals)=>{for(const g of goals)await walk(g,.355);};
 const sit=async stop=>{
   const a=await waitState(q=>q.board&&q.station===stop.id&&q.collider&&q.ground,13500,"actual terminal boarding "+stop.id);
   log("native walk to "+stop.title,{p:a.p,s:a.s,station:a.station,collider:a.collider,ground:a.ground});
   await by("board").tap();
   const b=await waitState(q=>q.phase==="ride"&&!q.collider,16000,"real seat attachment "+stop.id);
   assert(b.station===stop.id);
 };
 const select=async id=>{
   await by("auto").tap();
   await page.locator('[data-m02-mode="AUTO"]').tap();
   await page.locator('[data-m02-destination="'+id+'"]').tap();
 };
 const leave=async stop=>{
   await by("exit").tap();
   const a=await waitState(q=>q.phase==="walk"&&q.station===stop.id&&q.ground&&q.collider,18000,"platform after alighting "+stop.id);
   assert(dist(pos(a.p),pos(stop.platform.center))<.15);
   assert(await page.locator("#stick").isVisible());
   log("landed on actual platform "+stop.title,{p:a.p,s:a.s,station:a.station});
   return a;
 };
 const onRamp=ramp(northGround,west.id),shoreRamp=ramp(earth,middle.id),trail=pos(earth.dryGroundLinks[0].endXYZ);
 await journey([...onRamp].reverse().concat([pos(west.platform.center)]));
 await sit(west);
 const outbound=[],back=[];
 if(process.argv.includes("--direct-to-bay")){
   // Do not infer a through ride from the two independently tested pairs.
   // One normal destination tap must traverse the joint and the middle berth.
   const far=vEast,target=omega+far.sM,intermediate=omega+middle.sM;
   await select(far.id);
   const moving=await waitState(q=>q.s>8&&q.v>.5&&q.target===far.id,55000,"direct toward the far shore",outbound);
   log("directly selected the far berth",moving);
   const entered=await waitState(q=>q.s>omega+.1,270000,"express must cross the actual seam",outbound);
   assert(entered.target===far.id&&entered.v>.5&&entered.seam[1]<=.023&&!entered.blocker);
   log("express over the registered join",entered);
   const passed=await waitState(q=>q.s>intermediate+.05,55000,"first shore stop bypassed without a second tap",outbound);
   assert(passed.s<intermediate+1.8&&passed.v>1&&passed.target===far.id);
   log("passed the unselected shore berth in motion",passed);
   const dock=await waitState(isAt(far.id),335000,"direct arrival at Floating Bay",outbound);
   const offsetM=Math.abs(dock.s-target);
   assert(offsetM<.04&&dock.actualFixedMotion[1]<=.052&&dock.queries>entered.queries);
   assert(dock.seam[0]>entered.seam[0]&&dock.seam[1]<=.023&&dock.phase==="ride");
   assert(outbound.every((q,i,a)=>!q.blocker&&(i===0||q.s>=a[i-1].s-.015)&&
     (Math.abs(q.s-intermediate)>1.8||q.v>1&&q.station!==middle.id)));
   log("arrived without stopping at the middle berth",dock);
   // A screenshot must never block the motion being measured.
   await capture("01-three-berth-direct-arrival");
   const foot=await leave(far);
   const access=earth.dryGroundLinks.find(l=>l.stopId===far.id);
   assert.equal(access.connectsTo,"DRY_BANK_ONLY");
   await journey([...ramp(earth,far.id),pos(access.endXYZ)]);
   const landing=await state();
   assert(landing.ground&&landing.collider&&dist(pos(landing.p),pos(access.endXYZ))<.58);
   log("eastern dry bank reached from the new western entrance",{p:landing.p,foot:foot.p,offsetM});
   const retained=await page.evaluate(k=>({base:localStorage.getItem(k),trial:JSON.parse(sessionStorage.getItem(k)),debug:typeof window.debug}),saveKey);
   assert.equal(retained.base,JSON.stringify({...fixture,visits:["windstars.test.unmodified"]}));
   assert.deepEqual(retained.trial.stars,fixture.stars);
   assert.equal(retained.debug,"undefined");assert.deepEqual(report.faults,[]);
   report.forwardSamples=outbound.length;report.walkTouchSamples=walkHistory.length;
   report.result="PASS L2 north ring non-stop over the actual join to Floating Bay, then on foot to the dry bank";
   report.saveIsolation="PASS session only, unchanged old-world local slot; no reload in this one-way case";
   flush();return;
 }
 await select(middle.id);
 const rolling=await waitState(q=>q.v>.45&&q.s>6&&q.target===middle.id,40000,"north service departure",outbound);
 log("travelling through native northern arc",rolling);
 await page.locator("#map").tap();await page.locator("#chartIndex").tap();
 const scope=page.locator("#chartAll");await scope.waitFor({state:"visible",timeout:45000});
 if(await scope.getAttribute("aria-pressed")!=="true")await scope.tap();
 await page.waitForFunction(()=>document.querySelector("#chartAll")?.getAttribute("aria-pressed")==="true",null,{timeout:45000});
 const c=page.locator("canvas[data-m02-rail]");await c.waitFor({state:"visible",timeout:45000});
 const counts=await c.getAttribute("data-m02-rail"),selected=JSON.parse(await c.getAttribute("data-m02-selected-atlases"));
 assert.equal(counts,"3/7/1");assert.equal(selected.length,1);
 const paused=await state();await capture("01-north-shore-single-route-atlas");
 assert.equal((await state()).s,paused.s);log("native registered three-station service; pause on map",{counts,selected,s:paused.s});
 await page.locator("#close").tap();
 const join=await waitState(q=>q.s>omega+.1,265000,"physical crossing of old lake start port",outbound);
 assert(join.seam[0]>=6&&join.seam[1]<=.023&&!join.blocker);
 log("real old shore boundary entered",join);
 const berth=await waitState(isAt(middle.id),90000,"old stop reached",outbound);
 assert(Math.abs(berth.s-(omega+middle.sM))<=.04);
 assert(berth.queries>100&&berth.actualFixedMotion[1]<=.052);
 assert(outbound.every((q,i,a)=>!q.blocker&&(i===0||q.s>=a[i-1].s-.015)));
 log("station across admitted port",berth);
 await leave(middle);
 await journey([...shoreRamp,trail]);
 const oldTrail=await state();assert(oldTrail.collider&&dist(pos(oldTrail.p),trail)<.58);
 log("original north shore path retained",{p:oldTrail.p,ground:oldTrail.ground,path:trail});
 await journey([...shoreRamp].reverse().concat([pos(middle.platform.center)]));
 await sit(middle);await select(west.id);
 const inbound=await waitState(q=>q.s<omega-.1&&q.v<-.25,100000,"reverse physical crossing of north seam",back);
 assert(inbound.seam[0]>berth.seam[0]&&inbound.seam[1]<=.023&&!inbound.blocker);
 log("reversed across old shore boundary",inbound);
 const arrived=await waitState(isAt(west.id),290000,"return to north-ring terminal",back);
 assert(arrived.queries>berth.queries&&arrived.actualFixedMotion[1]<=.052&&Math.abs(arrived.s-west.sM)<=.04);
 assert(back.every((q,i,a)=>!q.blocker&&q.v>=-1.251&&(i===0||q.s<=a[i-1].s+.015)));
 log("complete return to north ring",arrived);
 await capture("02-north-ring-return");
 const foot=await leave(west);
 const save=await page.evaluate(k=>({base:localStorage.getItem(k),trial:JSON.parse(sessionStorage.getItem(k)),debug:typeof window.debug}),saveKey);
 assert.equal(save.base,JSON.stringify({...fixture,visits:["windstars.test.unmodified"]}));
 assert.deepEqual(save.trial.stars,fixture.stars);
 assert.equal(save.trial.position.region,berthRegion);assert.equal(save.trial.position.layer,"L0");
 assert.equal(save.debug,"undefined");
 await boot();
 const restored=await waitState(q=>q.phase==="walk"&&q.ground&&q.collider,24000,"reload on north ring");
 const errorM=Math.hypot(...restored.p.map((x,i)=>foot.p[i]-x));assert(errorM<.05);
 await journey([...onRamp,pos(firstFoot)]);
 const pathAgain=await state();
 assert(pathAgain.collider&&dist(pos(pathAgain.p),pos(firstFoot))<.58);
 log("second old-world entrance and real save recovered",{reloadM:errorM,start:head.p,end:pathAgain.p,errorXZ:dist(pos(pathAgain.p),pos(head.p))});
 assert.deepEqual(report.faults,[]);
 report.forwardSamples=outbound.length;report.reverseSamples=back.length;report.walkTouchSamples=walkHistory.length;
 report.result="PASS L2 north-ring feeder to registered first shore stop, both old trails, both directions and cold reload";
 report.saveIsolation="PASS disposable v2 session only; original bytes retained";
 flush();
}
async function dualJourney(){
 const first=await state();assert(first.ground&&first.collider&&!first.board&&first.active==="");
 assert(dist(pos(first.p),pos(firstFoot))<.20);
 assert(first.sceneOwners.length===2&&first.sceneOwners.every(([,s,v,selected])=>s===3.6&&v===0&&selected===0));
 log("two independent idle services from actual old-world entrance",first);
 for(const goal of westGoals)await walk(goal,.39);
 const near=await waitState(q=>q.board&&q.active,8500,"only current platform advertises boarding");
 assert(near.station===vWest.id);
 const owner=near.active, other=first.sceneOwners.find(q=>q[0]!==owner);
 assert(other);
 await by("board").tap();await waitState(q=>q.phase==="ride"&&q.active===owner,12000,"sole supported carriage");
 if(jade){
   assert((await by("auto").textContent()).includes("玉谷南东站"));
   assert((await page.locator('[data-m02-destination="m02.village-south"]:visible').count())===0);
   await by("auto").tap();
 }else{
   await by("auto").tap();
   await page.getByRole("button",{name:"编辑巡航",exact:true}).waitFor({state:"visible",timeout:12000});
   await page.getByRole("button",{name:"编辑巡航",exact:true}).tap();
   assert(await page.getByRole("button",{name:"环线（当前未闭合）"}).isDisabled());
   await page.getByRole("button",{name:"途经 溪风村西南站"}).tap();
   await page.getByRole("button",{name:"终点 南田站"}).tap();
   assert((await page.getByRole("button",{name:/玉谷/}).count())===0);
   await page.getByRole("button",{name:"确认巡航",exact:true}).tap();
 }
 const target=jade?vEast.id:"m02.creekwind-sw", movement=[];
 const moving=await waitState(q=>q.s>4.7&&q.v>.3&&q.target===target,23000,"actual selected service moves",movement);
 assert(moving.active===owner&&movement.every(q=>JSON.stringify(q.sceneOwners.find(r=>r[0]===other[0]))===JSON.stringify(other)));
 log("one physical local ride with inactive service unchanged",moving);
 if(!jade)await capture("dual-"+dual+"-active");
 await page.locator("#map").tap();await page.locator("#chartIndex").tap();
 const scope=page.locator("#chartAll");await scope.waitFor({state:"visible",timeout:12000});
 await scope.tap();
 await page.waitForFunction(()=>document.querySelector("#chartAll")?.getAttribute("aria-pressed")==="true",null,{timeout:12000});
 const atlas=page.locator("canvas[data-m02-rail]");await atlas.waitFor({state:"visible",timeout:14000});
 const actual=await atlas.getAttribute("data-m02-rail");
 const owners=JSON.parse(await atlas.getAttribute("data-m02-selected-atlases"));
 assert.equal(actual,"5/11/2");
 assert.deepEqual(owners,[owner]);
 const paused=await state();await hold(600);
 const stay=await state();assert.equal(paused.s,stay.s);
 assert.deepEqual(paused.sceneOwners.find(r=>r[0]===other[0]),other);
 log("both services drawn on existing Atlas; gold path belongs only to occupied service",{actual,owners,other});
 try{await capture("dual-"+dual+"-atlas");}
 catch(e){report.captureNote="map screenshot timed out after control/ownership assertions";console.warn(String(e).split("\n")[0]);}
 await page.locator("#close").tap();
 await by("auto").tap();
 const stopped=await waitState(q=>q.v===0&&q.active===owner,18000,"stop and keep rider on physical line");
 assert.deepEqual(stopped.sceneOwners.find(r=>r[0]===other[0]),other);
 if(jade){
   try{await capture("dual-jade-stopped");}
   catch(e){report.captureNote="stationary scene screenshot timed out; independent live movement and chart assertions retained";console.warn(String(e).split("\n")[0]);}
 }
 const saved=await page.evaluate(({candidateSlot,saveKey})=>({
    official:localStorage.getItem(saveKey),first:sessionStorage.getItem(saveKey),
    originalThrough:sessionStorage.getItem("windstars.m02-through."+saveKey),
    originalJade:sessionStorage.getItem("windstars.m02-jade."+saveKey),
    own:JSON.parse(sessionStorage.getItem(candidateSlot)),hook:typeof window.debug,
 }),{candidateSlot,saveKey});
 for(const [k,value] of [["official","unmodified"],["first","frozen-preview"],["originalThrough","prior-through"],["originalJade","prior-jade"]]){
   assert.equal(saved[k],JSON.stringify({...fixture,visits:["windstars.test."+value]}));
 }
 assert.equal(saved.hook,"undefined");assert.equal(saved.own.position.region,baseRegion);assert.equal(saved.own.position.layer,"L0");
 assert.deepEqual(report.faults,[]);
 report.result="PASS joint production touch "+dual;
 report.saveIsolation="PASS original v2 slots unchanged; current same native region and L0";
 report.walkTouchSamples=walkHistory.length;report.motionSamples=movement.length;flush();
}
async function throughJourney(){
  const p=throughRoute.construction.stop, far=p.id, middle=vEast.id;
  const first=await state();assert.equal(first.phase,"walk");assert(first.ground&&first.collider&&!first.board);
  log("restored an ordinary v2 save outside boarding radius on original dock",first);
  await walk(pos(vWest.platform.center),.32);
  await waitState(q=>q.board,8000,"real first platform boarding");
  await by("board").tap();
  await waitState(q=>q.phase==="ride",12000,"seat attached at old stop");
  if(["1","takeover"].includes(process.env.WS_M02_CRUISE_TEST)){
    const btn=text=>page.getByRole("button",{name:text,exact:true});
    const itinerary=page.locator('[data-m02-cruise]');
    await by("auto").tap();
    await btn("编辑巡航").tap();
    assert(await btn("环线（当前未闭合）").isDisabled());
    await btn("途经 溪风村西南站").tap();
    await btn("终点 南田站").tap();
    await btn("往返").tap();
    await btn("确认巡航").tap();
    await waitState(q=>q.v>.4,19000,"first cruise motion");
    if(process.env.WS_M02_CRUISE_TEST==="takeover"){
      const heading=await waitState(q=>q.v>.85&&q.s>vWest.sM+1.6,22000,"moving before opposite manual takeover");
      const rect=await by("back").boundingBox();assert(rect);
      const observations=[];
      await event("touchStart",rect.x+rect.width/2,rect.y+rect.height/2);
      try{
        const reversed=await waitState(q=>q.v<-.12&&q.cruise==="off",20000,"opposite input cancels trip and brakes before reverse",observations);
        assert(reversed.target===null&&observations.some(q=>q.v===0)&&reversed.actualFixedMotion[1]<=.052);
        assert(reversed.s>heading.s && reversed.v>=-1.251);
        log("actual ordinary opposite touch takes over after zero velocity",{heading,reversed});
      }finally{await event("touchEnd");}
      assert.deepEqual(report.faults,[]);
      report.result="PASS manual takeover under established physical controls";
      await capture("manual-takeover");flush();return;
    }
    await itinerary.getByRole("button",{name:"暂停巡航",exact:true}).tap();
    const paused=await waitState(q=>q.v===0&&q.label.includes("巡航暂停"),16000,"actual controlled pause");
    await hold(900);
    assert(Math.abs((await state()).s-paused.s)<.001);
    log("stopped and held pending reconfirmation",paused);
    await btn("确认巡航").tap();
    const observed=[];
    const m=await waitState(isAt(middle),175000,"actual outward intermediate rest",observed);
    log("outbound scheduled intermediate",m);
    const south=await waitState(isAt(far),105000,"actual far scheduled berth",observed);
    log("far scheduled stop before safe reverse",south);
    const back=await waitState(isAt(middle),130000,"actual return intermediate rest",observed);
    log("return scheduled intermediate",back);
    const home=await waitState(isAt(vWest.id),300000,"actual return to exact origin berth",observed);
    assert(Math.abs(home.s-vWest.sM)<.04&&home.label.includes("巡航完成"));
    assert(home.seam[0]>south.seam[0]&&home.actualFixedMotion[1]<=.052&&observed.some(q=>q.v<-.3));
    log("same named origin reached without teleport",home);
    assert.deepEqual(report.faults,[]);
    await capture("cruise-return-origin");
    report.result="PASS actual stop and return cruise";report.forwardSamples=observed.length;flush();return;
  }
  const choose=async(id,mode="AUTO")=>{
    await by("auto").tap();
    await page.locator('[data-m02-mode="'+mode+'"]').tap();
    await page.locator('[data-m02-destination="'+id+'"]').tap();
  };
  await choose(far);
  const noStop=[];
  await waitState(q=>q.target===far&&q.s>70,145000,"ordinary auto skips unselected middle",noStop);
  const pass=noStop.find(q=>Math.abs(q.s-vEast.sM)<2.4&&q.v>1);
  assert(pass&&!noStop.some(q=>q.station===middle));
  log("unselected original southwest station passed",pass);
  const link=72.33603589196898;
  const join=await waitState(q=>q.x>305.18&&q.s>link+.2,46000,"real two-region port crossed");
  assert(join.seam[0]>=6&&join.seam[1]<.023&&join.blocker===null);
  log("capable hull crossed joined rail, positive Rapier seam support",join);
  await capture("01-real-port-through");
  const arrived=await waitState(isAt(far),80000,"new station berth");
  assert(Math.abs(arrived.s-(link+p.sM))<=.04);
  assert(arrived.actualFixedMotion[1]<=.052);
  log("south village true final berth",arrived);
  await capture("02-south-village-station");
  await page.locator("#map").tap();await page.locator("#chartIndex").tap();
  const c=page.locator("canvas[data-m02-rail]");
  await c.waitFor({state:"visible",timeout:14000});
  const counts=await c.getAttribute("data-m02-rail");
  const [stops,spans,cars]=counts.split("/").map(Number);
  assert(stops===3&&cars===1&&spans===route.map.runs[0].edges.length+throughRoute.map.runs[0].edges.length);
  log("all actual original and additive registered spans in native atlas",{counts});
  await capture("03-three-station-atlas");await page.locator("#close").tap();
  await by("exit").tap();
  const foot=await waitState(q=>q.phase==="walk"&&q.ground&&q.collider,14000,"new actual deck footing regained");
  assert(dist(pos(foot.p),pos(p.platform.center))<=.20);
  const rawApproach=throughEarth.approaches[0],ramp=throughEarth.strips.find(x=>x.kind==="approach");
  const rows=ramp.rows,step=Math.ceil((rows.length-1)/8);
  const dry=throughEarth.groundLink.endXYZ??throughEarth.groundLink.roadAnchor??throughEarth.groundLink.point??throughRoute.construction.landingToRoad.point;
  const out=[pos(rawApproach.platformNose)];
  for(let i=step;i<rows.length-1;i+=step)out.push(center(rows[i]));
  out.push(pos(rawApproach.landAt));
  for(const g of [...out,pos(dry)])log("walked real new apron toward existing village road", await walk(g,.41));
  await capture("04-real-road-connection");
  for(const g of [...out].reverse().concat([pos(p.platform.center)]))log("walked back from ground to new stop",await walk(g,.41));
  await waitState(q=>q.board,9500,"second real footing and return boarding");
  await by("board").tap();
  await waitState(q=>q.phase==="ride",14000,"return seat physically attached");
  await choose(middle,"MANUAL");
  const stopped=await state();
  await hold(800);
  const notAuto=await state();
  assert(Math.abs(notAuto.s-stopped.s)<.001&&notAuto.v===0&&notAuto.target===middle);
  log("manual stop reserves destination without propulsion",notAuto);
  const btn=await by("back").boundingBox();assert(btn);
  const reverse=[];
  await event("touchStart",btn.x+btn.width/2,btn.y+btn.height/2);
  try{
    await waitState(q=>q.x<304.80&&q.s<link-.2&&q.v<-.25,95000,"manual reverse crosses the physically admitted port",reverse);
    const middlePark=await waitState(isAt(middle),105000,"manual selected intermediate settles at old west-south berth",reverse);
    assert(Math.abs(middlePark.s-vEast.sM)<.04&&middlePark.seam[0]>join.seam[0]);
    assert(reverse.every(q=>q.v>=-1.251));
    log("reverse manual target stopped at same original southwest station",middlePark);
  }finally{await event("touchEnd");}
  await by("exit").tap();
  const after=await waitState(q=>q.phase==="walk"&&q.ground&&q.collider,13000,"original middle station regained usual character");
  await capture("05-original-middle-station-return");
  const saved=await page.evaluate(({candidateSlot,saveKey})=>({after:JSON.parse(sessionStorage.getItem(candidateSlot)),
    official:localStorage.getItem(saveKey),baseline:sessionStorage.getItem(saveKey),hook:typeof window.debug}),{candidateSlot,saveKey});
  assert.equal(saved.official,JSON.stringify({...fixture,visits:["windstars.test.unmodified"]}));
  assert.equal(saved.baseline,JSON.stringify({...fixture,visits:["windstars.test.frozen-preview"]}));
  assert.equal(saved.after.position.region,"windstars.base.network.creekwind");assert.equal(saved.after.position.layer,"L0");
  assert.equal(saved.hook,"undefined");
  await boot();
  const reloaded=await waitState(q=>q.phase==="walk"&&q.ground&&q.collider,15000,"isolated middle stop coordinates recovered without a moving carriage");
  assert(Math.hypot(...reloaded.p.map((v,i)=>v-after.p[i]))<.05);
  assert(Math.abs(reloaded.s-vWest.sM)<.002);
  log("rollback-safe older fixture and exact safeguarded world-save reload",reloaded);
  assert.deepEqual(report.faults,[]);
  report.result="PASS additive real three-station production touch";
  report.saveIsolation="PASS dedicated v2 namespace; original trial session and ordinary store byte-identical; never saved moving cart or persisted request";
  report.forwardSamples=noStop.length;report.reverseSamples=reverse.length;report.walkTouchSamples=walkHistory.length;flush();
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
   if(!localStorage.getItem(saveKey))localStorage.setItem(saveKey,JSON.stringify({...fixture,visits:["windstars.test.unmodified"]}));
 },{saveKey,candidateSlot,through,dual,fixture});
 await boot();
 if(foothill)await foothillsJourney();
 else if(north)await northJourney();
 else if(dual)await dualJourney();
 else if(through)await throughJourney();
 else {
 const initial=await state();
 log("ordinary old-region save boot",initial);
 assert.equal(initial.phase,"walk");assert(initial.collider);assert(!initial.board);
 assert(dist(pos(where(initial)),pos(firstFoot))<.18);
 if(lake){
  assert.equal(initial.protectedWater,earth.protectedOld.terrainWaterRoadSha256);
  const field=await page.locator("#world").evaluate(c=>({oldColliders:Number(c.dataset.m02LakeOldColliders),run:c.dataset.m02LakeLine}));
  assert(field.oldColliders>0&&field.run===route.map.runs[0].id);
  log("original S4 lake, road, terrain and old colliders verified on mount",field);
 }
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
  // The service host now carries inactive picker/cruise panels even for
  // a two-stop route. Test their actual visibility as well as all drive buttons.
  [...document.querySelectorAll("#m02-rail-controls button")].filter(b=>!b.closest("[hidden]")).map(b=>({key:b.dataset.m02,...b.getBoundingClientRect().toJSON()}))]);
 assert.deepEqual(ui[3].map(b=>b.key),["forward","back","auto","exit"]);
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
 if(lake){
  // Horizontal touch rotates the native camera by 0.005 rad per pixel.
  // Capture the waterward view, then undo the same drag before walking.
  const drag=async(start,step)=>{
    await event("touchStart",start,167);
    for(let i=1;i<=4;i++)await event("touchMove",start+step*i,167);
    await event("touchEnd");await hold(700);
  };
  await drag(609,-117);
  await capture("02b-lake-panorama");
  await drag(141,117);
  const still=await state();
  assert(still.phase==="ride"&&still.s===seatedStop.s&&still.v===0);
  log("held still during both camera drags",still);
 }
 await by("auto").tap();
 const observations=[];
 await waitState(q=>q.target===east.stopId&&(lake?q.s>earth.measuredLengthM/2:template?q.s>midM:q.x>249),lake?120000:46000,"normal auto traverses measured seam",observations);
 log(lake?"actual slope above Mirror Lake crossed":template?"verified template joint crossed":"real x248 boundary crossed",observations.at(-1));
 await capture("03-crossing-east");
 const beforeDisembark=await waitState(isAt(east.stopId),110000,"real east platform arrival",observations);
 assert(beforeDisembark.queries>10);
 assert(observations.every((q,i,a)=>i===0||q.s>=a[i-1].s-.015));
 // A screenshot may delay the next wall-clock observation for several
 // seconds. Verify actual host steps, not the spacing of observation polls.
 assert(beforeDisembark.actualFixedMotion[0]>Math.floor((vEast.sM-vWest.sM)/.052*.9));
 assert(beforeDisembark.actualFixedMotion[1]<=.052);
 if(lake)assert(beforeDisembark.seam[0]>=12&&beforeDisembark.seam[1]<=.023);
 if(template)assert(beforeDisembark.seam[0]>=template.seamsM.length*6&&beforeDisembark.seam[1]<=.023);
 log("arrived east with continuous fixed steps",beforeDisembark);
 assert.equal(await page.evaluate(k=>JSON.parse(sessionStorage.getItem(k)).position.region,saveKey),berthRegion);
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
  await capture(lake?"06-east-dry-shore":"06-actual-village-path");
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
 assert(reverse.every(q=>q.v>=-1.251));assert(reverse.some(q=>lake?q.s<7:template?q.s<Math.min(...template.seamsM):q.x<248));
 if(lake)log("arrived home by continuous bounded reverse",reverse.at(-1));
 await by("exit").tap();
 const home=await waitState(q=>q.phase==="walk"&&q.collider&&q.ground,8500,"returned to exact west platform");
 assert(dist(pos(home.p),pos(vWest.platform.center))<.13);log("home platform",home);
 const active=await page.evaluate(k=>({official:JSON.parse(localStorage.getItem(k)),candidate:JSON.parse(sessionStorage.getItem(k)),
  raw:localStorage.getItem(k),dev:typeof window.debug,trial:sessionStorage.getItem("windstars.studio.trial.2")}),saveKey);
 assert.deepEqual(active.official,{...fixture,visits:["windstars.test.unmodified"]});
 assert.equal(active.raw,JSON.stringify({...fixture,visits:["windstars.test.unmodified"]}));
 assert.deepEqual(active.candidate.stars,fixture.stars);
 assert.equal(active.candidate.position.region,berthRegion);assert.equal(active.candidate.position.layer,"L0");
 assert.deepEqual([active.dev,active.trial],["undefined",null]);
 const before=home.p;await boot();
 const after=await waitState(q=>q.phase==="walk"&&q.ground&&q.collider,8500,"cold-start platform save");
 const reloadDistanceM=Math.hypot(...after.p.map((x,i)=>before[i]-x));
 assert(reloadDistanceM<.05);
 if(lake)log("restored normal on-foot save after cold reload",{before,after:after.p,reloadDistanceM});
 if(lake){
   for(const g of [...outboundRamp(west),pos(firstFoot)])await walk(g,.40);
   const back=await state();assert(back.ground&&back.collider&&dist(pos(back.p),pos(firstFoot))<.58);
   log("returned on foot to the original lake ring path after reload",back);
   await capture("07-ring-return");
 }
 report.walkTouchSamples=walkHistory.length;report.forwardSamples=observations.length;report.reverseSamples=reverse.length;
 report.saveIsolation="PASS canonical v2 session with same old-world region, official data bytes untouched; no carriage pose persisted";
 assert.deepEqual(report.faults,[]);report.result=lake?"PASS L2 production Web touch, lake ring trail to both berths, dry east bank and back":template?"PASS actual scoped L2 M02 engineering sample drive":"PASS actual scoped isolated L2 M02 World touch";flush();
 }
 }
}catch(e){report.error=String(e.stack??e);report.walkTail=walkHistory.slice(-8);flush();try{await capture("HOLD");}catch{}throw e;}
finally{await browser.close();}
