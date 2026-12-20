import assert from "node:assert/strict";
import {chromium} from "playwright";
import {readFileSync as read,writeFileSync as write,readdirSync,statSync} from "node:fs";
import {createHash} from "node:crypto";
import {join,resolve,extname} from "node:path";
const [mode,seedFile]=process.argv.slice(2);
assert(["yard","shaft"].includes(mode)&&seedFile);
const web=resolve("audit/"+mode+"-instrumented");
const seed=read(seedFile,"utf8"),key="windstars.save.2";
const origin="https://appassets.androidplatform.net";
const h=b=>createHash("sha256").update(b).digest("hex");
const inv=readdirSync(web,{recursive:true}).sort().flatMap(n=>{const f=join(web,n),s=statSync(f);return s.isFile()?[{name:n,bytes:s.size,sha256:h(read(f))}]:[]});
const pin=JSON.parse(read(web+".receipt.json")).result;assert.equal(h(JSON.stringify(inv)),pin.sha256);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN??"/tmp/chromium",headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-background-timer-throttling","--disable-renderer-backgrounding"]});
const r={status:"HOLD",mode,pin,chromium:browser.version(),outside:[]},p="audit/"+mode+"-snapshot.json";
const save=()=>write(p,JSON.stringify(r)+"\n");
try{
 const ctx=await browser.newContext({viewport:{width:850,height:470},deviceScaleFactor:.42,isMobile:true,hasTouch:true,serviceWorkers:"block"});
 await ctx.addInitScript(({origin,key,seed})=>{if(location.origin===origin&&!sessionStorage.getItem("envelope-seeded")){localStorage.setItem(key,seed);sessionStorage.setItem("envelope-seeded","1");}},{origin,key,seed});
 const types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".wasm":"application/wasm",".png":"image/png"};
 await ctx.route("**/*",route=>{
   const u=new URL(route.request().url()),f=join(web,decodeURIComponent(u.pathname));
   if(u.origin!==origin){r.outside.push(u.origin);return route.abort();}
   if(!f.startsWith(web+"/"))return route.abort();
   try{return route.fulfill({status:200,body:read(f),contentType:types[extname(f)]??"application/octet-stream"});}catch{return route.fulfill({status:404});}
 });
 const page=await ctx.newPage(),err=[];page.on("pageerror",e=>err.push(String(e)));
 await page.goto(origin+"/index.html",{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:240000});
 const status=await page.evaluate(()=>({ready:document.body.dataset.ready,loading:document.querySelector("#loading")?.textContent}));assert.equal(status.ready,"1",JSON.stringify(status));
 r.boot=await page.evaluate(()=>{const x=window.__previewEnvelopeAudit(); delete x.forge;return x;});save();
 if(mode==="shaft"){
  await page.locator('#m02-rail-controls [data-m02="board"]').tap({timeout:40000});
  await page.waitForFunction(()=>document.querySelector("#world").dataset.m02RidePhase==="ride",null,{timeout:40000});
 }else{
  await page.locator('[data-yard="call"]').tap({timeout:40000});
  await page.waitForFunction(()=>{const d=JSON.parse(document.querySelector("#world").dataset.m02UnifiedYard??"{}");return d.mine?.moving&&d.v>0;},null,{timeout:60000});
 }
 r.after=await page.evaluate(()=>window.__previewEnvelopeAudit());
 assert.equal(r.after.forge.length,52211);
 assert.equal(r.after.forge.filter(x=>x.at(-1)&&x.at(-3)&&!x.at(-2)).length,2);
 assert.equal(r.after.registries.length,3);
 assert.equal(!!r.after.yard,mode==="yard");
 assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),seed);
 assert.deepEqual(err,[]);assert.deepEqual(r.outside,[]);
 r.status="PASS_READ_ONLY_CURRENT_SCENE_SNAPSHOT";
}catch(e){r.error=String(e.stack??e);throw e;}finally{save();await browser.close();}
