import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync as read} from "node:fs";
import R from "../node_modules/@dimforge/rapier3d-compat/rapier.es.js";
const [drainFile,apronFile]=process.argv.slice(2);
const sha=b=>createHash("sha256").update(b).digest("hex");
const d=JSON.parse(read(drainFile)),a=JSON.parse(read(apronFile));
assert.equal(d.asset,a.source.drain);
assert.equal(d.stations.at(-2).id,"erosion-apron");
const pts=d.stations.slice(0,-1).map(q=>[...q.p]);
pts.at(-1)[1]+=.165; // preserve positive spill gap above actual founded stone invert at the mouth
const add=(p,q)=>p.map((x,i)=>x+q[i]),sub=(p,q)=>p.map((x,i)=>x-q[i]),mul=(p,f)=>p.map(x=>x*f),len=p=>Math.hypot(...p),unit=p=>mul(p,1/len(p));
const cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],dot=(p,q)=>p.reduce((s,x,i)=>s+x*q[i],0),vec=([x,y,z])=>({x,y,z});
const poly=[];
for(let i=0;i<pts.length;i++){
 if(i===0||i===pts.length-1){poly.push(pts[i]);continue;}
 const p=pts[i],pre=unit(sub(p,pts[i-1])),post=unit(sub(pts[i+1],p));
 const clearance=.40, radius=.12;
 const dt=Math.max(.38,Math.min(.65,Math.min(len(sub(p,pts[i-1])),len(sub(pts[i+1],p)))*.32));
 assert(dt>radius*2&&clearance>=.38);
 // Tangent-continuous elbow; preserve profile length at both cutoffs.
 const left=add(p,mul(pre,-dt)),right=add(p,mul(post,dt));
 for(let j=0;j<=12;j++){
  const f=j/12,u=1-f;poly.push(add(add(mul(left,u*u),mul(p,2*u*f)),mul(right,f*f)));
 }
}
const verts=[],idx=[],segments=16,inner=.105,outer=.14;
let lastN=null;
for(let j=0;j<poly.length;j++){
 const p=poly[j],t=unit(sub(poly[Math.min(j+1,poly.length-1)],poly[Math.max(j-1,0)])),
 ref=Math.abs(t[1])>.91?[1,0,0]:[0,1,0],n=lastN?unit(sub(lastN,mul(t,dot(lastN,t)))):unit(cross(t,ref)),v=cross(n,t);
 lastN=n;
 // Cross-frame sign is restricted by the angle between planes; the sharp
 // elbow is sampled as a smooth tangent transition above.
 for(const r of [inner,outer])for(let i=0;i<segments;i++){
  const q=2*Math.PI*i/segments;verts.push(add(p,add(mul(n,r*Math.cos(q)),mul(v,r*Math.sin(q)))));
 }
}
const loop=(j,r,k)=>2*segments*j+segments*r+(k%segments);
const quad=(p,q,r,s)=>idx.push(p,q,r,p,r,s);
for(let j=0;j+1<poly.length;j++)for(let i=0;i<segments;i++){
 quad(loop(j,0,i),loop(j+1,0,i),loop(j+1,0,i+1),loop(j,0,i+1));
 quad(loop(j,1,i+1),loop(j+1,1,i+1),loop(j+1,1,i),loop(j,1,i));
}
for(let i=0;i<segments;i++){
 quad(loop(0,0,i),loop(0,0,i+1),loop(0,1,i+1),loop(0,1,i));
 const j=poly.length-1;
 quad(loop(j,0,i+1),loop(j,0,i),loop(j,1,i),loop(j,1,i+1));
}
const topology=new Map();
for(let i=0;i<idx.length;i+=3)for(const [p,q] of [[idx[i],idx[i+1]],[idx[i+1],idx[i+2]],[idx[i+2],idx[i]]]){
 const k=p<q?p+":"+q:q+":"+p;const v=topology.get(k)??[0,0];v[0]++;v[1]+=p<q?1:-1;topology.set(k,v);
}
assert([...topology.values()].every(([n,orient])=>n===2&&orient===0),"gasket/liner roof mesh open or inverted at joint");
await R.init();const world=new R.World({x:0,y:0,z:0});
world.createCollider(R.ColliderDesc.trimesh(Float32Array.from(verts.flat()),Uint32Array.from(idx)));
world.step();
const apertureChecks=[];
for(let i=0;i+1<poly.length;i++){
 const p=poly[i],t=unit(sub(poly[i+1],p)),d0=len(sub(poly[i+1],p));
 const shape=new R.Ball(.047),q={x:0,y:0,z:0,w:1};
 let occupied=false;
 for(const f of [.1,.35,.65,.9]){
 world.intersectionsWithShape(vec(add(p,mul(t,d0*f))),q,shape,()=>{occupied=true;return true;});
 }
 apertureChecks.push(!occupied);
}
assert(apertureChecks.every(Boolean),"joined sleeve fails its real bore clearance");
const obstruct=poly[Math.floor(poly.length/2)];
world.createCollider(R.ColliderDesc.ball(.094).setTranslation(...obstruct));world.step();
let blocked=false;
world.intersectionsWithShape(vec(obstruct),{x:0,y:0,z:0,w:1},new R.Ball(.047),()=>{blocked=true;return true;});
assert(blocked);
const deck=a.parts.find(x=>x.id.endsWith("founded-invert")), mouth=poly.at(-1), n=unit(sub(poly.at(-1),poly.at(-2)));
const ground=world.createCollider(R.ColliderDesc.trimesh(Float32Array.from(deck.vertices.flat()),Uint32Array.from(deck.indices)));
world.step();
const centerLine=deck.vertices[0].map((x,i)=>.5*(x+deck.vertices[1][i]));
assert(Math.hypot(centerLine[0]-mouth[0],centerLine[2]-mouth[2])<.001);
const dx=deck.vertices[4][0]-deck.vertices[0][0],dz=deck.vertices[4][2]-deck.vertices[0][2],span=Math.hypot(dx,dz);
const rayFrom=[mouth[0]+dx/span*.07,mouth[1]+.14,mouth[2]+dz/span*.07];
const floor=world.castRay(new R.Ray(vec(rayFrom),{x:0,y:-1,z:0}),.55,true,undefined,undefined,undefined,undefined,c=>c.handle===ground.handle);
assert(floor&&n[1]<0,"outlet jet does not point down onto the actual apron bed");
const verticalUnderLipM=mouth[1]-.14-(rayFrom[1]-floor.timeOfImpact);
assert(verticalUnderLipM>.017&&verticalUnderLipM<.10);
world.free();
const dt=.025, seconds=105;
function hydraulic(blockage){
 const head=d.center.map(q=>({grade:q.grade,length:q.runM,capacity:Math.max(.13,Math.min(1,Math.sqrt(q.grade/.075)))*.017,pondMax:.035+q.runM*.003}));
 const v=head.map(()=>0),res={inM3:0,outM3:0,spillM3:0,maxNearInterceptionM3:0,firstOutletS:null,peakOutletM3ps:0};
 for(let t=0;t<Math.round(seconds/dt);t++){
  const now=t*dt,input=(now>=3&&now<48)?(.008+.003*Math.sin(now*.13)**2)*dt:0;
  res.inM3+=input;v[0]+=input;
  const pass=head.map((h,i)=>Math.min(v[i],Math.max(0,Math.min(h.capacity,(v[i]-(v[i+1]??0)*.62)*.55))*dt)*((blockage&&i===2)?0:1));
  for(let i=0;i<v.length;i++){v[i]-=pass[i];if(i+1<v.length)v[i+1]+=pass[i];else{
    res.outM3+=pass[i];res.peakOutletM3ps=Math.max(res.peakOutletM3ps,pass[i]/dt);if(res.firstOutletS===null&&res.outM3>.0004)res.firstOutletS=now;
  }}
  // A reversible catchment overflow records water that cannot remain in
  // the interception pool: it is not sent into the old S4 system.
  for(let i=0;i<v.length;i++)if(v[i]>head[i].pondMax){res.spillM3+=v[i]-head[i].pondMax;v[i]=head[i].pondMax;}
  res.maxNearInterceptionM3=Math.max(res.maxNearInterceptionM3,v[2]);
 }
 const heldM3=v.reduce((s,x)=>s+x,0),balanceM3=res.inM3-res.outM3-res.spillM3-heldM3;
 assert(Math.abs(balanceM3)<1e-10);
 return {...res,heldM3,balanceM3};
}
const clear=hydraulic(false),clog=hydraulic(true);
assert(clear.outM3>.1&&clog.outM3<1e-10&&clog.spillM3>clear.spillM3+.06);
console.log(JSON.stringify({schema:"windstars.m02.return.gravity-joined-dry-model.v1",sources:{drain:sha(read(drainFile)),apron:sha(read(apronFile))},conduit:{id:"m02.return.gravity.sleeve-joined",revision:1,vertices:verts,indices:idx,role:"replace isolated six sleeves only; do not duplicate",outlet:poly.at(-1),apronEntry:a.parts[0].vertices[0],radialWallThicknessM:outer-inner,apertureProbeCount:4*apertureChecks.length,nativeBlockage:blocked,edgeManifold:topology.size,segmentSeams:0,apronPhysicalReceive:{verticalUnderLipM,inboundFallDirectionalY:n[1]}},numerical:{dt,seconds,openSleeve:clear,cloggedAtSegment:2,cloggedSleeve:clog},limits:"No production hydration, rainfall, pipe seals under pressure, physical capture, or actual outlet flow run. Numeric conservative local water accounting only; do not modify S4 or open railway."}));
