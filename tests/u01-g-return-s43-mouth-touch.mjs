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
const candidateSlot="windstars.u01-g-return-mouth-copy-v2.windstars.save.2";
const snapshot=JSON.parse(read(geo)),liftRide=true,both=process.env.WS_RETURN_BOTH_MOUTHS==="1";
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
 fixture.clock.hour=10.35;fixture.clock.flow=false;fixture.clock.mode=0;
 Object.assign(fixture.prefs,{quality:0,adaptive:false,volume:0,blur:false,shake:false});
 const bank=JSON.parse(read("studio/examples/m02/jade-west-return.geometry.json")).construction.stops[0];
 fixture.position=both?{region:"windstars.base.network.jade-valley",layer:"L0",xyz:bank.platform.center.map((v,i)=>v+(i===1?.015:0)),yaw:0}:{region:footpath?"windstars.base.network.creekwind":"windstars.base.site.meadow",layer:"L0",xyz:footpath?foot:[foot[0],foot[1]-ground(0,115),foot[2]-115],yaw:0};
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
  const u=new URL(r.request().url()).pathname;if(!["/favicon.ico","/sw.js","/__windstars_installed_build.json"].includes(u))report.faults.push("missing "+u);await r.fulfill({status:404,body:"undefined"});
 }
});
await ctx.route(/^https?:\/\/(?!appassets\.androidplatform\.net)/,r=>r.abort());
page.on("pageerror",e=>report.faults.push(String(e)));
page.on("console",msg=>{if(msg.type()==="error"&&!msg.text().includes("Failed to load resource"))report.faults.push(msg.text());});
const saveKey="windstars.save.2",hold=ms=>new Promise(r=>setTimeout(r,ms));
const state=()=>page.locator("#world").evaluate(c=>{
 const d=c.dataset, ary=k=>d[k]?.split(",").map(Number)??[];
 return {pilot:JSON.parse(d.m02S43Pilot??"null"),jade:JSON.parse(d.m02JadeMouth??"null"),exitRefused:d.s43ExitRefused??null,next:JSON.parse(d.m02S43Next??"null"),switch:JSON.parse(d.m02S43??"null"),lift:JSON.parse(d.m02LiftRide??"null"),x:ary("m02Cart")[0],s:+d.m02RailS,v:+d.m02Speed,p:ary("m02Player"),cart:ary("m02Cart"),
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
 const ready=await waitState(q=>q.ground&&q.collider&&q.board&&q.station===(both?"m02.jade-west-return.bank":"m02.east-meadow"),60000,"native original starting platform can board");
 assert.equal(ready.sceneOwners.length,4);log("board from actual old platform save",ready);
 await by("board").tap();
 const boarded=await waitState(q=>q.phase==="ride"&&q.switch,45000,"same native seated car");
 if(both){
   const exchange=await drive("back",q=>q.jade?.released&&q.jade.newCap&&!q.jade.oldCap&&q.v===0&&q.s>q.jade.boundary,
      "actual Jade old barrier clears only after real standstill, then touch is released",130000);
   assert.equal(exchange.revision,boarded.revision);
   await waitState(q=>q.v===0&&q.s===exchange.s&&q.jade?.released,25000,"no renewed traction while joystick released");
   const jade=await drive("back",q=>q.blocker==="m02.jade-mouth.physical-buffer"&&q.jade?.released&&q.s<q.jade.boundary-2&&q.v===0,
       "same cart enters actual Jade receiving steel and stops at its real inner cap",440000);
   assert.equal(jade.revision,boarded.revision);assert(jade.jade.moves.in>0&&jade.jade.newCap&&!jade.jade.oldCap);
   await by("exit").tap();
   await waitState(q=>q.phase==="ride"&&!q.collider,12000,"no player exit in the Jade engineering pocket");
   const centered=await drive("forward",q=>Math.abs(q.s-q.lift?.seam)<.00007&&q.v===0,
       "same cart reverses through Jade then boards original low shaft",500000);
   assert(centered.jade.moves.out>0);assert.equal(centered.lift.id,boarded.lift.id);assert.equal(centered.revision,boarded.revision);
   await waitState(q=>q.lift?.ready,55000,"positive actual low lift custody");
   await by("lift").tap();
   const loaded=await waitState(q=>q.lift?.phase==="transfer",85000,"no release before actual closed shaft gates");
   assert.equal(loaded.lift.owner,boarded.lift.id);assert.deepEqual(loaded.lift.gate,[false,false]);
   const carried=[];
   const high=await waitState(q=>{
     assert.equal(q.phase,"ride");assert.equal(q.collider,false);assert.equal(q.s,loaded.s);assert.equal(q.lift.id,boarded.lift.id);
     const delta=q.p[1]-q.cart[1]-.999;if(q.lift.phase==="transfer")carried.push(delta);
     assert.notEqual(q.lift.phase,"fault");
     return q.lift.side==="high"&&q.lift.phase==="dock"&&q.lift.permit;
   },600000,"same carriage and rider rise to true locked east landing");
   assert(high.lift.movingWithPin===0&&Math.abs(high.lift.y-19.73)<1e-5&&carried.length>10);
   assert(Math.max(...carried.map(Math.abs))<.00004);
   log("both old Jade mouth directions and true loaded high exit, still same car",{exchange,jade,centered,high});
 }
 const stopped=await drive("forward",q=>q.switch&&q.blocker==="s43.stop-select"&&q.v===0,"real cart stopped before positive lock");
 assert(stopped.s<stopped.switch.joinM-1.7);
 assert.equal(stopped.switch.steel,192);
 const choose=page.locator("#m02-rail-controls [data-s43=west]");
 const weather=async index=>{await page.locator("#settings").tap();await page.locator("#weather").selectOption({index});await page.locator("#close").tap();};
 await weather(2);
 await waitState(q=>q.pilot?.dry===false&&q.pilot.oldCap,20000,"actual rain retains old physical S43 stop");
 await choose.tap();
 const rain=await waitState(q=>q.pilot?.dry===false&&q.pilot.oldCap&&!q.pilot.active&&q.switch.read.locked==="main"&&!q.switch.selector.pending,
   20000,"wet selected WEST must refuse with real MAIN pin and old stop retained");
 assert.equal(rain.s,stopped.s);assert.equal(rain.v,0);log("wet refusal, original cap and MAIN pin remain",rain);
 await weather(0);
 await waitState(q=>q.pilot?.dry===true,20000,"actual dry mode");
 await choose.tap();
 const locked=await waitState(q=>q.pilot?.active&&q.pilot.newCap&&!q.pilot.oldCap&&q.pilot.lock==="west"&&q.switch.selector.authorized,
  90000,"actual independent WEST lock read before giving up old cap");
 const at=await drive("forward",q=>q.blocker==="s43.physical-end-buffer"&&q.s>q.pilot.boundary+2.0&&q.v===0,
   "same car crossed physical S43 return mouth and reached real new short cap",300000);
 assert(at.pilot.counts.forward>0&&at.pilot.newCap&&at.pilot.lock==="west");
 assert.equal(at.revision,stopped.revision);
 await by("exit").tap();
 await waitState(q=>q.phase==="ride"&&q.exitRefused==="closed-test"&&!q.collider,12000,"actual pocket prohibits dismount");
 const back=await drive("back",q=>q.v<0&&q.s<q.switch.joinM-2.24,"same car reverses across the dry mouth then original mechanical carrier",360000);
 assert(back.pilot.counts.forward>0&&back.pilot.counts.reverse>0&&back.pilot.lock==="west"&&back.pilot.newCap);
 assert.equal(back.revision,at.revision);assert.equal(back.revision,boarded.revision);assert.equal(back.lift.id,boarded.lift.id);
 const saved=await page.evaluate(({saveKey,candidateSlot})=>({old:localStorage.getItem(saveKey),normal:localStorage.getItem("windstars.u01-g-copy-v2."+saveKey),
   copy:localStorage.getItem(candidateSlot)}),{saveKey,candidateSlot});
 assert.equal(saved.old,JSON.stringify(fixture));assert.equal(saved.normal,JSON.stringify({...fixture,visits:["stock-G"]}));assert(saved.copy);
 assert.deepEqual(report.faults,[]);
 log("native pocket evidence",{locked,at,back});
 report.result=both?"PASS one actual cart both ways through both mouths and the same 19.73m lift; engineering only":"PASS same seated cart exposed actual locked dry S43 return mouth, exterior cap retained, wet request blocked";
 report.saveIsolation="PASS original and normal G distinct from dry commissioning";
 flush();
 }
}catch(e){report.error=String(e.stack??e);flush();throw e;}
finally{await browser.close();}
