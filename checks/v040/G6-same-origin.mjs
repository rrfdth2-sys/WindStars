// Independent production same-origin migration test, no source changes or
// user profile. Both releases are immutable input trees. Fresh Chromium only.
// Usage: node same-origin.mjs <Build10 dist> <V0.4.0 dist> <Build10 save> [old updates]
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { readdir, readFile, stat } from "node:fs/promises";
import { once } from "node:events";
import { dirname, extname, join, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

const [older, newer, sample, oldUpdates] = process.argv.slice(2);
if (!older || !newer || !sample) throw Error("Pass exact Build10 and 0.4.0 dist dirs and a Build10 save export");
const $ = (p) => resolve(p);
const {chromium}=await import(pathToFileURL($(process.env.PLAYWRIGHT_MODULE || "../v040-audit-base/node_modules/playwright/index.mjs")).href);
const pkgFolder=$(oldUpdates || join(dirname($(older)), "updates"));
const apkPrefix="/windstars/";
const observePath="/_audit_observer.html"; // deliberately outside Worker scope
const sha=(x)=>createHash("sha256").update(x).digest("hex");
const moon="windstars.moon-spire-0.3.1.wind.json";
const aurora="windstars.aurora-garden-0.3.4.wind.json";
const archives=[
  {file:moon, hash:"f68d99946eb0218d9e17f253250c3087cfe0517569e11f0b20c0cb541878567d", active:"windstars.moon-spire@0.3.1"},
  {file:aurora, hash:"960f2ef56f922aa9aab29cd9d755a160e04378628a5473d4c29f6f1c29ba7114", active:"windstars.aurora-garden@0.3.4"}
];
const packs=new Map();
for(const {file,hash} of archives){
  const bytes=await readFile(join(pkgFolder,file));
  assert.equal(sha(bytes),hash,"Exact old archive "+file);
  packs.set(file,bytes);
}
const fixture=await readFile($(sample));
const sampleSave=JSON.parse(fixture);
assert.equal(sampleSave.kind,"windstars-save");
assert.equal(sha(sampleSave.payload),sampleSave.sha256);
const sampleState=JSON.parse(sampleSave.payload);
assert.equal(sampleState.position.region,"windstars.aurora-garden.dew");
assert.equal(sampleState.position.layer,"L+2");
assert(Math.abs(sampleState.position.xyz[0]-26)<.2);

async function inspect(root, expectedTree){
  const paths=(await readdir(root,{recursive:true})).sort();
  const tree={},h=createHash("sha256");
  const sw=await readFile(join(root,"sw.js"),"utf8");
  // The v2 worker salts the cache namespace when it changes how fragments
  // are handled. Validate the actual documented schemes, rather than assuming
  // the old content-only stamp is used by both releases.
  if(sw.includes('.split("#",1)[0]'))h.update("shell-v2-ignore-fragment");
  for(const p of paths) {
    if(!(await stat(join(root,p))).isFile())continue;
    const bytes=await readFile(join(root,p));
    tree[p.replaceAll("\\","/")]=sha(bytes);
    if(p!=="sw.js"){h.update(p);h.update(bytes);}
  }
  const known=h.digest("hex").slice(0,16),files=Object.keys(tree).length;
  assert(sw.includes(known),"worker cache digest does not identify this exact dist");
  if(expectedTree){
    assert.equal(sha(JSON.stringify(tree)),expectedTree,"whole delivered tree SHA256");
    const delivery=JSON.parse(await readFile(join(dirname(root),"delivery.json"),"utf8"));
    assert.equal(delivery.kind,"standalone-core-web");
    assert.equal(delivery.core,"0.4.0");
    assert.deepEqual(tree,delivery.compiled.tree,"each original delivery byte digest");
    console.log("PASS exact production delivery",files,"files",expectedTree,"SW",known);
  }
  const index=await readFile(join(root,"index.html"),"utf8");
  const entry=index.match(/src=["'](\.\/assets\/[^"']+\.js)["']/)?.[1];
  assert(entry,"compiled JS entry not found");
  return {root,files,known,entry:entry.slice(2),indexHash:sha(index)};
}
const old=await inspect($(older)),next=await inspect($(newer),process.env.EXPECTED_TREE);
assert.equal(old.known,"c48200137b082625","Unexpected Build 10 input");
assert.notEqual(old.known,next.known,"Release objects must differ");
assert.notEqual(old.entry,next.entry,"Release JS entry must differ");
let target=old;
const hit={old:0,next:0};
const mime={".html":"text/html;charset=utf-8",".js":"text/javascript;charset=utf-8",".css":"text/css;charset=utf-8",".json":"application/json",".png":"image/png",".ogg":"audio/ogg",".wasm":"application/wasm",".glb":"model/gltf-binary",".svg":"image/svg+xml"};
const host=createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,"http://127.0.0.1");
    if(url.pathname===observePath) {
      res.writeHead(200,{"Content-Type":mime[".html"],"Cache-Control":"no-store"});
      return res.end("<!doctype html><title>Migration observer outside worker scope</title>");
    }
    if(!url.pathname.startsWith(apkPrefix)) {
      res.writeHead(404);return res.end();
    }
    const release=target;
    const name=decodeURIComponent(url.pathname.slice(apkPrefix.length)) || "index.html";
    const path=resolve(release.root,name);
    if(!path.startsWith(release.root+sep) || !["HEAD","GET"].includes(req.method)) {
      res.writeHead(400);return res.end();
    }
    if(name==="sw.js")hit[release===old?"old":"next"]++;
    const data=await readFile(path);
    res.writeHead(200,{"Content-Type":mime[extname(path)]||"application/octet-stream","Cache-Control":"no-store"});
    res.end(req.method==="HEAD"?undefined:data);
  } catch {
    res.writeHead(404);res.end();
  }
});
host.listen(0,"127.0.0.1");await once(host,"listening");
const origin="http://127.0.0.1:"+host.address().port,scope=origin+apkPrefix;
const oldCache="windstars:"+scope+":"+old.known;
const nextCache="windstars:"+scope+":"+next.known;
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM||"/tmp/chromium",
  args:["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader"]
});
const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,serviceWorkers:"allow"});
const pageErrors=[];
async function page(){
  const p=await context.newPage();
  p.setDefaultTimeout(150000);
  p.on("pageerror",e=>pageErrors.push(e.message));
  return p;
}
async function awaited(p,fn,args,label){
  const until=Date.now()+150000;
  while(Date.now()<until){
    if(await p.evaluate(fn,args))return;
    await new Promise(done=>setTimeout(done,280));
  }
  throw Error("Timed out awaiting real "+label);
}
async function ready(p, release,cache){
  await p.waitForFunction(()=>document.body.dataset.ready==="1");
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await awaited(p,async ({cache,script})=>{
    const cachesAll=await caches.keys();
    const path=document.querySelector('script[type=module][src]')?.src || "";
    return cachesAll.includes(cache) && path.endsWith("/"+script);
  },{cache,script:release.entry},"compiled entry "+release.entry);
  assert(await p.evaluate(()=>!document.querySelector("#world").getContext("webgl2").isContextLost()));
}
async function menu(p) {
  if(!await p.locator("#content").isVisible())await p.tap("#settings");
  if(!await p.locator("#content").evaluate(d=>d.open))await p.tap("#content summary");
}
async function confirmAndLoad(p,revision,cache) {
  await p.waitForSelector("[data-action=confirm]");
  await Promise.all([p.waitForEvent("load"),p.tap("[data-action=confirm]")]);
  await ready(p,revision,cache);
}
async function get(p) {
  return p.evaluate(async()=>{
    const open=indexedDB.open("windstars.content.1",1);
    const db=await new Promise((yes,no)=>{
      open.onsuccess=()=>yes(open.result);open.onerror=()=>no(open.error);
      open.onupgradeneeded=()=>no(Error("Existing game DB expected"));
    });
    const req=(r)=>new Promise((yes,no)=>{
      r.onsuccess=()=>yes(r.result);r.onerror=()=>no(r.error);
    });
    try {
      const tx=db.transaction(["meta","objects"],"readonly");
      const o=tx.objectStore("objects");
      const [head,keys,bytes]=await Promise.all([
        req(tx.objectStore("meta").get("head")),req(o.getAllKeys()),req(o.getAll())
      ]);
      const digest=async raw=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(raw))),v=>v.toString(16).padStart(2,"0")).join("");
      const objects=await Promise.all(keys.map(async (key,i)=>[key,await digest(bytes[i]),new TextEncoder().encode(bytes[i]).length]));
      const play=JSON.parse(localStorage.getItem("windstars.save.2"));
      const prior=localStorage.getItem("windstars.backup.import");
      return {head,objects,play,prior,backupKeys:Object.keys(localStorage).filter(k=>k.startsWith("windstars.backup")).sort(),
        cacheNames:(await caches.keys()).sort(),app:document.querySelector('script[type=module][src]')?.src};
    } finally {db.close()}
  });
}
function sameProgress(a,b){
  assert.equal(a.worldId,b.worldId);
  assert.equal(a.saveSchemaVersion,b.saveSchemaVersion);
  for(const k of ["enabled","stars","unlocked","items","quests","visits"]){
    assert.deepEqual([...a[k]].sort(),[...b[k]].sort(),"progress "+k);
  }
}
function samePosition(a,b){
  assert.equal(a.region,b.region);assert.equal(a.layer,b.layer);
  assert(Math.hypot(a.xyz[0]-b.xyz[0],a.xyz[2]-b.xyz[2])<.12,JSON.stringify({a,b}));
  assert(Math.abs(a.xyz[1]-b.xyz[1])<.18,JSON.stringify({a,b}));
}
function sameState(from,to){
  assert.deepEqual(to.head,from.head,"unchanged active & rollback slots");
  assert.deepEqual(to.objects,from.objects,"identical content bytes and hashes");
  assert.deepEqual(to.backupKeys,from.backupKeys,"keep old backups");
  assert.equal(to.prior,from.prior,"immutable import backup");
  sameProgress(to.play,from.play);
  samePosition(to.play.position,from.play.position);
}
try{
  const replay=process.env.AUDIT_REPLAY==="1";
  if(replay){
    // Optional faster repetition after the old GUI proof. Populate the same
    // pristine sandbox schema as Build10 produced, then have exact OLD boot
    // and validate every object before exposing the candidate. This is not
    // needed for a first reproduction; omit AUDIT_REPLAY for actual imports.
    const seed=await page();await seed.goto(origin+observePath);
    await seed.evaluate(async ({payload,prev,slots})=>{
      if(localStorage.length)throw Error("Not a fresh test origin");
      const r=indexedDB.open("windstars.content.1",1);
      const db=await new Promise((yes,no)=>{
        r.onsuccess=()=>yes(r.result);r.onerror=()=>no(r.error);
        r.onupgradeneeded=()=>{for(const s of ["meta","objects","staging","photos"])r.result.createObjectStore(s)};
      });
      try{
        const tx=db.transaction(["meta","objects"],"readwrite");
        const active={};
        for(const info of slots){
          const {raw,hash,size}=info;
          const m=JSON.parse(raw)["manifest.json"];
          active[m.packId]=[{packId:m.packId,version:m.version,name:m.name,size,hash}];
          tx.objectStore("objects").put(raw,hash);
        }
        tx.objectStore("meta").put({generation:6,active},"head");
        await new Promise((yes,no)=>{tx.oncomplete=yes;tx.onerror=()=>no(tx.error);tx.onabort=()=>no(tx.error);});
        localStorage.setItem("windstars.save.2",payload);
        localStorage.setItem("windstars.backup.import",prev);
      }finally{db.close()}
    },{payload:sampleSave.payload,prev:JSON.stringify({...sampleState,position:null}),slots:archives.map(x=>{
      const b=packs.get(x.file);return {raw:b.toString("utf8"),hash:x.hash,size:b.length};
    })});
    await seed.close();
    console.log("Seeded exact schema-compatible old objects/save into an empty test profile; old GUI import separately tested");
  }
  const p=await page();await p.goto(scope,{waitUntil:"load"});
  await ready(p,old,oldCache);
  assert(hit.old>0);
  console.log("PASS exact Build10 shell boot + worker controller",old.known,old.entry);
  if(!replay){
  for(const {file} of archives) {
    await menu(p);
    await p.setInputFiles("#packFile",{name:file,mimeType:"application/json",buffer:packs.get(file)});
    await confirmAndLoad(p,old,oldCache);
  }
  console.log("PASS fixture installed pristine Moon/Aurora through the old game UI");
  await menu(p);
  await p.setInputFiles("#saveFile",{name:"WindStars-save.json",mimeType:"application/json",buffer:fixture});
  await confirmAndLoad(p,old,oldCache);
  }
  const a=await get(p);
  assert.deepEqual([...a.play.enabled].sort(),archives.map(k=>k.active).sort());
  for(const {hash} of archives)assert(a.objects.some(([keys,digest])=>keys===hash&&digest===hash));
  assert(a.prior,"normal SaveBook import backup present");
  sameProgress(a.play,sampleState);
  samePosition(a.play.position,sampleState.position);
  console.log("PASS exact Build10 mounted original packages + verified save; physical west bridge location",a.play.position, a.objects);
  await context.setOffline(true);
  await p.reload({waitUntil:"load"});await ready(p,old,oldCache);
  sameState(a,await get(p));
  console.log("PASS old worker genuinely controls cached exact Build10 and retains fixture while offline");
  await context.setOffline(false);
  const o=await page();await o.goto(origin+observePath);
  assert.equal(await o.evaluate(()=>navigator.serviceWorker.controller),null);
  target=next;
  await p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()});
  await awaited(o,async ({scope,nextCache})=>{
    const r=await navigator.serviceWorker.getRegistration(scope);
    return r?.waiting?.state==="installed" && (await caches.keys()).includes(nextCache);
  },{scope,nextCache},"new waiting service worker");
  assert(hit.next>0,"new worker is requested from candidate");
  const controlled=await get(p);sameState(a,controlled);
  assert(controlled.app.endsWith(old.entry));
  assert(controlled.cacheNames.includes(oldCache)&&controlled.cacheNames.includes(nextCache));
  console.log("PASS candidate Service Worker installed/waiting without replacing old active tab",old.known,next.known);
  await p.close();
  assert(p.isClosed(),"last old client actually closed");
  await awaited(o,async ({scope,oldCache,nextCache})=>{
    const r=await navigator.serviceWorker.getRegistration(scope), all=await caches.keys();
    return r?.active?.state==="activated"&&!r.waiting && all.includes(nextCache)&&!all.includes(oldCache);
  },{scope,oldCache,nextCache},"new active worker and removal of only old shell cache");
  console.log("PASS real activation after last old tab closure, old shell cache gone, storage stays in this same profile");
  await context.setOffline(true); // next boot cannot silently fetch network fallback
  const q=await page();await q.goto(scope,{waitUntil:"load"});await ready(q,next,nextCache);
  const upgraded=await get(q);sameState(a,upgraded);
  await menu(q);
  for(const {active} of archives)assert.equal(await q.locator('[data-pack="'+active.split("@")[0]+'"]').count(),1);
  await q.tap("#close");
  assert(upgraded.app.endsWith(next.entry));
  assert.deepEqual(upgraded.cacheNames,[nextCache]);
  console.log("PASS candidate activates naturally, cold starts offline, shows both packs and restores old position/rewards/backup",upgraded.play.position);
  await q.reload({waitUntil:"load"});await ready(q,next,nextCache);
  sameState(upgraded,await get(q));
  console.log("PASS candidate reload remains on exact release, preserving objects and old west bridge landing");
  assert.deepEqual(pageErrors,[]);
} finally {await browser.close();await new Promise(yes=>host.close(yes))}

