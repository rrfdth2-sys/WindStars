// Use only the original native yard harness, physics host and synthetic inputs.
// A receives no game delta. B is pinned to the independent 83 source.
import assert from "node:assert/strict";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {resolve,join} from "node:path";
import {createHash} from "node:crypto";
import {spawnSync} from "node:child_process";
process.umask(0o077);
const [arm,mode,h,k,n,b,root,r,seed,out]=process.argv.slice(2);
assert(["A","B"].includes(arm)&&["clock","trip","lease","pin","dynamic","exit","support"].includes(mode)&&out);
let driver=read(join(h,"native.mjs"),"utf8");
assert.equal(createHash("sha256").update(driver).digest("hex"),"004562c49186d194f17acc42dbde6441f4cede6b26ce9a3c7389d719255a7574");
const sub=(a,s)=>{assert.equal(driver.split(a).length,2,a);driver=driver.replace(a,()=>s)};
sub("c00e9c8e2dae55065ae75fa74569572ba42495416d79825c020c863b0a35baf0",(
  createHash("sha256").update(read(join(root,"src/world/local-index.ts"))).digest("hex")==="1a0a3bc626a89285e3d0b015dce5781ca2b3d89b3d84905531fb7c6d88732890"?
  "a092992d5b9c3990bc1e6694d3e6f83b32e9f1278a7b530b8dcdfa7ef9f1c8a8":"8e778eaaf8fd7584e9e202a3eb21ce3e5d0cb812aa0a0df8ccd4735f12fcf433"));
sub("PRIVATE_P0_TRIP_72:","PRIVATE_P0_MOTION_83:");
const changes=[
 ["      const t62=performance.now();","      const cpu81=process.threadCpuUsage(),t62=performance.now();"],
 ["      meter.end(performance.now()-t62);","      const elapsed81=performance.now()-t62,delta81=process.threadCpuUsage(cpu81);meter.end(elapsed81);report.samples.at(-1).cpu=(delta81.user+delta81.system)/1000;"],
 ["    const m72=report.samples.at(-1);","    const m72=report.samples.at(-1);m72.layer=canvas.__p0Motion83?.();if(report.ticks%200===0)console.error('motion83',report.ticks,m72.reads,m72.trees,m72.layer,a?.travel?.motion83);"],
];
let edits=changes.map(e=>"edit(..."+JSON.stringify(e)+");").join("\n");
if(!["clock","trip"].includes(mode)){
 const {add}=await import("./faults.mjs");
 edits+="\n("+add.toString()+")(edit,block,"+JSON.stringify(mode)+");";
}
sub("mkdirSync(out);",edits+"\nmkdirSync(out);");
const file=resolve(out+".driver.mjs");write(file,driver,{flag:"wx"});
const result=spawnSync(process.execPath,[file,arm,mode==="trip"?"trip":"brake",k,n,b,root,r,seed,out],{stdio:"inherit"});
assert.equal(result.status,0);

