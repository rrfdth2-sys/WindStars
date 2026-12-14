import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync,writeFileSync,readFileSync,symlinkSync,rmSync } from "node:fs";
import { join } from "node:path";
import { candidate } from "../tools/studio-review.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import { readFileSync as read } from "node:fs";
const here=mkdtempSync(join(process.cwd(),".studio-build","review-qa-"));
try {
 const formal=join(here,"original.json");
 writeFileSync(formal,"immutable");
 for(const name of [formal,"../original.json","./original","sub/../original","--no-strict"]){
   assert.throws(()=>candidate(name,{"review.json":"fake"},here));
 }
 const a=candidate("test",{"review.json":"truth"},here);
 assert.equal(a.state,"WRITTEN");
 assert.equal(candidate("test",{"review.json":"truth"},here).state,"UNCHANGED");
 assert.throws(()=>candidate("test",{"review.json":"different"},here),/different bytes/);
 const alias=join(here,".studio-build","scene-reviews","alias");
 const unrelated=join(here,"private-folder"); mkdirSync(unrelated);
 symlinkSync(unrelated,alias,"dir");
 assert.throws(()=>candidate("alias",{"review.json":"blocked"},here),/follow a link/);
 const hard=join(here,"dir-with-alias-root");mkdirSync(hard);
 symlinkSync(unrelated,join(hard,".studio-build"),"dir");
 assert.throws(()=>candidate("host-test",{"review.json":"blocked"},hard),/cannot be aliases/);
 assert.equal(readFileSync(formal,"utf8"),"immutable");
}finally{rmSync(here,{recursive:true});}
const {compiler}=await loadForge(), {reviewPlan}=await loadForge("/studio/forge/qa.ts");
const p=JSON.parse(read("studio/examples/jade-valley.json","utf8"));
const review=reviewPlan(compiler()(p));
assert.equal(review.releaseReady,false);
assert.equal(review.state,"NEEDS_GAME");
assert(review.areas[0].sampled>0&&review.areas[0].centerlineSamples>0);
assert.equal(review.areas[0].runtime.state,"NOT_RUN");
const corrupt=structuredClone(p);
corrupt.areas[0].templates[0].models=["NotApproved_555"];
assert.throws(()=>compiler()(corrupt),/准入|批准|approved/i);
console.log("PASS canonical Forge/E09 validation, real terrain/road probes, missing live proof fails closed; candidate writes atomic, isolated, immutable and idempotent");
