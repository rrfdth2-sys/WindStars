// Exact historical source rebuilt locally -> exact V0.4.0 Web payload.
// Models only browser/WebView data semantics; no phone, Android installation or real user data.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";
import { chromium } from "playwright";
const [oldRoot, newRoot, updates] = process.argv.slice(2).map(s => resolve(s));
assert(oldRoot && newRoot && updates, "node tests/r01-migration.mjs BUILT-B7-DIST FROZEN-B11-WEB B7-UPDATES");
const sha = b => createHash("sha256").update(b).digest("hex");
const frozenTree = "fb429968a29322ba70d9c5e0fa1144c74a7b24c04382357e88cf90e01ca75dfc";
const oldCache = "adef9786e08c7b7f", newCache = "43144c45818af3b1";
function release(root, cache) {
  const files = new Map(readdirSync(root, { recursive: true }).sort()
    .filter(n => statSync(join(root, n)).isFile())
    .map(n => [n.replaceAll("\\","/"), readFileSync(join(root,n))]));
  assert(files.get("sw.js").includes(cache));
  const entry = /src=["']\.\/(assets\/index-[^"']+\.js)["']/.exec(files.get("index.html").toString())[1];
  return { files, entry, cache };
}
const older = release(oldRoot, oldCache), newer = release(newRoot, newCache);
assert.equal(sha(older.files.get(older.entry)), "8b867b2d21362228e6649875b81cfee25aafef57bcbf9df6c158748fa85a0ccd");
assert.equal(sha(JSON.stringify(Object.fromEntries([...newer.files].map(([k,b])=>[k,sha(b)])))), frozenTree);
assert.equal(newer.files.size,21);
const packs = [
  {id:"windstars.cloudridge-inn",ver:"0.3.1",sha:"b82eaa36df4ca952dd1ef5601a861e5b74c7e4f687f0c266ea02cf97d3703f64"},
  {id:"windstars.cloud-harbor",ver:"0.3.2",sha:"c48025988c986c90e5a9e248050abcbb7347a2f0a51b389a1b2e0a8e55fbca40"},
].map(p=>{
  const name=p.id+"-"+p.ver+".wind.json", file=readFileSync(join(updates,name));
  assert.equal(sha(file),p.sha,name);
  return {...p,name,file};
});
console.log("PASS pinned reconstructed B7 and exact B11 tree with two SHA-pinned historical extensions");
let current = older;
const route="/windstars/", mime={
  ".html":"text/html;charset=utf-8", ".js":"text/javascript;charset=utf-8", ".css":"text/css;charset=utf-8",
  ".json":"application/json", ".wasm":"application/wasm", ".txt":"text/plain;charset=utf-8",
  ".glb":"model/gltf-binary", ".ktx2":"image/ktx2",
};
const host=createServer((req,res)=>{
  const url=new URL(req.url,"http://127.0.0.1").pathname;
  if(url==="/observer.html")return res.writeHead(200,{"Content-Type":"text/html","Cache-Control":"no-store"}).end("<!doctype html><title>Isolated test observer</title>");
  if(!url.startsWith(route))return res.writeHead(404).end();
  const path=url.slice(route.length)||"index.html";
  const data=current.files.get(path);
  if(!data)return res.writeHead(404).end();
  res.writeHead(200,{"Content-Type":mime[extname(path)]||"application/octet-stream","Content-Length":data.length,"Cache-Control":"no-store"}).end(data);
});
await new Promise(ready=>host.listen(0,"127.0.0.1",ready));
const origin="http://127.0.0.1:"+host.address().port, scope=origin+route;
const cacheName=cache=>"windstars:"+scope+":"+cache;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(check,label) {
  const end=Date.now()+180000;
  while(Date.now()<end) { if(await check())return; await sleep(120); }
  throw Error(label);
}
const errors=[];
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM||"/usr/bin/chromium",
  args:[...(process.env.WS_BROWSER_SANDBOX?[]:["--no-sandbox"]),"--use-angle=swiftshader","--enable-unsafe-swiftshader"],
});
async function context() {
  const c=await browser.newContext({viewport:{width:720,height:420},isMobile:true,hasTouch:true,deviceScaleFactor:1,acceptDownloads:true});
  c.on("page",p=>{p.setDefaultTimeout(180000);p.on("pageerror",err=>errors.push(err.message));});
  return c;
}
async function ready(p, release) {
  await p.waitForFunction(()=>document.body.dataset.ready==="1" && !!navigator.serviceWorker.controller);
  assert(await p.evaluate(()=>!document.querySelector("#world").getContext("webgl2").isContextLost() && !window.debug));
  assert.equal(await p.evaluate(()=>new URL(document.querySelector("script[type=module][src]").src).pathname),route+release.entry);
  assert((await p.evaluate(()=>caches.keys())).includes(cacheName(release.cache)));
}
async function menu(p) {
  if(!(await p.locator("#content").isVisible())) await p.tap("#settings");
  if(!(await p.locator("#content").evaluate(e=>e.open))) await p.tap("#content summary");
}
async function apply(p,r) {
  await Promise.all([p.waitForEvent("load"), p.tap("[data-action=confirm]")]); await ready(p,r);
}
async function install(p,r,pack) {
  await menu(p);
  await p.setInputFiles("#packFile",{name:pack.name,mimeType:"application/json",buffer:pack.file});
  await apply(p,r);
  await menu(p);
  assert.match(await p.locator('[data-pack="'+pack.id+'"]').innerText(),new RegExp(pack.ver.replaceAll(".","\\.")));
}
async function loadSave(p,r,name,bytes) {
  await menu(p); await p.setInputFiles("#saveFile",{name,mimeType:"application/json",buffer:Buffer.from(bytes)});
  await apply(p,r);
}
async function saveExport(p,id="#exportSave") {
  await menu(p);
  const [d]=await Promise.all([p.waitForEvent("download"),p.tap(id)]);
  const file=readFileSync(await d.path());
  const envelope=JSON.parse(file);
  assert.equal(envelope.kind,"windstars-save");
  assert.equal(envelope.sha256,sha(envelope.payload));
  await p.tap("#close");
  return {file,save:JSON.parse(envelope.payload)};
}
async function snapshot(p) {
  return p.evaluate(async()=>{
    const db=await new Promise((yes,no)=>{
      const q=indexedDB.open("windstars.content.1",1);
      q.onsuccess=()=>yes(q.result);q.onerror=()=>no(q.error);
      q.onupgradeneeded=()=>no(Error("Content storage not present"));
    });
    const req=q=>new Promise((yes,no)=>{q.onsuccess=()=>yes(q.result);q.onerror=()=>no(q.error)});
    try {
      const tx=db.transaction(["meta","objects"],"readonly"), object=tx.objectStore("objects");
      const [head,keys,rows]=await Promise.all([req(tx.objectStore("meta").get("head")),req(object.getAllKeys()),req(object.getAll())]);
      const hashes=await Promise.all(rows.map(async (row,i)=>[keys[i],Array.from(new Uint8Array(
        await crypto.subtle.digest("SHA-256",new TextEncoder().encode(row))),x=>x.toString(16).padStart(2,"0")).join("")]));
      const raw=localStorage.getItem("windstars.save.2"); assertRaw(raw);
      function assertRaw(value) { if(!value) throw Error("Missing game save slot"); }
      return {save:JSON.parse(raw), head, hashes, backup:localStorage.getItem("windstars.backup.import")};
    } finally { db.close(); }
  });
}
function compare(a,b) {
  for(const key of ["worldId","saveSchemaVersion","prefs","enabled","stars","unlocked","items","quests","visits"])
    assert.deepEqual(b[key],a[key],key);
  assert.equal(b.position.region,a.position.region); assert.equal(b.position.layer,a.position.layer);
  assert(Math.hypot(...b.position.xyz.map((x,i)=>x-a.position.xyz[i]))<.8,JSON.stringify({before:a.position,after:b.position}));
}
try {
  const c=await context(), old=await c.newPage(); await old.goto(scope); await ready(old,older);
  await loadSave(old,older,"legacy-fixture.json",JSON.stringify({open:[0,1,3],found:[2,7]}));
  for(const pack of packs) await install(old,older,pack);
  await old.locator('[data-pack="windstars.cloud-harbor"] [data-action="travel"]').last().tap();
  await menu(old);
  await old.selectOption("#quality",{index:0});
  await old.locator("#adaptive").uncheck();
  await old.locator("#shake").uncheck();
  await old.locator("#volume").evaluate(el=>{el.value="0.27";el.dispatchEvent(new Event("input",{bubbles:true}));});
  await old.tap("#close");
  await old.waitForFunction(()=>JSON.parse(localStorage.getItem("windstars.save.2")||"null")?.prefs.volume===0.27);
  const legacy=await saveExport(old), before=await snapshot(old);
  assert(legacy.save.position.region.includes("cloud-harbor"));
  assert.equal(legacy.save.stars.length,2);
  assert.equal(legacy.save.unlocked.length,3);
  assert(legacy.save.visits.length>0);
  assert.equal(legacy.save.prefs.volume,.27);
  assert.equal(legacy.save.prefs.adaptive,false);
  assert.deepEqual([...legacy.save.enabled].sort(),packs.map(p=>p.id+"@"+p.ver).sort());
  compare(legacy.save,before.save);
  console.log("PASS B7 real UI: imported synthetic legacy progress, installed both exact extensions, visited a terrace, verified old export with non-default settings");

  const observer=await c.newPage(); await observer.goto(origin+"/observer.html");
  current=newer; await old.evaluate(async()=>{const reg=await navigator.serviceWorker.getRegistration();await reg.update();});
  await until(()=>observer.evaluate(async ({scope,cache})=>{
    const r=await navigator.serviceWorker.getRegistration(scope);
    return r?.waiting?.state==="installed"&&(await caches.keys()).includes(cache);
  },{scope,cache:cacheName(newer.cache)}),"new worker did not genuinely wait");
  await old.close();
  await until(()=>observer.evaluate(async ({scope,oldName,newName})=>{
    const r=await navigator.serviceWorker.getRegistration(scope), all=await caches.keys();
    return r?.active?.state==="activated"&&!r.waiting&&all.includes(newName)&&!all.includes(oldName);
  },{scope,oldName:cacheName(older.cache),newName:cacheName(newer.cache)}),"new shell did not activate");
  await c.setOffline(true);
  const upgraded=await c.newPage();await upgraded.goto(scope);await ready(upgraded,newer);
  const now=await snapshot(upgraded);
  compare(legacy.save,now.save);
  assert.deepEqual(now.hashes,before.hashes);
  assert.deepEqual(now.head,before.head);
  assert.equal(now.backup,before.backup);
  console.log("PASS same-origin release-like upgrade: cold offline B11 retains object SHA, history, exploration, settings, and pack position");
  await c.close();

  const isolated=await context(), dest=await isolated.newPage();
  await dest.goto(scope);await ready(dest,newer);
  const blank=await snapshot(dest);
  assert.deepEqual(blank.save.enabled,[]);
  assert.equal(blank.save.prefs.volume,.42);
  for(const pack of packs)await install(dest,newer,pack);
  const beforeImport=await snapshot(dest);
  await isolated.setOffline(true);
  await loadSave(dest,newer,"old-real-export.json",legacy.file);
  const restored=await snapshot(dest);
  compare(legacy.save,restored.save);
  assert.deepEqual(restored.hashes,beforeImport.hashes);
  assert.equal(JSON.parse(restored.backup).prefs.volume,.42);
  assert.equal(JSON.parse(restored.backup).stars.length,0);
  await menu(dest);
  assert.equal(await dest.locator("#volume").inputValue(),"0.27");
  assert.equal(await dest.locator("#adaptive").isChecked(),false);
  assert.equal(await dest.locator("#shake").isChecked(),false);
  assert.equal(await dest.locator("#quality").evaluate(el=>el.selectedIndex),0);
  const backup=await saveExport(dest,"#exportPrevious");
  assert.equal(backup.save.prefs.volume,.42);
  assert.equal(backup.save.stars.length,0);
  console.log("PASS manual transfer into a fresh isolated profile: extensions first, save/position/exploration/settings restored offline, recipient backup downloadable");

  const bad=JSON.parse(legacy.file);
  bad.payload=bad.payload.replace('"volume":0.27','"volume":0.28');
  await menu(dest);
  await dest.setInputFiles("#saveFile",{name:"bad-digest.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(bad))});
  await dest.waitForFunction(()=>document.querySelector("#packStatus")?.textContent.includes("存档校验失败"));
  assert.equal(await dest.locator("[data-action=confirm]").count(),0);
  const remaining=await snapshot(dest);
  compare(restored.save,remaining.save);
  assert.deepEqual(restored.hashes,remaining.hashes);
  await dest.reload(); await ready(dest,newer);
  compare(restored.save,(await snapshot(dest)).save);
  assert.deepEqual(errors,[]);
  console.log("PASS tampered export rejected without save/packs changes; cold reload still intact");
}finally{
  await browser.close();await new Promise(yes=>host.close(yes));
}

