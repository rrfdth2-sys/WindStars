import {createHash} from "node:crypto";
const fail=r=>{throw Error("M01_RESTITCH_"+r);};
const mm=x=>Number.isSafeInteger(x)&&Math.abs(x)<=50000;
const point=(v)=>Array.isArray(v)&&v.length===3&&v.every(mm);
const exact=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const allowed={generator:"caverns/longitudinal-shell",part:"trim-side",depthMm:[74000,79000],localXSign:1};
const measures=o=>o&&[o.u0,o.u1,o.v0,o.v1].every(mm)&&o.u1>o.u0&&o.v1>o.v0;
const vec=([x,y,z])=>[x,y,z];
const pair=(p,q)=>[p.join(","),q.join(",")];
function cyclicKey(t){const a=t.map(p=>p.join(","));return [a.join("|"),[a[1],a[2],a[0]].join("|"),[a[2],a[0],a[1]].join("|")].sort()[0];}
const quad=(a,b,c,d)=>[[a,b,c],[a,c,d]];
const ring=(r,split,d=0)=>[[r.u0,r.v0,d],[r.u1,r.v0,d],[r.u1,split,d],[r.u1,r.v1,d],[r.u0,r.v1,d],[r.u0,split,d]];
const sumArea2=ts=>ts.reduce((s,[[a,b],[c,d],[e,f]])=>s+(c-a)*(f-b)-(d-b)*(e-a),0);
function rawRecordsDigest(records){
 const h=createHash("sha256");
 for(const {id,role,triangle} of records){
  h.update(JSON.stringify([id,role]));h.update("\0");
  const buffer=Buffer.allocUnsafe(72);let at=0;
  for(const p of triangle)for(const v of p){buffer.writeDoubleBE(v,at);at+=8;}
  h.update(buffer);
 }
 return h.digest("hex");
}
function verifyEdges(tris,open){
 const seen=new Map();
 for(const t of tris)for(let i=0;i<3;i++){
  const [a,b]=pair(t[i],t[(i+1)%3]);if(a===b)fail("COLLAPSED_EDGE");
  const [p,q]=[a,b].sort(), k=p+";"+q, prev=seen.get(k)??[0,0];
  prev[0]++;prev[1]+=a===p?1:-1;seen.set(k,prev);
 }
 const allowedEdges=new Set();
 for(const r of open)for(let i=0;i<r.length;i++)allowedEdges.add(pair(r[i],r[(i+1)%r.length]).sort().join(";"));
 for(const [k,[n,w]] of seen){
  if(allowedEdges.has(k)){if(n!==1||Math.abs(w)!==1)fail("RIM_EDGE");allowedEdges.delete(k);}
  else if(n!==2||w!==0)fail("NONMANIFOLD");
 }
 if(allowedEdges.size)fail("MISSING_RIM");
 return {edges:seen.size,boundaryEdges:open.reduce((s,r)=>s+r.length,0),allInternalPaired:true};
}
/** Pure exact chart math: reconstruct only a detached, explicitly owned two-tier
 * rectangle. Never accepts touching the frame. No shared mesh writer/runtime. */
export function restitchDetachedTrim(p){
 const s=p?.owner;
 if(p?.schema!=="windstars.lab.m01-detached-trim.1"||p.mode!=="read-only-math"||
    !s||s.generator!==allowed.generator||s.part!==allowed.part||!Array.isArray(s.depthMm)||
    !exact(s.depthMm,allowed.depthMm)||s.localXSign!==allowed.localXSign)fail("OWNER");
 const outer=p.outer, aperture=p.aperture, split=p.oldSplitMm, depth=p.sleeveDepthMm;
 if(!measures(outer)||!measures(aperture)||!mm(split)||!Number.isSafeInteger(depth)||depth<=0||depth>1000)fail("MEASURES");
 // Can't drop or split the original floor or creek edge. Host never gave this
 // tool permission to touch those indexed faces or the old apron threshold.
 if(aperture.u0<=outer.u0||aperture.u1>=outer.u1||aperture.v0<=outer.v0||aperture.v1>=outer.v1)fail("SHARED_FRAME_TOUCH");
 if(!(aperture.v0<split&&split<aperture.v1))fail("DOES_NOT_SPAN_BOTH_TIERS");
 const records=p.sourceFaces;
 if(!Array.isArray(records)||records.length<4||records.length>50000||
    !records.every(r=>typeof r?.id==="string"&&r.id.length>0&&typeof r.role==="string"&&
      Array.isArray(r.triangle)&&r.triangle.length===3&&r.triangle.every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)))||
    new Set(records.map(r=>r.id)).size!==records.length)fail("SOURCE_FACES");
 const lower=records.filter(x=>x.role==="owned-lower"),upper=records.filter(x=>x.role==="owned-upper"),
  keep=records.filter(x=>x.role!=="owned-lower"&&x.role!=="owned-upper");
 if(lower.length!==2||upper.length!==2||![...lower,...upper].every(r=>r.triangle.every(point)))fail("TIER_SOURCE_REQUIRED");
 const [a,b,c,d,e,f]=ring(outer,split);
 const exactTier=(expected,found)=>exact(expected.map(cyclicKey).sort(),found.map(x=>cyclicKey(x.triangle)).sort());
 if(!exactTier(quad(a,b,c,f),lower)||!exactTier(quad(f,c,d,e),upper))fail("TIER_NOT_EXACT_PLANAR_SOURCE");
 const o=ring(outer,split), inner=ring(aperture,split), end=ring(aperture,split,depth);
 const restitch=[],sleeve=[];
 for(let i=0;i<o.length;i++){
  const j=(i+1)%o.length;
  restitch.push(...quad(o[i],o[j],inner[j],inner[i]));
  sleeve.push(...quad(inner[i],inner[j],end[j],end[i]));
 }
 const area2=sumArea2(restitch), expected=2*((outer.u1-outer.u0)*(outer.v1-outer.v0)-(aperture.u1-aperture.u0)*(aperture.v1-aperture.v0));
 if(area2!==expected||restitch.some(t=>sumArea2([t])<=0))fail("AREA_OR_WINDING");
 const adjacency=verifyEdges([...restitch,...sleeve],[o,end]);
 // Do not serialize the protected network. The candidate contains no delete
 // destination beyond exact owned face IDs; no runtime applies this result.
 const sourceProtectionDigest=rawRecordsDigest(keep);
 return {status:"DETACHED_MATH_ONLY",compileAllowed:false,actualWeld:"NOT RUN",separator6p5:"NOT RUN",
   removedFaceIds:[...lower,...upper].map(r=>r.id),protection:{untouchedCount:keep.length,digest:sourceProtectionDigest},
   outerBoundary:o.map(vec),apertureBoundary:inner.map(vec),candidateOuterMouth:end.map(vec),restitch,sleeve,
   adjacency,area2Mm2:area2};
}
export const measureUntouchedTrimRecords=rawRecordsDigest;
