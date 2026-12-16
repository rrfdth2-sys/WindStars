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
const [,, , ,midFile,bridgeFile,frontFile]=process.argv;
const old=json(midFile).geometry, east=json(bridgeFile).geometry.sockets[1], F=json(frontFile).closest.n;
assert.equal(sha(read(midFile)),"6bddb54e1feefca8ebd6c7bc1d77f8cdcf2c82f8d8491fee76c01a95077cdc45");
assert.equal(sha(read(bridgeFile)),"6269ae0a1f6fe97f62c2e3fe63ca0c407310a2807d2cec982eb3832b1b46cc21");
const {compileFixedRailLane}=await s.ssrLoadModule("/src/cartography/rail-line.ts");
const m=compileFixedRailLane("main",old.edges,.16,6,0), early=m.at(m.lengthM-4.1);
const w=districts.flatMap(d=>d.ways).find(w=>w.id==="cw-main");
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const world=new R.World({x:0,y:0,z:0}), v=[], idx=[];
function tr(...p){for(const a of p){idx.push(v.length/3);v.push(...a);}}
for(let x=248;x<264;x++)for(let z=125;z<139;z++){
  const a=[x,height(x,z),z],b=[x+1,height(x+1,z),z],c=[x,height(x,z+1),z+1],d=[x+1,height(x+1,z+1),z+1];
  tr(a,c,b);tr(d,b,c);
}
world.createCollider(R.ColliderDesc.trimesh(Float32Array.from(v),Uint32Array.from(idx)));world.step();
const ways=districts.flatMap(d=>d.ways);
function nearest(w,x,z){
 let a=null;
 for(let i=1;i<w.points.length;i++){
  const p=w.points[i-1],q=w.points[i];if(p[3]!=="L0"||q[3]!=="L0")continue;
  const dx=q[0]-p[0],dz=q[2]-p[2],n=dx*dx+dz*dz;if(n<1e-8)continue;
  const u=Math.min(1,Math.max(0,((x-p[0])*dx+(z-p[2])*dz)/n));
  const X=p[0]+dx*u,Z=p[2]+dz*u,d=Math.hypot(x-X,z-Z),y=p[1]+(q[1]-p[1])*u;
  if(!a||d<a.d)a={d,y,p:[X,y,Z],h:Math.atan2(dz,dx)};
 }return a;
}
const oldRoadClear=.63+2.40,crown=3.49,cover=1.25,maxRail=19.644;
const vdir=(h,g=0)=>[Math.cos(h),g,Math.sin(h)], norm=v=>{const n=Math.hypot(...v);return v.map(u=>u/n)};
const add=(a,b,k)=>a.map((v,i)=>v+k*b[i]);
const front={position:[F.x,F.y,F.z],tangent:norm(vdir(F.h+Math.PI,-F.g))};
function summarizeRoute(port, gate, eastFront){
  const out=[];
  for(const direction of [-1,1])for(const scale of [.7,1,1.3]){
  const orient=norm(vdir(gate.h+direction*Math.PI/2));
  const nodes=[port,{position:[gate.p[0],gate.safeRailY,gate.p[2]],tangent:orient},eastFront], edges=[];
  for(let k=0;k<2;k++){
   const a=nodes[k],b=nodes[k+1],d=Math.hypot(...a.position.map((x,i)=>x-b.position[i]))*scale/3;
   edges.push({id:"bore."+k,points:[a.position,add(a.position,a.tangent,d),add(b.position,b.tangent,-d),b.position]});
  }
  try{
   const lane=compileFixedRailLane("main",edges,.16,6,0);
   let first=null,checks=0;
   for(let s=0;s<=lane.lengthM;s+=.10) {
    const {position:[x,y,z],tangent:[a,,b]}=lane.at(s),n=Math.hypot(a,b);
    for(const k of [-1.81,-1.2,0,1.2,1.81]){
     const X=x-k*b/n,Z=z+k*a/n,M=mesh(X,Z);checks++;
     let why=!withinWorld(X,Z)?"playable edge":waters.surface(X,Z,10.35)?"S4 wet footprint":null;
     for(const way of ways){const q=nearest(way,X,Z);if(q&&q.d<way.width/2+.3&&y+crown>Math.min(q.y,M)-cover&&y-.63<Math.max(q.y,M)+2.4)why=why??way.id+" protected height";}
     if(why&&!first)first={s,xyz:[X,y,Z],why};
    }
   }
   out.push({direction,scale,lengthM:lane.lengthM,checks,first});
  }catch(e){out.push({direction,scale,reason:e.message});}
  }
  return out;
}
const sections=[];
for(const x of [252,254.13909039468527,256]){
 const r=nearest(w,x,132),p=r.p,t=vdir(r.h),n=vdir(r.h+Math.PI/2);
 let hMin=Infinity,err=0,wets=0,outside=0;
 const adjacent=[];
 for(const along of [-1.81,-.905,0,.905,1.81])for(const across of [-3,-2,-1.5,-1.2,0,1.2,1.5,2,3]){
  const [X,,Z]=add(add(p,t,along),n,across),H=mesh(X,Z),hit=world.castRay(new R.Ray({x:X,y:64,z:Z},{x:0,y:-1,z:0}),64,true);
  assert(hit);err=Math.max(err,Math.abs(64-hit.timeOfImpact-H));
  wets+=!!waters.surface(X,Z,10.35);outside+=!withinWorld(X,Z);
  if(Math.abs(across)<=1.5)hMin=Math.min(hMin,H,nearest(w,X,Z).y);
  adjacent.push({along,across,height:H,xyz:[X,H,Z],reserved:reserved(X,Z,.30),roadInfluence:path(X,Z)});
 }
 const safeRailY=Math.min(maxRail,hMin-crown-cover);
 const gate={p,h:r.h,safeRailY};
 sections.push({center:p,stockMeshNative40mDownMaxDiffM:err,protectedTopMinY:hMin,safeRailY,rockRemainingAt19p644:hMin-(maxRail+crown),droppedM:maxRail-safeRailY,minBridgeRailY:Math.max(p[1],...adjacent.map(a=>a.height))+oldRoadClear,nativeSamples:adjacent.length,s4Hits:wets,outside,negativeProofAtElevations:[maxRail,safeRailY],centerCrossProfile:adjacent.filter(a=>a.along===0),joins:summarizeRoute(early,gate,front)});
}
world.free();
console.log(JSON.stringify({status:"HOLD: local rock-cover and directed junction assessment only; no geometry written",source:{districts:sha(read(field)),oldRidge:sha(read(midFile)),rev3:sha(read(bridgeFile)),reverseFrontier:sha(read(frontFile))},early,actualRidge:old.sockets[1],endRev3:east,front,sections,limitations:["Pocket line profiles are not a whole corridor. Reverse frontier is a surveyed pose, not a rail port.","Unmodified stock heightfield native triangles measure roof cover but cannot establish old deeper geology, bore shell, drainage, or roof stability.","No terrain, roads or gates modified, Web/Android/active rain NOT RUN."]},null,2));
}finally{await s.close();}
