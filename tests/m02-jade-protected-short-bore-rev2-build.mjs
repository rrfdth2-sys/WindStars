import {subtractCells,strip,nativeVertices} from "./m02-forge-portal-mesh.mjs";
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
const {railFrame}=await s.ssrLoadModule("/src/cartography/rail-volume.ts");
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
const {out}=trace(defs[0]),survey=out.slice(0,140);
const roots=districts.flatMap(d=>d.features).filter(f=>f.solid&&/Tree|Pine/.test(f.model??"")).map(f=>({id:f.id,x:f.points[0][0],z:f.points[0][2],r:.35*f.scale,low:f.points[0][1],high:f.points[0][1]+5*f.scale}));
const raw=json("src/world/plots.json"),rocks=raw.stones.map(([x,z,r],i)=>({id:"stone."+i,x,z,r:.8*r,low:height(x,z)-1,high:height(x,z)+.78*r}));
const objects=[...roots,...rocks];
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const prev=json(process.argv[4]);
assert.equal(sha(read(process.argv[4])),"d9a93d69e02f5e4486f609c398f7a63462aa12e8495cd06d00dd0f514d1d8de3");
const old=prev.geometry.sockets[1],P=old.position,T=old.tangent;
const grade0=T[1]/Math.hypot(T[0],T[2]),r=6.90,angle0=Math.atan2(T[2],T[0]),angle1=Math.PI-.02,turn=angle1-angle0,arcLen=r*turn,grade1=.112;
assert(turn>1&&turn<1.65);
const end=[P[0]+r*(Math.sin(angle1)-Math.sin(angle0)),P[1]+1.28,P[2]-r*(Math.cos(angle1)-Math.cos(angle0))];
const h=4*r*Math.tan(turn/4)/3;
const edges=[{id:"m02.return.jade-short-bore.curve",points:[P,[P[0]+h*Math.cos(angle0),P[1]+h*grade0,P[2]+h*Math.sin(angle0)],[end[0]-h*Math.cos(angle1),end[1]-h*grade1,end[2]-h*Math.sin(angle1)],end]}];
const lane=compileFixedRailLane("main",edges,.16,6,0),length=lane.lengthM;
const a0=lane.at(0),a1=lane.at(length);
const sealGap=Math.hypot(...a0.position.map((x,i)=>x-P[i])),dotJoin=a0.tangent.reduce((s,x,i)=>s+x*T[i],0);
assert(sealGap<.001&&dotJoin>.99985);
const jade=districts.find(d=>d.id==="jade-valley"),pine=jade.features.find(f=>f.id==="jade-pines-m");
assert(pine.solid);
function loc(s,w,h=0){
 const {position:p,tangent:t}=lane.at(s),n=Math.hypot(t[0],t[2]);return[p[0]-w*t[2]/n,p[1]+h,p[2]+w*t[0]/n];
}
const def=out.slice(0,185);
const XZdist=(x,z,w)=>{
 let best=Infinity;
 for(let i=1;i<w.length;i++){const a=w[i-1],b=w[i],dx=b[0]-a[0],dz=b[2]-a[2];let t=dx*dx+dz*dz;if(t<1e-8)continue;t=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[2])*dz)/t));best=Math.min(best,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t));}
 return best;
};
const protectedWays=jade.ways.filter(w=>w.points.some(p=>p[3]==="L0"));
const stockRoots=districts.flatMap(d=>d.features).filter(f=>f.solid&&/Tree|Pine/.test(f.model??"")).map(f=>({id:f.id,x:f.points[0][0],z:f.points[0][2],r:.35*f.scale,lo:f.points[0][1],hi:f.points[0][1]+.70*7.8847852*f.scale}));
const stockRaw=json("src/world/plots.json"),stockRocks=stockRaw.stones.map(([x,z,r],i)=>({id:"stone."+i,x,z,r:.8*r,lo:height(x,z)-1,hi:height(x,z)+.78*r}));
const boreObstacles=[...stockRoots,...stockRocks];
const protectedPoint=(x,y,z)=>!withinWorld(x,z)||reserved(x,z,.3)||path(x,z)<2||waters.surface(x,z,10.35)||
 protectedWays.some(w=>XZdist(x,z,w.points.filter(p=>p[3]==="L0").map(p=>[p[0],p[2]]))<w.width/2+.34)||
 boreObstacles.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+.12&&y>=o.lo-.06&&y<=o.hi+.06);
const foundations=[],footprint=[];
let minCover=Infinity,maxCover=-Infinity,corridorOffset=0,probeN=0;
for(let i=0;i<=128;i++){
 const q=length*i/128,[x,,z]=loc(q,0);corridorOffset=Math.max(corridorOffset,XZdist(x,z,def));
 for(const v of [-2.08,-1.80,0,1.80,2.08]){
  const [x,y,z]=loc(q,v),h=mesh(x,z)-y;probeN++;
  if(v===0){minCover=Math.min(minCover,h-3.47);maxCover=Math.max(maxCover,h-3.47);}
  if(protectedPoint(x,y,z))footprint.push({q,x,y,z,looksReserved:reserved(x,z,.3),obstacle:boreObstacles.find(o=>Math.hypot(o.x-x,o.z-z)<o.r+.12&&y>o.lo-.07&&y<o.hi+.07)?.id});
 }
}
assert(corridorOffset<7.1,"bore offset "+JSON.stringify({corridorOffset,P,end,first:def[0],last:def.at(-1),lens:length}));
assert(!footprint.length,JSON.stringify(footprint.slice(0,10)));
const planes=[];
const cylCount=Math.ceil(length/.42),half=2.18;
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
let rawProbe=0;
for(let x=bounds[0];x<bounds[1];x++)for(let z=bounds[2];z<bounds[3];z++){
 const a=[x,height(x,z),z],b=[x,height(x,z+1),z+1],c=[x+1,height(x+1,z),z],d=[x+1,height(x+1,z+1),z+1];
 for(const [k,tri] of [[0,[a,b,c]],[1,[b,d,c]]]){
  prior.push(tri);
  const next=subtractCells(tri,planes,poly=>{
    for(let j=0;j<poly.length;j++)for(let n=0;n<=5;n++){
      const p=poly[j],q=poly[(j+1)%poly.length],t=n/5,u=p.map((x,i)=>x+(q[i]-x)*t); rawProbe++;
      assert(!protectedPoint(...u),"differential portal cut touches old facilities: "+JSON.stringify({u}));
    }
  });
  if(next){patch.push({cell:[x,z],triangleIndex:k,replaceWith:next});retained.push(...next);}else retained.push(tri);
 }
}
assert(patch.length>4,"old rock must actually be cleared in portal");
const parts=[];
function interval(s0,s1,p0,p1,lo,hi,role,id){parts.push(strip(loc,"m02.jade.short-bore."+id,s0,s1,p0,p1,lo,hi,role));}
for(let i=0;i<cylCount;i++){
 const d=length*i/cylCount,e=length*(i+1)/cylCount;
 interval(d,e,-2.01,2.01,-.62,-.035,"founded-bed","bed."+i);
 interval(d,e,-2.08,-1.80,-.92,3.24,"embedded-rock-sill-and-wall","wall-l."+i);
 interval(d,e,1.80,2.08,-.92,3.24,"embedded-rock-sill-and-wall","wall-r."+i);
 interval(d,e,-2.08,2.08,3.22,3.47,"physical-crown","crown."+i);
 for(const w of [-.53,.53])interval(d,e,w-.037,w+.037,.050,.206,"rail-head","head."+i+"."+w);
 if(i%4===0){
   const s=(d+e)/2, [l,r]=[-1.94,1.94].map(v=>{const [x,y,z]=loc(s,v);return [x,y,z,mesh(x,z)-y];});
   foundations.push({s,left:l,right:r,mode:Math.min(l[3],r[3])>-.55?"rock-contact":"portal-interface"});
 }
}
assert(foundations.filter(q=>q.mode==="rock-contact").length>=3);
const proof=(candidate)=>{
 const world=new R.World({x:0,y:0,z:0}),owners=new Map(),heads=new Set();
 owners.set(world.createCollider(nativeVertices(R,candidate?retained:prior)).handle,"stock terrain");
 for(const o of boreObstacles.filter(q=>q.x>=bounds[0]-2&&q.x<=bounds[1]+2&&q.z>=bounds[2]-2&&q.z<=bounds[3]+2))
   owners.set(world.createCollider(R.ColliderDesc.cylinder((o.hi-o.lo)/2,o.r).setTranslation(o.x,(o.hi+o.lo)/2,o.z)).handle,o.id);
 for(const p of parts){
  assert(p.vertices.flat().every(Number.isFinite));
  const C=p.vertices.reduce((r,a)=>r.map((v,i)=>v+a[i]/p.vertices.length),[0,0,0]);
  const n=world.createCollider(R.ColliderDesc.trimesh(Float32Array.from(p.vertices.flatMap(a=>a.map((v,i)=>v-C[i]))),Uint32Array.from(p.indices)).setTranslation(...C));owners.set(n.handle,p.id);if(p.role==="rail-head")heads.add(n.handle);}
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
 const shell=new R.Cuboid(1.70,(2.56-.352)/2,1.145),center=f=>f.p.clone().addScaledVector(f.u,(2.56+.352)/2);
 let sweepFrameCount=0,wallHits=[],sweptTerrain=[];
 for (const dir of [-1,1])for(let i=0;i<138;i++){
  const l=length-.12,a=.06+(dir===1?i:138-i)*l/138,b=a+dir*l/138;
  const f=railFrame(lane.at(a)),g=railFrame(lane.at(b)),from=center(f),to=center(g), hit=world.castShape(from,f.q,to.clone().sub(from),shell,.022,1,true);
  const obstruction=hit?.collider??world.intersectionWithShape(to,g.q,shell);
  sweepFrameCount++; if(!obstruction)continue;
  const id=owners.get(obstruction.handle);if(id?.includes("wall-"))wallHits.push({id,a,b,dir});else sweptTerrain.push({id,a,b,dir});
 }
 world.free();return {sweepFrameCount,wallHits,sweptTerrain,hits:hits.length,first:hits[0],last:hits.at(-1),kinds:[...new Set(hits.map(h=>h.id.replace(/\.[0-9]+$/,"")))],rays,miss,maximumRailErrorM:err};
};
const positive=proof(true),negative=proof(false);
assert(negative.hits>1&&positive.hits===0&&positive.wallHits.length===0&&positive.sweptTerrain.length===0&&positive.miss===0&&positive.maximumRailErrorM<.006,JSON.stringify({positive,negative}));
console.log(JSON.stringify({schema:"windstars.m02.return.jade-short-bore.v1",base:{terrain:sha(read(field)),prev:sha(read(process.argv[4])),reuse:"c61a01dd9a8db3c50cb4044b5bebca9ad71dfa78 same half-space clip/solid strip mesh and full native vehicle footprint",corridor:"2a49cb0"},status:"Rev2 full actual loaded-shell geometry, original route, widened ring .36m per side, no real game/rain or external authority",rail:{id:"m02.jade.return.short-bore",revision:2,gaugeM:1.06,edges,lengthM:length,gradeMax:lane.edges[0].grade,radiusMin:lane.edges[0].radius,ports:[{id:"m02.return.short-bore.pine-side",position:a0.position,tangent:a0.tangent.map(v=>-v),peer:old.id,lockedClosed:true},{id:"m02.return.short-bore.west-sealed",position:a1.position,tangent:a1.tangent,lockedClosed:true}],seamGapM:sealGap,seamDot:dotJoin,links:[]},cut:{bounds,triangles:patch,sceneryMove:[],probeN,rawProbe,corridorOffset,rockCoverM:{minimum:minCover,maximum:maxCover},protectedWays:protectedWays.map(p=>p.id)},parts,foundations,proof:{positive,negative,walk:"NOT RUN",runoff:"Dry screen only. Sill pitches toward the entry, but capture, real drain outfall, sealing and backwater are explicitly HOLD. No conditional grant. No S4 registered water."}}));
}finally{await s.close()}
