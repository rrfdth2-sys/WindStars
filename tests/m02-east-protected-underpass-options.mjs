import {subtractCells,strip,nativeVertices} from "./m02-forge-portal-mesh.mjs";
import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const sha=b=>createHash("sha256").update(b).digest("hex");
const json=p=>JSON.parse(read(p));
const [field,candidateFile]=process.argv.slice(2);
assert(field&&candidateFile,"usage: node tests/m02-return-two-options.mjs <pinned field districts.json> <s43 survey geometry.json> <mid-east outlet.json> <cw-ring span.json>");
assert.equal(sha(read(field)),"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4");
const g="studio/examples/m02/jade-west-return.geometry.json";
assert.equal(sha(read(g)),"2245bee6f908f51fa99b16ec0e435e4ae42f91894bdec0753332222953e984e1");
const districts=json(field);
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:"creekwind",start:districts.find(p=>p.id==="creekwind").start})};
const s=await createServer({configFile:false,logLevel:"error",appType:"custom",server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
try{
const {height,path,reserved}=await s.ssrLoadModule("/src/land.ts");
const {waters}=await s.ssrLoadModule("/src/cartography/water/map.ts");
const {withinWorld}=await s.ssrLoadModule("/src/cartography/active.ts");
const mesh=(x,z)=>{const a=Math.floor(x),b=Math.floor(z),i=x-a,j=z-b,y1=height(a+1,b),y2=height(a,b+1);return i+j<1?(1-i-j)*height(a,b)+i*y1+j*y2:(i+j-1)*height(a+1,b+1)+(1-i)*y2+(1-j)*y1};



const E=json(process.argv[5]).geometry.sockets[1],M=json(process.argv[4]).geometry.sockets[1];
const nominalCover=1.5, roof=3.47, maxGrade=.16, ht=E.tangent[1]/Math.hypot(E.tangent[0],E.tangent[2]);
const n=Math.hypot(E.tangent[0],E.tangent[2]),u=E.tangent[0]/n,v=E.tangent[2]/n;
const pts=[], boxes=[];
const wall=(x,z)=>!withinWorld(x,z)||reserved(x,z,.30)||!!waters.surface(x,z,10.35);
for(let m=0;m<=36;m+=.5){
 const [x,z]=[E.position[0]+u*m,E.position[2]+v*m],F=[-1.82,-.91,0,.91,1.82].map(k=>[x-v*k,z+u*k]);
 const top=Math.min(...F.map(([x,z])=>mesh(x,z))),ceiling=top-roof-nominalCover,lowest=E.position[1]-.16*m, protectedFoot=F.some(([x,z])=>wall(x,z));
 pts.push({m,center:[x,z],top,maxAllowedBoreDatum:ceiling,lowestEvenAtImmediateFullGrade:lowest,deficitM:lowest-ceiling,protectedFoot,continuousOldEdge:F.every(([x,z])=>withinWorld(x,z))});
}
for(const m of [3,7,11,15,19,23])for(const lateral of [-3,0,3]){
 const [x,z]=[E.position[0]+u*m-v*lateral,E.position[2]+v*m+u*lateral];
 const q=[-2.775,-1.385,0,1.385,2.775].flatMap(a=>[-2.275,-1.14,0,1.14,2.275].map(b=>[x+a*u-b*v,z+a*v+b*u]));
 const terrain=q.map(([x,z])=>mesh(x,z)),target=E.position[1]+ht*m,lo=Math.min(...terrain),hi=Math.max(...terrain),clear=q.filter(([x,z])=>wall(x,z)).length;
 boxes.push({m,lateral,center:[x,z],protectionHits:clear,points:q.length,terrain:[lo,hi],upperProjectedRailDatum:target,minimumLowerRailForOriginalGround:hi+.37,differenceToApproachDatum:target-hi-.37,downwardPlatformNeedsPlannedPit:true});
}
console.log(JSON.stringify({status:"two engineering filters only: conservative through-cover and top-bottom lift site envelopes; no track or tower design",exact:[M,E],roofM:roof,screenedCoverM:nominalCover,maxGrade,forwardGrade:ht,points:pts,boxChecks:boxes,maxFirstContiguousBoreWithReachFromExisting:pts.filter(p=>p.deficitM<=0&&!p.protectedFoot).map(p=>p.m)},null,2));
}finally{await s.close()}
