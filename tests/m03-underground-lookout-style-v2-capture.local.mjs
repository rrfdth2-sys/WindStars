// Exact unified B artifact, sequential clean profiles in one exclusive Chromium.
// Synthetic ordinary v2 saves only before boot; all interaction uses native touch.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write,readdirSync,statSync,mkdirSync} from "node:fs";
import {resolve,join,extname} from "node:path";
import {chromium} from "playwright";
import {createServer} from "vite";
const [web,out,witness]=process.argv.slice(2).map(p=>resolve(p)),url="https://appassets.androidplatform.net";
assert(web&&out&&process.env.WS_M03_LOOKOUT_CHROME==="1");
const hash=b=>createHash("sha256").update(b).digest("hex"),json=p=>JSON.parse(read(p));
const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
 const p=join(web,name),s=statSync(p);return s.isFile()?[{name,bytes:s.size,sha256:hash(read(p))}]:[];
});
assert(witness&&hash(read(witness))==="924ff3c0c6f58fad1324f70abe557890278b5ceaa861b4bf26b553d445046b48");
const route=json(witness);
assert.equal(route.status,"PASS_NATIVE_TIDE_ALIGHT_WALK_ONTO_LOOKOUT_AND_REBOARD");
const deck=route.walk.continuous.deckTarget;
const build=json(web+".receipt.json");
assert.equal(hash(JSON.stringify(files)),build.result.sha256);
assert.equal(hash(read(join(web,"v01f/return-closed.json"))),build.source.closedReturn.sha256);
assert.equal(hash(read(join(web,"v01f/ridge-tide-site.json"))),build.source.shaft.pin);
const types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".wasm":"application/wasm",".png":"image/png",".gltf":"model/gltf+json",".glb":"model/gltf-binary",".jpg":"image/jpeg"};
mkdirSync(out,{mode:0o700});
const result={schema:"windstars.m03.river-lookout-touch/1",status:"HOLD",source:build.result,harness:hash(read(new URL(import.meta.url))),
 amberSource:{commit:"3897a0fbf5facadbc1c1b8efc12f1e4c10ce1c0f",artSHA256:"c34d6f34bff4d7d8d19490b303629524dccec179d63e275a941c36a4828252b6"},
 scope:"Actual production Chromium WebGL scene; same-frame triple render from camera-only benchmark viewpoints at the existing real lookout. No actor relocation, path test, Android or deployment. Full-frame draw and triangle counts; vertex attributes scoped to added geometry.",android:"NOT RUN",checks:[],faults:[],screens:{}};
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
assert.equal(hash(read("src/cartography/m03-lookout-style-benchmark.local.ts")),result.amberSource.artSHA256);
const slot="windstars.u01-g-m02-unified-copy-v2."+SLOT;
const [jade,mine]=[
 json("studio/examples/m02/jade-west-return.geometry.json").construction.stops[0],
 json("studio/examples/m02/tide-ledge.route.json").construction.stops.at(-1)
];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN??"/tmp/chromium",headless:true,args:[
 "--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader",
 "--disable-background-timer-throttling","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding"]});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const owners=["m02.silver-foothills","m02.jade-mirror.intertie.passage","m02.ridge-tide"];
async function check(site,underground){
 const ctx=await browser.newContext({viewport:{width:1100,height:675},deviceScaleFactor:.85,hasTouch:true,isMobile:true,serviceWorkers:"block"});
 const label=underground?"tide":"jade";
 const expected="m02.ridge-tide";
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
    lookout:j("m03RiverLookout"),sealed:JSON.parse(d.m02RecoveredForge??"null"),ground:d.m02Feet==="true",collider:d.m02AvatarCollider==="true"};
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
  const before=await wait("original berth and proven isolated visual site",s=>s.board&&s.ground&&s.station===site.id,60000);
  assert.deepEqual(before.registry.owners,owners);
  assert(before.sealed?.endBuffers===2&&!before.sealed.routable&&before.shaft.noPublicRouting);
  assert.equal(before.lookout.parts,7);
  await saves("before same-frame captures");
  const canvas=page.locator("#world"),info=JSON.parse(await canvas.getAttribute("data-m03-style-attached"));
  for(const q of [info.v1,info.v2])assert(q.pathSamples>=8&&q.colliderDelta===0&&q.realtimePointLightDelta===0);
  for(let i=0;i<3;i++){
   const data=await canvas.evaluate((c,index)=>new Promise((ok,fail)=>{
     const t=setTimeout(()=>fail(Error("rendered capture timeout "+index)),60000);
     c.addEventListener("m03-style-shot-finished",e=>{clearTimeout(t);ok(e.detail);},{once:true});
     c.dispatchEvent(new CustomEvent("m03-style-shot",{detail:index}));
   }),i);
   assert.equal(data.i,i);
   const {base,amber,revised,...triple}=data;
   const stats={};
   for(const [side,p] of [["base",base],["v1-amber",amber],["v2",revised]]){
     const png=Buffer.from(p.png.replace(/^data:image\/png;base64,/,""),"base64");
     assert(png[0]===137&&png.length<5_000_000);
     const name=triple.name+"-"+side;
     write(join(out,name+".png"),png,{mode:0o600});
     result.screens[name]={bytes:png.length,sha256:hash(png)};
     const {png:omit,...perf}=p;stats[side]=perf;
   }
   assert.equal(new Set(["base","v1-amber","v2"].map(s=>result.screens[triple.name+"-"+s].sha256)).size,3);
   const v1AddedDrawCalls=amber.calls-base.calls,v2AddedDrawCalls=revised.calls-base.calls;
   const delta={v1AddedDrawCalls,v2AddedDrawCalls,v2MinusV1DrawCalls:revised.calls-amber.calls,
     v1AddedTriangles:amber.triangles-base.triangles,v2AddedTriangles:revised.triangles-base.triangles,
     v2MinusV1Triangles:revised.triangles-amber.triangles,
     geometryVertexAttributes:{base:0,v1:info.v1.styleVertices,v2:info.v2.styleVertices},
     vertexScope:"Created overlay geometry attributes only, not whole frame."};
   log("same-frame real game renderer A/B/C", {...triple,stats,delta});
   assert(base.realtimePointLights===amber.realtimePointLights&&base.realtimePointLights===revised.realtimePointLights);
   assert(v1AddedDrawCalls===12&&v2AddedDrawCalls>0&&v2AddedDrawCalls<15);
   assert(amber.triangles-base.triangles===5128&&revised.triangles>base.triangles);
   assert(triple.projection.length===16&&triple.fov===54&&triple.eye.length===3&&triple.aim.length===3);
  }
  const after=await state();
  assert.deepEqual(after.trains,before.trains);assert.deepEqual(after.sealed,before.sealed);assert.deepEqual(after.lookout,before.lookout);
  await saves("after same-frame captures");
  assert.deepEqual(result.faults,[]);
  result.status="PASS_PRIVATE_M03_UNDERGROUND_STYLE_V2_THREE_REAL_FRAME_TRIPLES";flush();
 }catch(e){result.error=String(e.stack??e);flush();throw e;}
 finally{await ctx.close();}
}
try{await check(mine,true);}finally{await browser.close();}
