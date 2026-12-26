// Independent replay of the public numeric checks. No browser, private tree, game, local storage or network.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=k=>readFileSync(new URL(k,import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const load=k=>JSON.parse(read(k+'.json'));
const data=Object.fromEntries(['receipts','native-ABBA','web-ABBA','route','history','residual','faults'].map(k=>[k,load(k)]));
const near=(a,b,d=.0011)=>assert(Math.abs(a-b)<d);
const sum=(rows,i)=>rows.reduce((n,r)=>n+r[i],0);
const source69='87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f',source72='c00e9c8e2dae55065ae75fa74569572ba42495416d79825c020c863b0a35baf0';
function verify(d){
 const r=d.receipts,N=d['native-ABBA'],W=d['web-ABBA'],t=d.route,f=d.faults;
 assert.equal(r.on.patch,sha(read('trip-on-69.patch')));assert.equal(r.on.bytes,read('trip-on-69.patch').length);
 assert(r.on.flags===35&&r.on.on67&&r.on.on72&&r.on.buildSource===source72&&r.on.forwardAndInverse);
 assert(r.off.buildSource===source69&&r.off.sameWebBytesByName===100&&r.off.completeRollback&&!r.off.on72&&r.off.on67);
 assert(r.gateOnly.buildSource===source72&&!r.gateOnly.on72&&r.gateOnly.sameWebBytesByName<100);
 assert(r.on.manifest.sha256===r.package.build&&r.package.web===100&&r.package.runtime===17&&r.package.files===129);
 assert(r.build.scope===30&&r.build.rejectedBeforeRead===6&&r.build.typecheck);
 for(const x of [N,W,t,f,d.history,d.residual])assert.equal(x.status,'HOLD');
 for(const p of [N,W])assert.deepEqual(p.runs.map(x=>x.arm),['A','B','B','A']);
 const original=N.runs[0];
 for(const row of N.runs){
  const b=row.arm==='B',a=row.series,steady=a.slice(30,222);
  assert(row.source===(b?source72:source69)&&row.ticks===1932&&row.gateChecks===288&&row.legacy===8&&row.penetrations===0);
  assert(row.physical===original.physical&&row.state===original.state&&row.coach===original.coach);
  assert(row.firstFallback.tick===(b?1903:1645)&&row.firstFallback.reason===(b?'dock55-unexpected-rbSetNextKinematicTranslation':'new-attachment'));
  assert(row.recall.steps===691&&row.recall.trees===681&&row.recall.active[0]===106);
  assert(row.steadyHeadChecks===27732&&row.steadyShapeChecks===4622);
  assert.equal(a.length,288);
  for(const [i,x] of a.entries()){
   const stop=i>=258;
   assert(x[0]===1645+i&&x[6]===(b&&!stop?106:7784)&&x[10]===+stop&&x[11]===0&&x[13]===26.9);
   assert(x[9]>=0&&x[9]<=1.18&&x[8]>0&&(!i||x[8]>=a[i-1][8]&&x[8]-a[i-1][8]<=.0197));
   if(stop)assert(!x[9]&&x[8]===a[257][8]&&x[7]>0);
   assert.deepEqual(x.slice(8,12),original.series[i].slice(8,12));
  }
  near(row.metres,4.148079);near(row.launch.solveMs,a[0][2]);near(row.brakeFirst.simMs,a[258][1]);
  assert(sum(steady,5)===192&&row.steady.trees===192&&row.steady.solves===192);
  for(const [i,key] of [[1,'simMs'],[2,'solveMs'],[3,'treeMs'],[4,'queryMs']])near(sum(steady,i)/192,row.steady[key]);
 }
 for(const [i,row] of W.runs.entries()){
  const b=row.arm==='B',a=row.series,w=a.slice(5),go=row.buttons.find(x=>x.name==='depart');
  assert.equal(row.web,b?r.on.manifest.sha256:r.off.manifest.sha256);
  assert(row.startFreshOffline&&row.errors===0&&row.quality===0&&/SwiftShader/.test(row.engine)&&row.originalKeys===8);
  assert(row.viewport.width===480&&row.viewport.height===300&&row.steps===row.solves&&row.route37SHA256===W.runs[0].route37SHA256);
  assert(go.trusted&&go.next>go.start&&go.before===106&&go.partsDelta===1&&go.after===(b?106:7784)&&go.clickToRafMs>=go.handlerMs);
  assert(a.length===37&&row.steady.frames===32&&row.steady.solves===192&&row.steady.indexes===192);
  for(const [j,x] of a.entries()){
   assert(x[2]===x[3]&&x[2]===6&&x[11]===(b?106:7784)&&x[12]===21809&&x[14]>0&&x[14]<=1.18);
   assert(x[15]===1&&x[16]==='seated'&&!x[17]&&x[18]&&!x[19]&&x[20]===0&&x[21]==='power'&&x[22]==='outbound');
   assert(x[24]==='through'&&x[25]>0&&x[26]>0&&(!j||x[0]===a[j-1][0]+1&&x[1]===a[j-1][1]+6));
   assert.deepEqual(x.slice(13,23),W.runs[0].series[j].slice(13,23));
  }
  assert(sum(w,2)===192&&sum(w,3)===192&&w.at(-1)[10]-a[4][10]===192);
  near(row.launch.solveMs,a[0][6]);near(row.launch.simMs,a[0][5]);
  near(32000/sum(w,4),row.steady.fps);near(sum(w,5)/192,row.steady.simMs);near(sum(w,6)/192,row.steady.solveMs);
  near(w.map(x=>x[4]).sort((x,y)=>x-y)[30],row.steady.rafP95);
  if(i!==2)assert(row.brake.hold==='user-stop'&&row.brake.metres===0&&row.brake.active[0]===7784&&row.brake.distanceBefore>3);
  else{
   const q=row.roundTrip;
   near(q.outM,18.73929);near(q.backM,18.73929);
   assert(q.eastStoppedLocked&&q.releaseReason==='trip72-transition'&&q.firstDockedStep===3294&&q.homePartCount===21808);
   assert(q.refusedTwice&&q.actualUnseal&&q.releaseGuard.releases===0&&q.safeExit&&q.endParts===21793&&q.exitSeat==='walk');
   assert(q.exitCapsule&&q.exitGround&&q.exitDeck&&!q.exitDoor&&q.movement.length===5&&q.movement.every(m=>m.ground&&m.residualMm<135));
   assert.equal(q.totalHeadChecks,t.travel.headChecks);assert.equal(q.totalShapeChecks,t.travel.shapeChecks);
  }
 }
 assert(t.source===source72&&t.worldSteps===4181&&t.solves===4181&&t.actualGateChecks===2202&&t.originalKeys===8&&t.noRescueWarp);
 assert(t.first1902Same&&!t.noFallback&&t.firstFallback.tick===3847&&t.firstFallback.why==='trip72-transition'&&t.solverBypass===334);
 assert(t.guard.owned===7784&&t.guard.vehicles===5&&t.guard.lifts===2&&t.solver.restored===3847&&t.lockedSolverMask[0]===6193);
 assert(t.stage.targets===8782&&t.stage.seals===1&&t.stage.releases===0&&t.stage.prewarms===2&&t.stage.reason==='transition');
 assert(t.doorOpenCollisionAudit.checks===8544&&!t.doorOpenCollisionAudit.penetrations&&!t.doorOpenCollisionAudit.ungrounded);
 for(const q of [t.sections.outbound,t.sections.inbound]){
  near(q.metres,18.73929);assert(q.maxCoachStepM<.024&&q.peakMps<=1.18&&q.solves===q.steps);
 }
 assert.deepEqual(d.history.runs.map(x=>x.firstFallback.tick),[2002,3847,3847]);
 assert(d.history.runs.every(x=>x.route===t.route&&x.walkOff&&x.keysPreserved===8));
 assert(d.residual.pendingM===0&&!d.residual.returnVectorAccepted&&!d.residual.stockRestAccepted&&
    d.residual.velocityVectorErrorMps>d.residual.requiredVectorErrorBelowMps);
 assert.deepEqual(f.runs.map(x=>x.name),['unknown','geometry','door','pose','speed','pin','occupied','owner','wrongzone']);
 assert.deepEqual(f.runs.map(x=>x.reason),['trip72-threshold','dock55-unexpected-coSetHalfExtents','dock55-unexpected-coSetEnabled',
  'dock55-unexpected-rbSetNextKinematicTranslation','trip72-dispatch','trip72-dispatch','trip72-dispatch','trip72-owner','trip72-dispatch']);
 assert(f.runs.every(x=>x.source===source72&&x.tick===1685&&x.activeBefore===106&&x.activeAfter===7784&&x.activeAtEnd===7784&&
  x.fullSteps===8&&x.locked&&x.legacy===8&&x.solves===1692));
}
verify(data);
const invalid=[
 d=>d.receipts.off.sameWebBytesByName--,d=>d.receipts.on.on67=false,d=>d.route.actualGateChecks--,
 d=>d.route.doorOpenCollisionAudit.penetrations++,d=>d.route.stage.releases++,d=>d.route.firstFallback.tick++,
 d=>d['native-ABBA'].runs[1].series[1][8]+=.1,d=>d['native-ABBA'].runs[2].series[100][13]++,
 d=>d['web-ABBA'].runs[1].series[7][11]=7784,d=>d['web-ABBA'].runs[1].series[7][17]=1,
 d=>d['web-ABBA'].runs[2].originalKeys--,d=>d['web-ABBA'].runs[2].steady.indexes--,
 d=>d['web-ABBA'].runs[2].series[2][3]--,d=>d['web-ABBA'].runs[2].roundTrip.safeExit=false,
 d=>d.faults.runs[0].activeAfter=106,d=>d.faults.runs[6].reason='',d=>d.residual.returnVectorAccepted=true
];
for(const mutate of invalid){const d=structuredClone(data);mutate(d);assert.throws(()=>verify(d),assert.AssertionError)}
console.log('Verified HOLD, four native and four production runs, nine guard faults, '+invalid.length+' altered evidence records refused.');
