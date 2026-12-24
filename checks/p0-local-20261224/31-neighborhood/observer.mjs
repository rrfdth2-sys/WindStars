// Private diagnostics only. Attach source location to the same JS collider.
import ts from "typescript";
import fs from "node:fs";
import {resolve,relative,dirname} from "node:path";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const root=resolve("checks/p0/work/31-neighborhood"),src=resolve(root,"source");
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
export function stamp31<T extends object>(owner:string,item:T):T{
 ids.set(item,owner);
 return item;
}
export function source31(item:object){return ids.get(item)??"other"}
`);
for(const k of Object.keys(inputs)){
 if(!k.endsWith('.ts')||!k.startsWith("src/"))continue;
 const name=resolve(src,k),value=fs.readFileSync(name,"utf8");
 if(!value.includes(".createCollider("))continue;
 const source=ts.createSourceFile(k,value,ts.ScriptTarget.Latest,true),hits=[];
 function locate(n){
  if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==="createCollider"){
   const start=n.getStart(),end=n.getEnd(),line=source.getLineAndCharacterOfPosition(start).line+1;
   hits.push({start,end,line});
  }
  ts.forEachChild(n,locate);
 }
 locate(source);if(!hits.length)continue;
 let out=value;
 for(const {start,end,line}of hits.reverse()){
   const id=k.split("/").at(-1).slice(0,-3)+"@"+line;
   out=out.slice(0,start)+"stamp31("+JSON.stringify(id)+","+out.slice(start,end)+")"+out.slice(end);
 }
 const p=relative(dirname(name),resolve(src,aux.slice(0,-3))).replaceAll("\\","/");
 save(k,'import {stamp31} from "' + (p.startsWith(".")?p:"./"+p)+'";\n'+out);
}
const census="src/world/p0-census.ts",regions="src/world/solver-regions.ts";
const get=k=>fs.readFileSync(resolve(src,k),"utf8");
save(census,'import {source31} from "./p0-owners";\n'+get(census)
 .replace("const buckets:",`const extent:Record<string,[number,number,number,number,number,number,number,number,number,number,number,number]>={};
   const buckets:`)
 .replace('const layer=depthRegion(p);',`// Transform the full local AABB, including long and rotated shapes.
    // Ignore unsupported shapes for distances, keep their owner counts.
    const q=c.rotation(),rot=new Quaternion(q.x,q.y,q.z,q.w);
    let h:Vector3|undefined;
    if(t===R.ShapeType.Cuboid){const a=c.halfExtents();h=new Vector3(a.x,a.y,a.z)}
    else if(t===R.ShapeType.TriMesh){
     const v=c.vertices();h=new Vector3();
     const m=p.clone().sub(origin).applyQuaternion(rot.clone().invert());
     for(let i=0;i<v.length;i+=3){
      h.x=Math.max(h.x,Math.abs(v[i]-m.x));h.y=Math.max(h.y,Math.abs(v[i+1]-m.y));h.z=Math.max(h.z,Math.abs(v[i+2]-m.z));
     }
    }
    const d=extent[source31(c)+" "+type]??=[0,0,0,0,0,0,0,0,0,0,0,0];
    d[0]++;
    if(on){
     d[1]++;
     if(h){
      const span=new Vector3();
      for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
       const v=new Vector3(h.x*x,h.y*y,h.z*z).applyQuaternion(rot);
       span.max(new Vector3(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z)));
      }
      const nearest=Math.hypot(Math.max(0,Math.abs(p.x+90.02)-span.x),Math.max(0,Math.abs(p.y+25.586)-span.y),Math.max(0,Math.abs(p.z+198.24)-span.z));
      const lo=p.y-span.y,hi=p.y+span.y;
      d[nearest<=24?2:nearest<=48?3:nearest<=96?4:5]++;
      d[hi< -18?6:lo< -18?7:hi<0?8:lo<0?9:10]++;
     }else d[11]++;
    }
    const layer=depthRegion(p);`)
 .replace('step,masked,buckets','step,masked,buckets,extent'));
save(regions,get(regions)
 .replace('const stats={indexed:', 'const sample31={native:0,mask:0,n:0};\n  const stats={indexed:')
 .replace('({...stats,remaining:', '({...stats,time:{...sample31},remaining:')
 .replace('let i=0;\n      try{','let i=0;\n      const t0=performance.now();let t2=t0;\n      try{')
 .replace('        solve();','        const t1=performance.now();\n        sample31.mask+=t1-t0;\n        solve();\n        t2=performance.now();sample31.native+=t2-t1;sample31.n++;')
 .replace('stats.restored++;','sample31.mask+=performance.now()-t2;stats.restored++;'));
fs.writeFileSync(resolve(root,"audit.json"),JSON.stringify(delta,null,2)+"\n",{flag:"wx"});
fs.writeFileSync(resolve(root,"delta.json"),JSON.stringify(delta,null,2)+"\n",{flag:"wx"});
console.log("Test-only instrumented",Object.keys(delta).length);
