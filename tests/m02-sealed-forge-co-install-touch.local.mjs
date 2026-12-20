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
const build=json(web+".receipt.json"),receipt=json("recovery/recovered-forge-webbound.native.json");
assert.deepEqual(build.result,receipt.webBuild);assert.equal(hash(JSON.stringify(files)),receipt.webBuild.sha256);
assert.equal(hash(read(join(web,"v01f/return-closed.json"))),receipt.returnSHA);
assert.equal(hash(read(join(web,"v01f/ridge-tide-site.json"))),receipt.shaftSHA);
const types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".wasm":"application/wasm",".png":"image/png",".gltf":"model/gltf+json",".glb":"model/gltf-binary",".jpg":"image/jpeg"};
mkdirSync(out,{mode:0o700});
const result={schema:"windstars.m02.unified-touch/1",status:"HOLD",source:build.result,harness:hash(read(new URL(import.meta.url))),
 scope:"Private recovered sealed Forge installation and the original three-service entry controls. No fourth riding authority, new connection or Android.",android:"NOT RUN",checks:[],faults:[],screens:{}};
const log=(label,data={})=>{const e={label,...data};result.checks.push(e);flush();console.log(JSON.stringify(e));};
const flush=()=>write(join(out,"receipt.json"),JSON.stringify(result,null,2)+"\n",{mode:0o600});flush();
const vite=await createServer({configFile:false,logLevel:"error",server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
let seed,SLOT,OLD,ORIGINAL,RESTORE;
try{
 const m=await vite.ssrLoadModule("/src/core/save.ts");({SLOT,OLD,ORIGINAL,RESTORE}=m);
 seed=m.migrate({open:[0,1],found:[5,20]});
 Object.assign(seed.clock,{hour:10.35,flow:false,mode:0});
 Object.assign(seed.prefs,{quality:0,adaptive:false,volume:0,blur:false,shake:false});
}finally{await vite.close();}
const slot="windstars.u01-g-m02-unified-copy-v2."+SLOT;
const [jade,mine]=[
 json("studio/examples/m02/jade-west-return.geometry.json").construction.stops[0],
 json("studio/examples/m02/tide-ledge.route.json").construction.stops.at(-1)
];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN??"/tmp/chromium",headless:true,args:[
 "--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader",
 "--disable-background-timer-throttling","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding"]});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const owners=receipt.registry.owners;
async function check(site,underground){
 const ctx=await browser.newContext({viewport:{width:850,height:460},deviceScaleFactor:.45,hasTouch:true,isMobile:true,serviceWorkers:"block"});
 const label=underground?"tide":"jade";
 const expected=owners[underground?2:1];
 const fixture=structuredClone(seed),base=underground?[-106,-26,-199]:[0,0,0];
 fixture.position={region:underground?"windstars.base.network.tide-hall":"windstars.base.network.jade-valley",
  layer:underground?"L-2":"L0",xyz:site.platform.center.map((v,i)=>v-base[i]+(i===1?.015:0)),yaw:0};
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
   return {registry:j("m02Unified"),trains:j("m02DualTrains"),jade:j("m02JadeMirror"),shaft:j("m02TideShaft"),
    points:j("m02TideSwitch"),proof:j("m02TideProofs"),lift:j("m02LiftRide"),
    active:d.m02DualActive,phase:d.m02RidePhase,station:d.m02Station,s:+d.m02RailS,v:+d.m02Speed,
    serial:+d.m02RideRevision,queries:+d.m02Queries,block:d.m02Blocker??null,board:d.m02CanBoard==="true",
    sealed:JSON.parse(d.m02RecoveredForge??"null"),ground:d.m02Feet==="true",collider:d.m02AvatarCollider==="true"};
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
  assert.deepEqual(before.registry,receipt.registry);
  const sealed=await page.locator("#world").evaluate(e=>JSON.parse(e.dataset.m02RecoveredForge??"null"));
  assert(sealed&&Math.abs(sealed.metres-1040.450733282509)<1e-7&&sealed.regions===10&&sealed.endBuffers===2&&sealed.owners===3&&!sealed.routable);
  log(label+" sealed construction and unchanged running roster",sealed);assert.deepEqual(before.trains.map(t=>t[0]),owners);
  assert.equal(before.active,expected);assert(before.jade.held&&!before.jade.authorized);
  assert.equal(before.shaft.id,"m02.ridge-tide.loaded");
  const inactive=q=>q.trains.filter(t=>t[0]!==expected);
  await saves("before");
  await page.locator("#map").tap();
  const tab=page.locator('#layerNav [data-layer="'+fixture.position.layer+'"]');
  await tab.waitFor({state:"visible",timeout:40000});assert.equal(await tab.getAttribute("aria-pressed"),"true");
  const map=page.locator("canvas[data-m02-rail]:visible").first();
  await map.waitFor({state:"visible",timeout:40000});const paint=(await map.getAttribute("data-m02-rail")).split("/").map(Number);
  assert(paint[0]>=2&&paint[1]>=1&&paint[2]===(underground?1:2),String(paint));
  await screenshot(label+"-map");await page.locator("#close").tap();
  await key("board").tap();const boarded=await wait("real boarding",s=>s.phase==="ride"&&s.serial===1&&!s.collider);
  assert.equal(boarded.active,expected);assert.deepEqual(inactive(boarded),inactive(before));
  log(label+" boarding and shared map",{owner:boarded.active,s:boarded.s,station:site.id,paint,otherTrains:inactive(before)});
  let locked,end;
  if(underground){
   assert.equal(await page.locator('#m02-rail-controls [data-m02-shaft="west"]').isVisible(),false);
   const st=before.shaft;
   await drive("forward","real stop short of the unset shaft switch",s=>Math.abs(s.s-st.signal)<.00008&&s.v===0);
   await page.locator('#m02-rail-controls [data-m02-shaft="west"]').tap();
   locked=await wait("real chosen shaft lock",s=>s.points?.selected==="west"&&s.points.real.proved&&s.points.real.locked==="west"&&!s.points.real.moving&&s.points.authorized);
   end=await drive("forward","movement after actual shaft lock",s=>s.s>st.signal+3.4);
   assert(end.jade.held&&!end.jade.authorized&&end.lift.id===st.id);
  }else{
   await key("points").tap();
   locked=await wait("actual Jade double turnouts closed onto branch",s=>s.jade.ready&&s.jade.device.ready&&s.jade.handed);
   assert(locked.jade.device.readings.length===2&&locked.jade.device.readings.every(r=>r.locked&&r.seated));
   end=await drive("back","movement after actual Jade lock",s=>s.s<locked.jade.markers.at(-1)-1.25&&s.jade.back[2]>0);
   assert(!end.jade.firstFault&&end.jade.wheels>0&&end.jade.pins>0);
  }
  assert.equal(end.serial,1);assert.equal(end.active,expected);assert.equal(end.block,null);
  assert(end.queries>boarded.queries);assert.deepEqual(inactive(end),inactive(before));
  await screenshot(label+"-physical-entry");
  log(label+" real commanded entry",{owner:end.active,before:locked.s,after:end.s,spatialQueries:end.queries,
   physicalLock:underground?locked.points:locked.jade.device,vehicleOwner:underground?end.lift.id:end.active,otherTrains:inactive(end)});
  await saves("after");
 }catch(e){result.error=String(e.stack??e);flush();throw e;}
 finally{await ctx.close();}
}
try{
 await check(jade,false);await check(mine,true);
 result.status="PASS_SEALED_FORGE_AND_EXISTING_ENTRY_CONTROLS";assert.deepEqual(result.faults,[]);flush();
}finally{await browser.close();}
