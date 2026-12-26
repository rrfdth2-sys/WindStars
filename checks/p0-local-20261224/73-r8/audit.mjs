// Verify measured aggregates without the private runtime. This is not a replay.
import './audit-native.mjs';
import {readFileSync as read} from 'node:fs';
import assert from 'node:assert/strict';
const load=file=>JSON.parse(read(new URL(file,import.meta.url)));
const abba=load('native-ABBA.json'),diag=load('diagnostics.json'),web=load('web.json');
const near=(a,b)=>assert(Math.abs(a-b)<.0011,JSON.stringify([a,b]));
const total=a=>a.reduce((s,x)=>s+x,0);
const p95=a=>a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*.95)-1];
function validate(d,w){
 assert.equal(d.status,'HOLD');assert.equal(w.status,'HOLD');
 const [a,b]=d.runs;assert.deepEqual(d.runs.map(x=>x.arm),['A','B']);
 assert.equal(a.digest,'5beccb4206f975a5b5a3136ebc7ea99ca55a37c11a639d6262bd6b56c7769271');
 assert.equal(a.digest,b.digest);assert.deepEqual(a.counts,b.counts);
 for(const x of [a,b]){
   assert.equal(x.route,abba.runs[0].route);
   assert.equal(total(Object.values(x.counts).map(c=>c.reads)),x.queries);
   assert.equal(total(Object.values(x.counts).map(c=>c.hits)),x.hits);
   assert(x.queries===789243&&x.hits===323323&&x.counts.intersectionWithShape.hits===46145);
 }
 const p=b.replay;
 assert(p.groups===258&&p.ticks===258&&p.used===2761&&p.replayed===p.used&&p.nonempty===348&&p.hits===20262);
 assert.equal(p.queries,abba.runs[0].outbound.reads-abba.runs[1].outbound.reads);
 const {trip:t,fault:f}=d,u=t.release,v=u.velocity;
 assert(t.mode.startsWith('72 HOLD')&&t.state==='0bf0784eef03d6bb758aa1f63c137945786bb8398027e4b19a22cf87ed9b3073');
 assert(t.route===t.referenceRoute&&t.route==='899c9ae0524529d57ea0f03554f04887aaa5d88e12e3f5c1ea48b7ae191fca1a');
 assert(t.ticks===4181&&t.locked===2202&&t.gateCount===t.locked&&t.liveForge===106&&t.keys===8&&!t.maxGap);
 assert(t.checked===8544&&t.airborne===0&&t.penetrations===0);assert.deepEqual(t.buffers,[true,true]);
 assert.deepEqual(t.phases,['calling','docked','outbound','east','inbound','docked']);
 for(const k of ['calling','outbound','inbound'])near(t.metres[k],18.73929);
 assert(t.replay.replayed===1387&&t.replay.ticks===140&&t.replay.queries===83296&&t.replay.hits===45567&&t.replay.nonempty===926);
 assert(t.stage.seals===1&&t.stage.releases===0&&u.tick===3847&&u.reason==='trip72-transition'&&u.active===7784);
 assert(!u.locked&&u.fixed&&u.door&&u.seat==='seated'&&u.parts===21808);
 assert(u.trace.length===110&&u.trace.at(-3)[0]==='stopped@156.11'&&!u.trace.at(-3)[1]);
 assert(v.returned&&v.i===0&&v.age===0&&v.tick===u.tick&&v.pendingM===0&&v.omega===0&&v.speed>.005&&v.estimated<.033);
 assert(v.delta>.00001&&Math.abs(v.delta-.003690608328041478)<1e-12);
 assert(Math.abs(Math.hypot(...v.readback.map((x,i)=>x-v.estimate[i]))-v.delta)<1e-12);
 assert(t.exit.ground&&!t.exit.door&&t.exit.cap&&t.exit.seat==='walk'&&t.exit.health===100&&t.exit.parts===21793);
 assert(f.tick===1685&&f.locked&&f.keys===8&&f.activeBefore===106&&f.activeAfter===7784&&f.reRead===7);
 assert(f.fullKnownSteps===8&&f.route===f.expected&&f.reason==='dock55-unexpected-coSetHalfExtents');
 assert.deepEqual(w.runs.map(r=>r.arm),['A','B']);const [x,y]=w.runs;
 assert(x.route===y.route&&x.emptyRoute===y.emptyRoute&&x.recall.reads===y.recall.reads&&y.steady.reads<x.steady.reads);
 assert.equal(x.steady.reads-y.steady.reads,abba.runs[0].steady.reads-abba.runs[1].steady.reads);
 assert.equal(x.recall.trees,631);assert.equal(y.recall.trees,631);
 assert(x.series.every((r,i)=>r[7]===y.series[i][7]&&r[8]===y.series[i][8]&&r[9]===y.series[i][9]));
 assert.deepEqual(x.series.flatMap((r,i)=>r[10]!==y.series[i][10]?[[i+1,r[10],y.series[i][10]]]:[]),[[12,720056,720020]]);
 for(const q of w.runs){
  const isB=q.arm==='B',s=q.steady,rows=q.series,m=q.controls;
  assert.equal(q.web,isB?abba.on.manifest.sha256:abba.inverse.manifest.sha256);
  assert.equal(q.launcher,isB?abba.launcher.launcherSHA:abba.launcher.baseLauncher);
  assert(q.fresh&&q.offline&&q.legacy===8&&!q.errors&&q.steps===q.solves&&q.quality===0&&/SwiftShader/.test(q.engine));
  assert(m.through&&m.sameSeat&&m.gateDelta===1&&m.allFramesSafe&&m.buffers===2&&!m.peakGap);
  assert(q.arrival.steps===696&&q.arrival.ready&&q.arrival.active===106&&q.recall.steps===630&&q.recall.solves===630);
  assert(q.depart.delta===1&&q.depart.before===106&&q.depart.after===7784&&q.depart.reason==='new-attachment'&&q.depart.trees===2);
  assert(q.launch.lock&&q.launch.active===7784&&q.launch.steps===6&&q.launch.rapierMs>0);
  assert(q.halt.priorV>1&&q.halt.locked&&q.halt.hold==='user-stop'&&q.halt.firstVelocity===0&&q.halt.advanceM===0&&q.halt.heldFrames>=6);
  for(const button of [q.depart,q.stop])assert(button.toRafMs>=button.handlerMs&&button.handlerMs>=0);
  assert.equal(rows.length,32);assert.equal(s.frames,rows.length);
  assert(rows.every(r=>r.length===13&&r[0]===6&&r[1]===6&&r[2]>0&&r[3]>0&&r[4]>0&&r[5]>0&&r[6]===6&&r[9]>0&&r[10]>0&&r[11]===7784&&!r[12]));
  const col=i=>rows.map(z=>z[i]),sum=i=>total(col(i));
  assert(s.steps===sum(0)&&s.solves===sum(1)&&s.reads===sum(5)&&s.trees===sum(6)&&s.heads===sum(7)&&s.body===sum(8));
  assert(s.steps===192&&s.trees===192&&s.heads===27732&&s.body===4622);
  near(s.wallMs,sum(2));near(s.simPerStep,sum(3)/192);near(s.rapierPerStep,sum(4)/192);
  near(s.drawMean,sum(9)/32);near(s.triMean,sum(10)/32);
  near(s.intervalP95,p95(col(2)));near(s.simFrameP95,p95(col(3)));
  for(const g of [s,q.recall]){
   near(g.physicsSeconds,g.steps/60);near(g.secondsPerRealSecond,g.physicsSeconds*1000/g.wallMs);
  }
 }
}
validate(diag,web);
const negatives=[
 d=>d.runs[1].digest='x',d=>d.runs[0].counts.castShape.hits++,d=>d.runs[1].replay.replayed--,
 d=>d.fault.activeAfter=106,d=>d.fault.reRead=0,d=>d.trip.gateCount--,d=>d.trip.stage.releases++,
 d=>d.trip.release.velocity.delta=0,d=>d.trip.release.trace.at(-3)[1]=true,d=>d.trip.exit.ground=false,
 (_,w)=>w.status='GO',(_,w)=>w.runs[1].steady.secondsPerRealSecond=1,(_,w)=>w.runs[1].series[1][5]++,
 (_,w)=>w.runs[1].series[0][6]--,(_,w)=>w.runs[0].halt.advanceM=1,(_,w)=>w.runs[0].controls.sameSeat=false,
 (_,w)=>w.runs[1].quality=1,(_,w)=>w.runs[1].depart.after=106,(_,w)=>w.runs[1].controls.buffers--
];
for(const corrupt of negatives){
 const d=structuredClone(diag),w=structuredClone(web);corrupt(d,w);assert.throws(()=>validate(d,w));
}
console.log('HOLD. Verified shadow results, 72 overlay, fault, both production runs and',negatives.length,'additional corruption checks.');
