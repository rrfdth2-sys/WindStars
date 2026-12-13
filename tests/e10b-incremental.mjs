import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { chromium } from "playwright";
import { createServer as vite } from "vite";
import { startBridge } from "../tools/e10b-bridge.mjs";

const [, , oldNature,dest,rawResourceBits]=process.argv;
assert(oldNature,"give the locally owned pinned Nature archive");
assert(existsSync("public/basis/basis_transcoder.js")&&existsSync("public/basis/basis_transcoder.wasm"),
  "run npm run assets before testing the actual Studio V2 UI");
const folder=mkdtempSync(join(dest?resolve(dest):tmpdir(),"e10b-fixtures-"));
const a=join(folder,"cli"),b=join(folder,"studio");
const provenance={namespace:"kaykit",pack:"resource-bits",author:"Kay Lousberg",url:"https://kaylousberg.itch.io/resource-bits"};
const fixture=(which)=>which==="raw"?resolve(rawResourceBits):join(folder,which+".zip");
const python=process.env.PYTHON??"python3";
const hash=b=>createHash("sha256").update(b).digest("hex");
const fixtureBuild=(which,prev)=>execFileSync(python,["-B","tests/e10b-fixtures.py",
  resolve(oldNature),fixture(which),which,...(prev?[prev]:[])]);
const customPolicy={schema:"windstars.e10b.ingest-policy.1",maxTriangles:500,maxTextureEdge:2048,maxModelBytes:6000000};
function cli(which,expectedExit=0,policy){
 let value,exit=0;
 try{value=execFileSync(python,["-B","tools/e10b-incremental.py","import",fixture(which),a,...(which==="raw"?["--source-json",JSON.stringify(provenance)]:[]),
    ...(policy?["--profile","custom","--policy-json",JSON.stringify(policy)]:[])],
                        {encoding:"utf8",maxBuffer:1500000});}
 catch(e){value=e.stdout;exit=e.status;}
 assert.equal(exit,expectedExit, value);
 return JSON.parse(value);
}
const fields=r=>[r.healthyCommitted,r.unchangedReused,r.quarantined,r.active,r.runtimeNewApproved];
const status=(name,r)=>console.log(name,JSON.stringify({archive:r.archiveSha256,result:fields(r),state:r.stateSha256,ms:r.wallMs,
 changes:r.commits.map(x=>x.id),policy:r.policy.configSha256,checkedUnchangedObjects:r.verifiedUnchangedObjects,
 causes:r.commits.map(x=>x.cause),newDeps:r.newDependencyObjects,quarantine:r.quarantine.map(x=>x.key)}));
fixtureBuild("first");fixtureBuild("second");
const a1=cli("first");
assert.deepEqual(fields(a1),[2,0,0,2,0]);status("first CLI",a1);
const a2=cli("second",2);
assert.deepEqual(fields(a2),[3,1,1,5,0]);status("second CLI",a2);
assert.equal(a2.quarantine[0].key,"missing_buffer_fixture");
assert(a2.exactAliases.some(g=>g.includes("qtn:nature:Rock_reference_alias")&&g.includes("qtn:nature:Rock_Medium_1")));
assert(a2.geometryVariantGroups.some(g=>g.includes("qtn:nature:Rock_reference_alias")&&g.includes("qtn:nature:Rock_Medium_1")));
const repeat=cli("second",2);
assert.deepEqual(fields(repeat),[0,4,1,5,0]);assert.equal(repeat.stateSha256,a2.stateSha256);
assert.equal(repeat.newDependencyObjects,0);status("repeat CLI",repeat);
const stateBefore=JSON.parse(readFileSync(join(a,"state.json")));
fixtureBuild("changed",a);
const a3=cli("changed");
const expected=["qtn:nature:Rock_Medium_1","qtn:nature:Rock_Medium_3","qtn:nature:Rock_reference_alias"];
assert.deepEqual(fields(a3),[3,1,0,5,0]);assert.equal(a3.newDependencyObjects,1);
assert.deepEqual(a3.commits.map(x=>x.id).sort(),expected);
assert(a3.commits.every(r=>r.sourceDependencyChanges.length===1&&r.sourceDependencyChanges[0].uri==="Rocks_Diffuse.png"&&
  r.cause==="acknowledged-source-change"&&r.normalizedBytesChanged&&
  r.sourceDependencyChanges[0].before!==r.sourceDependencyChanges[0].after));
status("one valid shared dependency revision CLI",a3);
const stateAfter=JSON.parse(readFileSync(join(a,"state.json")));
for(const [id,current] of Object.entries(stateAfter.assets)){
 const old=stateBefore.assets[id];
 if(expected.includes(id)){
  assert.equal(current.current.geometrySha256,old.current.geometrySha256);
  assert.notEqual(current.current.normalizedSha256,old.current.normalizedSha256);
  assert.equal(current.history.length,1);
  assert.equal(current.history[0].normalizedSha256,old.current.normalizedSha256);
  assert(existsSync(join(a,old.current.normalizedPath)));
 }else assert.deepEqual(current,old);
}
const finalRepeat=cli("changed");
assert.deepEqual(fields(finalRepeat),[0,4,0,5,0]);assert.equal(finalRepeat.stateSha256,a3.stateSha256);
const noRevision=cli("second",2);
assert.equal(noRevision.healthyCommitted,0);
assert.equal(noRevision.quarantined,4);
assert.equal(noRevision.stateSha256,a3.stateSha256);
console.log("PASS CLI rejects unacknowledged stable-ID conflict without overwriting prior revision");
const raw1=rawResourceBits?cli("raw"):null;
const raw2=rawResourceBits?cli("raw"):null;
if(raw1){
 assert.deepEqual(fields(raw1),[76,0,0,81,0]);
 assert.deepEqual(fields(raw2),[0,76,0,81,0]);
 assert.equal(raw1.stateSha256,raw2.stateSha256);
 status("raw original Resource Bits CLI",raw1);
 status("raw original Resource Bits unchanged CLI",raw2);
}


const c1=cli("changed",2,customPolicy);
assert.deepEqual(fields(c1),[2,0,2,raw1?81:5,0]);
assert.equal(c1.newDependencyObjects,0);
assert(c1.commits.every(x=>x.cause==="processing-policy-change"&&!x.normalizedBytesChanged&&x.sourceDependencyChanges.length===0));
assert.deepEqual(c1.quarantine.map(x=>x.key).sort(),["Flower_3_Group","Rock_Medium_3"]);
assert.equal(c1.policy.profile,"custom");
const c2=cli("changed",2,customPolicy);
assert.deepEqual(fields(c2),[0,2,2,raw1?81:5,0]);
assert.equal(c2.stateSha256,c1.stateSha256);assert(!c2.stateWasUpdated);
status("bounded custom policy CLI, two assets rejected without replacing them",c1);
status("bounded custom policy unchanged CLI",c2);
const cliFinalState=JSON.parse(readFileSync(join(a,"state.json")));
for(const key of ["qtn:nature:Flower_3_Group","qtn:nature:Rock_Medium_3"]){
 assert.deepEqual(cliFinalState.assets[key],stateAfter.assets[key]);
}
const studio=await vite({logLevel:"error",server:{host:"127.0.0.1",port:0,hmr:false,watch:null}});
await studio.listen();
const origin="http://127.0.0.1:"+studio.httpServer.address().port;
const bridge=await startBridge(b,{origin,port:0});
let browser;
try{
 assert.equal((await fetch(bridge.host+"/status",{headers:{Origin:"http://127.0.0.1:8080"}})).status,403);
 assert.equal((await fetch(bridge.host+"/import",{method:"POST",headers:{
   Origin:origin,"Content-Type":"application/zip","X-WindStars-Token":"wrong",
 },body:Buffer.of(0)})).status,403);
 assert.equal((await fetch(bridge.host+"/state.json",{headers:{Origin:origin}})).status,404);
 browser=await chromium.launch({executablePath:process.env.CHROMIUM??"/usr/bin/chromium",
  args:["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 const page=await browser.newPage({viewport:{width:1310,height:880},acceptDownloads:true});
 page.setDefaultTimeout(120000);
 const errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 await page.goto(origin+"/studio.html?v2=1&e10bPort="+bridge.port);
 await page.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#status.err"));
 assert.equal(await page.evaluate(()=>document.body.dataset.ready),"1",await page.locator("#status").textContent());
 console.log("PASS actual Studio V2 assets initialized");
 await page.locator("#mode-assets").click();
 await page.getByText("导入候选素材包 · E10-B",{exact:true}).click();
 async function actual(which,expected){
  const selected=page.getByLabel("选择 E10-B 素材 ZIP");
  await selected.setInputFiles(fixture(which));
  const control=page.getByRole("button",{name:"校验并导入",exact:true});
  await control.click();
  await page.locator(".e10b-import[data-e10b-state=done]").waitFor();
  assert.equal(await page.locator(".e10b-import").getAttribute("data-e10b-sha"),expected.stateSha256);
  const [download]=await Promise.all([page.waitForEvent("download"),page.getByText("保存导入回执 JSON").click()]);
  const result=JSON.parse(readFileSync(await download.path(),"utf8"));
  assert.deepEqual(fields(result),fields(expected));
  assert.deepEqual(result.commits,expected.commits);
  assert.deepEqual(result.reused,expected.reused);
  assert.deepEqual(result.quarantine,expected.quarantine);
  assert.equal(result.archiveSha256,expected.archiveSha256);
  assert.deepEqual(result.policy,expected.policy);
  assert.equal(result.stateWasUpdated,expected.stateWasUpdated);
  assert.equal(result.verifiedUnchangedObjects,expected.verifiedUnchangedObjects);
  status(which+" Studio",result);
 }
 await actual("first",a1);
 await actual("second",a2);
 await page.screenshot({path:join(folder,"studio-second-pack.png"),fullPage:true});
 await actual("second",repeat);
 await actual("changed",a3);
 await actual("changed",finalRepeat);
 await page.screenshot({path:join(folder,"studio-incremental.png"),fullPage:true});
 if(raw1){
   await page.getByText("原始 CC0 ZIP 无清单？填写来源",{exact:true}).click();
   for(const [label,val] of [["来源前缀",provenance.namespace],["系列代号",provenance.pack],
      ["作者",provenance.author],["发布者 HTTPS 链接",provenance.url]])
     await page.getByRole("textbox",{name:label,exact:true}).fill(val);
   await actual("raw",raw1);
   await actual("raw",raw2);
   await page.screenshot({path:join(folder,"studio-vendor-pack.png"),fullPage:true});
 }
 if(raw1)await page.getByText("原始 CC0 ZIP 无清单？填写来源",{exact:true}).evaluate(s=>{
  for(const p of s.parentElement.querySelectorAll("input"))p.value="";
 });
 await page.getByLabel("素材技术预算").selectOption("custom");
 for(const [label,val] of [["单款三角面上限",customPolicy.maxTriangles],["单张贴图最大边长",customPolicy.maxTextureEdge],
    ["单款含依赖最大字节",customPolicy.maxModelBytes]])await page.getByLabel(label).fill(String(val));
 await actual("changed",c1); await actual("changed",c2);
 await page.screenshot({path:join(folder,"studio-custom-policy.png"),fullPage:true});
 assert.deepEqual(errors,[]);
 for(const file of ["state.json","index.json"])
  assert.deepEqual(readFileSync(join(a,file)),readFileSync(join(b,file)));
 for(const part of ["objects","models","licenses"]){
  const listing=readdirSync(join(a,part)).sort();
  assert.deepEqual(listing,readdirSync(join(b,part)).sort());
  for(const f of listing)assert.equal(hash(readFileSync(join(a,part,f))),hash(readFileSync(join(b,part,f))));
 }
 const raw=execFileSync(python,["-B","tools/e10b-incremental.py","provenance",b,"qtn:nature:Rock_Medium_1"],{encoding:"utf8"});
 assert.deepEqual(JSON.parse(raw),cliFinalState.assets["qtn:nature:Rock_Medium_1"]);
 console.log("PASS Studio and CLI same complete state and all artifact bytes, independent healthy commits, safely isolated missing input, zero rebuild on repeat, only impacted profiles changed, verified provenance export");
 console.log("EVIDENCE",folder);
}finally{
 await browser?.close();
 await bridge.close();
 await studio.close();
}
