/** No game imports or integration; use stock capsule dimensions on exact source triangles in isolation. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import R from '@dimforge/rapier3d-compat/rapier.es.js';

const [src,out]=process.argv.slice(2);
const bytes=readFileSync(src), SHA=b=>createHash('sha256').update(b).digest('hex');
const meshes=JSON.parse(bytes);
await R.init();
const radius=.3, halfHeight=.56, offset=.012;
const shape=new R.Capsule(halfHeight,radius);
const rot={x:0,y:0,z:0,w:1};
const r=(x)=>Math.round(x*1e5)/1e5;
const items=[];
for (const m of meshes) {
 assert(m.indices.length%3===0 && m.lo.length===3 && m.hi.length===3);
 const w=new R.World({x:0,y:-9.81,z:0});
 w.createCollider(R.ColliderDesc.trimesh(Float32Array.from(m.vertices),Uint32Array.from(m.indices),R.TriMeshFlags.FIX_INTERNAL_EDGES));
 w.step();
 const mid=m.lo.map((v,i)=>(v+m.hi[i])/2);
 const contact=(x,y,z,s=shape)=>!!w.intersectionWithShape({x,y,z},rot,s);
 const base={id:m.id,sourceSha256:m.sourceSha256,role:m.role,
   sourceSize:m.lo.map((v,i)=>r(m.hi[i]-v)),structuralApproved:false};
 if(m.role==='arch'){
   const openings=[];
   for(const axis of [0,2]){
     const hits=[], footHits=[];
     for(let k=0;k<=40;k++){
       const xyz=[...mid];
       xyz[axis]=m.lo[axis]-.5+k/40*(m.hi[axis]-m.lo[axis]+1);
       hits.push(contact(xyz[0],m.lo[1]+halfHeight+radius+offset,xyz[2]));
       footHits.push(contact(xyz[0],m.lo[1]+.15,xyz[2],new R.Ball(.12)));
     }
     openings.push({axis:axis===0?'x':'z',capsuleBlockedSamples:hits.filter(Boolean).length,footProbeBlockedSamples:footHits.filter(Boolean).length,
        samples:40+1,centerCapsuleBlocked:hits[20],centerFootProbeBlocked:footHits[20]});
   }
   base.sourceApproachProbes=openings;
 } else if(m.role==='stairs'){
   base.sourceBoundsCanContainCapsuleWidth=base.sourceSize[0]>=2*(radius+offset);
   base.about='width is measured on the whole source mesh, not a walkable tread determination';
 } else {
   const v=[];
   for(let k=0;k<=20;k++){
     const z=m.lo[2]+(m.hi[2]-m.lo[2])*(k+.5)/21;
     const ref=new R.Ray({x:mid[0],y:m.hi[1]+1,z},{x:0,y:-1,z:0});
     const hit=w.castRay(ref,(m.hi[1]-m.lo[1])+2,true);
     if(hit) v.push(r(m.hi[1]+1-hit.timeOfImpact));
   }
   assert(v.every(Number.isFinite));
   base.deckInteriorCenterSurface={sampleCount:21,hitCount:v.length,uniqueHits:[...new Set(v)],headroom:null};
   base.about='centerline support only; not the exposed edge, deck joint, rail, load, ground support or a traversal test';
 }
 items.push(base);
 w.free();
}
writeFileSync(out,JSON.stringify({schema:'windstars.e10b.p2-castle-rapier-source.1',probePath:'isolated exact source triangle meshes',
 inputSha256:SHA(bytes),capsule:{radius,halfHeight,offset},gameplayTest:false,assets:items},null,2)+'\n');
