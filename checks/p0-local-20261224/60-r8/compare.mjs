import assert from 'node:assert/strict';
import {resolve,dirname,join} from 'node:path';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const folder=dirname(fileURLToPath(import.meta.url)),runs=resolve(process.argv[2]);
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const json=p=>JSON.parse(readFileSync(p,'utf8')),ref=json(join(folder,'overlay.json'));
const read=(dir,key='private')=>json(join(runs,dir,key+'.json'));
const dest=process.argv[3]?resolve(process.argv[3]):runs;
const save=(name,x)=>writeFileSync(join(dest,name+'.json'),JSON.stringify(x,null,2)+'\n',{flag:'wx',mode:0o600});
const withoutMeter=({samples,source,test,overlay,raw60,farRay,...r})=>r;
const stable=({extra,masked,count,simMs,stepMs,solveMs,rebuildMs,...s})=>s;
const range=a=>[Math.min(...a),Math.max(...a)];
const round=x=>Number(x.toFixed(3));
function compare(a,b,{off=false}={}){
  assert.equal(a.source,off?ref.candidate:ref.before);assert.equal(b.source,ref.candidate);
  assert.equal(a.samples.length,a.ticks);assert.equal(b.samples.length,b.ticks);
  assert.deepEqual(withoutMeter(a),withoutMeter(b));
  let peak=0;
  const points=[];
  for(let i=0;i<b.ticks;i++){
    const x=a.samples[i],y=b.samples[i];
    assert.equal(y.tick,i+1);
    peak=Math.max(peak,Math.hypot(...y.pos.map((v,k)=>v-x.pos[k])));
    assert.deepEqual(stable(y),stable(x),'changed state at tick '+y.tick);
    assert(!x.extra&&y.extra&&x.masked+y.extra.masked===y.masked);
    assert(y.extra.masked>=0&&y.extra.masked<=y.extra.registered-y.extra.revoked);
    if(y.bypass>(b.samples[i-1]?.bypass??0))assert.equal(y.masked,0);
    points.push([x.masked,y.masked,y.extra.masked,y.active,y.count]);
  }
  const g=b.guards.guard;
  assert.equal(g.vehicles,5);assert.equal(g.lifts,2);assert.equal(g.bodies,1414);assert.equal(g.dynamics,18);
  assert(b.bootstrap.buffers.length===2&&b.bootstrap.buffers.every(Boolean));
  assert(peak===0&&b.path.noRescueWarp&&b.path.worldSteps===b.ticks);
  return {steps:b.ticks,trace:b.path.trace,maxDeltaM:peak,events:b.events.length,
    contacts:b.contacts.length,healthMin:Math.min(...b.samples.map(s=>s.health)),worldRange:range(points.map(p=>p[4])),
    newSleeping:range(points.map(p=>p[2])),oldSleeping:range(points.map(p=>p[0])),combined:range(points.map(p=>p[1])),
    last:b.samples.at(-1).extra,forgeRange:range(points.map(p=>p[3])),rebuilds:b.samples.at(-1).full,
    firstFallback:b.firstFallback??null,stepCountsSHA:sha(points)};
}
const off=read('disabled-audit'),on=read('enabled-audit'),audit=compare(off,on,{off:true});
assert.equal(on.farRay,true);assert.equal(on.raw60.length,13);assert.equal(off.raw60.length,13);
const raw=on.raw60.map((r,i)=>{
  const {enabled:n,extra:k,checks,...same}=r;
  assert.deepEqual(off.raw60[i],{...same,enabled:n+k,extra:0,checks:0});
  assert.equal(k,on.samples[r.tick-1].extra.masked);
  assert.equal(checks,k*44);
  return {...same,enabledOff:n+k,enabledOn:n,extra:k,checks};
});
assert.equal(raw[2].tick,24);assert.equal(raw[2].enabledOn,7110);assert.equal(raw[2].enabledOff,7922);
assert.equal(raw[4].tick,40);assert.equal(raw[4].old,4670);assert.equal(raw[4].extra,603);
assert.equal(raw[7].extra,603);assert.equal(raw[8].extra,730);
audit.samples=raw;audit.checks=raw.reduce((a,r)=>a+r.checks,0);
audit.remoteHit=true;
const ride=[read('base-ride'),read('on-ride')],coach=compare(...ride);
assert(coach.steps===5037&&coach.firstFallback?.why==='dock55-owner'&&coach.firstFallback.tick===1379);
const b=ride[1];assert(b.trips.same&&b.trips.unchangedMine&&b.trips.peakGap<.001);
const event=id=>b.events.find(e=>e.s===id);
const steps=['called','opened','inside-refused','seated','east-end','back-same-train','stand-40',
 'plate-refused','plate-clear','same-car-reentry','world-out','ordinary-reload'];
assert(event('ordinary-reload').reopened&&event('plate-refused').hits.includes('avatar'));
assert(b.samples.slice(0,1378).every(s=>s.extra.masked>0&&!s.bypass));
assert(b.samples.slice(1378).every(s=>s.masked===0&&s.active===7784));
Object.assign(coach,{coachTrace:b.path.coachTrace,occupiedM:round(b.trips.occupiedM),
  peakGap:b.trips.peakGap,locked:b.trips.lockedTicks,peakBodyM:round(b.trips.peakBody),standDriftM:event('stand-40').driftM,
  markers:Object.fromEntries(steps.map(k=>[k,event(k).tick])),preDoorExtra:range(b.samples.slice(0,1378).map(s=>s.extra.masked))});
const lane=(side,id,i=1)=>read('serial/'+side+'-'+id+'-'+i);
const runsFor=id=>['base','on'].map(side=>[lane(side,id,1),lane(side,id,2)]);
const [ab,ba]=runsFor('cool'),[u,v]=runsFor('slope');
const surface=compare(ab[0],ba[0]);
assert.deepEqual(compare(ab[1],ba[1]),surface);
assert.deepEqual(ab[0].samples.map(stable),off.samples.map(stable));
assert.deepEqual(ba[0].samples.map(s=>s.extra),on.samples.map(s=>s.extra));
assert.deepEqual(ba[1].samples.map(s=>s.extra),on.samples.map(s=>s.extra));
assert.deepEqual(ab[0].samples.map(s=>s.masked),off.samples.map(s=>s.masked));
assert.deepEqual(ab[1].samples.map(s=>s.masked),off.samples.map(s=>s.masked));
assert.equal(surface.steps,279);assert(surface.firstFallback===null&&surface.healthMin===100);
const a=ba[0];
assert(a.samples.slice(135).every(s=>s.ground&&s.speed<.02&&s.active===106));
const dash=a.events.find(e=>e.s==='legal-dash');assert(dash.distanceM>2.8);
surface.dashM=dash.distanceM;
surface.firstRetire=a.samples.find(s=>s.extra.retired)?.tick;
assert.equal(surface.firstRetire,131);
const underground=compare(u[0],v[0]),s=v[0].slope;
assert.deepEqual(compare(u[1],v[1]),underground);
assert.equal(underground.steps,690);assert(underground.firstFallback===null&&s.checked===668&&s.exitRestorable);
assert.equal(s.spawn.layer,'L-2');assert.equal(s.finish.layer,'L-1');
assert.deepEqual(s.offGround.map(x=>[x.tick,x.recovered]),[[599,601],[600,601]]);
Object.assign(underground,{start:s.spawn.layer,finish:s.finish.layer,metres:round(s.metres),rise:round(s.rise),
  stepsOnCourse:s.checked,offGround:[599,600],groundRestored:601,continuousGround:s.strictGround,exitRestorable:s.exitRestorable});
const fault=compare(read('base-raw'),read('on-raw'));
assert(fault.steps===27&&fault.firstFallback.tick===25&&fault.firstFallback.why==='query56-player-edit');
assert(read('on-raw').samples.slice(24).every(x=>x.masked===0&&x.active===7784));
const gameplay={from:ref.before,to:ref.candidate,web:ref.webReference,surface,underground,coach,audit,fault,
  uniqueGameplaySteps:surface.steps+underground.steps+coach.steps};
save('gameplay',gameplay);
function quantile(rows,key){
  const ordered=rows.slice().sort((a,b)=>a[key]-b[key]),q=p=>round(ordered[Math.ceil(ordered.length*p)-1][key]);
  assert(ordered.every(x=>Number.isFinite(x[key])&&x[key]>=0));
  const hi=ordered.at(-1);
  return [q(.5),q(.95),round(hi[key]),hi.tick,hi.run];
}
const windowOf=(reports,lo,hi)=>{
  const set=reports.flatMap((r,i)=>r.samples.slice(lo-1,hi).map(s=>({...s,run:i+1})));
  assert.equal(set.length,(hi-lo+1)*reports.length);
  return {n:set.length,worldStep:quantile(set,'stepMs'),solver:quantile(set,'solveMs'),simulation:quantile(set,'simMs'),
    solverMask:range(set.map(x=>x.masked)),extra:range(set.map(x=>x.extra?.masked??0)),
    maskedAtStepPeak:set.reduce((a,b)=>a.stepMs>b.stepMs?a:b).masked};
};
const pair=(x,y,lo,hi)=>({ticks:[lo,hi],base:windowOf(x,lo,hi),on:windowOf(y,lo,hi)});
const timing={from:ref.before,to:ref.candidate,units:'ms, nearest rank',
  order:['base-cool-1','on-cool-1','on-cool-2','base-cool-2','base-slope-1','on-slope-1','on-slope-2','base-slope-2'],
  columns:['P50','P95','max','tickOfMax','runOfMax'],
  serial:{birth:pair(ab,ba,1,24),dash:pair(ab,ba,25,99),settling:pair(ab,ba,100,135),
    stationaryAfterDash:pair(ab,ba,136,279),surfaceAll:pair(ab,ba,1,279),
    slopeSetup:pair(u,v,1,22),slopeMovement:pair(u,v,23,690),slopeAll:pair(u,v,1,690)},
  surfaceRepeat:[0,1].map(i=>({dash:pair([ab[i]],[ba[i]],25,99),stationaryAfterDash:pair([ab[i]],[ba[i]],136,279)})),
  slopeRepeat:[0,1].map(i=>pair([u[i]],[v[i]],23,690)),
  rideNonIsolated:{approach:pair([ride[0]],[ride[1]],25,686),call:pair([ride[0]],[ride[1]],687,1378),
    door:pair([ride[0]],[ride[1]],1379,1379),fallback:pair([ride[0]],[ride[1]],1379,5037),all:pair([ride[0]],[ride[1]],1,5037)}};
save('timing',timing);
console.log(JSON.stringify({steps:gameplay.uniqueGameplaySteps,rawChecks:audit.checks,preDoor:coach.preDoorExtra,slope:underground.newSleeping}));
for(const [k,t] of Object.entries(timing.serial))console.log(k,'step',t.base.worldStep,'->',t.on.worldStep,'sim',t.base.simulation,'->',t.on.simulation);
