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
const candidateSlot="windstars.u01-g-s43-next-copy-v2.windstars.save.2",withheld=process.env.WS_S43_EXPECT_WITHHELD==="1";
const snapshot=JSON.parse(read(geo)),liftRide=true;
const front=process.env.WS_S43_FRONT_CHECK??"",footpath=process.env.WS_S43_FOOTPATH==="1",stockMain=process.env.WS_S43_MAIN_PROOF==="1",stockCompare=process.env.WS_S43_MAIN_COMPARE==="1";
assert(!footpath||front==="bridge","old footpath witness requires exact bridge payload");
const pathStart=[322.8,111.4857142857],pathEnd=[319.2,107.3714285714];
mkdirSync(out,{recursive:true,mode:0o700});
const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{const p=join(web,name);return statSync(p).isFile()?[{name,sha256:hash(read(p)),bytes:statSync(p).size}]:[]});
const report={schema:"windstars.m02.world-touch.v1",result:"HOLD",android:"NOT RUN",saveIsolation:"NOT RUN",
  source:{next:hash(read("studio/examples/m02/jade-s43-return-foothill-next.candidate.json")),inner:hash(read("studio/examples/m02/jade-s43-return-inner-turn.candidate.json")),terrain:hash(read(geo)),route:hash(read("studio/examples/m02/creekwind-south.route.json")),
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
 fixture.clock.hour=10.35;fixture.clock.flow=false;
 Object.assign(fixture.prefs,{quality:0,adaptive:false,volume:0,blur:false,shake:false});
 fixture.position={region:footpath?"windstars.base.network.creekwind":"windstars.base.site.meadow",layer:"L0",xyz:footpath?foot:[foot[0],foot[1]-ground(0,115),foot[2]-115],yaw:0};
 report.stage="production s43 closed test";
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
 return {exitRefused:d.s43ExitRefused??null,next:JSON.parse(d.m02S43Next??"null"),switch:JSON.parse(d.m02S43??"null"),lift:JSON.parse(d.m02LiftRide??"null"),x:ary("m02Cart")[0],s:+d.m02RailS,v:+d.m02Speed,p:ary("m02Player"),cart:ary("m02Cart"),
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
 try{
   const q=await waitState(q=>{
     if(obs.length%60===0)log(label+" progress",{q});
     if(pred(q))return true;
     if(q.blocker&&q.blocker!=="s43.test-reverse-needs-brake"&&q.blocker!=="s43.stop-select"&&q.blocker!=="s43.native-pin-or-support"&&q.blocker!=="s43.physical-end-buffer"&&q.v===0)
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
 if(footpath){
   const first=await waitState(q=>q.ground&&q.collider,60000,"ordinary player on original cw-ring");
   assert(dist(pos(first.p),pathStart)<.3);
   const far=await walk(pathEnd,.30,100000),back=await walk(pathStart,.30,100000);
   assert(far.ground&&far.collider&&back.ground&&back.collider&&first.p[1]<19.5&&far.p[1]<19.5);
   assert(walkHistory.every(([p,,collider])=>collider&&p[1]<19.5));
   assert.deepEqual(report.faults,[]);
   log("continuous old cw-ring on original ground under true railway bridge and back",{first,far,back,walking:walkHistory});
   report.result="PASS actual landscape touch on unchanged under-bridge cw-ring out and back";flush();
 }else{
 const ready=await waitState(q=>q.ground&&q.collider&&q.board&&q.station==="m02.east-meadow",60000,"native original Meadow platform can board");
 assert.equal(ready.sceneOwners.length,4);log("board from actual old platform save",ready);
 await by("board").tap();await waitState(q=>q.phase==="ride"&&q.switch,45000,"same native seated car");
 const stopped=await drive("forward",q=>q.switch&&q.blocker==="s43.stop-select"&&q.v===0,"real cart stopped before positive lock");
 assert(stopped.s<stopped.switch.joinM-1.7);
 assert.equal(stopped.switch.steel,192);
 if(stockCompare){
   await page.locator("#m02-rail-controls [data-s43=main]").tap();
   const base=await drive("forward",q=>q.s>209.2||q.s>207.9&&q.s<208.2&&q.v===0&&q.blocker==="m02.visible.obstruction","exact physical main-S43 comparison at known point");
   assert.equal(base.switch.read.locked,"main"); assert.deepEqual(report.faults,[]);
   report.result=base.s>209.2?"PASS baseline physically crosses known issue":"EXPECTED main S43 real obstruction at previously observed exact point";
   log("same point, controlled input, normally locked pin and actual collider source",{base});flush();
 }else if(stockMain){
   await page.locator("#m02-rail-controls [data-s43=main]").tap();
   const real=await drive("forward",q=>q.v===0&&q.station==="m02.village-south",
     "positive original South Field main-line station reached with extension installed");
   assert.equal(real.switch.read.locked,"main");
   assert(Math.hypot(real.cart[0]-318.82453,real.cart[2]-125.09327)<.08);
   assert(real.next.windows.every(w=>w.forward===0&&w.reverse===0));
   await by("exit").tap();
   const off=await waitState(q=>q.phase==="walk"&&q.ground&&q.collider,20000,"original station actual exit");
   assert(Math.hypot(off.p[0]-319.86309,off.p[2]-123.36070)<.85);
   assert.deepEqual(report.faults,[]);log("original main physical station and old foot anchor retained",{real,off});
   report.result="PASS main line same old station still caps and supports ordinary alighting";flush();
 }else{
 const select=page.locator("#m02-rail-controls [data-s43=west]");
 await select.tap();
 const armed=await waitState(q=>q.switch?.selector.selected==="west"&&q.switch.selector.authorized,90000,"native West path and independent lock");
 assert.equal(armed.switch.read.locked,"west");assert.equal(armed.switch.read.seated,"west");
 assert(armed.next&&armed.next.admitted!==withheld,"native receiver state "+JSON.stringify(armed.next));
 assert.equal(armed.next.oldStopRetained,withheld);
 assert.equal(armed.next.externalPort,"CLOSED");
 assert(armed.next.proof.every(p=>p.proved));
 if(front){
   assert.equal(armed.next.windows.length,front==="bridge"?5:4);
   assert(armed.next.lengthM>(front==="bridge"?59:48));
 }
 log("measured physical turnout lock while stationary",{armed});
 const q=await drive("forward",q=>q.switch&&q.blocker==="s43.physical-end-buffer"&&q.s>=q.switch.testEndM-.90&&q.s<=q.switch.testEndM&&q.v===0,"same car crossed the physical switch into closed West test pocket");
 assert(!await page.locator("#m02-rail-controls [data-s43=main]").isVisible());
 await by("exit").tap();
 const refused=await waitState(q=>q.phase==="ride"&&q.collider===false&&q.exitRefused==="closed-test"&&q.label?.includes("禁止下车"),12000,"no exit from closed non-station");
 assert.equal(refused.station,"");assert.equal(refused.s,q.s);
 if(!withheld){
   assert(q.s-q.switch.joinM>(front==="bridge"?57:front==="farm"?46:30)&&q.next.windows.every(r=>r.forward>0));
   assert(q.next.fit.every(p=>p.gapM<=.001&&p.dot>=.99985)&&q.next.cuts>0);
   const back=await drive("back",x=>x.s<x.switch.joinM-2.25&&x.v<0,"same cart manually retreated through both new seams and the original locked turnout",400000);
   assert(back.next.windows.every(r=>r.forward>0&&r.reverse>0));
   assert.equal(back.switch.read.locked,"west");assert.equal(back.next.externalPort,"CLOSED");
 }else{
   assert(q.s-q.switch.joinM<8.18&&q.next.windows.every(r=>r.forward===0&&r.reverse===0));
   assert.equal(q.next.oldStopRetained,true);
 }
 const saved=await page.evaluate(({saveKey,candidateSlot})=>({old:localStorage.getItem(saveKey),
   ordinary:localStorage.getItem("windstars.u01-g-copy-v2."+saveKey),copy:localStorage.getItem(candidateSlot)}),{saveKey,candidateSlot});
 assert.equal(saved.old,JSON.stringify(fixture));assert.equal(saved.ordinary,JSON.stringify({...fixture,visits:["stock-G"]}));assert(saved.copy);
 assert.deepEqual(report.faults,[]);
 log("unregistered gated destination refused alighting; old saves unaffected",{at:refused});
 try{await capture("s43-sealed-end-native");}catch(e){report.captureHold=String(e);}
 report.result=withheld?"EXPECTED OLD PHYSICAL STOP WITH ADMISSION WITHHELD":"PASS same Meadow cart on guarded S43 plus both real receiver batches; external port CLOSED";
 report.saveIsolation="PASS independent copy; original and normal G unchanged";
 flush();
 }
 }
}catch(e){report.error=String(e.stack??e);flush();throw e;}
finally{await browser.close();}
