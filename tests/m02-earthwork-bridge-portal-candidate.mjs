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
const RAP=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await RAP.init();
const startS=162,endS=184.3,len=endS-startS;
const positionAt=l=>{
 const i=out.findIndex(o=>o[2]>=l),a=out[i-1],b=out[i],f=(l-a[2])/(b[2]-a[2]);
 return [a[0]+f*(b[0]-a[0]),getY(l),a[1]+f*(b[1]-a[1])];
};
const origin3=positionAt(startS),end3=positionAt(endS),dir=unit([end3[0]-origin3[0],end3[2]-origin3[2]]);
const grade=(end3[1]-origin3[1])/len,railY=u=>origin3[1]+grade*u;
const local=([x,y,z])=>{const a=x-origin3[0],b=z-origin3[2];return [a*dir[0]+b*dir[1],y,-a*dir[1]+b*dir[0]];};
const world=([u,y,v])=>[origin3[0]+u*dir[0]-v*dir[1],y,origin3[2]+u*dir[1]+v*dir[0]];
for(let i=0;i<=94;i++){const q=local(positionAt(startS+len*i/94));assert(Math.abs(q[2])<.0001,"representative slice must use exact original straight subspan");}
const solids=districts.flatMap(d=>d.features).filter(f=>f.solid&&/Tree|Pine/.test(f.model??"")).map(f=>[f.points[0][0],f.points[0][2],.35*f.scale,f.id,f.points[0][1]-.05,f.points[0][1]+5*f.scale]);
const rawPlots=json("src/world/plots.json");solids.push(...rawPlots.stones.map(([x,z,r],i)=>[x,z,.8*r,"stone."+i,height(x,z)-1,height(x,z)+.78*r]));
const terrainMove=[];
for(const id of ["stone.495"]){
 const index=solids.findIndex(o=>o[3]===id),old=solids[index], [a,b,r,,lower,upper]=old;
 let chosen;
 for(let d=2;d<=8&&!chosen;d+=.25)for(let i=0;i<32&&!chosen;i++){
   const ang=2*Math.PI*i/32,X=a+d*Math.cos(ang),Z=b+d*Math.sin(ang),q=local([X,0,Z]);
   if(q[0]>-r&&q[0]<len+r&&Math.abs(q[2])<1.9+r)continue;
   const guard=Array.from({length:25},(_,j)=>j===24?[X,Z]:[X+Math.cos(j/24*2*Math.PI)*r,Z+Math.sin(j/24*2*Math.PI)*r]);
   if(guard.some(([x,z])=>!withinWorld(x,z)||reserved(x,z,.3)||path(x,z)<2||waters.surface(x,z,10.35)||solids.some(([u,v,Q,id2])=>id2!==id&&Math.hypot(u-x,v-z)<Q+.10)))continue;
   const surface=guard.map(([x,z])=>mesh(x,z));if(Math.max(...surface)-Math.min(...surface)>2.9)continue;
   const dy=height(X,Z)-(lower+1);chosen=[X,Z,r,id,lower+dy,upper+dy];
 }
 assert(chosen,"ordinary rock candidate reached protected boundary or lacks safe footing");
 solids[index]=chosen;
 terrainMove.push({id,old:[a,lower+1,b],next:[chosen[0],chosen[4]+1,chosen[1]],distanceM:Math.hypot(chosen[0]-a,chosen[1]-b),native:{radiusM:r,fromY:[lower,upper],toY:chosen.slice(4)},note:"Pinned ordinary plot stone, not an old station/interaction. Preserve asset identity; only in isolated mount must both scenery instance and its streamed native collider move. Default terrain unchanged."});
}
const archStock=new Map();
const isKeep=(x,z,ceiling=Infinity)=>!withinWorld(x,z)||reserved(x,z,.3)||path(x,z)<2||!!waters.surface(x,z,10.35)||solids.some(([a,b,r,id,lo,hi])=>{if(Math.hypot(x-a,z-b)>=r+.18)return false;if(lo>ceiling+.3){archStock.set(id,{id,position:[a,b],originalBottomM:lo,roofMarginM:lo-ceiling});return false;}return true;});
const edit=[];const terrain=[];const prior=[];
const range=[Math.floor(origin3[0]-3),Math.ceil(end3[0]+3),Math.floor(end3[2]-5),Math.ceil(origin3[2]+5)];
const vHalf=1.76, floorDrop=.52, header=3.16;
const cuts=[p=>p[0]-8.1,p=>len-p[0],p=>p[2]+vHalf,p=>vHalf-p[2],p=>p[1]-railY(p[0])+floorDrop,p=>railY(p[0])+header-p[1]];
const trim=(poly,f)=>{const inside=[],outside=[];if(!poly.length)return[inside,outside];
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],u=f(a),v=f(b);(u>=0?inside:outside).push(a);
  if((u>=0)!==(v>=0)){const q=a.map((x,k)=>x+(b[k]-x)*u/(u-v));inside.push(q);outside.push(q);}
 }return [inside,outside];};
function triangulate(dest,points){for(let i=1;i<points.length-1;i++)dest.push([points[0],points[i],points[i+1]].map(world));}
let lost=0,terrainGuardN=0;
for(let x=range[0];x<range[1];x++)for(let z=range[2];z<range[3];z++){
 const a=[x,height(x,z),z],b=[x,height(x,z+1),z+1],c=[x+1,height(x+1,z),z],d=[x+1,height(x+1,z+1),z+1];
 for(const [triI,tri] of [[0,[a,b,c]],[1,[b,d,c]]]){
  prior.push(tri);
  let p=tri.map(local),outside=[];
  for(const f of cuts){const [yes,no]=trim(p,f);if(no.length>=3)outside.push(no);p=yes;}
  if(p.length<3){terrain.push(tri);continue;}
  const poly=p.map(world);
  for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];for(let j=0;j<=8;j++){
    const f=j/8,X=a[0]+(b[0]-a[0])*f,Z=a[2]+(b[2]-a[2])*f;terrainGuardN++;if(isKeep(X,Z,railY(local([X,0,Z])[0])+header))throw Error("protected bore "+JSON.stringify({X,Z,reserved:reserved(X,Z,.3),path:path(X,Z),water:waters.surface(X,Z,10.35)?.body,near:solids.filter(([a,b,r])=>Math.hypot(X-a,Z-b)<r+.18)}));}
  }
  edit.push({cell:[x,z],triangleIndex:triI,replaceWith:outside.flatMap(v=>{const ts=[];triangulate(ts,v);return ts;})});
  lost++;for(const v of outside)triangulate(terrain,v);
 }
}
assert(lost>8);
const parts=[];
function strip(id,u0,u1,v0,v1,lo,hi,role){
 const A=[world([u0,railY(u0)+lo,v0]),world([u0,railY(u0)+lo,v1]),world([u0,railY(u0)+hi,v1]),world([u0,railY(u0)+hi,v0])];
 const B=[world([u1,railY(u1)+lo,v0]),world([u1,railY(u1)+lo,v1]),world([u1,railY(u1)+hi,v1]),world([u1,railY(u1)+hi,v0])];
 parts.push({id,role,vertices:[...A,...B],indices:[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0]});
}
strip("formation",0,len,-1.42,1.42,-.5,-.02,"rail-deck");
strip("west-wall",10.3,len,-1.69,-1.44,-.5,2.98,"masonry-lining");
strip("east-wall",10.3,len,1.44,1.69,-.5,2.98,"masonry-lining");
strip("solid-roof",11.5,len,-1.69,1.69,2.90,3.15,"load-bearing-lining");
strip("left-rail",0,len,-.567,-.493,.05,.206,"running-head");
strip("right-rail",0,len,.493,.567,.05,.206,"running-head");
const pads=[];
const padAt=(u,w)=>{
 const p=world([u,0,w]),pts=[-.55,0,.55].flatMap(a=>[-.55,0,.55].map(b=>world([u+a,0,w+b])));
 if(pts.some(([x,,z])=>isKeep(x,z)))return null;
 const h=pts.map(([x,,z])=>mesh(x,z));return {u,w,center:[p[0],p[2]],yBottom:Math.min(...h)-.18,yTop:railY(u)-.5,variation:Math.max(...h)-Math.min(...h),rays:h.length};
};
for(const u0 of [1,5.5,9.75,13.25,17.7,21.6]){
 const pot=[0,-.85,.85].map(w=>padAt(u0,w)).filter(a=>a&&a.variation<2.6&&a.yTop>a.yBottom+.10);
 const p=pot.sort((a,b)=>Math.abs(a.w)-Math.abs(b.w))[0];
 if(p){pads.push(p);strip("pier-"+u0,u0-.55,u0+.55,p.w-.55,p.w+.55,p.yBottom-railY(u0),-.5,"continuous-founded-pier");}
}
assert(pads.length>=2&&pads[0].u<=1.5&&pads[1].u-pads[0].u<=9,JSON.stringify(pads));
strip("bridge-underdeck-west",pads[0].u,pads[1].u,-1.02,-.82,-1.18,-.49,"girder-founded-at-both-ends");
strip("bridge-underdeck-east",pads[0].u,pads[1].u,.82,1.02,-1.18,-.49,"girder-founded-at-both-ends");
const sill=[];
for(let u=10.3;u<len-.05;u+=.3){
 const [a,b]=[-1.6,1.6].map(v=>{const [x,,z]=world([u,0,v]);return mesh(x,z)-railY(u);});
 if(Math.min(a,b)>-.45)sill.push(u);
}
assert(sill.length>12,"no measured rock-bound footing across lining");
const footingBeg=sill[0],footingEnd=sill.at(-1);
strip("portal-transfer-girder-west",pads[1].u,footingBeg+.05,-1.03,-.81,-1.18,-.48,"girder-founded-at-rock-seat");
strip("portal-transfer-girder-east",pads[1].u,footingBeg+.05,.81,1.03,-1.18,-.48,"girder-founded-at-rock-seat");
strip("embedded-left-sill",footingBeg,footingEnd,-1.72,-1.43,-.93,-.44,"rock-founded-lining");
strip("embedded-right-sill",footingBeg,footingEnd,1.43,1.72,-.93,-.44,"rock-founded-lining");
const pierBear=pads.map(p=>p.u);
const bridgeLowM=Math.min(...Array.from({length:26},(_,i)=>{const u=.8+i*.25,[x,,z]=world([u,0,0]);return railY(u)-.50-mesh(x,z);}));
const meshDesc=tris=>{const vs=tris.flat(2);return RAP.ColliderDesc.trimesh(Float32Array.from(vs),Uint32Array.from({length:vs.length/3},(_,i)=>i));};
const centerHeight=1.63;
function audit(old){
 const w=new RAP.World({x:0,y:0,z:0});const arrays=old?prior:terrain;
 const names=new Map();
 names.set(w.createCollider(meshDesc(arrays)).handle,"old-terrain");
 for(const [x,z,r,id,lo,hi] of solids) if(x>=range[0]-3&&x<=range[1]+3&&z>=range[2]-3&&z<=range[3]+3)names.set(w.createCollider(RAP.ColliderDesc.cylinder((hi-lo)/2,r).setTranslation(x,(hi+lo)/2,z)).handle,id);
 for(const item of parts){

  const {vertices,indices}=item;
  names.set(w.createCollider(RAP.ColliderDesc.trimesh(Float32Array.from(vertices.flat()),Uint32Array.from(indices))).handle,item.id);
 }
 w.step();
 const plane=new RAP.Cuboid(1.722,1.145,1.167), angle=-Math.atan2(dir[1],dir[0]),rotation={x:0,y:Math.sin(angle/2),z:0,w:Math.cos(angle/2)};
 let hits=[],tests=0,railRays=0,railMiss=0,maxHeadError=0;
 const rayTargets=new Set([...names].filter(([,id])=>id==="left-rail"||id==="right-rail").map(([h])=>h));
 if(!old)for(let i=0;i<185;i++)for(const off of [-.53,.53]){
   const u=.12+(len-.24)*i/184,[x,y,z]=world([u,railY(u)+.38,off]);
   const ray=new RAP.Ray({x,y,z},{x:0,y:-1,z:0});
   const hit=w.castRay(ray,.30,true,undefined,undefined,undefined,undefined,c=>rayTargets.has(c.handle));railRays++;
   if(!hit){railMiss++;continue;}
   maxHeadError=Math.max(maxHeadError,Math.abs(hit.timeOfImpact-.174));
 }
 for(let i=0;i<=168;i++){
  const u=1.722+(len-3.444)*i/168;
  const [x,y,z]=world([u,railY(u)+centerHeight,0]);
  tests++;
  w.intersectionsWithShape({x,y,z},rotation,plane,c=>{hits.push({u:fmt(u),id:names.get(c.handle)});return true;});
 }
 w.free();return {tests,hits: hits.length, first:hits[0],last:hits.at(-1),railRays,railMiss,maxHeadError};
}
const positive=audit(false),negative=audit(true);
assert(negative.hits>0,"unexcavated hillside must obstruct the same body");
assert(positive.railRays===370&&positive.railMiss===0&&positive.maxHeadError<.002);
assert(positive.hits===0,"assembled portal obstructed "+JSON.stringify(positive));
const source={fieldSha:sha(read(field)),west:sha(read("studio/examples/m02/jade-west-return.geometry.json")),s43:sha(read(candidateFile)),corridor:"2a49cb0dc752dfd72b2a0ad09da1924f2bd83b4c"};
console.log(JSON.stringify({schema:"windstars.m02.return.forge-bridge-portal.v1",status:"PASS isolated exact geometry and native shell probes only; G-independent, no registry links, Web NOT RUN",source,alongOriginalHorizontalM:[startS,endS],rail:{id:"m02.jade-s43.return.bridge-portal.01",gaugeM:1.06,axis:[origin3,end3],controls:[origin3,origin3.map((x,i)=>x+(end3[i]-x)/3),origin3.map((x,i)=>x+(end3[i]-x)*2/3),end3],grade,tangent:[dir[0],grade,dir[1]],portsClosed:true},cut:{bounds:range,triangles:edit,hypothesis:"replace only explicit 1m source-triangle halves with clipped portions; retained roof skin untouched above true boxed bore",protectedBoundaryProbes:terrainGuardN,untouchedAboveBore:[...archStock.values()],sceneryMove:terrainMove},parts,pads,stats:{baseTerrainTriangles:prior.length,removedOrClippedTriangles:lost,retainedTerrainTriangles:terrain.length,bridgeFootings:pierBear,rockSeat:[footingBeg,footingEnd],bridgeLowM,clearSpanM:2.88,roofAboveDatumM:2.90,positive,negative},runRequired:["Rail-running heads independent contact sweep and bridge load under actual cart native host","visual/resident shared terrain actual seam mounting","old district path collision/ownership and finish grading","browser actual play; do not connect west/s43"],water:"dry source ground sampled; no mapped river or old formal trail in local edited polygon; route graded to westward runoff in stock dry ground, engineered outfall unverified"},null,2));
}finally{await s.close()}
