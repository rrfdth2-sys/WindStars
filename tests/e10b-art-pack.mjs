import assert from "node:assert/strict";
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { execFileSync } from "node:child_process";
import { build, preview } from "vite";
import { chromium } from "playwright";
import { auditCore } from "../tools/e09-pack.mjs";
import { planApproved, approvedVite, fromStage } from "../tools/e10b-build.mjs";

const [src,cache,dest]=process.argv.slice(2);
assert(src&&cache&&dest,"provide exact verified district, adapted cache, new proof build dir");
const districts=JSON.parse(readFileSync(src)), plan=planApproved(districts);
assert.equal(plan.rows.length,1);assert.equal(plan.objects.length,3);
assert.equal(plan.releaseBytes,32791);
const allowed=(ext)=>plan.objects.filter(r=>r.path.endsWith(ext));
const refused=structuredClone(districts);
refused[0].features.find(f=>f.kind==="model").model="kaykit:dungeon:wall_broken";
assert.throws(()=>planApproved(refused),/Unapproved/);
assert.equal(planApproved([]).releaseBytes,0);
const moved=structuredClone(districts);
moved[0].features.find(f=>f.kind==="model").points[0][3]="L0";
assert.throws(()=>planApproved(moved),/not reviewed for this map layer/);
const artId=plan.rows[0].id;
assert.deepEqual(plan.areas[0].ids,[artId]);
const core=resolve(dest,"web"), plain=resolve(dest,"ordinary");
mkdirSync(dest,{recursive:true});
process.env.NODE_ENV="production";
const embedded={
 name:"e10b-verified-area-test",enforce:"pre",
 load(id) { if(id.replaceAll("\\","/").endsWith("/src/cartography/districts.json")) return JSON.stringify(districts); },
};
await build({mode:"production",logLevel:"error",build:{outDir:core},plugins:[approvedVite(plan),embedded]});
const declared=fromStage(plan,cache,core);
execFileSync(process.execPath,["tools/offline.mjs",core],{stdio:"inherit"});
const audit=auditCore(core,declared,[artId]);
assert.equal(Object.keys(declared).length,3);
assert.equal(audit.verifiedArt.length,8);
const payload=readdirSync(join(core,"e10b-assets","objects"));
assert.deepEqual(payload.sort(),plan.objects.map(f=>f.path).sort());
const wrong=resolve(dest,"wrong-cache");
mkdirSync(join(wrong,"objects"),{recursive:true});
for(const p of plan.objects) {
 const src=readFileSync(join(cache,"objects",p.path));
 if(p.path.endsWith(".gltf"))src[0]^=1;
 writeFileSync(join(wrong,"objects",p.path),src);
}
assert.throws(()=>fromStage(plan,wrong,resolve(dest,"refused-output")),/Changed approved/);
await build({mode:"production",logLevel:"error",build:{outDir:plain}});
execFileSync(process.execPath,["tools/offline.mjs",plain],{stdio:"inherit"});
const base=auditCore(plain);
assert.equal(base.verifiedArt.length,5);
console.log("PASS packed one declared model/three hashes; 5 baseline files in ordinary build, unlisted/modified/L0 references rejected");
assert(!readdirSync(plain,{recursive:true}).some(x=>/e10b-assets|studio|candidate/.test(x)));
const js=readdirSync(join(plain,"assets")).filter(p=>p.endsWith(".js")).map(p=>readFileSync(join(plain,"assets",p),"utf8")).join("");
assert(!js.includes(artId)&&!js.includes("KayKit_Dungeon_Pack")&&!js.includes("asset-cache"));
const host=await preview({build:{outDir:core},preview:{host:"127.0.0.1",port:0}});
let browser;
try {
 const baseURL="http://127.0.0.1:"+host.httpServer.address().port;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM??"/usr/bin/chromium",args:["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 const context=await browser.newContext({baseURL,viewport:{width:880,height:470},isMobile:true,hasTouch:true});
 let page=await context.newPage();
 const errors=[], requests=[];
 console.log("Testing exact local production proof at",baseURL);
 const track=()=>{
 page.on("console",m=>{if(m.type()==="error"||m.type()==="warning")console.log("browser:",m.text());});
 page.on("requestfailed",r=>console.log("request failed",new URL(r.url()).pathname,r.failure()?.errorText));
 page.on("pageerror",e=>errors.push(e.message));
 page.on("request",r=>{const u=new URL(r.url());if(u.pathname.startsWith("/e10b-assets/objects/"))requests.push(u.pathname.split("/").at(-1))});
 };track();
 const active=async()=>{
  console.log("Waiting for boot",page.url());
  await page.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent.includes("失败"),null,{timeout:120000});
  console.log("Boot status",await page.locator("#name").textContent(),await page.evaluate(()=>document.body.dataset.ready));
  assert(await page.evaluate(()=>document.body.dataset.ready==="1" && !window.debug&&!document.querySelector("#world").getContext("webgl2").isContextLost()));
 };
 await page.goto("/",{waitUntil:"commit",timeout:120000});await active();
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:45000});
 assert.match(await page.locator("#name").textContent(),/风语草原/);
 console.log("Base service worker active, request objects",requests.length);
 assert.deepEqual(requests,[],"shell must not preload approved art for a remotely located area");
 await page.close();
 page=await context.newPage();
 track();
 await page.goto("/#showcase="+districts[0].id,{waitUntil:"commit",timeout:120000});await active();
 assert.deepEqual(requests.sort(),plan.objects.map(r=>r.path).sort());
 await page.waitForFunction(async names=>{
    const cache=await caches.open((await caches.keys()).find(k=>k.startsWith("windstars:")));
    return (await Promise.all(names.map(p=>cache.match("./e10b-assets/objects/"+p)))).every(Boolean);
 },plan.objects.map(r=>r.path),{timeout:25000});
 console.log("All three assets present in scoped offline cache");
 await page.context().setOffline(true);
 await page.reload({waitUntil:"commit",timeout:120000});
 await active();
 assert.deepEqual(errors,[]);
 await page.screenshot({path:join(dest,"torch-release-web.png"),timeout:90000});
 console.log("PASS frozen production WebGL entry; ordinary at original spawn and 0 extra requests; at showcase exactly 3 approved blobs, reload offline");
} finally {await browser?.close();host.httpServer.closeAllConnections();await new Promise(res=>host.httpServer.close(res));}
const evidence={approvedScope:"isolated WEB proof; no APK, save or hosted release",approved:artId,encodedBytes:plan.releaseBytes,
  proofAudit:audit,emptyRuntimeAudit:base,checkedObjects:plan.objects,
  readback:"unknown/corrupt/unused/default isolation verified"};
writeFileSync(join(dest,"pack-proof.json"),JSON.stringify(evidence,null,2)+"\n");
console.log("RESULT",JSON.stringify(evidence));
