// Export no saves, identity handles, routes, positions, binary assets or private logs.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {sum,fix,summary,nativeStats,webStats} from './stats.mjs';
process.umask(0o077);
const [mode,dir,dest]=process.argv.slice(2);
assert(dest&&['native','web','diagnostic'].includes(mode));
const json=(id,f='private.json')=>JSON.parse(read(join(dir,id,f)));
const save=(name,data)=>write(join(dest,name),typeof data==='string'?data:JSON.stringify(data,null,2)+'\n',{flag:'wx'});
const hash=a=>createHash('sha256').update(JSON.stringify(a)).digest('hex');
const pins={A:'87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f',B:'a286cd7c7817aaa39425ba5ac8a6ff6c1a58e2c11eb5ee54dd2e3187a69f9f8d'};
const web={A:'809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a',B:'bd03313d3444898240bb071a0fd72ef58e4dfa7122f3a5d12d5a6a09eda44c5c'};
const launcher={A:'146eb26a0792e392f69900dc202acbcd9479891db1453f606d20ef9bfc30bdbf',B:'052e709146b9e7e655a22d0766243e9ac0ef93421a289361878d8d6849b0973c'};
const us=ms=>Math.round(ms*1000);
const row=x=>[x.tick,x.position,x.body72,x.v,x.dist,x.phase,x.permitted,x.clock,x.point,x.seat,x.door,x.lock,x.cap,x.fixed,x.gap,x.ls,x.heads,x.shapes,x.parts,x.action,x.animation,x.ground,x.health,x.active,x.fallback];
const verify=(r,arm)=>{
 assert.equal(r.source,pins[arm]);assert.equal(r.state,'PASS_RIDE');assert.equal(r.end72.legacy,8);
 assert.equal(r.ticks,r.samples.length);assert.equal(r.ticks,r.path.worldSteps);assert.equal(r.solver.steps,r.ticks);
 assert(r.path.noRescueWarp&&r.bootstrap.guarded56);assert.deepEqual(r.bootstrap.buffers,[true,true]);
 assert.equal(r.guards.guard.bodies,1414);assert.equal(r.guards.guard.vehicles,5);assert.equal(r.guards.guard.lifts,2);
 assert.equal(r.guards.guard.owned,7784);assert.equal(r.audit67.penetrations,0);assert.equal(r.audit67.ungrounded,0);
 assert(r.samples.every((x,j)=>x.tick===j+1&&x.solves===1&&x.outers===1&&x.health===100&&(!x.lock||
    x.seat==='seated'&&!x.cap&&!x.fixed&&!x.door&&!x.gap&&!x.controls&&x.point==='through'&&x.parts===21809&&x.v>=0&&x.v<=1.18)));
};
const ranges={walk:[25,686],recall:[717,1346],board:[1379,1644],depart:[1645,1645],steady:[1675,1866],brake:[1903,1932]};
function slice(a,r){return a.slice(r[0]-1,r[1])}
function stats(a){
 const s=k=>sum(a.map(x=>x[k])),ms=k=>summary(a.map(x=>us(x[k])));
 return {steps:a.length,solves:s('solves'),reads:s('reads'),trees:s('trees'),cpuMs:ms('cpu76'),wallMs:ms('sim'),
   solveMs:ms('solve'),queryMs:ms('query'),treeMs:ms('tree')};
}
if(mode==='native'){
 const ids=['A1','B1','B2','A2'],a=ids.map(id=>json(id)),ref=a[0];
 const on=json('on','verification.json'),off=json('off','verification.json');
 assert(on.on76&&!on.on72&&on.flags===35&&on.sameFixed===70&&on.manifest.sha256===web.B&&on.buildSource===pins.B);
 assert(off.completeRollback&&!off.on76&&off.flags===34&&off.buildSource===pins.A&&off.manifest.sha256===web.A&&off.sameWebBytesByName===100);
 const stage=json('stage','package-proof.json');assert(stage.build===web.B&&stage.launcherSHA===launcher.B&&stage.release==='HOLD');
 for(const id of ['on','off']){const v=json(id,'web-coach.json');assert(v.typecheck&&v.scope===30&&v.entry.refusedBeforeRead===6&&v.staticIdentical===70)}
 const runs=a.map((r,i)=>{
   const id=ids[i],arm=id[0],x=r.samples;verify(r,arm);assert.equal(r.ticks,1932);
   assert.equal(r.state67,'4529f8d2103c8f1be0a03e1aebd67abe8be1ffee952c91e68f04bd7147ecb2a1');
   assert.deepEqual(x.map(row),ref.samples.map(row));assert.deepEqual(r.audit67,ref.audit67);
   assert.deepEqual(r.path,ref.path);assert.deepEqual(r.end72,ref.end72);
   assert(x.slice(686,1377).every(e=>e.phase==='calling'&&e.active===106&&!e.fallback&&!e.door&&!e.lock&&e.parts===21793));
   assert(x.every((e,j)=>e.trees===ref.samples[j].trees&&e.full===ref.samples[j].full&&
     ((j>=686&&j<1377&&arm==='B')?e.reads<=ref.samples[j].reads:e.reads===ref.samples[j].reads)));
   assert(x.slice(716,1346).every(e=>e.trees===1&&e.solves===1));
   assert(x[1643].fixed&&x[1643].parts===21808&&x[1643].door&&r.buttons[0].delta===1);
   assert(r.firstFallback.tick===1645&&r.firstFallback.why==='new-attachment');
   assert(x.slice(1644,1902).every(e=>e.phase==='outbound'&&e.lock&&e.active===7784&&e.fallback==='new-attachment'));
   assert(x.slice(1902).every(e=>e.phase==='hold'&&e.v===0&&e.lock&&e.dist===x[1901].dist&&e.active===7784));
   assert.deepEqual(x[1902].body72,x[1901].body72);assert.equal(r.end72.hold,'user-stop');
   const windows=Object.fromEntries(Object.entries(ranges).map(([k,r])=>[k,stats(slice(x,r))]));
   assert.equal(windows.recall.reads,arm==='A'?479945:458603);assert.equal(windows.steady.trees,192);
   const checks={heads:x[1865].heads-x[1673].heads,body:x[1865].shapes-x[1673].shapes};
   assert.deepEqual(checks,{heads:27732,body:4622});
   return {id,source:r.source,driver:r.test,state:r.state67,route:hash(x.map(row)),ticks:r.ticks,legacy:r.end72.legacy,buffers:r.bootstrap.buffers,
    contact:r.audit67,gateChecks:x.filter(e=>e.lock).length,peakGap:Math.max(...x.slice(1644).map(e=>e.gap)),checks,walkM:r.path.walkM,
    travelled:r.end72.metres,newGate:r.buttons[0].delta,fallback:r.firstFallback.why,stopBefore:x[1901].v,
    stopAfter:x[1902].v,stopM:fix(x[1902].dist-x[1901].dist),hold:r.end72.hold,windows};
 });
 const series=Array.from({length:630},(_,i)=>{
   const x=a.map(r=>r.samples[i+716]);assert.deepEqual(x.map(v=>v.reads),[x[0].reads,x[1].reads,x[1].reads,x[0].reads]);
   return [717+i,x[0].reads,x[1].reads,x[0].trees,x[1].trees,...x.flatMap(v=>[us(v.cpu76),us(v.sim)])];
 });
 const recap=nativeStats(series);assert.deepEqual(recap.perRun.map(r=>r.cpuMs),runs.map(r=>r.windows.recall.cpuMs));
 save('native.csv','tick,readsA,readsB,treesA,treesB,cpuA1us,elapsedA1us,cpuB1us,elapsedB1us,cpuB2us,elapsedB2us,cpuA2us,elapsedA2us\n'+series.map(r=>r.join(',')).join('\n')+'\n');
 save('native.json',{status:'HOLD',ranges,recap,runs,on,off,stage,scopeChecks:30,invalidEntries:6});
 console.log(recap);
}
if(mode==='web'){
 const groups=['Afirst','Bfull','Bsecond','Alast'];
 const records=groups.map(id=>json('web'+id,'run/station.json'));
 const signature=x=>[x.steps,x.solves,x.dist,x.v,x.parts,x.active,x.heads,x.shapes,x.draw,x.gap,x.point,x.door,x.lock,x.seat,x.safe,x.deck,x.ground,x.leg,x.phase,x.hold,x.permitted];
 function validate(r,arm){
   assert.equal(r.web,web[arm]);assert.equal(r.launcher,launcher[arm]);assert.equal(r.browser,records[0].browser);
   assert.equal(r.start.engine,records[0].start.engine);assert.match(r.start.engine,/SwiftShader/);
   assert.deepEqual(r.viewport,{width:480,height:300});assert.equal(r.start.quality,0);
   assert(r.fresh&&r.start.legacy===8&&r.protectedKeys===8&&r.start.copy&&r.start.offline&&r.start.platform&&r.start.receiver&&r.start.visible&&r.start.canCall);
   assert.deepEqual(r.errors,[]);assert(r.trace.clicks.every(x=>x.trusted&&x.end>=x.begin&&x.raf>=x.end));
   const a=r.trace.frames;
   assert(a.every((x,i)=>x.steps===x.solves&&x.t===x.step&&x.safe&&x.draw&&x.tri&&x.point==='through'&&
    (!i||x.i===a[i-1].i+1&&x.t===a[i-1].t+x.steps&&x.ms>0)));
   return a;
 }
 const make=(a,i,n)=>{
   const x=a.slice(i,i+n);assert.equal(x.length,n);
   return x.map((y,j)=>[y.steps,y.solves,y.full-a[i+j-1].full,y.reads,us(y.cpu),us(a[i+j+1].ms),us(y.sim),us(y.solve),us(y.render),y.draw,y.tri]);
 };
 const reference=records[0].trace.frames.slice(5,29),runs=records.map((r,i)=>{
   const id=groups[i],arm=id[0],a=validate(r,arm),x=a.slice(5,29);
   assert.equal(x.length,24);assert.deepEqual(x.map(signature),reference.map(signature));
   assert(x.every(z=>z.steps===6&&z.phase==='calling'&&z.active===106&&!z.fallback&&z.deck&&!z.door&&!z.hold&&z.parts===21793));
   const rows=make(a,5,24),call=r.trace.clicks.find(c=>c.name==='passenger');
   const metrics=webStats(rows);assert.equal(metrics.trees,144);assert.equal(metrics.reads,arm==='A'?96803:92432);
   return {id,arm,web:r.web,launcher:r.launcher,legacy:r.protectedKeys,buffers:2,errors:r.errors.length,offline:r.start.offline,
      fresh:r.fresh,assets:r.assets,at:call.at,callToRafMs:fix(call.raf-call.time),firstTick:x[0].t,lastTick:x.at(-1).t,route:hash(x.map(signature)),
      maxTriangleDelta:Math.max(...x.map((z,j)=>Math.abs(z.tri-reference[j].tri))),metrics,rows};
 });
 const pooled=['A','B'].map(arm=>({arm,...webStats(runs.filter(r=>r.arm===arm).flatMap(r=>r.rows))}));
 const candidate=records[1],a=candidate.trace.frames,c=candidate.trace.clicks;
 const byPhase=(a,p)=>a.filter(x=>x.phase===p);
 const call=byPhase(a,'calling'),ride=byPhase(a,'outbound'),hold=byPhase(a,'hold'),prior=a[a.indexOf(ride[0])-1];
 const depart=c.find(x=>x.name==='depart'),stop=c.find(x=>x.name==='stop');
 assert(call.length===115&&call.every(x=>x.active===106&&!x.fallback&&x.deck&&!x.door));
 assert(candidate.arrive.steps===696&&candidate.arrive.speed===0&&candidate.arrive.ready&&candidate.arrive.brake==='brake');
 assert.deepEqual(candidate.moves.map(m=>m.target),['aisle','window']);assert(candidate.moves.every(m=>m.ground&&m.cabin));
 assert(candidate.rows.some(x=>x.label==='inside-refused'&&x.blocked===1&&x.door&&x.pinned));
 assert(prior.fixed&&prior.door&&prior.seat==='seated'&&!prior.capsule&&prior.parts===21808&&prior.active===106);
 assert(depart.at===prior.t&&depart.frame===ride[0].i&&depart.post===21809&&depart.parts===21808);
 assert([...ride,...hold].every(x=>x.parts===21809&&x.lock&&!x.door&&!x.fixed&&x.rev===prior.rev&&x.seat==='seated'&&
   !x.gap&&!x.queued&&!x.capsule&&x.active===7784&&x.fallback==='new-attachment'&&!x.r72&&x.v>=0&&x.v<=1.18));
 assert.equal(stop.at,ride.at(-1).t);assert.equal(stop.frame,hold[0].i);assert(hold.length>=6&&hold.every(x=>x.hold==='user-stop'&&x.v===0&&x.dist===ride.at(-1).dist));
 const older=process.argv[5],b=read(older);
 assert.equal(createHash('sha256').update(b).digest('hex'),'0da1469c92cb9f59dd1582b913f4de0764bbdba0b65eb556244626d42cb147e9');
 const historic=JSON.parse(b),la=validate(historic,'A');assert.deepEqual(historic.moves,candidate.moves);
 const compare=['calling','outbound','hold'].map(p=>{
  const left=byPhase(la,p),right=byPhase(a,p);assert.deepEqual(left.map(signature),right.map(signature));
  return {phase:p,frames:left.length,digest:hash(left.map(signature)),triangleDifferences:left.filter((x,i)=>x.tri!==right[i].tri).length,
    maxTriangleDelta:Math.max(...left.map((x,i)=>Math.abs(x.tri-right[i].tri)))};
 });
 const activity=frames=>{const x=frames.slice(5,-5);return {steps:sum(x.map(t=>t.steps)),reads:sum(x.map(t=>t.reads)),trees:x.at(-1).full-frames[4].full}};
 const original=activity(byPhase(la,'calling')),current=activity(call);
 assert.deepEqual(original,{steps:630,reads:487085,trees:631});assert.deepEqual(current,{steps:630,reads:465743,trees:631});
 const steady=webStats(make(ride,5,32));assert(steady.trees===192&&steady.steps===192&&steady.reads===172878);
 const controls={arrivalSteps:candidate.arrive.steps,arrivalSpeed:0,walk:candidate.moves,insideRefusal:true,boarded:true,grounded:true,seatRetained:true,doorLocked:true,peakGap:0,
   gateDelta:depart.post-depart.parts,activeBefore:prior.active,activeAfter:ride[0].active,fallback:ride[0].fallback,launchToRafMs:fix(depart.raf-depart.time),launchTrees:depart.tree-depart.full,
   rideM:fix(ride.at(-1).dist-prior.dist),speedBefore:ride.at(-1).v,stopToRafMs:fix(stop.raf-stop.time),stopSpeed:hold[0].v,stopM:hold[0].dist-ride.at(-1).dist,
   heldFrames:hold.length,heldSteps:sum(hold.map(x=>x.steps)),wheelChecks:ride[36].heads-ride[4].heads,bodyChecks:ride[36].shapes-ride[4].shapes};
 const prior69={source:'P0-73 archived A on the identical 69 launcher. Counts and state only. Excluded from timing.',compare,original,current};
 save('web.json',{status:'HOLD',scope:'First 24 common recall frames after 5 initial frames. Browser frame = elapsed in callback, next RAF = next timestamp minus current.',
   failure:'Initial baseline browser target crashed during recall. No timing from this attempt.',browser:candidate.browser,engine:candidate.start.engine,
   viewport:candidate.viewport,quality:0,columns:['steps','solves','trees','worldReads','frameUs','nextRafUs','simUs','rapierUs','renderUs','draws','triangles'],
   runs,pooled,controls,steady,prior69});
 console.log(JSON.stringify({pooled,controls,prior69}));
}
if(mode==='diagnostic'){
 const p=json('probeA').inspect76;
 assert.deepEqual(p.topology,{map:3406,total:21793,bodies:1414,actors:[1,2]});
 assert.equal(p.roster.length,3);assert(p.roster.every(x=>x.enabled&&!x.sensor&&x.type===2&&x.shape===1&&x.parts===1));
 const data={status:'HOLD',topology:p.topology,roster:p.roster};
 const branch=(id,fn)=>['A','B'].map(arm=>{
  const r=json(id+arm);verify(r,arm);return fn(r,arm);
 });
 const full=branch('oracle',(r,arm)=>{
  const d=r.inspect76,s=r.samples.slice(686,1377);
  assert.equal(r.state67,json('A1').state67);assert.deepEqual(r.audit67,json('A1').audit67);
  assert(s.every(x=>x.phase==='calling'&&x.active===106&&x.outers===1&&!x.fallback));
  const all=Object.values(d.queries),logical=sum(all.map(a=>a.reads)),world=sum(all.map(a=>a.world)),hits=sum(all.map(a=>a.hit));
  assert.deepEqual([logical,hits],[506886,228972]);
  return {arm,ticks:s.length,logical,world,hits,otherPipelineReads:sum(s.map(x=>x.reads))-world,worldByKind:d.queries,
    signature:d.trace,occupiedOrder:d.order,counts:d.counts,direct:d.local,contactHash:r.audit67.pairHash};
 });
 const [a,b]=full;
 assert.equal(a.signature,b.signature);assert.equal(a.occupiedOrder,b.occupiedOrder);assert.deepEqual(a.counts,b.counts);
 assert.equal(a.otherPipelineReads,2);assert.equal(b.otherPipelineReads,2);
 assert.equal(a.world-b.world,b.direct.broad+b.direct.fine-b.direct.ties);
 assert.equal(b.direct.broadTests+b.direct.fineTests,35012);
 assert.equal(b.direct.ties,383);assert.equal(b.worldByKind['east/fine'].world,383);
 for(const k in a.worldByKind){const x=a.worldByKind[k],y=b.worldByKind[k];assert(x.reads===y.reads&&x.hit===y.hit);if(!k.includes('/'))assert.deepEqual(x,y)}
 data.calls=full;
 function cause(k){
   const name=k.includes('Object.prepareFixed')?'prepare':k.includes('Physics.tailSweep')?'tail':
     k.includes('Physics.surface')?'feet':k.includes('recall (')?'platform':
     k.includes('m02-s43-carrier.ts')?(k.includes('intersectionWithShape')?'carrierOccupancy':'carrierRail'):
     k.includes('hardware (')?'dispatchOccupancy':null;
   assert(name,k);return name;
 }
 const at=branch('attr',(r,arm)=>{
   const d=r.inspect76;assert.equal(r.ticks,1346);
   assert.deepEqual(r.samples.map(row),json(arm+'1').samples.slice(0,1346).map(row));
   assert.deepEqual(d.rows.map(x=>x[0]),Array.from({length:630},(_,i)=>717+i));
   assert(r.samples.slice(716).every(x=>x.trees===1));
   return {arm,state:r.state67,occupancy:d.order,rows:d.rows,forcing:d.forcing,tests:r.end72.tests};
 });
 assert.equal(at[0].state,at[1].state);assert.equal(at[0].occupancy,at[1].occupancy);
 assert.equal(at[1].tests.length,4);assert(at[1].tests.every(t=>t.original&&t.active===7784&&t.buffers.every(Boolean)));
 const flow={},counts=[{},{}],leaf=[{},{}],inc=(x,k)=>x[k]=(x[k]??0)+1;
 for(let i=0;i<630;i++){
  const cells=at.map((v,j)=>{const [t,s]=v.rows[i],c=cause(s);assert.equal(t,717+i);
    inc(counts[j],c);inc(leaf[j],s.split(' | ')[0]);return c});
  inc(flow,cells.join(' -> '));
 }
 data.forcing={window:[717,1346],flow,counts,leaf,stacks:at.map(v=>v.forcing),
   postWindowTests:at[1].tests,order:at[0].occupancy};
 assert.equal(flow['prepare -> prepare'],130);assert.equal(flow['prepare -> carrierRail'],234);
 assert.equal(flow['prepare -> carrierOccupancy'],92);assert.equal(flow['prepare -> dispatchOccupancy'],8);
 data.samples=['oracleA','oracleB'].map(n=>json(n).inspect76.samples);
 for(const k in data.samples[0])for(const f of ['changed','points'])assert.deepEqual(data.samples[0][k][f],data.samples[1][k][f]);
 const hazard=branch('hazard',(r,arm)=>{
   const e=r.end72;assert(r.ticks===974&&e.at===965&&e.emergencyAt===966&&e.haltAt===967&&e.arm==='emergency');
   assert(e.speed===e.readback&&e.speed>2&&e.v===0&&e.bodiesStill&&e.advance===0&&e.permitDelta===0&&e.held===9&&e.receiver&&e.ground&&!e.door);
   assert(e.details.occupants===2&&e.details.rejected&&e.details.goal===0&&e.details.stage==='dock'&&e.details.externalHit&&e.details.hazardSolid&&e.details.parts===21794&&e.details.localRejected);
   assert.equal(e.reason,'route-blocked-or-storage-full');assert.deepEqual(e.buffers,[true,true]);
   assert.deepEqual(r.samples.slice(0,965).map(row),json('A1').samples.slice(0,965).map(row));
   assert(r.samples.slice(965).every(x=>x.phase==='hold'&&x.dist===r.samples[964].dist&&!x.door&&!x.lock&&!x.ls&&x.cap&&x.ground));
   if(arm==='B')assert.deepEqual(e.details.checks,{fourthVehicle:true,intrusion:true,identity:true,roster:true});
   return {variant:arm,state:r.state67,route:hash(r.samples.map(row)),...e};
 });
 assert.equal(hazard[0].state,hazard[1].state);assert.equal(hazard[0].route,hazard[1].route);
 data.hazard=hazard;
 save('diagnostics.json',data);
 console.log({flow,counts,leaf,hazard:hazard[1]});
}
