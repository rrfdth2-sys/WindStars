// Direct-from-APK Web asset smoke. This does not execute Android or inject a native bridge.
import fs from "node:fs";
import path from "node:path";
import {createRequire} from "node:module";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import assert from "node:assert/strict";
const [work,bin,label="touch"]=process.argv.slice(2);
assert(/^[a-z][a-z\d-]+$/.test(label));
const {chromium}=createRequire(path.join(work,"coach/package.json"))("playwright");
const receipt=JSON.parse(fs.readFileSync(path.join(work,"signed.json"))),apk=path.join(work,"delivery",receipt.apk);
const sha=buf=>createHash("sha256").update(buf).digest("hex");
assert.equal(sha(fs.readFileSync(apk)),receipt.sha256);
const manifest=new Map(JSON.parse(fs.readFileSync(path.join(work,"web1/manifest.json"))).map(e=>[e.name,e.sha256]));
const out=path.join(work,label);fs.mkdirSync(out);
const origin="https://appassets.androidplatform.net";
const proof={test:"touch on exact APK assets, SwiftShader cloud; Android, WebMessagePort and handset performance NOT RUN",apk:receipt.sha256,webManifest:JSON.parse(fs.readFileSync(path.join(work,"web1/proof.json"))).manifest,viewport:[800,400],events:[],loads:[],errors:[],missing:[]};
const flush=()=>fs.writeFileSync(path.join(out,"touch.json"),JSON.stringify(proof,null,2)+"\n");
const record=(name,fields={})=>{proof.events.push({name,...fields});flush();console.log(name,JSON.stringify(fields).slice(0,440));};
const ctx=await chromium.launchPersistentContext(path.join(out,"profile"),{
 executablePath:bin,headless:true,chromiumSandbox:false,hasTouch:true,isMobile:true,viewport:{width:800,height:400},deviceScaleFactor:1,locale:"zh-CN",serviceWorkers:"block",offline:true,
 args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-background-networking","--disable-dev-shm-usage","--disable-audio-output","--no-first-run"]
});
const page=ctx.pages()[0]||await ctx.newPage();page.setDefaultTimeout(120000);
const cdp=await ctx.newCDPSession(page);
const mime={png:"image/png",webp:"image/webp",jpg:"image/jpeg",json:"application/json",js:"application/javascript",css:"text/css",html:"text/html",wasm:"application/wasm",glb:"model/gltf-binary",ktx2:"image/ktx2"};
const diag=s=>s.replaceAll(/(file:\/\/|https:\/\/)[^\s]+/g,"[local asset]").slice(0,270);
page.on("pageerror",e=>{proof.errors.push(diag(e.message));console.error("pageerror",diag(e.message));flush();});
page.on("console",msg=>{if(["warning","error"].includes(msg.type()))console.log("console",diag(msg.text()).slice(0,145));});
await ctx.route("**/*",async r=>{
 const url=new URL(r.request().url()),name=decodeURIComponent(url.pathname.slice(1));
 if(url.origin!==origin||name.includes(".."))return r.abort();
 if(name==="__windstars_installed_build.json")return r.fulfill({contentType:"application/json",body:'{"versionName":"127K.Mirror.Perf.1","versionCode":1}'});
 if(!manifest.has(name)){proof.missing.push(name.slice(0,120));return r.fulfill({status:404,body:""});}
 const bytes=execFileSync("unzip",["-p",apk,"assets/"+name],{maxBuffer:33554432});
 assert.equal(sha(bytes),manifest.get(name));
 if(!proof.loads.includes(manifest.get(name)))proof.loads.push(manifest.get(name));
 return r.fulfill({body:bytes,contentType:mime[name.split(".").pop()]||"application/octet-stream",headers:{"Cache-Control":"no-store"}});
});
const snap=()=>page.evaluate(()=>{
 const c=document.querySelector("#world"),w=c?.c03ReadOnly,s=c?.__p0SealedRead?.(),keys=Object.keys(localStorage);
 const id=keys.find(k=>k.startsWith("windstars.mirror-perf.127k.")&&k.endsWith(".windstars.save.2"));
 const data=id?JSON.parse(localStorage.getItem(id)):null,dialog=!!document.querySelector("dialog[open]");
 return {steps:s?.steps,p:w?.p.map(n=>+n.toFixed(3)),ground:w?.grounded,busy:w?.busy,actor:w?.actor,active:s?.active,total:w?.colliders,
  lockedOut:keys.filter(k=>!k.startsWith("windstars.mirror-perf.127k.")).length,prefix:!!id,visits:data?.visits?.length,unlocked:data?.unlocked,quests:data?.quests?.length,
  dialog,note:document.querySelector("#ws-travel-note")?.innerText||"",title:dialog?document.querySelector("#title")?.innerText:undefined};
});
const tick=async(n=24)=>{
 const past=await page.evaluate(()=>document.querySelector("#world").__p0SealedRead().steps);
 await page.waitForFunction(past=>document.querySelector("#world").__p0SealedRead().steps>=past,past+n,{polling:230,timeout:150000});
};
const click=async selector=>{
 const b=page.locator(selector).first();await b.waitFor({state:"visible",timeout:40000});
 await b.scrollIntoViewIfNeeded();
 const hit=await b.evaluate(el=>{
   let r=el.getBoundingClientRect();
   for(const y of [.5,.78,.22])for(const x of [.5,.28,.72]){
    const a=Math.round(r.left+r.width*x),b=Math.round(r.top+r.height*y);
    if(el.contains(document.elementFromPoint(a,b)))return {x:a,y:b,txt:el.innerText.slice(0,58),disabled:!!el.disabled};
   }
   return null;
 });
 assert(hit,selector+" obscured");assert(!hit.disabled,selector+" disabled");
 await page.touchscreen.tap(hit.x,hit.y);
 record("tap "+selector,hit);
};
const layer=async l=>{
 if(!await page.locator("dialog[open]").count())await click("#map");
 await page.locator("#wayFast").waitFor({state:"visible"});
 if(await page.locator("#wayFast").getAttribute("aria-pressed")!=="true")await click("#wayFast");
 const tab='button[data-layer="'+l+'"]';
 if(await page.locator(tab).getAttribute("aria-pressed")!=="true")await click(tab);
 await page.locator(tab+'[aria-pressed="true"]').waitFor({state:"visible"});
 record("available "+l,await page.evaluate(()=>({layers:document.querySelectorAll("#layerNav [data-layer]").length,controls:Array.from(document.querySelectorAll("#destinations button:not(#ws-land)")).map(b=>[b.id,b.disabled])})));
};
const arrive=async(id,l,selector)=>{
 await layer(l);const before=await snap();record("before "+id,before);
 if(!await page.locator(selector).count()){record("missing "+id);return false;}
 await click(selector);
 await page.waitForFunction(()=>!document.querySelector("dialog[open]")||!!document.querySelector("#ws-travel-note"),null,{timeout:45000});
 if((await snap()).dialog){record("declined "+id,await snap());return false;}
 await tick(24);const after=await snap();record("land "+id,after);return true;
};
const walk=async()=>{
 const b=await page.locator("#stick").boundingBox();assert(b&&b.width);
 const x=b.x+b.width*.5,y=b.y+b.height*.5;
 const contact=(type,points)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:points});
 assert(await page.evaluate(([x,y])=>document.querySelector("#stick").contains(document.elementFromPoint(x,y)),[x,y]),"stick obscured");
 const before=await snap();record("stick down",before);
 await contact("touchStart",[{x,y,id:2}]);
 try{await contact("touchMove",[{x,y:y-b.height*.365,id:2}]);await tick(30);}finally{await contact("touchEnd",[]);}
 await tick(22);const after=await snap();record("stick released",{...after,distanceXZ:+Math.hypot(before.p[0]-after.p[0],before.p[2]-after.p[2]).toFixed(3)});
};
const sample=async()=>{
 await click("#ws-full-perf-run");await page.locator("#ws-perf-export").waitFor({state:"visible",timeout:180000});
 const raw=await page.locator("#ws-full-perf-raw").inputValue(),report=JSON.parse(raw);
 assert(raw.startsWith('{"schema":"windstars.full-world-perf.v2"'));
 assert(Buffer.byteLength(raw)<2*1024*1024);
 assert(report.status==="complete"&&report.stats.n>0&&report.stats.n===report.frames.length);
 fs.writeFileSync(path.join(out,"sample.json"),raw);
 record("sample",{status:report.status,sha:sha(raw),bytes:Buffer.byteLength(raw),summary:await page.locator("#ws-full-perf-summary").innerText(),n:report.stats.n});
 await click("#ws-perf-export");
 await page.waitForFunction(()=>document.querySelector("#ws-perf-hint").textContent.includes("复制"));
 record("no native port",{fallback:await page.locator("#ws-perf-hint").innerText(),visible:await page.locator("#ws-full-perf-raw").isVisible(),preserved:sha(await page.locator("#ws-full-perf-raw").inputValue())===sha(raw)});
 await click("#ws-perf-hide");
};
const freePoint=async()=>{
 await layer("L0");
 const map=await page.locator("#atlas").boundingBox();assert(map);
 for(const [u,v] of [[.63,.585],[.385,.60],[.47,.31],[.55,.71],[.68,.43],[.2,.6]]){
  const x=Math.round(map.x+map.width*u),y=Math.round(map.y+map.height*v);
  if(!await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==="atlas",[x,y]))continue;
  await page.touchscreen.tap(x,y);
  const el=page.locator("#ws-land");
  if(await el.isDisabled())continue;
  const text=await el.innerText();record("map preview",{x,y,text});
  await click("#ws-land");
  await page.waitForFunction(()=>!document.querySelector("dialog[open]")||document.querySelector("#ws-travel-note")!==null,null,{timeout:50000});
  if((await snap()).dialog){record("map rejection",await snap());continue;}
  await tick(24);record("land free point",await snap());return true;
 }
 return false;
};
try{
 proof.version=ctx.browser()?.version();
 await page.goto(origin+"/index.html",{waitUntil:"domcontentloaded",timeout:180000});
 console.log("entry opened");flush();
 await page.waitForFunction(()=>document.body.dataset.ready==="1",null,{polling:600,timeout:480000});
 await tick(20);record("birth",await snap());
 await click("#settings");await page.locator("dialog[open] #quality").waitFor({state:"visible"});
 record("gear",await page.evaluate(()=>({quality:document.querySelector("#quality").selectedIndex,grades:Array.from(document.querySelector("#quality").options,o=>o.text),adaptive:document.querySelector("#adaptive").checked})));
 await click("#close");
 const town=await arrive("town","L0","#site-5");
 if(!town&&(await snap()).note.includes("停稳"))throw Error("unexpected startup rail lock");
 const crystal=await arrive("crystal","L-1",'[id="windstars.base.strata.crystal"]');
 if(crystal){await walk();await sample();}
 const vault=await arrive("vault","L-2",'[id="windstars.base.strata.vault"]');
 if(!crystal&&vault){await walk();await sample();}
 if(!vault)await arrive("shore","L-2",'[id="windstars.base.strata.shore"]');
 const high=await arrive("peak","L+1","#site-3");
 const court=await arrive("court","L+2","#toCourt");
 const point=await freePoint();
 const shore=await arrive("vault-gate shore","L0",'[id="windstars.base.water.vault-gate"]');
 if((await snap()).dialog)await click("#close");
 if(!crystal&&!vault){await walk();await sample();}
 record("outcome",{town,crystal,vault,high,court,point,shore,...await snap()});
}catch(e){
 console.error("smoke",diag(e.message));
 try{record("interrupted",{error:diag(e.message),snapshot:await snap(),ui:await page.evaluate(()=>document.body.innerText.slice(0,310))});}catch{}
 process.exitCode=1;
}finally{flush();await ctx.close();}
