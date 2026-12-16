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
const [,,, ,oldFile,phaseFile,coreFile,shaftFile,wallFile,deckFile]=process.argv;
const old=json(oldFile).geometry,phase=json(phaseFile).geometry,core=json(coreFile).geometry,shaft=json(shaftFile).geometry,walls=json(wallFile).geometry,decks=json(deckFile).geometry;
assert.deepEqual([oldFile,phaseFile,coreFile,shaftFile,wallFile,deckFile].map(p=>sha(read(p))),[
 "6bddb54e1feefca8ebd6c7bc1d77f8cdcf2c82f8d8491fee76c01a95077cdc45","d2ccd83c79ebecd6df6f59ccd29c0961bd2102e0391c7f603a66bf2f463ea495",
 "67bce9df85788f83d8b9683dc9ccfe59c17e25ef262c529c6c387c96fcd55795","b047b513f3d077bcfe599e070b984d323dd9af43545631cd6f8f467b4e2e4fe7",
 "0e8bac45b75eca3d2decdfae2b43e5f86ceaf7e69ab4888fa8b8a81f5b2147ae","ac7b0af6be48a6a16913deea1ebf85c5421b3226b877eef6e10235ed06259974"]);
const {compileFixedRailLane}=await s.ssrLoadModule("/src/cartography/rail-line.ts");
const {railFrame}=await s.ssrLoadModule("/src/cartography/rail-volume.ts");
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const [first,second,third,fourth]=phase.segments,axis=first.ports[0].tangent.map(v=>-v),anchor=first.ports[0].position;
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), sub=(a,b)=>a.map((x,i)=>x-b[i]),lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t), plane=q=>(q[0]-anchor[0])*axis[0]+(q[2]-anchor[2])*axis[2];
const oldLen=compileFixedRailLane("main",old.edges,.16,6,0).lengthM;
const L=oldLen-8.6,original=old.edges[0],t=L/oldLen,S=original.points;
const a=lerp(S[0],S[1],t),b=lerp(S[1],S[2],t),c=lerp(S[2],S[3],t),d=lerp(a,b,t),e=lerp(b,c,t),j=lerp(d,e,t);
assert(Math.hypot(...sub(anchor,j))<1e-6);
const clippedEdge={...original,points:[S[0],a,d,anchor]};
const edits=[],out=[];
for(const p of old.parts){
 const pos=p.vertices.map(plane);
 if(Math.max(...pos)<=1e-7){out.push(p);continue;}
 if(Math.min(...pos)>=-1e-7){edits.push({id:p.id,action:"isolate-suffix"});continue;}
 assert(p.vertices.length===8&&pos.slice(0,4).every(q=>q<0)&&pos.slice(4).every(q=>q>0),p.id);
 const vertices=p.vertices.slice(0,4);
 for(let i=0;i<4;i++)vertices.push(lerp(p.vertices[i],p.vertices[4+i],-pos[i]/(pos[4+i]-pos[i])));
 const replacement={...p,vertices};edits.push({id:p.id,action:"trim-at-handoff-plane",replacement});out.push(replacement);
}
let furthestTerrain=-Infinity;
for(const e of old.cut.patch)for(const i of [0,1])for(const j of [0,1])furthestTerrain=Math.max(furthestTerrain,plane([e.cell[0]+i,0,e.cell[1]+j]));
assert(furthestTerrain<-.50,"no old surface triangle may be replaced in trimmed suffix");
const patches=new Map();
for(const q of [...old.cut.patch,...shaft.terrainDiff]){const k=q.cell.join(",")+":"+q.triangleIndex;assert(!patches.has(k));patches.set(k,q.replaceWith);}
const coreReplace=new Map(walls.replacements.map(p=>[p.id,p])),shaftReplace=new Map(decks.replacements.map(p=>[p.id,p]));
const centerParts=core.parts.filter(p=>!shaft.removePartIds.includes(p.id)).map(p=>coreReplace.get(p.id)??p).concat(shaft.parts.map(p=>shaftReplace.get(p.id)??p));
const activeParts=[...out,...first.parts,...second.parts,...centerParts,...third.parts,...fourth.parts];
const trialCaps=[first.ports[0].cap,first.ports[1].cap,second.ports[0].cap,second.ports[1].cap,
  "m02.north.cw-main.underpass.sealed.0","m02.north.cw-main.underpass.sealed.1",third.ports[0].cap,third.ports[1].cap,fourth.ports[0].cap];
assert(trialCaps.length===9&&trialCaps.every(id=>activeParts.some(q=>q.id===id)));
const keepEastCap=fourth.ports[1].cap;
const groups=[[clippedEdge],first.edges,second.edges,core.edges,third.edges,fourth.edges];
const line=compileFixedRailLane("main",groups.flat(),.16,6,0), roads=districts.flatMap(d=>d.ways).find(w=>w.id==="cw-main");
const absolute=[];
for(let i=1;i<groups.length;i++){
 const r=line.edges[groups.slice(0,i).flat().length];absolute.push(r.s0);}
const localTerrain=[];
for(let x=221;x<=266;x++)for(let z=94;z<=154;z++){
 const a=[x,height(x,z),z],b=[x,height(x,z+1),z+1],c=[x+1,height(x+1,z),z],d=[x+1,height(x+1,z+1),z+1];
 for(const [i,tri] of [[0,[a,b,c]],[1,[b,d,c]]])localTerrain.push(...(patches.get(x+","+z+":"+i)??[tri]));
}
const V=([x,y,z])=>({x,y,z}),body=new R.Cuboid(1.70,(2.775-.352)/2,1.145),place=q=>q.p.clone().addScaledVector(q.u,(2.775+.352)/2);
function check(uncut=false){
 const w=new R.World({x:0,y:0,z:0}),ids=new Map(),heads=new Set();
 const real=w.createCollider(nativeVertices(R,localTerrain));ids.set(real.handle,"stock-terrain");
 const source=(uncut?activeParts.filter(p=>!out.includes(p)).concat(old.parts):activeParts).filter(p=>!trialCaps.includes(p.id));
 for(const p of source){
  const c=p.vertices.reduce((s,q)=>s.map((x,i)=>x+q[i]/p.vertices.length),[0,0,0]),h=w.createCollider(R.ColliderDesc.trimesh(Float32Array.from(p.vertices.flatMap(p=>p.map((x,i)=>x-c[i]))),Uint32Array.from(p.indices)).setTranslation(...c));
  ids.set(h.handle,p.id);if(p.role==="running-head"||p.role==="rail-head")heads.add(h.handle);
 }
 w.step();
 const supported=[];
 for(const s of absolute){
  let rays=0,missing=0,maxError=0,owners=new Set();
  for(const off of [-.10,-.06,-.025,.025,.06,.10])for(const a of [-.53,.53]){
   const f=railFrame(line.at(s+off)),p=f.p.clone().addScaledVector(f.right,a);p.y+=.38;
   const g=w.castRay(new R.Ray(p,{x:0,y:-1,z:0}),.36,true,undefined,undefined,undefined,undefined,p=>heads.has(p.handle));
   rays++;if(!g)missing++;else{maxError=Math.max(maxError,Math.abs(g.timeOfImpact-.174));owners.add(ids.get(g.collider.handle));}
  }
  supported.push({s,rays,missing,maxError,owners:[...owners]});
 }
 const trace=(a,b)=>{
  const n=Math.ceil(Math.abs(b-a)/.26);
  for(let i=0;i<n;i++){
   const p=a+(b-a)*i/n,q=a+(b-a)*(i+1)/n,F=railFrame(line.at(p)),G=railFrame(line.at(q)),A=place(F),B=place(G);
   const h=w.castShape(A,F.q,B.clone().sub(A),body,.022,1,true)?.collider??w.intersectionWithShape(B,G.q,body);
   if(h)return ids.get(h.handle);
  }return null;
 };
 const hits={},samples=[];let sweeps=0;
 for(const s of absolute){
  for(const g of [-1,1])for(let f=-2.15;f<=2.151;f+=.12){
   const a=s+f,b=a+g*1.92,h=trace(a,b);if(h){hits[h]=(hits[h]??0)+1;if(samples.length<10)samples.push({a,b,h});}sweeps++;
  }
 }
 const guard=trace(line.lengthM-2.2,line.lengthM-1.03);
 let roadN=0,roadMissing=0,oldSurfaceErrorM=0;
 for(const p of roads.points.filter(p=>p[0]>=251&&p[0]<259)){
  const [x,,z]=p,H=mesh(x,z);
  const cast=w.castRay(new R.Ray({x,y:64,z},{x:0,y:-1,z:0}),64,true);
  roadN++;if(!cast||cast.collider.handle!==real.handle)roadMissing++;else oldSurfaceErrorM=Math.max(oldSurfaceErrorM,Math.abs(64-cast.timeOfImpact-H));
 }
 w.free();return {uncut,supported,sweeps,hits,samples,guard,roadN,roadMissing,oldSurfaceErrorM};
}
const candidate=check(false),uncut=check(true);
console.error(JSON.stringify({candidate,uncut,trimmed:edits.length,existingTerrainMaxM:furthestTerrain}));
assert(Object.keys(candidate.hits).length===0&&candidate.supported.every(p=>p.missing===0&&p.maxError<.004)&&candidate.roadMissing===0&&candidate.guard===keepEastCap);
assert(Object.keys(uncut.hits).some(k=>k.startsWith("m02.mid-ridge-east.")));
console.log(JSON.stringify({schema:"windstars.m02.north.phase1.reversible-splice.v1",status:"Original archived intact; independent proposed predecessor trim and junction test only, all real route gates remain locked",source:{preciseBatch:sha(read(phaseFile)),oldRidge:sha(read(oldFile)),center:sha(read(coreFile)),wall:sha(read(wallFile)),platform:sha(read(deckFile)),shaft:sha(read(shaftFile))},
geometry:{id:"m02.mid-ridge-east.north-splice-only",predecessorReplacement:{edge:clippedEdge,parts:edits,retainedWithoutModification:out.length-edits.filter(e=>e.replacement).length,sourceCutPatch:"retain byte-for-byte",terrainDiff:[],approvedSurfaceMoved:false},closedExternalCap:keepEastCap,interiorFixtureCapOmissionsOnly:trialCaps,routeAuthority:false},proof:{originalLengthM:oldLen,removedTailM:8.6,remainingOldTerrainClearsNewPortByM:-furthestTerrain,lengthWithExistingCoreAndRetainedRidgeM:line.lengthM,spliceChainage: absolute,realPositive:candidate,oldUntrimmedNegative:uncut,clearedToMountWithoutStops:false}}));
}finally{await s.close();}
