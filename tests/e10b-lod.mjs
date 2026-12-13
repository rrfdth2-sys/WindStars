import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { openReview } from "../tools/e10b-review.mjs";

const [, , stage, lod]=process.argv;
assert(stage&&lod,"provide staged source and review LOD directory");
const report=JSON.parse(readFileSync(join(lod,"lod.json"),"utf8"));
const app=await openReview(stage);
const checks=[];
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM??"/usr/bin/chromium",
    args:["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 const page=await browser.newPage({viewport:{width:1100,height:850}});
 page.setDefaultTimeout(120000);
 await page.goto(app.host+"/?batch=1");
 await page.waitForFunction(expected=>window.e10b?.status().ready===expected,app.entries.length);
 for(const row of report.rows.filter(r=>r.file)){
  const file=readFileSync(join(lod,row.file));
  assert.equal(createHash("sha256").update(file).digest("hex"),row.sha256);
  const ratios=await page.evaluate(({id,b,n})=>e10b.compare(id,b,n),
   {id:row.id,b:file.toString("base64"),n:row.lodTriangles});
  for(let i=0;i<ratios.length;i++){
   const {before,after}=ratios[i];
   for(const [suffix,base64] of [["source",before],["lod",after]])
    writeFileSync(join(lod,row.file.slice(0,-4)+"-"+(i+1)+"-"+suffix+".webp"),Buffer.from(base64,"base64"),{flag:"wx"});
  }
  const measured=ratios.map(({before,after,...keep})=>keep);
  const visualCut=measured.every(x=>x.commonSilhouette>=.94&&x.meanRgbError<=8&&x.meanAlphaError<=12);
  checks.push({id:row.id,sourceTriangles:row.sourceTriangles,lodTriangles:row.lodTriangles,
   bound:row.relativeErrorBound,review:visualCut?"two-view diagnostic passed; art pending":"two-view diagnostic failed; retain source",
   runtimeApproved:false,measured});
 }
 assert(checks.length===report.candidates&&checks.some(x=>x.review.startsWith("two-view diagnostic passed")));
 const d={schema:"windstars.e10b.lod-visual.1",checked:checks.length,
  passes:checks.filter(x=>x.review.startsWith("two-view diagnostic passed")).length,checks};
 console.log(JSON.stringify(d,null,2));
 writeFileSync(join(lod,"lod-visual.json"),JSON.stringify(d,null,2)+"\n",{flag:"wx"});
}finally{
 await browser?.close();
 await app.close();
}
