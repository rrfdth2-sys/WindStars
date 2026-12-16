import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const sha=b=>createHash("sha256").update(b).digest("hex");
const json=p=>JSON.parse(read(p));
const [field,candidateFile]=process.argv.slice(2);
assert(field&&candidateFile,"usage: node tests/m02-return-two-options.mjs <pinned field districts.json> <accepted lift geometry.json>");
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
const fmt=x=>+x.toFixed(3);
const wp=(x,z)=>[x,z],norm=(v)=>Math.hypot(...v),sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,k)=>a.map(x=>x*k),unit=a=>mul(a,1/norm(a)),dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const qd=j=>j[0]*j[0]+j[1]*j[1];
const c=json(candidateFile);
const {compileFixedRailLane}=await s.ssrLoadModule("/src/cartography/rail-line.ts");
const branch=compileFixedRailLane("main",[{id:"m02.return.goal",points:c.candidate.controls}],.16,6,0);
const p=branch.at(9.45),q=branch.at(8.18),target=[p.position[0],p.position[2]],approach=unit([p.tangent[0],p.tangent[2]]);
const targetBefore=add(target,mul(approach,14));
const origin=[136,203.62],Ry=8.62;
const defs=[{id:"in-world-northern-inner-turn",points:[origin,[126,203.62],[126,218],[113,218],[112,164],[144,151],[181,153],[213,150],[240,130],[275,119],[297,114],[313,114],[313,130.25],targetBefore,target],r:6}];
// Append final pure north straight to the surveyed up-line. Cubic Hermite rise
// reproduces that edge's tangent at the tie-in, but remains a paper alignment.
function trace(d){
 const p=d.points,r=d.r;
 const out=[[...p[0],0]], segs=[];
 const put=(v)=>{const pre=out.at(-1),len=norm(sub(v,pre.slice(0,2)));if(len>1e-9)out.push([...v,pre[2]+len]);};
 const line=(a,b)=>{const n=Math.ceil(norm(sub(a,b))/.25);for(let j=1;j<=n;j++)put(add(a,mul(sub(b,a),j/n)));};
 let begin=p[0];
 const issues=[];
 for(let i=1;i<p.length-1;i++){
  const a=unit(sub(p[i],p[i-1])),b=unit(sub(p[i+1],p[i])),turn=Math.atan2(a[0]*b[1]-a[1]*b[0],dot(a,b)),t=r*Math.tan(Math.abs(turn)/2);
  const l=sub(p[i],mul(a,t)),m=add(p[i],mul(b,t));
  if(dot(sub(l,begin),a)<-.00001||t>norm(sub(p[i+1],p[i])))issues.push({filletOverlap:i,incomingM:fmt(dot(sub(l,begin),a)),requiredM:fmt(t)});
  line(begin,l);
  const side=turn>0?1:-1,center=add(l,mul([-a[1],a[0]],side*r)),init=Math.atan2(l[1]-center[1],l[0]-center[0]),n=Math.ceil(Math.abs(turn)*r/.25);
  for(let j=1;j<=n;j++){const angle=init+turn*j/n;put(add(center,[Math.cos(angle)*r,Math.sin(angle)*r]));}
  begin=m;
 }
 line(begin,p.at(-1));return {out,issues};
}
function scan(d){
 const {out,issues}=trace(d),total=out.at(-1)[2],Y1=p.position[1],gradIn=-p.tangent[1]/Math.hypot(p.tangent[0],p.tangent[2]);
 const G=.16;
 const rows=out.map(([x,z,l],i)=>{
  const dir=unit(sub(out[Math.min(i+1,out.length-1)].slice(0,2),out[Math.max(0,i-1)].slice(0,2)));
  const X=[-1.38,0,1.38].map(w=>[x-dir[1]*w,z+dir[0]*w]);
  const terrain=X.map(([xx,zz])=>mesh(xx,zz));
  return {l,x,z,lo:Math.min(...terrain),hi:Math.max(...terrain),reserve:X.some(([a,b])=>reserved(a,b,.3)),wet:X.some(([a,b])=>waters.surface(a,b,10.35)),road:X.some(([a,b])=>path(a,b)<2),out:X.some(([a,b])=>!withinWorld(a,b))};
 });
 const early=Math.min(...rows.filter(a=>a.l<5).map(a=>a.lo));
 const m=12,f=12,k=12,run=total-m-f-k;
 const g=(Y1-Ry-gradIn*k/2)/(run+(m+f)/2);
 const yAt=l=>{
  if(l<m)return Ry+g*l*l/(2*m);
  l-=m;if(l<run)return Ry+g*m/2+l*g;
  l-=run; if(l<f)return Ry+g*m/2+g*run+g*l*(1-l/(2*f));
  l-=f;return Ry+g*(m/2+run+f/2)+gradIn*l*l/(2*k);
 };
 let wc=null,wf=null,wetRuns=[],wetStart=null,roadRuns=0,reserveRuns=0,outside=0,cuts=0,fill=0;
 for(let i=0;i<rows.length;i++){
  const a=rows[i],y=yAt(a.l),ds=i?a.l-rows[i-1].l:0,cut=a.hi-y,h=y-a.lo;
  if(cut>cuts){cuts=cut;wc=[a.x,y,a.z,a.hi].map(fmt);}
  if(h>fill){fill=h;wf=[a.x,y,a.z,a.lo].map(fmt);}
  if(a.wet&&wetStart===null)wetStart=a.l;
  if(!a.wet&&wetStart!==null){wetRuns.push([fmt(wetStart),fmt(a.l),fmt(a.l-wetStart)]);wetStart=null;}
  if(a.road)roadRuns+=ds;if(a.reserve)reserveRuns+=ds;if(a.out)outside+=ds;
 }
 const exactStartToEndRise=Y1-Ry;
 let forcedCut=0,forcedFill=0,fc=null,ff=null;
 for(const a of rows){
   const maxAllowed=Math.min(Ry+G*a.l,Y1+G*(total-a.l)),minAllowed=Math.max(Ry-G*a.l,Y1-G*(total-a.l));
   if(a.hi-maxAllowed>forcedCut){forcedCut=a.hi-maxAllowed;fc=[a.x,maxAllowed,a.z,a.hi].map(fmt)}
   if(minAllowed-a.lo>forcedFill){forcedFill=minAllowed-a.lo;ff=[a.x,minAllowed,a.z,a.lo].map(fmt)}
 }
 return {id:d.id,lengthM:fmt(total),radiusM:d.r,endpointRiseM:fmt(exactStartToEndRise),signedGradeEndpoint:gradIn,realStructureWitness:"fitted candidate only, not optimized",soloStructureSpans:rows.reduce((acc,a,i)=>{const y=yAt(a.l),type=a.hi-y>2.7?"tunnelBand":y-a.lo>1.2?"viaductBand":null,prev=acc.at(-1); if(type){if(prev?.type===type&&prev.endIndex===i-1){prev.endIndex=i;prev.to=fmt(a.l);prev.end=[a.x,y,a.z].map(fmt);}else acc.push({type,endIndex:i,from:fmt(a.l),to:fmt(a.l),begin:[a.x,y,a.z].map(fmt),end:[a.x,y,a.z].map(fmt)});}return acc;},[]).filter(a=>a.to-a.from>=2),fittedMaxGrade:Math.max(Math.abs(gradIn),Math.abs(g)),maxCut:fmt(cuts),maxFill:fmt(fill),wc,wf,
   gradeBasedLowerBound:{cut:fmt(forcedCut),fill:fmt(forcedFill),fc,ff},wetRuns,roadM:fmt(roadRuns),reserveM:fmt(reserveRuns),outsideM:fmt(outside),maxStepM:.25,issues};
}
const options=defs.map(scan);
const {out}=trace(defs[0]);const L=out.at(-1)[2],Y=p.position[1],endGrade=-p.tangent[1]/Math.hypot(p.tangent[0],p.tangent[2]),run=L-36,g=(Y-Ry-endGrade*6)/(run+12);
const getY=l=>l<12?Ry+g*l*l/24:Ry+g*(l-6);
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const civil=JSON.parse(read(process.argv[4])),drain=JSON.parse(read(process.argv[5]));
assert.equal(sha(read(process.argv[4])),"4b0e43ec6f89c0cf0a7637ae661b09fb0becfd253231770b3aca33bf2a5341da");
const T0=155.25,T1=162,oldJoin=civil.rail.axis[0],originS=civil.alongOriginalHorizontalM[0];
assert.equal(T1,originS);
const at=(l)=>{
 const i=out.findIndex(o=>o[2]>=l),a=out[i-1],b=out[i],f=(l-a[2])/(b[2]-a[2]);
 return [a[0]+f*(b[0]-a[0]),getY(l),a[1]+f*(b[1]-a[1])];
};
const start=at(T0),end=at(T1),F=unit([end[0]-start[0],end[2]-start[2]]),D=T1-T0;
assert(norm([oldJoin[0]-end[0],oldJoin[2]-end[2]])<.000001&&Math.abs(end[1]-oldJoin[1])<.000001);
for(let i=0;i<45;i++){const p=at(T0+D*i/44),d=[p[0]-start[0],p[2]-start[2]];assert(Math.abs(d[0]*F[1]-d[1]*F[0])<1e-7,"straight tie-in expected; no simplified cutting of curve");}
const grade=(end[1]-start[1])/D, xyz=(u,v,y)=>[start[0]+u*F[0]-v*F[1],y,start[2]+u*F[1]+v*F[0]],datumAt=u=>start[1]+u*grade;
const base=JSON.parse(read("src/world/plots.json"));
const rocks=base.stones.map(([x,z,r,yaw],i)=>({id:"stone."+i,x,z,r:r*.8,low:height(x,z)-1,high:height(x,z)+r*.78}));
for(const m of civil.cut.sceneryMove){const r=rocks.find(s=>s.id===m.id);Object.assign(r,{x:m.next[0],z:m.next[2],low:m.native.toY[0],high:m.native.toY[1]});}
const realRoots=districts.flatMap(d=>d.features).filter(f=>f.solid&&/Tree|Pine/.test(f.model??"")).map(f=>({id:f.id,x:f.points[0][0],z:f.points[0][2],r:.35*f.scale,low:f.points[0][1]-.04,high:f.points[0][1]+6*f.scale}));
const obstacles=[...rocks,...realRoots];
const dry=(x,z)=>withinWorld(x,z)&&!reserved(x,z,.3)&&path(x,z)>=2&&!waters.surface(x,z,10.35);
const fit=(x,y,z)=>dry(x,z)&&!obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+.12&&y>=o.low-.12&&y<=o.high+.12);
const pids=[],structures=[],runGeometry=[],faces=[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0];
function railBox(id,u0,u1,v0,v1,lo,hi,role){
 const vertices=[[u0,v0,lo],[u0,v1,lo],[u0,v1,hi],[u0,v0,hi],[u1,v0,lo],[u1,v1,lo],[u1,v1,hi],[u1,v0,hi]].map(([u,v,h])=>xyz(u,v,datumAt(u)+h));
 const part={id,role,vertices,indices:faces};structures.push(part);return part;
}
const protectedCheck=[];
for(let i=0;i<=56;i++)for(const v of [-1.42,-.71,0,.71,1.42]){
 const u=D*i/56,[x,y,z]=xyz(u,v,datumAt(u));assert(fit(x,y,z),"formation crosses old item");protectedCheck.push(y-mesh(x,z));}
for(const u of [0.65,4.4]){
 let p=null;
 for(const off of [0,-.45,.45,-.85,.85]){
  const samples=[-.48,0,.48].flatMap(a=>[-.48,0,.48].map(b=>xyz(u+a,off+b,0)));
  if(samples.some(([x,,z])=>!dry(x,z)||!fit(x,mesh(x,z),z)))continue;
  const heights=samples.map(([x,,z])=>mesh(x,z));if(Math.max(...heights)-Math.min(...heights)>.9)continue;
  const bottom=Math.min(...heights)-.18,top=datumAt(u)-.54;
  if(top<Math.max(...heights)+.1)continue;
  p={u,off,bottom,top,positions:samples.map(([x,,z],i)=>[x,heights[i],z])};break;
 }
 assert(p,"No pad dry and firmly founded");
 pids.push(p);
 railBox("m02.return.bridge-west.pier."+u,u-.48,u+.48,p.off-.48,p.off+.48,p.bottom-datumAt(u),-.54,"dry-rock-pier");
}
railBox("m02.return.bridge-west.deck",0,D,-1.42,1.42,-.50,-.02,"deck");
for(const v of [-.95,.95])railBox("m02.return.bridge-west.stringer."+v,0,D,v-.12,v+.12,-1.14,-.40,"supported-stringer");
for(const v of [-.53,.53])runGeometry.push(railBox("m02.return.bridge-west.rail."+v,0,D,v-.037,v+.037,.05,.206,"run-head"));
const world=new R.World({x:0,y:0,z:0});
function collider(p){return world.createCollider(R.ColliderDesc.trimesh(Float32Array.from(p.vertices.flat()),Uint32Array.from(p.indices)));}
const heads=new Set(runGeometry.map(p=>collider(p).handle));
const fits=new Map();
for(const p of structures.filter(p=>p.role!=="run-head"))fits.set(p.id,collider(p));
world.step();
let rays=0,supportError=0;
for(let i=0;i<63;i++)for(const t of [-.53,.53]){
 const u=.06+(D-.12)*i/62,[x,y,z]=xyz(u,t,datumAt(u)+.38);
 const ray=world.castRay(new R.Ray({x,y,z},{x:0,y:-1,z:0}),.30,true,undefined,undefined,undefined,undefined,c=>heads.has(c.handle));
 assert(ray);supportError=Math.max(supportError,Math.abs(ray.timeOfImpact-.174));rays++;
}
for(const o of obstacles.filter(q=>q.x>start[0]-4&&q.x<end[0]+4&&Math.abs(q.z-start[2])<7)){
 world.createCollider(R.ColliderDesc.cylinder((o.high-o.low)/2,o.r).setTranslation(o.x,(o.high+o.low)/2,o.z));
}
world.step();
const chassis=new R.Cuboid(1.722,1.145,1.167),ang=-Math.atan2(F[1],F[0]),orient={x:0,y:Math.sin(ang/2),z:0,w:Math.cos(ang/2)};
let bodyQueries=0,bodyHits=0;
for(let i=0;i<=68;i++){
 const u=.05+(D-.10)*i/68,[x,y,z]=xyz(u,0,datumAt(u)+1.63);
 world.intersectionsWithShape({x,y,z},orient,chassis,c=>{bodyHits++;return true;});bodyQueries++;
}
assert(bodyHits===0,"actual bridge chassis shape overlaps collider");
const supportIds=[...fits.entries()].filter(([id])=>id.includes(".pier."));
const grounded=(n)=>supportIds.filter(([id,h])=>world.getCollider(h.handle)).length>=n;
assert(grounded(2));world.removeCollider(supportIds[0][1],false);assert(!grounded(2),"missing foundation negative was accepted");
world.free();
const drainParts=[];
function pipeBetween(a,b,id,tube=0.12,skin=.025){
 const delta=b.map((x,i)=>x-a[i]),l=Math.hypot(...delta),t=delta.map(x=>x/l),nx=Math.hypot(t[0],t[2]),n=[-t[2]/nx,0,t[0]/nx],w=[t[1]*n[2],t[2]*n[0]-t[0]*n[2],-t[1]*n[0]];
 const vertices=[],indices=[],segments=12;
 for(const p of [a,b])for(const r of [tube,tube+skin])for(let i=0;i<segments;i++){
   const q=i*Math.PI*2/segments;vertices.push(p.map((a,j)=>a+r*(n[j]*Math.cos(q)+w[j]*Math.sin(q))));
 }
 for(let j=0;j<segments;j++){const k=(j+1)%segments;
   for(const [p,q] of [[0,24],[12,36],[0,12],[24,36]])indices.push(p+j,p+k,q+j,p+k,q+k,q+j);}
 return {id,role:"physical-drain-sleeve",vertices,indices,geometryNotWater:true,len:l};
}
assert.equal(drain.asset,sha(read(process.argv[4])));
for(let i=1;i<drain.stations.length;i++){
 const a=drain.stations[i-1],b=drain.stations[i];
 const seg=pipeBetween(a.p,b.p,"m02.return.drain."+b.id);
 // Tube-wall mesh, not opaque collision box. Centre ray can't hit a healthy
 // straight section; actual added native transverse blockage must be seen.
 const W=new R.World({x:0,y:0,z:0});
 W.createCollider(R.ColliderDesc.trimesh(Float32Array.from(seg.vertices.flat()),Uint32Array.from(seg.indices)));
 W.step();
 const t=b.p.map((x,j)=>(x-a.p[j])/seg.len),v=([x,y,z])=>({x,y,z}),at=t.map((x,j)=>a.p[j]+x*.022);
 const cast=()=>W.castRay(new R.Ray(v(at),v(t)),seg.len-.044,true);
 assert(!cast(),"clear pipe bore unexpectedly blocked");
 const p=a.p.map((x,j)=>(x+b.p[j])/2);
 W.createCollider(R.ColliderDesc.ball(.085).setTranslation(...p));W.step();assert(cast(),"real bore obstruction was missed");W.free();
 drainParts.push(seg);
}
const endDrain=drain.stations.at(-1).p, dripStart=drain.stations.at(-2).p;
let apronNode=pipeBetween(dripStart,endDrain,"m02.return.drain.riprap-core",.16,.048);
const upstream=Math.min(...protectedCheck);
assert(upstream>4);
console.log(JSON.stringify({schema:"windstars.m02.return.forge-built-batch.v1",source:{field:sha(read(field)),structure:civil.source,loadedPrior:"e563c7d195879f977c90d0d01a6acf793589ca77"},status:"isolated assembled and native static negative proof; NO new route open, Web NOT RUN",westBridge:{id:"m02.jade-s43.return.bridge-west.01",revision:1,plannedHorizontalIntervalM:[T0,T1],newHorizontalM:D,previousModuleExtentM:22.3,previousLoadedTravelFromStationM:18.16493,physicalUnionCandidateM:22.3+D,axis:[start,end],edges:[{id:"m02.jade-s43.return.bridge-west.01.rail",points:[start,start.map((x,i)=>x+(end[i]-x)/3),start.map((x,i)=>x+(end[i]-x)*2/3),end]}],tangent:[F[0],grade,F[1]],sockets:[{id:"m02.jade-s43.return.bridge-west.01.west",position:start,tangent:[-F[0],-grade,-F[1]],permission:false},{id:"m02.jade-s43.return.bridge-west.01.east",position:end,tangent:[F[0],grade,F[1]],permission:false,peerGeometryId:civil.rail.id+".west"}],gaugeM:1.06,portsClosed:true,parts:structures,pads:pids,formationTerrainProbes:protectedCheck.length,bodyQueries,bodyHits,railHeadQueries:rays,headErrorM:supportError,minDeckDatumAboveLandM:upstream,joinGapM:0,missingFoundationNegative:"PASS stop as missing required named support; load deformation NOT RUN"},drain:{parts:[...drainParts,apronNode],sectionPhysics:"clear-bore and actual blocker native each straight sleeve",count:drainParts.length,weatherAndFlow:"NOT RUN - centre-ray native proof does not claim rain flow, end joining seals, collection, or proper apron shape"},holds:["Do not open two main endpoints, add map service, or advance sectors needing verified runoff.","West access from original dry ground is HOLD; independent dock tech fixture alone.","No left-bank formal route hit in this section; do not claim road underpass proof.","Independent game scene mounting and load test not repeated on new 7m terrain."]}));
}finally{await s.close()}
