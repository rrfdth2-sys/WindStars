import assert from "node:assert/strict";
import {open,put} from "./p0-30-lib.mjs";
import {readFileSync as read} from "node:fs";
process.env.NODE_ENV="production";
const {v,chain,track}=await open(true);
try{
 const {civilRuns,civilKinds}=await v.ssrLoadModule("/studio/forge/p0-civil-runs.ts");
 const old=JSON.parse(read("../../../29-forge/29-survey.json"));
 const line=chain.line,lane=line.routes.main;
 assert.deepEqual(chain.regions,old.regions);
 const terminal={},normal={};
 for(const r of track(line)){
  const which=old.per.find(x=>x.id===r.id).selected?normal:terminal;
  which[r.role]=(which[r.role]??0)+1;
 }
 assert.deepEqual(normal,old.roles);
 const byKind=Object.fromEntries(civilKinds.map(k=>[k,{source:0,solids:0,maxRun:0,protected:0,maxExtraY:0,maxExtraZ:0}]));
 let visual=0,after=0,corners=0;
 civilRuns(lane,chain.regions,()=>visual++,(box,k,row,i,n)=>{
  const d=byKind[civilKinds[k]];after++;d.solids++;d.source+=n;d.maxRun=Math.max(d.maxRun,n);
  const inv=box.q.clone().invert();
  for(const part of row.slice(i,i+n)){
   if(part.s<16.5||part.s>lane.lengthM-16.5){assert.equal(n,1);d.protected++}
   assert.equal(part.edge,row[i].edge);
   d.maxExtraY=Math.max(d.maxExtraY,box.size[1]-part.size[1]);d.maxExtraZ=Math.max(d.maxExtraZ,box.size[2]-part.size[2]);
   for(let j=0;j<8;j++){
    const c=part.p.clone().set(...part.size.map((x,a)=>(j&(1<<a)?1:-1)*x/2)).applyQuaternion(part.q).add(part.p).sub(box.p).applyQuaternion(inv);
    assert(c.toArray().every((x,a)=>Math.abs(x)<=box.size[a]/2+1e-7));corners++;
   }
  }
 });
 assert.equal(visual,17874);assert.equal(corners,visual*8);
 const out={length:lane.lengthM,terminal,normal,source:visual,after,corners,byKind,stock:28813-visual+after};
 put("30-plan",out);console.log(JSON.stringify(out));
}finally{await v.close()}
