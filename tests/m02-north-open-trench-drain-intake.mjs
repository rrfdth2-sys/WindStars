import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {createServer} from "vite";
const [field,phase,pine,design,end,gap]=process.argv.slice(2),sha=b=>createHash("sha256").update(b).digest("hex");
const rows=[field,phase,pine,design,end].map(p=>[p,read(p)]), sources=rows.map(([p,b])=>[p.split("/").at(-1),sha(b)]);
assert.deepEqual(sources.map(x=>x[1]),[
"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4",
"d2ccd83c79ebecd6df6f59ccd29c0961bd2102e0391c7f603a66bf2f463ea495",
"de59faea7ca3807e446881b45f65275c492ad406cc42148949ea82394454fae2",
"e661bb6bec147e6296a210e1247601dc903b2ee7550b8b41523a4f75f9504a23",
"5b53e13de5fc6933466684e1e190658dd87c2ba143e6bd8fc93e82563433cad8"]);
const [D,A,B,S,E]=rows.map(([,b])=>JSON.parse(b));
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:"creekwind",start:D.find(p=>p.id==="creekwind").start})};
const host=await createServer({configFile:false,logLevel:"error",appType:"custom",server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
try{
const {height,path,reserved}=await host.ssrLoadModule("/src/land.ts");
const {waters}=await host.ssrLoadModule("/src/cartography/water/map.ts");
const {withinWorld}=await host.ssrLoadModule("/src/cartography/active.ts");
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const w=new R.World({x:0,y:0,z:0}),ids=new Map();
for(const e of [...A.geometry.segments,...B.geometry.segments])for(const p of e.parts){
 const f=Float32Array.from(p.vertices.flat()),c=[0,0,0];for(let n=0;n<f.length;n++)c[n%3]+=f[n]/(f.length/3);
 ids.set(w.createCollider(R.ColliderDesc.trimesh(f.map((x,i)=>x-c[i%3]),Uint32Array.from(p.indices),R.TriMeshFlags.FIX_INTERNAL_EDGES).setTranslation(...c)).handle,p.id);
}
w.step();
const start=[S.drain.from[0],S.drain.proposedPipeAxisY,S.drain.from[2]], mouth=S.drain.sites[0].xyz;
const n=Math.hypot(mouth[0]-start[0],mouth[2]-start[2]),delta=mouth.map((x,i)=>(x-start[i])/n),tee=38.76,target=mouth.map((x,i)=>x-delta[i]*3.24),Q=[-delta[2],0,delta[0]];
const V=([x,y,z])=>({x,y,z}),quat={x:0,y:0,z:0,w:1};
const tree=[270.103,27.988,103.561];
const hit=(p,r)=>w.intersectionWithShape(V(p),quat,new R.Ball(r));
const geom=(x,z)=>{const a=Math.floor(x),b=Math.floor(z),i=x-a,j=z-b,h0=height(a+1,b),h1=height(a,b+1);return i+j<=1?(1-i-j)*height(a,b)+i*h0+j*h1:(i+j-1)*height(a+1,b+1)+(1-i)*h1+(1-j)*h0};
const raw=read(gap);assert.equal(sha(raw),"e7e627f3ce5fb4e03b1b7c2c0cbdf4c68d89217b6413a06ad82375a6d8612f1d");
const G=JSON.parse(raw).geometry, floor=G.parts.find(p=>p.id.endsWith(".gutter.floor.0"));
const edge=[floor.vertices[2],floor.vertices[3],floor.vertices[6],floor.vertices[7]].sort((a,b)=>a[1]-b[1]);
const y0=Math.min(...floor.vertices.filter(p=>p[1]>Math.min(...floor.vertices.map(x=>x[1]))+.041).map(x=>x[1]));
const side0=floor.vertices.filter(p=>Math.abs(p[1]-y0)<1e-8);assert.equal(side0.length,2);
const invert=side0[0].map((x,i)=>(x+side0[1][i])*.5), dest=[start[0]+Q[0]*3.15,start[1],start[2]+Q[2]*3.15];
const hitIds=new Map(ids);
for(const p of G.parts){
 const f=Float32Array.from(p.vertices.flat()),c=[0,0,0];for(let n=0;n<f.length;n++)c[n%3]+=f[n]/(f.length/3);
 hitIds.set(w.createCollider(R.ColliderDesc.trimesh(f.map((x,i)=>x-c[i%3]),Uint32Array.from(p.indices),R.TriMeshFlags.FIX_INTERNAL_EDGES).setTranslation(...c)).handle,p.id);
}
w.step();
const distance=Math.hypot(dest[0]-invert[0],dest[2]-invert[2]);
const impacts=[],profile=[];
for(let s=0;s<=distance;s+=.025){
 const t=s/distance,p=invert.map((x,i)=>x+(dest[i]-x)*t+(i===1?.18*(1-t):0));
 const [x,y,z]=p, r=w.intersectionsWithShape(V(p),quat,new R.Ball(.14),c=>{impacts.push({s,p,id:hitIds.get(c.handle)});return true;});
 if(profile.length===0||s-profile.at(-1).s>=.25)profile.push({s,p,solidTerrainCoverM:geom(x,z)-y,water:!!waters.surface(x,z,geom(x,z)),protectedGround:path(x,z)<2||reserved(x,z,.35)});
}
const impactGroups=Object.groupBy(impacts,d=>d.id);
console.log(JSON.stringify({schema:"windstars.forge.north-open-trench-drain-intake.audit.v1",scope:"Only nearest real gutter0 low end. Surface cannot be credited as existing trench or support. No changes authorised to the pinned shell.",sources:[...sources,[gap.split("/").at(-1),sha(raw)]],existingGutter:floor.id,exactInvert:invert,toProposedNorthPipe:dest,distanceM:distance,gravityDropM:invert[1]-dest[1],corner:[[...side0]],actualMeshHits:Object.entries(impactGroups).map(([id,h])=>({id,count:h.length,first:h[0],last:h.at(-1)})),terrainProfile:profile,earthwork:false,collectorBuilt:false,public:false,rain:"NOT RUN"},null,2));
}finally{await host.close();}
