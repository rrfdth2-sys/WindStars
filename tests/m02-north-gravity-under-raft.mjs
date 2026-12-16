import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {createServer} from "vite";
const [field,phase,pine,design,end]=process.argv.slice(2),sha=b=>createHash("sha256").update(b).digest("hex");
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
const from=(x,y,z)=>[start[0]+Q[0]*z,y,start[2]+Q[2]*z];
const modes=[["raw-center",0,0],["under-raft",1.20,0],["outer-north",0,3.15],["outer-south",0,-3.15]];
const reports=[];
for(const [mode,drop,lateral] of modes){
 const p0=from(0,start[1]-drop,lateral),dam=(p0[1]-target[1])/tee;
 const collision=[],protection=[];let minCover=Infinity,tests=0,hold=null;
 // Join the existing terminal along its original tangent, not as an acute elbow at its closed ring.
 for(let i=0;i<=Math.ceil(tee/.025);i++){
 const s=Math.min(i*.025,tee),t=s/tee,u=1-(t*t*(3-2*t));
 const p=[start[0]+delta[0]*s+Q[0]*lateral*u,start[1]+delta[1]*s-drop*u,start[2]+delta[2]*s+Q[2]*lateral*u], [x,y,z]=p,Y=geom(x,z),collider=hit(p,.218);
 if(collider) collision.push({s,p,id:ids.get(collider.handle)});
 if(!withinWorld(x,z)||((path(x,z)<2||reserved(x,z,.35))&&Y-y<1.42)||waters.surface(x,z,Y)||(Math.hypot(x-tree[0],z-tree[2])<=2.45&&Y-y<1.9)) protection.push({s,p,y:Y});
 minCover=Math.min(minCover,Y-y-.14);tests++;
 }
 // Test how the actual source could reach the collector, not just whether the bypass pipe itself is clear.
 for(let i=0;i<=150;i++){
 const p=start.map((x,k)=>x+(p0[k]-x)*i/150),collider=hit(p,.14);
 if(collider){hold={p,id:ids.get(collider.handle)};break;}
 }
 reports.push({mode,inlet:p0,outlet:target,offsetM:lateral,dropM:drop,nominalGrade:dam,minGrade:-delta[1]-drop*1.5/tee,tests,collisionCount:collision.length,first:collision[0]??null,last:collision.at(-1)??null,unique:[...new Set(collision.map(x=>x.id))],protectionCount:protection.length,firstProtection:protection[0]??null,minCover,hardIntake:hold});
}
assert(reports[0].collisionCount>0);
console.log(JSON.stringify({schema:"windstars.forge.north-gravity-under-raft.v1",reports,sources,terminalAsset:E.schema,stockIntakeNoEdit:true,earthworkCommitted:false,connected:false,realRain:"NOT RUN"},null,2));
}finally{await host.close();}
