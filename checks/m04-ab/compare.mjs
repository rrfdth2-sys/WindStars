import assert from "node:assert/strict";
import {readFileSync as read,readdirSync,writeFileSync} from "node:fs";
import {join,relative} from "node:path";
import {inventory,json,hash,pins} from "../../tools/m04-a/pins.mjs";
const [off,on,receipt]=process.argv.slice(2);
assert(receipt,"OFF_WEB AB_WEB NEW_RECEIPT");
const markers=["m04-a/L0/","windstars/m04b/dry-wall","windcomb","petalshade","mica-brow","copper-slit"];
function probe(folder,enabled){
  const stats=inventory(folder);
  assert.deepEqual(stats,json(folder+".receipt.json").result);
  assert.equal(stats.sha256===pins.r8,!enabled);
  const fixed={};
  let scripts="";
  for(const e of readdirSync(folder,{recursive:true,withFileTypes:true})){
    if(!e.isFile())continue;
    const f=join(e.parentPath,e.name),key=relative(folder,f).replaceAll("\\","/");
    if(/\.[cm]?js$/.test(e.name))scripts+=read(f,"utf8");
    else if(key!=="index.html")fixed[key]=hash(read(f));
  }
  assert.equal(fixed["scenery.glb"],pins.scenery);
  for(const id of markers)assert.equal(scripts.includes(id),enabled,id);
  return {stats,fixed};
}
const a=probe(off,false),b=probe(on,true);
assert.equal(a.stats.files,b.stats.files);
assert.deepEqual(a.fixed,b.fixed);
const data={status:"PASS",world:"windstars",lane:"M04-A+B",entry:"tools/m02-unified-web.mjs",
  defaultOff:a.stats,ab:b.stats,deltaBytes:b.stats.bytes-a.stats.bytes,
  unchangedOutsideJSAndIndex:Object.keys(a.fixed).length,absentWhenOffAndPresentWhenAB:markers,
  actualRenderPass:"NOT RUN",screenshots:"NOT RUN",android:"NOT RUN",signing:"NOT RUN"};
writeFileSync(receipt,JSON.stringify(data,null,2)+"\n",{flag:"wx"});
console.log(data);
