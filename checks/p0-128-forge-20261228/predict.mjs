// Static inventory only. Inputs are the candidate module and original return-closed.json.
import {readFileSync as fs} from 'node:fs';
import {pathToFileURL}from'node:url';
import {createHash} from 'node:crypto';
const {stationary135}=await import(pathToFileURL(process.argv[2])),buf=fs(process.argv[3]);const j=JSON.parse(buf),all=new Set(),refs=new Map();
for(const x of [j.sharedOrigins,j.eastProfileSharedOrigin])for(const id of x.partIds)refs.set(id,x.origin)
let n=0,drop=0,groups=0,member=0,faces=0;const hist={}
j.sections.forEach((s,i)=>s.partGroups.forEach((parts,k)=>{
 const g=parts.map(q=>({...q,positions:new Float32Array(q.positions),indices:new Uint32Array(q.indices)}))
 const m=i>0&&i<j.sections.length-1?stationary135(g,new Map(g.map(x=>[x.id,x.role])),'m02.civil.'+i+'.'+k,refs):new Map();
 for(const item of g){n++;if(!m.has(item.id)){all.add(item.id);faces+=item.indices.length/3;continue}
 const op=m.get(item.id);member++;if(!op){drop++;continue}all.add(op.id);faces+=op.indices.length/3;groups++;hist[op.positions.length/24]=(hist[op.positions.length/24]??0)+1}
}));
const hash=createHash('sha256').update(buf).digest('hex')
if(hash!=='33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868'||n!==6439||all.size!==3395||faces!==79908||drop!==3044||groups!==1008||member!==4052)throw Error("unexpected civil input or projection")
console.log({hash,n,grouped:all.size,faces,drop,groups,member,hist,worldMeasured:false})
