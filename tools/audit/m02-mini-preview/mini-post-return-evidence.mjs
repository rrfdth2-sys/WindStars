// Offline existing native production origin, touch only after an ordinary
// legacy save is seeded. The isolated Chrome slot must be explicitly released.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write,readdirSync,statSync,mkdirSync} from "node:fs";
import {resolve,join,extname} from "node:path";
import {chromium} from "playwright";
import {createServer} from "vite";
import {shaftCivilSHA,shaftPath} from "../tools/m02-shaft-pin.mjs";
const argv=process.argv.slice(2);assert.equal(argv.length,2,"WEB_DIR EVIDENCE_DIR required");
const [web,out]=argv.map(x=>resolve(x)),origin="https://appassets.androidplatform.net";
const hash=b=>createHash("sha256").update(b).digest("hex"),json=p=>JSON.parse(read(p));
const build=json(web+".receipt.json");
const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
 const p=join(web,name),s=statSync(p);
 return s.isFile()?[{name,bytes:s.size,sha256:hash(read(p))}]:[];
});
assert.equal(build.result.sha256,hash(JSON.stringify(files)));
assert.equal(build.result.sha256,"e5bd12e8b2afb1fa7b12a4b9452f07fb8f89a52d5e245d751b5b7ea30729fafb");
assert.equal(build.source.shaft.pin,shaftCivilSHA);
assert.equal(shaftCivilSHA,hash(read(join(web,shaftPath))));
assert.equal(build.source.shaft.harness,hash(read("tests/m02-shaft-touch.mjs")));
assert.equal(process.env.WS_M02_SHAFT_CHROME_RELEASED,"1","Browser held by other WindStars real Web tests");
mkdirSync(out,{recursive:false,mode:0o700});
const report={schema:"windstars.m02.shaft-touch.v1",source:build.result,site:shaftCivilSHA,harness:build.source.shaft.harness,
 status:"HOLD",android:"NOT RUN",scope:"Only the new shaft handover and conservative return at the original stations. No other Ridge/Saddle rail replay.",
 events:[],screens:{},faults:[]};
const flush=()=>write(join(out,"receipt.json"),JSON.stringify(report,null,2)+"\n",{mode:0o600});
const mark=(label,q)=>{report.events.push({label,...q});flush();console.log(label,JSON.stringify(q));};
flush();
const tide=json("studio/examples/m02/tide-ledge.route.json").construction.stops.at(-1),
 ridge=json("studio/examples/m02/silver-ridge.route.json").construction.stops[0];
const server=await createServer({configFile:false,logLevel:"error",server:{middlewareMode:true,watch:null,hmr:false},
 optimizeDeps:{noDiscovery:true,include:[]}});
let seed,slot,preserved;
try{
 const {migrate,SLOT,OLD,ORIGINAL,RESTORE}=await server.ssrLoadModule("/src/core/save.ts");
 seed=migrate({open:[0,1],found:[5,20]});
 Object.assign(seed.clock,{hour:10.35,flow:false,mode:0});
 Object.assign(seed.prefs,{quality:0,adaptive:false,volume:0,blur:false,shake:false});
 const base=[-106,-26,-199],p=tide.platform.center.map((v,i)=>v-base[i]+(i===1?.015:0));
 seed.position={region:"windstars.base.network.tide-hall",layer:"L-2",xyz:p,yaw:0};
 seed.visits=["windstars.test.unmodified"];
 slot="windstars.u01-g-m02-unified-copy-v2."+SLOT;
 preserved={[SLOT]:JSON.stringify(seed),[OLD]:JSON.stringify({open:[0,1],found:[5,20]}),
 [ORIGINAL]:JSON.stringify({open:[0],found:[5]}),[RESTORE]:JSON.stringify({...seed,visits:[]}),
 ["windstars.u01-g-copy-v2."+SLOT]:JSON.stringify({...seed,visits:["windstars.test.stable-g"]}),
 ["windstars.u01-g-ridge-link-copy-v2."+SLOT]:JSON.stringify({...seed,visits:["windstars.test.predecessor"]})};
}finally{await server.close();}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN??"/usr/bin/chromium",headless:true,args:[
 "--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader",
 "--disable-background-timer-throttling","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding"]});
const context=await browser.newContext({viewport:{width:850,height:460},deviceScaleFactor:.45,hasTouch:true,isMobile:true,serviceWorkers:"block"});
const page=await context.newPage(),cdp=await context.newCDPSession(page);
const types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".wasm":"application/wasm",
 ".png":"image/png",".gltf":"model/gltf+json",".glb":"model/gltf-binary",".jpg":"image/jpeg",".txt":"text/plain"};
await context.route(origin+"/**",async r=>{
 const p=join(web,decodeURIComponent(new URL(r.request().url()).pathname));
 try{assert(p.startsWith(web+"/"));await r.fulfill({status:200,contentType:types[extname(p)]??"application/octet-stream",body:read(p)});}
 catch{const name=new URL(r.request().url()).pathname;if(!["/favicon.ico","/sw.js"].includes(name))report.faults.push("missing "+name);
   await r.fulfill({status:404});}
});
await context.route(/^https?:\/\/(?!appassets\.androidplatform\.net)/,r=>r.abort());
page.on("pageerror",e=>report.faults.push(String(e)));
page.on("console",m=>{if(m.type()==="error"&&!m.text().includes("Failed to load resource"))report.faults.push(m.text());});
await context.addInitScript(({preserved,origin})=>{
 if(location.origin!==origin||sessionStorage.getItem("windstars-shaft-seeded"))return;
 for(const [k,v] of Object.entries(preserved))localStorage.setItem(k,v);
 sessionStorage.setItem("windstars-shaft-seeded","1");
},{preserved,origin});
const state=()=>page.locator("#world").evaluate(c=>{
 const d=c.dataset,j=k=>JSON.parse(d[k]??"null"),a=k=>d[k]?.split(",").map(Number)??[];
 return {site:j("m02TideShaft"),switch:j("m02TideSwitch"),proof:j("m02TideProofs"),lift:j("m02LiftRide"),owners:j("m02DualTrains"),
  s:+d.m02RailS,v:+d.m02Speed,p:a("m02Player"),cart:a("m02Cart"),step:a("m02RailMotion"),serial:+d.m02RideRevision,
  label:document.querySelector("#en")?.textContent,phase:d.m02RidePhase,ui:d.m02DualActive,station:d.m02Station,goal:d.m02Target,
  board:d.m02CanBoard==="true",ground:d.m02Feet==="true",collider:d.m02AvatarCollider==="true",
  blocker:d.m02Blocker,obstacle:j("m02TideObstacle"),reverseBrake:j("m02TideReverseBrake"),dismount:j("m02ShaftDismount"),queries:+d.m02Queries};
});
const shot=async n=>{report.screens[n]=hash(await page.screenshot({path:join(out,n+".png"),timeout:45000}));flush();};
const key=k=>page.locator('#m02-rail-controls [data-m02="'+k+'"]');
const points=k=>page.locator('#m02-rail-controls [data-m02-shaft="'+k+'"]');
const closeTo=(a,b,delta=.00008)=>Math.abs(a-b)<delta;
const hold=ms=>new Promise(r=>setTimeout(r,ms));
async function wait(label,fn,max=150000){
 const begin=Date.now();let last=begin;
 for(;;){
   const q=await state();
   if(fn(q))return q;
   if(Date.now()-last>20000){last=Date.now();console.log(label,JSON.stringify({s:q.s,v:q.v,label:q.label,lift:q.lift,switch:q.switch,blocker:q.blocker,obstacle:q.obstacle}));}
   assert(Date.now()-begin<max,label+" timeout "+JSON.stringify(q));assert.deepEqual(report.faults,[]);
   await hold(110);
 }
}
async function drive(ctl,fn,label,max=600000,expectedStop=false){
 const p=await key(ctl).boundingBox();assert(p,label+" missing controls");
 const tp=[{x:p.x+p.width/2,y:p.y+p.height/2,id:4,radiusX:6,radiusY:6,force:1}];
 await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:tp});
 try{
   const q=await wait(label,q=>{
     if(q.blocker&&!expectedStop)throw Error(label+" blocked: "+JSON.stringify(q));
     assert.equal(q.phase,"ride");return fn(q);
   },max); mark(label,{s:q.s,v:q.v,lift:q.lift,cart:q.cart,revision:q.serial,shapeQueries:q.queries,proof:q.proof});return q;
 }finally{await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});}
}
async function berth(id){
  await key("auto").tap();
  await page.locator('#m02-rail-controls [data-m02-destination="'+id+'"]:visible').tap();
  await wait("active manual berth "+id,q=>q.goal===id&&q.v===0,30000);
}
async function dockArrival(direction,at){
  await wait("physical load custody eligible",q=>q.lift?.ready&&q.s===at,90000);
  await key("lift").tap();
  const trans=await wait("in-motion loaded custody",q=>q.lift?.phase==="transfer");
  assert.equal(trans.lift.owner,trans.site.id);assert.deepEqual(trans.lift.gate,[false,false]);assert.deepEqual(trans.lift.pins,[false,false]);
  assert.equal(trans.s,at);assert.equal(trans.v,0);
  await key("forward").tap();
  await key("exit").tap();
  const hold=await state();assert.equal(hold.s,at);assert.equal(hold.phase,"ride");assert.equal(hold.collider,false);
  let raw=0,maxGap=0;
  const end=await wait("physical "+direction+" lock",q=>{
    assert.notEqual(q.lift?.phase,"fault",JSON.stringify(q.lift));
    assert.equal(q.lift.id,trans.site.id);assert.equal(q.s,at);assert.equal(q.v,0);
    assert.equal(q.phase,"ride");assert.equal(q.collider,false);
    if(q.lift.phase==="transfer"){
      raw++;assert(q.label.startsWith("L-1")&&q.lift.movingWithPin===0);
      const v=Math.abs(q.p[1]-q.cart[1]-.999);
      maxGap=Math.max(maxGap,v);assert(v<.00008);
    }
    return q.lift.side===direction&&q.lift.phase==="dock"&&q.lift.permit;
  },450000);
  assert(raw>6);assert.equal(end.lift.pins[direction==="high"?1:0],true);
  assert.deepEqual(end.proof.ports,[true,true]);
  const shifted=end.cart[1]-trans.site.center[1];
  assert(closeTo(shifted,direction==="high"?trans.site.rise:0));
  mark("carried "+direction,{sameIdentity:end.lift.id,y:end.cart[1],s:end.s,movingReads:raw,maxGap,midairInputsRefused:true,
    mechanics:end.lift});
  return end;
}
async function mapEvidence(layer,name){
 await page.locator("#map").tap();
 const tab=page.locator('#layerNav [data-layer="'+layer+'"]');
 await tab.waitFor({state:"visible",timeout:30000});
 assert.equal(await tab.getAttribute("aria-pressed"),"true","actual riding map layer");
 const native=page.locator("canvas[data-m02-rail]:visible").first();
 await native.waitFor({state:"visible",timeout:30000});
 const ink=(await native.getAttribute("data-m02-rail")).split("/").map(Number);
 assert(ink[0]>=1&&ink[1]>=1&&ink[2]>=1,"missing real stop, line or living car");
 await shot(name);mark("world chart "+layer,{layer,counts:ink});await page.locator("#close").tap();
}
async function verifySaves(label){
 const got=await page.evaluate(({slot,keys})=>({keys:Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),copy:localStorage.getItem(slot)}),
  {slot,keys:Object.keys(preserved)});
 assert.deepEqual(got.keys,preserved);
 const data=JSON.parse(got.copy);assert(data&&data.stars.length===seed.stars.length);
 mark(label,{oldKeys:Object.fromEntries(Object.entries(got.keys).map(([k,v])=>[k,hash(v)])),
   copyHash:hash(got.copy),storedPosition:data.position});
 return data;
}
async function boot(){
 await page.goto(origin+"/index.html",{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:260000});
 const r=await page.evaluate(()=>[document.body.dataset.ready,document.querySelector("#loading")?.textContent]);
 assert.equal(r[0],"1",r[1]);
}
try{
 await boot();
 const q0=await wait("original Tide Hall board eligibility",q=>q.board&&q.station===tide.id,60000);
 assert(q0.site.noPublicRouting&&q0.site.registered.length===6&&q0.site.seams.length===3);
 assert.equal(q0.site.stop.length,5);assert(q0.ground&&q0.collider&&q0.site.site===shaftCivilSHA);
 assert.equal(q0.owners.length,3);assert.equal(q0.owners.filter(x=>x[0]==="m02.ridge-tide").length,1);
 assert(!q0.owners.some(x=>x[0]==="m02.silver-ridge"||x[0]==="m02.tide-ledge"));
 await verifySaves("legacy slots preserved at cold boot");
 await key("board").tap();
 const seated=await wait("ordinary touch boarding",q=>q.phase==="ride"&&q.lift?.id===q0.site.id);
 assert(seated.serial===1&&!seated.collider);
 assert.equal(await key("lift").isVisible(),false);
 assert.equal(await points("west").isVisible(),false);
 const st=q0.site;
 await drive("forward",q=>closeTo(q.s,st.signal)&&q.v===0,"physical signal hold before requesting turnout",90000);
 await shot("old-track-locked");
 await points("west").tap();
 const locked=await wait("separate actual west rail and pin",q=>q.switch?.selected==="west"&&q.switch.real.proved&&
   q.switch.real.locked==="west"&&!q.switch.real.moving&&q.switch.authorized);
 assert.equal(locked.s,Number(st.signal.toFixed(5)));
 await drive("forward",q=>closeTo(q.s,st.deck)&&q.v===0,"same cart reaches lower carrier");
 await shot("lower-deck");
 await dockArrival("high",Number(st.deck.toFixed(5)));
 await drive("forward",q=>q.s>st.highPort+2.20,"roll out of locked high carrier");
 mark("actual upper original fixed rail reached",await state());
 await drive("back",q=>closeTo(q.s,st.deck)&&q.v===0,"re-enter the physically aligned upper deck");
 await dockArrival("low",Number(st.deck.toFixed(5)));
 const reverse=await drive("back",q=>closeTo(q.s,st.signal)&&q.v===0,"cross turnout in reverse and stop clear");
 assert(reverse.reverseBrake?.observations===1&&reverse.reverseBrake.brake==="brake"&&reverse.reverseBrake.v===0&&
   closeTo(reverse.reverseBrake.s,st.reverseSignal),"live physical brake proof on the branch side before reentry");
 mark("fresh west bond before reverse traversal",reverse.reverseBrake);
 await points("main").tap();
 await wait("restore original main alignment",q=>q.switch?.selected==="main"&&q.switch.real.locked==="main"&&q.switch.real.proved&&!q.switch.real.moving);
 const back=await drive("back",q=>q.station===tide.id&&q.v===0,"return to exact old Tide Hall berth");
 const regionalGate=back.proof.fixed.reverse>0&&back.proof.headRays>1000&&back.step[1]<=.020&&back.lift.id===st.id;
 report.inheritedRegionalGate={status:regionalGate?"UNEXPECTED_REGIONAL_SCOPE":"HOLD_UNCHANGED",fixedReverse:back.proof.fixed.reverse,headRays:back.proof.headRays,maximumStepM:back.step[1],firstRegionalJoinM:127.50034580084423};
 mark("strict regional gate separate unchanged",report.inheritedRegionalGate);
 assert(!regionalGate&&back.s===1.8&&back.v===0&&back.lift.id===st.id&&back.proof.headRays>1000&&back.step[1]<=.020);
 assert.equal(report.events.find(x=>x.label==="carried high")?.mechanics.y,58.43519482333088);
 assert.equal(report.events.find(x=>x.label==="carried low")?.mechanics.y,0);
 assert.equal(report.events.find(x=>x.label==="roll out of locked high carrier")?.s>st.highPort+2.2,true);
 await verifySaves("old six keys unchanged immediately before post-roundtrip alight");
 assert(Math.hypot(...back.cart.map((v,i)=>v-q0.cart[i]))<.0001);
 await key("exit").tap();
 const landedTide=await wait("original Tide Hall foot contact and capsule",q=>q.phase==="walk"&&q.ground&&q.collider&&q.board);
 assert(landedTide.dismount?.id===tide.id&&landedTide.dismount?.capsuleEnabled&&landedTide.dismount.stanceM===.058);
 assert(Math.hypot(...landedTide.dismount.xyz.map((x,i)=>x-tide.platform.center[i]-(i===1?.058:0)))<.002);
 mark("canonical physical dismount",landedTide.dismount);
 const saved=await verifySaves("round trip and unaltered legacy slots");
 assert.equal(saved.position.region,seed.position.region);assert.equal(saved.position.layer,seed.position.layer);
 await shot("returned-donor");
 await page.reload({waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:260000});
 assert.equal(await page.locator("body").getAttribute("data-ready"),"1");
 const reload=await wait("cold restore returns stable original berth",q=>q.board&&q.station===tide.id,90000);
 assert.equal(reload.serial,0);assert(reload.switch.real.locked==="main"&&!reload.switch.real.moving);
 const returned=await verifySaves("candidate cold reload and legacy isolation");
 assert.equal(returned.position.region,saved.position.region);assert.equal(returned.position.layer,saved.position.layer);
 const poseError=returned.position.xyz.map((x,i)=>x-saved.position.xyz[i]),lengthM=Math.hypot(...poseError);
 mark("cold standing pose delta",{xyzM:poseError,lengthM,toleranceM:.002});
 assert(lengthM<.002);
 assert.deepEqual(report.faults,[]);
 report.status="PASS_COMPACT_SAME_SESSION_ROUNDTRIP_ALIGHT_RELOAD";
}catch(e){report.error=String(e.stack??e);throw e;}
finally{flush();await browser.close();}
