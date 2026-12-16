import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const sha=b=>createHash("sha256").update(b).digest("hex");
const json=p=>JSON.parse(read(p));
const [field,candidateFile]=process.argv.slice(2);
assert(field&&candidateFile,"usage: node tests/m02-s43-farm-bypass-build.mjs <pinned districts.json> <s43 survey geometry> <north elbow candidate.json>");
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
const old=json(process.argv[4]).geometry, bridge=json(process.argv[5]).geometry;
assert.equal(sha(read(process.argv[4])),"6db213e41fac57d7c1597ab0b6c0f91e8495435cec546f80acd4a19509d9cb13");
assert.equal(sha(read(process.argv[5])),"421da8a3a4526b1f79ec03d13e358dc99b7295e5e4ea015f3f230a74824fa5c7");
const {compileFixedRailLane}=await s.ssrLoadModule("/src/cartography/rail-line.ts");
const lane=compileFixedRailLane("main",bridge.edges,.16,6,0),end=lane.lengthM-1.76,P=lane.at(0).position,T=lane.at(0).tangent,n=Math.hypot(T[0],T[2]),ux=T[0]/n,uz=T[2]/n;
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const box=new R.Cuboid(1.722,1.145,1.167),yaw=-Math.atan2(uz,ux)/2,worldRot={x:0,y:Math.sin(yaw),z:0,w:Math.cos(yaw)},identity={x:0,y:0,z:0,w:1};
const asv=a=>({x:a[0],y:a[1],z:a[2]});
function run(mode, obstacle=false){
 const isStation=mode==="station-local", byM=mode==="per-piece-centroid", isCritical=mode==="world-centered-but-unrotated";
 const coord=([x,y,z])=>isStation?[(x-P[0])*ux+(z-P[2])*uz,y-P[1],-(x-P[0])*uz+(z-P[2])*ux]:isCritical?[x-P[0],y-P[1],z-P[2]]:[x,y,z];
 const rot=isStation?identity:worldRot;
 const world=new R.World({x:0,y:0,z:0}),own=new Map();
 for(const p of [...old.parts,...bridge.parts]){
  const coords=p.vertices.map(coord), ctr=byM?coords.reduce((r,a)=>r.map((u,i)=>u+a[i]/coords.length),[0,0,0]):[0,0,0];
  const mesh=R.ColliderDesc.trimesh(Float32Array.from(coords.flatMap(q=>q.map((v,i)=>v-ctr[i]))),Uint32Array.from(p.indices)).setTranslation(...ctr);
  own.set(world.createCollider(mesh).handle,p.id);
 }
 if(obstacle){
  const a=lane.at(5).position; a[1]+=1.05;
  const h=world.createCollider(R.ColliderDesc.cuboid(.3,.6,.3).setTranslation(...coord(a)));own.set(h.handle,"real-test-stop");
 }
 world.step();const hits=[];
 for(let dir of [-1,1])for(let i=0;i<112;i++){
  const a=(dir===1?i:112-i)*end/112,b=a+dir*end/112,from=lane.at(a).position,to=lane.at(b).position;from[1]+=1.63;to[1]+=1.63;const A=coord(from),B=coord(to);
  const hit=world.castShape(asv(A),rot,asv(B.map((v,i)=>v-A[i])),box,.022,1,true);
  if(hit)hits.push({dir,a,toi:hit.time_of_impact,owner:own.get(hit.collider.handle),w2:hit.witness2});
 }
 world.free();return {mode,obstacle,cases:224,hits:hits.length,first:hits[0],ownerSet:[...new Set(hits.map(q=>q.owner))]};
}
const a=["world-global-vertices","world-centered-but-unrotated","station-local","per-piece-centroid"].map(m=>run(m));
const b=run("per-piece-centroid",true);
assert(b.ownerSet.includes("real-test-stop"),"real added obstruction must still block");
console.log(JSON.stringify({baseline:sha(read(process.argv[5])),reported:[...a,b],notes:"Exact indices and world dimensions; absolute vertices and same vertices rebased per real collider origin are separate tests. This does not run game streaming or other world colliders."},null,2));
}finally{await s.close()}
