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
const regional=process.env.WS_U01_REGIONAL_TEST??"";
assert(["","creekwind","jade-south","silver-ridge","tide-ledge","mirror-lake","north-ring"].includes(regional));
const dual=regional?(regional==="creekwind"?"creekwind":"jade"):(process.env.WS_M02_DUAL_TEST??"");
const extension=process.env.WS_U01_NORTH==="1",north=regional==="north-ring";
assert(!north||extension);
assert(!extension||regional&&regional!=="mirror-lake","the old mirror-only endpoint has been replaced");
const sight=process.env.WS_U01_SIGHT_TEST??'';
assert(sight===''||extension&&regional==='jade-south'&&['base','fixed'].includes(sight));
const localAtlasId=extension?"m02.north-ring":"m02.mirror-lake";
const northInput=north?JSON.parse(read("studio/examples/m02/north-ring.route.json")):null;
const northGround=north?JSON.parse(read("studio/examples/m02/north-ring.earthwork.json")):null;
const mine=regional==="tide-ledge",upland=mine||regional==="silver-ridge",lake=north||regional==="mirror-lake";
const crew=north?"mirror-lake":regional||"jade-south";
assert(["","jade","creekwind"].includes(dual)&&(!dual||through));
const jade=dual==="jade";
const joint=process.env.WS_U01_JOINT==="1";
assert(!regional||joint,"Regional touch requires the U01 save scope");
assert(!joint||dual,"U01 regression must exercise the dual scoped build");
const candidateSlot=joint?"windstars.u01.windstars.save.2":dual?"windstars.m02-dual.windstars.save.2":through?"windstars.m02-through.windstars.save.2":"windstars.save.2";
assert(["","hillside","shore-span"].includes(stage)&&(!negative||stage));
const template=stage?JSON.parse(read("studio/examples/m02/"+stage+".ride.json")):undefined;
const earth=jade?JSON.parse(read("studio/examples/m02/"+crew+".earthwork.json")):template??JSON.parse(read("studio/examples/m02/creekwind-south.earthwork.json"));
const route=jade?JSON.parse(read("studio/examples/m02/"+crew+".route.json")):template??JSON.parse(read("studio/examples/m02/creekwind-south.route.json"));
const baseRegion=mine?"windstars.base.network.tide-hall":(upland||lake)?"windstars.base.site.meadow":jade?"windstars.base.network.jade-valley":stage?"windstars.base.network.creekwind":"windstars.base.site.meadow";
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
 const west=north?northGround.dryGroundLinks[0].endXYZ:(upland||lake)?earth.dryGroundLinks[0].endXYZ:jade?earth.dryGroundLinks[0].to.slice(0,3):dual?earth.dryGroundLinks[0].endXYZ:through?first.center.map((v,i)=>i===1?v+.015:v+1.88*first.tangent[i]):
   template?template.accessWitness[0].start:earth.dryGroundLinks[0].endXYZ;
 fixture=migrate({open:[0,1],found:lake?[5,13,20]:[5,20]});
 fixture.clock.hour=10.35;fixture.clock.flow=false;
 Object.assign(fixture.prefs,{quality:0,adaptive:false,volume:0,blur:false,shake:false});
 fixture.position={region:baseRegion,layer:"L0",xyz:stage||jade?[...west]:[west[0],west[1]-ground(0,115),west[2]-115],yaw:0};
 if(regional){
   if(upland||lake){
     const anchor=mine?[-106,-26,-199]:[0,ground(0,115),115];
     fixture.position={region:baseRegion,layer:mine?"L-2":"L0",xyz:west.map((q,i)=>q-anchor[i]),yaw:0};
   }
   const receipt=JSON.parse(read(web+".receipt.json"));
   assert.equal(report.source.terrain,receipt.source.world);
   assert(receipt.source.regional?.length===(extension?4:3)&&receipt.source.surfaceFlora);
   if(extension){
    const n=receipt.source.regional.at(-1);
    assert(n.name==="north-ring");
    assert.equal(n.route,hash(read("studio/examples/m02/north-ring.route.json")));
    assert.equal(n.works,hash(read("studio/examples/m02/north-ring.earthwork.json")));
    report.source.north=n;
    if(sight){
      assert.equal(!!receipt.source.riderSight,sight==='fixed');
      report.sight={mode:sight,observations:[]};
    }
   }
   const ordered=hash(JSON.stringify(files.map(({name,bytes,sha256})=>({name,bytes,sha256}))));
   assert.equal(ordered,receipt.result.sha256);
   report.source.canonicalSHA256=ordered;
   report.source.localService=north?northInput.map.id:route.map.id;
   report.source.scenery=receipt.source.surfaceFlora;
   report.source.harness=hash(read(new URL(import.meta.url)));
   report.source.localRegion=hash(read("studio/examples/m02/"+route.map.id.slice(4)+".route.json"));
   report.source.localEarthwork=hash(read("studio/examples/m02/"+route.map.id.slice(4)+".earthwork.json"));
   if(upland||lake){
     const r=receipt.source.regional.find(q=>q.name===crew);
     assert(r.route===report.source.localRegion&&r.works===report.source.localEarthwork);
   }
 }
 report.stage=regional?"u01-five-"+regional:dual?"dual-"+dual:through?"open-world-village-south-through":stage||"open-world-first-line";report.negative=negative;
 if(template)report.template={portLinks:template.map.links.length,access:template.accessWitness.map(a=>[a.stopId,a.kind]),protected:template.protectedOld};
}catch(e){report.error=String(e.stack??e);flush();throw e;}
finally{delete globalThis.location;delete globalThis.sessionStorage;await vite.close();}
const cli=process.env.CHROMIUM_BIN??"/usr/bin/chromium";
const browser=await chromium.launch({
  executablePath:cli,headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader",
   "--disable-background-timer-throttling","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding"]});
const ctx=await browser.newContext({viewport:{width:720,height:405},deviceScaleFactor:.65,hasTouch:true,isMobile:true,serviceWorkers:"block"});
const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);
if(regional){page.setDefaultTimeout(110000);report.renderer="Chromium ANGLE SwiftShader";report.client=browser.version();}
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
const capture=async(name)=>{const p=join(out,name+".png");report.snapshots[name]=hash(await page.screenshot({path:p,timeout:regional?110000:22500}));flush();};
const walkHistory=[];
async function walk(goal,tol=.40,ms=regional?100000:25000){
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
 const time=Date.now()+timeout*(regional?4:1);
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
const firstFoot=north?northGround.dryGroundLinks[0].endXYZ:jade&&!upland&&!lake?earth.dryGroundLinks[0].to:template?template.accessWitness[0].start:earth.dryGroundLinks[0].endXYZ;
const fromNose=(id)=>{
 const s=template?.stairways.find(a=>a.stopId===id);
 if(template)return s?s.path.map(pos):[];
 const strip=earth.strips.find(s=>s.kind==="approach"&&s.stopId===id).rows;
 return [.25,.50,.75].map(u=>center(strip[Math.round(u*(strip.length-1))]));
};
const outboundRamp=(stop)=>stop.platformNose?[pos(stop.platformNose),...fromNose(stop.stopId),pos(stop.landAt)]:[];
const midM=template?template.seamsM.reduce((a,b)=>a+b,0)/template.seamsM.length:0;
const approach=upland?[...earth.dryGroundLinks[0].walk.map(pos)]:jade&&!lake?[pos(west.landAt)]:[];
const westGoals=[...approach,...outboundRamp(west).reverse(),pos(vWest.platform.center)];
const eastGoals=outboundRamp(east);
const isAt=(id)=>q=>q.station===id&&Math.abs(q.v)<1e-5;
async function boot(){
 await page.goto(origin+"/index.html",{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>document.body?.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:regional?280000:135000});
 const observed=await page.evaluate(()=>[document.body.dataset.ready,document.querySelector("#loading")?.textContent]);
 assert.equal(observed[0],"1",String(observed[1]));
}
async function northJourney(){
 const spec=northInput.map,west=northInput.construction.stop,middle=vWest,omega=northGround.measuredLengthM;
 const head=await state();
 assert(head.collider&&head.ground&&!head.board&&!head.active);
 const idle=[["m02.creekwind-south",3.6,0,0],["m02.jade-south",3.6,0,0],
             ["m02.silver-ridge",3.6,0,0],["m02.tide-ledge",1.8,0,0]];
 assert.deepEqual(head.sceneOwners,[...idle,[spec.id,west.sM,0,0]]);
 assert(dist(pos(head.p),pos(firstFoot))<.18);
 const pinned=await page.locator("#world").evaluate(c=>({old:+c.dataset.m02LakeOldColliders,link:c.dataset.m02NorthLink,
   shore:c.dataset.m02LakeProtectedWater,addition:c.dataset.m02NorthProtected,jade:c.dataset.m02ProtectedWater}));
 assert(pinned.old>0&&pinned.link===spec.links[0].id);
 assert.equal(pinned.jade,"86fd3ed444e27c5d9d36268a3f5f31801be7600c9569ed321f056aeb6d4a1e6f");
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
   // Ordinary mounted controls are the sole visible picker. Other
   // stationary services keep detached or hidden controls of their own.
   const auto=page.locator('#m02-rail-controls [data-m02-mode="AUTO"]:visible');
   await auto.waitFor({state:'visible'});assert.equal(await page.locator('[data-m02-mode="AUTO"]:visible').count(),1);
   await auto.tap();
   const dest=page.locator('#m02-rail-controls [data-m02-destination="'+id+'"]:visible');
   await dest.waitFor({state:'visible'});
   assert.equal(await page.locator('[data-m02-destination]:visible').count(),3);
   await dest.tap();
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
 {
   // Do not infer a through ride from the two independently tested pairs.
   // One normal destination tap must traverse the joint and the middle berth.
   const far=vEast,target=omega+far.sM,intermediate=omega+middle.sM;
   await select(far.id);
   const moving=await waitState(q=>q.s>8&&q.v>.5&&q.target===far.id,55000,"direct toward the far shore",outbound);
   log("directly selected the far berth",moving);
   assert(moving.active===spec.id&&!moving.collider);
   await page.locator("#map").tap();await page.locator("#chartIndex").tap();await page.locator("#chartAll").tap();
   await page.waitForFunction(()=>document.getElementById("chartAll").getAttribute("aria-pressed")==="true",null,{timeout:55000});
   const atlas=page.locator("canvas[data-m02-rail]");
   await atlas.waitFor({state:"visible",timeout:30000});
   const actual=await atlas.getAttribute("data-m02-rail"),owners=JSON.parse(await atlas.getAttribute("data-m02-selected-atlases"));
   assert.equal(actual,"10/21/4");assert.deepEqual(owners,[spec.id]);
   const paused=await state();await capture("00-north-shore-combined-atlas");await hold(600);
   const resume=await state();assert.equal(paused.s,resume.s);assert(paused.s<omega);
   assert.deepEqual(resume.sceneOwners.slice(0,4),idle);
   log("combined Atlas paused on the selected three-stop route",{actual,owners,s:paused.s,idle});
   await page.locator("#close").tap();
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
   for(const q of outbound){
     assert.equal(q.active,spec.id);assert.equal(q.phase,"ride");assert(!q.collider);
     assert.deepEqual(q.sceneOwners.slice(0,4),idle);
   }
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
   assert.deepEqual(landing.sceneOwners.slice(0,4),idle);
   const retained=await page.evaluate(([k,slot])=>({base:localStorage.getItem(k),trial:JSON.parse(sessionStorage.getItem(slot)),
     frozen:sessionStorage.getItem(k),older:["through","dual","jade"].map(id=>[id,sessionStorage.getItem("windstars.m02-"+id+"."+k)]),
     debug:typeof window.debug}),[saveKey,candidateSlot]);
   assert.equal(retained.frozen,JSON.stringify({...fixture,visits:["windstars.test.frozen-preview"]}));
   for(const [id,raw] of retained.older)assert.equal(raw,JSON.stringify({...fixture,visits:["windstars.test.prior-"+id]}));
   report.saveIdentity=retained.trial.position;
   assert.equal(retained.base,JSON.stringify({...fixture,visits:["windstars.test.unmodified"]}));
   assert.deepEqual(retained.trial.stars,fixture.stars);
   assert.equal(retained.debug,"undefined");assert.deepEqual(report.faults,[]);
   report.selectedService=spec.id;report.idleThroughout=idle;report.forwardSamples=outbound.length;report.walkTouchSamples=walkHistory.length;
   report.result="PASS L2 north ring non-stop over the actual join to Floating Bay, then on foot to the dry bank";
   report.saveIsolation="PASS current trial only, old v2, initial, through, dual and Jade slots unchanged. No reload in this one-way case";
   flush();return;
 }
}
async function sightProof(name,phase,lockedS,short){
 if(!sight)return;
 const q=await state(),raw=await page.locator('#world').getAttribute('data-u01-rider-sight');
 const view=raw?JSON.parse(raw):null;
 assert.equal(q.phase,phase);
 if(lockedS!=null)assert(Math.abs(lockedS-q.s)<.001&&q.v===0);
 if(phase==='ride'&&sight==='fixed'){
   assert(view&&view.baseM>1.28&&view.rangeM>1.18&&view.rangeM<=view.baseM);
   if(short)assert(view.hits>0&&view.rangeM<view.baseM-.25&&!view.blocked);
   else assert(view.hits===0&&Math.abs(view.rangeM-view.baseM)<.025);
 }else assert.equal(view,null);
 report.sight.observations.push({name,p:q.p,cart:q.cart,s:q.s,v:q.v,phase:q.phase,view});
 await capture('sight-'+name);
}
async function dualJourney(){
 const first=await state();assert(first.ground&&first.collider&&!first.board&&first.active==="");
 assert(dist(pos(first.p),pos(firstFoot))<.20);
 assert(first.sceneOwners.length===(regional?5:2)&&first.sceneOwners.every(([id,s,v,selected])=>s===(id==="m02.tide-ledge"?1.8:3.6)&&v===0&&selected===0));
 if(regional){
   assert.deepEqual(first.sceneOwners.map(q=>q[0]),["m02.creekwind-south","m02.jade-south","m02.silver-ridge","m02.tide-ledge",localAtlasId]);
   const survey=await page.locator("#world").evaluate(c=>({jade:c.dataset.m02ProtectedWater,lake:c.dataset.m02LakeProtectedWater,
     contacts:JSON.parse(c.dataset.m02Branches),oldColliders:+c.dataset.m02LakeOldColliders,shore:c.dataset.m02LakeLine}));
   const shore=JSON.parse(read("studio/examples/m02/mirror-lake.earthwork.json"));
   assert.equal(survey.lake,shore.protectedOld.terrainWaterRoadSha256);
   assert.equal(survey.jade,"86fd3ed444e27c5d9d36268a3f5f31801be7600c9569ed321f056aeb6d4a1e6f");
   assert(survey.oldColliders>100&&survey.shore==="m02.mirror-lake.shore");
   for(const [id,layer]of [["m02.silver-ridge","L0"],["m02.tide-ledge","L-2"]]){
     const q=survey.contacts[id];
     assert(q.layer===layer&&q.oldCollidersUnchanged>100&&q.contacts>0&&q.maxGroundErrorM<=.013&&q.newFloorAndSupportBodies===10);
   }
   report.mount=survey;
 }
 log((regional?"five":"two")+" independent idle services from actual old-world entrance",first);
 await sightProof('foot','walk',3.6,false);
 for(const goal of westGoals)await walk(goal,.39);
 const near=await waitState(q=>q.board&&q.active,8500,"only current platform advertises boarding");
 assert(near.station===vWest.id);
 const owner=near.active, rest=q=>q.sceneOwners.filter(r=>r[0]!==owner), idle=rest(first);
 const other=idle[0];assert(other);assert.equal(owner,route.map.id);
 assert.equal(idle.length,regional?4:1);
 await by("board").tap();await waitState(q=>q.phase==="ride"&&q.active===owner,12000,"sole supported carriage");
 await sightProof('seat','ride',3.6,true);
 if(jade){
   assert((await by("auto").textContent()).includes(route.map.stops[1].title));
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
 const moving=await waitState(q=>q.s>vWest.sM+1.10&&q.v>.3&&q.target===target,23000,"actual selected service moves",movement);
 assert(moving.active===owner&&movement.every(q=>JSON.stringify(rest(q))===JSON.stringify(idle)));
 if(regional){
   assert(moving.actualFixedMotion[0]>0&&moving.actualFixedMotion[1]<=.052&&moving.queries>0&&!moving.collider);
   assert(movement.every(q=>!q.blocker&&q.phase==="ride"&&q.active===owner));
 }
 log("one physical local ride with inactive service unchanged",moving);
 if(sight){
   await waitState(q=>q.s>11.3&&q.v>.3&&q.target===target,60000,"clear the real first tree",movement);
   assert(movement.every(q=>!q.blocker&&q.phase==='ride'&&q.active===owner&&JSON.stringify(rest(q))===JSON.stringify(idle)));
   if(sight==='fixed')await page.waitForFunction(()=>{
    const v=JSON.parse(document.getElementById('world').dataset.u01RiderSight??'null');
    return v&&v.hits===0&&Math.abs(v.baseM-v.rangeM)<.025;
   },null,{timeout:48000});
   await sightProof('clear','ride',null,false);
 }
 if(regional)await capture(regional+"-active");else if(!jade)await capture("dual-"+dual+"-active");
 await page.locator("#map").tap();await page.locator("#chartIndex").tap();
 const selector=mine?"#chartBase":"#chartAll";
 const scope=page.locator(selector);await scope.waitFor({state:"visible",timeout:regional?55000:12000});
 await scope.tap();
 await page.waitForFunction(sel=>document.querySelector(sel)?.getAttribute("aria-pressed")==="true",selector,{timeout:regional?55000:12000});
 const atlas=page.locator("canvas[data-m02-rail]");await atlas.waitFor({state:"visible",timeout:14000});
 const actual=await atlas.getAttribute("data-m02-rail");
 const owners=JSON.parse(await atlas.getAttribute("data-m02-selected-atlases"));
 assert.equal(actual,mine?"2/1/1":extension?"10/21/4":regional?"9/17/4":"5/11/2");
 assert.deepEqual(owners,[owner]);
 const paused=await state();await hold(600);
 const stay=await state();assert.equal(paused.s,stay.s);
 assert.deepEqual(rest(paused),idle);assert.deepEqual(rest(stay),idle);
 log("current layer drawn on existing Atlas; gold path belongs only to occupied service",{actual,owners,other,...(regional?{idle}:{})});
 try{await capture((regional||"dual-"+dual)+"-atlas");}
 catch(e){report.captureNote="map screenshot timed out after control/ownership assertions";console.warn(String(e).split("\n")[0]);}
 await page.locator("#close").tap();
 await by("auto").tap();
 const stopped=await waitState(q=>q.v===0&&q.active===owner,18000,"stop and keep rider on physical line");
 assert.deepEqual(rest(stopped),idle);
 if(regional){
   assert(!stopped.blocker&&!stopped.target&&stopped.phase==="ride");
   assert(stopped.sceneOwners.every(([,,v,n])=>v===0&&n===0));
   log("navigation cancel; confirmed stationary, other vehicles untouched",stopped);
 }else if(jade){
   try{await capture("dual-jade-stopped");}
   catch(e){report.captureNote="stationary scene screenshot timed out; independent live movement and chart assertions retained";console.warn(String(e).split("\n")[0]);}
 }
 const saved=await page.evaluate(({candidateSlot,saveKey})=>({
    official:localStorage.getItem(saveKey),first:sessionStorage.getItem(saveKey),
    originalThrough:sessionStorage.getItem("windstars.m02-through."+saveKey),
    originalDual:sessionStorage.getItem("windstars.m02-dual."+saveKey),
    originalJade:sessionStorage.getItem("windstars.m02-jade."+saveKey),
    own:JSON.parse(sessionStorage.getItem(candidateSlot)),hook:typeof window.debug,
 }),{candidateSlot,saveKey});
 if(joint)assert.equal(saved.originalDual,JSON.stringify({...fixture,visits:["windstars.test.prior-dual"]}));
 for(const [k,value] of [["official","unmodified"],["first","frozen-preview"],["originalThrough","prior-through"],["originalJade","prior-jade"]]){
   assert.equal(saved[k],JSON.stringify({...fixture,visits:["windstars.test."+value]}));
 }
 assert.equal(saved.hook,"undefined");assert.equal(saved.own.position.region,upland?route.construction.paths[0].anchorId:lake?"windstars.base.site.mirror":baseRegion);
 assert.equal(saved.own.position.layer,mine?"L-2":"L0");
 if(regional)report.saveIdentity=saved.own.position;
 assert.deepEqual(report.faults,[]);
 report.result="PASS joint production touch "+(regional||dual);
 report.saveIsolation="PASS original v2 slots unchanged; current native berth region and "+(mine?"L-2":"L0");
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
 await page.addInitScript(({saveKey,candidateSlot,through,dual,fixture,joint})=>{
   if(location.origin!=="https://appassets.androidplatform.net")return;
   if(!sessionStorage.getItem(candidateSlot))sessionStorage.setItem(candidateSlot,JSON.stringify(fixture));
   if(through&&!sessionStorage.getItem(saveKey))sessionStorage.setItem(saveKey,JSON.stringify({...fixture,visits:["windstars.test.frozen-preview"]}));
   if(dual){
     for(const name of (joint?["jade","through","dual"]:["jade","through"])){
       const k="windstars.m02-"+name+"."+saveKey;
       if(!sessionStorage.getItem(k))sessionStorage.setItem(k,JSON.stringify({...fixture,visits:["windstars.test.prior-"+name]}));
     }
   }
   if(!localStorage.getItem(saveKey))localStorage.setItem(saveKey,JSON.stringify({...fixture,visits:["windstars.test.unmodified"]}));
 },{saveKey,candidateSlot,through,dual,fixture,joint});
 await boot();
 if(north)await northJourney();
 else if(dual)await dualJourney();
 else if(through)await throughJourney();
 else {
 const initial=await state();
 log("ordinary old-region save boot",initial);
 assert.equal(initial.phase,"walk");assert(initial.collider);assert(!initial.board);
 assert(dist(pos(where(initial)),pos(firstFoot))<.18);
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
