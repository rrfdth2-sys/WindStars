// Private diagnostics only. Attach source location to the same JS collider.
import ts from "typescript";
import fs from "node:fs";
import {resolve,relative,dirname} from "node:path";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const root=resolve("checks/p0/work/43-nonforge"),src=resolve(root,"source");
const {inputs}=JSON.parse(fs.readFileSync(resolve(root,"before.json"),"utf8"));
const hash=x=>createHash("sha256").update(x).digest("hex"),delta={};
const save=(k,value)=>{
 const file=resolve(src,k),before=inputs[k]??null;
 if(before)assert.equal(hash(fs.readFileSync(file)),before);
 else assert(!fs.existsSync(file));
 fs.writeFileSync(file,value);
 delta[k]={before,after:hash(value)};
};
const aux='src/world/p0-owners.ts';
save(aux,`// Private diagnostics. No setters, no owner replacement or solver access.
const ids=new WeakMap<object,string>();
export function stamp31<T>(owner:string,item:T):T{
 if(item&&typeof item==="object")ids.set(item,owner);
 return item;
}
export function source31(item:object){return ids.get(item)??"other"}
`);
for(const k of Object.keys(inputs)){
 if(!k.endsWith('.ts')||!k.startsWith("src/"))continue;
 const name=resolve(src,k),value=fs.readFileSync(name,"utf8");
 if(!value.includes(".createCollider(")&&!/(?:phys|physics)\??\.(box|disc)\(/.test(value))continue;
 const source=ts.createSourceFile(k,value,ts.ScriptTarget.Latest,true),hits=[];
 function locate(n){
  if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&(n.expression.name.text==="createCollider"||(["box","disc"].includes(n.expression.name.text)&&/^(?:this\.|host\.)?(?:phys|physics)$/.test(n.expression.expression.getText(source))))){
   const start=n.getStart(),end=n.getEnd(),line=source.getLineAndCharacterOfPosition(start).line+1;
   hits.push({start,end,line,method:n.expression.name.text});
  }
  ts.forEachChild(n,locate);
 }
 locate(source);if(!hits.length)continue;
 let out=value;
 for(const {start,end,line,method}of hits.reverse()){
   const id=k.split("/").at(-1).slice(0,-3)+"@"+line+"/"+method;
   out=out.slice(0,start)+"stamp31("+JSON.stringify(id)+","+out.slice(start,end)+")"+out.slice(end);
 }
 const p=relative(dirname(name),resolve(src,aux.slice(0,-3))).replaceAll("\\","/");
 save(k,'import {stamp31} from "' + (p.startsWith(".")?p:"./"+p)+'";\n'+out);
}
const census="src/world/p0-census.ts",regions="src/world/solver-regions.ts";
const get=k=>fs.readFileSync(resolve(src,k),"utf8");
save('src/world/p0-43-copy.ts',fs.readFileSync(resolve(root,"copy.ts"),"utf8"));
save(census,get(census).replace("forge:ReadonlyMap<number,unknown>)","forge:ReadonlyMap<number,unknown>,readAudit43:()=>unknown)").replace("snap.result={step,masked,buckets};","snap.result={step,masked,buckets,audit:readAudit43()};"));
const probe='import {audit43} from "./p0-43-copy";\n'+get(regions)
 .replace('const sample=import.meta.env.VITE_WS_PRIVATE_P0_CENSUS30==="1"?installCensus(canvas,w,sealed):undefined;', 'const touched=new Set<number>();')
 .replace('const handles:number[]=[];',`const handles:number[]=[];
  const indexed=new Set(cold.keys());
  const sample=installCensus(canvas,w,sealed,()=>audit43(w,sealed,indexed,touched,handles,visit,valid,cell,JSON.parse(canvas.dataset.m02UnifiedYard!).dock.player));`)
 .replace('stats.visits++;','touched.add(k);stats.visits++;');
assert(probe.includes('audit43(w,sealed')&&probe.includes('touched.add(k)'));
save(regions,probe);
fs.writeFileSync(resolve(root,"delta.json"),JSON.stringify(delta,null,2)+"\n",{flag:"wx"});
console.log("P0-43 test-only diagnostics",Object.keys(delta).length);
