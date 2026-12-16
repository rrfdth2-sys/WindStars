/** Read-only native clearance study using every actual legacy loft COL box.
 * Offset values are a comparative design probe, never a new rail route. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {createServer} from 'vite';
const [web,out]=process.argv.slice(2);assert(web&&out,'exact production payload and output path required');
const sha=b=>createHash('sha256').update(b).digest('hex');
const fixture='studio/examples/m02/jade-s43-return-cw-ring-span-rev2.candidate.json';
const estate='checks/v01-f/e/layout.json',asset='v01f/b/ws_v01b_cottage_loft_s101_col.glb';
const b=readFileSync(join(web,asset)),d=readFileSync(fixture),layout=JSON.parse(readFileSync(estate)).plots.find(p=>p.id==='cw-loft');
const prior=JSON.parse(readFileSync('checks/u01/g-s43-cw-ring-rev2-protected-loft.json'));
assert.equal(sha(b),prior.sha256);
assert.equal(sha(d),'638c4bfc9af606959e8a0ebf47825432d480578d98e7897661ff18543780b2ee');
const es=join(dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const mesh=JSON.parse(d).geometry;
const v=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},resolve:{alias:{'@dimforge/rapier3d-compat':es}},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const T=await import('three'),R=(await v.ssrLoadModule(es)).default;await R.init();
 const V=T.Vector3,Q=T.Quaternion,M=T.Matrix4,up=new V(0,1,0);
 const {railFrame}=await v.ssrLoadModule('/src/cartography/rail-volume.ts');
 const {compileFixedRailLane}=await v.ssrLoadModule('/src/cartography/rail-line.ts');
 const lane=compileFixedRailLane('main',mesh.edges,.16,6,0),world=new R.World({x:0,y:-9.8,z:0});
 const jn=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+jn)),bin=28+jn;
 const prim=g.meshes[0].primitives[0],a=g.accessors[prim.attributes.POSITION],i=g.accessors[prim.indices];
 assert(i.count===37*36&&a.componentType===5126&&[5123,5125].includes(i.componentType)&&(!g.bufferViews[a.bufferView].byteStride||g.bufferViews[a.bufferView].byteStride===12));
 const start=r=>bin+(r.byteOffset||0)+(g.bufferViews[r.bufferView].byteOffset||0);
 const U=n=>i.componentType===5125?b.readUInt32LE(start(i)+n*4):b.readUInt16LE(start(i)+n*2),
       vertex=j=>new V(...Array.from({length:3},(_,k)=>b.readFloatLE(start(a)+U(j)*12+k*4)));
 const yaw=layout.yaw*Math.PI/180,base=new Q().setFromAxisAngle(up,yaw),origin=new V(layout.x,layout.anchorY,layout.z);
 const names=new Map(),boxes=[];
 for(let n=0;n<i.count;n+=36){
   const a=vertex(n),X=vertex(n+1).sub(a),Y=vertex(n+5).sub(a),Z=a.clone().sub(vertex(n+7));
   const lengths=[X.length(),Y.length(),Z.length()],center=a.clone().addScaledVector(X,.5).addScaledVector(Y,.5).addScaledVector(Z,-.5).applyQuaternion(base).add(origin);
   const orientation=base.clone().multiply(new Q().setFromRotationMatrix(new M().makeBasis(X.normalize(),Y.normalize(),Z.normalize())));
   const box=world.createCollider(R.ColliderDesc.cuboid(...lengths.map(k=>k*.5)).setTranslation(...center.toArray()).setRotation(orientation));
   names.set(box.handle,n/36);boxes.push({index:n/36,center:center.toArray(),lengths,rotation:orientation.toArray()});
 }
 world.updateSceneQueries();
 assert(new V(...boxes[36].center).distanceTo(new V(...prior.measuredWorld))<.000030);
 const lower=.352,upper=2.54,shape=new R.Cuboid(1.22,(upper-lower)/2,.66);
 const fixed=(s,lateral,vertical)=>{
   const f=railFrame(lane.at(T.MathUtils.clamp(s,0,lane.lengthM)));
   if(s>lane.lengthM)f.p.addScaledVector(f.f,s-lane.lengthM); // tangent extrapolation for separation only; no construction or physical route.
   f.p.addScaledVector(f.right,-lateral).addScaledVector(up,vertical);
   return f;
 };
 const embed=f=>f.p.clone().addScaledVector(f.u,(lower+upper)/2),drive=(lo,hi,lateral,vertical,yawAdjustDeg)=>{
   const record=[],unit=.045,n=Math.ceil((hi-lo)/unit);
   for(const direction of [1,-1])for(let k=0;k<n;k++){
     const s=lo+(direction===1?k:n-k)*(hi-lo)/n,t=s+direction*(hi-lo)/n;
     const f=fixed(s,lateral,vertical),r=fixed(t,lateral,vertical),p=embed(f),to=embed(r);
     const rotation=new Q().setFromAxisAngle(up,yawAdjustDeg*Math.PI/180).multiply(f.q);
     const rotEnd=new Q().setFromAxisAngle(up,yawAdjustDeg*Math.PI/180).multiply(r.q);
     const shield=world.castShape(p,rotation,to.clone().sub(p),shape,.022,1,true),endpoint=shield?.collider??world.intersectionWithShape(to,rotEnd,shape);
     if(endpoint)record.push({s,t,direction,part:names.get(endpoint.handle),toi:shield?.time_of_impact??null});
   }
   return {lateral,vertical,yawAdjustDeg,total:record.length,parts:[...new Set(record.map(x=>x.part))],byDir:[...[-1,1].map(sign=>{
     const r=record.filter(x=>x.direction===sign);return {sign,n:r.length,earliestM:r.length?Math.min(...r.map(x=>x.s)):null,latestM:r.length?Math.max(...r.map(x=>x.s)):null};
   })]};
 };
 const lo=3,hi=lane.lengthM+2;
 const real=drive(lo,lane.lengthM,0,0,0);
 assert(real.total>0&&real.parts.includes(36),"actual preserved roof collision should reproduce");
 const lateral=[0,.15,.30,.45,.60,.75,.90,1.05,1.20,1.50,1.80,2.10,2.40].map(x=>drive(lo,hi,x,0,0));
 const angles=[-16,-12,-8,-4,0,4,8,12,16].map(q=>drive(lo,hi,0,0,q));
 const report={result:"HOLD east rail; preserved original 37-box loft envelope measured, no roof or rail changes",asset:sha(b),geometry:sha(d),box36:boxes[36],allHouseParts:boxes.length,
   routeM:lane.lengthM,diagnosticPart36:real,loadedEnvelope:{halfLengthM:1.22,halfWidthM:.66,bottomAboveRailM:lower,topAboveRailM:upper},
   existingNearStopLocalM:prior.s-203.5077016863459-48.99131142018804,lateralAwayPositive:lateral,yawProbe:angles,
   minimumNoContactOnGridM:lateral.find(x=>x.total===0)?.lateral??null,notes:"Positive lateral is away from house (local f×up negated); sampled translations and yaw are hypothetical only. Last 2m tangent in design comparison is a probe, not built or licensed. Full site, old paths, foundations, pantograph/roof angles, other scenery and active gameplay have not been changed or accepted.",routeAdmitted:false,android:"NOT RUN"};
 writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({real,minimumNoContactOnGridM:report.minimumNoContactOnGridM,yaw:angles.map(x=>[x.yawAdjustDeg,x.total])}));
 world.free();
}finally{await v.close();}
