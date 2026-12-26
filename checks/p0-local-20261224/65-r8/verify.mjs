// Offline proof checks only. Re-run the actual game with the private inputs per README.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
import {dirname,resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const base=dirname(fileURLToPath(import.meta.url)),file=k=>read(join(base,k)),json=k=>JSON.parse(file(k+'.json'));
const hash=x=>createHash('sha256').update(x).digest('hex');
const a=json('trace-62'),b=json('trace-65'),m=json('matrix'),s=json('source'),v=json('inventory'),web=json('web-coach');
assert.equal(hash(file('readiness-on-62.patch')),'5bb3df8ee3b7b92782507c3db5bf3814920cf25c3a31e0192360b5f8f8c22515');
assert.equal(v.sourceSHA,'e7e760101cc69290c3f646a91bc1e2a87b6508b70a48a72b2c2396f2835f9e3d');
assert.equal(s.modes.coach.sha256,v.sourceSHA);assert.equal(s.modes.coach.count,848);
assert(s.roundTrip&&s.paths.length===5&&s.paths.filter(x=>x.physics!==x.result).length===2);
assert(s.paths.every(x=>x.origin===x.physics?x.readiness===x.result:x.physics===x.result&&x.origin===x.readiness));
assert.deepEqual(v.differentAfterFileNameMap,['assets/index.js']);
assert(v.staticByteIdentical===70&&v.sameWorldReceiptSource&&v.rawFilesIdentical===84&&v.commonModules.length===28);
assert.deepEqual(v.commonModules.filter(x=>x.mapped62!==x.mapped65).map(x=>x.name),v.differentAfterFileNameMap);
assert.equal(v.readinessBytes+v.entryGrowthBytes,m.both.manifest.bytes-m.only62.manifest.bytes);
const digests=['d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406',
 '6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707',
 'e80cf126f4fd41af935e9f488ead40f6c829f030dd77b74e895079ce259c251c',
 '8f3adf48df6422f40712a63c67a6c534116b2094d343194d0ff261708391c78e'];
for(const [i,k] of ['both','only62','only63','neither'].entries()){
 const d=m[k];assert.equal(d.manifest.sha256,digests[i]);assert.equal(d.source,v.sourceSHA);
 assert(d.inputsRechecked&&d.sameFixed===70&&d.worldIdentical&&d.independentPaths&&d.roundTrip);
 const n=Number(d.on62)+Number(d.on63);
 assert.equal(d.nFlags,31+n);assert.equal(d.graph,26+n);assert.equal(d.manifest.files,98+n);
 if(i){assert.equal(d.sameAs,digests[i]);assert.equal(d.byteCompared,d.manifest.files)}
}
assert.equal(web.source,v.sourceSHA);assert.deepEqual(web.manifest,m.both.manifest);
assert(web.typecheck&&web.scope===30&&web.entry.refusedBeforeRead===6&&web.worldSourceIdentical&&web.buildToolsUnmodified);
assert(web.android==='NOT RUN'&&web.signing==='NOT RUN'&&web.owners['p0-warm59']===1&&web.owners['p0-terrain59']===1);
assert(Object.keys(web.allowList).length===33&&web.allowList.VITE_WS_PRIVATE_P0_S43_62==='1'&&web.allowList.VITE_WS_PRIVATE_P0_WARM59==='1');
assert.equal(a.web,digests[1]);assert.equal(b.web,digests[0]);assert.deepEqual(a.guards,b.guards);
const columns=x=>x.programs.map(p=>[p[0],p[1]%2,p[10],p[11],p[13]]).sort();
assert.deepEqual(columns(a),columns(b));
const result={status:'HOLD',timing:{},pixels:{}};
for(const [id,d] of [['62',a],['65',b]]){
 const totals=json('gl-'+id);
 assert.equal(totals.reportSHA,hash(file('trace-'+id+'.json')));assert.equal(totals.web,d.web);
 assert.equal(d.entry,web.entry.origin);assert(d.khr&&d.backend==='khr'&&d.engine.includes('SwiftShader'));
 assert(d.style==='clusters'&&d.laps===2&&d.quality===1&&d.size.join(',')==='1280,720'&&d.dpr===1&&d.sun===10.35&&d.weather===0);
 assert(!d.adaptive&&!d.shake&&!d.blur&&!d.flow);
 const g=d.guards;
 assert(g.closed&&g.pins.length===2&&g.pins.every(Boolean)&&g.checked&&!g.errors&&g.oldSlotAbsent&&g.offline);
 assert(g.total===7784&&g.active===106&&g.forge===52211&&g.regions===10&&g.bones===65&&g.clips===28);
 const gl=d.gl;
 assert(gl.programLogs===133&&gl.shaderLogs===266&&gl.links===133&&gl.linkChecks===133&&gl.uniformQueries===133&&!gl.failed&&!gl.nonemptyLogs);
 assert.equal(d.clock.linksBeforeReady+d.clock.prepProgramLogs+d.clock.prepShaderLogs,0);
 assert.equal(new Set(d.programs.map(p=>p[0])).size,28);assert(d.programs.every(p=>p[10]===true));
 assert.deepEqual(d.moves.map(r=>r[1]),[65,130,195,-65,65,130,195,-65]);
 assert.deepEqual(d.moves.map(r=>r[15]),[2,6,18,2,0,0,0,0]);assert(d.moves.every(r=>r[17]===r[15]*2));
 assert.deepEqual(d.moves.map(r=>r[14]),id==='62'?[2,6,18,2,0,0,0,0]:Array(8).fill(0));
 for(let n=0;n<2;n++){
  const from=d.moves[n*4],end=d.moves[n*4+3],rows=d.frames.filter(f=>f[0]>from[2]&&f[0]<=end[2]+1);
  assert.equal(d.summary[n].rafMax,Math.max(...rows.map(r=>r[6])));
  assert.equal(d.summary[n].intervals,rows.length);
  assert(Math.abs(d.summary[n].elapsed-(end[6]-from[3]))<.02);
 }
 assert.equal(d.moves[3][6],d.timing.firstLapNext);
 assert.equal(d.moves[2][6],d.timing.firstHotspotNext);
 if(id==='65'){
  assert(d.warm&&d.queue.state==='complete'&&d.queue.links===28&&d.queue.ready===28&&d.queue.pending===0);
  assert(d.programs.every(p=>p[1]>=2&&p[3]>=d.timing.ready&&p[6]!==null&&p[6]<p[8]-p[9]));
  assert(totals.coverage.used===28&&totals.coverage.completeBeforeRead===28&&!totals.coverage.late);
 }else assert(!d.warm&&!d.queue&&!gl.prelinks);
 result.timing[id]={ready:d.timing.ready,coldEnd:d.timing.firstLapNext,firstResponse:d.clock.firstResponse,
  thirdRender:d.moves[2][8],thirdNext:d.moves[2][7],coldMax:d.summary[0].rafMax,hotMax:d.summary[1].rafMax};
}
const neg=json('guards');
assert.equal(neg.source,v.sourceSHA);assert.equal(neg.rows.length,7);
assert(neg.rows.every(x=>x.restored&&x.original));
const no=neg.rows.find(x=>!x.khr);assert(no&&no.final===null);
const err=neg.rows.find(x=>x.mode==='invalid');assert(err.actual.failedLinks===4&&err.expectedShaderErrors===4&&err.actual.logs===4);
for(const [mode,state] of Object.entries({normal:'complete',cancel:'cancelled',depart:'outside',disposed:'disposed',lost:'context-lost'}))
 assert.equal(neg.rows.find(x=>x.khr&&x.mode===mode).final.state,state);
const native=json('native');
assert(native.same);assert.equal(native.arms['62'].web,a.web);assert.equal(native.arms['65'].web,b.web);
assert.deepEqual(native.arms['62'].tests,native.arms['65'].tests);
const {dash,brake,ride}=native.arms['65'].tests;
assert(dash.ticks===99&&dash.metres>2.8&&dash.maxActive===2119&&dash.firstFallback===null);
assert.deepEqual(dash.scansPerStep,[232,1032]);assert.deepEqual(brake.scansPerStep,[232]);
assert(brake.ticks===766&&brake.at===734&&brake.atNext===735&&brake.advanceM===0&&!brake.door&&brake.after===0&&brake.rest===0&&brake.still===30&&brake.unchanged===8);
assert(ride.ticks===2444&&ride.oldKeys===8&&ride.driftM<.005&&ride.firstFallback.why==='dock55-owner'&&ride.firstFallback.active===7784);
assert(ride.checks[0][2]===106&&ride.checks.slice(1).every(r=>r[2]===7784));
assert(ride.checks[0][1]<ride.firstFallback.tick&&ride.firstFallback.tick<=ride.checks[1][1]);
assert([dash,brake,ride].every(t=>t.worldSteps===t.ticks&&t.noRescueWarp&&t.buffers.length===2&&t.buffers.every(Boolean)));
result.stepsPerArm=dash.ticks+ride.ticks+brake.ticks;result.firstFallback=ride.firstFallback.tick;
const p=json('pixels');
assert(p.web===b.web&&p.routeSource===b.web&&p.quality===1&&p.noOld&&p.start===p.end&&p.world===52211);
assert(p.pins.length===2&&p.pins.every(Boolean)&&p.restored&&p.errors.length===0&&p.programs.sameSet);
assert(p.queue.state==='complete'&&p.frames.length===p.during.length);
assert.deepEqual(p.poseIndices,[0,1,2,3,7]);assert.deepEqual(p.passes.map(q=>q.index),[1,2,3,7]);
for(const [tag,shots] of [['offRepeat',[...p.repeats,p.spawnCheck]],['queue',[...p.during,...p.passes]]]){
 const summary={};
 for(const k of ['main','reflection','shadow']){
  let count=0,changed=0,max=0;
  for(const shot of shots){
   const buf=shot.buffers[k];assert.equal(buf.before===buf.after,buf.changed===0);
   assert.equal(buf.largest===0,buf.changed===0);
   assert.equal(buf.count,{main:1280*720,reflection:512*320,shadow:1024*1024}[k]);
   assert.equal(shot.calls,Object.values(shot.passes).reduce((n,r)=>n+r[0],0));
   assert.equal(shot.tri,Object.values(shot.passes).reduce((n,r)=>n+r[1],0));
   count+=buf.count;changed+=buf.changed;max=Math.max(max,buf.largest);
  }
  summary[k]={count,changed,max,exact:changed===0};
 }
 result.pixels[tag]=summary;
}
const strict=Object.values(result.pixels.queue).every(d=>d.exact);
result.strictPixels=strict?'PASS':'HOLD';
console.log(JSON.stringify(result,null,2));
if(!strict)process.exitCode=2;
