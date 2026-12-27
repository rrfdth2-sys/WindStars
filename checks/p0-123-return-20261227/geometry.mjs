// Isolated component rig. Never issues route grants or removes any stop.
// Args: root, pinned web, input directory, mode (A / B / off), private output file.
import {createRequire} from 'node:module';
import {dirname,join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import assert from 'node:assert/strict';
const [root,web,inputs]=process.argv.slice(2,5).map(x=>resolve(x));
const [mode,out]=process.argv.slice(5,7);
const req=createRequire(join(root,'package.json'));
const sha=x=>createHash('sha256').update(x).digest('hex');
process.env.NODE_ENV='production';
globalThis.location=new URL('https://appassets.androidplatform.net/index.html');
const {createServer}=await import(pathToFileURL(join(dirname(req.resolve('vite/package.json')),'dist/node/index.js')).href);
const T=await import(pathToFileURL(join(dirname(req.resolve('three')),'three.module.js')).href);
const V=T.Vector3,es=join(dirname(req.resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const disk=join(inputs,'field-habitat-v1/districts.json'),flora=join(inputs,'flora.json');
assert.equal(sha(read(disk)),'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4');
assert.equal(sha(read(flora)),'6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c');
const data=read(join(web,'v01f/return-closed.json'));
assert.equal(sha(data),'33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868');
const flags=JSON.parse(read(join(root,'../result.json'))).observed.effective;
if(mode==='off')delete flags.VITE_WS_PRIVATE_P0_RETURN_123;
assert.equal(flags.VITE_WS_PRIVATE_P0_RETURN_123,mode==='B'?'1':undefined);
const v=await createServer({root,envFile:false,configFile:false,mode:'production',logLevel:'error',cacheDir:resolve(dirname(out),'v'+mode),
 resolve:{alias:{'@dimforge/rapier3d-compat':es}},
 plugins:[{name:'pinned-63',enforce:'pre',resolveId(id,src){
  if(src?.endsWith('/cartography/active.ts'))return id==='./districts.json'?disk:id==='./surface-flora-compiled.json'?flora:null;
 }}],
 server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},
 define:{__WS_PRIVATE_CREEK__:'true',__WS_PRIVATE_FACADES__:'true',...Object.fromEntries(Object.entries(flags).map(([k,val])=>['import.meta.env.'+k,JSON.stringify(val)]))}});
const mod=k=>v.ssrLoadModule('/src/'+k+'.ts');
const report={mode,sha:sha(data)};
let phys;
try{
 const R=(await v.ssrLoadModule(es)).default;await R.init();
 const {height,mountUnifiedReturnOpenings}=await mod('land'),{Physics}=await mod('physics');
 const {prepareUnifiedReturn,mountUnifiedReturnClosed}=await mod('cartography/m02-return-unified-closed');
 const {mountReturnMeshes}=await mod('cartography/m02-return-shared-mesh');
 const {compileFixedRailLane}=await mod('cartography/rail-line'),{railFrame}=await mod('cartography/rail-volume');
 const {createRailCart}=await mod('cartography/rail-cart');
 const buf=data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength);
 await assert.rejects(prepareUnifiedReturn(buf.slice(0,-1),height),/wrong isolated/);
 const src=await prepareUnifiedReturn(buf,height);
 assert.equal(!!src.bands,mode==='B');
 mountUnifiedReturnOpenings(src.cuts.groups.map(q=>q.cells));
 phys=new Physics();
 const w=phys.world,scene=new T.Scene(),res=mountUnifiedReturnClosed(scene,w,src);
 assert(res.heldFixtures.length===22&&res.seams.length===29&&res.seams.every(q=>q.proved&&q.negativeWhenMissingMate));
 assert(!res.authorized&&!res.installed&&!res.realWorldDriver);
 const all=new Map(),h=createHash('sha256'),f=createHash('sha256'),steels=createHash('sha256');
 const raw=JSON.parse(data),orig=new Map(raw.sections.flatMap(s=>s.partGroups.flat().map(p=>[p.id,p])));
 let tri=0,proxy=0,newTri=0,oldTri=0,draw=0,visualTri=0,heads=0;
 const headRoles=new Set(['rail-head','run-head','running-head']);
 const bandIDs=new Set();
 w.forEachCollider(c=>{
   const id=res.name(c);if(!id)return;
   assert(!all.has(id)&&!c.parent()&&c.isEnabled()&&!c.isSensor()&&c.shapeType()===R.ShapeType.TriMesh);
   all.set(id,c);const n=c.indices().length/3;tri+=n;
   const result=[id,c.translation(),sha(Buffer.from(c.vertices().buffer)),sha(Buffer.from(c.indices().buffer))];
   f.update(JSON.stringify(result));
   if(id.startsWith('p0.return.band.')){proxy++;bandIDs.add(id);newTri+=n}
   else{assert(orig.has(id));oldTri+=n;if(headRoles.has(orig.get(id).role)){heads++;steels.update(JSON.stringify(result))}}
 });
 scene.updateMatrixWorld(true);
 scene.traverse(x=>{
  if(!x.isMesh)return;
  const g=x.geometry;
  assert(orig.has(x.name));
  draw++;visualTri+=g.index.count/3;
  h.update(JSON.stringify([x.name,x.material.type,x.material.color.getHex(),x.material.side,x.receiveShadow,x.castShadow,x.matrixWorld.elements]));
  for(const a of [g.index,g.getAttribute('position'),g.getAttribute('normal')])h.update(Buffer.from(a.array.buffer));
 });
 assert.equal(heads,1546);assert.equal(draw,6439);assert.equal(visualTri,79908);
 assert.equal(all.size,res.physicalObjects);
 assert.equal(all.size,mode==='B'?3102+proxy:6439);
 const caps=new Set(res.heldFixtures);
 for(const name of caps)assert(all.has(name));
 report.stock={source:orig.size,actual:all.size,tri,proxy,newTri,oldTri,draw,visualTri,heads,caps:caps.size,visual:h.digest('hex'),steel:steels.digest('hex'),physics:f.digest('hex'),seams:res.seams.length,steelChecks:res.seams.reduce((t,q)=>t+q.checks,0),cut:src.cuts.cells,grant:res.authorized};
 console.log('stock',report.stock);
 const lane=compileFixedRailLane('main',src.compiled.flatMap(s=>s.run.edges),.16,6,0);
 const frame=m=>railFrame(lane.at(m)),down=new V(0,-1,0);
 let cum=0;const spans=report.spans=src.compiled.map(s=>{
  const a=cum,b=a+compileFixedRailLane('main',s.run.edges,.16,6,0).lengthM;cum=b;
  return [s.owner,a,b,s.groups.flat().filter(p=>src.bands?.has(p.id)).length]
 });
 const names=new Set('jade-buffer-bore subgap-closure deep-hollow supported-fold dry-approach stone.311-span west-valley center-dry-outlet center-ridge-retained-prefix north-first-batch-0 north-first-batch-1 north-first-batch-2 north-first-batch-3 north-pine-0 north-pine-1 north-s68-100-real-gap north-fern-bridge north-high-bridge north-rev3-trestle'.split(' '));
 const samples=report.samples=[],shell=report.shell=[],bad=report.bad=[];
 const bottom=.44-.14/2-.018,shape=new R.Cuboid(1.70,(2.56-bottom)/2,1.145);
 const body=f=>new V(0,(2.56+bottom)/2,0).applyQuaternion(f.q).add(f.p);
 const nCheck=Math.ceil(lane.lengthM/.13);
 let wheel=0,maxM=0,expectedCaps=new Set(),unexpected=new Set();
 for(let j=0;j<=nCheck;j++){
   const m=lane.lengthM*j/nCheck,f=frame(m);
   const check=res.witnessReturningWheels(lane.lengthM-m);
   if(!check.ready)bad.push([m,check.owner??'wheel']);
   wheel+=check.samples;maxM=Math.max(maxM,check.maxM);
   const ids=[];
   w.intersectionsWithShape(body(f),f.q,shape,c=>{
     const id=res.name(c)??'other';ids.push(id);
     (caps.has(id)?expectedCaps:unexpected).add(id);return true;
   });
   if(ids.length)shell.push([j,ids.sort()]);
 }
 report.rail={points:nCheck+1,wheel,maxM,caps:expectedCaps.size,unexpected:[...unexpected],bad:bad.length};
 console.log('rail',report.rail);
 const floorRoles=new Set(['founded-bed','founded-railway-bed','through-deck','continuous-deck','rail-deck','continuous-founded-rail-bed','carriage-deck']);
 const floors=new Set();
 for(const [id,p] of orig)if(floorRoles.has(p.role)){
    const b=src.bands?.get(id);if(b!==null)floors.add(b?.id??id);
 }
 const floorOnly=c=>floors.has(res.name(c));
 const ray=(o,d,dist,filter)=>w.castRayAndGetNormal(new R.Ray(o,d),dist,true,undefined,undefined,undefined,undefined,filter);
 let holes=0,least=1;
 for(const [id,a,b] of spans)if(names.has(id)){
  const count=Math.ceil((b-a)/.075);
  for(let i=0;i<count;i++){
   const m=a+(b-a)*(i+.5)/count,f=frame(m);
   for(const x of [-.89,-.53,0,.53,.89]){
     const hit=ray(f.p.clone().addScaledVector(f.right,x).addScaledVector(down,-.46),down,1.35,floorOnly);
     if(!hit)holes++;
     else least=Math.min(least,hit.normal.y);
     samples.push(hit?[hit.timeOfImpact,hit.normal.y,res.name(hit.collider)]:null);
   }
  }
 }
 report.support={samples:samples.length,holes,least};
 console.log('support',report.support);
 if(mode==='B'){
  const selected=[...src.bands].filter(([,val])=>val);
  assert.equal(selected.length,bandIDs.size);
  const reach=new Map();let miss=0,requests=0,maxDeviation=0;
  for(const [id,b] of src.bands){
   if(b)reach.set('current',b.id);
   const band=reach.get('current'),p=orig.get(id).positions;
   // All four outside faces of every old prism, with their original width.
   const point=k=>new V(...p.slice(k*3,k*3+3));
   const center=Array.from({length:8},(_,i)=>point(i)).reduce((a,b)=>a.add(b),new V()).multiplyScalar(1/8);
   for(let k=0;k<4;k++){
     const next=(k+1)%4;
     const q=point(k).add(point(next)).add(point(k+4)).add(point(next+4)).multiplyScalar(.25);
     const unit=q.clone().sub(center).normalize();
     const start=q.clone().addScaledVector(unit,.08);
     const hit=ray(start,unit.negate(),.165,c=>res.name(c)===band);requests++;
     if(!hit)miss++;else maxDeviation=Math.max(maxDeviation,Math.abs(hit.timeOfImpact-.08));
   }
  }
  report.outer={requests,miss,maxDeviation};
  console.log('outer',report.outer);
 }
 write(out,JSON.stringify(report));
 if(mode!=='off'){
   const start=spans[7][1]+9;
   const travel=report.travel={start,reads:0,wheel:0,sw:0,overlap:0,steps:[],events:[]};
   const query=(a,b)=>{
    const delta=b-a,count=Math.ceil(Math.abs(delta)/.26);travel.reads++;
    let prev=frame(a);
    for(let j=1;j<=count;j++){
     const s=a+delta*j/count,q=res.witnessReturningWheels(lane.lengthM-s);
     travel.wheel+=q.samples;
     if(!q.ready)return {freeM:0,blockerId:'head'};
     const f=frame(s),p=body(prev),to=body(f);
     const hit=w.castShape(p,prev.q,to.clone().sub(p),shape,.022,1,true);travel.sw++;
     if(hit)return {freeM:Math.abs(delta)*(j-1+Math.max(0,Math.min(1,hit.time_of_impact)))/count,blockerId:res.name(hit.collider)??'fixture'};
     const overlap=w.intersectionWithShape(to,f.q,shape);travel.overlap++;
     if(overlap)return {freeM:Math.abs(delta)*(j-1)/count,blockerId:res.name(overlap)??'fixture'};
     prev=f;
    }
    return {freeM:Math.abs(delta),blockerId:null};
   };
   const cart=createRailCart({homeM:0,switchM:lane.lengthM,routes:{main:lane}},query,{fixedLane:'main',startM:start,localReverse:{minimum:()=>start-7,maxMps:2.55}});
   const action=(cmd,n)=>{
    assert(cart.input(cmd));for(let i=0;i<n;i++){
     cart.step(1/60);const a=cart.view();
     travel.steps.push([a.tick,a.s,a.v,a.direction,a.reason,a.blockedBy]);
     assert(!['QUERY_FAULT'].includes(a.reason));
    }
    const a=cart.view();travel.events.push([cmd,n,a.s,a.v,a.reason,a.blockedBy]);
   };
   action('power',197);action('brake',115);action('reverse',0);action('power',192);action('brake',112);
   action('reverse',0);action('power',75);const moving=cart.view();
   const ix=frame(moving.s+1.94),p=body(ix);
   const plug=w.createCollider(R.ColliderDesc.cuboid(.09,.28,.25).setTranslation(...p.toArray()).setRotation(ix.q));
   w.updateSceneQueries();action('power',105);const stop=cart.view();
   w.removeCollider(plug,true);w.updateSceneQueries();action('brake',5);
   travel.brake={at:moving.s,v:moving.v,stop:stop.s,speed:stop.v,reason:stop.reason,hit:stop.blockedBy};
   console.log('cart',travel.events);
   write(out,JSON.stringify(report));
   for(const group of src.cuts.groups){
     if(group.mesh.length)mountReturnMeshes(scene,w,group.mesh.map(m=>({...m,id:group.owner+'.'+m.id})),true);
   }
   const walks=report.walk=[];
   function walk(span,offset,side,speed,n){
    const m=spans[span][1]+offset,f=frame(m),o=f.p.clone().addScaledVector(f.right,side).addScaledVector(down,-.45);
    const hit=ray(o,down,1.2,floorOnly);assert(hit);
    const p=o.addScaledVector(down,hit.timeOfImpact);phys.warp(p);p.copy(phys.body.translation());p.y-=.86;
    const track={span,offset,side,speed,n,rows:[],hits:[],wall:0,air:0,progress:0,ground:0};
    walks.push(track);
    const before=p.clone(),seen=new Set();
    for(let j=0;j<n+8;j++){
     const s=m+speed*Math.max(0,j-8)/60,F=frame(s);
     const vel=j<8?new V():F.f.clone().multiplyScalar(speed);
     vel.y=-1.8;
     phys.move(p,vel,j/60);
     if(j<8)continue;
     const foot=ray(p.clone().addScaledVector(down,-.28),down,.65,floorOnly);
     const name=foot?res.name(foot.collider):null;
     if(name)seen.add(name);
     track.rows.push([p.x,p.y,p.z,phys.grounded,phys.wall,name]);
     if(phys.wall)track.wall++;if(!phys.grounded)track.air++;if(foot)track.ground++;
    }
    track.hits=[...seen];track.progress=p.clone().sub(before).dot(f.f);
    console.log('walk',span,side,track.progress,track.air,track.wall,track.ground,seen.size);
   }
   walk(7,7,0,3.5,198);
   walk(7,19,.93,-3.5,188);
   walk(7,spans[7][2]-spans[7][1]-3.5,0,3.3,135);
   write(out,JSON.stringify(report));
 }
}finally{phys?.world.free();await v.close()}
