// Real production Web assets at the pinned Android WebView origin. Browser-only:
// never touches installed apps, actual users' storage, or Android credentials.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
const [oldR,newR,packsPath,shots]=process.argv.slice(2);
assert(oldR&&newR&&packsPath&&shots);
const android="https://appassets.androidplatform.net/index.html", slot="windstars.save.2";
const pack="windstars.cloud-harbor-0.3.2.wind.json";
const cave="windstars-underground-review";
const digest=b=>createHash("sha256").update(b).digest("hex");
const packBytes=readFileSync(join(packsPath,pack));
assert.equal(digest(packBytes),"c48025988c986c90e5a9e248050abcbb7347a2f0a51b389a1b2e0a8e55fbca40");
function release(d){
 const manifest=JSON.parse(readFileSync(join(d,"delivery.json")));
 const all=new Map(Object.entries(manifest.compiled.tree).map(([p,h])=>{
  const file=readFileSync(join(d,"web",p));assert.equal(digest(file),h,p);return [p,file];
 }));
 return {all,manifest};
}
const older=release(oldR),next=release(newR);
assert.equal(older.all.size,21);
assert.equal(digest(JSON.stringify(older.manifest.compiled.tree)),"fb429968a29322ba70d9c5e0fa1144c74a7b24c04382357e88cf90e01ca75dfc");
assert.equal(next.all.size,24);
assert(next.manifest.tests.some(x=>x.id===cave));
const decor=Object.keys(next.manifest.compiled.approvedDecor).sort();assert.equal(decor.length,3);
let current=older,reached=new Set(),problems=[];
const types={
 html:"text/html",js:"application/javascript",json:"application/json",css:"text/css",
 wasm:"application/wasm",glb:"model/gltf-binary",ktx2:"image/ktx2"
};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium",
 args:[...(process.env.WS_BROWSER_SANDBOX?[]:["--no-sandbox"]),"--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
async function isolated(){
 const c=await browser.newContext({serviceWorkers:"block", isMobile:true,hasTouch:true,
   viewport:{width:840,height:440},deviceScaleFactor:1});
 await c.route("**/*",async route=>{
   const u=new URL(route.request().url());
   if(!["appassets.androidplatform.net","windstars-r01-web.test"].includes(u.hostname))return route.abort();
   const name=u.pathname.slice(1);
   if(name==="__r01_fixture__")return route.fulfill({status:200,contentType:"text/html",body:"<!doctype html><title>Isolated save fixture</title>"});
   const b=current.all.get(name);if(!b)return route.fulfill({status:404,body:"Missing"});
   reached.add(name);
   return route.fulfill({status:200,body:b,contentType:types[name.split(".").at(-1)]??"application/octet-stream",
    headers:{"Cache-Control":"no-store"}});
 });
 c.on("page",p=>{
  p.setDefaultTimeout(180000);
  p.on("pageerror",e=>problems.push(e.message));
  p.on("console",m=>{if(m.type()==="error")problems.push(m.text())});
 });
 return c;
}
const read= p=>p.evaluate(s=>JSON.parse(localStorage.getItem(s)),slot);
async function ready(p){
 await p.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent.includes("加载失败"));
 assert.equal(await p.evaluate(()=>document.body.dataset.ready),"1",await p.evaluate(()=>document.querySelector("#loading")?.textContent));
 assert(await p.evaluate(()=>!window.debug&&!document.querySelector("#world").getContext("webgl2").isContextLost()));
}
async function menu(p){
 if(!(await p.locator("#content").isVisible()))await p.tap("#settings");
 if(!(await p.locator("#content").evaluate(n=>n.open)))await p.tap("#content summary");
}
async function contents(p){
 return p.evaluate(async()=>{
  const db=await new Promise((yes,no)=>{
   const u=indexedDB.open("windstars.content.1",1);
   u.onupgradeneeded=()=>no(Error("Expected persistent content storage"));
   u.onsuccess=()=>yes(u.result);u.onerror=()=>no(u.error);
  });
  const get=r=>new Promise((yes,no)=>{r.onsuccess=()=>yes(r.result);r.onerror=()=>no(r.error)});
  try{
   const tx=db.transaction(["meta","objects"],"readonly");
   const [head,objects]=await Promise.all([get(tx.objectStore("meta").get("head")),get(tx.objectStore("objects").getAll())]);
   const hashes=await Promise.all(objects.map(async s=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,"0")).join("")));
   return {head,hashes};
  } finally {db.close()}
 });
}
function compare(before,after, nearby=true){
 for(const k of ["worldId","saveSchemaVersion","unlocked","stars","quests","visits","items","enabled","prefs"])
   assert.deepEqual(after[k],before[k],k);
 if(nearby){
   assert.equal(after.position.region,before.position.region);
   assert.equal(after.position.layer,before.position.layer);
   const d=Math.hypot(...after.position.xyz.map((v,i)=>v-before.position.xyz[i]));
   assert(d<.36,JSON.stringify({d,before:before.position,after:after.position}));
   return d;
 }
}
try {
 const c=await isolated(),p=await c.newPage();
 await p.goto(android);await ready(p);console.log("PASS exact B12 assets boot at native Android URL without fragment");
 await menu(p);
 await p.setInputFiles("#packFile",{name:pack,mimeType:"application/json",buffer:packBytes});
 await Promise.all([p.waitForEvent("load"),p.tap('[data-action="confirm"]')]);await ready(p);
 await menu(p);
 assert.equal(await p.locator('[data-pack="windstars.cloud-harbor"]').count(),1);
 await p.tap("#close");
 const base=await read(p);console.log("PASS B12 original local extension installed through normal menu");
 // Synthetic old data only. Selenite saves are offsets from (-144,-9.7,-90). Persisted inside the exact old production browser
 // context, then both old and new games load it with their real World.restore.
 const save={...base,
  position:{region:"windstars.base.selenite",layer:"L-1",xyz:[.096,.012,-1.022],yaw:0},
  prefs:{...base.prefs,quality:0,volume:.27,adaptive:false,shake:false},
  clock:{...base.clock,flow:false,hour:10.5,mode:0,snow:0,wet:0},
  enabled:["windstars.cloud-harbor@0.3.2"],
  visits:[...new Set([...base.visits,"windstars.base.selenite","windstars.base.strata.crystal"])]
 };
 // Navigate away before staging the synthetic fixture, so the departing
 // document cannot overwrite it in a pagehide hook.
 await p.goto(android.replace("index.html","__r01_fixture__"));
 await p.evaluate(({slot,save})=>{localStorage.setItem(slot,JSON.stringify(save));localStorage.setItem("windstars.backup.import",JSON.stringify(save));},{slot,save});
 await p.goto(android);await ready(p);
 const before=await read(p), oldPackages=await contents(p);
 assert.equal(oldPackages.hashes.length,1);assert.equal(oldPackages.hashes[0],digest(packBytes));
 compare(save,before);
 assert(before.position.layer==="L-1");
 const a=await p.screenshot({path:join(shots,"B12-selenite.png")});
 assert(!decor.some(k=>reached.has(k)));
 current=next;reached.clear();
 await p.reload();await ready(p);
 assert.equal(p.url(),android);
 const after=await read(p);
 const delta=compare(before,after);
 assert.deepEqual(await contents(p),oldPackages);
 assert(decor.every(k=>reached.has(k)),JSON.stringify([...reached]));
 assert(!(await p.evaluate(s=>sessionStorage.getItem(s),slot)));
 assert.deepEqual(await p.evaluate(()=>indexedDB.databases().then(d=>d.map(x=>x.name).sort())),["windstars.content.1"]);
 assert.equal(await p.evaluate(()=>localStorage.getItem("windstars.backup.import")),JSON.stringify(save));
 const b=await p.screenshot({path:join(shots,"B13-selenite.png")});
 assert.notEqual(digest(a),digest(b));
 console.log("PASS normal B13 Android entry renders approved S6-B objects, restores old underground position delta",delta,"m",after.position);
 console.log("PASS persistent B12 settings, exploration, trusted extension version/object SHA, backup and production store; no trial data");

 // Prove actual in-game interaction is written back to the same formal slot.
 await menu(p);
 assert.equal(await p.locator('[data-pack="windstars.cloud-harbor"]').count(),1);
 await p.locator("#volume").evaluate(el=>{el.value="0.32";el.dispatchEvent(new Event("input",{bubbles:true}));});
 await p.tap("#close");
 await p.waitForFunction(s=>JSON.parse(localStorage.getItem(s)||"null")?.prefs.volume===.32,slot);
 const written=await read(p);
 assert.equal(written.prefs.volume,.32);
 await p.reload();await ready(p);compare(written,await read(p));
 assert.deepEqual(await contents(p),oldPackages);
 assert.equal(await p.evaluate(s=>sessionStorage.getItem(s),slot),null);
 console.log("PASS B13 uses formal slot for settings edit and another cold reload, original extension and position retained");
 await c.close();
 assert.deepEqual(problems,[]);
 console.log("Chromium/WebGL2 with exact native origin shim, not Android installation, signer or on-device scope.");
}finally{await browser.close()}
