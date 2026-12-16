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
const prev=json(process.argv[4]);
assert.equal(sha(read(process.argv[4])),"a7154a9c5c9b8e0075c942a1aebbf56350ce9782d5d38b03fcf6865e3292f6af");
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const {out}=trace(defs[0]),sourcePlan=out.slice(-155);
const existing=prev.geometry.sockets[1], entryPoint=existing.position, xz=unit([existing.tangent[0],existing.tangent[2]]);
const radius=6.35, ds=4.50, angle=-ds/radius, h=Math.atan2(xz[1],xz[0]), h1=h+angle;
const exitPoint=[entryPoint[0]+(Math.sin(h1)-Math.sin(h))*-radius,entryPoint[1]-.16,entryPoint[2]-(Math.cos(h1)-Math.cos(h))*-radius];
const dist=(4/3)*radius*Math.tan(Math.abs(angle)/4), gradeIn=existing.tangent[1]/Math.hypot(existing.tangent[0],existing.tangent[2]),gradeOut=-.028;
const edges=[{id:"m02.return.s43.north-elbow.rail",points:[entryPoint,[entryPoint[0]+dist*Math.cos(h),entryPoint[1]+dist*gradeIn,entryPoint[2]+dist*Math.sin(h)],[exitPoint[0]-dist*Math.cos(h1),exitPoint[1]-dist*gradeOut,exitPoint[2]-dist*Math.sin(h1)],exitPoint]}];
const t0=[Math.cos(h1),Math.sin(h1)],turn2=3.50, angle2=-turn2/radius, h2=h1+angle2;
const last=[exitPoint[0]+(Math.sin(h2)-Math.sin(h1))*-radius,exitPoint[1]-.12,exitPoint[2]-(Math.cos(h2)-Math.cos(h1))*-radius],dc=(4/3)*radius*Math.tan(Math.abs(angle2)/4);
edges.push({id:"m02.return.s43.north-elbow.second",points:[exitPoint,[exitPoint[0]+dc*t0[0],exitPoint[1]+dc*gradeOut,exitPoint[2]+dc*t0[1]],[last[0]-dc*Math.cos(h2),last[1]+dc*.032,last[2]-dc*Math.sin(h2)],last]});
const lane=compileFixedRailLane("main",edges,.16,6,0);
const roots=districts.flatMap(d=>d.features).filter(f=>f.solid&&/Tree|Pine/.test(f.model??"")).map(f=>({id:f.id,x:f.points[0][0],z:f.points[0][2],r:.35*f.scale,low:f.points[0][1],high:f.points[0][1]+5*f.scale}));
const raw=json("src/world/plots.json"),rocks=raw.stones.map(([x,z,r],i)=>({id:"stone."+i,x,z,r:.8*r,low:height(x,z)-1,high:height(x,z)+.78*r}));
const objects=[...roots,...rocks];
const K=(x,z)=>!withinWorld(x,z)||reserved(x,z,.3)||path(x,z)<2||waters.surface(x,z,10.35);
const object=(x,y,z,r=.12)=>objects.find(o=>y>=o.low-.10&&y<=o.high+.10&&Math.hypot(o.x-x,o.z-z)<o.r+r);
const loc=(s,v,h=0)=>{const {position:p,tangent:t}=lane.at(s),n=Math.hypot(t[0],t[2]);return [p[0]-v*t[2]/n,p[1]+h,p[2]+v*t[0]/n];};
const head=lane.at(0),tail=lane.at(lane.lengthM);
const minAngle=head.tangent.reduce((r,x,i)=>r+x*existing.tangent[i],0),gap=Math.hypot(...head.position.map((x,i)=>x-existing.position[i]));
assert(gap<.001&&minAngle>.99985);
let maxYOffset=0;
const bad=[],gaps=[];
for(let i=0;i<=140;i++){
 const m=lane.lengthM*i/140,p=lane.at(m).position;
 const offset=Math.min(...sourcePlan.map(o=>Math.hypot(p[0]-o[0],p[2]-o[1])));
 maxYOffset=Math.max(maxYOffset,offset);
 for(const v of [-1.38,-.69,0,.69,1.38]){
   const [x,y,z]=loc(m,v),clear=y-mesh(x,z);
   gaps.push(clear);if(K(x,z)||object(x,y,z)||clear<.05)bad.push({m,x,y,z,clear,guard:K(x,z),object:object(x,y,z)?.id});
 }
}
assert(!bad.length,JSON.stringify(bad.slice(0,8)));
assert(maxYOffset<1.38,"candidate veers from approved rail corridor "+maxYOffset);
const boxes=[],pads=[],face=[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0];
function part(id,d0,d1,v0,v1,b,t,role){
 const vertices=[[d0,v0,b],[d0,v1,b],[d0,v1,t],[d0,v0,t],[d1,v0,b],[d1,v1,b],[d1,v1,t],[d1,v0,t]].map(([s,w,h])=>loc(s,w,h));
 boxes.push({id:"m02.return.s43.elbow."+id,role,vertices,indices:face});
}
for(const at of [.55,3.2,5.7,7.45]){
 let hit=null;
 for(const v of [.4,-.4,0,.8,-.8])for(const m of [at,at-.32,at+.32]){
   if(hit||m<.50||m>lane.lengthM-.5)continue;
   const pts=[-.46,0,.46].flatMap(a=>[-.46,0,.46].map(b=>loc(m+a,v+b)));
   const y=pts.map(([x,,z])=>mesh(x,z));
   const bot=Math.min(...y)-.18,top=loc(m,v,-.23)[1];
   if(top<Math.max(...y)+.02||pts.some(([x,,z],i)=>K(x,z)||object(x,y[i],z)))continue;
   hit={m,v,bot,top,pts:pts.map(([x,,z],i)=>[x,y[i],z])};
 }
 assert(hit,"HOLD no dry founded landing around "+at);pads.push(hit);
 part("founded-"+at,hit.m-.46,hit.m+.46,hit.v-.46,hit.v+.46,hit.bot-loc(hit.m,hit.v)[1],-.23,"grounded-bent");
}
const n=Math.ceil(lane.lengthM/.44);
for(let i=0;i<n;i++){
 const a=lane.lengthM*i/n,b=lane.lengthM*(i+1)/n;
 part("deck-"+i,a,b,-1.36,1.36,-.25,-.015,"rail-deck");
 for(const v of [-.53,.53])part("head-"+i+"."+v,a,b,v-.037,v+.037,.055,.206,"running-head");
}
const world=new R.World({x:0,y:0,z:0}),heads=new Set();
for(const m of boxes){const c=world.createCollider(R.ColliderDesc.trimesh(Float32Array.from(m.vertices.flat()),Uint32Array.from(m.indices)));if(m.role==="running-head")heads.add(c.handle);}
for(const p of objects.filter(x=>x.x>295&&x.x<317&&x.z>123&&x.z<137))world.createCollider(R.ColliderDesc.cylinder((p.high-p.low)/2,p.r).setTranslation(p.x,(p.high+p.low)/2,p.z));
const rawGround=[];
for(let x=296;x<=318;x++)for(let z=121;z<=135;z++){
 const a=[x,height(x,z),z],b=[x,height(x,z+1),z+1],c=[x+1,height(x+1,z),z],d=[x+1,height(x+1,z+1),z+1];rawGround.push(a,b,c,b,d,c);
}
world.createCollider(R.ColliderDesc.trimesh(Float32Array.from(rawGround.flat()),Uint32Array.from({length:rawGround.length},(_,i)=>i)));
world.step();
let shell=0,err=0,rays=0;
for(let i=0;i<=128;i++){
 const d=.035+(lane.lengthM-.07)*i/128,[x,y,z]=loc(d,0,1.63),t=lane.at(d).tangent,h=-Math.atan2(t[2],t[0])/2;
 world.intersectionsWithShape({x,y,z},{x:0,y:Math.sin(h),z:0,w:Math.cos(h)},new R.Cuboid(1.722,1.145,1.167),()=>{shell++;return true;});
 for(const v of [-.53,.53]){
   const [x,y,z]=loc(d,v,.38),hit=world.castRay(new R.Ray({x,y,z},{x:0,y:-1,z:0}),.38,true,undefined,undefined,undefined,undefined,c=>heads.has(c.handle));
   assert(hit,"rail head gap at "+d);err=Math.max(err,Math.abs(.174-hit.timeOfImpact));rays++;
 }
}
assert(shell===0&&err<.009,JSON.stringify({shell,err}));
world.free();
console.log(JSON.stringify({schema:"windstars.m02.return.s43-north-elbow.v1",stage:"closed geometry and native static clearance only. Full app/real driving NOT RUN",source:{terrain:sha(read(field)),s43closed:sha(read(process.argv[4])),corridor:"2a49cb0"},geometry:{id:"m02.jade-s43.return.s43-north-elbow",revision:1,gaugeM:1.06,edges,parts:boxes,pads,lengthM:lane.lengthM,controlsMaxSurveyOffsetM:maxYOffset,links:[],sockets:[{id:"m02.return.s43-north-elbow.s43-side",position:head.position,tangent:head.tangent.map(v=>-v),peer:existing.id,lockedClosed:true},{id:"m02.return.s43-north-elbow.future-north",position:tail.position,tangent:tail.tangent,lockedClosed:true}],continuity:{gapM:gap,dot:minAngle},measurement:{oldGroundAndProtectProbes:gaps.length,datumMin:Math.min(...gaps),datumMax:Math.max(...gaps),nominalTurnRadius:radius,gradeMax:Math.max(...lane.edges.map(e=>e.grade)),radiusMin:Math.min(...lane.edges.map(e=>e.radius??Infinity)),chassisQueries:129,chassisHits:shell,shaftRailRays:rays,maxHeadErrorM:err}},permission:"No registry or alignment activation; prior G/B25 unchanged. Keep geometric provenance, now apply for independent native mount and segment custody."}));
}finally{await s.close()}
