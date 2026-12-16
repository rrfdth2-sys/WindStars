// Reconcile direct touch traces against a single immutable U01 regional Web
// build. The publication boundary is deliberately narrower than five full runs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join} from 'node:path';
const [scopeFile,destination,...dirs]=process.argv.slice(2);
assert(dirs.length,'usage: node tools/u01-regional-receipt.mjs SCOPE.json NEW_REPORT DIRECTORY_WITH_RAW_RECEIPT ...');
const sha=p=>createHash('sha256').update(read(p)).digest('hex');
const scope=JSON.parse(read(scopeFile)),rail=scope.railway;
const ids=['creekwind-south','jade-south','silver-ridge','tide-ledge','mirror-lake'].map(id=>'m02.'+id);
assert.equal(rail.services,ids.length);
const proof={schema:'windstars.u01.regional-touch/1',scopeSHA:sha(scopeFile),web:scope.web,
 method:'Per service: one synthetic, historic v2 approach in a fresh browser context, production WebGL, regular joystick, touch boarding, selected cruise in motion, native layer Atlas pause and confirmed cancellation. Four other services idle. Separate origins, no transfer or full-length claim.',
 status:'HOLD',traces:[],android:'NOT RUN',interservice:'NOT RUN, closed ports',fullThroughRides:'NOT RUN in joint build',signing:'NOT RUN',release:'HOLD'};
const current=new Map();
const idle=ids.map(id=>[id,id==='m02.tide-ledge'?1.8:3.6,0,0]);
const hashScoped=(name,kind)=>sha('studio/examples/m02/'+name+'.'+kind+'.json');
for(const dir of dirs){
 const file=join(dir,'receipt.json'),r=JSON.parse(read(file)),s=r.source;
 assert.equal(s.canonicalSHA256,scope.web.sha256);
 assert.equal(s.web,scope.railHarnessOrderedSHA);
 assert.equal(s.bytes,scope.web.bytes);
 assert.equal(s.files,scope.web.files);
 assert.equal(s.terrain,scope.district);
 assert.equal(s.scenery,scope.village.E09.overlay);
 const service=s.localService,region=rail.regions.find(q=>q.region===service);
 assert(region&&ids.includes(service));
 const short=service.slice(4),key=short==='creekwind-south'?'creekwind':short;
 assert.equal(r.stage,'u01-five-'+key);
 assert.equal(s.localRegion,hashScoped(short,'route'));
 assert.equal(s.localEarthwork,hashScoped(short,'earthwork'));
 assert.equal(r.android,'NOT RUN');assert.equal(r.negative,false);
 const entry={service,raw:sha(file),client:r.client,renderer:r.renderer,harness:s.harness,
   routeSHA:s.localRegion,workSHA:s.localEarthwork,result:r.result,faults:r.faults,snapshots:r.snapshots};
 proof.traces.push(entry);current.set(service,entry);
 for(const [name,hash] of Object.entries(r.snapshots)){
   assert([key+'-active',key+'-atlas'].includes(name));assert.equal(hash,sha(join(dir,name+'.png')));
 }
 if(r.result==='HOLD'){
   assert(r.error,'unfinished observation');entry.reason=String(r.error).split('\n')[0];
   entry.lastStage=r.events.at(-1)?.name;continue;
 }
 assert.equal(r.result,'PASS joint production touch '+key);
 const pinnedD=s.canonicalSHA256==='5a100c8f91994579b19625a8838dcc858f847e8a76864bc25048dbc540826ca5'&&
   s.harness==='b592f85d2bab2077effd268d083e4c8a391b405c0d6041a20f46a9c662208d2f';
 if(!pinnedD)assert.equal(s.harness,sha('tests/m02-world-ride.mjs'));
 assert.equal(r.saveIsolation,'PASS original v2 slots unchanged; current native berth region and '+region.layer);
 assert.deepEqual(r.faults,[]);
 assert.equal(r.saveIdentity.layer,region.layer);assert(r.saveIdentity.region.startsWith('windstars.base.'));
 assert(r.walkTouchSamples>0&&r.motionSamples>0&&r.events.length===4);
 assert(r.snapshots[key+'-active']);if(!r.snapshots[key+'-atlas'])assert(r.captureNote);
 const [boot,go,map,stop]=r.events;
 assert(!boot.active&&boot.phase==='walk'&&boot.collider);assert.deepEqual(boot.sceneOwners,idle);
 const rest=list=>list.filter(([id])=>id!==service);
 for(const q of [go,stop]){
   assert(q.active===service&&q.phase==='ride'&&!q.blocker&&!q.collider);
   assert(q.queries>0&&q.actualFixedMotion[0]>0&&q.actualFixedMotion[1]>0&&q.actualFixedMotion[1]<=.052);
   assert.deepEqual(rest(q.sceneOwners),rest(idle));
   const owner=q.sceneOwners.find(([id])=>id===service);
   assert(Math.abs(owner[1]-q.s)<1e-5&&Math.abs(owner[2]-q.v)<1e-5);
   assert.equal(owner[3],q===go?1:0);
   assert.equal(q.protectedWater,r.mount.jade);
 }
 assert(go.v>.3&&go.s>idle.find(([id])=>id===service)[1]+1.10);
 assert.equal(go.target,region.stops[1][0]);
 assert(stop.v===0&&!stop.target&&stop.s>=go.s&&stop.queries>=go.queries);
 assert.deepEqual(map.owners,[service]);assert.deepEqual(map.idle,rest(idle));
 const {stops,spans,vehicles}=rail.layers[region.layer];
 assert.equal(map.actual,[stops,spans,vehicles].join('/'));
 assert.equal(r.mount.lake,JSON.parse(read('studio/examples/m02/mirror-lake.earthwork.json')).protectedOld.terrainWaterRoadSha256);
 assert.equal(r.mount.jade,'86fd3ed444e27c5d9d36268a3f5f31801be7600c9569ed321f056aeb6d4a1e6f');
 for(const id of ['m02.silver-ridge','m02.tide-ledge']){
   const b=r.mount.contacts[id];
   assert(b.oldCollidersUnchanged>100&&b.contacts>0&&b.newFloorAndSupportBodies===10&&b.maxGroundErrorM<=.013);
 }
 Object.assign(entry,{walkTouchSamples:r.walkTouchSamples,motionSamples:r.motionSamples,protectedMount:r.mount,
   originalSlots:r.saveIsolation,saveIdentity:r.saveIdentity,initialPlayer:boot.p,moveSample:{s:go.s,v:go.v,player:go.p,cart:go.cart,
     target:go.target,owners:go.sceneOwners,mode:go.label},map:{layer:region.layer,actual:map.actual,selected:map.owners},
   afterCancel:{s:stop.s,v:stop.v,target:stop.target,queries:stop.queries,continuousSteps:stop.actualFixedMotion[0],
     maxStepM:stop.actualFixedMotion[1],idleUntouched:map.idle.length},captureNote:r.captureNote});
}
proof.unfulfilled=ids.filter(id=>!current.get(id)?.afterCancel);
if(!proof.unfulfilled.length)proof.status='PASS per-service touch / one build';
write(destination,JSON.stringify(proof,null,2)+'\n',{flag:'wx',mode:0o600});
console.log(proof.status,proof.unfulfilled);
if(proof.unfulfilled.length)process.exitCode=1;
