// Replay the original P0-23 solid-box baseline protocol exactly once on each side.
// The older mesh branch is unreachable. Diagnostic runs are separate Node processes.
import {readFileSync as read} from "node:fs";
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const sha=b=>createHash("sha256").update(b).digest("hex");
const one=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,()=>b)};
let s=read("tests/p0-100-native.mjs","utf8");
assert.equal(sha(s),"4386a807aff00a6dd181966ff32e78daf6b5c67d5e5193be2e8b0f64f5763873");
assert.equal(sha(read("tests/p0-100-lib.mjs")),"e4618ca2ad834298db76c0db53622bfba1938b02a9e3e601447c56e63db85eb5");
const proof=JSON.parse(read("checks/p0/25-proof.json"));
assert(proof.bolts===644&&proof.corners===5152&&proof.minRoundedM>0&&proof.sameCell===637&&proof.both===644&&proof.first===644&&proof.exclusive===644);
s=one(s,'from "./p0-100-lib.mjs";','from "./tests/p0-100-lib.mjs";\nimport {pairRows,bits,atSolve} from "./tests/p0-bolt-pairs.mjs";');
s=one(s,'const pilot=process.argv[2]==="trial";assert(["base","trial"].includes(process.argv[2]));',
 'const pilot=false,mode=process.argv[2],mask=mode==="mask";assert(["base","mask"].includes(mode));');
s=one(s,' const trace=[],raw=w.physicsPipeline,step=raw.step;',`
 const pairs=pairRows(R,rows,all,stage),run=atSolve(w,pairs,mask);
 const trace=[],raw=w.physicsPipeline,step=raw.step;`);
s=one(s,' const summary={pilot,',`
 assert.equal(run.length,56);
 for(const [n,m] of run)assert.equal(m,mask?n:0);
 const post=pairs.map(({c,p})=>{
  const hits=[];w.intersectionsWithPoint(c.translation(),h=>{if(h.isEnabled())hits.push(bits(h.handle));return true});
  const a=bits(c.handle),b=bits(p.handle);
  return [a,b,hits.includes(a),hits.includes(b),hits.sort()];
 });
 const summary={mode,run,post:{n:post.length,both:post.filter(x=>x[2]&&x[3]).length,digest:sha(JSON.stringify(post))},pilot,`);
s=s.replaceAll('put("24-"','put("25-"');
for(const mode of ["base","mask"]){
 const child=spawnSync(process.execPath,["--expose-gc","--input-type=module","-",mode],{input:s,stdio:["pipe","inherit","inherit"]});
 if(child.error)throw child.error;
 assert.equal(child.status,0);
}
