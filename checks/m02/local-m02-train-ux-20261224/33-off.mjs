// Diagnose byte drift without lowering the original hash gate. The active fallback stays on the original 29 entry.
import assert from "node:assert/strict";
import fs from "node:fs";
import {createHash} from "node:crypto";
import {parseAst} from "rollup/parseAst";
import {resolve,join} from "node:path";
import {pathToFileURL} from "node:url";
const d="checks/m02/local-m02-train-ux-20261224/",root="Map-AB-16-R20",source="Unified-Map-7ee4e10-M02/evidence/web-ordered-abd",shadow=root+"/evidence/web-off";
const {verify}=await import(pathToFileURL(resolve(root,"tests/m02-r20-summon-build.local.mjs")));
const read=p=>fs.readFileSync(p,"utf8"),json=p=>JSON.parse(read(p)),hash=x=>createHash("sha256").update(x).digest("hex");
const a=verify(resolve(source)),b=verify(resolve(shadow));
assert.deepEqual(a.receipt.result,json(d+"29-ordered-abd.json").inventory);
assert.equal(a.inv.length,b.inv.length);assert.equal(a.receipt.result.bytes,b.receipt.result.bytes);
const refs=new Map(),differences=[],labels={},pairs=[];
let changed=0;
const normal=p=>p.replace(/-[a-zA-Z0-9_-]{8}\.js$/,"-HASH.js");
for(const x of a.inv){
 const alt=b.inv.filter(y=>normal(y.name)===normal(x.name)&&x.bytes===y.bytes);
 const y=alt.find(t=>t.name===x.name)??(alt.length===1?alt[0]:null);
 assert(y,"ambiguous chunk "+x.name);
 assert.equal(x.bytes,y.bytes);pairs.push([x,y]);
 if(x.name!==y.name){assert(x.name.endsWith(".js"));refs.set(y.name.split("/").at(-1),x.name.split("/").at(-1))}
}
assert.equal(new Set(pairs.map(([,y])=>y.name)).size,a.inv.length);
function align(a,b,p){
 assert.equal(typeof a,typeof b,p);
 if(a===b)return;
 if(a===null||b===null||typeof a!=="object")assert.fail(p+" unexpected value");
 if(a.type==="Identifier"&&b.type==="Identifier"&&a.name!==b.name){
  const renamed=a.name[0]==="_"?"P"+a.name.slice(1):a.name[0]==="P"?"_"+a.name.slice(1):null;
  assert.equal(b.name,renamed,p);
  const key=a.name+" -> "+b.name;
  labels[key]=(labels[key]??0)+1;
  b.name=a.name;changed++;
 }
 const keys=Object.keys(a);assert.equal(keys.length,Object.keys(b).length);
 for(const k of keys)align(a[k],b[k],p+"/"+k);
}
for(const [x,y] of pairs){
 if(x.sha256===y.sha256)continue;
 assert(x.name==="index.html"||x.name.endsWith(".js"));
 const before=read(join(source,x.name));let after=read(join(shadow,y.name));
 for(const [name,repl] of refs)after=after.replaceAll(name,repl);
 const count=changed;
 if(before!==after){
  assert(x.name.startsWith("assets/index-"),x.name);
  const first=parseAst(before),second=parseAst(after);
  align(first,second,"module");
  assert.equal(hash(JSON.stringify(first)),hash(JSON.stringify(second)));
 }
 differences.push({base:x.name,off:y.name,identifierNodes:changed-count});
}
const report={status:"HOLD_BYTE_IDENTITY",scope:"Reference-only diagnostic. No substitution for runtime tests or permission to pass a mismatched byte gate.",
 a:a.receipt.result,off:b.receipt.result,retained:a.inv.length-differences.length,changed:differences,refs:refs.size,identifierNodes:changed,labels,
 activeFallback:"ordered-abd",offPublished:false};
assert.notEqual(report.a.sha256,report.off.sha256);
fs.writeFileSync(d+"33-off-diff.json",JSON.stringify(report,null,2)+"\n",{flag:"wx"});console.log(report.status,changed,differences.length,refs.size);
