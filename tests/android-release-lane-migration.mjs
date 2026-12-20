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
let reached=new Set(),problems=[];
const types={
 html:"text/html",js:"application/javascript",json:"application/json",css:"text/css",
 wasm:"application/wasm",glb:"model/gltf-binary",ktx2:"image/ktx2"
};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium",
 args:[...(process.env.WS_BROWSER_SANDBOX?[]:["--no-sandbox"]),"--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
async function isolated(release){
 const c=await browser.newContext({serviceWorkers:"block", isMobile:true,hasTouch:true,
   viewport:{width:840,height:440},deviceScaleFactor:1});
 await c.route("**/*",async route=>{
   const u=new URL(route.request().url());
   if(!["appassets.androidplatform.net","windstars-r01-web.test"].includes(u.hostname))return route.abort();
   const name=u.pathname.slice(1);
   if(name==="__r01_fixture__")return route.fulfill({status:200,contentType:"text/html",body:"<!doctype html><title>Isolated save fixture</title>"});
   const b=release.all.get(name);if(!b)return route.fulfill({status:404,body:"Missing"});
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
async function apply(p) {
 await Promise.all([p.waitForEvent("load"),p.tap('[data-action="confirm"]')]);await ready(p);
}
async function install(p){
 await menu(p);await p.setInputFiles("#packFile",{name:pack,mimeType:"application/json",buffer:packBytes});
 await apply(p);await menu(p);
 assert.equal(await p.locator('[data-pack="windstars.cloud-harbor"]').count(),1);
 await p.tap("#close");
}
try {
 const c=await isolated(older),p=await c.newPage();
 // Archived project QA fixture, not a player. Staging in a separate blank
 // test document uses exact B12 native asset origin, before ever loading game.
 const example=JSON.parse(readFileSync("tests/fixtures/v040/Build10-aurora.json","utf8"));
 assert.equal(digest(example.payload),example.sha256);
 const save=JSON.parse(example.payload);
 Object.assign(save,{
  enabled:[],
  position:{region:"windstars.base.selenite",layer:"L-1",xyz:[.096,.012,-1.022],yaw:0},
  prefs:{...save.prefs,quality:0,volume:.27,adaptive:false,shake:false},
  clock:{...save.clock,flow:false,hour:10.5,mode:0,snow:0,wet:0},
  visits:[...new Set([...save.visits,"windstars.base.selenite","windstars.base.strata.crystal"])]
 });
 await p.goto(android.replace("index.html","__r01_fixture__"));
 await p.evaluate(({slot,save})=>localStorage.setItem(slot,JSON.stringify(save)),{slot,save});
 await p.goto(android);await ready(p);
 assert.equal((await read(p)).position.region,save.position.region);
 await install(p);
 await p.evaluate(()=>{
   const link=new MessageChannel();
   window.migrationExport=new Promise(resolve=>{link.port1.onmessage=e=>resolve(e.data)});
   window.postMessage("windstars-export-v1",location.origin,[link.port2]);
 });
 await menu(p);await p.tap("#exportSave");
 const message=await p.evaluate(()=>Promise.race([window.migrationExport,new Promise((_,reject)=>setTimeout(()=>reject(Error("No native-channel export")),20000))]));
 assert(message.startsWith("save:"));
 const emitted=Buffer.from(message.slice(5),"base64"),envelope=JSON.parse(emitted);
 assert.equal(envelope.kind,"windstars-save");assert.equal(digest(envelope.payload),envelope.sha256);
 const transfer=JSON.parse(envelope.payload),pstore=await contents(p);
 assert.deepEqual(transfer.enabled,["windstars.cloud-harbor@0.3.2"]);
 assert.equal(transfer.position.layer,"L-1"); assert.equal(transfer.prefs.volume,.27);
 assert.deepEqual(pstore.hashes,[digest(packBytes)]);
 console.log("PASS exact B12 runtime exported a checksum-protected save through real Settings button and Android-compatible MessagePort; synthetic data only");
 await p.goto(android.replace("index.html","__r01_fixture__"));
 const keep=await p.evaluate(s=>localStorage.getItem(s),slot);
 const fresh=await isolated(next), q=await fresh.newPage();
 await q.goto(android);await ready(q);
 const blank=await read(q);
 assert.deepEqual(blank.enabled,[]);
 assert.equal(blank.position.layer,"L0");assert.equal(blank.prefs.volume,.42);
 console.log("PASS different app sandbox starts clean at normal S6-B Android entry; no B12 storage sharing");
 await install(q);
 await menu(q);
 await q.setInputFiles("#saveFile",{name:"synthetic-b12-export.json",mimeType:"application/json",buffer:emitted});
 await apply(q);
 const result=await read(q);const delta=compare(transfer,result);
 assert.deepEqual((await contents(q)).hashes,pstore.hashes);
 assert(!(await q.evaluate(s=>sessionStorage.getItem(s),slot)));
 assert(decor.every(k=>reached.has(k)));
 assert.equal(q.url(),android);
 console.log("PASS import B12 Settings export into fresh app after installing same archive: position delta",delta,"m; exploration, settings and extension all match");
 const previous=await q.evaluate(()=>JSON.parse(localStorage.getItem("windstars.backup.import")));
 assert.equal(previous.prefs.volume,.42);
 assert.equal(await p.evaluate(s=>localStorage.getItem(s),slot),keep);
 await q.reload();await ready(q);compare(result,await read(q));await q.screenshot({path:join(shots,"B14-imported-selenite.png")});
 assert.deepEqual(problems,[]);
 console.log("PASS new-game prior backup, untouched original app data, persistent import after cold reload");
 console.log("Browser/WebGL2 native-origin/MessagePort emulation only. Not Android package installation or real devices.");
}finally{await browser.close()}
