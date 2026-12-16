import {subtractCells,strip,nativeVertices} from "./m02-forge-portal-mesh.mjs";
import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const sha=b=>createHash("sha256").update(b).digest("hex");
const json=p=>JSON.parse(read(p));
const [field,candidateFile]=process.argv.slice(2);
assert(field&&candidateFile,"usage: node tests/m02-return-two-options.mjs <pinned field districts.json> <s43 survey geometry.json> <c61a01d bridge-portal.json>");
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
const baseFile=process.argv[4],shaftFile=process.argv[5];
const base=json(baseFile),shaft=json(shaftFile),sourceSha=sha(read(baseFile)),shaftSha=sha(read(shaftFile));
assert.equal(sourceSha,"67bce9df85788f83d8b9683dc9ccfe59c17e25ef262c529c6c387c96fcd55795");
assert.equal(shaftSha,"b047b513f3d077bcfe599e070b984d323dd9af43545631cd6f8f467b4e2e4fe7");
const {compileFixedRailLane}=await s.ssrLoadModule("/src/cartography/rail-line.ts");
const {railFrame}=await s.ssrLoadModule("/src/cartography/rail-volume.ts");
const line=compileFixedRailLane("main",base.geometry.edges,.16,6,0), n=line.lengthM;
const ids=[4,5,6,7],IDs=ids.map(n=>"m02.north.cw-main.underpass.right."+n);
const input=base.geometry.parts.filter(p=>!shaft.geometry.removePartIds.includes(p.id)).concat(shaft.geometry.parts);
const old=input.filter(p=>IDs.includes(p.id));assert.equal(old.length,4);
const reshape=(old,rel)=>old.map(p=>{
 const a=p.vertices.map(q=>q.slice());
 // Closed stock strip corners [0,3] at first inner endpoint and
 // [4,7] at second inner endpoint. Keep face indices, outside backing
 // face, roof geometry, rail and floor, and all ground bytes identical.
 for(const [i,ii] of [[0,1],[3,2],[4,5],[7,6]]){
  const part=Number(p.id.split(".").at(-1)), taper=part===4&&i<4||part===7&&i>=4?0:1;
  const r=taper*rel/.42;
  for(const j of [0,2])a[i][j]+=r*(a[ii][j]-a[i][j]);
 }
 return {...p,vertices:a};
});
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const t=[];
for(let x=240;x<266;x++)for(let z=116;z<153;z++){
 const a=[x,height(x,z),z],b=[x,height(x,z+1),z+1],c=[x+1,height(x+1,z),z],d=[x+1,height(x+1,z+1),z+1];
 for(const [k,T] of [[0,[a,b,c]],[1,[b,d,c]]]){
  const c=shaft.geometry.terrainDiff.find(g=>g.cell[0]===x&&g.cell[1]===z&&g.triangleIndex===k);
  t.push(...(c?c.replaceWith:[T]));
 }
}
const skin=.022,hull=new R.Cuboid(1.70,(2.775-.352)/2,1.145);
function build(relief){
 const W=new R.World({x:0,y:0,z:0}), lookup=new Map();
 const grass=W.createCollider(nativeVertices(R,t));lookup.set(grass.handle,"stock terrain with already authorized shaft cut only");
 const rs=new Map((relief??[]).map(g=>[g.id,g]));
 for(const src of input){
  const p=rs.get(src.id)??src,C=p.vertices.reduce((r,q)=>r.map((x,i)=>x+q[i]/p.vertices.length),[0,0,0]);
  const F=W.createCollider(R.ColliderDesc.trimesh(Float32Array.from(p.vertices.flatMap(q=>q.map((v,i)=>v-C[i]))),Uint32Array.from(p.indices)).setTranslation(...C));
  lookup.set(F.handle,p.id);
 }
 W.step();return {W,lookup};
}
const position=q=>q.p.clone().addScaledVector(q.u,(2.775+.352)/2);
function query(W,M,a,b,skinM=skin){
 const count=Math.ceil(Math.abs(b-a)/.26),l=Math.abs(b-a);
 let checks=0;
 for(let j=1;j<=count;j++){
  const p=a+(b-a)*(j-1)/count,q=a+(b-a)*j/count,F=railFrame(line.at(p)),G=railFrame(line.at(q)),P=position(F),Q=position(G);
  const H=W.castShape(P,F.q,Q.clone().sub(P),hull,skinM,1,true);checks++;
  if(H)return {id:M.get(H.collider.handle),checks,sweepStart:p,sweepEnd:q,freeM:l*(j-1+H.time_of_impact)/count,overlap:false};
  const O=W.intersectionWithShape(Q,G.q,hull);checks++;
  if(O)return {id:M.get(O.handle),checks,sweepStart:p,sweepEnd:q,freeM:l*(j-1)/count,overlap:true};
 }
 return {id:null,freeM:l,checks};
}
function trial(relief){
 const {W,lookup:M}=build(relief),exact=[],detail=[],bad={}; let checks=0,count=0;
 const runs=[[5.99476,5.99476-1.25],[5.30070,5.30070-1.25]];
 for(const [a,b] of runs){exact.push({a,b,...query(W,M,a,b),zeroSkin:query(W,M,a,b,0)});}
 for(const speed of [.16965,.19495,1.15])for(const sign of [-1,1])for(let a=4.55;a<=8.20;a+=.026){
  const probe=Math.max(1.25,speed*.35+speed*speed/1.80+.85), b=Math.min(n-2.65,Math.max(2.65,a+sign*probe));
  const q=query(W,M,a,b);checks+=q.checks;count++;
  if(q.id){bad[q.id]=(bad[q.id]??0)+1;if(detail.length<6)detail.push({a,b,speed,sign,...q});}
 }
 const trueCaps=[[2.25,1.25],[n-2.25,n-1.25]].map(([a,b])=>query(W,M,a,b).id);
 const lay=[];
 for(const x of (relief??[]))for(const q of [.25,.50,.75]) {
 const lerp=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k), A=lerp(x.vertices[0],x.vertices[4],q),B=lerp(x.vertices[1],x.vertices[5],q),
  margin=Math.hypot(B[0]-A[0],B[2]-A[2]);assert(margin>=.21);
 const supportId=x.id.replace(".right.",".raft."), crownId=x.id.replace(".right.",".crown.");
 const mid=lerp(A,B,.5),Y=lerp(x.vertices[3],x.vertices[7],q)[1];
 const D={x:mid[0],y:mid[1]+.025,z:mid[2]},U={x:mid[0],y:Y-.11,z:mid[2]};
 const bot=W.castRay(new R.Ray(D,{x:0,y:-1,z:0}),.16,true,undefined,undefined,undefined,undefined,c=>M.get(c.handle)===supportId);
 const top=W.castRay(new R.Ray(U,{x:0,y:1,z:0}),.31,true,undefined,undefined,undefined,undefined,c=>M.get(c.handle)===crownId);
 assert(bot&&top,JSON.stringify({id:x.id,q,bot:!!bot,top:!!top}));
 lay.push({id:x.id,along:q,widthM:margin,footingGapM:bot.timeOfImpact,crownContactFromRayM:top.timeOfImpact});
 }
 W.free();return {exact,count,checks,bad,detail,trueCaps,lay};
}
const previous=trial(null),trials=[];
for(const amount of [.055]){
 const r=reshape(old,amount);
 try{const p=trial(r);trials.push({amount,proof:p,r});if(!Object.keys(p.bad).some(id=>IDs.includes(id))&&p.exact.every(p=>!IDs.includes(p.id)))break;}catch(e){trials.push({amount,error:e.message});}
}
const found=trials.find(t=>t.proof&&!Object.keys(t.proof.bad).some(id=>IDs.includes(id))&&t.proof.exact.every(p=>!IDs.includes(p.id)));
console.error(JSON.stringify({previous,trials:trials.map(({amount,proof,error})=>({amount,bad:proof?.bad,exact:proof?.exact,error}))}));
assert(previous.exact.every(p=>IDs.includes(p.id)), "must reproduce two real production positions");
assert(found,"four-wall relief did not clear the intact production shell");
assert(found.proof.trueCaps.every(p=>p?.includes("sealed.")));
const after=found.r;
const offset=[0,1,2,3];
const same=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const seq=[input.find(p=>p.id.endsWith(".right.3")),...after,input.find(p=>p.id.endsWith(".right.8"))];
let maxSeam=0;
for(let i=1;i<seq.length;i++)for(const j of offset)maxSeam=Math.max(maxSeam,same(seq[i-1].vertices[j+4],seq[i].vertices[j]));
assert(maxSeam<1e-9);
assert(after.every((x,i)=>[1,2,5,6].every(j=>same(x.vertices[j],old[i].vertices[j])===0)));
const {W,lookup}=build(after),globalCast={calls:0,byId:{}};
for(const direction of [-1,1])for(let a=2.70;a<n-2.70;a+=.02){
 const b=Math.max(2.65,Math.min(n-2.65,a+direction*Math.max(1.25,1.15*.35+1.15**2/1.80+.85)));
 const r=query(W,lookup,a,b);globalCast.calls++;
 if(r.id)globalCast.byId[r.id]=(globalCast.byId[r.id]??0)+1;
}
W.free();
assert(!Object.keys(globalCast.byId).some(x=>/\.right\.|\.left\./.test(x)),JSON.stringify(globalCast));

console.log(JSON.stringify({schema:"windstars.m02.north.underpass-wall-relief.v1",sources:{base:sourceSha,inspection:shaftSha,field:sha(read(field)),hostEvidence:"ad6c528 production93a6aa51 audited real reverse"},status:"Four local right panels reshaped at unchanged safety margin; real Web retest NOT RUN; caps remain locked.",geometry:{replacements:found.r,terrainDiff:[],removeRailParts:[],connectedWater:false,authority:false},proof:{orderedOuterFacesUnchanged:true,maxWallSeamGapM:maxSeam,fullInteriorHostMargin:globalCast,acceptedRadialReliefM:found.amount,minWallThicknessM:.42-found.amount,previous,current:found.proof,trials:trials.map(t=>({amount:t.amount,blocked:t.proof?.bad??null,error:t.error??null})),trueOccupiedEnvelope:{halfLengthM:1.70,halfWidthM:1.145,bottomM:.352,topM:2.775,safetyMarginM:.022,branchStepM:.26},notes:"Raw footing and crown meshes remain; feet layers retained; surface was not recut. Narrowing of wall into existing support zone only. Source native replay is not produced APK/Web acceptance."}})); 
}finally{await s.close();}
