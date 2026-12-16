import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
import {Vector3 as V,Quaternion} from 'three';
import assert from 'node:assert/strict';
const bytes=read(process.argv[2]),J=JSON.parse(bytes),digest=b=>createHash('sha256').update(b).digest('hex'),sec=J.sections.find(s=>s.id==='jade-bank-pine-gap'),parts=sec.partGroups.flat(),id=(i,side)=>`m02.return.jade-bank-pine-gap.steel.${i}.${side}`;
const source=side=>[10,11].map(i=>parts.find(p=>p.id===id(i,side)));
const patches=[];for(const side of [-.53,.53]){
 const [a,b]=source(side),v=(p,i)=>p.positions.slice(i*3,i*3+3), avg=(p,i,j)=>new V(...v(p,i)).lerp(new V(...v(p,j)),.5);
 for(let i=0;i<4;i++)assert.deepEqual(v(a,i+4),v(b,i));
 const X=avg(a,2,3),C=avg(a,6,7),Z=avg(b,6,7);
 const grade=(Z.y-X.y)/Math.hypot(Z.x-X.x,Z.z-X.z);
 const U=Z.clone().sub(X).setY(0).normalize();
 const y=p=>X.y+grade*(new V(...p).sub(X).dot(U));
 const nominal=y(C.toArray()),delta=nominal-C.y;
 for(const [p,end] of [[a,[6,7]],[b,[2,3]]]){
   const positions=[...p.positions];for(const i of end)positions[i*3+1]=nominal;
   patches.push({...p,positions,movedY:delta});
 }
}
const app=await createServer({configFile:false,logLevel:'error',appType:'custom',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
const {compileFixedRailLane}=await app.ssrLoadModule('/src/cartography/rail-line.ts');
const {railFrame}=await app.ssrLoadModule('/src/cartography/rail-volume.ts');
const R=(await import('../node_modules/@dimforge/rapier3d-compat/rapier.es.js')).default;await R.init();
const lane=compileFixedRailLane('main',J.sections.slice(0,4).flatMap(s=>s.edges),.16,6,0);
const q0=19.225647358645045;
const rotor=new Quaternion().setFromAxisAngle(new V(1,0,0),Math.PI/2),down={x:0,y:-1,z:0},wheel=new R.Cylinder(.0655,.16);
const output=[];
for(const mode of ['stock','transition','transition-missing-11','transition-displaced-11']){
 const W=new R.World({x:0,y:-9.81,z:0}),own=new Map();
 const side=.53,sourceParts=source(side);
 for(let i=0;i<2;i++){
  if(mode==='transition-missing-11'&&i===1)continue;
  const p=mode==='stock'?sourceParts[i]:patches.find(x=>x.id===sourceParts[i].id),f=Float32Array.from(p.positions),c=[0,0,0];for(let j=0;j<f.length;j++)c[j%3]+=f[j]/(f.length/3);
  c.splice(0,3,192,16,192); // Match the pinned negative diagnostic frame for both revisions.
  const loc=f.map((x,j)=>x-c[j%3]);if(mode==='transition-displaced-11'&&i===1)c[1]+=.035;
  own.set(W.createCollider(R.ColliderDesc.trimesh(loc,Uint32Array.from(p.indices),R.TriMeshFlags.FIX_INTERNAL_EDGES).setTranslation(...c)).handle,p.id);
 }
 W.updateSceneQueries();
 let failed=0,fallback=0,missing=0,worstY=[1,1],witness=null,raw=0;
 for(let i=-500;i<=500;i++){
  const m=q0+i*1e-7,F=railFrame(lane.at(m)),reading=F.p.clone().addScaledVector(F.right,side),centre=reading.clone().addScaledVector(F.u,.54),q=F.q.clone().multiply(rotor);
  const a=W.castRayAndGetNormal(new R.Ray({x:reading.x,y:reading.y+.38,z:reading.z},down),.29,true);
  if(a&&a.normal.y>=.92&&Math.abs(a.timeOfImpact-.174)<=.024){raw++;continue;}
  missing++;const hits=sourceParts.map(p=>W.castShape(centre,q,down,wheel,0,.29,true,undefined,undefined,undefined,undefined,c=>own.get(c.handle)===p.id));
  hits.forEach((h,i)=>worstY[i]=Math.min(worstY[i],h?.normal1.y??0));
  if(hits.every(h=>h&&h.normal1.y>=.92&&Math.abs(h.time_of_impact-.174)<=.024))fallback++;
  else {failed++;witness??={m,reading:reading.toArray(),hits:hits.map(h=>h?{normal:h.normal1,toi:h.time_of_impact}:null)};}
 }
 output.push({mode,raw,missing,fallback,failed,worstY,witness});
}
console.log(JSON.stringify({schema:'windstars.forge.pine-local-steel-transition.v1',source:digest(bytes),patches,output,plantAndGroundChanged:false,web:'NOT RUN'},null,2));
}finally{await app.close();}
