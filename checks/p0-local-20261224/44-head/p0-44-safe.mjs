import assert from 'node:assert/strict';
import {open,put,sha,V} from './p0-44-lib.mjs';
process.env.NODE_ENV="production";
const {v,chain,track}=await open(true);
try{
 const {headRuns}=await v.ssrLoadModule("/studio/forge/p0-head-runs.ts");
 const {line,regions}=chain,lane=line.routes.main,gen=headRuns(line);
 const heads=track(line).filter(p=>p.role==="head");
 const untouched=heads.filter(q=>!gen.collect(q));
 assert.equal(untouched.length,646);assert.equal(heads.length,5642);
 const edges={},sizes={},expected=[],all={corners:0,contained:0,firstLast:0,cellSeam:0,maxLengthM:0,maxExtraHeightM:0,maxExtraWidthM:0,maxAddedWakeM:0,wakeChecked:0};
 const {before,after}=gen.finish((b,id,h,row,i,n,wake)=>{
   const rowInfo=edges[id]??={source:0,output:0,runs:0,region:regions.find(r=>{const e=lane.edges.find(x=>x.id===id);return r.s0<=e.s0&&e.s1<=r.s1})?.id};
   assert(rowInfo.region);rowInfo.source+=n;rowInfo.output++;rowInfo.runs+=+(n>1);sizes[n]=(sizes[n]||0)+1;
   assert(n>=1&&n<=8);
   const inv=b.q.clone().invert();
   if(n===1)assert.equal(row[i],b);
   for(let j=i;j<i+n;j++){
    const p=row[j];assert.equal(p.key,row[i].key);
    if(n>1){
     const cp=x=>new V(...x.p.toArray().map(Math.fround)),rad=x=>Math.hypot(...x.size.map(d=>Math.fround(d/2)));
     assert.equal(cp(b).toArray().map(x=>Math.floor(x/6)).join(","),p.key);
     assert(wake>=cp(b).distanceTo(cp(p))+rad(p));all.wakeChecked++;
     all.maxAddedWakeM=Math.max(all.maxAddedWakeM,wake-rad(b));
    }
    if(j<6||j+6>=row.length||Math.abs(new V(0,0,1).applyQuaternion(p.q).y)>=.14)assert.equal(n,1);
    if(j===0||j===row.length-1){assert.equal(n,1);all.firstLast++}
    else if(row[j-1].key!==p.key||row[j+1].key!==p.key){assert.equal(n,1);all.cellSeam++}
    for(let k=0;k<8;k++){
      const x=new V(...p.size.map((d,a)=>((k>>a)&1?1:-1)*d/2)).applyQuaternion(p.q).add(p.p).sub(b.p).applyQuaternion(inv);
      all.corners++;assert(x.toArray().every((v,a)=>Math.abs(v)<=b.size[a]/2+1e-7));all.contained++;
    }
   }
   all.maxLengthM=Math.max(all.maxLengthM,b.size[0]);
   all.maxExtraHeightM=Math.max(all.maxExtraHeightM,b.size[1]-.032);
   all.maxExtraWidthM=Math.max(all.maxExtraWidthM,b.size[2]-.077);
   expected.push([id,h,i,n,b.p.toArray(),b.q.toArray(),b.size]);
 });
 assert.equal(before,4996);
 const receipt={lengthM:lane.lengthM,edges,sizes,all,original:heads.length,ordinary:before,ordinaryAfter:after,protectedApproaches:untouched.length,headAfter:after+untouched.length,stock:14467-before+after,geometry:sha(JSON.stringify(expected))};
 put("44-safe",receipt);console.log({...receipt,edges:Object.keys(edges).length});
} finally{await v.close()}
