import assert from "node:assert/strict";
import {chromium} from "playwright";
import {createServer} from "vite";
import {createHash} from "node:crypto";
import {mkdirSync,readdirSync,readFileSync as read,writeFileSync as write,statSync} from "node:fs";
import {resolve,join,extname} from "node:path";
const [web,out]=process.argv.slice(2).map(p=>resolve(p)),sha=b=>createHash("sha256").update(b).digest("hex"),json=p=>JSON.parse(read(p)),url="https://appassets.androidplatform.net";
const closedReceiver=process.env.WS_M02_YARD_SHAFT_CLOSED_RECEIVER_TOUCH==="1";
const receipt=json(web+".receipt.json");
const inv=readdirSync(web,{recursive:true}).sort().flatMap(name=>{const p=join(web,name),s=statSync(p);return s.isFile()?[{name,bytes:s.size,sha256:sha(read(p))}]:[]});
assert.equal(sha(JSON.stringify(inv)),receipt.result.sha256);assert(inv.some(x=>x.name.includes("m02-unified-yard")));
assert.equal(sha(read(join(web,"v01f/ridge-tide-site.json"))),receipt.source.shaft.pin);
const anchor=json("recovery/unified-transfer-overlap-screen.json").deck;
mkdirSync(out,{mode:0o700});
const result={status:"HOLD",source:receipt.result,scope:"Real touch summons same minecart, walks the player in and out via the original physical footplate, proves occupied retraction blocked and then parks empty. One real avatar seats and stands while the cart is stopped. No loaded movement, passenger handoff, shaft link, or Android.",events:[],faults:[]};
const flush=()=>write(join(out,"receipt.json"),JSON.stringify(result,null,2)+"\n",{mode:0o600});const mark=(name,data={})=>{result.events.push({name,...data});flush();};flush();
const district=resolve("../ws-m02-recovery-inputs/field-habitat-v1/districts.json");
assert.equal(sha(read(district)),receipt.source.world);
globalThis.location=new URL(url+"/index.html");
process.env.NODE_ENV="production";
const v=await createServer({mode:"production",configFile:false,logLevel:"error",define:{__WS_PRIVATE_CREEK__:"true",__WS_PRIVATE_FACADES__:"true"},
 plugins:[{name:"pinned",enforce:"pre",resolveId(id,src){return id==="./districts.json"&&src?.endsWith("/cartography/active.ts")?district:null;}}],server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
let old,slot;
try{
 const {SLOT,OLD,ORIGINAL,RESTORE,SITE_IDS,migrate}=await v.ssrLoadModule("/src/core/save.ts");
 const {ground,area}=await v.ssrLoadModule("/src/land.ts");
 const s=migrate({open:[0,1],found:[5,20]});const [x,y,z]=anchor;assert.equal(area(x,z,y),0);
 Object.assign(s.clock,{hour:10.35,flow:false,mode:0});Object.assign(s.prefs,{quality:0,adaptive:false,volume:0,blur:false,shake:false});
 s.position={region:SITE_IDS[0],layer:"L+1",xyz:[x,y+.015-ground(0,115),z-115],yaw:0};s.visits=["windstars.test.unmodified"];
 old={[SLOT]:JSON.stringify(s),[OLD]:JSON.stringify({open:[0,1],found:[5,20]}),[ORIGINAL]:JSON.stringify({open:[0],found:[5]}),
  [RESTORE]:JSON.stringify({...s,visits:[]}),["windstars.u01-g-copy-v2."+SLOT]:JSON.stringify({...s,visits:["windstars.test.stable"]}),
  ["windstars.u01-g-ridge-link-copy-v2."+SLOT]:JSON.stringify({...s,visits:["windstars.test.predecessor"]})};
 slot="windstars.u01-g-m02-unified-copy-v2."+SLOT;
}catch(e){result.error=String(e.stack??e);flush();throw e;}finally{await v.close();}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN??"/tmp/chromium",headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-background-timer-throttling","--disable-renderer-backgrounding"]});
try{
 const cx=await browser.newContext({viewport:{width:850,height:470},deviceScaleFactor:.42,isMobile:true,hasTouch:true,serviceWorkers:"block"});
 await cx.addInitScript(({old,url})=>{if(location.origin===url&&!sessionStorage.getItem("yard-fixture-seeded")){for(const [k,v] of Object.entries(old))localStorage.setItem(k,v);sessionStorage.setItem("yard-fixture-seeded","yes");}},{old,url});
 const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".wasm":"application/wasm",".png":"image/png",".gltf":"model/gltf+json"};
 await cx.route(url+"/**",async route=>{const name=decodeURIComponent(new URL(route.request().url()).pathname),p=join(web,name);try{assert(p.startsWith(web+"/"));await route.fulfill({status:200,body:read(p),contentType:mime[extname(p)]??"application/octet-stream"});}catch{if(!["/favicon.ico","/sw.js","/__windstars_installed_build.json"].includes(name))result.faults.push(name);await route.fulfill({status:404});}});
 await cx.route(u=>u.protocol.startsWith("http")&&u.origin!==url,r=>r.abort());
 const page=await cx.newPage(),cdp=await cx.newCDPSession(page);
 page.on("pageerror",e=>result.faults.push(String(e)));
 const control=name=>page.locator(`#m02-unified-yard-controls [data-yard="${name}"]`);
 const state=async()=>{
   const q=await page.locator("#world").evaluate(c=>({yard:JSON.parse(c.dataset.m02UnifiedYard??"null"),sealed:JSON.parse(c.dataset.m02RecoveredForge??"null"),
     shaft:JSON.parse(c.dataset.m02TideShaft??"null"),old:JSON.parse(c.dataset.m02DualTrains??"null"),parked:localStorage.getItem("windstars.m02-unified-yard.park.v1")!==null}));
   if(closedReceiver&&q.yard){
     assert.deepEqual(q.yard.receiver,{closed:true,donorMounted:false,bufferEnabled:true,bufferSolid:true,authority:false});
     assert(q.shaft?.noPublicRouting===true&&q.shaft.id==="m02.ridge-tide.loaded"&&q.shaft.closedPort==="m02.ridge-link.run.end"&&
       q.shaft.externalCap?.id==="m02.ridge-link.saddle.limit"&&q.shaft.externalCap.hit>0&&q.shaft.externalCap.hit<1&&!q.yard.routeGrant);
   }
   return q;
 };
 const boot=async()=>{await page.goto(url+"/index.html",{waitUntil:"domcontentloaded"});await page.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:240000});const status=await page.locator("body").evaluate(body=>({ready:body.dataset.ready,loading:document.querySelector("#loading")?.textContent??null}));assert.equal(status.ready,"1",JSON.stringify(status));mark("app-ready");};
 const tap=async name=>{const c=control(name),b=await c.boundingBox();assert(b&&b.height>=44&&await c.isEnabled());const x=b.x+b.width/2,y=b.y+b.height/2;assert(await c.evaluate((e,p)=>document.elementFromPoint(p.x,p.y)===e,{x,y}));await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y,id:1}]});await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});};
 const save=()=>page.evaluate(({keys,slot,k})=>({legacy:Object.fromEntries(keys.map(x=>[x,localStorage.getItem(x)])),copy:localStorage.getItem(slot),park:localStorage.getItem(k)}),{keys:Object.keys(old),slot,k:"windstars.m02-unified-yard.park.v1"});
 const shot=async name=>{try{const hash=sha(await page.screenshot({path:join(out,name+".png"),timeout:16000}));mark(name,{sha256:hash});}catch(e){mark(name,{optionalUnavailable:String(e)});}};
 const wait=async(note,test,max=290000)=>{const t=Date.now();for(;;){const q=await state();assert.deepEqual(result.faults,[]);if(test(q))return q;if(Date.now()-t>max)throw Error(note+" "+JSON.stringify(q));await new Promise(r=>setTimeout(r,160));}};
 await boot();const base=await wait("ordinary grounded transfer platform",s=>s.yard?.grounded&&s.old?.length===3,30000);
 assert(base.sealed.metres>1040&&!base.sealed.routable);assert(!base.yard.occupiedAvatar&&!base.yard.routeGrant);
 assert.deepEqual((await save()).legacy,old);assert(!base.parked);assert(base.yard.dock&&!base.yard.dock.open&&!base.yard.dock.bodyFixed);assert(await control("deploy").isDisabled());await shot("yard-start");
 await tap("call");
 const arrival=await wait("empty minecart arrived at the platform",s=>s.yard?.status==="rider-confirmation"&&s.yard.v===0&&!s.yard.mine.moving);
 assert.deepEqual(arrival.old,base.old);assert.deepEqual(arrival.yard.passenger,base.yard.passenger);assert.equal(arrival.yard.mine.id,base.yard.mine.id);
 assert(Math.abs(arrival.yard.s-base.yard.s)>16&&!arrival.yard.occupiedAvatar);
 mark("mine-at-platform",{...arrival.yard});await shot("yard-arrival");
 await tap("deploy");
 const open=await wait("touch deployed real physical ramp and held the parked body",s=>s.yard?.dock?.open&&s.yard.dock.bodyFixed&&s.yard.dock.physicalPlate&&s.yard.v===0,30000);
 assert.equal(open.yard.dock.serial,base.yard.dock.serial);assert.deepEqual(open.yard.mine.xyz,arrival.yard.mine.xyz);
 assert.deepEqual(open.old,base.old);assert(await control("park").isDisabled());assert(await control("call").isDisabled());
 assert(open.yard.dock.sill&&open.yard.dock.edge);assert.equal(open.yard.dock.cabinFooting,false);mark("stationary physical plate",open.yard.dock);
 const b=open.yard.dock.bench;assert(b);assert(b.benchSupported&&b.standSupported&&b.standingClear&&b.torsoClear,JSON.stringify(b));
 mark("physical bench and safe standing dimensions",b);
 await shot("yard-dock-open");
 const leg=open.yard.dock.sill.map((v,i)=>v-open.yard.dock.edge[i]);
 const length=Math.hypot(leg[0],leg[2]),dir=[leg[0]/length,leg[2]/length];
 const stationOffset=p=>(p[0]-open.yard.dock.edge[0])*dir[0]+(p[2]-open.yard.dock.edge[2])*dir[1];
 async function walk(sign,note,predicate){
   const b=await page.locator("#stick").boundingBox();assert(b);
   // The fixture just loaded the ordinary saved yaw=0; no camera input.
   // Screen dy maps to world +z in the game's existing joystick.
   const x=b.x+55+dir[0]*sign*12,y=b.y+55+dir[1]*sign*12;
   const touchOwner=await page.locator("#stick").evaluate((el,p)=>{const actual=document.elementFromPoint(p.x,p.y);return {inside:el.contains(actual),hit:actual?.id??null,tag:actual?.tagName??null};},{x,y});
   assert(touchOwner.inside,"The touch joystick was covered: "+JSON.stringify(touchOwner));
   await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y,id:12}]});
   try{return await wait(note,s=>s.yard?.dock.open&&predicate(s.yard.dock),120000);}
   finally{await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});}
 }
 const inner=await walk(1,"actual touch walk onto stationary mine floor",d=>d.grounded&&stationOffset(d.player)>length+.22&&Math.abs(d.player[1]-d.sill[1])<.08);
 mark("avatar on real mine floor, no seat claimed",{player:inner.yard.dock.player,train:inner.yard.mine.id});
 await tap("retract");
 const blocked=await wait("real actor blocks retraction",q=>q.yard?.dock?.open&&q.yard.dock.bodyFixed&&q.yard.dock.blockedRetraction>open.yard.dock.blockedRetraction,25000);
 assert(!blocked.yard.occupiedAvatar&&!blocked.yard.routeGrant);assert.equal(blocked.yard.dock.cabinFooting,true);assert(await control("park").isDisabled());
 mark("physical avatar blocked retraction",{player:blocked.yard.dock.player});
 await tap("sit");
 const seated=await wait("real avatar occupied stationary bench",q=>q.yard?.dock?.seat?.phase==="seated"&&q.yard.occupiedAvatar&&q.yard.dock.seat.capsule===false,40000);
 assert.equal(seated.yard.dock.seat.revision,1);assert.deepEqual(seated.yard.mine,arrival.yard.mine);assert.deepEqual(seated.old,base.old);
 assert(await control("retract").isDisabled());assert(await control("park").isDisabled());assert(!seated.yard.routeGrant);
 mark("same player occupied real stationary seat",seated.yard);
 await shot("yard-seated");
 await tap("stand");
 const stood=await wait("real avatar stood on measured cabin floor",q=>q.yard?.dock?.seat?.phase==="walk"&&q.yard.dock.seat.capsule&&q.yard.dock.cabinFooting,30000);
 assert.equal(stood.yard.dock.seat.revision,2);assert.deepEqual(stood.yard.mine,arrival.yard.mine);assert(!stood.yard.occupiedAvatar);
 mark("same avatar released safely to original cabin floor",stood.yard);
 const outer=await walk(-1,"same touch avatar back and clear on platform",d=>d.grounded&&stationOffset(d.player)<-.68&&Math.abs(d.player[1]-d.edge[1])<.08);
 assert.equal(outer.yard.dock.cabinFooting,false);
 mark("same avatar safe on platform",{player:outer.yard.dock.player});
 await tap("retract");
 const shut=await wait("same body restored by touch after safe retraction",s=>s.yard?.dock&&!s.yard.dock.open&&!s.yard.dock.bodyFixed&&!s.yard.dock.physicalPlate&&s.yard.v===0,30000);
 assert.deepEqual(shut.yard.mine.xyz,arrival.yard.mine.xyz);assert.equal(shut.yard.dock.serial,base.yard.dock.serial);
 assert.deepEqual(shut.old,base.old);assert.equal(shut.yard.dock.bench,null);mark("empty closing safely restored vehicle type",shut.yard.dock);
 await tap("park");
 const returned=await wait("returned same minecart to original berth",s=>s.yard?.mine.berth===base.yard.mine.berth&&s.yard?.v===0&&!s.yard.mine.moving&&s.parked);
 assert.deepEqual(returned.old,base.old);assert.deepEqual(returned.yard.passenger,base.yard.passenger);
 assert.equal(returned.yard.mine.id,base.yard.mine.id);assert(Math.hypot(...returned.yard.mine.xyz.map((x,i)=>x-base.yard.mine.xyz[i]))<.001);
 const finished=await save();assert.deepEqual(finished.legacy,old);assert(finished.copy&&finished.park);
 mark("returned",{...returned.yard,parkHash:sha(finished.park)});await shot("yard-returned");
 await boot();const reloaded=await wait("two identities reload parked",s=>s.yard?.grounded&&s.old?.length===3,30000);
 const post=await save();assert.equal(post.park,finished.park);assert.deepEqual(post.legacy,old);assert.deepEqual(reloaded.yard.mine.xyz,returned.yard.mine.xyz);assert(!reloaded.yard.occupiedAvatar&&!reloaded.yard.dock.open&&!reloaded.yard.dock.bodyFixed);
 mark("cold-parked",{...reloaded.yard});result.status=closedReceiver?"PASS_UNIFIED_TOUCH_CLOSED_SHAFT_RECEIVER_AND_DOCKED_SEAT":"PASS_UNIFIED_REAL_TOUCH_DOCKED_MINER_SEAT";flush();
}catch(e){result.error=String(e.stack??e);flush();throw e;}finally{await browser.close();}
