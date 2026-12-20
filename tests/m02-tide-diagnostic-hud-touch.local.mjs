import assert from "node:assert/strict";
import {chromium} from "playwright";
import {readFileSync as read,writeFileSync as write,readdirSync,statSync} from "node:fs";
import {createHash} from "node:crypto";
import {resolve,join,extname} from "node:path";
const [webPath,seedFile,outPath]=process.argv.slice(2);
assert(webPath&&seedFile&&outPath,"usage: node diagnostic-hud-touch.mjs WEB_DIR SYNTHETIC_SAVE OUT_PREFIX");
const web=resolve(webPath), out=resolve(outPath), old=read(seedFile,"utf8"),key="windstars.save.2";
const origin="https://appassets.androidplatform.net";
const hash=b=>createHash("sha256").update(b).digest("hex");
const inv=readdirSync(web,{recursive:true}).sort().flatMap(name=>{const f=join(web,name),st=statSync(f);return st.isFile()?[{name,bytes:st.size,sha256:hash(read(f))}]:[];});
const want=JSON.parse(read(web+".receipt.json")).result;assert.equal(hash(JSON.stringify(inv)),want.sha256);
const result={status:"HOLD",asset:want,events:[],outside:[],seedSHA256:hash(read(seedFile)),android:"NOT RUN"};
const done=()=>write(out+".json",JSON.stringify(result,null,2)+"\n");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN??"/tmp/chromium",headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-background-timer-throttling","--disable-renderer-backgrounding"]});
try{
 const cx=await browser.newContext({viewport:{width:850,height:470},deviceScaleFactor:.58,isMobile:true,hasTouch:true,serviceWorkers:"block"});
 await cx.addInitScript(({origin,key,old})=>{
  if(location.origin!==origin)return;
  if(!sessionStorage.getItem("diagnostic-smoke-start")){sessionStorage.setItem("diagnostic-smoke-start","1");localStorage.setItem(key,old);}
  window.tideDiagnosticInputs=[];
  document.addEventListener("pointerdown",e=>window.tideDiagnosticInputs.push({name:e.target.id,trusted:e.isTrusted}),true);
 },{origin,key,old});
 const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".wasm":"application/wasm",".png":"image/png",".gltf":"model/gltf+json"};
 await cx.route("**/*",r=>{
   const u=new URL(r.request().url()),f=join(web,decodeURIComponent(u.pathname));
   if(u.origin!==origin){result.outside.push(u.origin);return r.abort();}
   if(!f.startsWith(web+"/"))return r.abort();
   try{return r.fulfill({status:200,body:read(f),contentType:mime[extname(f)]??"application/octet-stream"});}catch{return r.fulfill({status:404});}
 });
 const page=await cx.newPage(),cdp=await cx.newCDPSession(page),faults=[];
 page.on("pageerror",e=>faults.push(String(e)));
 await page.goto(origin+"/index.html",{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:240000});
 const boot=await page.evaluate(()=>({ready:document.body.dataset.ready,load:document.querySelector("#loading")?.textContent}));assert.equal(boot.ready,"1",JSON.stringify(boot));
 const hud=page.locator("#tide-perf-start"), report=page.locator("#tide-perf-report");
 const waitText=s=>page.waitForFunction(t=>document.querySelector("#tide-perf-report")?.textContent?.includes(t),s,{timeout:35000});
 await page.locator("#map").tap();
 await page.waitForFunction(()=>document.querySelector("#toast")?.textContent?.includes("游戏内传送与全图探索已关闭"),null,{timeout:30000});
 assert.equal(await page.locator("dialog[open]").count(),0);
 await hud.tap();await waitText("请先登上潮汐矿车");
 result.events.push("actual map touch rejected fast travel; actual diagnostic tap refused walking state");done();
 await page.locator('#m02-rail-controls [data-m02="board"]').tap({timeout:50000});
 await page.waitForFunction(()=>document.querySelector("#world").dataset.m02RidePhase==="ride",null,{timeout:40000});
 const state=()=>page.locator("#world").evaluate(e=>({speed:Number(e.dataset.m02Speed),s:Number(e.dataset.m02RailS),phase:e.dataset.m02RidePhase,actor:e.dataset.m02Player,cart:e.dataset.m02Cart}));
 const pose=await state();assert.equal(pose.speed,0);
 await hud.tap();await waitText("正在采样");
 const box=await page.locator("#world").boundingBox(),x=Math.floor(box.width*.68),y=Math.floor(box.height*.4);
 assert(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==="world",[x,y]));
 const touch=(type,px)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x:px,y,id:1}]});
 await touch("touchStart",x);
 for(let i=1;i<=8;i++)await touch("touchMove",x-i*8);
 await touch("touchEnd",x);
 await waitText("潮汐停座诊断");
 result.report=await report.textContent();
 result.poseBefore=pose;result.poseAfter=await state();assert.deepEqual(result.poseAfter,pose);
 const n=Number(result.report.match(/(\d+) 帧/)?.[1]);assert(n>=2&&n<=720);
 for(const name of ["屏幕帧间隔 rAF","模拟总计","Rapier 步进合计","渲染调用返回（非 GPU）","固定步/帧"])assert(result.report.includes(name));
 if(n<20)assert(result.report.includes("样本较少"));
 const boxReport=await report.boundingBox();
 assert(boxReport.x>=0&&boxReport.x+boxReport.width<=850&&boxReport.y>=0&&boxReport.y+boxReport.height<=470);
 await page.waitForTimeout(1300);assert.equal(await report.textContent(),result.report);
 assert.equal(await page.evaluate(key=>localStorage.getItem(key),key),old);
 result.input=await page.evaluate(()=>window.tideDiagnosticInputs);
 assert(result.input.some(e=>e.name==="world"&&e.trusted));
 assert(result.input.some(e=>e.name==="tide-perf-start"&&e.trusted));
 assert.deepEqual(faults,[]);assert.deepEqual(result.outside,[]);
 result.browser=browser.version();result.status="PASS_REAL_TIDE_HUD_TOUCH_SNAPSHOT";done();
 try{const bytes=await page.screenshot({path:out+".png",timeout:40000});result.pngSHA256=hash(bytes);}catch(e){result.optionalScreenshot=String(e);}
}catch(e){result.error=String(e.stack??e);throw e;}finally{done();await browser.close();}
