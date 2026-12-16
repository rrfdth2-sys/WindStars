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

const {compileFixedRailLane}=await s.ssrLoadModule("/src/cartography/rail-line.ts");
assert.equal(sha(read(process.argv[4])),"0b858ce7f60ed88144c60a4feebc1c6bf04421472843733a0af6cc69c4524d32");
const old=json(process.argv[4]).geometry, E=json(process.argv[5]).geometry.sockets[1], P=old.sockets[1].position,T=old.sockets[1].tangent, along=23.50;
assert.equal(sha(read(process.argv[5])),"421da8a3a4526b1f79ec03d13e358dc99b7295e5e4ea015f3f230a74824fa5c7");
const pointDistance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const ridgeBlocker=at=>{const [x,y,z]=P.map((p,i)=>p+at*T[i]),n=Math.hypot(T[0],T[2]);return [-1.81,1.81].map(v=>[x-v*T[2]/n,y,z+v*T[0]/n]).find(([x,,z])=>!withinWorld(x,z))??null;};
assert(ridgeBlocker(25.2));
const at=n=>P.map((v,i)=>v+T[i]*n);
const end=at(along),edges=[{id:"m02.return.mid-ridge.east",points:[P,at(along/3),at(along*2/3),end]}];
const lane=compileFixedRailLane("main",edges,.16,6,0),length=lane.lengthM;
const a0=lane.at(0),a1=lane.at(length), sealGap=Math.hypot(...a0.position.map((x,i)=>x-P[i])),dotJoin=a0.tangent.reduce((s,x,i)=>s+x*T[i],0)/Math.hypot(...T);
assert(sealGap<.001&&dotJoin>.99985);
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
function loc(s,w,h=0){
 const {position:p,tangent:t}=lane.at(s),n=Math.hypot(t[0],t[2]);return[p[0]-w*t[2]/n,p[1]+h,p[2]+w*t[0]/n];
}

const XZdist=(x,z,w)=>{
 let best=Infinity;
 for(let i=1;i<w.length;i++){const a=w[i-1],b=w[i],dx=b[0]-a[0],dz=b[2]-a[2];let t=dx*dx+dz*dz;if(t<1e-8)continue;t=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[2])*dz)/t));best=Math.min(best,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t));}
 return best;
};
const protectedWays=districts.flatMap(d=>d.ways).filter(w=>w.points.some(p=>p[3]==="L0"));
const stockRoots=districts.flatMap(d=>d.features).filter(f=>f.solid&&/Tree|Pine/.test(f.model??"")).map(f=>({id:f.id,x:f.points[0][0],z:f.points[0][2],r:.35*f.scale,lo:f.points[0][1],hi:f.points[0][1]+.70*7.8847852*f.scale}));
const stockRaw=json("src/world/plots.json"),stockRocks=stockRaw.stones.map(([x,z,r],i)=>({id:"stone."+i,x,z,r:.8*r,lo:height(x,z)-1,hi:height(x,z)+.78*r}));
const boreObstacles=[...stockRoots,...stockRocks];
const protectedPoint=(x,y,z)=>!withinWorld(x,z)||reserved(x,z,.3)||path(x,z)<2||waters.surface(x,z,10.35)||
 protectedWays.some(w=>XZdist(x,z,w.points.filter(p=>p[3]==="L0").map(p=>[p[0],p[2]]))<w.width/2+.34)||
 boreObstacles.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+.12&&y>=o.lo-.06&&y<=o.hi+.06);
const foundations=[],footprint=[];
let minCover=Infinity,maxCover=-Infinity,probeN=0;
for(let i=0;i<=128;i++){
 const q=length*i/128;
 for(const v of [-1.72,-1.44,0,1.44,1.72]){
  const [x,y,z]=loc(q,v),h=mesh(x,z)-y;probeN++;
  if(v===0){minCover=Math.min(minCover,h-3.47);maxCover=Math.max(maxCover,h-3.47);}
  if(protectedPoint(x,y,z))footprint.push({q,x,y,z,looksReserved:reserved(x,z,.3),obstacle:boreObstacles.find(o=>Math.hypot(o.x-x,o.z-z)<o.r+.12&&y>o.lo-.07&&y<o.hi+.07)?.id});
 }
}

assert(!footprint.length,JSON.stringify(footprint.slice(0,10)));
const planes=[];
const cylCount=Math.ceil(length/.42),half=1.81;
for(let i=0;i<cylCount;i++){
 const s0=length*i/cylCount,s1=length*(i+1)/cylCount;
 const [l0,r0,l1,r1]=[loc(s0,-half),loc(s0,half),loc(s1,-half),loc(s1,half)];
 const A=lane.at(s0).position,B=lane.at(s1).position,dx=B[0]-A[0],dz=B[2]-A[2],ll=dx*dx+dz*dz;
 const yy=p=>A[1]+((p[0]-A[0])*dx+(p[2]-A[2])*dz)/ll*(B[1]-A[1]);
 const pq=[l0,r0,r1,l1],mid=loc((s0+s1)/2,0);
 const ff=pq.map((a,j)=>{
   const b=pq[(j+1)%4],calc=p=>(b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0]),sign=Math.sign(calc(mid));return p=>sign*calc(p);
 });
 planes.push([...ff,p=>p[1]-yy(p)+.65,p=>yy(p)+3.52-p[1]]);
}
const bounds=[Math.floor(Math.min(P[0],end[0])-4),Math.ceil(Math.max(P[0],end[0])+4),Math.floor(Math.min(P[2],end[2])-4),Math.ceil(Math.max(P[2],end[2])+4)];
const prior=[],retained=[],patch=[];
const reused=new Map(old.cut.patch.map(q=>[q.cell.join(",")+":"+q.triangleIndex,q.replaceWith]));
let rawProbe=0;
for(let x=bounds[0];x<bounds[1];x++)for(let z=bounds[2];z<bounds[3];z++){
 const a=[x,height(x,z),z],b=[x,height(x,z+1),z+1],c=[x+1,height(x+1,z),z],d=[x+1,height(x+1,z+1),z+1];
 for(const [k,tri] of [[0,[a,b,c]],[1,[b,d,c]]]){
  const src=reused.get([x,z].join(",")+":"+k)??[tri];prior.push(...src);
  let change=false;
  const next=src.flatMap(t=>{const n=subtractCells(t,planes,poly=>{
    for(let j=0;j<poly.length;j++)for(let n=0;n<=5;n++){
      const p=poly[j],q=poly[(j+1)%poly.length],t=n/5,u=p.map((x,i)=>x+(q[i]-x)*t); rawProbe++;
      assert(!protectedPoint(...u),"differential portal cut touches old facilities: "+JSON.stringify({u}));
    }
  });if(n)change=true;return n??[t];});
  if(change){patch.push({cell:[x,z],triangleIndex:k,replaceWith:next});retained.push(...next);}else retained.push(...src);
 }
}
assert(patch.length>4,"old rock must actually be cleared in portal");
const parts=[];
function interval(s0,s1,p0,p1,lo,hi,role,id){parts.push(strip(loc,"m02.mid-ridge-east."+id,s0,s1,p0,p1,lo,hi,role));}
const rings=Math.ceil(length/.74);
for(let i=0;i<rings;i++){
 const d=length*i/rings,e=length*(i+1)/rings;
 interval(d,e,-1.65,1.65,-.62,-.035,"founded-bed","bed."+i);
 if(e>1.15){
 interval(d,e,-1.72,-1.44,-.92,3.24,"embedded-rock-sill-and-wall","wall-l."+i);
 interval(d,e,1.44,1.72,-.92,3.24,"embedded-rock-sill-and-wall","wall-r."+i);
 if(e>2.35)interval(d,e,-1.72,1.72,3.22,3.47,"physical-crown","crown."+i);
 }
 for(const v of [-1.12,1.12])interval(d,e,v-.15,v+.15,-.95,-.49,"continuous-underdeck-bearing","bearing."+i+"."+v);
 for(const w of [-.53,.53])interval(d,e,w-.037,w+.037,.050,.206,"rail-head","head."+i+"."+w);
 if(i%4===0){
   const s=(d+e)/2, [l,r]=[-1.54,1.54].map(v=>{const [x,y,z]=loc(s,v);return [x,y,z,mesh(x,z)-y];});
   foundations.push({s,left:l,right:r,mode:Math.min(l[3],r[3])>-.55?"rock-contact":"portal-interface"});
 }
}
assert(foundations.filter(q=>q.mode==="rock-contact").length>=3);
 const support=[];
 for(const at of [.48]){
  const root=[-.46,0,.46].flatMap(a=>[-.52,0,.52].map(v=>{const p=loc(at+a,v);return [p[0],mesh(p[0],p[2]),p[2]]}));
  assert(root.every(p=>!protectedPoint(...p)));
  const lowest=Math.min(...root.map(p=>p[1])),top=loc(at,0,-.60)[1];
  assert(top>Math.max(...root.map(p=>p[1]))-.1,JSON.stringify({at,top,root}));
  interval(at-.46,at+.46,-.55,.55,lowest-loc(at,0)[1]-.19,-.59,"real-anchored-gully-pier","pier."+at);
  // The pile cap connects to both longitudinal deck stringers, not just the
  // middle of the visual track.
  interval(at-.46,at+.46,-1.31,1.31,-.86,-.51,"continuous-crosshead","crosshead."+at);
  support.push({at,root,embedM:.19,cutFromPrior:0});
 }
const proof=(candidate)=>{
 const world=new R.World({x:0,y:0,z:0}),owners=new Map(),heads=new Set();
 owners.set(world.createCollider(nativeVertices(R,candidate?retained:prior)).handle,"stock terrain");
 for(const o of boreObstacles.filter(q=>q.x>=bounds[0]-2&&q.x<=bounds[1]+2&&q.z>=bounds[2]-2&&q.z<=bounds[3]+2))
   owners.set(world.createCollider(R.ColliderDesc.cylinder((o.hi-o.lo)/2,o.r).setTranslation(o.x,(o.hi+o.lo)/2,o.z)).handle,o.id);
 for(const p of [...old.parts,...parts]){const n=world.createCollider(R.ColliderDesc.trimesh(Float32Array.from(p.vertices.flat()),Uint32Array.from(p.indices)));owners.set(n.handle,p.id);if(["rail-head","running-head"].includes(p.role))heads.add(n.handle);}
 world.step();
 let hits=[],rays=0,miss=0,err=0;
 for(let i=0;i<=168;i++){
   const s=.06+(length-1.81)*i/168,[x,y,z]=loc(s,0,1.63),t=lane.at(s).tangent,a=-Math.atan2(t[2],t[0])/2;
   world.intersectionsWithShape({x,y,z},{x:0,y:Math.sin(a),z:0,w:Math.cos(a)},new R.Cuboid(1.722,1.145,1.167),c=>{hits.push({s,id:owners.get(c.handle)});return true;});
   const d=.07+(length-.14)*i/168;
   if(candidate)for(const w of [-.53,.53]){
      const [u,v,z]=loc(d,w,.38),rr=world.castRay(new R.Ray({x:u,y:v,z},{x:0,y:-1,z:0}),.34,true,undefined,undefined,undefined,undefined,c=>heads.has(c.handle));
      rays++;if(!rr)miss++;else err=Math.max(err,Math.abs(rr.timeOfImpact-.174));
   }
 }
 let sweepQueries=0,sweepHits=[],seam=0,seamErr=0;
 if(candidate){
  const xyz=m=>{const [x,y,z]=at(m);return {x,y:y+1.63,z}};
  const yaw=-Math.atan2(T[2],T[0])/2,q={x:0,y:Math.sin(yaw),z:0,w:Math.cos(yaw)};
  const shell=new R.Cuboid(1.722,1.145,1.167);
  for(const direction of [-1,1])for(let i=0;i<64;i++){
   const n=i/64,next=(i+1)/64,span=length-1.78;
   const u=-.25+(direction>0?n:1-n)*(span+.25),v=-.25+(direction>0?next:1-next)*(span+.25),A=xyz(u),B=xyz(v);
   const hit=world.castShape(A,q,{x:B.x-A.x,y:B.y-A.y,z:B.z-A.z},shell,.022,1,true);
   sweepQueries++;if(hit)sweepHits.push({direction,u,owner:owners.get(hit.collider.handle)});
  }
  for(let i=-20;i<=20;i++)for(const offset of [-.53,.53]){
   const [x,y,z]=at(i*.009),n=Math.hypot(T[0],T[2]),hit=world.castRay(new R.Ray({x:x-offset*T[2]/n,y:y+.38,z:z+offset*T[0]/n},{x:0,y:-1,z:0}),.36,true,undefined,undefined,undefined,undefined,c=>heads.has(c.handle));
   assert(hit,"seam native head "+i);seam++;seamErr=Math.max(seamErr,Math.abs(hit.timeOfImpact-.174));
  }
 }
 world.free();return {sweepQueries,sweepHits,seam,seamErr,hits:hits.length,first:hits[0],last:hits.at(-1),kinds:[...new Set(hits.map(h=>h.id.replace(/\.[0-9]+$/,"")))],rays,miss,maximumRailErrorM:err};
};

const positive=proof(true),negative=proof(false);
assert(positive.hits===0&&positive.sweepHits.length===0&&positive.seamErr<.001&&positive.miss===0&&positive.maximumRailErrorM<.002,JSON.stringify({positive,negative}));
assert(negative.hits>0,"old wall must block");
console.log(JSON.stringify({schema:"windstars.m02.return.mid-ridge-east.v1",status:"covered ridge and first dry pier, locked. True runoff and actual production Web NOT RUN",source:{prior:"5bfc5ee",priorGeometry:sha(read(process.argv[4])),field:sha(read(field)),corridor:"2a49cb0"},geometry:{id:"m02.return.mid-ridge.east",gaugeM:1.06,revision:1,lengthM:length,edges,parts,links:[],cut:{patch,overlapWithPriorPatch:patch.filter(q=>reused.has(q.cell.join(",")+":"+q.triangleIndex)).length,keepOtherTriangles:true,sceneryMove:[]},sockets:[{id:"m02.return.mid-ridge.gully-west",position:a0.position,tangent:a0.tangent.map(x=>-x),lockedClosed:true},{id:"m02.return.mid-ridge.edge-closed",position:a1.position,tangent:a1.tangent,lockedClosed:true}],metrics:{sealGap,dotJoin,gapBeforeM:pointDistance(P,E.position),gapAfterM:pointDistance(end,E.position),verticalBeforeM:E.position[1]-P[1],verticalAfterM:E.position[1]-end[1],sealedAtWorldNotch:ridgeBlocker(25.2),roofCoverM:[minCover,maxCover],probeN,rawProbe,positive,negative,foundations,support}},gates:{dryGroundSpan:"single founded approach then fitted covered ridge; exact edge notch at tested s25.2; no cross outside mask",runoff:"no change to S4; wet berth and downstream outfall not accepted",host:"not mounted, closed"} }));
} finally {await s.close()}
