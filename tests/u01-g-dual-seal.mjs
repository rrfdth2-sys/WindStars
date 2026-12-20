// Verify the existing player traces; never create synthetic poses or replay a hand-edited success.
import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [root,second=root]=process.argv.slice(2);
const sha=b=>createHash('sha256').update(b).digest('hex'), json=p=>JSON.parse(read(p));
const inventory=json('checks/u01/scope-g.json'),production=json('checks/u01/g-rail-production.json'),
 original=json('checks/u01/scope-f.json'), gates=json('checks/u01/g-rail-guards.json');
assert.deepEqual(production.result,inventory.web);
assert.deepEqual(inventory.village,original.village);
assert.deepEqual(inventory.S6B,original.S6B);
const a=json(join(root,'result.json')),b=json(join(second,'result.json'));
assert.deepEqual(a.web,production.result);assert.deepEqual(b.web,production.result);assert.equal(a.scene,inventory.district);assert.equal(b.scene,inventory.district);
assert.equal(a.script,sha(read('tests/u01-g-dual-touch.mjs')));assert.equal(b.script,a.script);
assert.equal(a.browser,b.browser);
assert.deepEqual(a.cases.jade.boot,b.cases.foothill.boot);
const joint=a.cases.jade.boot, all=joint.lines.flatMap(x=>x.runs);
assert.equal(all.length,9);
for(const [run,len] of all){
 const r=inventory.railway.regions.find(q=>q.runId===run);assert(r&&Math.abs(r.lengthM-len)<1e-7);
}
const names=joint.lines.flatMap(x=>x.stations).sort();
assert.deepEqual(names,inventory.railway.regions.flatMap(r=>r.stops.map(q=>q[0])).sort());
const measured=joint.lines.flatMap(q=>q.seams);
assert.deepEqual(measured.map(t=>t[0]).sort(),inventory.railway.sameVehicleSeams.sort());
assert(measured.every(q=>q[1]<.001&&q[2]>.99985));
const report={
 schema:'windstars.u01.g.player-evidence/1',source:'32e734c5bfbf3a75086c3f2d985c1fb952df0e1c',
 recipe:'checks/u01/g-rail-production.json',recipeSHA:sha(read('checks/u01/g-rail-production.json')),
 geometryAndAssets:'checks/u01/scope-g.json',scopeSHA:sha(read('checks/u01/scope-g.json')),
 controls:'tests/u01-g-dual-touch.mjs',script:a.script,
 reproduction:'Set WS_M02_DUAL=1 WS_M02_THROUGH=1 WS_U01_JOINT=1 WS_U01_REGIONAL=1 WS_U01_NORTH=1 WS_U01_SIGHT=1 WS_U01_V2_COPY=1 WS_U01_G=1. node tools/m02-world-preview.mjs <field-habitat-v1> <new-web> studio/examples/creekwind-dry-verges.json ; CHROMIUM=<executable> node tests/u01-g-dual-touch.mjs <new-web> <out> jade foothill',
 scope:a.scope,web:a.web,browser:a.browser,renderer:a.renderer,viewport:a.viewport,pixelRatio:a.pixelRatio,
 gates:{tests:'tests/u01-rail-gates.mjs',casesRejected:gates.negative.length,rollbackInput:gates.recovered},
 world:{lengthM:inventory.railway.totalM,extraM:inventory.railway.totalM-original.railway.totalM,
   stations:names.length,runs:all.length,vehicles:joint.lines.map(l=>l.vehicle),measuredSeams:measured,
   layers:inventory.railway.layers,closed:inventory.railway.regions.flatMap(x=>x.closedEndpoints),
   loops:0,interlineTransfer:false,lift:false},
 field:{jadeBefore:joint.oldJade,jadeWest:joint.west,shore:joint.shore,north:joint.north,silverFoot:joint.foot},
 cases:{},admission:'HOLD',android:'NOT RUN',apk:'NOT RUN',signing:'NOT RUN',
 notClaimed:['No real save used','No same-device update or power/heat test','No concurrent all-line motion, physical closed loop or inter-service transfer','No G reverse return run or five-service end-to-end regression; donors remain separate proofs','No B25, F or V2P change','No new asset licence or distribution clearance']};
for(const [key,dir,evidence,sign] of [['jade',root,a,-1],['foothill',second,b,1]]){
 const r=evidence.cases[key];assert(r.status.startsWith('PASS')&&!r.error&&!r.errors.length);
 assert(r.restoreM<=.05&&r.oldSlots.unchanged===4&&r.oldSlots.privateWrites>0&&r.oldSlots.copyStars===2);
 const raw=read(join(dir,key+'-trace.json'));assert.equal(sha(raw),r.trace.sha256);const trace=JSON.parse(raw);
 assert(trace.length===r.trace.samples&&trace.length>2);
 const others=q=>q.owners.filter(z=>z[0]!==r.id);
 const idle=others(trace[0]);assert.equal(idle.length,4);
 for(const q of trace){
  assert.deepEqual(others(q),idle);assert(!q.blocker);assert(!q.active||q.active===r.id);
 }
 const ride=trace.filter(q=>q.phase==='ride'),station=ride.at(-1);
 assert(ride.length>2&&station.v===0&&station.station===r.goalStop&&r.landed.phase==='walk'&&r.landed.ground&&r.landed.body);
 assert(Math.abs(station.s-r.goalM)<.045);assert(r.arrival.steps[1]<=.052);
 assert(ride.every((q,i)=>!q.body&&q.active===r.id&&q.v*sign>=-.001&&q.v*sign<=(key==='jade'?1.251:3.101)&&(!i||(q.s-ride[i-1].s)*sign>=-.015)));
 const pass=ride.findIndex(q=>(q.s-r.seamM)*sign>0);
 assert(pass>0&&(ride[pass-1].s-r.seamM)*sign<=0);
 for(const q of [ride[pass-1],ride[pass]])assert(q.v*sign>.1&&q.seam[0]>=12&&q.seam[1]<=.023);
 assert(ride.some(q=>q.owners.find(x=>x[0]===r.id)[3]>=2));
 for(const [k,digest] of Object.entries(r.shots))assert.equal(sha(read(join(dir,key+'-'+k+'.png'))),digest);
 const point=q=>({s:q.s,v:q.v,cart:q.cart,selected:q.owners.find(x=>x[0]===r.id)[3]});
 report.cases[key]={
  status:r.status,contextSHA:sha(read(join(dir,'result.json'))),observer:r.trace,fixtureSHA:r.fixture,bootErrorM:r.restoreM,oldSlots:r.oldSlots,
  from:r.startStop,to:r.goalStop,offered:r.destinations,
  expectedSeamM:r.seamM,before:point(ride[pass-1]),after:point(ride[pass]),
  fromM:r.board.s,arrivalM:r.arrival.s,actualTravelM:Math.abs(r.arrival.s-r.board.s),
  parkErrorM:Math.abs(r.arrival.s-r.goalM),peakSpeedMps:Math.max(...ride.map(t=>Math.abs(t.v))),
  measuredAtPark:{queries:r.arrival.queries,seamSamples:r.arrival.seam[0],maxSeamErrorM:r.arrival.seam[1],steps:r.arrival.steps[0],maxFixedStepM:r.arrival.steps[1]},
  foot:r.landed.p,otherServiceOwners:idle.map(x=>x[0]),map:r.map??'NOT RUN this ride',screenshots:r.shots,errors:r.errors
 };
}
assert.equal(report.cases.foothill.map.count,'12/32/4');
assert.deepEqual(report.cases.foothill.map.owner,['m02.silver-foothills']);
report.status='PASS scoped Web joint candidate: each new seam crossed with passenger, station stop, grounded exit; L0 route map on second ride';
console.log(JSON.stringify(report,null,2));
