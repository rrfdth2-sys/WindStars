import assert from "node:assert/strict";
import {chromium} from "playwright";
import {createServer} from "vite";
import {createHash} from "node:crypto";
import {mkdirSync,readdirSync,readFileSync as read,writeFileSync as write,statSync} from "node:fs";
import {resolve,join,extname} from "node:path";
const [web,out]=process.argv.slice(2).map(p=>resolve(p)),sha=b=>createHash("sha256").update(b).digest("hex"),json=p=>JSON.parse(read(p)),url="https://appassets.androidplatform.net";
const size=(process.env.WS_YARD_MOBILE_TEST_VIEWPORT??"393x852").split("x").map(Number);
assert(size.length===2&&size[0]>=320&&size[1]>=320);
const closedReceiver=process.env.WS_M02_YARD_SHAFT_CLOSED_RECEIVER_TOUCH==="1";
const receipt=json(web+".receipt.json");
const inv=readdirSync(web,{recursive:true}).sort().flatMap(name=>{const p=join(web,name),s=statSync(p);return s.isFile()?[{name,bytes:s.size,sha256:sha(read(p))}]:[]});
assert.equal(sha(JSON.stringify(inv)),receipt.result.sha256);assert(inv.some(x=>x.name.includes("m02-unified-yard")));
assert.equal(sha(read(join(web,"v01f/ridge-tide-site.json"))),receipt.source.shaft.pin);
const anchor=json("recovery/unified-transfer-overlap-screen.json").deck;
mkdirSync(out,{mode:0o700});
const result={status:"HOLD",source:receipt.result,scope:"Actual private Chromium mobile gear tap, modal close and safe physical phase + touch control regression. No archive bridge, business change, release or Android.",viewport:{width:size[0],height:size[1]},events:[],faults:[]};
const flush=()=>write(join(out,"receipt.json"),JSON.stringify(result,null,2)+"\n",{mode:0o600});const mark=(name,data={})=>{result.events.push({name,...data});flush();};flush();
const district=resolve(process.env.WS_M02_PINNED_DISTRICTS??"../ws-m02-recovery-inputs/field-habitat-v1/districts.json");
assert.equal(sha(read(district)),receipt.source.world);
globalThis.location=new URL(url+"/index.html");
process.env.NODE_ENV="production";
const v=await createServer({mode:"production",configFile:false,logLevel:"error",define:{__WS_PRIVATE_CREEK__:"true",__WS_PRIVATE_FACADES__:"true"},
 plugins:[{name:"pinned",enforce:"pre",resolveId(id,src){return id==="./districts.json"&&src?.endsWith("/cartography/active.ts")?district:null;}}],server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,include:[]}});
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
 const cx=await browser.newContext({viewport:{width:size[0],height:size[1]},deviceScaleFactor:.42,isMobile:true,hasTouch:true,acceptDownloads:true,serviceWorkers:"block"});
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
 const recordDOM=()=>page.evaluate(()=>{
   const events=[];window.order5InputAudit=events;
   for(const type of ["pointerdown","touchstart","keydown","keyup","click"]){
     document.addEventListener(type,e=>{
       const b=e.target.closest?.("[data-yard]");
       if(b)events.push({type,name:b.dataset.yard,trusted:e.isTrusted,disabled:b.disabled,key:e.code??null});
     },true);
   }
 });
 const observed=()=>page.evaluate(()=>window.order5InputAudit??[]);
 const realTarget=async(c)=>{
   const b=await c.boundingBox();assert(b&&b.height>=44);
   const x=b.x+b.width/2,y=b.y+b.height/2;
   assert(await c.evaluate((el,p)=>document.elementFromPoint(p.x,p.y)===el,{x,y}));
   return {x,y,id:1};
 };
 const pulseTouch=async(c)=>{
   const a=await realTarget(c);
   await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[a]});
   await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
 };
 const waitTicks=async(c=2)=>page.evaluate(n=>new Promise(resolve=>{const step=()=>--n===0?resolve():requestAnimationFrame(step);requestAnimationFrame(step);setTimeout(resolve,1500);}),c);
 const focusNative=async c=>{await c.focus();return c.evaluate(el=>document.activeElement===el);};
 async function mixedActivation(name){
   const c=control(name),p=await realTarget(c),eventsBefore=(await observed()).length;
   assert(await c.isEnabled());assert(await focusNative(c));
   await page.keyboard.press("Enter");
   await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[p]});
   await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
   await waitTicks(2);
   const own=(await observed()).slice(eventsBefore).filter(e=>e.name===name);
   assert(own.some(e=>e.trusted&&e.type==="keydown"&&e.key==="Enter"),JSON.stringify(own));
   assert(own.some(e=>e.trusted&&(e.type==="touchstart"||e.type==="pointerdown")),JSON.stringify(own));
   return own;
 }
 await boot();await recordDOM();
 const base=await wait("ordinary grounded transfer platform",s=>s.yard?.grounded&&s.old?.length===3,30000);
 assert(base.sealed.metres>1040&&!base.sealed.routable);assert(!base.yard.occupiedAvatar&&!base.yard.routeGrant);
 const initial=await save();assert.deepEqual(initial.legacy,old);assert(!base.parked);
 const deploy=control("deploy");assert(await deploy.isDisabled());
 let beginning=(await observed()).length;
 await pulseTouch(deploy); await waitTicks(2);
 let away=await state();
 assert(!away.yard.dock.open&&!away.yard.dock.physicalPlate);
 mark("physical off-berth: ramp refuses real pointer",{pose:{speed:away.yard.v,waitingAt:away.yard.mine.berth,dockOpen:away.yard.dock.open},dom:(await observed()).slice(beginning)});
 const callStart=(await observed()).length;
 await tap("call");
 mark("trusted touch calls original minecart",(await observed()).slice(callStart));
 // The moving state and negative gate are observed concurrently, not
 // reconstructed after arrival or from a disabled button alone.
 const moving=await wait("real moving same minecart",q=>q.yard?.mine.moving&&Math.abs(q.yard.v)>.10,60000);
 assert(await deploy.isDisabled());
 beginning=(await observed()).length;
 await pulseTouch(deploy);await waitTicks(1);
 const movingAfter=await state();
 assert(movingAfter.yard.mine.moving&&Math.abs(movingAfter.yard.v)>0);
 assert(!movingAfter.yard.dock.open&&!movingAfter.yard.dock.physicalPlate&&movingAfter.yard.mine.id===base.yard.mine.id);
 mark("moving deploy refuses real pointer",{before:moving.yard.v,after:movingAfter.yard.v,dom:(await observed()).slice(beginning)});
 const arrival=await wait("original minecart arrived once at platform",s=>s.yard?.status==="rider-confirmation"&&s.yard.v===0&&!s.yard.mine.moving);
 assert.equal(arrival.yard.mine.id,base.yard.mine.id);
 assert.deepEqual(arrival.old,base.old);assert.deepEqual(arrival.yard.passenger,base.yard.passenger);
 const openInput=await mixedActivation("deploy");
 const open=await wait("one physical ramp fixed with same vehicle",s=>s.yard?.dock?.open&&s.yard.dock.bodyFixed&&s.yard.dock.physicalPlate&&s.yard.v===0,30000);
 assert(await deploy.isDisabled());assert(await control("park").isDisabled());assert(await control("call").isDisabled());
 assert.equal(open.yard.dock.serial,base.yard.dock.serial);
 assert.deepEqual(open.yard.mine,arrival.yard.mine);assert(open.yard.dock.edge&&open.yard.dock.sill);
 mark("mixed native touch + keyboard deploy, one physical plate",{dom:openInput,serial:open.yard.dock.serial});
 await pulseTouch(deploy);
 const noDup=await wait("same plate after repeated touch",s=>s.yard?.dock?.open&&s.yard.dock.physicalPlate,5000);
 assert.equal(noDup.yard.dock.serial,open.yard.dock.serial);
 assert.deepEqual(noDup.yard.dock.edge,open.yard.dock.edge);assert.deepEqual(noDup.yard.dock.sill,open.yard.dock.sill);
 mark("duplicate deploy cannot produce second plate",{before:open.yard.dock.serial,after:noDup.yard.dock.serial});
 const leg=open.yard.dock.sill.map((v,i)=>v-open.yard.dock.edge[i]);
 const length=Math.hypot(leg[0],leg[2]),dir=[leg[0]/length,leg[2]/length];
 const stationOffset=p=>(p[0]-open.yard.dock.edge[0])*dir[0]+(p[2]-open.yard.dock.edge[2])*dir[1];
 const caseName=process.env.WS_M02_RELOAD_SCENARIO??"seated";
 assert(["threshold","standing","seated"].includes(caseName));
 result.caseName=caseName;
 async function walkTo(sign,note,gate){
   const b=await page.locator("#stick").boundingBox();assert(b);
   const analog=12;
   const x=b.x+55+dir[0]*sign*analog,y=b.y+55+dir[1]*sign*analog;
   assert(await page.locator("#stick").evaluate((el,p)=>el.contains(document.elementFromPoint(p.x,p.y)),{x,y}));
   await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y,id:12}]});
   try{return await wait(note,gate,120000);}
   finally{await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});}
 }
 // Input only. Release the actual joystick immediately after the first observed
 // approach, then verify the stationary contact. Small physical reverse touches
 // correct overshoot rather than relocating or overriding the avatar.
 async function stageMidPlate(){
   const b=await page.locator("#stick").boundingBox();assert(b);
   for(let i=0;i<10;i++){
     const q=await state(),from=stationOffset(q.yard.dock.player);
     if(from>=.33&&from<=.51&&q.yard.dock.grounded)return q;
     const sign=from<.42?1:-1;
     const analog=5.35;
     const x=b.x+55+dir[0]*sign*analog,y=b.y+55+dir[1]*sign*analog;
     assert(await page.locator("#stick").evaluate((el,p)=>el.contains(document.elementFromPoint(p.x,p.y)),{x,y}));
     await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y,id:12}]});
     try{
       await page.waitForFunction(({edge,dir,sign,from})=>{
         const a=JSON.parse(document.querySelector("#world").dataset.m02UnifiedYard??"null")?.dock?.player;
         if(!a)return false;
         const d=(a[0]-edge[0])*dir[0]+(a[2]-edge[2])*dir[1];
         return (d-from)*sign>Math.min(Math.abs(from-.405)*.75,.37);
       },{edge:open.yard.dock.edge,dir,sign,from},{polling:"raf",timeout:45000});
     }finally{await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});}
     const after=await state();
     mark("real joystick physical fine approach",{attempt:i+1,fromM:from,toM:stationOffset(after.yard.dock.player),grounded:after.yard.dock.grounded});
   }
   throw Error("True mid-plate could not be held with real touch input");
 }

 let p0;
 if(caseName==="threshold"){
   p0=await stageMidPlate();
   const progress=stationOffset(p0.yard.dock.player);
   const feet=p0.yard.dock.player;
   const dy=feet[1]-(open.yard.dock.edge[1]+(open.yard.dock.sill[1]-open.yard.dock.edge[1])*progress/length);
   assert(p0.yard.dock.grounded&&p0.yard.dock.open&&p0.yard.dock.physicalPlate&&!p0.yard.occupiedAvatar&&progress>.02&&progress<length-.02&&Math.abs(dy)<.10,JSON.stringify({progress,length,dy,dock:p0.yard.dock}));
   mark("real grounded pose over physical footplate, within its measured inclined face",{progress,plateLength:length,heightErrorM:dy,feet});
 }else{
   const inner=await walkTo(1,"same avatar physically entered stopped minecart",q=>q.yard?.dock?.open&&q.yard.dock.grounded&&stationOffset(q.yard.dock.player)>length+.22&&Math.abs(q.yard.dock.player[1]-q.yard.dock.sill[1])<.08);
   mark("real touch physical threshold crossing",{feet:inner.yard.dock.player,cart:inner.yard.mine.id});
   await tap("retract");
   const denial=await wait("actual walking avatar blocks plate retraction",q=>q.yard?.dock?.open&&q.yard.dock.bodyFixed&&q.yard.dock.blockedRetraction>open.yard.dock.blockedRetraction,25000);
   assert(!denial.yard.routeGrant&&denial.yard.dock.cabinFooting&&await control("park").isDisabled());
   mark("physical actor blocks fold, original cabin safe floor still present",{feet:denial.yard.dock.player,grounded:denial.yard.dock.grounded,cabinFooting:denial.yard.dock.cabinFooting,count:denial.yard.dock.blockedRetraction});
   if(caseName==="standing"){
     p0=await state();assert(p0.yard.dock.cabinFooting&&p0.yard.dock.grounded&&p0.yard.dock.seat.phase==="walk"&&!p0.yard.occupiedAvatar);
   }else if(caseName==="seated"){
     const sitInput=await mixedActivation("sit");
     p0=await wait("same avatar seated once",q=>q.yard?.dock?.seat?.phase==="seated"&&q.yard.occupiedAvatar&&q.yard.dock.seat.capsule===false,40000);
     assert.equal(p0.yard.dock.seat.revision,1);
     assert(await control("retract").isDisabled());assert(await control("park").isDisabled());assert(!p0.yard.routeGrant);
     assert.deepEqual(p0.yard.mine,arrival.yard.mine);
     mark("mixed trusted touch and keyboard seated only one revision",{dom:sitInput,revision:p0.yard.dock.seat.revision});
   }else{
     const outer=await walkTo(-1,"actor walks back on actual safe deck",q=>q.yard?.grounded&&q.yard.dock.grounded&&stationOffset(q.yard.dock.player)<-.68);
     assert(outer.yard.recovery?.landing?.dry);mark("actor back on real dry platform",outer.yard.recovery.landing);
     await tap("retract");
     await wait("physical plate closed before park",q=>q.yard?.dock&&!q.yard.dock.open&&!q.yard.dock.bodyFixed&&!q.yard.dock.physicalPlate,40000);
     await tap("park");
     const dep=await wait("original minecart physically leaves platform",q=>q.yard?.mine.moving&&Math.abs(q.yard.v)>.10,90000);
     assert.equal(dep.yard.mine.id,arrival.yard.mine.id);mark("actual original vehicle departed platform",{speed:dep.yard.v,actorStillOnPlatform:dep.yard.grounded});
     p0=await wait("same original vehicle parks away in its storage",q=>q.parked&&q.yard?.mine.berth===base.yard.mine.berth&&!q.yard.mine.moving&&q.yard.v===0&&q.yard.grounded);
     assert.equal(p0.yard.mine.id,arrival.yard.mine.id);
   }
 }
 const before=await save();assert.deepEqual(before.legacy,old);assert(before.copy);
 if(caseName!=="departed")assert(!before.park);
 result.before={legacy:before.legacy,candidatePosition:JSON.parse(before.copy).position,park:before.park,dock:p0.yard.dock,
  worldVehicles:p0.old,playerAt:p0.yard.dock.player, mine:p0.yard.mine};flush();
 const inspectControls=()=>page.evaluate(()=>{
   const expected=["#settings","#stick","#m02-rail-controls button","#m02-unified-yard-controls button","#touch #run","#touch #jump"];
   const visible=e=>!!e.getClientRects().length&&getComputedStyle(e).visibility!=="hidden";
   return expected.flatMap(selector=>Array.from(document.querySelectorAll(selector)).filter(visible).map(e=>{
     const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
     const hit=document.elementFromPoint(x,y);
     return {selector:e.id||e.dataset.yard||e.dataset.m02||selector,visible:true,target:e.contains(hit),disabled:!!e.disabled,width:r.width,height:r.height,
       source:hit?.closest("button,#stick,#m02-unified-yard-controls")?.id??""};
   }));
 });
 const check=async label=>{
   const all=await inspectControls(),by=id=>all.find(x=>x.selector===id);
   for(const id of ["settings","stick","deploy","retract","sit","stand"])assert(by(id)?.target,label+" "+JSON.stringify(all));
   assert(all.filter(x=>["board","forward","back","exit","lift","jump","run"].includes(x.selector)).every(x=>x.target),label+" "+JSON.stringify(all));
   assert(by("deploy").height>=44&&by("retract").height>=44&&by("stand").height>=44);
   mark(label,{hitTests:all});
 };
 await check("pre-menu center touch targets are unobstructed");
 await page.evaluate(()=>{
   window.gearAudit=[];
   for(const type of ["touchstart","pointerdown","click"]){
     document.addEventListener(type,e=>{
       const t=e.target.closest?.("#settings,#close,#content > summary,#exportSave,[data-yard]");
       if(t)window.gearAudit.push({name:t.id||t.dataset.yard||"summary",type,trusted:e.isTrusted});
       if(e.isTrusted&&type==="click"&&(t?.id==="settings"||t?.id==="close")){
         const raw=document.querySelector("#world").dataset.m02UnifiedYard;
         const y=raw&&JSON.parse(raw);
         if(y)window.gearAudit.push({physicalAtClick:t.id,dock:y.dock,occupiedAvatar:y.occupiedAvatar,v:y.v});
       }
     },true);
   }
 });
 const audit=()=>page.evaluate(()=>window.gearAudit);
 const nativeClick=async id=>assert((await audit()).some(x=>x.name===id&&x.type==="click"&&x.trusted),JSON.stringify(await audit()));
 // Use real touch only; never Esc, forced click, or a DOM click helper.
 await page.locator("#settings").tap({timeout:20000});await nativeClick("settings");
 const dlg=page.locator("dialog[open]");await dlg.waitFor({state:"visible",timeout:20000});
 assert.equal(await dlg.locator("#title").textContent(),"世界设置");
 await shot("settings-open-with-real-touch");
 const summary=dlg.locator("#content > summary");
 if(!await summary.evaluate(e=>e.parentElement.open))await summary.tap({timeout:20000});
 await dlg.locator("#exportSave").tap({timeout:20000});await nativeClick("exportSave");
 await page.waitForFunction(()=>/操作未完成.*安卓导出尚未就绪/.test(document.querySelector("#packStatus").textContent),{},{timeout:25000});
 mark("existing genuine export still requires original native bridge",{export:"HOLD",text:await dlg.locator("#packStatus").textContent()});
 await dlg.locator("#close").tap({timeout:20000});await nativeClick("close");await dlg.waitFor({state:"hidden",timeout:20000});
 const back=await wait("same phase after real settings close",q=>q.yard.dock.open&&q.yard.dock.physicalPlate&&q.yard.dock.bodyFixed&&q.yard.v===0,20000);
 assert.deepEqual(back.yard.mine,p0.yard.mine);assert.deepEqual(back.yard.passenger,p0.yard.passenger);assert.deepEqual(back.old,p0.old);
 assert(back.yard.receiver.closed&&back.yard.receiver.bufferSolid&&!back.yard.routeGrant);
 assert.equal(back.yard.dock.seat.phase,p0.yard.dock.seat.phase);assert.equal(back.yard.dock.seat.revision,p0.yard.dock.seat.revision);
 assert.equal(back.yard.occupiedAvatar,p0.yard.occupiedAvatar);
 const hitPoses=(await audit()).filter(x=>x.physicalAtClick);
 const atGear=hitPoses.find(x=>x.physicalAtClick==="settings"),atClose=hitPoses.find(x=>x.physicalAtClick==="close");
 assert(atGear?.dock&&atClose?.dock&&atGear.v===0&&atClose.v===0);
 assert(atGear.dock.open&&atClose.dock.open&&atGear.dock.physicalPlate&&atClose.dock.physicalPlate);
 assert(atGear.dock.seat.phase===p0.yard.dock.seat.phase&&atGear.dock.seat.revision===p0.yard.dock.seat.revision);
 const modalDrift=Math.hypot(...atClose.dock.player.map((v,i)=>v-atGear.dock.player[i]));
 const drift=Math.hypot(...back.yard.dock.player.map((v,i)=>v-atGear.dock.player[i]));
 assert(modalDrift<.03&&drift<.03,JSON.stringify({drift,modalDrift}));
 mark("actual trusted touch event physical anchors",{modalDrift,drift,gearProgressM:stationOffset(atGear.dock.player),closeProgressM:stationOffset(atClose.dock.player)});
 if(caseName==="threshold"){
   const a=stationOffset(atGear.dock.player),b=stationOffset(atClose.dock.player);
   assert(a>=.30&&a<=.55&&b>=.30&&b<=.55,JSON.stringify({atSettingsM:a,atCloseM:b,length}));
 }
 if(caseName==="threshold"){
   const z=stationOffset(back.yard.dock.player);assert(z>.02&&z<length-.02&&back.yard.dock.grounded);
 }else if(caseName==="standing")assert(back.yard.dock.cabinFooting&&back.yard.dock.grounded);
 else assert(back.yard.occupiedAvatar&&back.yard.dock.seat.capsule===false);
 await check("post-menu center touch targets are unobstructed");
 await shot("same-phase-after-real-settings-close");
 if(caseName==="seated"){
   await tap("stand");await nativeClick("stand");
   await wait("real stand from original seat remains functional",q=>q.yard.dock.seat.phase==="walk"&&q.yard.dock.grounded&&!q.yard.occupiedAvatar,40000);
 } else{
   await tap("retract");await nativeClick("retract");
   await wait("actual occupied plate still refuses retraction",q=>q.yard.dock.open&&q.yard.dock.physicalPlate&&q.yard.dock.blockedRetraction>back.yard.dock.blockedRetraction,28000);
 }
 assert.deepEqual((await save()).legacy,old);assert.deepEqual(result.faults,[]);
 result.final={physicalPhase:caseName,driftM:drift,oldKeysUnchanged:Object.keys(old).length,fullTrace:(await audit()).filter(x=>x.trusted),
   export:"HOLD_NO_NATIVE_EXPORT_CHANNEL",phaseReimport:"NOT_RUN",android:"NOT RUN",unsafeReposition:false,
   noOperationalRailM:0,unchangedYardAndSaddleCaps:true,
   postCloseControl:caseName==="seated"?"trusted Stand reached grounded walking":"trusted occupied Retract refused"};
 result.status="PASS_WEB_YARD_MOBILE_SETTINGS_TAP_"+caseName.toUpperCase();flush();
}catch(e){result.error=String(e.stack??e);flush();throw e;}finally{await browser.close();}
