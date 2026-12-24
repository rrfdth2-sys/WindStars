// Produce a compact receipt without asset paths, binaries or donor source.
import assert from "node:assert/strict";
import {readFileSync as read,readdirSync as list,writeFileSync as write} from "node:fs";
import {join,resolve} from "node:path";
import {pins,hash,json,inventory} from "./pins.mjs";
const [dir,before,candidate,out]=process.argv.slice(2);
assert(out,"PLAN_DIR ORIGINAL_WEB CANDIDATE_WEB NEW_RECEIPT");
const baseline=inventory(before),actual=inventory(candidate),receipt=json(join(dir,"native.json"));
assert.equal(baseline.sha256,pins.r8);
assert.deepEqual(actual,json(resolve(candidate)+".receipt.json").result);
assert.deepEqual(baseline,json(resolve(before)+".receipt.json").result);
assert.equal(receipt.build.sha256,pins.r8);
const old=list(resolve(before),{recursive:true,withFileTypes:true});
for(const item of old) {
  if(!item.isFile()) continue;
  const p=join(item.parentPath,item.name);
  if(/(^index\.html$|\.[cm]?js$|\.css$)/.test(item.name)) continue;
  const rel=p.slice(resolve(before).length+1);
  assert.equal(hash(read(p)),hash(read(join(candidate,rel))),"Changed donor "+rel);
}
function first(root){
  const html=read(join(root,"index.html"),"utf8");
  const src=html.match(/<script[^>]+src="(.*?)"/)?.[1];
  assert(src);
  return read(join(root,src));
}
const source=first(before),target=first(candidate);
assert(!source.includes("m04-a/lichen"));
assert(target.includes("m04-a/lichen")&&target.includes("m04-a/L0/"));
assert(!target.includes("WS_M04_A_PLAN")&&!target.includes("M04_A_CAPTURE"));
assert.equal(actual.files,baseline.files);
const record={world:receipt.world,lane:receipt.lane,layer:receipt.layer,
   test:"tools/m04-a/build.mjs & tools/m04-a/compare-build.mjs",planSHA256:receipt.planSHA256,
   status:"PASS_PRIVATE_WEB_BUILD",baseline,actual,addedBytes:actual.bytes-baseline.bytes,
   entryBefore:hash(source),entryAfter:hash(target),inputArtBytesChanged:0,originalScenery:pins.scenery,
   android:"NOT RUN",browser:"NOT RUN",scope:"Separate Web outputs only. No publishing or signing."};
write(out,JSON.stringify(record,null,2)+"\n",{flag:"wx",mode:0o600});
console.log(record);
