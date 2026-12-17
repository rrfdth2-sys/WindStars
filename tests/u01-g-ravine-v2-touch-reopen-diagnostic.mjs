// U01 G missing coverage only: real S4 ravine water/air transition, shore
// and an isolated v2 copy across two Chromium processes. NOT a W14 import.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync as read, writeFileSync as write, lstatSync, readdirSync, mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const [web,out]=process.argv.slice(2);
assert(web&&out&&process.env.CHROMIUM,"CHROMIUM=... node tests/u01-g-ravine-v2-touch.mjs EXACT_WEB FRESH_DIR");
const hash=b=>createHash("sha256").update(b).digest("hex"),files=new Map();
const rows=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
 const p=join(web,name),stat=lstatSync(p); if(stat.isDirectory())return []; assert(stat.isFile());
 const b=read(p); files.set(name,b); return [{name,bytes:b.length,sha256:hash(b)}];
});
const digest=hash(JSON.stringify(rows));
assert.equal(digest,"1406b72ef053714a7eb1d6ea58c8b24ca4678bd45fdab80396b5470b6ec18517");
assert.equal(rows.length,85);
const name=rows.find(x=>/^assets\/three-[\w-]+\.js$/.test(x.name)).name,raw=files.get(name).toString();
const cls=raw.match(/class ([$\w]+) extends [$\w]+\{constructor\(\)\{super\(\),this.isScene=!0/)[1];
const alias=raw.slice(raw.lastIndexOf("export{")).match(new RegExp("\\b"+cls+" as ([$\\w]+)(?:,|})"))[1];
const origin="https://appassets.androidplatform.net",entry=origin+"/index.html";
const slot="windstars.save.2",prefix="windstars.u01-g-copy-v2.",copy=prefix+slot;
const start=[176,-.64,-7.682],offset=[107,4.1,34.97366230699255],region="windstars.base.site.jade";
const fixture={worldId:"windstars",saveSchemaVersion:2,unlocked:["windstars.base.site.meadow",region],
 stars:[],quests:[],items:[],visits:[],enabled:[],clock:{hour:10,elapsed:112,seed:73491,mode:0,wet:0,snow:0,flow:false},
 prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},
 position:{region,layer:"L0",xyz:start.map((x,i)=>x-offset[i]),yaw:Math.PI}};
const rawFixture=JSON.stringify(fixture);
const originals={[slot]:rawFixture,"wind-stars-v1":'{"open":[0,6],"found":[]}',"windstars.backup.pre2":"keep-synthetic-pre2",
 "windstars.backup.import":"keep-synthetic-import","windstars.wayfinding.1":'{"target":null,"signs":true}'};
const d3=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const savedInWorld=s=>s.xyz.map((x,i)=>x+offset[i]);
const report={schema:"windstars.u01.g-ravine-v2/1",status:"HOLD",web:digest,files:rows.length,fixtureSHA:hash(rawFixture),
 harness:hash(read(new URL(import.meta.url))),baseRavineEvidence:"4a2c9f512975587e32d1212ccca1da149722edc9",
 scope:"Exact private native-S4 G Web; only synthetic old save with live touch; no donor W14 shader or output import.",
 viewport:{width:844,height:390},scale:.6,runs:[],android:"NOT RUN",release:"HOLD"};
mkdirSync(out,{mode:0o700});
const profile=mkdtempSync(join(tmpdir(),"ws-g-ravine-v2-profile-"));
const flush=()=>write(join(out,"receipt.json"),JSON.stringify(report,null,2)+"\n",{mode:0o600});
let landing,owners;
function readOnlyFrame({entry,name,alias}){
 if(location.href!==entry)return;
 const trace=window.u01Ravine={frames:[],touches:[],errors:[],last:null};
 document.addEventListener("pointerdown",e=>trace.touches.push({id:e.target.id,trusted:e.isTrusted,type:e.pointerType}),true);
 import("/"+name).then(m=>{
  const s=m[alias].prototype,prev=s.onAfterRender;
  s.onAfterRender=function(renderer,scene,cam){
   const r=prev.call(this,renderer,scene,cam);
   if(this!==scene||renderer.getRenderTarget()!==null||renderer.domElement?.id!=="world"||document.body.dataset.ready!=="1")return r;
   try{
    const dust=scene.getObjectByName("s4/silt"),beam=scene.getObjectByName("s4/shafts"),wake=scene.getObjectByName("s4/interaction/wake");
    if(!(dust&&beam&&wake))return r;
    const w=document.querySelector("#world"),d=w.dataset;
    const row={p:d.m02Player.split(",").map(Number),eye:cam.position.toArray(),flow:dust.material.uniforms.velocity.value.toArray(),
     silt:dust.visible?dust.geometry.drawRange.count:0,beam:beam.visible?beam.count:0,wake:wake.count,
     density:scene.fog.density,donor:!!dust.material.uniforms.riverDust,ground:d.m02Feet==="true",body:d.m02AvatarCollider==="true",
     trains:JSON.parse(d.m02DualTrains),mode:document.querySelector("#run").textContent.trim(),layer:document.querySelector("#en").textContent.trim(),ms:performance.now()};
    trace.last=row;trace.frames.push(row);if(trace.frames.length>4000)trace.frames.shift();
   }catch(e){trace.errors.push(String(e).slice(0,180));}
   return r;
  };
 }).catch(e=>trace.errors.push(String(e).slice(0,180)));
}
async function run(cold){
 const receipt={phase:cold?"cold-shore":"wet-to-shore",errors:[],events:{},frames:0};report.runs.push(receipt);flush();
 const c=await chromium.launchPersistentContext(profile,{executablePath:process.env.CHROMIUM,viewport:report.viewport,
  deviceScaleFactor:report.scale,isMobile:true,hasTouch:true,serviceWorkers:"block",args:["--no-sandbox","--disable-dev-shm-usage",
  "--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-background-timer-throttling","--disable-backgrounding-occluded-windows"]});
 let page;
 try{
  const mime={html:"text/html",css:"text/css",js:"application/javascript",json:"application/json",glb:"model/gltf-binary",
   png:"image/png",wasm:"application/wasm",ktx2:"image/ktx2"};
  await c.route("**/*",q=>{
   const u=new URL(q.request().url()),f=u.pathname.slice(1);
   if(u.origin!==origin||u.search||q.request().method()!=="GET"||f.includes("..")){receipt.errors.push("outside exact offline entry");return q.abort();}
   if(f==="audit-ravine.html")return q.fulfill({contentType:"text/html",body:"<!doctype html><title>Audit only</title>"});
   if(f==="__windstars_installed_build.json")return q.fulfill({status:404,body:""});
   if(!files.has(f)){receipt.errors.push("missing "+f);return q.abort();}
   return q.fulfill({body:files.get(f),headers:{"Cache-Control":"no-store"},contentType:mime[f.split(".").at(-1)]??"application/octet-stream"});
  });
  const audit=c.pages()[0]??await c.newPage();await audit.goto(origin+"/audit-ravine.html");
  receipt.browser=c.browser()?.version()??await audit.evaluate(()=>navigator.userAgent.match(/Chrome\/([0-9.]+)/)?.[1]??"unknown");
  if(!cold)await audit.evaluate(o=>{if(localStorage.length)throw Error("profile reused");for(const [k,v] of Object.entries(o))localStorage.setItem(k,v);},originals);
  await audit.evaluate(()=>{window.writes=[];window.addEventListener("storage",e=>{if(e.storageArea===localStorage)window.writes.push([e.key,e.oldValue,e.newValue]);});});
  const auditNow=async()=>{
   const {contents,writes}=await audit.evaluate(()=>({contents:{...localStorage},writes:window.writes}));
   for(const [k,v] of Object.entries(originals))assert.equal(contents[k],v,"legacy storage "+k);
   assert(Object.keys(contents).every(k=>Object.hasOwn(originals,k)||k.startsWith(prefix)));
   assert(writes.every(([k])=>k?.startsWith(prefix)),"write escaped candidate");
   receipt.originalKeysUnchanged=Object.keys(originals).length;
   receipt.privateWrites=writes.length;
   return {state:contents[copy]?JSON.parse(contents[copy]):null,writes};
  };
  const before=await auditNow();
  if(cold)assert.deepEqual(before.state.position,landing.position);else assert.equal(before.state,null);
  page=await c.newPage();page.on("pageerror",e=>receipt.errors.push(e.message.slice(0,210)));
  await page.addInitScript(readOnlyFrame,{entry,name,alias});
  await page.goto(entry,{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.body?.dataset.ready==="1"||document.querySelector("#loading")?.textContent.includes("失败"),null,{timeout:145000});
  assert.equal(await page.getAttribute("body","data-ready"),"1",await page.locator("body").innerText());
  const wait=(cond,arg,timeout=65000)=>page.waitForFunction(cond,arg,{timeout});
  const sample=async()=>{
   const f=await page.evaluate(()=>u01Ravine.last);
   assert(f&&f.body&&f.layer.startsWith("L0")&&!f.donor&&f.p.every(Number.isFinite));
   owners??=f.trains;assert.equal(owners.length,5);assert.deepEqual(f.trains,owners);
   return f;
  };
  const uiSave=async()=>{
   await page.locator("#settings").tap();
   const prior=await auditNow(),start=(await sample()).ms;
   await page.locator("#close").tap();
   await audit.waitForFunction(({key,n})=>window.writes.slice(n).some(([k])=>k===key),{key:copy,n:prior.writes.length},{timeout:30000});
   await wait(ms=>u01Ravine.last?.ms>ms,start,30000);
   const hud=await sample();const {state}=await auditNow();
   const resolved=state?.position?savedInWorld(state.position):null;
   receipt.saveAudit={hud:hud.p,position:state?.position,resolved,driftM:resolved?d3(resolved,hud.p):null,
    newWrites:receipt.privateWrites-prior.writes.length};flush();
   assert(state&&state.position.region===region&&state.position.layer==="L0");
   assert.equal(state.worldId,fixture.worldId);assert.equal(state.saveSchemaVersion,2);
   for(const k of ["unlocked","stars","items","quests","visits","enabled","prefs"])assert.deepEqual(state[k],fixture[k]);
   assert(d3(savedInWorld(state.position),hud.p)<.15);
   return state;
  };
  const snap=async(tag)=>{
   receipt.events[tag]=await sample();
   receipt.events[tag].pngSHA256=hash(await page.screenshot({path:join(out,tag+".png"),timeout:50000}));flush();
  };
  const frames=n=>page.evaluate(n=>new Promise(resolve=>{
   function frame(){if(--n<=0)resolve();else requestAnimationFrame(frame);}requestAnimationFrame(frame);
  }),n);
  await wait(()=>typeof window.debug==="undefined"&&window.u01Ravine?.frames.length>=6);
  const first=receipt.first=await sample();flush();
  if(!cold){
   assert(d3(first.p,start)<.55&&first.mode==="潜水"&&first.silt===0);
   const {writes}=await auditNow();
   assert.equal(writes.find(([k,v])=>k===copy&&v===null)?.[2],rawFixture);
   const touch=await c.newCDPSession(page);
   const event=(type,points=[])=>touch.send("Input.dispatchTouchEvent",{type,touchPoints:points});
   const pt=(x,y,id=17)=>({x,y,id,radiusX:5,radiusY:5,force:1});
   async function press(selector,cond){
    const b=await page.locator(selector).boundingBox();assert(b);
    await event("touchStart",[pt(b.x+b.width/2,b.y+b.height/2)]);
    try{await wait(cond);}finally{await event("touchEnd");}
   }
   const rb=await page.locator("#world").boundingBox();assert(rb);
   await event("touchStart",[pt(410,130)]);
   try{await event("touchMove",[pt(410,107)]);}finally{await event("touchEnd");}
   await wait(()=>{const f=u01Ravine.last;return f.eye[1]>.18&&!f.silt&&f.mode==="潜水";});
   await press("#run",()=>{const f=u01Ravine.last;return f.p[1]<-1.51&&f.eye[1]<-.27&&f.silt===52;});
   const deep=await sample();assert(deep.flow[0]<-.4&&!deep.beam);
   await snap("deep");
   const a=await sample();await frames(8);const b=await sample();
   receipt.neutral={dx:b.p[0]-a.p[0],dy:b.p[1]-a.p[1]};
   assert(receipt.neutral.dx<-.04&&Math.abs(receipt.neutral.dy)<.17);
   await press("#jump",()=>{const f=u01Ravine.last;return f.mode==="潜水"&&!f.silt&&f.eye[1]>.22&&f.p[1]>-.96;});
   assert((await sample()).p[1]-deep.p[1]>.58);
   await snap("rise");
   const stick=await page.locator("#stick").boundingBox();assert(stick);
   const until=Date.now()+85000;
   let active=false;
   try{
    while(true){
     const h=await sample();if(h.p[2]>1.19){assert(h.p[2]<2.34&&h.p[0]>169&&h.p[0]<178);break;}
     assert(Date.now()<until,"local bank approach timed out "+JSON.stringify(h.p));
     // yaw=pi; a rightward stick heads west while up heads north.
     const screenX=stick.x+55+Math.max(-13,Math.min(13,10*(h.p[0]-172.95)));
     const screenY=stick.y+55-(h.p[2]>.52?19:37);
     await event(active?"touchMove":"touchStart",[pt(screenX,screenY)]);active=true;
     await new Promise(r=>setTimeout(r,h.p[2]>.52?93:160));
    }
    const j=await page.locator("#jump").boundingBox();assert(j);
    assert.equal((await page.locator("#jump").textContent()).trim(),"跃");
    await event("touchStart",[pt(stick.x+54,stick.y+10),pt(j.x+j.width/2,j.y+j.height/2,18)]);
    await wait(()=>{const f=u01Ravine.last;return f.p[0]>168&&f.p[0]<181&&f.p[2]>2.25&&f.p[1]>.23&&f.mode==="奔跑"&&!f.silt;});
   }finally{if(active)await event("touchEnd");}
   await frames(22);
   const shore=await sample();assert(shore.ground&&shore.p[1]>.23&&shore.p[2]>2.25&&shore.silt===0&&shore.beam===0&&shore.mode==="奔跑");
   receipt.firstDryContact=shore;flush();
   // The physically sloped toe keeps settling after the real jump. Ask the
   // real UI to save before the slow screenshot, then compare the persisted
   // coordinates to the corresponding rendered pose, not an old pre-menu frame.
   landing=await uiSave();receipt.saved=landing.position;
   assert(receipt.saveAudit.hud[1]>.23&&receipt.saveAudit.hud[2]>2.25);
   await snap("shore");
  }else{
   assert(first.mode==="奔跑"&&first.ground&&!first.silt&&!first.beam);
   receipt.reopenDriftM=d3(first.p,savedInWorld(landing.position));assert(receipt.reopenDriftM<.15);
   await snap("cold-shore");await uiSave();
  }
  assert.deepEqual(receipt.errors,[]);receipt.status="PASS";
 }finally{
  try{if(page&&!page.isClosed()){
   const q=await page.evaluate(()=>({trace:window.u01Ravine,debug:typeof window.debug})).catch(()=>null);
   if(q?.trace){
    const {frames,touches,errors}=q.trace,body=JSON.stringify(frames)+"\n";
    receipt.observerErrors=errors;receipt.frames=frames.length;receipt.traceSHA256=hash(body);receipt.touches=touches;
    write(join(out,receipt.phase+".trace.json"),body,{mode:0o600});
    assert.equal(q.debug,"undefined");assert.deepEqual(errors,[]);
    assert(touches.every(t=>t.type==="touch"&&t.trusted));
   }
  }}finally{await c.close();flush();}
 }
}
try{await run(false);await run(true);report.status="PASS exact G S4 dry bank and copied v2 cold load";}
catch(e){report.failure=e.message.slice(0,450);throw e;}
finally{flush();}
