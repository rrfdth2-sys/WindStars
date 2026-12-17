import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {Vector3 as V,Quaternion} from 'three';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const [first,second,budget,repo]=process.argv.slice(2);
const J=p=>JSON.parse(read(p)),sha=p=>createHash('sha256').update(read(p)).digest('hex');
const [F,S,H]=[first,second,budget].map(J);
assert.deepEqual([sha(first),sha(second)],['24b14a635de4a07354af785095fff6468fb890f39eb06bfd3e9fda2b6daf83e2','9d34598543014968671038e8c47da28d36195b9d8a816e5a0fa6862e5035dfa8']);
const R=(await import(resolve(repo,'node_modules/@dimforge/rapier3d-compat/rapier.es.js'))).default;await R.init();
const v=x=>({x:x.x,y:x.y,z:x.z}), up=new V(0,1,0),lowD=F.ports[1].tangent, P=new V(...F.ports[0].xyz),Y=P.y,lowF=new V(...lowD),lowR=new V(-lowD[2],0,lowD[0]), yaw=new Quaternion().setFromAxisAngle(up,-Math.atan2(lowD[2],lowD[0]));
const passenger=2.56,cartLow=.352,beamDepth=.42,grade=.16,skin=.022,minY=Y+passenger+beamDepth+skin;
const e=H.mirrorOptions[2].e.map(([x,z])=>new V(x,0,z)), pts=Array.from({length:700},(_,i)=>{
 const t=i/699,u=1-t;
 return e[0].clone().multiplyScalar(u**3).addScaledVector(e[1],3*u*u*t).addScaledVector(e[2],3*u*t*t).addScaledVector(e[3],t**3);
});
let arc=0;const stems=pts.map((b,i)=>{if(i)arc+=b.distanceTo(pts[i-1]);let f=pts[Math.min(i+1,699)].clone().sub(pts[Math.max(i-1,0)]).normalize();
 let along=b.clone().sub(P.clone().setY(0)).dot(lowF), lateral=b.clone().sub(P.clone().setY(0)).dot(lowR),y=Y+grade*arc;
 return {b:b.clone().setY(y),y,right:new V(-f.z,0,f.x),arc,along,lateral,underside:y-beamDepth,gap:y-minY};});
const W=new R.World({x:0,y:0,z:0}), names=new Map();
for(const a of F.parts.concat(S.parts)){
 const c=W.createCollider(R.ColliderDesc.trimesh(Float32Array.from(a.positions),Uint32Array.from(a.indices),R.TriMeshFlags.FIX_INTERNAL_EDGES));names.set(c.handle,a.id);
}
// Put the top of hypothetical upper deck at the optimistic grade limit; an
// actual C1 train alignment starting level can only run lower here. Test the
// upper bottom structural section only, no invented piers.
for(let i=1;i<stems.length;i++){
 const A=stems[i-1],B=stems[i];
 const part=[A,B].flatMap(r=>[-1.26,1.26].flatMap(w=>[-beamDepth,-beamDepth+.13].map(y=>r.b.clone().addScaledVector(r.right,w).addScaledVector(up,y).toArray())));
 const ix=[0,3,1,0,2,3,4,5,7,4,7,6,0,1,5,0,5,4,1,3,7,1,7,5,2,6,7,2,7,3,0,4,6,0,6,2];
 const c=W.createCollider(R.ColliderDesc.trimesh(Float32Array.from(part.flat()),Uint32Array.from(ix),R.TriMeshFlags.FIX_INTERNAL_EDGES));names.set(c.handle,{section:i,arc:B.arc});
}
W.updateSceneQueries();
const body=new R.Cuboid(1.70,(passenger-cartLow)/2,1.145);
let tested=0;const collisions=[];for(let s=6;s<=18.2;s+=.025)for(const dir of [-1,1]){
 const p=P.clone().addScaledVector(lowF,s).addScaledVector(up,(passenger+cartLow)/2);
 const h=W.castShape(v(p),yaw,v(lowF.clone().multiplyScalar(.16*dir)),body,skin,1,true,undefined,undefined,undefined,undefined,c=>typeof names.get(c.handle)==='object');
 tested++;if(h)collisions.push({s,dir,...names.get(h.collider.handle)});
}
const rows=[6,8,10,12,14,16,18.2,19.4].map(x=>{let r=stems.find(a=>a.arc>=x);return{arc:r.arc,s:r.along,lateral:r.lateral,maxY:r.y,minimumLayerY:minY,gapToLayer:r.gap};});
assert(collisions.length>0);
const silver=H.upstream.filter(q=>q.to==='m02.silver-ridge.run.start'&&q.origin.id.endsWith('s19'))[0];
const S7=H.upstream[0].top[0],need=S7.worst.need;
const extra=(need-S7.worst.linearCap)/grade;
console.log(JSON.stringify({source:[sha(first),sha(second),sha(budget)],policy:{grade,lowDatumY:Y,railTopY:Y+.206,loadedEnvelopeFromDatum:passenger,beamDepth,skin,minimumUpperDatumY:minY,optimumRunM:(minY-Y)/grade},rows,tested,collisionCount:collisions.length,first:collisions[0],last:collisions.at(-1),silver:{extraNominalM:extra,stationAxisApproxOffset:19,terrainStartY:silver.origin.xyz[1],terrainYChangeComparedToS7:silver.origin.xyz[1]-H.upstream[0].origin.xyz[1],realignedLongestPicked:silver.top[0].total,oldRoadDeficitM:silver.top[0].worst.deficit,northRidgeMatePreserved:true,construction:false},existingPartsChanged:false,construction:false,operative:false},null,2));
