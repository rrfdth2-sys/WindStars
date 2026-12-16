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
const [,,,,,,,rev3col,blockedWest,priorEastFile]=process.argv;
assert.equal(sha(read(rev3col)),"aeec7c41d2c03b1308a59cd4e84f3f9057059f697f24097debe98229d5b77167");
assert.equal(json(blockedWest).results.length,3);
const left=100.00,right=136.00, midS=118.44898521813748;
const S=s=>s>=station-1e-6?{P:E.position,T:u(v([0,0,0],E.tangent)).map(x=>x/Math.hypot(E.tangent[0],E.tangent[2]))}:point(s);
assert.equal(sha(read(priorEastFile)),"d788792442c80b70a3fcc9d65bfc094e47bb5a5b553702a060a427856a461dbd");
const src=json(priorEastFile).geometry,oldPeer=src.ports[0];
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
 ...stock.stones.flatMap(([x,z,k],i)=>plotsClear(x,z)?[]:[{id:"stone."+i,x,z,r:.8*k,lo:height(x,z)-.8*k,hi:height(x,z)+.8*k}])].filter(p=>p.x>290&&p.x<344&&p.z>65&&p.z<111);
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
for(let x=293;x<=342;x++)for(let z=65;z<=88;z++){
 const a=[x,height(x,z),z],b=[x+1,height(x+1,z),z],c=[x,height(x,z+1),z+1],d=[x+1,height(x+1,z+1),z+1];tri.push([a,c,b],[d,b,c]);
}
const land=W.createCollider(nativeVertices(RAPIER,tri));ids.set(land.handle,"stock-ground");
const ID="m02.north.fern-trestle";
const sequence=[left,midS,right],edges=[];
for(let k=0;k<2;k++){
 const a=sequence[k],b=sequence[k+1],marks=[a,...L.flatMap(x=>[x.s,x.s+x.len]).filter(q=>q>a+1.05&&q<b-1.05),b].sort((a,b)=>a-b).filter((q,i,x)=>!i||q-x[i-1]>1.05);
 let div=marks.flatMap((a,i)=>{if(i===marks.length-1)return [a];const b=marks[i+1],k=Math.max(1,Math.floor((b-a)/1.60));return Array.from({length:k},(_,j)=>a+(b-a)*j/k);});
 if(k===1)div.splice(div.length-2,1);
 for(let j=1;j<div.length;j++){
  const a=div[j-1],b=div[j],A=S(a),B=S(b),s=(b-a)/3;
  const id=ID+".curve."+k+"."+j,d=s;
  const candidate=(u,w)=>({id,points:[A.P,p(A.P,m(A.T,d*u)),v(B.P,m(B.T,d*w)),B.P]});
  const metrics=e=>{
   const [A,B,C,D]=e.points,U=v(B,A),V=v(C,B),W=v(D,C),cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
   let minR=Infinity,g=0,err=0;
   for(let j=0;j<=20;j++){
    const t=j/20,jj=1-t,F=p(p(m(U,jj*jj),m(V,2*t*jj)),m(W,t*t)),S=m(p(m(v(V,U),jj),m(v(W,V),t)),2);
    const curvature=norm(cross3(F,S))/(3*norm(F)**3);if(curvature>1e-10)minR=Math.min(minR,1/curvature);
    g=Math.max(g,Math.abs(F[1])/Math.hypot(F[0],F[2]));
    const xyz=p(p(m(A,jj**3),m(B,3*t*jj**2)),p(m(C,3*t*t*jj),m(D,t**3)));
    err=Math.max(err,norm(v(xyz,point(a+(b-a)*t).P)));
   } return {minR,g,err};
  };
  let e=candidate(1,1),q=metrics(e);
  if(q.minR<6.045||q.g>.1595){
   const tweaks=[];for(let y=.78;y<=1.2201;y+=.01)for(let z=.78;z<=1.2201;z+=.01){
    const e=candidate(y,z),q=metrics(e);if(q.minR>=6.045&&q.g<=.1595&&q.err<=.045)tweaks.push({e,q});
   }
   tweaks.sort((a,b)=>a.q.err-b.q.err);
   if(tweaks[0])({e,q}=tweaks[0]);else console.error(JSON.stringify({ID,id,a,b,q,div}));
  }
  edges.push(e);
 }
}
const line=compileFixedRailLane("main",edges,.16,6,0),N=line.lengthM,lmid=line.edges.find(q=>q.id.includes(".curve.1.")).s0;
const loc=(s,w,h=0)=>{
 const {position:[x,y,z],tangent:[a,,b]}=line.at(s),n=Math.hypot(a,b);
 return [x-w*b/n,y+h,z+w*a/n];
};
const PEnd=line.at(N),gap=norm(v(PEnd.position,oldPeer.position)),direction=-dot(PEnd.tangent,oldPeer.tangent);
assert(gap<1e-8&&direction>.99985);
const parts=[],supports=[],roadCheck=[];
const push=(s0,s1,a,b,lo,hi,role,id)=>parts.push(strip(loc,ID+"."+id,s0,s1,a,b,lo,hi,role));
function candidate(s){
 const list=[];
 for(const a of [-.52,0,.52])for(const b of [-.69,0,.69]){
  const [x,,z]=loc(s+a,b),p=footingPoint(x,z);list.push(p);
 }
 return {s,list,ok:list.every(x=>!x.bad)};
}
const target=Array.from({length:15},(_,i)=>.70+i*3.38).filter(s=>s<N-.68),reservedFoot=[];
for(const i of target){
 const c=[0,.20,-.20,.40,-.40,.62,-.62,.9,-.9,1.20,-1.20,1.50,-1.50].map(d=>candidate(i+d)).filter(c=>c.s>.46&&c.s<N-.46&&c.ok&&supports.every(k=>Math.abs(k.s-c.s)>1.3))[0];
 if(!c){reservedFoot.push({requestedAt:i,reason:candidate(i).list.filter(q=>q.bad)});continue;}
 const q=loc(c.s,0),depth=Math.min(...c.list.map(q=>q.y))-q[1]-.25,top=-.53,ID0=supports.length;
 assert(top-depth>1.2&&top-depth<8.5&&c.list.every(p=>p.y-q[1]<-.40));
 const before=parts.length;
 const h=top-depth;
 const pier=(lo,hi,skew,part)=>push(c.s-.46,c.s+.46,lo,hi,depth,hi===.56?-.46:-.46,"founded-dry-pier",part);
 // A wide keyed pad, paired full-height shafts, and actual diagonal
 // braces on the transverse frame. Geometry is the same for render and
 // collision; there is no continuous fill under the dry valley.
 push(c.s-.50,c.s+.50,-.67,.67,depth,depth+.46,"keyed-founding-pad","foot."+ID0);
 push(c.s-.42,c.s+.42,-.57,-.24,depth+.42,-.46,"founded-dry-pier","pole."+ID0+".left");
 push(c.s-.42,c.s+.42,.24,.57,depth+.42,-.46,"founded-dry-pier","pole."+ID0+".right");
 push(c.s-.43,c.s+.43,-1.16,1.16,-.60,-.29,"continuous-cap-girder-contact","crosshead."+ID0);
 for(const [p,Q] of [[0,.50],[.50,1]])for(const sign of [-1,1]){
  const H0=depth+.48+p*(h-.54),H1=depth+.48+Q*(h-.54);
  const brace=(d,w,y)=>loc(c.s+w,-sign*.40+sign*.80*d,H0+d*(H1-H0)+y);
  parts.push(strip(brace,ID+".bracing."+ID0+"."+p+"."+sign,0,1,-.09,.09,-.095,.095,"cross-braced-load-path"));
 }
 supports.push({...c,depth,actualIDs:parts.slice(before).map(p=>p.id)});
}
const spans=[0,...supports.map(p=>p.s).sort((a,b)=>a-b),N].slice(1).map((a,i)=>a-[0,...supports.map(p=>p.s).sort((a,b)=>a-b),N][i]);
const crossed=reservedFoot.flatMap(f=>f.reason.map(p=>p.bad)), prevLine=compileFixedRailLane("main",src.edges,.16,6,0),priorParts=src.parts;
const prior0=json(priorEastFile).proof.supports[0];
assert(prior0.s<1);
const prevLoc=(s,w,h)=>{const q=prevLine.at(s),[a,,b]=q.tangent,n=Math.hypot(a,b);return [q.position[0]-b*w/n,q.position[1]+h,q.position[2]+a*w/n];};
const compositeLoc=(s,w,h)=>s<=N?loc(s,w,h):prevLoc(s-N,w,h);
const deepPieces=[],minLower=[],truss=[];
const tPoints=[...supports.map(q=>({s:q.s,cap:q.actualIDs[3]})).sort((a,b)=>a.s-b.s),{s:N+prior0.s,cap:prior0.actualIDs[3]}];
assert(tPoints[0].s<=1.05&&tPoints.length>=8);
for(let i=1;i<tPoints.length;i++){
 const A=tPoints[i-1],B=tPoints[i],dist=B.s-A.s;
 if(dist<=5.1)continue;
 const tall=dist>11.8;assert(tall?dist<16.4:dist<11.8,JSON.stringify({forbiddenSpan:dist,a:A.s,b:B.s,crossed,reservedFoot}));
 const key="span."+i;
 truss.push({A,B,dist,key,structuralFamily:tall?"full-deep-through-truss":"short-underslung-truss"});
 for(let k=0,n=Math.ceil(dist/.54);k<n;k++){
 const a=A.s+k*dist/n,b=A.s+(k+1)*dist/n;
 for(const w of (tall?[-1.68,1.68]:[-.92,.92])){
  for(const [lo,hi,suffix] of (tall?[[ -.43,-.26,"lower"],[3.23,3.46,"upper"]]:[[-.86,-.73,"lower"],[-.40,-.29,"upper"]])){
   const q=strip(compositeLoc,ID+"."+key+"."+suffix+"."+k+"."+w,a,b,w-.10,w+.10,lo,hi,"long-undisturbed-fern-belt-chord");parts.push(q);deepPieces.push(q.id);
  }
  const L=tall?-.35:-.78,H=tall?3.35:-.35;
  const Y=k%2===0?L:H,Z=k%2===0?H:L;
  const f=(s,u,h)=>compositeLoc(s,u,Y+(s-a)*(Z-Y)/(b-a)+h);
  const q=strip(f,ID+"."+key+".diagonal."+k+"."+w,a,b,w-.068,w+.068,-.06,.06,"visible-bearing-diagonal");parts.push(q);deepPieces.push(q.id);
  const [x,y,z]=compositeLoc((a+b)/2,w,tall?-.43:-.86),G=mesh(x,z);
  for(const q of ways.map(r=>nearest(r,x,z)).filter(q=>q.d<.36)){
    const clearance=y-Math.max(G,q.y);assert(clearance>=2.40,JSON.stringify({road:q.id,clearance,x,y,z}));
    minLower.push({id:q.id,clearance,xyz:[x,y,z]});
  }
 }
 }
 for(const [P,k] of [[A,"a"],[B,"b"]]){
 const q=strip(compositeLoc,ID+"."+key+".bearing."+k,P.s-.19,P.s+.19,tall?-1.86:-1.13,tall?1.86:1.13,tall?-.62:-.895,tall?-.26:-.32,"real-span-crosshead-transfer");parts.push(q);deepPieces.push(q.id);
 if(tall)for(const w of [-1.68,1.68]){
  const jamb=strip(compositeLoc,ID+"."+key+".tower."+k+"."+w,P.s-.11,P.s+.11,w-.12,w+.12,-.39,3.46,"full-depth-truss-node-jamb");
  parts.push(jamb);deepPieces.push(jamb.id);
 }
 if(tall){
  const tie=strip(compositeLoc,ID+"."+key+".top-tie."+k,P.s-.11,P.s+.11,-1.79,1.79,3.31,3.46,"high-clearance-visible-cross-tie");
  parts.push(tie);deepPieces.push(tie.id);
 }

 }
}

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
push(N-.24,N-.03,-1.39,1.39,.01,2.8,"closed-physical-engineering-stop","closed-prior-peer");
// Use the same continuous actual head strips as the corrected old ridge,
// avoiding independently quantized per-panel physical edges.
const headSource=parts.filter(a=>a.role==="running-head");
for(const side of [-.53,.53]){
 const list=headSource.filter(a=>a.id.endsWith("."+side)),vertices=list[0].vertices.slice(0,4),indices=[];
 const arch=list[0].indices;
 for(const [j,k] of list.entries()){
  for(let q=0;q<4;q++)assert.deepEqual(k.vertices[q],vertices.at(-4+q));
  vertices.push(...k.vertices.slice(4));indices.push(...arch.slice(12).map(i=>i+j*4));
 }
 indices.push(...arch.slice(0,6),...arch.slice(6,12).map(x=>x+(list.length-1)*4));
 parts.push({id:ID+".head.welded."+(side<0?"left":"right"),role:"running-head",vertices,indices});
}
for(let i=parts.length-1;i>=0;i--)if(headSource.includes(parts[i]))parts.splice(i,1);
function mounted(a,steel=false){
 const f=Float32Array.from(a.vertices.flat()),c=[0,0,0];for(let i=0;i<f.length;i++)c[i%3]+=f[i]/(f.length/3);
 const h=W.createCollider(RAPIER.ColliderDesc.trimesh(f.map((q,i)=>q-c[i%3]),Uint32Array.from(a.indices),RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES).setTranslation(...c));
 ids.set(h.handle,a.id);if(steel)heads.add(h.handle);
 return h;
}
for(const p of parts)mounted(p,p.role==="running-head");
const prevNativeUses=truss.some(q=>q.B.s>N);
const prevSupport=priorParts.filter(a=>prior0.actualIDs.includes(a.id));assert(prevSupport.length===8);
if(prevNativeUses)for(const p of prevSupport)mounted(p,false);
W.step();
let transferRays=0;
for(const q of truss)for(const u of [q.A,q.B])for(const w of [-.92,.92]){
 const P=new Vec(...compositeLoc(u.s,w,-.27));
 const h=W.castRay(new RAPIER.Ray(P,{x:0,y:-1,z:0}),.56,true,undefined,undefined,undefined,undefined,c=>ids.get(c.handle)===u.cap);
 assert(h,JSON.stringify({u,w}));transferRays++;
}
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
  const K=loc(s.s,w,-.25),r=stand(s,s.actualIDs[3],K,.45);assert(r);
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
const bridge=src.edges;
const combined=compileFixedRailLane("main",[...edges,...bridge],.16,6,0);
const internalCap=W.colliders.getAll().find(q=>ids.get(q.handle)===guards[1]);
W.removeCollider(internalCap,false); // independent geometric qualification only
for(const p of src.parts)if(p.id!==oldPeer.cap&&!(prevNativeUses&&prior0.actualIDs.includes(p.id)))mounted(p,p.role==="running-head");
W.step();
let seamSteel=0,seamMax=0;const joinedHeads=new Set(),joinedSweeps=[];
for(const s of [-.14,-.095,-.05,-.02,.02,.05,.095,.14])for(const side of [-.53,.53]){
 const f=railFrame(combined.at(N+s)),q=f.p.clone().addScaledVector(f.right,side);q.y+=.38;
 const h=W.castRay(new RAPIER.Ray(q,{x:0,y:-1,z:0}),.39,true,undefined,undefined,undefined,undefined,c=>heads.has(c.handle));
 assert(h);joinedHeads.add(ids.get(h.collider.handle));seamSteel++;seamMax=Math.max(seamMax,Math.abs(h.timeOfImpact-.174));
}
for(const [a,b] of [[N-3.5,N+3.5],[N+3.5,N-3.5]])joinedSweeps.push({a,b,hit:probe(combined,a,b)});
assert(joinedSweeps.every(p=>!p.hit)&&seamMax<.0035,JSON.stringify({joinedSweeps,seamMax}));
const roadNative=[];
for(const q of minLower){
 const [x,,z]=q.xyz,h=mesh(x,z);
 const floor=W.castRay(new RAPIER.Ray({x,y:64,z},{x:0,y:-1,z:0}),64,true,undefined,undefined,undefined,undefined,c=>ids.get(c.handle)==="stock-ground");
 const beam=W.castRay(new RAPIER.Ray({x,y:h+.04,z},{x:0,y:1,z:0}),8,true,undefined,undefined,undefined,undefined,c=>(ids.get(c.handle)??"").startsWith(ID+".span."));
 assert(floor&&beam&&Math.abs(64-floor.timeOfImpact-h)<.0001);
 const actual=h+.04+beam.timeOfImpact;
 const oldWay=ways.map(w=>nearest(w,x,z)).find(r=>r.id===q.id);
 const clear=actual-Math.max(h,oldWay.y);assert(clear>=2.40);
 roadNative.push({id:q.id,lowMember:ids.get(beam.collider.handle),clearM:clear});
}
for(const sample of roadCheck){
 const [x,,z]=loc(sample.s,Math.sign(sample.d)*Math.min(Math.abs(sample.d),1.345)),h=mesh(x,z);
 const floor=W.castRay(new RAPIER.Ray({x,y:64,z},{x:0,y:-1,z:0}),64,true,undefined,undefined,undefined,undefined,c=>ids.get(c.handle)==="stock-ground");
 const low=W.castRay(new RAPIER.Ray({x,y:h+.035,z},{x:0,y:1,z:0}),8,true,undefined,undefined,undefined,undefined,c=>(ids.get(c.handle)??"").startsWith(ID+"."));
 assert(floor&&low&&Math.abs(64-floor.timeOfImpact-h)<.0001);
 const y=h+.035+low.timeOfImpact,clear=y-Math.max(h,sample.q.y);assert(clear>=2.4);
 roadNative.push({id:sample.q.id,lowMember:ids.get(low.collider.handle),clearM:clear});
}
W.free();
console.log(JSON.stringify({schema:"windstars.m02.north.fern-trestle.candidate.v1",state:"Actual closed dry trestle candidate; no rail open, no old-cottage, fern or path change; no true Web or Android",sources:{field:sha(read(field)),approved:sha(read(process.argv[6])),rev3:sha(read(process.argv[5])),cottagePhysicalGLB:sha(read(rev3col)),s68Blocked:sha(read(blockedWest)),exactPriorTrestle:sha(read(priorEastFile))},geometry:{id:ID,revision:1,gaugeM:1.06,edges,parts,mountGroups:[parts.slice(0,280),parts.slice(280)].map((group,i)=>({id:ID+".chunk."+i,partIds:group.map(p=>p.id),buttSeamRequiresWholeAssembly:true})),lengthM:N,planRange:[left,station],midM:lmid,terrainDiff:[],links:[],ports:[{id:"m02.north.fern-trestle.west",position:startV,tangent:line.at(0).tangent.map(x=>-x),lockedClosed:true,cap:guards[0]},{id:"m02.north.fern-trestle.high-trestle-join",position:endV,tangent:PEnd.tangent,lockedClosed:true,cap:guards[1],matchExisting:oldPeer.id}]},proof:{gap,direction,supports,spans,fernDrySpans:{longTrusses:truss,requiredPriorStructuralBodies:prevNativeUses?prior0.actualIDs:[],transferRays,allOldFernSourceInstancesUnmodified:true,actualNearFernInstanceIDs:rootsGeo.filter(q=>q.id.includes("fern")).filter(q=>parts.some(k=>k.vertices.some(p=>Math.hypot(p[0]-q.x,p[2]-q.z)<q.r+1))).map(q=>q.id),realLowMember:minLower,roadNative,deepPieces,oldRoadGroundWrites:0,rejectedFootprints:reservedFoot},nativeSweeps,steel,maxSteel,nativeBear,negBearing,actualLoftCollisionBoxes:37,realStop,detachedExactSeam:{capOmissionFixtureOnly:[guards[1],oldPeer.cap],seamSteel,seamMax,joinedSweeps,joinedHeads:[...joinedHeads]},nonNativeDryRoadClearChecks:roadCheck,minRadiusM:Math.min(...line.edges.map(e=>e.radius??Infinity)),maxGrade:Math.max(...line.edges.map(e=>e.grade)),doNotReportWholeReturnLinked:true}}));
}finally{await s.close();}
