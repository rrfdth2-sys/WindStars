import assert from "node:assert/strict";
import {readFileSync as read,readdirSync,writeFileSync} from "node:fs";
import {join,relative} from "node:path";
import {inventory,json,hash,pins} from "../../tools/m04-a/pins.mjs";
const [off,on,receipt,mode="ab"]=process.argv.slice(2);
assert(["ab","abd","tour"].includes(mode));
const tour=mode==="tour",d=tour||mode==="abd";
assert(receipt,"OFF_WEB ENABLED_WEB NEW_RECEIPT [ab|abd|tour]");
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
  for(const id of ["mountRidge(","swallow-pass","ridge-dye"])assert.equal(scripts.split(id).length-1,enabled&&d?1:0,id);
  assert.equal(scripts.split("m04-six-walks").length-1,enabled&&tour?1:0,"Guide leaked or missing");
  return {stats,fixed};
}
const a=probe(off,false),b=probe(on,true);
assert.equal(a.stats.files+(d?1:0),b.stats.files);
assert.deepEqual(a.fixed,b.fixed);
const data={status:"PASS",world:"windstars",lane:d?"M04-A+B+D":"M04-A+B",entry:"tools/m02-unified-web.mjs",
  ...(tour?{journal:"m04-six-walks",journalMounts:1}:{}),defaultOff:a.stats,[mode]:b.stats,...(d?{mountRidgeCalls:1,dFusedSites:["swallow-pass","ridge-dye"]}:{}),deltaBytes:b.stats.bytes-a.stats.bytes,
  unchangedOutsideJSAndIndex:Object.keys(a.fixed).length,absentWhenOffAndPresentWhenAB:markers,
  actualRenderPass:"NOT RUN",screenshots:"NOT RUN",android:"NOT RUN",signing:"NOT RUN"};
writeFileSync(receipt,JSON.stringify(data,null,2)+"\n",{flag:"wx"});
console.log(data);
