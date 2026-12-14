/** Exact isolated bridge shape repetition at two possible seams. Not a placement contract. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import R from '@dimforge/rapier3d-compat/rapier.es.js';

const [infile,out]=process.argv.slice(2);
const evidence=readFileSync(infile);
const [m]=JSON.parse(evidence).filter(r=>r.id==='kenney:castle-kit:bridge-straight');
assert(m);
await R.init();
const capsule=new R.Capsule(.56,.3);
const rot={x:0,y:0,z:0,w:1};
const authoredFloorY=1.04;
const y=authoredFloorY+.56+.3+.012;
const r=x=>Math.round(x*1e5)/1e5;
const mid=m.lo.map((x,i)=>(x+m.hi[i])/2);
const tests=[];
for(const k of [0,2]) for(const gap of [0,.02]){
 const w=new R.World({x:0,y:-9.81,z:0});
 const unit=m.hi[k]-m.lo[k], offset=unit+gap;
 for(const n of [0,1]){
  const d=R.ColliderDesc.trimesh(new Float32Array(m.vertices),new Uint32Array(m.indices),R.TriMeshFlags.FIX_INTERNAL_EDGES);
  w.createCollider(d.setTranslation(k===0?n*offset:0,0,k===2?n*offset:0));
 }
 w.step();
 const across=k===0?2:0, start=mid[k], end=mid[k]+offset;
 const overlaps=(v,p,dy=0)=>{
  const z=[...mid];z[k]=v;z[across]=p;
  return !!w.intersectionWithShape({x:z[0],y:y+dy,z:z[2]},rot,capsule);
 };
 const travel=[];
 for(let i=0;i<=192;i++){
  const v=start+(end-start)*i/192;
  const x=k===0?v:mid[0], z=k===2?v:mid[2];
  const hits=[-.15,0,.15].map(d=>w.castRay(new R.Ray({x:x+(k===2?d:0),y:3,z:z+(k===0?d:0)},{x:0,y:-1,z:0}),5,true))
  .map(q=>q?r(3-q.timeOfImpact):null);
  travel.push({v:r(v),hits,blocked:overlaps(v,mid[across])});
 }
 // Symmetric lateral sample is not a promise of fall protection. It observes
 // actual stock capsule overlaps at authored deck elevation and deck midpoints.
 const span=[];
 for(let i=-50;i<=50;i++){
  const v=i*.01;
  span.push({lateral:r(v),blocked:overlaps(start,mid[across]+v)});
 }
 const adequate=span.filter(p=>!p.blocked && Math.abs(p.lateral)<=(m.hi[across]-m.lo[across])/2-.312);
 const contiguous=adequate.length?adequate[adequate.length-1].lateral-adequate[0].lateral:0;
 const seam=travel.filter(p=>Math.abs(p.v-(m.hi[k]+gap/2))<=.07);
 tests.push({axis:k===0?'x':'z',joinedGap:gap,characterLengthOffset:.012,sourceEnvelopeWidth:r(m.hi[across]-m.lo[across]),
  centerSamples:travel.length,centerBlocked:travel.filter(p=>p.blocked).length,firstBlocked:travel.find(p=>p.blocked)?.v??null,
  nearSeamSamples:seam.length,nearSeamCenterGaps:seam.filter(p=>p.hits[1]===null).length,
  nearSeamPossibleRailOrEdgeHeight:Math.max(...seam.flatMap(p=>p.hits.filter(h=>h!==null))),
  midTileLateralBoundsWithCapsuleAndMargin:adequate.length?[adequate[0].lateral,adequate[adequate.length-1].lateral]:null,
  midTileLateralLegalSamples:adequate.length,midTileLateralEnvelope:r(contiguous),
  consideredValidatedWalkable:false});
 w.free();
}
writeFileSync(out,JSON.stringify({schema:'windstars.e10b.p2-castle-bridge-joint.1',sourceTriangleExportSha256:createHash('sha256').update(evidence).digest('hex'),
 sourceGLBSha256:m.sourceSha256,placement:'isolated translated stock mesh; no ground piers, no intended authored joint fit',
 probe:'Rapier capsule overlap + three down-rays along 193 stock deck-center samples; not grounded gameplay or fall protection',
 axes:tests,formalApproval:false},null,2)+'\n');
