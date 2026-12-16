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
const previous=json(process.argv[4]),drain=json(process.argv[5]),apron=json(process.argv[6]);
assert.equal(sha(read(process.argv[4])),"3eae08026808b9051e1f5ad8a617ed39e56a3f3ac4c806d2cc7f747117fd05dd");
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const T0=140.50,T1=155.25;
const at=l=>{
 const i=out.findIndex(o=>o[2]>=l),a=out[i-1],b=out[i],f=(l-a[2])/(b[2]-a[2]);
 return [a[0]+f*(b[0]-a[0]),getY(l),a[1]+f*(b[1]-a[1])];
};
const tangent=l=>{const [a,b]=[at(l-.005),at(l+.005)],d=b.map((v,i)=>v-a[i]),n=Math.hypot(...d);return d.map(a=>a/n);};
const ends=[T0,146,T1];
const edges=ends.slice(1).map((n,i)=>{
 const m=ends[i],a=at(m),b=at(n),d=(n-m)/3,t=tangent(m),q=tangent(n);
 return {id:"m02.jade-s43.return.west-valley."+i,points:[a,a.map((v,j)=>v+d*t[j]),b.map((v,j)=>v-d*q[j]),b]};
});
const lane=compileFixedRailLane("main",edges,.16,6,0),end=lane.at(lane.lengthM);
const previousPort=previous.westBridge.sockets[0];
assert(Math.hypot(...end.position.map((x,i)=>x-previousPort.position[i]))<.001);
assert(end.tangent.reduce((s,x,i)=>s-x*previousPort.tangent[i],0)>.99985);
let maxCorridorShift=0;
for(let i=0;i<=160;i++){
 const p=lane.at(lane.lengthM*i/160).position,q=at(T0+(T1-T0)*i/160);
 maxCorridorShift=Math.max(maxCorridorShift,Math.hypot(...p.map((x,j)=>x-q[j])));
}
assert(maxCorridorShift<.35,"alignment leaves the surveyed bench");
const roots=districts.flatMap(d=>d.features).filter(f=>f.solid&&/Tree|Pine/.test(f.model??"")).map(f=>({id:f.id,x:f.points[0][0],z:f.points[0][2],r:.35*f.scale,low:f.points[0][1],high:f.points[0][1]+5*f.scale}));
const raw=json("src/world/plots.json"),rocks=raw.stones.map(([x,z,r],i)=>({id:"stone."+i,x,z,r:.8*r,low:height(x,z)-1,high:height(x,z)+.78*r}));
const objects=[...roots,...rocks];
const dry=(x,z)=>withinWorld(x,z)&&!reserved(x,z,.30)&&path(x,z)>=2&&!waters.surface(x,z,10.35);
const object=(x,y,z,r=.12)=>objects.find(o=>y>=o.low-.10&&y<=o.high+.10&&Math.hypot(o.x-x,o.z-z)<o.r+r);
function loc(d,w,h=0){const {position:p,tangent:t}=lane.at(d),n=Math.hypot(t[0],t[2]);return [p[0]-w*t[2]/n,p[1]+h,p[2]+w*t[0]/n];}
const pCount=181,fill=[],clearance=[];
for(let i=0;i<pCount;i++)for(const v of [-1.42,-.71,0,.71,1.42]){
 const d=lane.lengthM*i/(pCount-1),[x,y,z]=loc(d,v);fill.push(y-mesh(x,z));
 if(!dry(x,z)||object(x,y,z))clearance.push({d,v,point:[x,y,z],physicalObject:object(x,y,z)?.id,reserved:reserved(x,z,.30),wet:!!waters.surface(x,z,10.35)});
}
assert(!clearance.length,JSON.stringify({range:[clearance[0]?.d,clearance.at(-1)?.d],ids:[...new Set(clearance.map(x=>x.physicalObject))]}));
assert(Math.min(...fill)>.45,"requires terrain "+ JSON.stringify([Math.min(...fill),fill.lastIndexOf(fill.findLast(x=>x<.55)),lane.lengthM]));
const meshParts=[],pads=[];
const face=[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0];
const strip=(id,d0,d1,w0,w1,b,t,kind)=>{
 const vertices=[[d0,w0,b],[d0,w1,b],[d0,w1,t],[d0,w0,t],[d1,w0,b],[d1,w1,b],[d1,w1,t],[d1,w0,t]].map(([d,w,h])=>loc(d,w,h));
 meshParts.push({id,role:kind,vertices,indices:face});
};
for (const target of [.8,5.4,10.2,14.0]){
 let pick=null;
 for(const d of [target,target-.30,target+.30,target-.6,target+.6])for(const w of [0,-.6,.6,-.95,.95]){
 if(pick||d<.54||d>lane.lengthM-.54)continue;
 const qq=[-.47,0,.47].flatMap(u=>[-.47,0,.47].map(v=>loc(d+u,w+v)));
 const yb=qq.map(([x,,z])=>mesh(x,z));
 if(qq.some(([x,,z],i)=>!dry(x,z)||object(x,yb[i],z,.28)))continue;
 const lo=Math.min(...yb)-.18,hi=loc(d,w,-.5)[1];
 if(hi<Math.max(...yb)+.12||Math.max(...yb)-lo>1.2)continue;
 pick={d,w,lo,hi,footprint:qq.map(([x,,z],i)=>[x,yb[i],z])};
 }
 assert(pick,"HOLD: no dry piers around batch lane s "+target);
 pads.push(pick);strip("m02.return.second-west.pier."+target,pick.d-.48,pick.d+.48,pick.w-.48,pick.w+.48,pick.lo-loc(pick.d,pick.w)[1],-.51,"solid-dry-bridge-pier");
}
const strips=Math.ceil(lane.lengthM/1.35);
for(let i=0;i<strips;i++){
 const a=lane.lengthM*i/strips,b=lane.lengthM*(i+1)/strips;
 strip("m02.return.second-west.deck."+i,a,b,-1.42,1.42,-.51,-.02,"rail-deck");
 for(const w of [-.92,.92])strip("m02.return.second-west.girder."+i+"."+w,a,b,w-.10,w+.10,-1.18,-.40,"continuous-supported-stringer");
 for(const w of [-.53,.53])strip("m02.return.second-west.head."+i+"."+w,a,b,w-.039,w+.039,.06,.206,"running-head");
}
const world=new R.World({x:0,y:0,z:0}),heads=new Set(),struct=[];
for(const m of meshParts){
 const c=world.createCollider(R.ColliderDesc.trimesh(Float32Array.from(m.vertices.flat()),Uint32Array.from(m.indices)));
 (m.role==="running-head"?heads:struct).size!==undefined?heads.add(c.handle):struct.push(c);
}
for(const o of objects.filter(p=>p.x>145&&p.x<187&&p.z>145&&p.z<160))world.createCollider(R.ColliderDesc.cylinder((o.high-o.low)/2,o.r).setTranslation(o.x,(o.high+o.low)/2,o.z));
world.step();
let queries=0,miss=0,headsDiff=0,blocker=0;
for(let i=0;i<=180;i++){
 const d=.035+(lane.lengthM-.07)*i/180;
 for(const [a,b] of [[-.53,0],[.53,0],[-.53,.018],[.53,.018]]){
  const [x,y,z]=loc(d,a+b,.38);
  const hit=world.castRay(new R.Ray({x,y,z},{x:0,y:-1,z:0}),.38,true,undefined,undefined,undefined,undefined,c=>heads.has(c.handle));queries++;
  if(!hit)miss++;else headsDiff=Math.max(headsDiff,Math.abs(.174-hit.timeOfImpact));
 }
 const [x,y,z]=loc(d,0,1.63),t=lane.at(d).tangent,h=-Math.atan2(t[2],t[0])/2;
 world.intersectionsWithShape({x,y,z},{x:0,y:Math.sin(h),z:0,w:Math.cos(h)},new R.Cuboid(1.722,1.145,1.167),()=>{blocker++;return true;});
}
assert(miss===0&&headsDiff<.01&&blocker===0,JSON.stringify({queries,miss,headsDiff,blocker}));
world.free();
const result={schema:"windstars.m02.return.second-west-build.v1",status:"native static bridge pass; production same cart NOT RUN; closed local",source:{field:sha(read(field)),prior:sha(read(process.argv[4])),loaded:"e563c7d195879f977c90d0d01a6acf793589ca77",outerDrain:drain.asset,apron:apron.source},
bridge:{id:"m02.jade-s43.return.west-valley",revision:1,gaugeM:1.06,edges,intervalM:[T0,T1],lengthM:lane.lengthM,maxCorridorShift,parts:meshParts,pads,clearance:{protectedSamples:fill.length,minDatumHeight:Math.min(...fill),maxDatumHeight:Math.max(...fill),bodyQueries:181,blocker,rails:queries,miss,maxRailTopErrorM:headsDiff},sockets:[{id:"m02.jade-s43.return.west-valley.west",position:lane.at(0).position,tangent:lane.at(0).tangent.map(x=>-x),permission:false},{id:"m02.jade-s43.return.west-valley.east",position:end.position,tangent:end.tangent,peer:previousPort.id,permission:false}]}
};
console.log(JSON.stringify(result));
}finally{await s.close()}
