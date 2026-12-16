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
const proposal=json(process.argv[4]),R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const a=proposal.stations.at(-2).p,b=proposal.stations.at(-1).p,dir=unit([b[0]-a[0],b[2]-a[2]]),len=norm([b[0]-a[0],b[2]-a[2]]);
const Rv=[-dir[1],dir[0]],W=.35,point=(d,w,y)=>[a[0]+d*dir[0]+w*Rv[0],y,a[2]+d*dir[1]+w*Rv[1]];
const grades=[a[1],b[1]+.012],levels=[0,.68,1.51,len];
const datum=d=>grades[0]+(grades[1]-grades[0])*d/len;
const rocks=json("src/world/plots.json").stones.map(([x,z,s],i)=>({x,z,r:.8*s,id:"stone."+i}));
const base=proposal.asset;
function localKeep(x,z){return !withinWorld(x,z)||reserved(x,z,.30)||path(x,z)<2||!!waters.surface(x,z,10.35)||rocks.some(r=>Math.hypot(x-r.x,z-r.z)<r.r+.08);}
const nodes=[];let probeCount=0,minSoil=Infinity,maxFill=0;
for(let i=0;i<=45;i++)for(const w of [-.43,-.26,0,.26,.43]){
 const d=len*i/45,p=point(d,w,datum(d)),delta=p[1]-mesh(p[0],p[2]);probeCount++;
 assert(!localKeep(p[0],p[2]),"apron conflicts with protected collision/water");
 minSoil=Math.min(minSoil,delta);maxFill=Math.max(maxFill,delta);
}
assert(minSoil>-.30&&maxFill<.52);
const face=[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0];
function box(id,d0,d1,w0,w1,bottom,top,material){
 const p=[[d0,w0,bottom],[d0,w1,bottom],[d0,w1,top],[d0,w0,top],[d1,w0,bottom],[d1,w1,bottom],[d1,w1,top],[d1,w0,top]].map(([d,w,y])=>point(d,w,datum(d)+y));
 nodes.push({id,vertices:p,indices:face,material});
}
box("m02.return.outfall.founded-invert",0,len,-.43,.43,-.45,-.01,"stone-apron-bottom");
box("m02.return.outfall.left-cheek",0,len-.08,-.43,-W,-.37,.23,"stone-retaining-wing");
box("m02.return.outfall.right-cheek",0,len-.08,W,.43,-.37,.23,"stone-retaining-wing");
for(let i=1;i<levels.length-1;i++){
 const w=(i%2)?-.35:.15;
 box("m02.return.outfall.energy-toe."+i,levels[i],levels[i]+.13,w,w+.20,-.025,.105,"offset-rough-lining");
}
const sim=new R.World({x:0,y:0,z:0}),parts=new Map();
for(const p of nodes)parts.set(sim.createCollider(R.ColliderDesc.trimesh(Float32Array.from(p.vertices.flat()),Uint32Array.from(p.indices))).handle,p.id);
sim.step();
const v=([x,y,z])=>({x,y,z}),ray=(d,w,y,vec,far)=>sim.castRay(new R.Ray(v(point(d,w,y)),v(vec)),far,true);
let bedRays=0,sideHits=0;
for(let i=0;i<25;i++){
 const z=.10+(len-.20)*i/24;
 const floor=ray(z,0,datum(z)+.33,[0,-1,0],.7);
 assert(floor&&parts.get(floor.collider.handle)==="m02.return.outfall.founded-invert","missing floor");
 bedRays++;
 for(const s of [-1,1]){
  const wall=ray(z,0,datum(z)+.15,[s*Rv[0],0,s*Rv[1]],.45);
  assert(wall&&parts.get(wall.collider.handle).endsWith("cheek"),"missing side containment");
  sideHits++;
 }
}
const first=point(.07,0,datum(.07)+.095),query=()=>sim.castRay(new R.Ray(v(first),v([dir[0],(grades[1]-grades[0])/len,dir[1]])),len,true);
assert(!query(),"outlet invert passage obstructed");
const plug=point(1.30,0,datum(1.30)+.105);sim.createCollider(R.ColliderDesc.ball(.14).setTranslation(...plug));sim.step();assert(query(),"stone blocked negative not found");
sim.free();
console.log(JSON.stringify({schema:"windstars.m02.return.gravity-energy-apron.v1",source:{terrain:sha(read(field)),drain:base},status:"built dry structural mesh and isolated Rapier geometry; RUNOFF/FLOW NOT RUN",parts:nodes,lenM:len,channelClearWidthM:2*W,grade:(grades[0]-grades[1])/len,contact:{minDryApronAboveOldGroundM:minSoil,maxDryApronAboveOldGroundM:maxFill,probeCount,bedRays,sideHits},negative:"solid plug in open lane detected; target branch untouched",rule:"Catch/roof joints, screen cleaning, actual weather-fed water and S4 integration remain separate. Do not mount in stock G/B25 or grant access."}));
}finally{await s.close()}
