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
const build=json(web+".receipt.json"),receipt=json("checks/m02/unified-interlinks.native.json");
assert.equal(hash(JSON.stringify(files)),build.result.sha256); assert.equal(build.result.sha256,"c6cb383b974737bb6cf0bfa284276e1c599ad8ba92752db846800f17a9c101af");
assert.equal(hash(read(join(web,"v01f/return-closed.json"))),receipt.returnSHA);
assert.equal(hash(read(join(web,"v01f/ridge-tide-site.json"))),receipt.shaftSHA);
const types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".wasm":"application/wasm",".png":"image/png",".gltf":"model/gltf+json",".glb":"model/gltf-binary",".jpg":"image/jpeg"};
mkdirSync(out,{mode:0o700});
const result={schema:"windstars.m03.jade-covered-refresh/1",status:"HOLD",source:build.result,harness:hash(read(new URL(import.meta.url))),
 scope:"Normal Chromium refresh in the exact original default game; genuine touch from normal cave-mouth seed to the dry covered point, automatic game save only, review original guard and physically walk out.",android:"NOT RUN",checks:[],faults:[],screens:{}};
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
  layer:underground?"L-2":"L0",xyz:[175.94453,8.01210,194.01991].map((v,i)=>v-base[i]+(i===1?.015:0)),yaw:0};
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
   return {xyz:d.m02Player?.split(",").map(Number),swimUi:document.querySelector("#run")?.textContent==="潜水",registry:j("m02Unified"),trains:j("m02DualTrains"),jade:j("m02JadeMirror"),shaft:j("m02TideShaft"),
    points:j("m02TideSwitch"),proof:j("m02TideProofs"),lift:j("m02LiftRide"),
    active:d.m02DualActive,phase:d.m02RidePhase,station:d.m02Station,s:+d.m02RailS,v:+d.m02Speed,
    serial:+d.m02RideRevision,queries:+d.m02Queries,block:d.m02Blocker??null,board:d.m02CanBoard==="true",
    ground:d.m02Feet==="true",collider:d.m02AvatarCollider==="true"};
 });
 async function wait(note,predicate,ms=110000){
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
 const screenshot=async n=>{result.screens[n]=hash(await page.screenshot({path:join(out,n+".png"),timeout:40000}));flush();};
 async function saves(step){
   const s=await page.evaluate(({keys,slot})=>({legacy:keys.map(k=>localStorage.getItem(k)),copy:localStorage.getItem(slot)}),{keys:Object.keys(original),slot});
   assert.deepEqual(s.legacy,Object.values(original));assert(s.copy);
   assert.equal(JSON.parse(s.copy).stars.length,seed.stars.length);
   log(label+" old saves "+step,{preserved:s.legacy.map(hash),candidate:hash(s.copy)});
 }
 try{
  log(label+" opening exact production");await page.goto(url+"/index.html",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:240000});
  assert.equal(await page.locator("body").getAttribute("data-ready"),"1",await page.evaluate(()=>document.querySelector("#loading")?.textContent));
  const mouth=await wait("original grounded mouth",s=>s.ground&&s.collider&&s.xyz?.length===3);
  assert(Math.hypot(mouth.xyz[0]-175.94453,mouth.xyz[2]-194.01991)<.45);
  await saves("before");
  const readKeys=()=>page.evaluate(({keys,slot})=>({legacy:keys.map(k=>localStorage.getItem(k)),copy:localStorage.getItem(slot)}),{keys:Object.keys(original),slot});
  const seedCopy=await readKeys();
  const inner=[[174,194.3],[174,189.7],[174,184.2],[174,179],[174,174]];
  const stick=await page.locator("#stick").boundingBox();assert(stick);
  const cx=stick.x+55,cy=stick.y+55;
  let last=mouth.xyz,total=0,id=30;
  async function walk([x,z],tol=.48){
   const start=Date.now();let held=false;
   try{for(;;){
    const a=await state(); assert(a.collider&&a.xyz?.length===3&&!a.swimUi);
    const [ax,ay,az]=a.xyz,dx=x-ax,dz=z-az,g=Math.hypot(dx,dz);
    const m=Math.hypot(ax-last[0],ay-last[1],az-last[2]);assert(m<3,"continuity");
    total+=m;last=a.xyz;
    if(g<tol&&a.ground){log("grounded waypoint",{goal:[x,z],position:a.xyz,total});return a;}
    if(Date.now()-start>100000){log("waypoint timeout",{goal:[x,z],position:a.xyz,total,ground:a.ground});throw Error("unable to reach waypoint by normal touch");}
    const r=g<.9?19:g<2.0?22:25;
    await cdp.send("Input.dispatchTouchEvent",{type:held?"touchMove":"touchStart",touchPoints:[{x:cx+r*dx/g,y:cy+r*dz/g,id}]});held=true;
    await sleep(130);
   }}finally{if(held){await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});id++;}}
  }
  let room;
  for(const p of inner)room=await walk(p);
  assert(room.ground&&room.collider&&!room.swimUi&&room.xyz[2]>=173.5&&room.xyz[2]<=174.5&&Math.abs(room.xyz[0]-174)<.46&&room.xyz[1]>.55&&room.xyz[1]<1.25);
  const reached=room.xyz; const began=Date.now(); let prev=null,stable=0,auto,pose;
  for(;;){
    auto=await readKeys();pose=await state();assert(pose.ground&&pose.collider&&!pose.swimUi);
    assert.deepEqual(auto.legacy,Object.values(original));
    const pos=JSON.parse(auto.copy).position;
    if(Math.abs(pose.xyz[2]-174)<.48&&pos?.layer==="L-1"&&auto.copy!==seedCopy.copy){
      // Require a candidate position distinct from its last moving read and
      // 6 consecutive stable live actor readings with the latest save present.
      stable=prev&&Math.hypot(...pose.xyz.map((v,i)=>v-prev[i]))<.025?stable+1:0;
      if(stable>=6)break;
    }
    prev=pose.xyz;
    if(Date.now()-began>110000)throw Error("normal auto-save did not persist the covered point");
    await sleep(450);
  }
  const saved=JSON.parse(auto.copy), beforeReload=pose.xyz;
  log("game produced covered auto-save",{reached,beforeReload,position:saved.position,candidateSha:hash(auto.copy),legacy:auto.legacy.map(hash)});
  await page.reload({waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:240000});
  const after=await readKeys();
  assert.deepEqual(after.legacy,auto.legacy);
  const ready=await page.locator("body").getAttribute("data-ready");
  if(ready!=="1"){
    assert.equal(after.copy,auto.copy);
    log("guard refusal preserved all keys",{error:await page.evaluate(()=>document.querySelector("#loading")?.textContent),candidateSha:hash(after.copy),legacy:after.legacy.map(hash)});
    result.status="HOLD_BROWSER_REFRESH_ORIGINAL_GUARD_PRESERVED_BYTES";flush();return;
  }
  const done=await wait("real restored grounded dry pose",s=>s.ground&&s.collider&&!s.swimUi&&s.xyz?.length===3);
  const errorM=Math.hypot(...done.xyz.map((v,i)=>v-beforeReload[i]));
  assert(errorM<=.25,JSON.stringify({beforeReload,actual:done.xyz,errorM}));
  const savedAfter=JSON.parse(after.copy);
  assert.equal(savedAfter.position.layer,saved.position.layer);assert.equal(savedAfter.position.region,saved.position.region);
  log("successfully refreshed original covered pose",{savedBefore:saved.position,savedAfter:savedAfter.position,actual:done.xyz,errorM,
      beforeSHA:hash(auto.copy),afterSHA:hash(after.copy),legacy:after.legacy.map(hash)});
  const initial=total;last=done.xyz;
  for(const p of inner.slice(0,-1).reverse())await walk(p);
  const trail=await walk([176,196],.43);
  assert(trail.ground&&trail.xyz[1]>7.9&&!trail.swimUi);
  await saves("after physical walk out");
  log("physically returned to original safe trail",{xyz:trail.xyz,distanceM:total-initial});
  assert.deepEqual(result.faults,[]);
  result.status="PASS_NORMAL_BROWSER_REFRESH_COVERED_SAFE_POSE_AND_WALK_OUT";flush();
 }finally{await ctx.close();}
}
try{await check(jade,false);}catch(e){result.faults.push(String(e));flush();throw e;}finally{await browser.close();}
