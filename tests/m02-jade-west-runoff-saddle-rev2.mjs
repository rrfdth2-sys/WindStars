import {sub,add,mul} from "./m02-forge-runoff-kit.mjs";
import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const [field,originalFile,westFile,shortFile,pineFile]=process.argv.slice(2),json=x=>JSON.parse(read(x)),sha=x=>createHash("sha256").update(read(x)).digest("hex");
const districts=json(field);
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:"creekwind",start:districts.find(p=>p.id==="creekwind").start})};
const v=await createServer({configFile:false,define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"},server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]}});
try{


const {height,path,reserved}=await v.ssrLoadModule("/src/land.ts"),{waters}=await v.ssrLoadModule("/src/cartography/water/map.ts"),{withinWorld}=await v.ssrLoadModule("/src/cartography/active.ts");
assert.equal(sha(originalFile),"5be6f4de3936bf80bcde938f60964fd7723f57e8c402b53473caaea4227d530d");
assert.equal(sha(field),"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4");
const artifact=json(originalFile),R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const V=([x,y,z])=>({x,y,z}),Q={x:0,y:0,z:0,w:1},addCollider=(w,g)=>{
 const c=g.vertices.reduce((r,a)=>r.map((v,i)=>v+a[i]/g.vertices.length),[0,0,0]);
 return w.createCollider(R.ColliderDesc.trimesh(Float32Array.from(g.vertices.flatMap(a=>sub(a,c))),Uint32Array.from(g.indices)).setTranslation(...c));
};
const supports=artifact.geometry.parts.filter(a=>a.id.includes(".cradle."));
const sleeves=artifact.geometry.parts.filter(a=>a.role==="continuous-gravity-sleeve");
const selected=new Set(["north.cradle.0","north.cradle.1","north.cradle.2","jade.cradle.0","jade.cradle.1","jade.cradle.2"]);
const short=g=>g.id.split(".").slice(-3).join("."), outer=(g,i,j)=>g.vertices[i*32+16+((j+16)%16)], inner=(g,i,j)=>g.vertices[i*32+((j+16)%16)];
const changes=new Map(),footing=[];
for(const g of supports) {
 if(!selected.has(short(g)))continue;
 const name=short(g).split(".")[0],pipe=sleeves.find(a=>a.id.endsWith(name+".sleeve"));
 const j=Number(g.id.split(".").at(-1)),index=[3,Math.floor(pipe.poly.length*.56),pipe.poly.length-6][j];
 const low=Array.from({length:16},(_,k)=>k).sort((a,b)=>outer(pipe,index,a)[1]-outer(pipe,index,b)[1])[0];
 const base=Math.min(...g.vertices.map(a=>a[1]));
 // Three contiguous four-sector outer-shell ring panels form the
 // sloped crown of the stone footing; its entire upper bearing surface
 // shares the unchanged pipe's OUTER triangles, never its inside bore.
 const start=Math.max(0,index-2), end=Math.min(pipe.poly.length-1,index+3);
 const top=[], indices=[], n=5;
 for(let i=start;i<=end;i++)for(let j=-2;j<=2;j++)top.push(outer(pipe,i,low+j));
 const vertices=[...top,...top.map(([x,,z])=>[x,base,z])],N=top.length;
 const q=(a,b,c,d)=>indices.push(a,b,c,a,c,d);
 for(let i=0;i<end-start;i++)for(let j=0;j<4;j++){
  const a=i*n+j;q(a,a+n,a+n+1,a+1);q(N+a+1,N+a+n+1,N+a+n,N+a);
 }
 const ends=[];for(let j=0;j<n;j++)ends.push(j);
 for(let i=1;i<=end-start;i++)ends.push(i*n+n-1);
 for(let j=n-2;j>=0;j--)ends.push((end-start)*n+j);
 for(let i=end-start-1;i>=1;i--)ends.push(i*n);
 for(let i=0;i<ends.length;i++){const a=ends[i],b=ends[(i+1)%ends.length];q(b,a,a+N,b+N);}
 assert(top.every(([x,y,z])=>y>base+.015&&height(x,z)>base+.025&&height(x,z)<y-.015&&withinWorld(x,z)&&!reserved(x,z,.17)&&path(x,z)>=2&&!waters.surface(x,z,10.35)),g.id+" footing enters grade/protection");
 footage({id:g.id,index,interval:[start,end],sector:[low-2,low+2],groundingM:Math.min(...top.map(([x,,z])=>height(x,z)-base))});
 changes.set(g.id,{...g,vertices,indices});
}
function footage(v){footing.push(v);}
assert.equal(changes.size,6);
const parts=artifact.geometry.parts.map(g=>changes.get(g.id)??g);
const isFooting=g=>g.id.includes(".cradle.");
function test(parts){
 const w=new R.World({x:0,y:0,z:0}),ids=new Map();
 for(const g of parts.filter(g=>isFooting(g)||g.role==="continuous-gravity-sleeve")){const c=addCollider(w,g);ids.set(c.handle,g.id);}
 w.step();const hits=[],positiveSupport=[],blocks=[];let poses=0;
 for(const pipe of sleeves){
  const pName=pipe.id.split(".").at(-2);
  for(let j=0;j<pipe.poly.length-1;j++)for(const f of [0,.25,.5,.75,1])for(const radius of [0,.41,.76,.89])for(let a=0;a<(radius?16:1);a++){
   const center=add(pipe.poly[j],mul(sub(pipe.poly[j+1],pipe.poly[j]),f));
   const u=add(inner(pipe,j,a),mul(sub(inner(pipe,j+1,a),inner(pipe,j,a)),f));
   const p=add(center,mul(sub(u,center),radius));poses++;
   w.intersectionsWithShape(V(p),Q,new R.Ball(radius===0?.027:.007),collider=>{
    hits.push({pipe:pName,j,f,radius,p,id:ids.get(collider.handle)});return true;
   },undefined,undefined,undefined,undefined,c=>ids.get(c.handle)?.includes(".cradle."));
  }
  for(const f of footing.filter(f=>f.id.includes("."+pName+"."))){
   let rays=0,min=Infinity,max=0;
   for(let i=f.interval[0];i<f.interval[1];i++)for(let a=f.sector[0];a<f.sector[1];a++){
    const C=mul(add(add(outer(pipe,i,a),outer(pipe,i+1,a)),outer(pipe,i+1,a+1)),1/3);
    const source=V(add(C,[0,.004,0]));
    const hit=w.castRay(new R.Ray(source,{x:0,y:-1,z:0}),.012,true,undefined,undefined,undefined,undefined,c=>ids.get(c.handle)===f.id);
    if(hit){min=Math.min(min,hit.timeOfImpact-.004);max=Math.max(max,hit.timeOfImpact-.004);rays++;}
   }
   positiveSupport.push({id:f.id,rays,minGapM:min===Infinity?null:min,maxGapM:max,expected:(f.interval[1]-f.interval[0])*4});
  }
  const P=pipe.poly[8],c=w.createCollider(R.ColliderDesc.ball(.094).setTranslation(...P));w.step();
  const hit=w.intersectionWithShape(V(P),Q,new R.Ball(.027),undefined,undefined,undefined,undefined,h=>h.handle===c.handle);assert(hit);
  w.removeCollider(c,false);w.step();blocks.push({pipe:pName,blockedByInsertedRealPlug:true});
 }
 w.free();return {poses,hitCount:hits.length,firstHits:hits.slice(0,6),byId:Object.fromEntries([...new Set(hits.map(h=>h.id))].map(id=>[id,hits.filter(h=>h.id===id).length])),positiveSupport,blocks};
}
const before=test(artifact.geometry.parts),after=test(parts);
console.error(JSON.stringify({before:before.byId,after:after.byId,support:after.positiveSupport}));
assert([...selected].every(id=>Object.keys(before.byId).some(x=>x.endsWith(id))));
assert(after.hitCount===0,"new inner volume blocked");
assert(after.positiveSupport.every(v=>v.rays===v.expected&&v.maxGapM<.002), "pipe not mechanically seated on actual saddle triangles");
const absenceId=[...changes.keys()][0],without=test(parts.filter(p=>p.id!==absenceId));
assert(without.positiveSupport.find(p=>p.id===absenceId)?.rays===0,"missing bearing stability control");
assert.deepEqual([westFile,shortFile,pineFile].map(sha),Object.values(artifact.sources).slice(1));
const west=json(westFile).geometry,bore=json(shortFile).rail,pine=json(pineFile).geometry;
const rev=edges=>edges.slice().reverse().map(p=>({...p,points:p.points.slice().reverse()}));
const {compileFixedRailLane}=await v.ssrLoadModule("/src/cartography/rail-line.ts");
const {railFrame}=await v.ssrLoadModule("/src/cartography/rail-volume.ts");
const line=compileFixedRailLane("main",[...west.edges,...rev(bore.edges),...rev(pine.edges)],.16,6,0);
const clearance=new R.World({x:0,y:0,z:0}), set=new Map(), cabin=new R.Cuboid(1.70,(2.56-.352)/2,1.145),mid=q=>q.p.clone().addScaledVector(q.u,(2.56+.352)/2);
for(const a of parts){const c=addCollider(clearance,a);set.set(c.handle,a.id);}
clearance.step();
let casts=0;for(const d of [1,-1])for(let i=0,n=Math.ceil(line.lengthM/.22);i<n;i++){
 const a=(d===1?i:n-i)*line.lengthM/n,b=a+d*line.lengthM/n,F=railFrame(line.at(a)),G=railFrame(line.at(b)),P=mid(F),Q=mid(G);
 const obstruction=clearance.castShape(P,F.q,Q.clone().sub(P),cabin,.022,1,true)?.collider??clearance.intersectionWithShape(Q,G.q,cabin);
 assert(!obstruction,JSON.stringify({a,d,id:set.get(obstruction?.handle)}));casts++;
}
clearance.free();
const jsonBytes=g=>createHash("sha256").update(JSON.stringify(g)).digest("hex");
const unchanged=artifact.geometry.parts.filter(g=>!changes.has(g.id));
const receipt={proof:{before,after,footing,missingSaddleControl:{id:absenceId,rays:0},unchangedVehicleEnvelopeReverified:{casts,obstructions:0}},beforePartsCount:artifact.geometry.parts.length,unchangedCount:unchanged.length,unchangedSHA256:jsonBytes(unchanged),replacements:[...changes.values()],scope:"Isolated exact production-input mesh collider regression only. No water source or S4; real in-game rain, wet admission and release NOT RUN.",previousArtifactSHA256:sha(originalFile),fieldSHA256:sha(field)};
console.log(JSON.stringify(receipt));
}finally{await v.close()}
