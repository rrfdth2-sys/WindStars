// Closed physical component rig only. No map connection or service authority.
import {createRequire} from 'node:module';
import {dirname,join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=resolve(process.argv[2]),out=resolve(process.argv[3]),req=createRequire(join(root,'package.json'));
process.env.NODE_ENV='production';
const {createServer}=await import(pathToFileURL(join(dirname(req.resolve('vite/package.json')),'dist/node/index.js')).href);
const T=await import(pathToFileURL(join(dirname(req.resolve('three')),'three.module.js')).href);
const V=T.Vector3,es=join(dirname(req.resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const info=JSON.parse(read(join(root,'../result.json'))),flags=info.observed.effective;
const v=await createServer({root,envFile:false,configFile:false,mode:'production',logLevel:'error',cacheDir:resolve(root,'../survey-cache'),
 resolve:{alias:{'@dimforge/rapier3d-compat':es}},
 server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},
 define:{...Object.fromEntries(Object.entries(flags).map(([k,val])=>['import.meta.env.'+k,JSON.stringify(val)]))}});
let world;
try{
 const R=(await v.ssrLoadModule(es)).default;await R.init();assert.equal(R.version(),'0.17.3');
 const w=world=new R.World({x:0,y:-9.81,z:0}),scene=new T.Scene();
 const {installUndergroundChainOptIn}=await v.ssrLoadModule('/studio/forge/p0-playable-forge.ts');
 const {railFrame,railHeadTopM}=await v.ssrLoadModule('/src/cartography/rail-volume.ts');
 const chain=['west-trunk','northwest-arc'].map(n=>JSON.parse(read(join(root,'studio/examples/m02/bluedepth-'+n+'.candidate.json'))));
 const id='m02.forge.recovered.closed-survey';
 for(const b of chain)assert.equal(b.portAuthority,false);
 const r=installUndergroundChainOptIn(id,chain,{world},scene,true);
 const lane=r.line.routes.main,L=lane.lengthM,active=flags.VITE_WS_PRIVATE_P0_FORGE_128==='1';
 assert(Math.abs(L-1040.450733282509)<1e-7&&r.regions.length===10&&r.partCount===52211);
 assert.equal(r.owned.length,active?5069:7784);
 assert.equal(w.colliders.len(),r.owned.length);
 assert.equal(r.registry.byHandle.size,r.owned.length);
 const hash=createHash('sha256');let instances=0,batches=0;
 scene.updateMatrixWorld(true);
 scene.traverse(o=>{
  if(o.isInstancedMesh){
   assert(o.visible&&o.material.visible&&!o.material.transparent);
   hash.update(JSON.stringify([o.name,o.count,o.material.type,o.material.color.toArray(),o.matrixWorld.elements,o.castShadow,o.receiveShadow,o.frustumCulled]));
   hash.update(o.instanceMatrix.array);
   for(const a of [o.geometry.index,...Object.values(o.geometry.attributes)])hash.update(a.array);
   instances+=o.count;batches++;
  }
 });
 assert.equal(instances,52211);
 const visual=hash.digest('hex'),bounds=r.registry.byHandle;
 let pinHits=0,contained=0,faces=0,checks=0;
 for(const h of r.owned){
  const c=w.getCollider(h);assert(c.isValid()&&c.isEnabled()&&!c.isSensor()&&!c.parent());
  const b=bounds.get(h);
  if(r.meshBounds.has(h)){
   const vs=c.vertices();assert.equal(c.shapeType(),R.ShapeType.TriMesh);
   assert(vs.every((x,k)=>x>=b.min[k%3]&&x<=b.max[k%3]));
   faces+=c.indices().length/3;
  }else assert.equal(c.shapeType(),R.ShapeType.Cuboid);
  contained++;
 }
 for(const [i,h] of r.buffers.entries()){
  const c=w.getCollider(h),p=new V().copy(c.translation()),f=railFrame(lane.at(i?L:0)),dir=f.f.multiplyScalar(i?1:-1);
  const hit=w.castRay(new R.Ray(p.clone().addScaledVector(dir,-1),dir),2,true,undefined,undefined,undefined,undefined,q=>q.handle===h);
  assert(hit?.collider===c&&Math.abs(hit.timeOfImpact-.84)<.002);pinHits++;
 }
 assert.equal(pinHits,2);
 const blind=r.registry.plan([{from:[NaN,0,0],to:[0,0,0],radiusM:1}]);
 assert(blind.fallback&&blind.handles.length===r.owned.length);
 let rays=0,miss=0,badNormal=0,maxHeightError=0,sole=0,soleMiss=0,weakest=1;
 const rayDigest=createHash('sha256'),tops=c=>r.steel.has(c.handle);
 function check(s,feet){
  const f=railFrame(lane.at(s)),down=f.u.clone().negate(),y=.30;
  for(const side of [-1,1]){
   const p=f.p.clone().addScaledVector(f.u,y).addScaledVector(f.right,.53*side);
   const hit=w.castRayAndGetNormal(new R.Ray(p,down),.16,true,undefined,undefined,undefined,undefined,tops);rays++;
   if(!hit){miss++;continue}
   const err=Math.abs(y-hit.timeOfImpact-railHeadTopM);
   maxHeightError=Math.max(maxHeightError,err);
   const dot=Math.abs(f.u.dot(hit.normal));
   if(dot<.90)badNormal++;
   rayDigest.update(JSON.stringify([s,side,hit.timeOfImpact,dot]));
  }
  if(feet)for(const x of [-1.48,0,1.48]){
   const p=f.p.clone().addScaledVector(f.u,.45).addScaledVector(f.right,x);
   const hit=w.castRayAndGetNormal(new R.Ray(p,down),1.10,true);sole++;
   if(!hit||hit.timeOfImpact>1){soleMiss++;continue}
   weakest=Math.min(weakest,Math.abs(f.u.dot(hit.normal)));
  }
 }
 // Only sample the existing interior. Do not connect to or traverse either port.
 for(let i=0;i<=Math.floor((L-14)*40);i++)check(7+i/40,i%4===0);
 const ends=lane.edges,first=ends[0],last=ends.at(-1);
 const keep=e=>{const ds=e.lengthM/Math.ceil(e.lengthM/.37);return ds*Math.ceil(18/ds)};
 const cuts=[keep(first),first.lengthM,L-last.lengthM,L-keep(last)];
 for(const s of cuts)for(let i=-200;i<=200;i++)check(s+i*.001,true);
 for(let s=7;s<L-7;s+=1.5){
  const from=lane.at(s).position,to=lane.at(s+1.5).position;
  const planned=r.registry.plan([{from,to,radiusM:1.1}]);assert(!planned.fallback);
  const has=new Set(planned.handles);
  assert(r.buffers.every(h=>has.has(h)));
  for(const [h,b] of bounds){
   if(from.every((x,i)=>Math.max(x,to[i])+1.1>=b.min[i]&&Math.min(x,to[i])-1.1<=b.max[i])){
    assert(has.has(h));checks++;
   }
  }
 }
 const sampling={rays,miss,badNormal,maxHeightError,sole,soleMiss,weakest,digest:rayDigest.digest('hex')};
 assert(miss===0&&badNormal===0&&maxHeightError<.009&&soleMiss===0&&weakest>.88);console.log('survey',sampling);
 const walks=[];
 // Same controller, capsule, slope and snap values as Physics on 63.
 const rb=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
 const cap=w.createCollider(R.ColliderDesc.capsule(.56,.30),rb),ctrl=w.createCharacterController(.012);
 w.timestep=1/60;ctrl.enableSnapToGround(.31);ctrl.enableAutostep(.32,.22,false);
 ctrl.setMaxSlopeClimbAngle(.88);ctrl.setMinSlopeSlideAngle(.92);ctrl.setCharacterMass(49);ctrl.setApplyImpulsesToDynamicBodies(true);
 for(const side of [-1,1])for(const x of [1.48*side,0,.53*side]){
  const a=side<0?13:L-13,b=side<0?first.lengthM+4:L-last.lengthM-4;
  const pos=s=>{const f=railFrame(lane.at(s));return f.p.clone().addScaledVector(f.right,x)};
  const entry=pos(a),down=new V(0,-1,0);
  const hit=w.castRay(new R.Ray(entry.clone().add(new V(0,1,0)),down),2,true,undefined,undefined,cap);
  assert(hit);rb.setTranslation(entry.clone().add(new V(0,1-hit.timeOfImpact+.872,0)),true);w.step();
  const samples=Math.ceil(Math.abs(b-a)/.05);let air=0,blocked=0,dy=0,maxPaceLag=0,maxFall=0,vy=0,remaining=Infinity,walkSteps=0;
  for(let j=0;j<samples+180;j++){
   const cur=new V().copy(rb.translation()),goal=pos(a+(b-a)*Math.min(1,(j+1)/samples));
   const delta=goal.clone().sub(cur);delta.y=0;delta.clampLength(0,.051);delta.y=vy=Math.max(-.25,vy-.006);
   ctrl.computeColliderMovement(cap,delta);
   const q=ctrl.computedMovement();
   if(ctrl.computedGrounded())vy=0;else air++;
   if(Math.hypot(q.x,q.z)<.015)blocked++;
   rb.setNextKinematicTranslation(cur.add(q));w.step();
   const p=rb.translation();
   maxPaceLag=Math.max(maxPaceLag,Math.hypot(p.x-goal.x,p.z-goal.z));maxFall=Math.max(maxFall,goal.y+.86-p.y);
   dy=Math.max(dy,Math.abs(q.y));assert([p.x,p.y,p.z].every(Number.isFinite));
   remaining=Math.hypot(p.x-pos(b).x,p.z-pos(b).z);walkSteps++;
   if(remaining<.031)break;
  }
  assert(remaining<.031&&air===0&&blocked===0&&dy<.08);
  walks.push({side,x,samples,walkSteps,air,blocked,dy,maxPaceLag,maxFall,remaining});console.log('walk',walks.at(-1));
 }
 assert(r.buffers.every(h=>w.getCollider(h).isEnabled()&&!w.getCollider(h).isSensor()));
 const report={source:info.source,active,types:r.types,stats:r.stats,stock:r.owned.length,faces,batches,instances,visual,pinHits,contained,checks,cuts,sampling,walks};
 write(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
}finally{world?.free();await v.close()}
