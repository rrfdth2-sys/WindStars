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
const [,,,,,,,rev3col,blockedWest]=process.argv;
assert.equal(sha(read(rev3col)),"aeec7c41d2c03b1308a59cd4e84f3f9057059f697f24097debe98229d5b77167");
assert.equal(json(blockedWest).results.length,3);
const left=156.5,right=station, midS=165.0;
const S=s=>s>=station-1e-6?{P:E.position,T:u(v([0,0,0],E.tangent)).map(x=>x/Math.hypot(E.tangent[0],E.tangent[2]))}:point(s);
const src=json(process.argv[5]).geometry;
const ways=districts.flatMap(d=>d.ways), nearby=districts.flatMap(d=>d.features).filter(f=>f.model&&f.points[0][3]==="L0");
function nearest(w,x,z){
 let best={d:Infinity};
 for(let i=1;i<w.points.length;i++){
  const a=w.points[i-1],b=w.points[i],dx=b[0]-a[0],dz=b[2]-a[2],n=dx*dx+dz*dz;if(a[3]!=="L0"||b[3]!=="L0"||n<1e-8)continue;
  const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/n)),d=Math.hypot(x-a[0]-t*dx,z-a[2]-t*dz)-w.width/2;
  if(d<best.d)best={d,y:a[1]+t*(b[1]-a[1]),id:w.id};
 }return best;
}
const {plotsClear}=await s.ssrLoadModule("/src/world/strata.ts");
const stock=json("src/world/plots.json");
const rootsGeo=[...nearby.map(f=>({id:f.id,x:f.points[0][0],z:f.points[0][2],r:/Tree|Pine/.test(f.model)?2.0:.60,
 lo:f.points[0][1],hi:f.points[0][1]+(/Tree|Pine/.test(f.model)?8:2)*(f.scale??1)})),
 ...stock.plants.flatMap(([x,z,k],i)=>plotsClear(x,z)?[]:[{id:"plant."+i,x,z,r:.58*k,lo:height(x,z),hi:height(x,z)+6.8*k}]),
 ...stock.stones.flatMap(([x,z,k],i)=>plotsClear(x,z)?[]:[{id:"stone."+i,x,z,r:.8*k,lo:height(x,z)-.8*k,hi:height(x,z)+.8*k}])].filter(p=>p.x>311&&p.x<344&&p.z>78&&p.z<111);
const plotMask=(x,z)=>layout.plots.find(q=>{const A=q.yaw*Math.PI/180,n=x-q.center[0],m=z-q.center[1],X=n*Math.cos(A)-m*Math.sin(A),Y=n*Math.sin(A)+m*Math.cos(A),e=layout.envelopes[q.model];return Math.abs(X)<e.visibleX+.45&&Math.abs(Y)<e.visibleZ+.45;})?.id??null;
function footingPoint(x,z){
 const y=mesh(x,z),obj=rootsGeo.find(p=>Math.hypot(p.x-x,p.z-z)<p.r+.4), road=ways.map(w=>nearest(w,x,z)).find(q=>q.d<.85);
 return {x,y,z,bad:!withinWorld(x,z)?"world boundary":waters.surface(x,z,y)||waters.surface(x,z,10.35)?"S4 wet":road?.id??obj?.id??plotMask(x,z)??(reserved(x,z,.3)?"reserved":null)};
}
const RAPIER=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await RAPIER.init();
const W=new RAPIER.World({x:0,y:0,z:0}),ids=new Map(),heads=new Set();
const THREE=await import("three"),Vec=THREE.Vector3,QUAT=THREE.Quaternion,Mat=THREE.Matrix4,up=new Vec(0,1,0);
const B=read(rev3col),J=B.readUInt32LE(12),G=JSON.parse(B.subarray(20,20+J)),bin=28+J,primitive=G.meshes[0].primitives[0],pa=G.accessors[primitive.attributes.POSITION],ia=G.accessors[primitive.indices];
assert(ia.count===37*36&&pa.componentType===5126&&[5123,5125].includes(ia.componentType));
const offset=r=>bin+(r.byteOffset??0)+(G.bufferViews[r.bufferView].byteOffset??0);
const Index=j=>ia.componentType===5125?B.readUInt32LE(offset(ia)+j*4):B.readUInt16LE(offset(ia)+j*2);
const P=j=>new Vec(...[0,1,2].map(i=>B.readFloatLE(offset(pa)+Index(j)*12+i*4)));
const q0=new QUAT().setFromAxisAngle(up,-84*Math.PI/180),origin=new Vec(326,17.745,107);
for(let j=0;j<ia.count;j+=36){
 const A=P(j),U=P(j+1).sub(A),V=P(j+5).sub(A),X=A.clone().sub(P(j+7)),L=[U.length(),V.length(),X.length()];
 const c=A.clone().addScaledVector(U,.5).addScaledVector(V,.5).addScaledVector(X,-.5).applyQuaternion(q0).add(origin);
 const q=q0.clone().multiply(new QUAT().setFromRotationMatrix(new Mat().makeBasis(U.normalize(),V.normalize(),X.normalize())));
 ids.set(W.createCollider(RAPIER.ColliderDesc.cuboid(...L.map(a=>a/2)).setTranslation(...c.toArray()).setRotation(q)).handle,"old-cw-loft."+j/36);
}
const tri=[];
for(let x=317;x<=341;x++)for(let z=85;z<=108;z++){
 const a=[x,height(x,z),z],b=[x+1,height(x+1,z),z],c=[x,height(x,z+1),z+1],d=[x+1,height(x+1,z+1),z+1];tri.push([a,c,b],[d,b,c]);
}
const land=W.createCollider(nativeVertices(RAPIER,tri));ids.set(land.handle,"stock-ground");
const ID="m02.north.rev3-dry-trestle";
const sequence=[left,midS,right],edges=[];
for(let k=0;k<2;k++){
 const a=sequence[k],b=sequence[k+1],marks=[a,...L.flatMap(x=>[x.s,x.s+x.len]).filter(q=>q>a+1.05&&q<b-1.05),b].sort((a,b)=>a-b).filter((q,i,x)=>!i||q-x[i-1]>1.05);
 const div=marks.flatMap((a,i)=>{if(i===marks.length-1)return [a];const b=marks[i+1],k=Math.max(1,Math.ceil((b-a)/1.65));return Array.from({length:k},(_,j)=>a+(b-a)*j/k);});
 for(let j=1;j<div.length;j++){
  const a=div[j-1],b=div[j],A=S(a),B=S(b),s=(b-a)/3;
  edges.push({id:ID+".curve."+k+"."+j,points:[A.P,p(A.P,m(A.T,s)),v(B.P,m(B.T,s)),B.P]});
 }
}
const line=compileFixedRailLane("main",edges,.16,6,0),N=line.lengthM,lmid=line.edges.find(q=>q.id.includes(".curve.1.")).s0;
const loc=(s,w,h=0)=>{
 const {position:[x,y,z],tangent:[a,,b]}=line.at(s),n=Math.hypot(a,b);
 return [x-w*b/n,y+h,z+w*a/n];
};
const PEnd=line.at(N),gap=norm(v(PEnd.position,E.position)),direction=-dot(PEnd.tangent,E.tangent);
assert(gap<1e-8&&direction>.99985);
const parts=[],supports=[],roadCheck=[];
const push=(s0,s1,a,b,lo,hi,role,id)=>parts.push(strip(loc,ID+"."+id,s0,s1,a,b,lo,hi,role));
function candidate(s){
 const list=[];
 for(const a of [-.44,0,.44])for(const b of [-.55,0,.55]){
  const [x,,z]=loc(s+a,b),p=footingPoint(x,z);list.push(p);
 }
 return {s,list,ok:list.every(x=>!x.bad)};
}
const target=[.60,4.10,7.6,11.10,14.6,17.5].filter(s=>s<N-.4),reservedFoot=[];
for(const i of target){
 const c=[0,.20,-.20,.40,-.40,.62,-.62,.90,-.90].map(d=>candidate(i+d)).filter(c=>c.s>.46&&c.s<N-.46&&c.ok&&supports.every(k=>Math.abs(k.s-c.s)>1.3))[0];
 if(!c){reservedFoot.push({requestedAt:i,reason:candidate(i).list.filter(q=>q.bad)});continue;}
 const q=loc(c.s,0),depth=Math.min(...c.list.map(q=>q.y))-q[1]-.25,top=-.53,ID0=supports.length;
 assert(top-depth>1.2&&top-depth<8&&c.list.every(p=>p.y-q[1]<-.40));
 const before=parts.length;
 push(c.s-.40,c.s+.40,-.50,.50,depth,-.46,"founded-dry-pier","pier."+ID0);
 push(c.s-.41,c.s+.41,-1.16,1.16,-.60,-.29,"continuous-cap-girder-contact","crosshead."+ID0);
 supports.push({...c,depth,actualIDs:parts.slice(before).map(p=>p.id)});
}
const spans=[0,...supports.map(p=>p.s).sort((a,b)=>a-b),N].slice(1).map((a,i)=>a-[0,...supports.map(p=>p.s).sort((a,b)=>a-b),N][i]);
assert(supports.length>=4&&Math.max(...spans)<5.5,JSON.stringify({spans,reservedFoot}));
for(let j=0,jj=Math.ceil(N/.59);j<jj;j++){
 const a=j*N/jj,b=(j+1)*N/jj,s=(a+b)/2;
 push(a,b,-1.36,1.36,-.30,0,"carriage-deck","deck."+j);
 for(const w of [-.91,.91])push(a,b,w-.12,w+.12,-.53,-.18,"bridge-girder","girder."+j+"."+w);
 for(const w of [-.53,.53]){
  push(a,b,w-.12,w+.12,0,.075,"rail-seat","seat."+j+"."+w);
  push(a,b,w-.039,w+.039,.047,.206,"running-head","head."+j+"."+w);
 }
 for(const d of [-1.36,-.92,0,.92,1.36]){
  const [x,y,z]=loc(s,d,-.53),h=mesh(x,z);
  assert(withinWorld(x,z)&&!waters.surface(x,z,h)&&!waters.surface(x,z,10.35));
  for(const q of ways.map(w=>nearest(w,x,z)).filter(r=>r.d<.32)){
   const slack=y-Math.max(h,q.y);assert(slack>=2.40,JSON.stringify({walkway:q,lowBeam:y,s,d,slack}));
   roadCheck.push({s,q,d,slack});
  }
 }
}
push(.03,.24,-1.39,1.39,.01,2.8,"closed-physical-engineering-stop","closed-north");
push(N-.24,N-.03,-1.39,1.39,.01,2.8,"closed-physical-engineering-stop","closed-rev3");
function mounted(a,steel=false){
 const c=a.vertices.reduce((p,v)=>p.map((q,i)=>q+v[i]/a.vertices.length),[0,0,0]),h=W.createCollider(RAPIER.ColliderDesc.trimesh(Float32Array.from(a.vertices.flatMap(v=>v.map((q,i)=>q-c[i]))),Uint32Array.from(a.indices)).setTranslation(...c));
 ids.set(h.handle,a.id);if(steel)heads.add(h.handle);
 return h;
}
for(const p of parts)mounted(p,p.role==="running-head");
W.step();
const hull=new RAPIER.Cuboid(1.70,(2.775-.352)/2,1.145),center=q=>q.p.clone().addScaledVector(q.u,(2.775+.352)/2),hits=[];
let nativeSweeps=0;
for(const d of [-1,1])for(let a=2.65;a<N-2.65;a+=.06){
 const b=Math.min(N-2.65,Math.max(2.65,a+d*1.9872)),n=Math.ceil(Math.abs(b-a)/.26);
 for(let i=0;i<n;i++){
  const A=railFrame(line.at(a+(b-a)*i/n)),B=railFrame(line.at(a+(b-a)*(i+1)/n)),P=center(A),Q=center(B);
  const h=W.castShape(P,A.q,Q.clone().sub(P),hull,.022,1,true)?.collider??W.intersectionWithShape(Q,B.q,hull);
  nativeSweeps++;if(h){hits.push({a,b,id:ids.get(h.handle)});break;}
 }
}
assert(!hits.length,JSON.stringify(hits.slice(0,8)));
const stand=(a,id,q,dist)=>W.castRay(new RAPIER.Ray(new Vec(...q),{x:0,y:-1,z:0}),dist,true,undefined,undefined,undefined,undefined,c=>ids.get(c.handle)===id);
let nativeBear=0,negBearing=0, maxLowerClear=Infinity;
for(const s of supports){
 for(const w of [-.91,.91]){
  const K=loc(s.s,w,-.25),r=stand(s,s.actualIDs[1],K,.45);assert(r);
  nativeBear++;
 }
 const c=s.list[4],geo=stand(s,"stock-ground",[c.x,c.y+.8,c.z],1.04);assert(geo);
 const b=[...W.colliders.getAll()].find(h=>ids.get(h.handle)===s.actualIDs[0]);assert(b);
 const miss=W.castRay(new RAPIER.Ray(new Vec(...loc(s.s,0,-.38)),{x:0,y:-1,z:0}),8,true,undefined,undefined,undefined,undefined,v=>ids.get(v.handle)===s.actualIDs[0]&&v.handle!==b.handle);
 if(!miss)negBearing++;
}
const endV=loc(N,0),startV=loc(0,0);
const guards=parts.filter(a=>a.role.startsWith("closed-")).map(q=>q.id);assert(guards.length===2);
let steel=0, maxSteel=0;
for(let s=.075;s<N-.075;s+=.15)for(const w of [-.53,.53]){
 const P=loc(s,w,.38),q=W.castRay(new RAPIER.Ray(new Vec(...P),{x:0,y:-1,z:0}),.39,true,undefined,undefined,undefined,undefined,b=>heads.has(b.handle));assert(q);
 steel++;maxSteel=Math.max(maxSteel,Math.abs(q.timeOfImpact-.174));
}
const probe=(line,a,b)=>{
 const n=Math.ceil(Math.abs(a-b)/.26);
 for(let i=0;i<n;i++){
  const A=railFrame(line.at(a+(b-a)*i/n)),B=railFrame(line.at(a+(b-a)*(i+1)/n)),P=center(A),Q=center(B);
  const H=W.castShape(P,A.q,Q.clone().sub(P),hull,.022,1,true)?.collider??W.intersectionWithShape(Q,B.q,hull);
  if(H)return ids.get(H.handle);
 }
 return null;
};
const realStop=[probe(line,2.4,1.17),probe(line,N-2.4,N-1.17)];assert(realStop.every(k=>guards.includes(k)));
const bridge=src.edges.slice().reverse().map(a=>({...a,points:a.points.slice().reverse()}));
const combined=compileFixedRailLane("main",[...edges,...bridge],.16,6,0);
const internalCap=W.colliders.getAll().find(q=>ids.get(q.handle)===guards[1]);
W.removeCollider(internalCap,false); // independent geometric qualification only
for(const p of src.parts)mounted(p,p.role==="running-head");
W.step();
let seamSteel=0,seamMax=0;const joinedHeads=new Set(),joinedSweeps=[];
for(const s of [-.14,-.095,-.05,-.02,.02,.05,.095,.14])for(const side of [-.53,.53]){
 const f=railFrame(combined.at(N+s)),q=f.p.clone().addScaledVector(f.right,side);q.y+=.38;
 const h=W.castRay(new RAPIER.Ray(q,{x:0,y:-1,z:0}),.39,true,undefined,undefined,undefined,undefined,c=>heads.has(c.handle));
 assert(h);joinedHeads.add(ids.get(h.collider.handle));seamSteel++;seamMax=Math.max(seamMax,Math.abs(h.timeOfImpact-.174));
}
for(const [a,b] of [[N-3.5,N+3.5],[N+3.5,N-3.5]])joinedSweeps.push({a,b,hit:probe(combined,a,b)});
assert(joinedSweeps.every(p=>!p.hit)&&seamMax<.0035,JSON.stringify({joinedSweeps,seamMax}));
W.free();
console.log(JSON.stringify({schema:"windstars.m02.north.rev3-dry-trestle.candidate.v1",state:"Actual closed dry trestle candidate; no rail open, no old-cottage change; no true Web or Android",sources:{field:sha(read(field)),approved:sha(read(process.argv[6])),rev3:sha(read(process.argv[5])),cottagePhysicalGLB:sha(read(rev3col)),s68Blocked:sha(read(blockedWest))},geometry:{id:ID,revision:1,gaugeM:1.06,edges,parts,lengthM:N,planRange:[left,station],midM:lmid,terrainDiff:[],links:[],ports:[{id:"m02.north.rev3-dry-trestle.north",position:startV,tangent:line.at(0).tangent.map(x=>-x),lockedClosed:true,cap:guards[0]},{id:"m02.north.return.port.rev3-same-port",position:endV,tangent:PEnd.tangent,lockedClosed:true,cap:guards[1],matchExisting:E.id}]},proof:{gap,direction,supports,spans,nativeSweeps,steel,maxSteel,nativeBear,negBearing,actualLoftCollisionBoxes:37,realStop,detachedExactSeam:{capOmissionFixtureOnly:guards[1],seamSteel,seamMax,joinedSweeps,joinedHeads:[...joinedHeads]},nonNativeDryRoadClearChecks:roadCheck,minRadiusM:Math.min(...line.edges.map(e=>e.radius??Infinity)),maxGrade:Math.max(...line.edges.map(e=>e.grade)),doNotReportWholeReturnLinked:true}}));
}finally{await s.close();}
