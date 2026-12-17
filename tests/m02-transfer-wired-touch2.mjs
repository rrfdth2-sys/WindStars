import assert from "node:assert/strict";
import {chromium} from "playwright";
import {resolve,join,extname} from "node:path";
import {readFileSync as read,writeFileSync as write,readdirSync,mkdirSync,statSync} from "node:fs";
import {createHash} from "node:crypto";
const [root,out]=process.argv.slice(2),origin="https://appassets.androidplatform.net",sha=b=>createHash("sha256").update(b).digest("hex");
const names=readdirSync(root,{recursive:true,withFileTypes:true}).filter(x=>x.isFile()).map(x=>x.parentPath.slice(root.length+1)+"/"+x.name).map(x=>x.replace(/^\//,"")).sort();
const hash=sha(JSON.stringify(names.map(n=>[n,sha(read(join(root,n)))])));
assert.equal(hash,"89aa684e8bf86c5496e79fe774c0f9a8592703e7ea294765310ef18d70f5f927");
mkdirSync(out);
const result={scope:"exact private build, real touch only, no rider, no movement instrumentation injected",hash,events:[],errors:[],notRun:["actual boarding/driver handoff","shaft","Android"]};
const save=()=>write(join(out,"receipt.json"),JSON.stringify(result,null,2));
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN??"/tmp/chromium",headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-background-timer-throttling","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding"]});
 const ctx=await browser.newContext({viewport:{width:800,height:480},hasTouch:true,isMobile:true,deviceScaleFactor:1,serviceWorkers:"block"});
 await ctx.addInitScript(()=>{if(localStorage.getItem("windstars.guard.b25")===null)localStorage.setItem("windstars.guard.b25","UNCHANGED_CONTROL");});
 const types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".wasm":"application/wasm",".png":"image/png",".glb":"model/gltf-binary",".ktx2":"image/ktx2"};
 await ctx.route("**/*",route=>{
   const u=new URL(route.request().url());if(u.origin!==origin)return route.abort();
   const n=decodeURIComponent(u.pathname).replace(/^\//,"")||"index.html",f=resolve(root,n);
   if(!f.startsWith(resolve(root)+"/")||!names.includes(n))return route.fulfill({status:404});
   return route.fulfill({body:read(f),contentType:types[extname(f)]??"application/octet-stream"});
 });
 const page=await ctx.newPage();page.on("pageerror",e=>result.errors.push(e.message));const c=await ctx.newCDPSession(page);
 const b=id=>page.locator("[data-m02-transfer='"+id+"']");
 const section=page.locator("section").filter({has:b("call")}), status=()=>section.locator("output").innerText();
 const parked=()=>page.evaluate(()=>localStorage.getItem("windstars.m02-private-transfer.park.v1"));
 const shot=async n=>{let p=join(out,n+".png"),h=await page.screenshot({path:p,timeout:30000});result.events.push({name:n,sha256:sha(h),status:await status()});save();};
 const tap=async id=>{
   const r=await b(id).boundingBox();assert(r&&await b(id).isEnabled(),id+" not usable "+await status());
   await c.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2,id:1}]});
   await c.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
 };
 const waitText=text=>section.locator("output").filter({hasText:text}).waitFor({timeout:45000});
 await page.goto(origin+"/index.html",{waitUntil:"domcontentloaded",timeout:40000});
 await page.waitForFunction(()=>{const l=document.querySelector("#loading");const b=document.querySelector("[data-m02-transfer=call]");return !!b||l?.textContent?.includes("加载失败");},{},{timeout:42000});
 if(await b("call").count()===0)throw Error(await page.locator("#loading").innerText());
 await b("call").waitFor({state:"visible",timeout:25000});await shot("station-start");
 await tap("call");await waitText("矿车到站");await shot("mine-at-platform");
 await tap("park");await page.waitForFunction(()=>localStorage.getItem("windstars.m02-private-transfer.park.v1")!==null,{},{timeout:180000});
 const prior=await parked();assert(prior);result.parking=JSON.parse(prior);assert.equal(result.parking.cars.length,2);
 await shot("parked-return");
 await page.reload({waitUntil:"domcontentloaded",timeout:40000});
 await b("call").waitFor({state:"visible",timeout:35000});
 assert.equal(await parked(),prior);assert.equal(await page.evaluate(()=>localStorage.getItem("windstars.guard.b25")),"UNCHANGED_CONTROL");
 await shot("cold-slot");result.result="PASS";result.unverified=["visual proof of both vehicles and physical occupancy not instrumented"];
}catch(e){result.result="HOLD";result.error=String(e);try{if(browser){const pg=browser.contexts()[0]?.pages()[0];if(pg){result.screen=(await pg.locator("body").innerText({timeout:3000})).slice(0,1400);await pg.screenshot({path:join(out,"hold.png"),timeout:8000});}}}catch{}}
finally{await browser?.close();save();}
