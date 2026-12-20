import assert from "node:assert/strict";
import {chromium} from "playwright";
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write,statSync,readdirSync} from "node:fs";
import {extname,resolve,join} from "node:path";
// Usage: node tests/m02-android-preview-scope.local.mjs yard|shaft WEB_ROOT ISOLATED_SYNTHETIC_SAVE OUTPUT_PREFIX
const [mode,webArg,saveArg,outArg]=process.argv.slice(2);
assert(["yard","shaft"].includes(mode)&&webArg&&saveArg&&outArg);
const [p,src,out]=[webArg,saveArg,outArg].map(x=>resolve(x));
const hash=x=>createHash("sha256").update(x).digest("hex");
const pin=JSON.parse(read(p+".receipt.json")).result;
const manifest=readdirSync(p,{recursive:true}).sort().flatMap(name=>{let f=join(p,name);return statSync(f).isFile()?[{name,bytes:statSync(f).size,sha256:hash(read(f))}]:[]});
assert.equal(hash(JSON.stringify(manifest)),pin.sha256);
const origin="https://appassets.androidplatform.net";
const R={status:"HOLD",mode,pin,syntheticSha256:hash(read(src)),checks:[],errors:[],android:"NOT RUN"};
const done=()=>write(out+".json",JSON.stringify(R,null,2)+"\n");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN??"/tmp/chromium",headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-background-timer-throttling","--disable-renderer-backgrounding"]});
try {
const c=await browser.newContext({viewport:{width:850,height:470},deviceScaleFactor:.42,isMobile:true,hasTouch:true,serviceWorkers:"block"});
const key="windstars.save.2",old=read(src,"utf8");
await c.addInitScript(({origin,key,old})=>{
 if(location.origin!==origin)return;
 if(!sessionStorage.getItem("preview-seeded")){localStorage.setItem(key,old);sessionStorage.setItem("preview-seeded","1");}
 window.previewObservations=[];
 document.addEventListener("pointerdown",e=>window.previewObservations.push({trusted:e.isTrusted,id:e.target.closest("button")?.id??null,rail:e.target.closest("button")?.dataset??null}),true);
},{origin,key,old});
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".wasm":"application/wasm",".png":"image/png",".gltf":"model/gltf+json"};
await c.route("**/*",async route=>{let u=new URL(route.request().url());if(u.origin!==origin){R.errors.push(u.origin);return route.abort();}
 const f=join(p,decodeURIComponent(u.pathname));if(!f.startsWith(p+"/"))return route.abort();
 try{await route.fulfill({status:200,body:read(f),contentType:mime[extname(f)]??"application/octet-stream"});}catch{await route.fulfill({status:404});}});
const page=await c.newPage();
page.on("pageerror",e=>R.errors.push(String(e)));
await page.goto(origin+"/index.html",{waitUntil:"domcontentloaded"});
await page.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:240000});
const boot=await page.evaluate(()=>({ready:document.body.dataset.ready,loading:document.querySelector("#loading")?.textContent}));assert.equal(boot.ready,"1",JSON.stringify(boot));
await page.locator("#map").tap({timeout:25000});
await page.waitForFunction(()=>document.querySelector("#toast").textContent.includes("游戏内传送与全图探索已关闭"),null,{timeout:25000});
assert.equal(await page.locator("dialog[open]").count(),0);
assert((await page.evaluate(()=>window.previewObservations)).some(x=>x.trusted&&x.id==="map"));
R.checks.push({kind:"trusted map touch denied before fast travel handler; no dialog or map loaded"});done();
if(mode==="yard"){
 const call=page.locator('[data-yard="call"]');
 await call.tap({timeout:40000});
 await page.waitForFunction(()=>{const q=JSON.parse(document.querySelector("#world").dataset.m02UnifiedYard??"{}");return q.mine?.moving&&q.v>0;},null,{timeout:45000});
 const q=await page.locator("#world").evaluate(e=>JSON.parse(e.dataset.m02UnifiedYard));
 assert(!q.routeGrant&&q.receiver.bufferEnabled);R.checks.push({kind:"trusted Call triggered original yard minecart motion",q});
}else{
 const target=page.locator('#m02-rail-controls [data-m02="board"]');
 await target.tap({timeout:35000});
 await page.waitForFunction(()=>{let q=JSON.parse(document.querySelector("#world").dataset.m02TideShaft??"{}");return document.querySelector("#world").dataset.m02RidePhase==="ride";},null,{timeout:35000});
 R.checks.push({kind:"trusted Board seats in the original Tide shaft minecart",q:await page.locator("#world").evaluate(e=>JSON.parse(e.dataset.m02TideShaft))});
 await page.locator('#m02-rail-controls [data-m02="exit"]').tap({timeout:30000});
 await page.waitForFunction(()=>document.querySelector("#world").dataset.m02RidePhase==="walk",null,{timeout:25000});
}
const startState=()=>page.locator("#world").evaluate(e=>({
 edge:JSON.parse(e.dataset.androidPreviewBoundary??"null"),
 pos:e.dataset.m02UnifiedYard?JSON.parse(e.dataset.m02UnifiedYard).dock?.player:e.dataset.m02Player?.split(",").map(Number)}));
const waitms=t=>new Promise(ok=>setTimeout(ok,t));
const evidence=[];
for(const dir of (mode==="yard"?["w","s","d","a","w","d"]:["d","s","w","a","d","s"])){
 const start=await startState();
 await page.keyboard.down("Shift");await page.keyboard.down(dir);
 let now;
 for(let i=0;i<15;i++){
   await waitms(800);
   now=await startState();
   if(now.edge?.frames>=8&&!start.edge)break;
   if(i>=5&&now.edge?.frames>=(start.edge?.frames??0)+8)break;
 }
 await page.keyboard.up(dir);await page.keyboard.up("Shift");
 evidence.push({dir,start,now});R.walkingAttempts=evidence;done();
 if(now.edge?.frames>=(start.edge?.frames??0)+8)break;
}
const last=evidence.at(-1)?.now?.edge;
assert(last&&last.frames>=8,JSON.stringify(evidence));
const limits=mode==="yard"?[[-78,-53],[27,35],[-226,-185]]:[[-102,-87],[-28,37],[-202,-156]];
assert(last.actor.every((v,i)=>v>=limits[i][0]-.001&&v<=limits[i][1]+.001));
assert(Math.hypot(last.actor[0]-last.capsule.x,last.actor[1]+.86-last.capsule.y,last.actor[2]-last.capsule.z)<.005);
R.checks.push({kind:"trusted actual walking input physically blocked with actor and Rapier capsule still inside",last});
assert.equal(await page.evaluate(key=>localStorage.getItem(key),key),old);
assert.deepEqual(R.errors,[]);
R.status="PASS_LIMITED_PRIVATE_CHROMIUM_ENTRY_SMOKE";R.browser=browser.version();done();
try{await page.screenshot({path:out+".png",timeout:12000});}catch(e){R.optionalScreenshot=String(e);}
}catch(e){R.error=String(e.stack??e);done();throw e;}finally{await browser.close();}
