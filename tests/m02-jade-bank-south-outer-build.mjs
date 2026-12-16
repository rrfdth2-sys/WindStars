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
const {out}=trace(defs[0]),survey=out.slice(0,140);
const roots=districts.flatMap(d=>d.features).filter(f=>f.solid&&/Tree|Pine/.test(f.model??"")).map(f=>({id:f.id,x:f.points[0][0],z:f.points[0][2],r:.35*f.scale,low:f.points[0][1],high:f.points[0][1]+5*f.scale}));
const raw=json("src/world/plots.json"),rocks=raw.stones.map(([x,z,r],i)=>({id:"stone."+i,x,z,r:.8*r,low:height(x,z)-1,high:height(x,z)+.78*r}));
const objects=[...roots,...rocks];
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const prev=json(process.argv[4]);
assert.equal(sha(read(process.argv[4])),"973125e0921918c828f572253148304c1bcbcc791b6598ca8748b0334278057b");
const old=prev.geometry.sockets[1],P=old.position,T=old.tangent;
const c0=unit([T[0],T[2]]),g0=T[1]/Math.hypot(T[0],T[2]);
function devToSurvey(p){
 let best=Infinity;
 for(let i=1;i<survey.length;i++){const a=survey[i-1],b=survey[i],dx=b[0]-a[0],dz=b[1]-a[1];const q=Math.min(1,Math.max(0,((p[0]-a[0])*dx+(p[2]-a[1])*dz)/(dx*dx+dz*dz)));best=Math.min(best,Math.hypot(p[0]-a[0]-q*dx,p[2]-a[1]-q*dz));}
 return best;
}
let selected=null,bestSeen=Infinity;
for(const x of [126.5,126.25,126.1,125.95,125.8,125.65])for(const d0 of [3.6,3.8,4.0,4.1,4.2,4.3,4.4,4.5,4.6,4.7,4.8,5.0,5.2])for(const d1 of [2.2,2.6,3,3.4,3.7,4.0])for(const finalXDir of [-.10,-.16,-.23,-.30,-.36,-.42,-.50]){
 const E=[x,9.76,215.00],head=[c0[0],g0,c0[1]],tail=[finalXDir,.12,Math.sqrt(1-finalXDir*finalXDir)];
 const e={id:"m02.jade.return.bank-outer.south",points:[P,add(P,mul(head,d0)),sub(E,mul(tail,d1)),E]};
 try{
  const l=compileFixedRailLane("main",[e],.16,6,0);let max=0;
  for(let i=0;i<=200;i++)max=Math.max(max,devToSurvey(l.at(l.lengthM*i/200).position));
  bestSeen=Math.min(bestSeen,max);if(max<1.38&&(!selected||max<selected.max))selected={e,l,max};
 }catch{}
}
assert(selected,"no compatible curve within inherited approval corridor "+bestSeen);
const safeEndM=6.5,targetZ=selected.l.at(safeEndM).position[2];
const blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const split=t=>{const [a,b,c,d]=selected.e.points,ab=blend(a,b,t),bc=blend(b,c,t),cd=blend(c,d,t),abbc=blend(ab,bc,t),bccd=blend(bc,cd,t);return [a,ab,abbc,blend(abbc,bccd,t)];};
let down=0,up=1;for(let i=0;i<36;i++){const f=(up+down)/2;if(split(f)[3][2]<targetZ)down=f;else up=f;}
const edges=[{...selected.e,points:split((up+down)/2)}],lane=compileFixedRailLane("main",edges,.16,6,0);
const rail0=lane.at(0),railEnd=lane.at(lane.lengthM);
const sep=Math.hypot(...rail0.position.map((x,i)=>x-P[i])),tDot=rail0.tangent.reduce((z,x,i)=>z+x*T[i],0);
assert(sep<.001&&tDot>.99985);
const jade=districts.find(d=>d.id==="jade-valley");
assert(jade&&!jade.caveStudy);
const statTrees=jade.features.filter(f=>f.kind==="model"&&/Tree|Pine/.test(f.model??""));
function atRail(s,v,h=0){const {position:p,tangent:t}=lane.at(s),n=Math.hypot(t[0],t[2]);return [p[0]-v*t[2]/n,p[1]+h,p[2]+v*t[0]/n];}
const mDist=(x,z,way)=>{
 let best=Infinity;for(let i=1;i<way.points.length;i++){const a=way.points[i-1],b=way.points[i];if(a[3]!=="L0"||b[3]!=="L0")continue;
 const dx=b[0]-a[0],dz=b[2]-a[2],l=dx*dx+dz*dz;if(!l)continue;
 const t=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[2])*dz)/l));best=Math.min(best,Math.hypot(x-a[0]-t*dx,z-a[2]-t*dz));}
 return best;
};
const blocked=(x,y,z,margin)=>objects.find(o=>Math.hypot(x-o.x,z-o.z)<o.r+margin&&y>=o.low-.08&&y<=o.high+.08);
const safe=(x,z,over)=>withinWorld(x,z)&&!waters.surface(x,z,10.35)&&path(x,z)>=2&&
 !jade.ways.some(w=>mDist(x,z,w)<w.width/2+.34)&&(!reserved(x,z,.3)||over&&statTrees.some(f=>Math.hypot(Math.round(x)-f.points[0][0],Math.round(z)-f.points[0][2])<1.35*f.scale));
let maxOff=0,tracksBelow=0,tests=0,minDry=Infinity,maxDry=0,safety=[];
for(let i=0;i<=120;i++){
 const s=lane.lengthM*i/120,[x0,,z0]=atRail(s,0),off=devToSurvey([x0,0,z0]);
 maxOff=Math.max(maxOff,off);
 for(const v of [-1.36,-.68,0,.68,1.36]){
  const [x,y,z]=atRail(s,v),dy=y-mesh(x,z);tests++;
  if(!safe(x,z,true)||blocked(x,y,z,.07)||dy<.29)safety.push({s,x,y,z,dy,culprit:blocked(x,y,z,.07)?.id});
  minDry=Math.min(minDry,dy);maxDry=Math.max(maxDry,dy);
 }
}
assert(maxOff<=1.38,"centre exits inherited corridor: "+maxOff);
assert(!safety.length,JSON.stringify(safety.slice(0,8)));
const parts=[],pads=[],face=[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0];
function box(id,u,a,v,b,y,h,role){
 const vertices=[[u,v,y],[u,b,y],[u,b,h],[u,v,h],[a,v,y],[a,b,y],[a,b,h],[a,v,h]].map(([s,w,q])=>atRail(s,w,q));
 parts.push({id:"m02.return.jade-bank-south-outer."+id,role,vertices,indices:face});
}
for(const d0 of [.62,2.7,5.84]){
 let picked=null;
 for(const s of [d0,d0-.34,d0+.34,d0-.58])for(const v of [0,-.70,.70,-.91,.91]){
   if(picked||s<.48||s>lane.lengthM-.48)continue;
   const p=[-.41,0,.41].flatMap(o=>[-.41,0,.41].map(w=>atRail(s+o,v+w))),y=p.map(([x,,z])=>mesh(x,z)),bot=Math.min(...y)-.18,top=atRail(s,v,-.26)[1];
   if(top<Math.max(...y)+.02||p.some(([x,,z],i)=>!safe(x,z,false)||blocked(x,y[i],z,.16)))continue;
   picked={s,v,bot,top,p:p.map(([x,,z],i)=>[x,y[i],z])};
 }
 assert(picked,"NO dry undisturbed footing around "+d0);pads.push(picked);
 box("pier."+d0,picked.s-.41,picked.s+.41,picked.v-.41,picked.v+.41,picked.bot-atRail(picked.s,0)[1],-.26,"true-dry-founded-pad");
}
const pieces=Math.ceil(lane.lengthM/.38);
for(let i=0;i<pieces;i++){
 const a=lane.lengthM*i/pieces,b=lane.lengthM*(i+1)/pieces;
 box("formation."+i,a,b,-1.36,1.36,-.27,-.018,"formation");
 for(const v of [-.53,.53])box("steel."+i+"."+v,a,b,v-.037,v+.037,.056,.206,"running-head");
}
const worldR=new R.World({x:0,y:0,z:0}),heads=new Set(),observation=new Map();
for(const m of parts){const c=worldR.createCollider(R.ColliderDesc.trimesh(Float32Array.from(m.vertices.flat()),Uint32Array.from(m.indices)));if(m.role==="running-head")heads.add(c.handle);}
for(const o of objects.filter(p=>p.x>120&&p.x<140&&p.z>202&&p.z<220)){const c=worldR.createCollider(R.ColliderDesc.cylinder((o.high-o.low)/2,o.r).setTranslation(o.x,(o.high+o.low)/2,o.z));observation.set(c.handle,o.id);}
const terrain=[];
for(let x=120;x<=140;x++)for(let z=202;z<=221;z++){
 const a=[x,height(x,z),z],b=[x,height(x,z+1),z+1],c=[x+1,height(x+1,z),z],d=[x+1,height(x+1,z+1),z+1];terrain.push(a,b,c,b,d,c);
}
worldR.createCollider(R.ColliderDesc.trimesh(Float32Array.from(terrain.flat()),Uint32Array.from({length:terrain.length},(_,i)=>i)));
worldR.step();
let bodyHits=0,rays=0,errs=0,collisions=[];
for(let i=0;i<=158;i++){
 const s=.04+(lane.lengthM-.08)*i/158,[x,y,z]=atRail(s,0,1.63),u=lane.at(s).tangent,h=-Math.atan2(u[2],u[0])/2;
 worldR.intersectionsWithShape({x,y,z},{x:0,y:Math.sin(h),z:0,w:Math.cos(h)},new R.Cuboid(1.722,1.145,1.167),c=>{bodyHits++;collisions.push({at:s,id:observation.get(c.handle)??"assembled shell or native terrain"});return true;});
 for(const v of [-.53,.53]){const [x,y,z]=atRail(s,v,.38),q=worldR.castRay(new R.Ray({x,y,z},{x:0,y:-1,z:0}),.33,true,undefined,undefined,undefined,undefined,c=>heads.has(c.handle));assert(q);rays++;errs=Math.max(errs,Math.abs(.174-q.timeOfImpact));}
}
assert(bodyHits===0&&errs<.006,JSON.stringify({bodyHits,errs,collisions}));
worldR.free();
const result={schema:"windstars.m02.return.jade-bank-west-built.v1",stage:"same-source isolated construction, actual Web cart NOT RUN",sources:{terrain:sha(read(field)),bridge:sha(read(g)),actualClosedPeer:"fcaee8b2e7f233c386c7947c6ce4985de8766394",corridor:"2a49cb0",lastBatch:sha(read(process.argv[4]))},geometry:{id:"m02.jade-s43.return.jade-bank-south-outer",revision:1,gaugeM:1.06,edges,parts,pads,lengthM:lane.lengthM,centerShiftM:maxOff,join:{gapM:sep,dot:tDot},profile:{minDry,maxDry,tests,chassisQueries:159,bodyHits,railQueries:rays,headErrorM:errs,gradeMax:Math.max(...lane.edges.map(e=>e.grade)),radiusMin:Math.min(...lane.edges.map(e=>e.radius??Infinity))},sockets:[{id:"m02.return.jade-bank-south-outer.old-post",position:rail0.position,tangent:rail0.tangent.map(x=>-x),peer:old.id,lockedClosed:true},{id:"m02.return.jade-bank-south-outer.new-post",position:railEnd.position,tangent:railEnd.tangent,lockedClosed:true}],links:[],rejectedContinuation:{id:"jade-pines-m",firstFormationConflictAtLocalM:8.557801317798758,stopCutAtM:safeEndM,rootPreserved:true}},scope:"Preserve old forest trunks, road, terrain, save IDs and physical west closure. Sampling outer shared root-clear mask is not a permission to dig, relocate or delete any tree."};
console.log(JSON.stringify(result));
}finally{await s.close()}
