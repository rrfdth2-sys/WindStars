// Reconcile immutable Delta and Echo inputs, Web replays and cross-seam
// observations. No extrapolation from individual or earlier deployments.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const [base,dest,...dirs]=process.argv.slice(2);
assert(dirs.length,'node tools/u01-north-receipt.mjs TEST_ROOT OUTPUT TRACE_DIR ...');
const sha=path=>createHash('sha256').update(read(path)).digest('hex'), data=path=>JSON.parse(read(path));
const raw=name=>join(base,name+'.json'), d=data('checks/u01/scope-d.json'),e=data(raw('web-e.scope')),b=data(raw('web-e.receipt'));
for(const k of ['district','unmodifiedPublicFiles','sceneryGLB','S6B','village','newLogicalAssets'])assert.deepEqual(e[k],d[k]);
assert.deepEqual(e.web,b.result);
assert.equal(e.railway.services,d.railway.services);
assert.deepEqual(e.railway.layers['L-2'],d.railway.layers['L-2']);
assert.deepEqual(e.railway.regions.slice(0,5),d.railway.regions.slice(0,5));
const [shore,addition]=e.railway.regions.slice(5);
assert.deepEqual(shore,{...d.railway.regions[5],closedEndpoints:['m02.mirror-lake.east']});
assert.equal(addition.region,'m02.north-ring');
assert.equal(e.railway.regions.flatMap(q=>q.closedEndpoints).length,10);
assert(Math.abs(e.railway.totalM-d.railway.totalM-addition.lengthM)<1e-6);
assert.equal(e.railway.layers.L0.vehicles,d.railway.layers.L0.vehicles);
const scope=data(raw('links-e')),old=data(raw('links-e-legacy')),guards=data(raw('guards-e'));
assert(scope.result.startsWith('PASS')&&old.result.startsWith('PASS')&&guards.recovered&&guards.negative.length===19);
assert(scope.join.gapM<1e-8&&scope.join.dot>.99999999&&Math.abs(scope.join.sM-addition.lengthM)<1e-8);
const [origin,mid,end]=scope.stops;
assert.deepEqual([origin.id,mid.id,end.id],[...addition.stops,...shore.stops].map(q=>q[0]));
const ref={schema:'windstars.u01.north-singlecar/1',from:'60b317953f62ccfe05c1bb086c79efc83e99848a',
 acceptedInput:'abeb248492a4d8013bef988317e094468398e9c2',tree:'3eb9cdf8e7a0efbd1da9ab2d5d93c0a38b100375',
 source:'87bb3b5bc4425f4b435703300600a5dfadb5c728',scopeSHA:sha(raw('web-e.scope')),
 builder:b,guards,oldArcProof:old,newArcProof:scope,traces:[],addedM:addition.lengthM,
 firstToLastStopM:end.sM-origin.sM,totalM:e.railway.totalM,services:e.railway.services,layerCounts:e.railway.layers,
 status:'HOLD',scope:'Single five-service build, test the changed service only. One-way, touch ramp entry and exit, automatic through ride. Neither a complete ring nor inter-service transfers. Other four vehicles idle, not rerun here.',
 android:'NOT RUN',returnOnJointHost:'NOT RUN',signing:'NOT RUN',release:'HOLD',jadeCamera:'HOLD'};
const idle=[['m02.creekwind-south',3.6,0,0],['m02.jade-south',3.6,0,0],
 ['m02.silver-ridge',3.6,0,0],['m02.tide-ledge',1.8,0,0]];
for(const dir of dirs){
 const file=join(dir,'receipt.json'),r=data(file),s=r.source;
 assert.equal(s.canonicalSHA256,e.web.sha256);assert.equal(s.web,e.railHarnessOrderedSHA);
 assert.equal(s.terrain,e.district);assert.equal(s.scenery,e.village.E09.overlay);
 assert.equal(s.localService,addition.region);
 assert.equal(s.localRegion,b.source.regional[2].route);assert.equal(s.localEarthwork,b.source.regional[2].works);
 assert.deepEqual(s.north,b.source.regional[3]);
 assert.equal(r.stage,'u01-five-north-ring');assert.equal(r.android,'NOT RUN');
 for(const [name,pin] of Object.entries(r.snapshots)){
   assert((r.result==='HOLD'&&name==='HOLD')||/^[a-z0-9-]+$/.test(name));assert.equal(sha(join(dir,name+'.png')),pin);
 }
 const trace={rawSHA:sha(file),harness:s.harness,client:r.client,render:r.renderer,events:r.events,
   result:r.result,walkSamples:r.walkTouchSamples,rideSamples:r.forwardSamples,save:r.saveIdentity,
   saveProtection:r.saveIsolation,faults:r.faults,png:r.snapshots};
 ref.traces.push(trace);
 if(r.result==='HOLD'){
   assert(r.error,'running observation');
   trace.failure=String(r.error).split('\n')[0];continue;
 }
 const original=s.canonicalSHA256==='01e1b6a20eed144dee907e8d14779dc732e1dbf5c82a3185944686a56da94094'&&
   s.harness==='a3daa49b9267699d72b908ce588617c1cd2d369f02e03dd1c50743a1c8531d64';
 if(!original)assert.equal(s.harness,sha('tests/m02-world-ride.mjs'));
 assert.deepEqual(r.faults,[]);assert.deepEqual(r.idleThroughout,idle);
 assert.equal(r.selectedService,addition.region);assert(r.result.startsWith('PASS L2'));
 assert(r.walkTouchSamples>0&&r.forwardSamples>0&&r.saveIsolation.startsWith('PASS'));
 assert.equal(r.saveIdentity.layer,'L0');
 const [start,ramp,roll,chart,cross,passing,stop,foot,land]=r.events;
 assert.equal(r.events.length,9);
 assert(start.old>100&&start.link==='m02.north-ring.join');
 assert.equal(start.addition,data('studio/examples/m02/north-ring.earthwork.json').protectedOld.terrainWaterRoadSha256);
 assert.equal(start.shore,data('studio/examples/m02/mirror-lake.earthwork.json').protectedOld.terrainWaterRoadSha256);
 assert(ramp.collider&&ramp.ground&&ramp.station===origin.id&&ramp.s===origin.sM);
 assert.equal(chart.actual,'10/21/4');assert.deepEqual(chart.owners,[addition.region]);
 assert(chart.s>origin.sM&&chart.s<scope.join.sM);assert.deepEqual(chart.idle,idle);
 for(const q of [roll,cross,passing,stop]){
   assert.equal(q.active,addition.region);assert(!q.collider&&!q.blocker&&q.phase==='ride');
   assert.deepEqual(q.sceneOwners.slice(0,4),idle);
   assert(q.actualFixedMotion[0]>0&&q.actualFixedMotion[1]<=.052&&q.queries>0&&q.seam[1]<=.023);
 }
 assert(roll.s<scope.join.sM&&cross.s>scope.join.sM&&cross.s<mid.sM);
 assert(roll.target===end.id&&cross.target===end.id&&passing.target===end.id);
 assert(passing.s>mid.sM&&passing.v>1&&passing.s<mid.sM+1.8);
 assert(stop.station===end.id&&stop.v===0&&Math.abs(stop.s-end.sM)<.04&&stop.queries>cross.queries);
 assert(foot.station===end.id&&Math.hypot(...land.foot.map((v,i)=>v-land.p[i]))>1);
 assert.equal(Object.keys(r.snapshots).length,2);
}
if(ref.traces.at(-1).result.startsWith('PASS'))ref.status='PASS changed-service touch ride and shore access';
write(dest,JSON.stringify(ref,null,2)+'\n',{flag:'wx',mode:0o600});
console.log(ref.status,ref.firstToLastStopM,ref.totalM);
if(!ref.status.startsWith('PASS'))process.exitCode=1;
