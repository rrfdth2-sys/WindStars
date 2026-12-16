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



const mid=json(process.argv[4]).geometry, M=mid.sockets[1],E=json(process.argv[5]).geometry.sockets[1];
assert.equal(sha(read(process.argv[5])),"6269ae0a1f6fe97f62c2e3fe63ca0c407310a2807d2cec982eb3832b1b46cc21");
const layout=json("studio/examples/creekwind-layout.json");
const {railFrame}=await s.ssrLoadModule("/src/cartography/rail-volume.ts");
const roots=districts.find(d=>d.id==="creekwind").features.filter(o=>o.solid).map(o=>({id:o.id,x:o.points[0][0],z:o.points[0][2],r:.35*(o.scale??1)+.35}));
const R=6.5;
const {compileFixedRailLane}=await s.ssrLoadModule("/src/cartography/rail-line.ts");
const v=(a,b)=>a.map((v,i)=>v-b[i]), p=(a,b)=>a.map((v,i)=>v+b[i]),m=(v,s)=>v.map(x=>x*s), norm=v=>Math.hypot(...v),u=a=>m(a,1/norm(a)),dot=(a,b)=>a.reduce((q,v,i)=>q+v*b[i],0),cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const rail=compileFixedRailLane("main",mid.edges,.16,6,0), early=rail.at(rail.lengthM-8.6), xz=a=>[a[0],a[2]], start=xz(early.position),end=xz(E.position),T=u(xz(early.tangent)),Q=u(xz(E.tangent));
const profiles=[{id:"earlier-8p6-north-of-cw-shop",via:[[244.5,146.25],[255.9814,137.5],[255.9814,128],[260,111],[273,94],[282,83],[297,75],[314,70],[330,70],[340,78]]}];
function knots(prof){
 const pts=[start,p(start,m(T,1)),...prof.via,p(end,m(Q,19.0)),end];
 const L=[],errors=[];let head=start;
 for(let i=1;i<pts.length-1;i++){
 const b=pts[i],A=u(v(b,pts[i-1])),B=u(v(pts[i+1],b)),a=Math.atan2(cross(A,B),dot(A,B)),z=R*Math.tan(Math.abs(a)/2),pre=v(b,m(A,z)),aft=p(b,m(B,z)),sg=Math.sign(a);
 if(dot(v(pre,head),A)<-1e-7||z>norm(v(pts[i+1],b)))errors.push(i);
 if(norm(v(pre,head))>.001)L.push({A:head,B:pre,curve:null});
 if(Math.abs(a)>1e-9){const mid=p(pre,m([-A[1],A[0]],R*sg));L.push({A:pre,B:aft,curve:{c:mid,r:R,phi:Math.atan2(pre[1]-mid[1],pre[0]-mid[0]),a}});}
 head=aft;
 }
 if(norm(v(end,head))>.001)L.push({A:head,B:end,curve:null});return {L,errors}
}
assert.equal(sha(read(process.argv[4])),"6bddb54e1feefca8ebd6c7bc1d77f8cdcf2c82f8d8491fee76c01a95077cdc45");
const surveyed=json(process.argv[6]).profiles[0];
const {L,errors}=knots(profiles[0]);assert.deepEqual(errors,[]);
let station=0;
for(const l of L){l.s=station;l.len=l.curve?Math.abs(l.curve.a)*R:norm(v(l.A,l.B));station+=l.len;}
assert(Math.abs(station-surveyed.horizontalM)<.001);
const zY=surveyed.yNodes;
const y=s=>{const i=zY.findIndex((p,i)=>i>0&&p[0]>=s),[a,A,da]=zY[i-1],[b,B,db]=zY[i],t=(s-a)/(b-a),j=1-t;return A*j*j*(1+2*t)+B*t*t*(3-2*t)+(b-a)*(da*t*j*j-db*t*t*j);};
const yp=s=>(y(s+.0001)-y(s-.0001))/.0002;
function point(s){
 const l=L.find(l=>l.s+l.len+1e-8>=s), f=(s-l.s)/l.len, C=l.curve, q=C?C.phi+C.a*f:0;
 const [x,z]=C?p(C.c,m([Math.cos(q),Math.sin(q)],R)):p(l.A,m(v(l.B,l.A),f));
 const [tx,tz]=C?m([-Math.sin(q),Math.cos(q)],Math.sign(C.a)):u(v(l.B,l.A));
 return {P:[x,y(s),z],T:[tx,yp(s),tz]};
}
const first=14,last=34.5;
const marks=[first,last,...L.flatMap(l=>[l.s,l.s+l.len]).filter(q=>q>first&&q<last),...zY.slice(1,2).map(q=>q[0]).filter(s=>s>first&&s<last)].sort((a,b)=>a-b).filter((x,i,a)=>i===0||x-a[i-1]>.95);
const split=marks.flatMap((a,i)=>{if(i===marks.length-1)return [a];const b=marks[i+1],k=Math.max(1,Math.floor((b-a)/1.60));return Array.from({length:k},(_,j)=>a+(b-a)*j/k);});
const edges=[];

for(let i=1;i<split.length;i++){
 const a=split[i-1],b=split[i],A=point(a),B=point(b),d=(b-a)/3;
 edges.push({id:"m02.north.cw-main.bore."+i,points:[A.P,p(A.P,m(A.T,d)),v(B.P,m(B.T,d)),B.P]});
}
const line=compileFixedRailLane("main",edges,.16,6,0),N=line.lengthM;
const loc=(s,w,h=0)=>{
 const {position:[x,y,z],tangent:[a,,b]}=line.at(s), n=Math.hypot(a,b);
 return [x-w*b/n,y+h,z+w*a/n];
};
function nearest(w,x,z){
 let r=null;
 for(let i=1;i<w.points.length;i++){
  const a=w.points[i-1],b=w.points[i];if(a[3]!=="L0"||b[3]!=="L0")continue;
  const dx=b[0]-a[0],dz=b[2]-a[2],q=dx*dx+dz*dz;if(!q)continue;
  const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/q)),d=Math.hypot(x-a[0]-t*dx,z-a[2]-t*dz);
  if(!r||d<r.d)r={d,y:a[1]+t*(b[1]-a[1])};
 }return r;
}
const oldRoad=districts.flatMap(d=>d.ways).find(x=>x.id==="cw-main"),K=.65,top=3.49;
const parts=[],ID="m02.north.cw-main.underpass.",ground=[],roadChecks=[],levelConflicts=[];
const g= (s,x0,x1,y0,y1,type,name)=>parts.push(strip(loc,ID+name,s[0],s[1],x0,x1,y0,y1,type));
function material(s){
 const [x,y,z]=loc(s,0),stock=mesh(x,z);
 const sample=[-1.94,-1.81,-1.45,0,1.45,1.81,1.94].map(q=>{
  const [x,y,z]=loc(s,q),surface=mesh(x,z),road=nearest(oldRoad,x,z);
  assert(withinWorld(x,z)&&!waters.surface(x,z,10.35),JSON.stringify({s,q,x,z}));
  const onRoad=road.d<=1.5, C=Math.min(surface,onRoad?road.y:Infinity)-y-top;
  assert(C>=(onRoad?1.25:.24),JSON.stringify({roadCover:C,s,x,y,z,onRoad}));
  if(onRoad)roadChecks.push({s,xyz:[x,y,z],roadY:road.y,groundY:surface,coverM:C});
  for(const w of districts.flatMap(d=>d.ways)){
   const o=nearest(w,x,z);if(o&&o.d<w.width/2+.3&&w.id!==oldRoad.id)assert(y+top+1.25<Math.min(o.y,surface),w.id);
  }
  return {x,z,coverM:C};
 });
 return {s,railY:y,terrainY:stock,minCoverM:Math.min(...sample.map(x=>x.coverM))};
}
const count=Math.ceil(N/.65);
for(let i=0;i<count;i++){
 const a=i*N/count,b=(i+1)*N/count,S=[a,b], s=(a+b)/2;
 for(const q of [a,s,b])ground.push(material(q));
 // Shared closed strip prefab. Opposing backing, walls, footing and
 // crown are actual solid shapes with one source for render and physics.
 g(S,-1.88,1.88,-1.15,-.62,"continuous-embedded-foundation","raft."+i);
 g(S,-1.63,1.63,-.62,.000,"continuous-founded-rail-bed","floor."+i);
 g(S,-1.86,-1.44,-.64,3.42,"sill-supported-sealed-wall","left."+i);
 g(S,1.44,1.86,-.64,3.42,"sill-supported-sealed-wall","right."+i);
 g(S,-1.92,1.92,3.20,top,"supported-closed-crown-under-old-road","crown."+i);
 g(S,-1.94,-1.85,-1.13,3.45,"embedded-side-backing","back-left."+i);
 g(S,1.85,1.94,-1.13,3.45,"embedded-side-backing","back-right."+i);
 for(const w of [-.53,.53]){
  g(S,w-.12,w+.12,.0,.074,"rail-seat","seat."+i+"."+w);
  g(S,w-.039,w+.039,.047,.206,"running-head","head."+i+"."+w);
 }
}
const closure=[];
for(const [i,S] of [[0,[.03,.25]],[1,[N-.25,N-.03]]]){
 g(S,-1.435,1.435,.015,2.81,"visible-and-collidable-sealed-bore-stop","sealed."+i);
 closure.push(parts.at(-1));
}
const W=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await W.init();
const V=([x,y,z])=>({x,y,z});
const routeBounds=[Math.floor(Math.min(...parts.flatMap(p=>p.vertices.map(x=>x[0])))-3),Math.ceil(Math.max(...parts.flatMap(p=>p.vertices.map(x=>x[0])))+3),Math.floor(Math.min(...parts.flatMap(p=>p.vertices.map(x=>x[2])))-3),Math.ceil(Math.max(...parts.flatMap(p=>p.vertices.map(x=>x[2])))+3)];
const t=[];for(let x=routeBounds[0];x<routeBounds[1];x++)for(let z=routeBounds[2];z<routeBounds[3];z++){
 const a=[x,height(x,z),z],b=[x+1,height(x+1,z),z],c=[x,height(x,z+1),z+1],d=[x+1,height(x+1,z+1),z+1];t.push([a,c,b],[d,b,c]);
}
function probe(mode){
 const w=new W.World({x:0,y:0,z:0}), own=new Map(), make=part=>{
  const a=part.vertices.reduce((p,q)=>p.map((x,i)=>x+q[i]/part.vertices.length),[0,0,0]);
  const c=w.createCollider(W.ColliderDesc.trimesh(Float32Array.from(part.vertices.flatMap(q=>q.map((x,i)=>x-a[i]))),Uint32Array.from(part.indices)).setTranslation(...a));
  own.set(c.handle,part);return c;
 };
 const stock=w.createCollider(nativeVertices(W,t));
 for (const a of parts){
  if(mode==="no-foundation"&&a.id===ID+"raft.15")continue;
  make(a);
 }
 if(mode==="fill-control"){const S=[4,4.65];make(strip(loc,ID+"non-excavated-local-volume",...S,-1.94,1.94,-.62,3.49,"deliberately-uncleared-modeled-local-rock"));}
 w.step();
 const shell=new W.Cuboid(1.70,(2.56-.352)/2,1.145), key=p=>p.p.clone().addScaledVector(p.u,(2.56+.352)/2);
 let casts=0,clashes=[],supportMiss=[],bear=0,roadMiss=0,maxRoad=0,steelMiss=0,steel=0,stopChecks=[];
 for(const d of [1,-1]){
  const start=d===1?2.65:N-2.65,end=d===1?N-2.65:2.65;
  for(let j=0,jj=Math.ceil(Math.abs(end-start)/.15);j<jj;j++){
   const a=start+(end-start)*j/jj,b=start+(end-start)*(j+1)/jj,F=railFrame(line.at(a)),G=railFrame(line.at(b)),P=key(F),Q=key(G);
   const hit=w.castShape(P,F.q,Q.clone().sub(P),shell,.022,1,true)?.collider??w.intersectionWithShape(Q,G.q,shell);
   casts++;if(hit)clashes.push({a,b,id:own.get(hit.handle)?.id??"unchanged terrain"});
  }
  const s=d===1?N-2.25:2.25,F=railFrame(line.at(s)),G=railFrame(line.at(s+d*1)),P=key(F),Q=key(G);
  const hit=w.castShape(P,F.q,Q.clone().sub(P),shell,.022,1,true);
  stopChecks.push({direction:d,barrier:own.get(hit?.collider.handle)?.id??null});
 }
 for(let i=0;i<count;i++){
  const T=(i+.5)*N/count;
  for(const [d,name] of [[-1.55,"left"],[1.55,"right"],[0,"floor"]]){
   const q=loc(T,d,.43),hit=w.castRay(new W.Ray(V(q),{x:0,y:-1,z:0}),1.06,true,undefined,undefined,undefined,undefined,c=>own.get(c.handle)?.id===ID+"raft."+i);
   bear++;if(!hit||Math.abs(hit.timeOfImpact-1.05)>.006)supportMiss.push({i,d,name,intoFoundation:hit?.timeOfImpact??null});
  }
  for(const g of [-.53,.53]){
   const q=loc(T,g,.35),hit=w.castRay(new W.Ray(V(q),{x:0,y:-1,z:0}),.19,true,undefined,undefined,undefined,undefined,c=>own.get(c.handle)?.role==="running-head");
   steel++;if(!hit||Math.abs(hit.timeOfImpact-.144)>.008)steelMiss++;
  }
 }
 for(const q of roadChecks){
  const [x,,z]=q.xyz,hit=w.castRay(new W.Ray({x,y:64,z},{x:0,y:-1,z:0}),64,true);
  if(!hit||hit.collider.handle!==stock.handle)roadMiss++;
  else maxRoad=Math.max(maxRoad,Math.abs(64-hit.timeOfImpact-q.groundY));
 }
 w.free();return {mode,casts,clashes:clashes.length,firstClash:clashes[0]??null,bear,supportMiss,roadCount:roadChecks.length,roadMiss,maxRoad,steel,steelMiss,stopChecks};
}
assert(roadChecks.length>25);
const [positive,failStock,missing]=["as-built","fill-control","no-foundation"].map(probe);
console.error(JSON.stringify({positive,failStock,missing}));
assert(positive.clashes===0&&positive.steelMiss===0&&positive.supportMiss.length===0&&positive.roadMiss===0&&positive.maxRoad<.0001&&positive.stopChecks.every(x=>x.barrier?.includes(".sealed.")));
assert(failStock.clashes>0&&failStock.firstClash.id.includes("non-excavated"));
assert(missing.supportMiss.length===3&&missing.supportMiss.every(a=>a.i===15));
console.log(JSON.stringify({schema:"windstars.m02.north.cw-main.bore.proof.v1",status:"Isolated engineering sample only; external ports locked; not a walk-in or operational route.",source:{field:sha(read(field)),ridge:sha(read(process.argv[4])),rev3:sha(read(process.argv[5])),approvedRoute:sha(read(process.argv[6])),chainage:[first,last]},geometry:{id:"m02.north.cw-main.underpass",gaugeM:1.06,lengthM:N,edges,parts,sockets:[{id:"m02.north.cw-main.bore.south",lockedClosed:true,position:line.at(0).position,tangent:line.at(0).tangent.map(x=>-x)},{id:"m02.north.cw-main.bore.north",lockedClosed:true,position:line.at(N).position,tangent:line.at(N).tangent}],links:[],terrainDiff:[],roadDiff:[]},proof:{positive,failStock,missing,minRoadCoverM:Math.min(...roadChecks.map(x=>x.coverM)),minGeneralCoverM:Math.min(...ground.map(x=>x.minCoverM)),sectionSamples:ground.length,realMinRadiusM:Math.min(...line.edges.map(e=>e.radius??1e12)),realMaxGrade:Math.max(...line.edges.map(e=>e.grade)),maximumProtectedMapWrites:0},limits:{soil:"Rail bed and opposed wall/crown construction is geometry-anchored on a continuous modeled rock raft. Existing game terrain is an open heightfield, not volumetric rock. Negative fills a modeled local section, not a fictional stock collider. No deep geotechnical strength test.",water:"No static S4 water at sample points; no approved live drain outlet for this sample. Active rain and drain capture/overflow NOT RUN. Sealed.",production:"Game Web and Android NOT RUN. No B25 or G changes."}}));
}finally{await s.close();}
