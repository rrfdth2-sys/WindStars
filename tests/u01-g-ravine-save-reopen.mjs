// Exact-private production Web only. Two separate Chromium processes; one
// ordinary synthetic prior save. All movement and changes use trusted touch.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync as read, writeFileSync as write, readdirSync,lstatSync,mkdirSync,mkdtempSync } from "node:fs";
import { join, resolve, extname } from "node:path";
import { tmpdir } from "node:os";
const [web,out]=process.argv.slice(2).map(x=>resolve(x));
assert(web&&out&&process.env.CHROMIUM&&process.env.WS_U01_RAVINE_CHROME_RELEASED==="1",
 "CHROMIUM=<existing> WS_U01_RAVINE_CHROME_RELEASED=1 node tests/u01-g-ravine-save-reopen.mjs EXACT_PRIVATE_WEB NEW_OUTPUT");
const hash=b=>createHash("sha256").update(b).digest("hex"),json=p=>JSON.parse(read(p)),files=new Map();
const rows=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
 const p=join(web,name),st=lstatSync(p);if(st.isDirectory())return [];
 assert(st.isFile());const b=read(p);files.set(name,b);return [{name,bytes:b.length,sha256:hash(b)}];
});
const proof=json("checks/u01/g-ravine-save-admission.native.json"),receipt=json(web+".receipt.json");
const webSHA=hash(JSON.stringify(rows));assert.equal(webSHA,proof.derivative.sha256);
assert.deepEqual(receipt.result,proof.derivative);assert.equal(rows.length,85);
assert.equal(receipt.source.saveScope,"read-only-v2-to-u01-g-ravine-save");
assert.equal(receipt.source.ravineSave,"private-copy-only-restorable-anchor-v1");
const origin="https://appassets.androidplatform.net",entry=origin+"/index.html",slot="windstars.save.2",
 prefix="windstars.u01-g-ravine-save-copy-v2.",candidate=prefix+slot;
const rejected=proof.exact.p,initial=proof.neighbors.find(q=>q.eligible&&q.p[0]===rejected[0]&&q.p[2]>rejected[2]);
assert(initial&&initial.wet===false&&initial.layer==="L0"&&initial.id==="windstars.base.site.jade");
const direct=initial.restore,originM=[107,4.1,34.97366230699255],distance=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i])),
 inWorld=p=>p.xyz.map((n,i)=>n+originM[i]),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const fixture={worldId:"windstars",saveSchemaVersion:2,unlocked:["windstars.base.site.meadow",initial.id],
 stars:["windstars.base.star.001"],quests:[],items:[],visits:[],enabled:[],
 clock:{hour:10,elapsed:112,seed:73491,mode:0,wet:0,snow:0,flow:false},
 prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},
 position:{region:initial.id,layer:initial.layer,xyz:initial.p.map((n,i)=>n-originM[i]),yaw:Math.PI}};
const originals={[slot]:JSON.stringify(fixture),"wind-stars-v1":'{"open":[0,6],"found":[0]}',
 "windstars.backup.pre2":"keep-synthetic-pre2","windstars.backup.import":"keep-synthetic-import",
 "windstars.wayfinding.1":'{"target":null,"signs":true}',["windstars.u01-g-copy-v2."+slot]:"keep-exact-G-old-copy"};
mkdirSync(out,{mode:0o700});
const profile=mkdtempSync(join(tmpdir(),"ws-ravine-admission-profile-"));
const result={schema:"windstars.u01.ravine-save-admission.touch/1",status:"HOLD",source:receipt.result,
 harness:hash(read(new URL(import.meta.url))),native:hash(read("checks/u01/g-ravine-save-admission.native.json")),
 initialAnchor:initial,knownRejected:rejected,runs:[],screens:{},android:"NOT RUN",public:"HOLD"};
const flush=()=>write(join(out,"receipt.json"),JSON.stringify(result,null,2)+"\n",{mode:0o600});flush();
let coldExpected;
const waitMs=ms=>new Promise(r=>setTimeout(r,ms));
const types={".html":"text/html",".css":"text/css",".js":"application/javascript",".json":"application/json",
 ".glb":"model/gltf-binary",".wasm":"application/wasm",".png":"image/png",".ktx2":"image/ktx2"};
async function run(cold){
 const r={phase:cold?"second-process-cold":"touch-save-hold",errors:[],steps:[],status:"HOLD"};result.runs.push(r);flush();
 const record=(name,value)=>{r.steps.push({name,...value});flush();console.log(r.phase,name);};
 const c=await chromium.launchPersistentContext(profile,{executablePath:process.env.CHROMIUM,isMobile:true,hasTouch:true,
  viewport:{width:844,height:390},deviceScaleFactor:.60,serviceWorkers:"block",args:["--no-sandbox","--disable-dev-shm-usage",
   "--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-background-timer-throttling",
   "--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding"]});
 let page;
 try{
  await c.route("**/*",q=>{
   const u=new URL(q.request().url()),f=u.pathname.slice(1);
   if(u.origin!==origin||u.search||q.request().method()!=="GET"||f.includes("..")){r.errors.push("outside the exact production origin");return q.abort();}
   if(f==="audit-save.html")return q.fulfill({body:"<!doctype html><title>Read-only slot audit</title>",contentType:"text/html"});
   if(["__windstars_installed_build.json","favicon.ico","sw.js"].includes(f))return q.fulfill({status:404,body:""});
   if(!files.has(f)){r.errors.push("missing "+f);return q.abort();}
   return q.fulfill({body:files.get(f),contentType:types[extname(f)]??"application/octet-stream",headers:{"Cache-Control":"no-store"}});
  });
  const audit=c.pages()[0]??await c.newPage();await audit.goto(origin+"/audit-save.html");
  if(!cold)await audit.evaluate(o=>{if(localStorage.length)throw Error("unexpected old profile");for(const [k,v] of Object.entries(o))localStorage.setItem(k,v);},originals);
  await audit.evaluate(()=>{window.actualWrites=[];window.addEventListener("storage",e=>{
    if(e.storageArea===localStorage)window.actualWrites.push([e.key,e.oldValue,e.newValue]);});});
  const storage=async()=>{
   const t=await audit.evaluate(()=>({values:{...localStorage},writes:window.actualWrites}));
   for(const [k,v] of Object.entries(originals))assert.equal(t.values[k],v,"altered old "+k);
   assert(Object.keys(t.values).every(k=>Object.hasOwn(originals,k)||k.startsWith(prefix)));
   assert(t.writes.every(w=>w[0]?.startsWith(prefix)),"write outside private candidate");
   r.oldKeysUnchanged=Object.keys(originals).length;
   return {state:t.values[candidate]?JSON.parse(t.values[candidate]):null,writes:t.writes};
  };
  const before=await storage();if(cold){assert(same(before.state.position,coldExpected.position));assert.equal(before.state.prefs.shake,true);}
  else assert.equal(before.state,null);
  page=await c.newPage();page.on("pageerror",e=>r.errors.push(String(e)));
  await page.addInitScript(()=>{
    window.ravineTouchRead=[];
    document.addEventListener("pointerdown",e=>window.ravineTouchRead.push({id:e.target.id,trusted:e.isTrusted,type:e.pointerType}),true);
  });
  await page.goto(entry,{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("失败"),null,{timeout:175000});
  assert.equal(await page.locator("body").getAttribute("data-ready"),"1",await page.evaluate(()=>document.querySelector("#loading")?.textContent));
  const state=()=>page.locator("#world").evaluate(e=>{
   const d=e.dataset;
   return {p:d.m02Player.split(",").map(Number),ground:d.m02Feet==="true",body:d.m02AvatarCollider==="true",
    type:document.querySelector("#run").textContent.trim(),layer:document.querySelector("#en").textContent.trim(),
    anchor:d.u01RavineAnchor,paused:document.querySelector("dialog").open,trains:JSON.parse(d.m02DualTrains)};
  });
  async function observe(label,pred,ms=60000){
   const at=Date.now();for(;;){const s=await state();assert.deepEqual(r.errors,[]);
    if(pred(s))return s;
    if(Date.now()-at>ms){record("HOLD "+label,s);throw Error(label);}
    await waitMs(90);}
  }
  const start=await observe("level and native hero scene",s=>s.body&&s.layer.startsWith("L0")&&s.trains.length===5);
  record("real start",start);
  const screenshot=async n=>{result.screens[n]=hash(await page.screenshot({path:join(out,n+".png"),timeout:45000}));flush();};
  if(cold){
   assert.equal(start.type,"奔跑");assert(start.ground);
   r.reopenDriftM=distance(start.p,inWorld(coldExpected.position));assert(r.reopenDriftM<.25);
   await page.locator("#settings").tap();assert.equal(await page.locator("#shake").isChecked(),true);
   await screenshot("cold-valid-landing");
   const after=await storage();assert.equal(after.state.prefs.shake,true);
   record("cold valid anchor and persisted real preference",{...start,driftM:r.reopenDriftM});
  }else{
   assert.equal(start.type,"奔跑");assert(distance(start.p,direct)<.25);
   const control=await page.locator("#stick").boundingBox(),jump=await page.locator("#jump").boundingBox(),
    menu=await page.locator("#settings").boundingBox();assert(control&&jump&&menu);
   const cdp=await c.newCDPSession(page);
   const ev=(type,pts=[])=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:pts});
   const pt=(x,y,id=17)=>({x,y,id,radiusX:5,radiusY:5,force:1});
   const atStick=([x,y],id=17)=>pt(control.x+55+x,control.y+55+y,id);
   const middle=(b,id=18)=>pt(b.x+b.width/2,b.y+b.height/2,id);
   async function moveUntil(label,direction,pred,limit=52000){
    const t=Date.now();let active=false;
    try{
     for(;;){const s=await state();
      if(pred(s))return s;
      if(Date.now()-t>limit){record("HOLD "+label,s);throw Error(label);}
      await ev(active?"touchMove":"touchStart",[atStick(direction(s))]);active=true;
      await waitMs(130);
     }
    }finally{if(active)await ev("touchEnd");}
   }
   // Head downhill (camera yaw pi) naturally into the S4 pool before using
   // the already reproduced bank jump. Camera and pose are never injected.
   await moveUntil("nearby water approach",s=>[Math.max(-14,Math.min(14,9*(s.p[0]-171.95))),29],
     s=>s.type==="潜水"&&s.p[2]<1.35,65000);
   record("real immersion",await state());
   const rise=async()=>{
    await ev("touchStart",[middle(jump)]);
    try{await observe("physical rise",s=>s.type==="潜水"&&s.p[1]>-.93,35000);}finally{await ev("touchEnd");}
   };
   await rise();
   await moveUntil("bank jump approach",s=>[Math.max(-12,Math.min(12,10*(s.p[0]-171.95))),s.p[2]>.52?-17:-34],
    s=>s.p[2]>1.17&&s.p[2]<2.36&&s.p[0]>169.5&&s.p[0]<174.2);
   await ev("touchStart",[atStick([-1,-45]),middle(jump)]);
   let afterJump;
   try{
    afterJump=await observe("physical jump onto the old bank",s=>s.p[2]>2.25&&s.p[1]>.23&&s.type==="奔跑",45000);
   }finally{await ev("touchEnd");}
   record("shore transition",afterJump);
   // Capture a real grounded pose in the measured R3 approach band and
   // pause with the real settings button, not JS state or a synthetic warp.
   const pose=await observe("known unsafe approach footprint",s=>s.ground&&s.type==="奔跑"&&s.p[1]>.60&&
      Math.hypot(s.p[0]-rejected[0],s.p[2]-rejected[2])<.85,60000);
   await ev("touchStart",[middle(menu)]);await ev("touchEnd");
   await page.locator("dialog[open]").waitFor({state:"visible"});const paused=await state();
   assert(paused.ground&&paused.type==="奔跑"&&Math.hypot(paused.p[0]-rejected[0],paused.p[2]-rejected[2])<.85);
   record("measured steep approach",paused);
   const old=await storage();assert(old.state&&old.state.position?.region===initial.id);
   assert.equal(await page.locator("#shake").isChecked(),false);await page.locator("#shake").tap();
   await page.locator("#close").tap();
   await audit.waitForFunction(({key,n})=>window.actualWrites.slice(n).some(([k,o,v])=>k===key&&JSON.parse(v).prefs.shake===true),
    {key:candidate,n:old.writes.length}, {timeout:42000});
   const q=await state(),latest=await storage();assert.equal(q.anchor,"kept-last");
   assert(same(latest.state.position,old.state.position)&&latest.state.prefs.shake);
   for(const key of ["unlocked","stars","quests","items","visits","enabled"])assert.deepEqual(latest.state[key],old.state[key]);
   coldExpected=latest.state;
   record("unsafe point rejected; last admitted position and latest UI state kept",
    {bad:pose.p,saved:latest.state.position,prior:old.state.position,preference:latest.state.prefs.shake});
   await page.locator("#settings").tap();
   await screenshot("blocked-unsafe-save");
  }
  assert.deepEqual(r.errors,[]);r.status="PASS";
 }finally{
   try{
     r.touches=await page?.evaluate(()=>({events:window.ravineTouchRead,debug:typeof window.debug})).catch(()=>null);
     if(r.touches){assert.equal(r.touches.debug,"undefined");assert(r.touches.events.every(t=>t.trusted&&t.type==="touch"));}
     await page?.close({runBeforeUnload:false}).catch(()=>{});
   }finally{await c.close();flush();}
 }
}
try{await run(false);await run(true);result.status="PASS exact derivative keeps recoverable anchor and cold reloads";}
catch(e){result.failure=String(e.stack??e).slice(0,1800);throw e;}finally{flush();}
