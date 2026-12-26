// Verify recorded diagnostics only, not hardware performance or a release decision.
import {readFileSync as read} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
const local=f=>JSON.parse(read(new URL(f,import.meta.url)));
const pkg=local('package-proof.json'),web=local('web-coach.json');
const sha=b=>createHash('sha256').update(b).digest('hex');
function old(file,pinned){
 if(!process.argv[2])return;
 const b=read(join(resolve(process.argv[2]),file));assert.equal(sha(b),pinned);return JSON.parse(b);
}
function identity(x){
 assert.equal(x.web,pkg.build);assert.equal(x.launcher,pkg.launcherSHA);
 assert.equal(x.entry,web.entry.origin);
}
function queue(x){
 assert(x.engine.includes('SwiftShader')&&x.khr&&x.warm&&x.terrain);
 assert.deepEqual([x.queue.state,x.queue.links,x.queue.ready,x.queue.pending],['complete',28,28,0]);
}
const turn=local('turn.json'),t=turn.gl,g=turn.guards;
identity(turn);queue(turn);
assert(g.pins.every(Boolean)&&g.closed&&g.oldSlotAbsent&&g.checked&&g.offline&&!g.errors);
assert.deepEqual([g.forge,g.regions,g.total,g.active,g.bones,g.clips],[52211,10,7784,106,65,28]);
assert.equal(turn.quality,1);assert.deepEqual(turn.size,[1280,720]);assert.equal(turn.style,'prefix');
assert.equal(turn.backend,'khr');assert(!turn.adaptive&&!turn.flow&&!turn.shake&&!turn.blur);
assert.equal(turn.moves.length,3);assert.deepEqual(turn.moves.map(x=>x[1]),[65,130,195]);
assert.deepEqual(turn.moves.map(x=>x[14]),[0,0,0]);assert.deepEqual(turn.moves.map(x=>x[15]),[2,6,18]);
assert.equal(t.links,133);assert.equal(t.programLogs,t.linkChecks);assert.equal(t.shaderLogs,2*t.programLogs);
assert.equal(t.programLogs,131);assert.equal(t.prelinks,28);assert.equal(t.failed+t.nonemptyLogs+t.shaderMessages,0);
assert.equal(t.prelinks+t.startupLinkCount,t.links);
const used=turn.programs.filter(p=>p[7]!==null);
assert.equal(used.length,26);assert.equal(turn.programs.length,28);
assert.equal(new Set(turn.programs.map(p=>p[0])).size,28);
assert(turn.programs.every(p=>p[6]!=null&&p[3]>=turn.timing.ready&&p[6]>=p[3]));
assert(used.every(p=>p[10]&&p[6]<p[8]-p[9]));
assert.equal(used.length+t.startupLinkCount,t.programLogs);
const b=old('trace-65.json','4def3943e55d954ab106b0eceb9a1e7397f30fca6831916db64be346981d5ec5');
if(b){
 const keys=v=>v.programs.map(p=>p[0]).sort();
 assert.deepEqual(keys(turn),keys(b));
 assert(used.every(p=>b.programs.some(q=>p[0]===q[0]&&p[1]===q[1]&&p[11]===q[11]&&p[13]===q[13])));
}
console.log('PASS actual GL logs and readiness',t.programLogs,t.shaderLogs,used.length,'used of',turn.programs.length);
if(process.argv[3]==='--turn')process.exit(0);
const a=local('spawn.json');identity(a);queue(a);
assert(a.smoke&&a.offline&&a.legacyAbsent&&a.closed&&!a.fallback&&!a.errors.length);
assert.equal(a.version,'69');assert.equal(a.quality,2);assert.deepEqual(a.size,[640,360]);
assert.deepEqual([a.pins,a.forge,a.regions,a.services,a.schema,a.bones,a.clips],[2,52211,10,3,2,65,28]);
const before=old('motion-65.json','bc6a29a9c9a7722674fcdf68c13b532c79d3bfa37fbdbd93768c70f0ab1388f2');
const pick=r=>[r.label,r.i,r.steps,r.ground,r.anim,r.action,r.metres,r.scan,r.reused];
for(const [i,r] of a.rows.entries()){
 assert(r.steps===6&&r.active<7784&&r.scan===232*r.steps&&r.reused===1182*r.steps&&r.draw>0&&r.tri>0);
 if(i){const prev=a.rows[i-1];assert(r.owner===prev.owner+r.steps&&r.serial===prev.serial+1&&r.prevRAF===prev.nextRAF)}
}
for(const seg of a.segments){
 const rows=a.rows.filter(r=>r.label===seg.label);
 assert.equal(rows.length,seg.frames);assert.equal(rows.reduce((n,x)=>n+x.steps,0),seg.steps);
 assert.equal(rows.at(-1).metres,seg.metres);assert.equal(rows.at(-1).rise,seg.rise);
 assert.equal(rows.at(-1).active,seg.endActive);
}
const segment=name=>a.segments.find(x=>x.label===name);
assert(segment('first').metres>2.8&&segment('repeat').metres>.5);
assert(segment('walk').metres>1&&segment('walk').ground);
assert(segment('flight').metres>3&&segment('flight').rise>3&&!segment('flight').ground);
if(before){
 // Align recorded gestures by their label and within-gesture frame. Keep phase and millimetre differences explicit.
 assert.equal(a.rows[0].owner-before.rows[0].owner,6);assert.equal(before.rows.length-a.rows.length,1);
 assert.equal(a.rows.at(-1).owner,before.rows.at(-1).owner);
 const deltas=[];
 for(const r of a.rows){
   const q=before.rows.find(x=>x.label===r.label&&x.i===r.i);assert(q);
   assert.deepEqual(pick(r),pick(q));
   if(r.rise!==q.rise||r.active!==q.active)deltas.push([r.label,r.i,q.rise,r.rise,q.active,r.active]);
 }
 assert.deepEqual(deltas,[['first',2,-.303,-.304,1181,1181],['recover',11,-.001,-.001,2119,106],['walk',2,-.368,-.369,106,106]]);
 assert.deepEqual(before.rows.filter(x=>!a.rows.some(r=>x.label===r.label&&x.i===r.i)).map(x=>[x.label,x.i]),[['recover',12]]);
 const endpoints=v=>v.segments.map(r=>[r.label,r.metres,r.rise,r.ground,r.endActive]);
 assert.deepEqual(endpoints(a),endpoints(before));
 console.log('65/69 movement differences by segment',deltas);
}
console.log('PASS fresh meadow, sampled movement, Q and flight',a.rows.length,'frames',a.rows.reduce((n,r)=>n+r.steps,0),'steps');
if(process.argv[3]==='--spawn')process.exit(0);
const stopped=local('first-open.json'),oldOpen=stopped.milestones;
assert(stopped.status==='STOPPED_WRONG_METER'&&stopped.web===pkg.build);
assert(oldOpen.opened.parts-oldOpen.arrived.parts===15&&oldOpen.opened.bodies===oldOpen.arrived.bodies);
assert(oldOpen.arrived.active===106&&oldOpen.opened.active===106&&oldOpen.opened.door&&oldOpen.opened.fixed);
assert(!oldOpen.opened.opens&&stopped.timing.trusted&&stopped.timing.clickTrusted&&stopped.timing.nextReady);
assert(stopped.timing.enabledAt>=stopped.timing.nextRAF&&stopped.timing.followingRAF>stopped.timing.enabledAt);
const s=local('station.json');identity(s);
assert(s.fresh&&s.syntheticPlatformFrom==='65-ride'&&s.start.engine.includes('SwiftShader')&&s.start.quality===0);
assert(s.start.offline&&s.start.copy&&s.start.legacy===8&&s.protectedKeys===8&&!s.errors.length);
assert(s.start.receiver&&s.start.ground&&s.start.unselected&&s.start.visible&&s.start.canCall&&s.start.platform);
assert(s.arrive.first==='calling'&&s.arrive.peak>0&&s.arrive.legs===1&&s.arrive.ready&&s.arrive.speed===0&&s.arrive.zone==='platform'&&s.arrive.brake==='brake');
assert(s.version==='69'&&s.assets>0&&s.start.active===106&&s.arrive.active===106);
assert(s.arrive.steps===s.arrive.frames*6&&s.arrive.frames>0&&s.arrive.permitted>0);
assert(s.checks.allPinned&&s.checks.fullFallbacks===0&&s.checks.bodyDelta===0);
assert(s.checks.colliderDelta===15&&s.checks.rebinds===2&&s.checks.blocked===2);
assert.deepEqual(s.checks.active,[106]);
assert(s.rows.length===13&&s.rows.every((v,i)=>!i||v.frame>s.rows[i-1].frame));
const row=Object.fromEntries(s.rows.map(r=>[r.label,r]));
assert.deepEqual(Object.keys(row),['arrived','opened','aisle','inside-refused','window','seated','seated-guard','stood','doorway','plate','plate-refused','safe','retracted']);
assert(row.opened.door&&row.opened.fixed&&row.opened.opens===1&&row.opened.coachCount===15&&row.opened.rebinds===1);
assert.equal(row.opened.parts-row.arrived.parts,15);
assert(row.aisle.cabin&&row.window.cabin&&row['inside-refused'].door&&row['inside-refused'].blocked===1);
assert(row.seated.seat==='seated'&&!row.seated.capsule&&!row['seated-guard'].queue&&row['seated-guard'].seat==='seated');
assert(row.stood.ground&&row.stood.cabin&&row.stood.capsule&&row.stood.seat==='walk');
assert(row.plate.deck&&row['plate-refused'].door&&row['plate-refused'].blocked===2&&row.safe.deck);
assert(!row.retracted.door&&!row.retracted.fixed&&row.retracted.closes===1&&row.retracted.rebinds===2&&row.retracted.refusals===2&&row.retracted.parts===row.arrived.parts);
assert.deepEqual(s.moves.map(m=>m.target),['aisle','window','doorway','plate','safe']);
assert(s.moves.every(m=>m.ground&&m.residualMm<135&&m.displacementMm>150&&m.pushes.length>0&&m.pushes.every(([k,f])=>/^Key[WASD]$/.test(k)&&f>0)));
const frames=s.frames.map(v=>Object.fromEntries(s.columns.map((k,i)=>[k,v[i]])));
assert(new Set(s.columns).size===s.columns.length&&s.frames.every(v=>v.length===s.columns.length));
assert(frames.length>10&&frames.length<1500);
for(const [i,r] of frames.entries()){
 assert(r.steps===r.solves&&r.active===106&&r.bodies===row.arrived.bodies&&r.pinned&&r.draw>0&&r.tri>0&&r.mineEpoch===0);
 assert(r.door===r.fixed&&r.coachCount===(r.door?15:1)&&r.blocked===r.refusals);
 assert(r.epoch===(r.door?1:r.frame<row.opened.frame?0:2));
 if(i){const prev=frames[i-1];assert(r.step-prev.step===r.steps&&r.frame===prev.frame+1&&r.tree>=prev.tree)}
}
for(const item of s.rows){
 const f=frames.find(r=>r.frame===item.frame);assert(f,item.label);
 for(const key of s.columns)assert.equal(f[key],item[key],item.label+' '+key);
 assert(!item.fallback&&item.pinned&&item.phase==='docked');
}
assert.equal(frames.length,s.checks.frames);
assert.equal(frames.filter(r=>r.door).length,s.checks.openFrames);
assert.equal(frames.reduce((n,r)=>n+r.steps,0),s.checks.steps);
assert.equal(s.checks.steps,s.checks.solves);
assert.equal(frames.reduce((n,r)=>n+r.solves,0),s.checks.solves);
const step=s.timing.nextStep;
assert(frames.some(r=>r.step===step&&r.door&&r.fixed&&r.active===106&&r.steps===s.timing.nextSteps));
const x=s.timing;
assert(x.trusted&&x.clickTrusted&&x.dispatch>=0&&x.clickStart>=x.dispatch&&x.clickEnd>=x.clickStart);
assert(x.nextRAF>=x.clickEnd&&x.followingRAF>x.nextRAF&&x.enabledAt>=x.nextRAF);
assert(x.nextReady&&x.nextActive===106&&x.nextStep-x.initialStep===x.nextSteps);
assert(x.nextCPU>=x.nextSim&&x.nextSim>=x.nextRapier&&x.nextRender>0);
console.log('PASS production Web, synthetic platform, trusted open, full stationary boarding loop',s.checks,x);
