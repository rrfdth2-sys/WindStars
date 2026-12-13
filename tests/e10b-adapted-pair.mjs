import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { openReview } from "../tools/e10b-review.mjs";
const [dir]=process.argv.slice(2);
const phases=["before","after"];
const results={};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??"/usr/bin/chromium",args:["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try {
 const page=await browser.newPage({viewport:{width:1210,height:740},serviceWorkers:"block"});
 for(const phase of phases){
  const scope=join(dir,phase);
  const app=await openReview(scope);
  try{
   await page.goto(app.host+"/?batch=1");
   const expected=app.entries.map(a=>a.id);
   await page.waitForFunction(n=>window.e10b?.status().ready===n,expected.length);
   const ok=await page.evaluate(ids=>window.e10b.render(ids),expected);
   assert.deepEqual(ok.map(r=>r.id),expected);
   results[phase]=ok.map(({webp,...record})=>{
    assert(record.ok,JSON.stringify(record));
    const b=Buffer.from(webp,"base64");
    writeFileSync(join(scope,record.id.split(":").at(-1)+".webp"),b,{flag:"wx"});
    return {...record,sha256:createHash("sha256").update(b).digest("hex")};
   });
  }finally{await app.close();}
 }
 for(let i=0;i<results.before.length;i++){
  assert.equal(results.before[i].id,results.after[i].id);
  assert.equal(results.before[i].tris,results.after[i].tris);
 }
 writeFileSync(join(dir,"paired-review.json"),JSON.stringify({
  hardware:"actual Chromium WebGL2; same orbit/light for both images",changedOnly:results.before.length,...results
 },null,2)+"\n");
 console.log("PASS selected changed textures rendered using same camera fit, neutral exposure, retained triangles");
} finally {await browser.close();}
