// Exact unified B artifact, sequential clean profiles in one exclusive Chromium.
// Synthetic ordinary v2 saves only before boot; all interaction uses native touch.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write,readdirSync,statSync,mkdirSync} from "node:fs";
import {resolve,join,extname} from "node:path";
import {chromium} from "playwright";
import {createServer} from "vite";
const [web,out]=process.argv.slice(2).map(p=>resolve(p)),url="https://appassets.androidplatform.net";
assert(web&&out&&process.env.WS_M02_UNIFIED_CHROME_RELEASED==="1");
const hash=b=>createHash("sha256").update(b).digest("hex"),json=p=>JSON.parse(read(p));
const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
 const p=join(web,name),s=statSync(p);return s.isFile()?[{name,bytes:s.size,sha256:hash(read(p))}]:[];
});
const build=json(web+".receipt.json"),receipt=json("recovery/sealed-lanterns-native.json");
assert.deepEqual(build.result,receipt.webBuild);assert.equal(hash(JSON.stringify(files)),receipt.webBuild.sha256);
assert.equal(hash(read(join(web,"v01f/return-closed.json"))),receipt.returnSHA);
assert.equal(hash(read(join(web,"v01f/ridge-tide-site.json"))),receipt.shaftSHA);
const types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".wasm":"application/wasm",".png":"image/png",".gltf":"model/gltf+json",".glb":"model/gltf-binary",".jpg":"image/jpeg"};
mkdirSync(out,{mode:0o700});
const result={schema:"windstars.m02.unified-touch/1",status:"HOLD",source:build.result,harness:hash(read(new URL(import.meta.url))),
 scope:"Exact prior sealed C6 Web: ready and physically move the existing Silver home cart away from the receiving rail envelope, without authorization for Saddle steel or cross-service transfer.",android:"NOT RUN",checks:[],faults:[],screens:{}};
const log=(label,data={})=>{const e={label,...data};result.checks.push(e);flush();console.log(JSON.stringify(e));};
const flush=()=>write(join(out,"receipt.json"),JSON.stringify(result,null,2)+"\n",{mode:0o600});flush();
const fixtureDistrict=resolve("../ws-m02-recovery-inputs/field-habitat-v1/districts.json");
assert.equal(hash(read(fixtureDistrict)),build.source.world);
globalThis.location=new URL(url+"/index.html");process.env.NODE_ENV="production";
const vite=await createServer({configFile:false,logLevel:"error",mode:"production",
 define:{__WS_PRIVATE_CREEK__:"true",__WS_PRIVATE_FACADES__:"true"},
 plugins:[{name:"pinned",enforce:"pre",resolveId(id,s){return id==="./districts.json"&&s?.endsWith("/cartography/active.ts")?fixtureDistrict:null;}}],server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
let seed,SLOT,OLD,ORIGINAL,RESTORE,at;
try{
 const m=await vite.ssrLoadModule("/src/core/save.ts");({SLOT,OLD,ORIGINAL,RESTORE}=m);
 seed=m.migrate({open:[0,1],found:[5,20]});
 Object.assign(seed.clock,{hour:10.35,flow:false,mode:0});
 Object.assign(seed.prefs,{quality:0,adaptive:false,volume:0,blur:false,shake:false});
 const south=json("studio/examples/m02/silver-foothills.route.json").construction.stop;
 const p=south.platform.center;
 const {area,sites,ground}=await vite.ssrLoadModule("/src/land.ts");
 const {districtAt}=await vite.ssrLoadModule("/src/cartography/active.ts");
 const k=area(p[0],p[2],p[1]),d=districtAt(p[0],p[2]);
 if(d)at={region:"windstars.base.network."+d.id,layer:"L0",xyz:[p[0],p[1]+.015,p[2]],yaw:0};
 else {
   const [,x,z]=sites[k];
   at={region:m.SITE_IDS[k],layer:"L0",xyz:[p[0]-x,p[1]+.015-ground(x,z),p[2]-z],yaw:0};
 }
 log("ordinary existing berth seed",at);
}finally{await vite.close();}
const slot="windstars.u01-g-m02-unified-copy-v2."+SLOT;
const silver=json("studio/examples/m02/silver-foothills.route.json").construction.stop;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN??"/tmp/chromium",headless:true,args:[
 "--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader",
 "--disable-background-timer-throttling","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding"]});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const owners=receipt.registry.owners;
async function check(site){
 const ctx=await browser.newContext({viewport:{width:850,height:460},deviceScaleFactor:.48,hasTouch:true,isMobile:true,serviceWorkers:"block"});
 const label="silver"; const expected=owners[0],fixture=structuredClone(seed);fixture.position=at;
 const original={[SLOT]:JSON.stringify(fixture),[OLD]:JSON.stringify({open:[0,1],found:[5,20]}),
  [ORIGINAL]:JSON.stringify({open:[0],found:[5]}),[RESTORE]:JSON.stringify(seed)};
 for(const key of ["windstars.u01-g-copy-v2.","windstars.u01-g-ridge-tide-shaft-copy-v2.","windstars.u01-g-jade-mirror-copy-v2."])
  original[key+SLOT]=JSON.stringify({...seed,visits:[label,key]});
 await ctx.addInitScript(({original,url})=>{
  if(location.origin!==url||sessionStorage.getItem("m02-unified-touch-seeded"))return;
  for(const [k,v] of Object.entries(original))localStorage.setItem(k,v);
  sessionStorage.setItem("m02-unified-touch-seeded","1");
 },{original,url});
 await ctx.route(url+"/**",async r=>{
  const n=new URL(r.request().url()).pathname,p=join(web,decodeURIComponent(n));
  try{assert(p.startsWith(web+"/"));await r.fulfill({status:200,contentType:types[extname(p)]??"application/octet-stream",body:read(p)});}
  catch{if(!["/favicon.ico","/sw.js","/__windstars_installed_build.json"].includes(n))result.faults.push("missing "+n);await r.fulfill({status:404});}
 });
 await ctx.route(/^https?:\/\/(?!appassets\.androidplatform\.net)/,r=>r.abort());
 const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);
 page.on("pageerror",e=>result.faults.push(String(e)));
 page.on("console",m=>{if(m.type()==="error"&&!m.text().includes("Failed to load resource"))result.faults.push(m.text());});
 const key=n=>page.locator('#m02-rail-controls [data-m02="'+n+'"]');
 const state=()=>page.locator("#world").evaluate(c=>{
   const d=c.dataset,j=n=>JSON.parse(d[n]??"null");
   return {forge:j("m02RecoveredForge"),registry:j("m02Unified"),trains:j("m02DualTrains"),jade:j("m02JadeMirror"),shaft:j("m02TideShaft"),
    points:j("m02TideSwitch"),proof:j("m02TideProofs"),lift:j("m02LiftRide"),
    active:d.m02DualActive,phase:d.m02RidePhase,station:d.m02Station,s:+d.m02RailS,v:+d.m02Speed,
    xyz:d.m02Cart?.split(",").map(Number),serial:+d.m02RideRevision,queries:+d.m02Queries,block:d.m02Blocker??null,board:d.m02CanBoard==="true",
    ground:d.m02Feet==="true",collider:d.m02AvatarCollider==="true"};
 });
 async function wait(note,predicate,ms=275000){
  const t=Date.now();for(;;){const s=await state();assert.deepEqual(result.faults,[]);
   if(predicate(s))return s;
   if(Date.now()-t>ms){log(label+" stalled "+note,s);throw Error(label+" "+note);}
   await sleep(130);}
 }
 async function drive(control,note,predicate){
   const b=await key(control).boundingBox();assert(b);
   await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:8}]});
   try{return await wait(note,predicate);}finally{await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});}
 }
 const screenshot=async n=>{try{result.screens[n]=hash(await page.screenshot({path:join(out,n+".png"),timeout:13000}));}catch(e){log("optional screenshot unavailable",{requested:n,error:String(e)});}flush();};
 async function saves(step){
   const s=await page.evaluate(({keys,slot})=>({legacy:keys.map(k=>localStorage.getItem(k)),copy:localStorage.getItem(slot)}),{keys:Object.keys(original),slot});
   assert.deepEqual(s.legacy,Object.values(original));assert(s.copy);
   assert.equal(JSON.parse(s.copy).stars.length,seed.stars.length);
   log(label+" old saves "+step,{preserved:s.legacy.map(hash),candidate:hash(s.copy)});
 }
 try{
  log(label+" opening exact production");await page.goto(url+"/index.html",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:380000});
  assert.equal(await page.locator("body").getAttribute("data-ready"),"1",await page.evaluate(()=>document.querySelector("#loading")?.textContent));
  const before=await wait("original berth",s=>s.board&&s.ground&&s.station===site.id,48000);
  assert(before.forge&&before.forge.metres===receipt.survey.distance&&before.forge.regions===10&&before.forge.endBuffers===2&&!before.forge.routable&&before.forge.owners===3);
  log("sealed Forge verified in same touch artifact",before.forge);
  assert.deepEqual(before.registry,receipt.registry);assert.deepEqual(before.trains.map(t=>t[0]),owners);
  assert.equal(before.active,expected);assert(before.jade.held&&!before.jade.authorized);
  assert.equal(before.shaft.id,"m02.ridge-tide.loaded");
  const inactive=q=>q.trains.filter(t=>t[0]!==expected);
  await saves("before");
  await key("board").tap();
  const boarded=await wait("real boarding beside existing Silver cart",s=>s.phase==="ride"&&s.serial===1&&!s.collider);
  assert.equal(boarded.active,expected);assert.deepEqual(inactive(boarded),inactive(before));
  await screenshot("original-stock-at-silver-berth");
  log("same cart boarded",{stopped:boarded.s,active:boarded.active,cart:boarded.xyz});
  // R1 released traction but the cart continued coasting. Use the game's
  // existing signed station target, not a guessed stationary point or forced stop.
  const target="m02.north-ring.pine";
  await key("auto").tap();
  await page.locator('#m02-rail-controls:visible [data-m02-mode="AUTO"]:visible').tap();
  await page.locator('#m02-rail-controls:visible [data-m02-destination="'+target+'"]:visible').tap();
  log("existing station dispatched through touch",{target});
  const stopped=await wait("original service stopped at its next existing platform",s=>s.phase==="ride"&&s.v===0&&s.s>=14.2&&s.station===target,600000);
  assert(stopped.s-before.s>10.59&&stopped.serial===1&&!stopped.collider);
  assert.deepEqual(inactive(stopped),inactive(before));
  await saves("after");
  await screenshot("existing-silver-cart-cleared");
  log("same retained service stopped away from original berth",{start:before.s,stop:stopped.s,distanceM:stopped.s-before.s,
     startXYZ:boarded.xyz,stoppedXYZ:stopped.xyz,serial:stopped.serial,unchangedOtherTrains:inactive(stopped),routeGrant:false});
 } finally{await ctx.close();}
}
try{await check(silver);result.status="PASS_SILVER_STOCK_CLEARING_TOUCH_ONLY";flush();}
catch(e){log("failure",{error:String(e.stack??e)});throw e;}
finally{await browser.close();}
