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
const [,,,,,,,sampleFile,preflightFile,hostProofFile,pineSurveyFile]=process.argv;
const proof=json(preflightFile),sample=json(sampleFile),hostProof=json(hostProofFile);
assert.equal(sha(read(sampleFile)),"67bce9df85788f83d8b9683dc9ccfe59c17e25ef262c529c6c387c96fcd55795");
const receipt=sha(read(hostProofFile));
assert.equal(receipt,"a1dcde9cf7f49274f68da3f922bb20324111d7792da42fc504429e889e8f40b2");
assert.equal(proof.inputs.approvedSurvey,sha(read(process.argv[6])));
const S=(s)=>s<.000002?{P:early.position,T:[T[0],early.tangent[1]/Math.hypot(early.tangent[0],early.tangent[2]),T[1]]}:point(s);
const pineSurvey=json(pineSurveyFile),drain=pineSurvey.drain.sites[0],root=pineSurvey.pine;
assert(drain.dist===42&&drain.grade>.015&&pineSurvey.proof.clearanceBelowProtectiveSoilM>1.25);
const phasePorts=[56.5,63,68.00].map(q=>{const a=S(q);return {id:"m02.north.return.port."+Math.round(q*1000).toString().padStart(6,"0"), xyz:a.P,tangentE:u(a.T),stationM:q};});
const prev=proof.candidateOnlyPorts.at(-1);assert(norm(v(prev.xyz,phasePorts[0].xyz))<1e-7&&dot(prev.tangentE,phasePorts[0].tangentE)>.99985);
proof.candidateOnlyPorts=phasePorts;
proof.batches=[["old-pine-lined-underpass",0,1],["old-pine-north-exit-bore",1,2]].map(([x,a,b])=>({id:"m02.north.return."+x,from:phasePorts[a].id,to:phasePorts[b].id}));
const terrainWorldModule=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;const RAPIER=terrainWorldModule;await RAPIER.init();
const V=([x,y,z])=>({x,y,z}),HQ={x:0,y:0,z:0,w:1},body=new RAPIER.Cuboid(1.70,(2.775-.352)/2,1.145);
const shellCenter=q=>q.p.clone().addScaledVector(q.u,(2.775+.352)/2);
function lineFor(a,b,ID) {
 const marks=[a,b,...L.flatMap(l=>[l.s,l.s+l.len]).filter(q=>q>a+1.05&&q<b-1.05)].sort((a,b)=>a-b).filter((x,i,a)=>i===0||x-a[i-1]>1.05);
 const spans=marks.flatMap((a,i)=>{if(i===marks.length-1)return [a];const b=marks[i+1],k=Math.max(1,Math.floor((b-a)/1.55));return Array.from({length:k},(_,j)=>a+(b-a)*j/k);});
 if(ID.endsWith("ridge-prefix")||ID.endsWith("dry-ridge-bore"))spans.splice(1,1);
 const edges=[];
 for(let i=1;i<spans.length;i++){
  const a=spans[i-1],b=spans[i],A=S(a),B=S(b),d=(b-a)/3;
  const id=ID+".e"+i;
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
   if(tweaks[0])({e,q}=tweaks[0]);else console.error(JSON.stringify({ID,id,a,b,q}));
  }
  edges.push(e);
 }
 const line=compileFixedRailLane("main",edges,.16,6,0);
 return {line,edges};
}
function make(spec){
 const id=spec.id,a=proof.candidateOnlyPorts.find(s=>s.id===spec.from), b=proof.candidateOnlyPorts.find(s=>s.id===spec.to);
 const {line,edges}=lineFor(a.stationM,b.stationM,id),N=line.lengthM;
 assert(norm(v(line.at(0).position,a.xyz))<1e-7&&norm(v(line.at(N).position,b.xyz))<1e-7);
 assert(dot(line.at(0).tangent,a.tangentE)>.99985&&dot(line.at(N).tangent,b.tangentE)>.99985);
 const loc=(s,w,h=0)=>{const {position:[x,y,z],tangent:[a,,b]}=line.at(s),n=Math.hypot(a,b);return [x-w*b/n,y+h,z+w*a/n];};
 let minCover=Infinity,protectedRoof=0,nativeDryPoints=0;
 const stock=json("src/world/plots.json"),plotsClearCache=(x,z)=>roots.some(r=>Math.hypot(r.x-x,r.z-z)<r.r);
 const parts=[],capParts=[];
 const panels=Math.ceil(N/.59),g=(a,b,L,R,l,u,role,part)=>parts.push(strip(loc,id+"."+part,a,b,L,R,l,u,role));
 const widen=s=>.060+.030*Math.min(1,s/.9,(N-s)/.9);
 const wallLoc=(side,edge,s,w,h)=>{
  const offset=w===0?side*(1.44+widen(s)):side*1.86;
  return loc(s,offset,h);
 };
 for(let i=0;i<panels;i++){
  const a=i*N/panels,b=(i+1)*N/panels;
  for(const s of [a,(a+b)/2,b])for(const d of [-1.94,-1.81,-.9,0,.9,1.81,1.94]){
   const [x,y,z]=loc(s,d), y0=mesh(x,z),cover=y0-y-3.49;
   const near=plotsClearCache(x,z), withinPineRoot=Math.hypot(x-root.position[0],z-root.position[2])<=root.rootZone.planRadiusM;
   if(withinPineRoot)assert(cover>=root.rootZone.soilUndisturbedDepthM+root.rootZone.minimumAdditionalSeparationM,JSON.stringify({rootStrip:{s,d,x,y,z,cover}}));
   assert(withinWorld(x,z)&&!waters.surface(x,z,10.35)&&cover>=1.25&&(!near||cover>=1.65),JSON.stringify({id,s,d,x,y,z,cover,near}));
   nativeDryPoints++;minCover=Math.min(minCover,cover);if(near||reserved(x,z,.3))protectedRoof++;
  }
  g(a,b,-1.88,1.88,-1.15,-.62,"continuous-embedded-foundation","raft."+i);
  g(a,b,-1.63,1.63,-.62,0,"continuous-founded-rail-bed","floor."+i);
  for(const sign of [-1,1]){
   const role=sign<0?"left":"right";
   const mesh=(s,w,y)=>wallLoc(sign,role,s,w,y);
   parts.push(strip(mesh,id+"."+role+"."+i,a,b,0,1,-.64,3.42,"flared-sill-supported-sealed-wall"));
   g(a,b,sign<0?-1.94:1.85,sign<0?-1.85:1.94,-1.13,3.45,"embedded-side-backing","back-"+role+"."+i);
  }
  g(a,b,-1.92,1.92,3.20,3.49,"supported-closed-crown","crown."+i);
  for(const w of [-.53,.53]){
   g(a,b,w-.12,w+.12,0,.074,"rail-seat","seat."+i+"."+w);
   g(a,b,w-.039,w+.039,.047,.206,"running-head","head."+i+"."+w);
  }
 }
 const cap=(q,sign)=>strip(loc,id+".closed-"+sign,Math.max(.035,q-.18),Math.min(N-.035,q+.18),-1.435,1.435,.015,2.81,"visible-and-collidable-sealed-bore-stop");
 const ids=[cap(.16,"west"),cap(N-.16,"east")];capParts.push(...ids);
 const partsOrdered=[...parts,...capParts];
 return {id,revision:1,horizontalRange:[a.stationM,b.stationM],ports:[{id:a.id,position:line.at(0).position,tangent:line.at(0).tangent.map(v=>-v),lockedClosed:true,cap:ids[0].id},{id:b.id,position:line.at(N).position,tangent:line.at(N).tangent,lockedClosed:true,cap:ids[1].id}],
  edges,parts:partsOrdered,gaugeM:1.06,lengthM:N,proof:{nativeDryPoints,minCover,protectedRoof,minR:Math.min(...line.edges.map(x=>x.radius??Infinity)),maxGrade:Math.max(...line.edges.map(x=>x.grade))},line,loc,panels};
}
const segments=[],holds=[];
for(const spec of proof.batches){
 try{segments.push(make(spec));}catch(error){holds.push({id:spec.id,error:error.message});}
}
assert(segments.length>0,JSON.stringify(holds));
function inspectGroup(group){
 const old=[...group], edges=group.flatMap(g=>g.edges),line=compileFixedRailLane("main",edges,.16,6,0),N=line.lengthM;
 const W=new RAPIER.World({x:0,y:0,z:0}), idFor=new Map(), heads=new Set(), joins=[];let ss=0;
 for(const [i,item] of group.entries()){
  if(i>0){
   const L=group[i-1].ports.at(-1),R=item.ports[0],gap=norm(v(L.position,R.position)),direction=-dot(L.tangent,R.tangent);
   assert(gap<1e-9&&direction>.99985);joins.push({sM:ss,id:L.id,candidateSocketsAligned:true,gap,direction,stillLockedExternal:true});
  }
  ss+=item.lengthM;
  for(const a of item.parts){
   // Physical stops remain in the deliverables. Only this sealed native
   // join fixture omits the reciprocal internal pair to prove its steel.
   if(a.id.endsWith(".closed-west")&&i!==0||a.id.endsWith(".closed-east")&&i<group.length-1)continue;
   const c=a.vertices.reduce((p,v)=>p.map((q,i)=>q+v[i]/a.vertices.length),[0,0,0]);
   const x=W.createCollider(RAPIER.ColliderDesc.trimesh(Float32Array.from(a.vertices.flatMap(v=>v.map((p,i)=>p-c[i]))),Uint32Array.from(a.indices)).setTranslation(...c));
   idFor.set(x.handle,a.id);if(a.role==="running-head")heads.add(x.handle);
  }
 }
 const all=group.flatMap(g=>g.parts.flatMap(p=>p.vertices)),R=Math.min(...all.map(p=>p[0])),Q=Math.max(...all.map(p=>p[0])),L=Math.min(...all.map(p=>p[2])),U=Math.max(...all.map(p=>p[2]));
 const terrain=[];
 for(let x=Math.floor(R)-1;x<Math.ceil(Q)+1;x++)for(let z=Math.floor(L)-1;z<Math.ceil(U)+1;z++){
  const a=[x,height(x,z),z],b=[x+1,height(x+1,z),z],c=[x,height(x,z+1),z+1],d=[x+1,height(x+1,z+1),z+1];terrain.push([a,c,b],[d,b,c]);
 }
 const h=W.createCollider(nativeVertices(RAPIER,terrain));idFor.set(h.handle,"stock forced independent terrain");
 const tree=W.createCollider(RAPIER.ColliderDesc.cylinder(root.productionColl.halfHeightM,root.productionColl.radiusM).setTranslation(...root.productionColl.center));
 idFor.set(tree.handle,root.id);
 W.step();
 const treeRead=W.castRay(new RAPIER.Ray(V([root.position[0],45,root.position[2]]),{x:0,y:-1,z:0}),20,true,undefined,undefined,undefined,undefined,x=>x.handle===tree.handle);
 assert(treeRead&&Math.abs((45-treeRead.timeOfImpact)-(root.position[1]+2*root.productionColl.halfHeightM))<.0001);
 const query=(a,b)=>{
  const count=Math.ceil(Math.abs(a-b)/.26);
  for(let j=0;j<count;j++){
   const s=a+(b-a)*j/count,t=a+(b-a)*(j+1)/count,F=railFrame(line.at(s)),G=railFrame(line.at(t)),A=shellCenter(F),B=shellCenter(G);
   const hit=W.castShape(A,F.q,B.clone().sub(A),body,.022,1,true)?.collider??W.intersectionWithShape(B,G.q,body);
   if(hit)return idFor.get(hit.handle);
  }return null;
 };
 const results=[];
 let sweep=0;
 for(const sign of [-1,1])for(let s=2.65;s<N-2.65;s+=.065){
  const to=Math.max(2.65,Math.min(N-2.65,s+sign*1.9872222));
  if(Math.abs(to-s)<.0001)continue;
  const solid=query(s,to);if(solid)results.push({s,to,id:solid});sweep++;
 }
 const gates=[query(2.15,1.1),query(N-2.15,N-1.1)];
 assert(gates.every(q=>q?.endsWith(".closed-west")||q?.endsWith(".closed-east")),JSON.stringify(gates));
 let rayCount=0,rawMissing=0,maxErr=0;
 for(let s=.12;s<N-.12;s+=.10){
  const f=railFrame(line.at(s));
  for(const w of [-.53,.53]){
   const P=f.p.clone().addScaledVector(f.right,w);P.y+=.38;
   const q=W.castRay(new RAPIER.Ray(P,{x:0,y:-1,z:0}),.36,true,undefined,undefined,undefined,undefined,x=>heads.has(x.handle));
   rayCount++;if(!q)rawMissing++;else maxErr=Math.max(maxErr,Math.abs(q.timeOfImpact-.174));
  }
 }
 let support=0,missingSupportControl=0,offset=0;
 for(const item of group){
  for(let j=0;j<item.panels;j++){
   const ss=(j+.5)*item.lengthM/item.panels;
   for(const w of [-1.67,0,1.67]){
    const q=V(item.loc(ss,w,.43)),id=item.id+".raft."+j;
    const r=W.castRay(new RAPIER.Ray(q,{x:0,y:-1,z:0}),1.12,true,undefined,undefined,undefined,undefined,c=>idFor.get(c.handle)===id);
    assert(r,"founding support missing "+id);support++;
    if(j===0){
     const raw=[...W.colliders.getAll()].find(c=>idFor.get(c.handle)===id);
     const other=W.castRay(new RAPIER.Ray(q,{x:0,y:-1,z:0}),1.12,true,undefined,undefined,undefined,undefined,c=>idFor.get(c.handle)===id&&c.handle!==raw.handle);
     if(!other)missingSupportControl++;
    }
   }
  }
  offset+=item.lengthM;
 }
 W.free();assert(rawMissing===0&&maxErr<=.004,JSON.stringify({rawMissing,maxErr}));
 return {segments:group.map(s=>s.id),joins,sweep,results,maxRailHeadErrorM:maxErr,rayCount,support,missingSupportControl,externalCaps:gates};
}
const sides=[[56.5,68.0]].map(([a,b])=>segments.filter(s=>s.horizontalRange[0]>=a&&s.horizontalRange[1]<=b)).filter(g=>g.length);
const verified=[],failures=[];
for(const group of sides){
 try{
  const r=inspectGroup(group);
  if(r.results.length)failures.push(r);else verified.push(r);
 }catch(e){failures.push({ids:group.map(s=>s.id),error:e.message});}
}
const keep=new Set(verified.flatMap(q=>q.segments));
console.error(JSON.stringify({holds,verified,failures,segments:segments.map(g=>({id:g.id,N:g.lengthM,range:g.horizontalRange}))}));
assert(keep.size>0,"no entity batch passed");
const accepted=segments.filter(q=>keep.has(q.id)).map(({line,loc,panels,...rest})=>rest);
console.log(JSON.stringify({schema:"windstars.m02.north.bore-pine-phase.candidate.v1",scope:"Real geometry only; all installed sockets remain physically capped and not authorized for link/load into default. Rain and actual Web for these extensions NOT RUN.",sources:{sample:sha(read(sampleFile)),preflight:sha(read(preflightFile)),signedTouchEngineeringBrowser:receipt,pineAndDryOutlet:sha(read(pineSurveyFile)),field:sha(read(field))},geometry:{segments:accepted,terrainDiff:[],networkLinks:[],physicalNewGeometryM:accepted.reduce((s,p)=>s+p.lengthM,0),heldUntilActualAssemblyAndDrainage:true},proof:{verified,holds,failures,rejectedDeeperExtent:{plannedEnd:69.5,firstBadApproxChainageM:68.694,x:274.45756719,z:95.08563765,rawCoverM:1.20121041,minAcceptedCoverM:1.25,why:"Unaffected right shoulder; retained cap moved back for cover, not a lowered rule."},exactRoot:root,gravityDesign:{head:pineSurvey.drain.from,sleeve:drain.xyz,lengthM:drain.dist,dropM:drain.fallM,grade:drain.grade,daylightM:drain.daylightM,scope:"42m closed clay sleeve design plus externally seated final shackles. Verified bounded terrain path and dry basin, no gravity hardware yet installed. No in-game rain or S4 writes.",retention:{rainMMH:50,seriesSeconds:70,catchmentM2:210,runoffCoefficient:.8,computedPulseM3:50/1000/3600*70*210*.8,proposedLosslessStorageM3:.30,releaseOnOverflow:false,engineeringOnly:true}},noTreeAssetMove:true,existingBoundary:"Keep the existing s56.5 closed; the positive in this batch omitted only its own internal pair of temporary caps, independent QA context. New s68.0 capped. No declared service route."}}));
}finally{await s.close();}
