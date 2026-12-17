// Exact generated geometry in isolated Rapier: not a substitute for a Web ride.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {readFileSync} from 'node:fs';
import * as T from 'three';
const read=p=>JSON.parse(readFileSync('studio/examples/m02/'+p+'.json'));
const donor=read('silver-ridge.route'),bed=read('silver-ridge.earthwork'),west=read('ridge-west.candidate'),ext=read('ridge-link.candidate');
const es=join(dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const v=await createServer({configFile:false,logLevel:'error',resolve:{alias:{'@dimforge/rapier3d-compat':es}},
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const R=(await v.ssrLoadModule(es)).default;await R.init();
 const {compileM02ThroughService}=await v.ssrLoadModule('/src/cartography/m02-through-service.ts');
 const {mountRailTrack}=await v.ssrLoadModule('/src/cartography/rail-fixed-track.ts');
 const {mountM02Earthwork}=await v.ssrLoadModule('/src/cartography/m02-earthwork-mount.ts');
 const {mountMeasuredRunningHeads}=await v.ssrLoadModule('/src/cartography/m02-measured-heads.ts');
 const {railFrame,railSteels}=await v.ssrLoadModule('/src/cartography/rail-volume.ts');
 const service=await compileM02ThroughService([donor.map,west.map,ext.map]),lane=service.line.routes.main;
 const world=new R.World({x:0,y:-9.81,z:0}),scene=new T.Scene(),parts=[];
 const {readSpreadSupport,mountOuterLimit,mountSpreadReturns}=await v.ssrLoadModule('/src/cartography/m02-spread-install.ts');
 const station=[...donor.construction.stops,west.stop,ext.stop].map(({id,title,sM,platform},k)=>({
   id,title,sM:sM+(k===2?west.oldM:k===3?ext.oldM:0),side:platform.side,center:platform.center
 }));
 const strips=[...bed.strips,...west.strips,...ext.strips];
 const floors=mountM02Earthwork(scene,{world},strips,station);
 const bearing=readSpreadSupport(world,strips,floors.supports);
 assert.equal(bearing.length,2);
 // Missing lower top must not be credited based on the nearby walls.
 const absent=[...floors.supports][2*strips.findIndex(t=>t.footingFor)];
 absent.setEnabled(false);world.updateSceneQueries();
 assert.throws(()=>readSpreadSupport(world,strips,floors.supports),/physical bearing absent/);
 absent.setEnabled(true);world.updateSceneQueries();
 assert.equal(floors.floors.size,4);assert.equal(floors.supports.size,26);
 mountRailTrack(service.line,[],()=>false,true,null,p=>{if(p.kind!=='support')parts.push(p)},scene);
 const measured=mountMeasuredRunningHeads(world,service.line,parts);
 const corners=mountSpreadReturns(scene,world,strips);
 assert.equal(corners.evidence.faces,8);assert.equal(corners.evidence.rays,48);
 corners.wall.setEnabled(false);world.updateSceneQueries();
 assert.throws(()=>corners.inspect(),/open return/);
 corners.wall.setEnabled(true);world.updateSceneQueries();
 assert.deepEqual(corners.inspect(),corners.evidence);
 const limit=mountOuterLimit(scene,world,service.line,ext.externalPort.cap);
 const stock=new R.Cuboid(1.70,(2.56-.352)/2,1.145);
 const sweep=(a,b)=>{
    const point=s=>{const f=railFrame(lane.at(s));return {pos:f.p.clone().addScaledVector(f.u,(2.56+.352)/2),q:f.q}};
    const p=point(a),q=point(b);
    return world.castShape(p.pos,p.q,q.pos.clone().sub(p.pos),stock,.022,1,true)||
      world.intersectionWithShape(q.pos,q.q,stock);
 };
 assert(limit.bodies.includes(sweep(lane.lengthM-2.95,lane.lengthM-1.75)?.collider));
 const from=station[2].sM,to=station.at(-1).sM,n=Math.ceil((to-from)/.06);
 for(const sign of [1,-1])for(let j=0;j<n;j++){
   const a=from+(sign===1?j:n-j)*(to-from)/n,b=a+sign*(to-from)/n;
   assert(!sweep(a,b),'loaded shell intersects fixed work at '+a);
   assert(measured.supports(b),'native visible rail absent at '+b);
 }
 // The game checks a moving 0.26 m lookahead as well as shorter motion steps.
 // A fine fixed-step sweep alone missed a concave head strike on the first build.
 let rolling=0;
 for(const sign of [1,-1])for(const stride of [.13,.19,.26]){
   for(let i=0;i<=n;i++){
     const a=from+(to-from)*i/n,b=Math.min(to,Math.max(from,a+sign*stride));
     if(Math.abs(b-a)<1e-4)continue;
     assert(!sweep(a,b),'moving lookahead intersects loaded shell: '+a+' -> '+b);
     rolling++;
   }
 }
 const readings=measured.measurements();
 // Real collider in the envelope, then remove only the negative fixture.
 const loc=ext.oldM+9,f=railFrame(lane.at(loc)),t=f.p.clone().addScaledVector(f.u,1.05);
 const block=world.createCollider(R.ColliderDesc.cuboid(.24,.48,.27).setTranslation(t.x,t.y,t.z));
 world.updateSceneQueries();
 const obstruction=sweep(loc-2.35,loc-.85);
 assert.equal(obstruction?.collider?.handle,block.handle);
 world.removeCollider(block,false);world.updateSceneQueries();
 assert(!sweep(loc-.12,loc+.12));
 const top=railSteels.at(-1).color,first=ext.map.runs[0].edges[0].id;
 const missing=parts.filter(p=>p.color!==top||p.id!==first||p.position.distanceTo(railFrame(lane.at(ext.oldM+1.5)).p)>1.08);
 const broken=new R.World({x:0,y:-9.81,z:0});
 assert.throws(()=>mountMeasuredRunningHeads(broken,service.line,missing),/running-head gap/);
 broken.free();
 // Remove every actual rail-head collider, retaining all earthwork floors.
 // No single bearing or confusable formation underneath can become a rail.
 const heads=[];world.forEachCollider(c=>{if(!floors.supports.has(c)&&!limit.bodies.includes(c)&&c.handle!==corners.wall.handle)heads.push(c)});
 assert.equal(heads.length,measured.measurements().colliders);
 for(const c of heads)world.removeCollider(c,false);
 world.updateSceneQueries();
 assert(!measured.supports(loc));
 assert.equal(world.colliders.len(),30);
 console.log(JSON.stringify({nativeRapier:R.version(),lengthM:lane.lengthM,from,to,
   loadedSweeps:2*n,movingLookaheadSweeps:rolling,supportCheckPoints:2*n,footSurfaces:floors.floors.size,
   baseline:readings,bearing,closure:corners.evidence,stop:limit.evidence,negatives:['open end corners','missing support in installed Rapier world','overrun stopped by physical barrier','physical obstacle','missing central rail heads','floor alone is not steel'],
   scope:'Rapier geometry only. Web, weather, Android not tested by this fixture.'}));
 world.free();
}finally{await v.close();}
