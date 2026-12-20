import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write,readdirSync,statSync} from 'node:fs';
import {join,resolve,extname} from 'node:path';
import {chromium} from 'playwright';
const mode=process.argv[2],web=resolve("private/"+mode+"-final"),seed=read("../perf-preview/evidence/"+mode+"-seed.json","utf8");
const hash=b=>createHash("sha256").update(b).digest("hex");
const inv=readdirSync(web,{recursive:true}).sort().flatMap(n=>{const p=join(web,n),s=statSync(p);return s.isFile()?[{name:n,bytes:s.size,sha256:hash(read(p))}]:[]});
const pin=JSON.parse(read(web+".receipt.json")).result.sha256;
assert.equal(hash(JSON.stringify(inv)),pin);
const browser=await chromium.launch({executablePath:"/tmp/chromium",headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try {
const ctx=await browser.newContext({viewport:{width:850,height:470},deviceScaleFactor:.42,isMobile:true,hasTouch:true,serviceWorkers:"block"});
const origin="https://appassets.androidplatform.net";
await ctx.addInitScript(({origin,seed})=>{if(location.origin===origin&&!sessionStorage.getItem("scope-seeded")){localStorage.setItem("windstars.save.2",seed);sessionStorage.setItem("scope-seeded","1");}},{origin,seed});
let replaced=0;
await ctx.route("**/*",route=>{
 const u=new URL(route.request().url());
 if(u.origin!==origin)return route.abort();
 const f=join(web,decodeURIComponent(u.pathname));
 if(!f.startsWith(web+"/"))return route.abort();
 let body;try{body=read(f)}catch{return route.fulfill({status:404})}
 return route.fulfill({body,contentType:{".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".wasm":"application/wasm",".png":"image/png"}[extname(f)]??"application/octet-stream"});
});
const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page),records=[],errors=[];
page.on("pageerror",e=>errors.push(String(e)));
const out="private/final-route-"+mode+".json";
let result={status:"HOLD",mode,pin,records,errors};
const save=()=>write(out,JSON.stringify(result,null,2));
const wait=(f,arg,t=180000)=>page.waitForFunction(f,arg,{timeout:t});
const pack=()=>page.evaluate(()=>{const x=document.querySelector("#world").dataset;return {yard:JSON.parse(x.m02UnifiedYard??"null"),shaft:JSON.parse(x.m02TideShaft??"null"),lift:JSON.parse(x.m02LiftRide??"null"),ride:x.m02RidePhase,caps:JSON.parse(x.m02RecoveredForge??"null"),player:x.m02Player,tracker:x.m02RailS,controls:[...document.querySelectorAll("[data-m02],[data-yard]")].map(b=>[b.dataset.m02||b.dataset.yard,!b.disabled,b.offsetWidth>0])};});
const record=async(name)=>{records.push({name,data:await pack()});save();};
const ready=async()=>{await wait(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent.includes("加载失败"),null,240000);assert.equal(await page.locator("body").getAttribute("data-ready"),"1");};
const yardControl=name=>page.locator('#m02-unified-yard-controls [data-yard="'+name+'"]');
const shaftControl=name=>page.locator('#m02-rail-controls [data-m02="'+name+'"]');
const assertGuards=(x)=>{assert.equal(x.caps?.parts,2);assert.equal(x.caps?.metres,0);assert.equal(x.caps?.endBuffers,2);assert.equal(x.shaft.closedPort,"m02.ridge-link.run.end");if(x.yard){assert(x.yard.receiver.bufferEnabled&&x.yard.receiver.bufferSolid&&!x.yard.routeGrant);}};
try{
await page.goto(origin+"/index.html",{waitUntil:"domcontentloaded"});await ready();
await page.evaluate(()=>{window.__propTraceActive=true;window.__trusted=[];document.addEventListener("pointerdown",e=>window.__trusted.push({trusted:e.isTrusted,yard:e.target.closest("[data-yard]")?.dataset.yard,rail:e.target.closest("[data-m02]")?.dataset.m02}));});
assertGuards(await pack());await record("boot");
await page.locator("#map").tap({timeout:35000});
await wait(()=>document.querySelector("#toast").textContent.includes("游戏内传送与全图探索已关闭"),null,30000);
assert.equal(await page.locator("dialog[open]").count(),0);
await record("normal-map-denied");
if(mode==="shaft"){
 await shaftControl("board").tap({timeout:45000});
 await wait(()=>document.querySelector("#world").dataset.m02RidePhase==="ride",null,60000);
 await record("actual-shaft-board");
 // Actual permissive local rail UI remains available; the seated stop is not an implicit lift start.

 await shaftControl("exit").tap({timeout:45000});
 await wait(()=>document.querySelector("#world").dataset.m02RidePhase==="walk",null,60000);
 await record("actual-shaft-alight");
}else{
 const yard=()=>window.document.querySelector("#world").dataset.m02UnifiedYard;
 await yardControl("call").tap({timeout:45000});
 await wait(()=>{const q=JSON.parse(document.querySelector("#world").dataset.m02UnifiedYard);return q.mine?.moving&&q.v>0},null,90000);
 await record("actual-yard-summon-moving");
 await wait(()=>{const q=JSON.parse(document.querySelector("#world").dataset.m02UnifiedYard);return q.status==="rider-confirmation"&&q.v===0&&!q.mine.moving});
 await record("actual-yard-arrival");
 await yardControl("deploy").tap({timeout:45000});
 await wait(()=>{const q=JSON.parse(document.querySelector("#world").dataset.m02UnifiedYard);return q.dock?.open&&q.dock.bodyFixed&&q.dock.physicalPlate});
 const open=(await pack()).yard.dock,leg=open.sill.map((v,i)=>v-open.edge[i]);
 const l=Math.hypot(leg[0],leg[2]),dir=[leg[0]/l,leg[2]/l],b=await page.locator("#stick").boundingBox();
 const x=b.x+55+dir[0]*12,y=b.y+55+dir[1]*12;
 assert(await page.locator("#stick").evaluate((e,p)=>e.contains(document.elementFromPoint(p.x,p.y)),{x,y}));
 await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y,id:12}]});
 try{await wait(({dir,l,edge,sill})=>{const q=JSON.parse(document.querySelector("#world").dataset.m02UnifiedYard),p=q.dock.player;return q.dock.grounded&&(p[0]-edge[0])*dir[0]+(p[2]-edge[2])*dir[1]>l+.22&&Math.abs(p[1]-sill[1])<.08;},{dir,l,edge:open.edge,sill:open.sill},150000);}
 finally{await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});}
 await record("actual-yard-board-walking");
 await yardControl("sit").tap({timeout:45000});
 await wait(()=>{const q=JSON.parse(document.querySelector("#world").dataset.m02UnifiedYard);return q.dock.seat.phase==="seated"&&q.occupiedAvatar});
 await record("actual-yard-seat");
 await yardControl("stand").tap({timeout:45000});
 await wait(()=>{const q=JSON.parse(document.querySelector("#world").dataset.m02UnifiedYard);return q.dock.seat.phase==="walk"&&!q.occupiedAvatar&&q.dock.cabinFooting});
 await record("actual-yard-stand");
 // Return to the same real seat, then verify the ordinary in-browser reload.
 await yardControl("sit").tap({timeout:45000});
 await wait(()=>{const q=JSON.parse(document.querySelector("#world").dataset.m02UnifiedYard);return q.dock.seat.phase==="seated"&&q.occupiedAvatar});
 result.beforeKeys=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.includes("save")).map(k=>[k,localStorage.getItem(k)])));
 result.trusted=await page.evaluate(()=>window.__trusted);
 await page.reload({waitUntil:"domcontentloaded"});await ready();
 await wait(()=>{const q=JSON.parse(document.querySelector("#world").dataset.m02UnifiedYard);return q.grounded&&q.dock.grounded&&q.recovery?.landing?.dry});
 await record("actual-yard-seated-reload-dry");
 const after=await pack();
 assert.equal(after.yard.recovery.landing.support,"m02.ridge-tide.exchange.board");
 assert(!after.yard.occupiedAvatar&&!after.yard.dock.open);
 result.legacyUnchanged=await page.evaluate(()=>localStorage.getItem("windstars.save.2"))===seed;
 assert(result.legacyUnchanged);
 delete result.beforeKeys;
}
assertGuards(await pack());
assert.equal(await page.evaluate(()=>localStorage.getItem("windstars.save.2")),seed);
assert.deepEqual(errors,[]);
result.status="PASS_BOUNDED_READ_ONLY_ACTUAL_ROUTE";
}catch(e){result.error=String(e.stack??e);throw e;}finally{save();}
}finally{await browser.close()}
