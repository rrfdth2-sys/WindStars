import assert from "node:assert/strict";
export const add=(p,q)=>p.map((x,i)=>x+q[i]),sub=(p,q)=>p.map((x,i)=>x-q[i]),mul=(p,f)=>p.map(x=>x*f),len=p=>Math.hypot(...p),unit=p=>mul(p,1/len(p));
const cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],dot=(p,q)=>p.reduce((s,x,i)=>s+x*q[i],0);
// Same tangent-cut, closed-ring liner as the central drainage fixture. A
// versioned parametric wrapper admits several physically independent outfalls.
export function runoffLiner(id,pts,inner=.105,outer=.14){
 const poly=[];
 for(let i=0;i<pts.length;i++){
  if(i===0||i===pts.length-1){poly.push(pts[i]);continue;}
  const p=pts[i],pre=unit(sub(p,pts[i-1])),post=unit(sub(pts[i+1],p));
  const dt=Math.min(.48,Math.min(len(sub(p,pts[i-1])),len(sub(pts[i+1],p)))*.34);
  assert(dt>.18,"elbow needs spacing for tube");
  const left=add(p,mul(pre,-dt)),right=add(p,mul(post,dt));
  for(let j=0;j<=12;j++){
   const f=j/12,u=1-f;poly.push(add(add(mul(left,u*u),mul(p,2*u*f)),mul(right,f*f)));
  }
 }
 for(let i=1;i<poly.length;i++)assert(poly[i][1]<poly[i-1][1],"no grade reversal through clay sleeve");
 const verts=[],idx=[],segments=16;
 let lastN=null;
 for(let j=0;j<poly.length;j++){
  const p=poly[j],t=unit(sub(poly[Math.min(j+1,poly.length-1)],poly[Math.max(j-1,0)])),
    ref=Math.abs(t[1])>.91?[1,0,0]:[0,1,0],n=lastN?unit(sub(lastN,mul(t,dot(lastN,t)))):unit(cross(t,ref)),v=cross(n,t);
  lastN=n;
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
  const k=p<q?p+":"+q:q+":"+p,v=topology.get(k)??[0,0];v[0]++;v[1]+=p<q?1:-1;topology.set(k,v);
 }
 assert([...topology.values()].every(([n,d])=>n===2&&d===0),"joined sleeve must be closed-manifold");
 return {id,role:"continuous-gravity-sleeve",vertices:verts,indices:idx,poly,wallM:outer-inner,apertureM:2*inner,closedManifoldEdges:topology.size};
}
// Local finite-volume accounting, not S4. An explicitly sized terminal
// catchment takes every drop until capacity; assume no soil infiltration.
export function runoffPulse({intensityMMH,areaM2,runoffCoefficient,apronCapacityM3,sections,closedSection=null,seconds=180,stormSeconds=70}){
 const inputRate=intensityMMH/1000/3600*areaM2*runoffCoefficient;
 const dt=.025,v=sections.map(()=>0),proof={rainM3:0,deliveredM3:0,slabSpillM3:0,apronSpillM3:0,apronHeldM3:0,peakInletLps:1000*inputRate,peakOutletLps:0,firstDeliveryS:null};
 for(let t=0;t<Math.round(seconds/dt);t++){
  const now=t*dt,incoming=now>=4&&now<stormSeconds+4?inputRate*dt:0;proof.rainM3+=incoming;v[0]+=incoming;
  const pass=sections.map((h,i)=>i===closedSection?0:Math.min(v[i],Math.max(0,Math.min(h.capacityM3ps,(v[i]-(v[i+1]??0)*.62)*.55))*dt));
  for(let i=0;i<v.length;i++){v[i]-=pass[i];if(i+1<v.length)v[i+1]+=pass[i];else{
   proof.deliveredM3+=pass[i];proof.apronHeldM3+=pass[i];proof.peakOutletLps=Math.max(proof.peakOutletLps,1000*pass[i]/dt);
   if(proof.deliveredM3>.0004&&proof.firstDeliveryS===null)proof.firstDeliveryS=now;
  }}
  for(let i=0;i<v.length;i++)if(v[i]>sections[i].poolM3){proof.slabSpillM3+=v[i]-sections[i].poolM3;v[i]=sections[i].poolM3;}
  if(proof.apronHeldM3>apronCapacityM3){proof.apronSpillM3+=proof.apronHeldM3-apronCapacityM3;proof.apronHeldM3=apronCapacityM3;}
 }
 proof.heldUpstreamM3=v.reduce((s,x)=>s+x,0);
 proof.balanceM3=proof.rainM3-proof.apronHeldM3-proof.heldUpstreamM3-proof.slabSpillM3-proof.apronSpillM3;
 assert(Math.abs(proof.balanceM3)<1e-10);
 return proof;
}
