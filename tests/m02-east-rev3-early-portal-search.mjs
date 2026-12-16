import {subtractCells,strip,nativeVertices} from "./m02-forge-portal-mesh.mjs";
import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const sha=b=>createHash("sha256").update(b).digest("hex");
const json=p=>JSON.parse(read(p));
const [field,candidateFile,midFile,bridgeFile,loftFile]=process.argv.slice(2);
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



const M=json(process.argv[4]).geometry.sockets[1],E=json(process.argv[5]).geometry.sockets[1];
assert.equal(sha(read(process.argv[5])),"6269ae0a1f6fe97f62c2e3fe63ca0c407310a2807d2cec982eb3832b1b46cc21");
const layout=json("studio/examples/creekwind-layout.json");
const roots=districts.find(d=>d.id==="creekwind").features.filter(o=>o.solid).map(o=>({id:o.id,x:o.points[0][0],z:o.points[0][2],r:.35*(o.scale??1)+.35}));

const A=6.55, off=4.10, H0=Math.atan2(M.tangent[2],M.tangent[0]),H1=Math.atan2(E.tangent[2],E.tangent[0]);
const pos0=[M.position[0]-off*M.tangent[0],M.position[1]-off*M.tangent[1],M.position[2]-off*M.tangent[2]], pos1=[...E.position];
const dims=[];
for(const q of layout.plots){
 if(q.id==="cw-loft")continue;
 const e=layout.envelopes[q.model],t=q.yaw*Math.PI/180;dims.push({id:q.id,mode:"house",x:q.center[0],z:q.center[1],X:e.visibleX+.45,Z:e.visibleZ+.45,c:Math.cos(t),s:Math.sin(t)});
}
for(const q of layout.reserves)dims.push({id:q.id,mode:"circle",x:q.center[0],z:q.center[1],r:q.radius+.35});
const obs=json("src/world/plots.json");for(const [i,[x,z,k]] of obs.stones.entries())if(x>239&&x<352&&z>79&&z<158&&k>.9)dims.push({id:"stone."+i,mode:"stock",x,z,r:.8*k+.12,lo:height(x,z)-1,hi:height(x,z)+.78*k});
for(const o of roots)dims.push({id:o.id,mode:"stock",x:o.x,z:o.z,r:o.r,lo:height(o.x,o.z),hi:height(o.x,o.z)+6});
const realWays=districts.flatMap(d=>d.ways).flatMap(w=>w.points.slice(1).flatMap((b,i)=>{const a=w.points[i];if(a[3]!=="L0"||b[3]!=="L0")return [];if(Math.max(a[0],b[0])<240||Math.max(a[2],b[2])<80)return [];
 const dx=b[0]-a[0],dz=b[2]-a[2];return [{id:w.id,w:w.width/2+.30,a,b,dx,dz,n:dx*dx+dz*dz,x:(a[0]+b[0])/2,z:(a[2]+b[2])/2}];
}));
const bins=(input)=>{const M=new Map();for(const a of input){const x=Math.floor(a.x/6),z=Math.floor(a.z/6);const k=x+":"+z;(M.get(k)??new Set()).add(a);if(!M.has(k))M.set(k,new Set([a]));}return M};
const objectBins=bins(dims), wayBins=bins(realWays),near=(m,x,z)=>{let a=[];const p=Math.floor(x/6),q=Math.floor(z/6);for(let i=p-1;i<=p+1;i++)for(let j=q-1;j<=q+1;j++)a.push(...(m.get(i+":"+j)??[]));return a};
assert.equal(sha(read(loftFile)),"aeec7c41d2c03b1308a59cd4e84f3f9057059f697f24097debe98229d5b77167");
const THREE=await import("three"),RAPIER=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await RAPIER.init();
const V=THREE.Vector3,Q=THREE.Quaternion,G=THREE.Matrix4,up=new V(0,1,0),loftWorld=new RAPIER.World({x:0,y:0,z:0});
const B=read(loftFile),m0=B.readUInt32LE(12),gl=JSON.parse(B.subarray(20,20+m0)),bin=28+m0,prim=gl.meshes[0].primitives[0],pa=gl.accessors[prim.attributes.POSITION],ia=gl.accessors[prim.indices];
assert(ia.count===37*36&&pa.componentType===5126&&[5123,5125].includes(ia.componentType));
const offset=r=>bin+(r.byteOffset??0)+(gl.bufferViews[r.bufferView].byteOffset??0);
const readIndex=j=>ia.componentType===5125?B.readUInt32LE(offset(ia)+j*4):B.readUInt16LE(offset(ia)+j*2);
const vertex=j=>new V(...[0,1,2].map(i=>B.readFloatLE(offset(pa)+readIndex(j)*12+i*4)));
const base=new Q().setFromAxisAngle(up,-84*Math.PI/180),origin=new V(326,17.745,107),loftIndex=new Map();
for(let i=0;i<ia.count;i+=36){
 const A=vertex(i),X=vertex(i+1).sub(A),Y=vertex(i+5).sub(A),Z=A.clone().sub(vertex(i+7)),L=[X.length(),Y.length(),Z.length()];
 const C=A.clone().addScaledVector(X,.5).addScaledVector(Y,.5).addScaledVector(Z,-.5).applyQuaternion(base).add(origin);
 const q=base.clone().multiply(new Q().setFromRotationMatrix(new G().makeBasis(X.normalize(),Y.normalize(),Z.normalize())));
 const c=loftWorld.createCollider(RAPIER.ColliderDesc.cuboid(...L.map(a=>a/2)).setTranslation(...C.toArray()).setRotation(q));
 loftIndex.set(c.handle,i/36);
}
loftWorld.step();
const loaded=new RAPIER.Cuboid(1.242,(2.54-.352)/2+.022,.682);
const book=new Map();
function env(x,z){
 const p=Math.round(x*4),q=Math.round(z*4),K=p+":"+q,was=book.get(K);if(was)return was;
 x=p/4;z=q/4;const h=mesh(x,z),obs=near(objectBins,x,z).filter(o=>{const X=x-o.x,Z=z-o.z;return o.mode==="house"?Math.abs(X*o.c-Z*o.s)<o.X&&Math.abs(X*o.s+Z*o.c)<o.Z:Math.hypot(X,Z)<o.r;});
 const roads=near(wayBins,x,z).filter(o=>o.n>1e-8).flatMap(o=>{const u=Math.min(1,Math.max(0,((x-o.a[0])*o.dx+(z-o.a[2])*o.dz)/o.n));const d=Math.hypot(x-o.a[0]-u*o.dx,z-o.a[2]-u*o.dz);return d<o.w?[{id:o.id,y:o.a[1]+u*(o.b[1]-o.a[1])}]:[];});
 const ans={h,out:!withinWorld(x,z),water:!!waters.surface(x,z,10.35),obs,roads,reserved:reserved(x,z,.25)};
 book.set(K,ans);return ans;
}
function evaluate(x,y,z,h,strict=false){
 let score=0;
 if(Math.hypot(x-326,z-107)<10){
  const orientation={x:0,y:Math.sin(-h/2),z:0,w:Math.cos(-h/2)};
  const hit=loftWorld.intersectionWithShape({x,y:y+(2.54+.352)/2,z},orientation,loaded);
  if(hit)return [Infinity,"native cw-loft."+loftIndex.get(hit.handle)];
 }
 for(const w of (strict?[-1.81,-1.35,-.9,-.45,0,.45,.9,1.35,1.81]:[-1.81,-.91,0,.91,1.81])){
  const X=x-w*Math.sin(h),Z=z+w*Math.cos(h),q=env(X,Z);
  if(q.out||q.water)return [Infinity,q.out?"outside":"S4"];
  for(const o of q.obs){
   if(o.mode==="stock"){if(y+3.47>o.lo-1.3&&y-.7<o.hi+.3)return [Infinity,o.id];}
   else if(o.mode==="house")return [Infinity,o.id];
   else if(y+3.47>q.h-1.3&&y-.7<q.h+2.6)return [Infinity,o.id];
  }
  for(const road of q.roads)
   if(y+3.49>Math.min(road.y,q.h)-1.25&&y-.63<Math.max(road.y,q.h)+2.40)return [Infinity,road.id];
  if(q.reserved&&!q.roads.length&&!q.obs.length&&Math.hypot(X-326,Z-107)>7&&y+3.65>q.h-1.25&&y-.67<q.h+2.4)return [Infinity,"other protected footprint"];
  const gap=y-q.h;score+=gap<0?.07*Math.min(10,-gap):.065*gap;
 }
 return [score/5,null];
}
const wrap=t=>Math.atan2(Math.sin(t),Math.cos(t)),tow=(l,r)=>Math.atan2(r.z-l.z,r.x-l.x);
const defaultStart={x:pos0[0],y:pos0[1],z:pos0[2],h:H0,g:M.tangent[1]/Math.hypot(M.tangent[0],M.tangent[2])},defaultEnd={x:pos1[0],y:pos1[1],z:pos1[2],h:wrap(H1+Math.PI),g:-E.tangent[1]/Math.hypot(E.tangent[0],E.tangent[2])};
const reverse=n=>({...n,h:wrap(n.h+Math.PI),g:-n.g}),reverseSearch=process.argv.includes("--reverse");
const n0=reverseSearch?reverse(defaultEnd):defaultStart,n1=reverseSearch?reverse(defaultStart):defaultEnd;
const fwd=(node,dx,k,g)=>{
 const D=dx*k,h=node.h+D,x=k?node.x+(Math.sin(h)-Math.sin(node.h))/k:node.x+dx*Math.cos(node.h),z=k?node.z-(Math.cos(h)-Math.cos(node.h))/k:node.z+dx*Math.sin(node.h);
 return {x,y:node.y+(node.g+g)*dx/2,z,h:wrap(h),g};
};
const key=n=>[Math.round(n.x*.88),Math.round(n.z*.88),Math.round(n.y*2),Math.round(wrap(n.h)*6.5),Math.round(n.g*16)].join(":");
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z, .65*(a.y-b.y));
const lerp=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f);
function bez(P,t){
 const a=lerp(P[0],P[1],t),b=lerp(P[1],P[2],t),c=lerp(P[2],P[3],t),d=lerp(a,b,t),e=lerp(b,c,t),u=lerp(d,e,t),x=e.map((v,i)=>v-d[i]);
 return {x:u[0],y:u[1],z:u[2],h:Math.atan2(x[2],x[0]),g:x[1]/Math.hypot(x[0],x[2])};
}
function exactApproach(n){
 const D=distance(n,n1);
 if(D>9.3||D<1.9)return null;
 const a=tow(n,n1);if(Math.abs(wrap(a-n.h))>.62||Math.abs(wrap(a-n1.h))>.62)return null;
 const f=(a,d)=>[a.x+Math.cos(a.h)*d,a.y+a.g*d,a.z+Math.sin(a.h)*d];
 for(const k of [.9,1.15,1.35]){
  const P=[f(n,0),f(n,D*k/3),f(n1,-D*k/3),f(n1,0)];
  let prev=bez(P,0),maxGrade=0,minR=Infinity,last=null;
  for(let i=1;i<=60;i++){
   const n=bez(P,i/60),d=distance(n,prev),dra=Math.abs(wrap(n.h-prev.h));maxGrade=Math.max(maxGrade,Math.abs(n.g));
   if(dra>1e-6)minR=Math.min(minR,d/dra);
   if(i%2===0){const [a,b]=evaluate(n.x,n.y,n.z,n.h,true);if(!Number.isFinite(a)){last=b;break;}}
   prev=n;
  }
  if(!last&&minR>=6.50&&maxGrade<=.155)return {P,minR,maxGrade};
 }
 return null;
}
class Heap{
 a=[];push(e){let i=this.a.length;this.a.push(e);while(i>0){let j=(i-1)>>1;if(this.a[j].p<=e.p)break;this.a[i]=this.a[j];i=j;}this.a[i]=e;}
 pop(){const a=this.a,result=a[0],e=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let j=i*2+1;if(j+1<a.length&&a[j+1].p<a[j].p)j++;if(a[j].p>=e.p)break;a[i]=a[j];i=j;}a[i]=e;}return result;}
}
const PQ=new Heap(),best=new Map(),reject={},firstReject={},dx=2.10;let nodes=0,complete=null,closest=null;
const offer=(n,cost,prev)=>{const K=key(n);if((best.get(K)??Infinity)<cost+.00001)return;best.set(K,cost);const d=distance(n,n1);PQ.push({n,cost,prev,K,p:cost+d*1.17+4*Math.abs(wrap(tow(n,n1)-n.h))+d*.015*Math.abs(n.y-n1.y)+Math.max(0,1-d/18)*7*Math.abs(wrap(n.h-n1.h))});};
offer(n0,0,null);
while(PQ.a.length>0&&nodes<295000){
 const Q=PQ.pop();if(best.get(Q.K)!==Q.cost)continue;nodes++;const n=Q.n,d=distance(n,n1);
 if(!closest||d<closest.distance)closest={n,distance:d,headingDifference:Math.abs(wrap(n.h-n1.h))};
 const J=exactApproach(n);if(J){complete={q:Q,join:J};break;}
 for(const k of [-1/A,-.55/A,0,.55/A,1/A])for(const stepGrade of [-.045,0,.045]){
  const g=Math.max(-.151,Math.min(.151,n.g+stepGrade)),end=fwd(n,dx,k,g);
  if(end.x<240||end.x>350||end.z>150||end.z<79||end.y<12||end.y>28||Q.cost>240)continue;
  let cost=0,reason=null;
  for(const f of [.28,.64,1]){const a=fwd(n,dx*f,k,n.g+f*(g-n.g)),[v,m]=evaluate(a.x,a.y,a.z,a.h);if(!Number.isFinite(v)){reason=m;break;}cost+=v/3;}
  if(reason){reject[reason]=(reject[reason]??0)+1;if(!firstReject[reason])firstReject[reason]=end;continue;}
  offer(end,Q.cost+dx*(1+cost)+.23*Math.abs(k*A),Q);
 }
}
let candidatePath=null;
if(complete){candidatePath=[];for(let p=complete.q;p;p=p.prev)candidatePath.unshift(p.n);}
console.log(JSON.stringify({status:candidatePath?"bounded search feasible corridor at 2.1m signed geometry samples; no construction/public use":"HOLD bounded search no complete contour",source:{startOffM:off,stock:sha(read(field)),rev3:sha(read(process.argv[5])),houseCOL:sha(read(loftFile))},endpoint:[n0,n1],nodes,landCache:book.size,reject,firstReject,closest,direction:reverseSearch?"Rev3-to-local-early-ridge":"early-ridge-to-Rev3",path:candidatePath,tail:complete?.join??null,readme:"No bridge/tunnel design commissioned; ground, S4, authorizations frozen. Positive still requires exact edge compilation, dense shoulder checks, actual foundations and same real loaded hull. Grid snap is for lookup and visit keys, not output world coords."},null,2));
}finally{await s.close()}
