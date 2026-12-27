// Private native replay. Supply the unmodified 83 root to A via the archived 83 native.mjs.
// B is the isolated cabin patch, with the same 67 physics harness and synthetic inputs.
import assert from "node:assert/strict";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {resolve,join} from "node:path";
import {createHash} from "node:crypto";
import {spawnSync} from "node:child_process";
process.umask(0o077);
const [arm,mode,h,k,n,b,root,r,seed,out]=process.argv.slice(2);
assert(arm==="B"&&["clock","trip","lease","pin","dynamic","geometry","unknown","support"].includes(mode)&&out);
let driver=read(join(h,"native.mjs"),"utf8");
assert.equal(createHash("sha256").update(driver).digest("hex"),"004562c49186d194f17acc42dbde6441f4cede6b26ce9a3c7389d719255a7574");
const sub=(a,s)=>{assert.equal(driver.split(a).length,2,a);driver=driver.replace(a,()=>s)};
sub("c00e9c8e2dae55065ae75fa74569572ba42495416d79825c020c863b0a35baf0","f756510e662f79334c4574245ee3b8e339555c117328c50d3c8499848f257a2f");
sub("PRIVATE_P0_TRIP_72:","PRIVATE_P0_CABIN_85: \"1\", PRIVATE_P0_MOTION_83:");
const changes=[

 ["      const t62=performance.now();","      const cpu81=process.threadCpuUsage(),t62=performance.now();"],
 ["      meter.end(performance.now()-t62);","      const elapsed81=performance.now()-t62,delta81=process.threadCpuUsage(cpu81);meter.end(elapsed81);report.samples.at(-1).cpu=(delta81.user+delta81.system)/1000;"],
 ["    const m72=report.samples.at(-1);","    const m72=report.samples.at(-1);m72.layer=canvas.__p0Motion83?.();m72.cabin=canvas.__p0Cabin85?.();m72.epoch=canvas.__p0Guard53().epoch;m72.bodies=w.bodies.len();if(m72.tick===1645||m72.tick===3847||firstFallback?.tick===report.ticks)console.error('Cabin85',m72.tick,m72.cabin);if(report.ticks%200===0)console.error('motion83',report.ticks,m72.reads,m72.trees,m72.layer,a?.travel?.motion83);"],
];
let edits=changes.map(e=>"edit(..."+JSON.stringify(e)+");").join("\n");
if(!["clock","trip"].includes(mode)){
 const {add}=await import("./faults.mjs");
 edits+="\n("+add.toString()+")(edit,block,"+JSON.stringify(mode)+");";
}
sub("canvas.__p0Trip72?.(),local:", "canvas.__p0Cabin85?.(),local:");
sub("stage:canvas.__p0Trip72?.()", "stage:canvas.__p0Cabin85?.()");
sub("mkdirSync(out);",edits+"\nmkdirSync(out);");
const file=resolve(out+".driver.mjs");write(file,driver,{flag:"wx"});
const result=spawnSync(process.execPath,[file,arm,mode==="trip"?"trip":"brake",k,n,b,root,r,seed,out],{stdio:"inherit"});
assert.equal(result.status,0);

