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
const result={schema:"windstars.m03.mirror-north-lookout-touch/1",status:"HOLD",source:build.result,harness:hash(read(new URL(import.meta.url))),
 scope:"Exact stock private Web. Real listed route from Silver Foothills to Mirror North, berth parked for physical foot exploration and same-car reboarding.",android:"NOT RUN",checks:[],faults:[],screens:{}};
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
 json("studio/examples/m02/silver-foothills.route.json").construction.stop,
 json("studio/examples/m02/tide-ledge.route.json").construction.stops.at(-1)
];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN??"/tmp/chromium",headless:true,args:[
 "--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader",
 "--disable-background-timer-throttling","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding"]});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const owners=receipt.registry.owners;
async function check(site,underground){
 const ctx=await browser.newContext({viewport:{width:850,height:460},deviceScaleFactor:.45,hasTouch:true,isMobile:true,serviceWorkers:"block"});
 const label=underground?"tide":"mirror-north";
 const expected=owners[underground?2:0];
 const fixture=structuredClone(seed),base=underground?[-106,-26,-199]:[0,18.279682575062147,115];
 fixture.position={region:underground?"windstars.base.network.tide-hall":"windstars.base.site.meadow",
  layer:underground?"L-2":"L0",xyz:site.platform.center.map((v,i)=>v-base[i]+(i===1?.015:0)),yaw:Math.PI};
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
 const collect=process.env.WS_M03_MIRROR_STAR==="collect";assert(["collect","avoid"].includes(process.env.WS_M03_MIRROR_STAR));
 const expectedId="windstars.base.star.014",xStar=89*Math.cos(13*Math.PI/8),zStar=87*Math.sin(13*Math.PI/8);
 async function saves(step){
   const s=await page.evaluate(({keys,slot})=>({legacy:keys.map(k=>localStorage.getItem(k)),copy:localStorage.getItem(slot)}),{keys:Object.keys(original),slot});
   assert.deepEqual(s.legacy,Object.values(original));assert(s.copy);
   const current=JSON.parse(s.copy).stars;
   const wanted=[...seed.stars,...(step==="after"&&collect?[expectedId]:[])];
   assert.deepEqual([...current].sort(),wanted.sort());
   log(label+" old saves "+step,{preserved:s.legacy.map(hash),candidate:hash(s.copy)});
 }
 try{
  log(label+" opening exact production");await page.goto(url+"/index.html",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:240000});
  assert.equal(await page.locator("body").getAttribute("data-ready"),"1",await page.evaluate(()=>document.querySelector("#loading")?.textContent));
  await page.evaluate(slot=>{
   const records=[]; const toast=document.querySelector("#toast"),canvas=document.querySelector("#world");
   new MutationObserver(()=>{if(toast.textContent!=="星光  +1")return;
    records.push({toast:toast.textContent,player:canvas.dataset.m02Player,phase:canvas.dataset.m02RidePhase,
                  stars:JSON.parse(localStorage.getItem(slot)??"{}").stars});}).observe(toast,{childList:true,characterData:true,subtree:true,attributes:false});
   window.__mirrorReadOnlyPickup=records;
  },slot);
  const before=await wait("original berth",s=>s.board&&s.ground&&s.station===site.id,48000);
  assert.equal(before.active,expected);
  await saves("before");
  await key("board").tap();
  await wait("original car seat",s=>s.phase==="ride"&&s.serial===1&&s.active===before.active);
  const bankId="m02.mirror-lake.north-bank",bankS=86.36387789554767;
  const auto=key("auto").filter({visible:true});await auto.tap();
  await page.locator('#m02-rail-controls [data-m02-mode="AUTO"]:visible').tap();
  const bank=page.locator('#m02-rail-controls [data-m02-destination="'+bankId+'"]:visible');
  await bank.tap();
  const tripStart=Date.now();
  let lastCheck=0,park;
  for(;;){
    const phase=await state(); assert(phase.active===before.active&&phase.phase==="ride");
    if(Date.now()-lastCheck>22000){log("lake running checkpoint",{s:phase.s,v:phase.v,station:phase.station,block:phase.block,cart:phase.active});lastCheck=Date.now();}
    if(phase.v===0&&phase.station===bankId&&Math.abs(phase.s-bankS)<.08){park=phase;break;}
    if(Date.now()-tripStart>500000)throw Error("Original service did not reach Mirror North parked");
    await sleep(220);
  }
  log("original same service physically parked at lake",{cart:park.active,s:park.s,v:park.v,station:park.station,travelM:park.s-before.s});
  await key("exit").filter({visible:true}).tap();
  const left=await wait("safe alight",s=>s.ground&&s.collider&&s.phase!=="ride");
  log("actual first safe alight",{left});
  const points=[[38.92,-63.2],[37.5196,-64.3072],[35.75,-65.70],[32.5466,-68.2289],[30.0600,-70.1898],[30.94,-73.49],[31.91,-77.11],[32.907,-80.815]];
  if(!collect)points.pop();
  const stick=await page.locator("#stick").boundingBox();assert(stick);
  const cx=stick.x+55,cy=stick.y+55;
  let last=left.xyz,total=0,id=30;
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
    await cdp.send("Input.dispatchTouchEvent",{type:held?"touchMove":"touchStart",touchPoints:[{x:cx-r*dx/g,y:cy-r*dz/g,id}]});held=true;
    await sleep(130);
   }}finally{if(held){await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});id++;}}
  }
  let found;
  for(const p of points)found=await walk(p);
  const outbound=total;
  log("genuine original dry north bank footing",{actual:found.xyz,grounded:found.ground,collider:found.collider,cart:found.active,total});
  try{
    await page.locator("#photo").tap();
    assert(await page.locator("body").evaluate(el=>el.classList.contains("lens")));
    const png=await page.locator("#world").evaluate(c=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(c.toDataURL("image/png"))))));
    const bytes=Buffer.from(png.split(",")[1],"base64");write(join(out,"mirror-lake-north-overlook.png"),bytes);
    result.screens["mirror-lake-north-overlook"]=hash(bytes);
    await page.locator("#back").tap();assert(!await page.locator("body").evaluate(el=>el.classList.contains("lens")));
    log("provided Mirror Lake north bank actual photo",{sha:result.screens["mirror-lake-north-overlook"]});
  }catch(e){
    log("photo unavailable",{reason:String(e)});
    if(await page.locator("body").evaluate(el=>el.classList.contains("lens")))await page.locator("#back").tap();
  }
  for(const p of points.slice(0,-1).reverse())await walk(p);
  await walk([left.xyz[0],left.xyz[2]],.35);
  await wait("same original car boardable",s=>s.board&&s.active===before.active);
  await key("board").tap();
  const back=await wait("reboard same car",s=>s.phase==="ride"&&s.serial===3&&s.active===before.active);
  assert.deepEqual(back.trains,park.trains); assert.equal(back.station,bankId);
  const events=await page.evaluate(()=>window.__mirrorReadOnlyPickup);
  log("original collection HUD and stored IDs",{events,triggerCenter:[xStar,zStar]});
  assert.equal(events.length,collect?1:0);
  if(collect){
   assert(events[0].stars?.includes(expectedId)&&events[0].phase==="walk");
   const p=events[0].player.split(",").map(Number);
   assert(Math.hypot(p[0]-xStar,p[2]-zStar)<2.2);
  }
  await saves("after");
  log("same original train reboarded",{outbound,returnM:total-outbound,cart:back.active});
  assert.deepEqual(result.faults,[]);
  result.status="PASS_ORIGINAL_MIRROR_NORTH_DRIVE_ALIGHT_AND_SAME_CAR_REBOARD";flush();
 }finally{await ctx.close();}
}
try{await check(jade,false);}catch(e){result.faults.push(String(e));flush();throw e;}finally{await browser.close();}
