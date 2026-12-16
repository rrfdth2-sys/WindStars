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
const [,,,,,,,pineFile,fernFile,drainFile]=process.argv,pine=json(pineFile),fern=json(fernFile),drain=json(drainFile);
assert.deepEqual([pineFile,fernFile,drainFile].map(p=>sha(read(p))),["de59faea7ca3807e446881b45f65275c492ad406cc42148949ea82394454fae2","9765043de15f37da43e58f863a11e9da717d59fc239ad172223574d54fdcb0f0","e661bb6bec147e6296a210e1247601dc903b2ee7550b8b41523a4f75f9504a23"]);
const left=pine.geometry.segments.at(-1),right=fern.geometry;
const W0=left.ports[1],E0=right.ports[0],ID="m02.north.rock-to-fern-transition";
const worldR=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await worldR.init();
const marks=[68,100,...L.flatMap(l=>[l.s,l.s+l.len]).filter(q=>q>69.03&&q<98.95)].sort((a,b)=>a-b).filter((a,i,A)=>i===0||a-A[i-1]>1.04);
const spans=marks.flatMap((a,i)=>{if(i===marks.length-1)return [a];const b=marks[i+1],n=Math.max(1,Math.floor((b-a)/1.60));return Array.from({length:n},(_,j)=>a+(b-a)*j/n);});
const edges=[];
for(let i=1;i<spans.length;i++){
 const a=spans[i-1],b=spans[i],A=point(a),B=point(b),d=(b-a)/3;
 const id=ID+".rail."+i;
 const candidate=(u,w)=>({id,points:[A.P,p(A.P,m(A.T,d*u)),v(B.P,m(B.T,d*w)),B.P]});
 const metrics=e=>{
  const [P,Q,S,T]=e.points,U=v(Q,P),V=v(S,Q),W=v(T,S),cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  let minR=Infinity,g=0,err=0;
  for(let j=0;j<=24;j++){
   const t=j/24,k=1-t,F=p(p(m(U,k*k),m(V,2*t*k)),m(W,t*t)),V2=m(p(m(v(V,U),k),m(v(W,V),t)),2);
   const curvature=norm(cross3(F,V2))/(3*norm(F)**3);if(curvature>1e-10)minR=Math.min(minR,1/curvature);
   g=Math.max(g,Math.abs(F[1])/Math.hypot(F[0],F[2]));
   const xyz=p(p(m(P,k**3),m(Q,3*t*k**2)),p(m(S,3*t*t*k),m(T,t**3)));
   err=Math.max(err,norm(v(xyz,point(a+(b-a)*t).P)));
  }return {minR,g,err};
 };
 let e=candidate(1,1),q=metrics(e);
 if(q.minR<6.04||q.g>.159){
  const attempts=[];for(let i=.78;i<=1.2201;i+=.01)for(let j=.78;j<=1.2201;j+=.01){
   const e=candidate(i,j),q=metrics(e);if(q.minR>=6.04&&q.g<=.159&&q.err<=.045)attempts.push({e,q});
  }
  attempts.sort((a,b)=>a.q.err-b.q.err);if(attempts[0])({e,q}=attempts[0]);
 }
 edges.push(e);
}
const ln=compileFixedRailLane("main",edges,.16,6,0),N=ln.lengthM;
const loc=(s,w,h=0)=>{const {position:[x,y,z],tangent:[a,,b]}=ln.at(s),n=Math.hypot(a,b);return [x-w*b/n,y+h,z+w*a/n];};
assert(norm(v(loc(0,0),W0.position))<1e-7&&norm(v(loc(N,0),E0.position))<1e-7&&dot(ln.at(0).tangent,W0.tangent)>.99985&&dot(ln.at(N).tangent,E0.tangent)<-.99985);
const ways=districts.flatMap(d=>d.ways), raw=json("src/world/plots.json"),{plotsClear}=await s.ssrLoadModule("/src/world/strata.ts");
const objs=[...districts.flatMap(d=>d.features).filter(f=>f.model&&f.points[0]?.[3]==="L0").map(f=>({id:f.id,x:f.points[0][0],z:f.points[0][2],r:/Pine|Tree/.test(f.model)?2.20:.65})),
 ...raw.plants.flatMap(([x,z,k],i)=>plotsClear(x,z)?[]:[{id:"plant."+i,x,z,r:.57*k+.25}]), ...raw.stones.flatMap(([x,z,k],i)=>plotsClear(x,z)?[]:[{id:"stone."+i,x,z,r:.8*k+.20}])].filter(p=>p.x>269&&p.x<301&&p.z>70&&p.z<100);
const wayNear=(w,x,z)=>{let d=Infinity;for(let i=1;i<w.points.length;i++){
 const a=w.points[i-1],b=w.points[i],dx=b[0]-a[0],dz=b[2]-a[2],q=dx*dx+dz*dz;if(a[3]!=="L0"||b[3]!=="L0"||q<1e-9)continue;
 const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/q));d=Math.min(d,Math.hypot(x-a[0]-t*dx,z-a[2]-t*dz)-w.width/2);
 }return d;};
const guard=(x,z)=>{
 const H=mesh(x,z),r=objs.find(o=>Math.hypot(x-o.x,z-o.z)<o.r+.32),p=ways.find(w=>wayNear(w,x,z)<.72);
 return !withinWorld(x,z)?"map boundary":waters.surface(x,z,H)||waters.surface(x,z,10.35)?"stock S4":p?.id??r?.id??(reserved(x,z,.3)?"protected surface":null);
};
const panels=Math.ceil(N/.55),cells=[],cutKeys=[],parts=[],ground=[],piers=[],portal=[],gutter=[];
const g=(a,b,w0,w1,y0,y1,role,id)=>parts.push(strip(loc,ID+"."+id,a,b,w0,w1,y0,y1,role));
for(let i=0;i<panels;i++){
 const a=i*N/panels,b=(i+1)*N/panels,s=(a+b)/2;
 const stripPoints=[a,s,b].flatMap(q=>[-1.92,-1.32,0,1.32,1.92].map(w=>loc(q,w)));
 const yHigh=Math.max(...stripPoints.map(([x,y,z])=>mesh(x,z)-y));ground.push({s,highestExposed:yHigh});
 if(yHigh>-.40){
  const [L0,R0,L1,R1]=[loc(a,-1.93),loc(a,1.93),loc(b,-1.93),loc(b,1.93)],p0=[L0,R0,R1,L1],cen=loc(s,0);
  const planes=p0.map((p,i)=>{const q=p0[(i+1)%4],j=(x)=>(q[0]-p[0])*(x[2]-p[2])-(q[2]-p[2])*(x[0]-p[0]);return x=>Math.sign(j(cen))*j(x);});
  const A=ln.at(a).position,B=ln.at(b).position,dx=B[0]-A[0],dz=B[2]-A[2],n=dx*dx+dz*dz,y=x=>A[1]+(B[1]-A[1])*((x[0]-A[0])*dx+(x[2]-A[2])*dz)/n;
  cells.push([...planes,x=>x[1]-y(x)+.67]);cutKeys.push([a,b]);
  for(const side of [-1,1]){
   const f=(s,w,l)=>{
    const [x,y,z]=loc(s,w),edge=loc(s,side*1.93),root=mesh(edge[0],edge[2]);
    if(l===0)return [x,y-.94,z];
    return [x,Math.max(y+.30,root+.085),z];
   };
   const a0=side<0?-1.93:1.58,a1=side<0?-1.58:1.93;
   parts.push(strip(f,ID+".retaining."+side+"."+i,a,b,a0,a1,0,1,"real-rock-anchored-cut-retaining-wall"));
  }
  g(a,b,-1.88,1.88,-1.15,-.53,"rock-cut-bearing-raft","raft."+i);
  // Visible shared-mesh open U-gutter, separated from the solid deck.
  // Its gravity falls west into a locked local termination; downstream
  // sleeve and basin are still only a separately reviewed design.
  g(a,b,-1.565,-1.400,-.28,-.20,"solid-cut-gutter-invert","gutter.floor."+i);
  g(a,b,-1.565,-1.545,-.20,.050,"solid-cut-gutter-west-rim","gutter.outer."+i);
  g(a,b,-1.420,-1.400,-.20,.050,"solid-cut-gutter-east-rim","gutter.inner."+i);
  gutter.push({a,b,grade:(loc(b,-1.485,-.20)[1]-loc(a,-1.485,-.20)[1])/(b-a)});

  if(a<.56)portal.push({s,exposedHeight:yHigh,selectedMode:"open physical portal; not attested deep cover"});
 }
 g(a,b,yHigh>-.40?-1.40:-1.46,1.46,-.29,0,"rail-deck","deck."+i);
 for(const w of [-.93,.93])g(a,b,w-.12,w+.12,-.55,-.16,"continuous-bearing-stringer","girder."+i+"."+w);
 for(const w of [-.53,.53]){
  g(a,b,w-.11,w+.11,0,.074,"rail-seat","seat."+i+"."+w);
  g(a,b,w-.039,w+.039,.047,.206,"running-head","head."+i+"."+w);
 }
}
// Short cast stone portal cheeks and crown lintel frame the open trench
// without imposing a false minimum cover on the visibly open cutting.
g(.02,.64,-1.89,1.89,3.22,3.49,"physical-portal-lintel","portal.crown");
const dryStart=cutKeys.at(-1).at(-1);
const selectPier=s=>{
 for(const a of [0,.20,-.20,.43,-.43,.70,-.70]){
  const P=s+a;if(P-dryStart<.43||P>N-.43)continue;
  const G=[-.45,0,.45].flatMap(q=>[-.57,0,.57].map(w=>loc(P+q,w)));
  if(G.some(([x,,z])=>guard(x,z)))continue;
  const y=loc(P,0)[1],T=Math.min(...G.map(([x,,z])=>mesh(x,z)))-y-.24;
  if(T>=-.68||T< -6.0)continue;
  return {s:P,low:T,realGround:G.map(([x,,z])=>[x,mesh(x,z),z])};
 }
 return null;
};
for(let s=dryStart+1.35;s<N-.4;s+=3.05){
 const p=selectPier(s);if(!p)continue;
 const i=piers.length;
 g(p.s-.41,p.s+.41,-.56,.56,p.low,-.42,"genuine-founded-bridge-pier","pier."+i);
 g(p.s-.43,p.s+.43,-1.14,1.14,-.57,-.22,"load-transfer-cap","cap."+i);
 piers.push({...p,id:ID+".pier."+i,cap:ID+".cap."+i});
}
const gaps=[dryStart,...piers.map(p=>p.s),N].slice(1).map((x,i)=>x-[dryStart,...piers.map(p=>p.s),N][i]);
assert(piers.length>=3&&Math.max(...gaps)<4.90,JSON.stringify({dryStart,piers,gaps}));
g(.03,.23,-1.40,1.40,.014,2.80,"real-closed-physical-stop","closed-s68");
g(N-.23,N-.03,-1.40,1.40,.014,2.80,"real-closed-physical-stop","closed-s100");
const headSource=parts.filter(p=>p.role==="running-head");
for(const w of [-.53,.53]){
 const list=headSource.filter(p=>p.id.endsWith("."+w)),vertices=list[0].vertices.slice(0,4),indices=[],pat=list[0].indices;
 for(const [i,q] of list.entries()){for(let j=0;j<4;j++)assert.deepEqual(vertices.at(-4+j),q.vertices[j]);vertices.push(...q.vertices.slice(4));indices.push(...pat.slice(12).map(j=>j+i*4));}
 indices.push(...pat.slice(0,6),...pat.slice(6,12).map(i=>i+(list.length-1)*4));
 parts.push({id:ID+".head.welded."+(w<0?"left":"right"),role:"running-head",vertices,indices});
}
for(let j=parts.length-1;j>=0;j--)if(headSource.includes(parts[j]))parts.splice(j,1);
const before=[],after=[],cut=[];let clipChecks=0,maxDepth=0;
for(let x=268;x<300;x++)for(let z=71;z<99;z++){
 const a=[x,height(x,z),z],b=[x,height(x,z+1),z+1],c=[x+1,height(x+1,z),z],d=[x+1,height(x+1,z+1),z+1];
 for(const [i,t] of [[0,[a,b,c]],[1,[b,d,c]]]){
  const re=subtractCells(t,cells,poly=>{
   for(let j=0;j<poly.length;j++)for(let k=0;k<=6;k++){
    const x=poly[j],y=poly[(j+1)%poly.length],P=p(x,m(v(y,x),k/6)),block=guard(P[0],P[2]);
    clipChecks++;assert(!block,JSON.stringify({cutConflict:block,P}));
   }
  });
  before.push(t);after.push(...(re??[t]));if(re)cut.push({cell:[x,z],triangleIndex:i,replaceWith:re});
 }
}
assert(cut.length>15&&clipChecks>200);
function mounted(world,a){
 const q=Float32Array.from(a.vertices.flat()),c=[0,0,0];for(let i=0;i<q.length;i++)c[i%3]+=q[i]/(q.length/3);
 return world.createCollider(worldR.ColliderDesc.trimesh(q.map((v,i)=>v-c[i%3]),Uint32Array.from(a.indices),worldR.TriMeshFlags.FIX_INTERNAL_EDGES).setTranslation(...c));
}
const geom=new worldR.Cuboid(1.70,(2.775-.352)/2,1.145),P=q=>q.p.clone().addScaledVector(q.u,(2.775+.352)/2);
const pos=([x,y,z])=>({x,y,z});
function verify(mode){
 const w=new worldR.World({x:0,y:0,z:0}), ids=new Map(),heads=new Set();
 const land=w.createCollider(nativeVertices(worldR,mode==="wrong-no-cut"?before:after));ids.set(land.handle,"stock-terrain");
 let current=ln,all=parts;
 if(mode==="masked-join-test"){
  current=compileFixedRailLane("main",[...left.edges,...edges,...right.edges],.16,6,0);
  const skips=[W0.cap,E0.cap,ID+".closed-s68",ID+".closed-s100"];
  all=[...left.parts,...parts,...right.parts].filter(p=>!skips.includes(p.id));
 }
 for(const p of all){
  if(mode==="missing-pier"&&p.id===piers[0].id)continue;
  const a=mounted(w,p);ids.set(a.handle,p.id);if(p.role==="running-head")heads.add(a.handle);
 }
 w.step();
 function swe(a,b){
  const size=Math.ceil(Math.abs(b-a)/.26);
  for(let i=0;i<size;i++){
   const A=railFrame(current.at(a+(b-a)*i/size)),B=railFrame(current.at(a+(b-a)*(i+1)/size)),s=P(A),t=P(B);
   const col=w.castShape(s,A.q,t.clone().sub(s),geom,.022,1,true)?.collider??w.intersectionWithShape(t,B.q,geom);
   if(col)return ids.get(col.handle);
  }return null;
 }
 let calls=0,hits={},headMiss=0,headN=0,maxHeadErr=0,supports=[];
 if(mode==="masked-join-test"){
  for(const f of [left.lengthM,left.lengthM+N]){
   for(const d of [-1,1])for(let a=f-2.40;a<=f+2.401;a+=.12){
    const b=Math.max(f-2.40,Math.min(f+2.40,a+d*1.9872));if(Math.abs(b-a)<.001)continue;const h=swe(a,b);if(h)hits[h]=(hits[h]??0)+1;calls++;
   }
   for(let ds of [-.12,-.09,-.058,-.03,.03,.058,.09,.12])for(const u of [-.53,.53]){
    const a=railFrame(current.at(f+ds)),p=a.p.clone().addScaledVector(a.right,u);p.y+=.38;
    const z=w.castRay(new worldR.Ray(p,{x:0,y:-1,z:0}),.36,true,undefined,undefined,undefined,undefined,u=>heads.has(u.handle));
    headN++;if(z)maxHeadErr=Math.max(maxHeadErr,Math.abs(z.timeOfImpact-.174));else headMiss++;
   }
  }
 }else{
  for(const d of [-1,1])for(let a=2.65;a<N-2.65;a+=.075){
   const b=Math.min(N-2.65,Math.max(2.65,a+d*1.9872));if(Math.abs(a-b)<1e-6)continue;
   const h=swe(a,b);if(h)hits[h]=(hits[h]??0)+1;calls++;
  }
  for(let s=.09;s<N-.09;s+=.125)for(const u of [-.53,.53]){
   const a=loc(s,u,.38),q=w.castRay(new worldR.Ray(pos(a),{x:0,y:-1,z:0}),.36,true,undefined,undefined,undefined,undefined,c=>heads.has(c.handle));
   headN++;if(q)maxHeadErr=Math.max(maxHeadErr,Math.abs(q.timeOfImpact-.174));else headMiss++;
  }
  for(const p of piers){
   const q=w.castRay(new worldR.Ray(pos(loc(p.s,0,-.30)),{x:0,y:-1,z:0}),5,true,undefined,undefined,undefined,undefined,a=>ids.get(a.handle)===p.id);supports.push(!!q);
  }
 }
 const caps=mode==="masked-join-test"?[]:[swe(2.35,1.1),swe(N-2.35,N-1.1)];
 w.free();return {mode,calls,hits,headMiss,headN,maxHeadErr,supports,caps};
}
const [actual,uncut,missing,joined]=["built","wrong-no-cut","missing-pier","masked-join-test"].map(verify);
console.error(JSON.stringify({actual,uncut,missing,joined,cut:cut.length,dryStart,piers:piers.map(p=>p.s),length:N}));
assert(Object.keys(actual.hits).length===0&&actual.headMiss===0&&actual.maxHeadErr<.0035&&actual.supports.every(Boolean)&&actual.caps.every(p=>p?.includes(".closed-")));
assert(uncut.hits["stock-terrain"]>0&&missing.supports[0]===false&&missing.supports.slice(1).every(Boolean));
assert(Object.keys(joined.hits).length===0&&joined.headMiss===0&&joined.maxHeadErr<.004);
const {runoffPulse}=await import("./m02-forge-runoff-kit.mjs");
assert(gutter.length>12&&gutter.every(p=>p.grade>.018));
const DW=new worldR.World({x:0,y:0,z:0}),gIDs=new Set();
for(const f of parts.filter(p=>p.id.includes(".gutter.")))gIDs.add(mounted(DW,f).handle);
DW.step();
const q0={x:0,y:0,z:0,w:1};
let physicalGutter=0;for(const f of gutter){
 const S=(f.a+f.b)/2,q=pos(loc(S,-1.485,-.139)),ball=new worldR.Ball(.034);
 assert(!DW.intersectionWithShape(q,q0,ball));
 const base=DW.castRay(new worldR.Ray(pos(loc(S,-1.485,-.065)),{x:0,y:-1,z:0}),.18,true);
 assert(base&&gIDs.has(base.collider.handle));physicalGutter++;
}
const X=loc(dryStart*.5,-1.485,-.139),plug=DW.createCollider(worldR.ColliderDesc.ball(.058).setTranslation(...X));DW.step();
assert(DW.intersectionWithShape(pos(X),q0,new worldR.Ball(.034))?.handle===plug.handle);
DW.free();
const rain={intensityMMH:50,areaM2:239,runoffCoefficient:.8,apronCapacityM3:.30,sections:Array.from({length:5},()=>({capacityM3ps:.008,poolM3:.035}))};
const rainPositive=runoffPulse(rain),rainBlocked=runoffPulse({...rain,closedSection:2});
assert(rainPositive.deliveredM3>.1&&rainBlocked.deliveredM3===0&&rainBlocked.slabSpillM3>.01);
console.log(JSON.stringify({schema:"windstars.m02.north.last-gap.candidate.v1",status:"32m physical terrain construction; sealed external ports and no route grant; native positive only",
 sources:{field:sha(read(field)),survey:sha(read(process.argv[6])),pine:sha(read(pineFile)),fern:sha(read(fernFile)),gravitySite:sha(read(drainFile))},
 geometry:{id:ID,gaugeM:1.06,lengthM:N,edges,parts,mountGroups:[parts.slice(0,265),parts.slice(265)].map((rows,i)=>({id:ID+".group."+i,partIds:rows.map(p=>p.id),atomicFullBatch:true})),terrainDiff:cut,routeLinks:[],ports:[{id:ID+".s68",position:loc(0,0),tangent:ln.at(0).tangent.map(x=>-x),peer:W0.id,cap:ID+".closed-s68",lockedClosed:true},{id:ID+".s100",position:loc(N,0),tangent:ln.at(N).tangent,peer:E0.id,cap:ID+".closed-s100",lockedClosed:true}]},
 proof:{actual,uncut,missing,joined,cutRows:cut.length,clipChecks,firstBridgeAfterM:dryStart,piers,gaps,portal,rockBand:"Approved width only, visibly open retaining walls rather than pretending rock cover; guard rejected any existing root, water or way.",rain:{physicalGutterSections:physicalGutter,minGutterGrade:Math.min(...gutter.map(p=>p.grade)),solidPlugNegative:true,positive:rainPositive,blocked:rainBlocked,candidateDischarge:drain.drain.sites[0].xyz,status:"Local U-gutter built and proof tested, no physical whole catchment to dry outfall or in-game rain; keep all public gates closed."},actualGameplayNOT_RUN:true}}));
}finally{await s.close();}
