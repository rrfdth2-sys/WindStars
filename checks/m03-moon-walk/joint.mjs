// Compare identical service configurations first. Separately record every
// difference between the isolated train and the full three-service host.
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const [dir,option]=process.argv.slice(2);
assert(/^private\/[a-z0-9-]+$/.test(dir));
assert(option===undefined||option==='--pairs');
function input(name){
  const bytes=read(dir+'/'+name+'.json'),result=JSON.parse(bytes);
  const file=read(dir+'/'+name+'.trace'),raw=JSON.parse(file);
  assert.equal(sha(JSON.stringify(raw)),result.trace);
  assert.equal(raw.length,result.ticks);assert.deepEqual(file,Buffer.from(JSON.stringify(raw)+'\n'));
  return {name,bytes,result,file,raw};
}
const a=input('joint-on'),s=input('silver-on');
const allEqual=a.file.equals(s.file);
// Preserve the original exact cross-host condition as an independent exit.
if(!option){
  if(!allEqual){console.error('HOLD: three-service and single-service traces differ');process.exit(1)}
  console.log('Exact cross-host trajectory match');process.exit(0);
}
const strict=spawnSync(process.execPath,[fileURLToPath(import.meta.url),dir],{encoding:'utf8'});
assert.equal(strict.signal,null);assert.equal(strict.status,allEqual?0:1);
if(!allEqual)assert.equal(strict.stderr.trim(),'HOLD: three-service and single-service traces differ');
const checked=['pin','source','which','service','station','fixture','step','blockers','body','post','railSource',
  'init','pavilion','walk','stops','regions','air','faults','maxAbsFloorGapM','minimumOverheadM','snaps','ticks',
  'controls','trace','sample','boot','roster','start','end','reseated','interlocks','sameCollider','replay'];
function pair(on,off,owner){
  const r=on.result,q=off.result;
  assert.equal(r.mode,'on');assert.equal(q.mode,'off');
  assert.equal(r.owner,owner);assert.equal(q.owner,owner);assert.equal(r.which,'silver');
  assert(on.file.equals(off.file),'ON/OFF trace mismatch for '+on.name);
  for(const k of checked)assert.deepEqual(r[k],q[k],k);
  assert.deepEqual(r.start,r.end);assert.deepEqual(r.start,r.reseated);
  assert(!r.air.length&&!r.faults.length&&r.sameCollider&&r.stops.every(v=>v.stand&&v.ground));
  assert(!q.markers.length&&!q.births.length&&!q.lod.length);
  assert.deepEqual(r.markers.map(m=>m[0]),['silver','moon','moon','silver']);
  assert.equal(r.births.length,2);for(const v of r.births)assert.deepEqual(v.before,v.after);
  assert.deepEqual(r.snaps[2].xyz,r.snaps.at(-1).xyz);
  assert.equal(r.snaps[2].cart,r.snaps.at(-1).cart);
  assert.equal(r.snaps.at(-1).rev,3);assert.equal(r.snaps.at(-1).phase,'ride');
  return {on:sha(on.bytes),off:sha(off.bytes),byteEqual:true,rawFile:sha(on.file),steps:r.ticks,trace:r.trace,
    controls:r.controls,metres:r.walk.metres,returnOffsetM:r.walk.deltaM,seat:r.snaps.at(-1).xyz};
}
function compare(x,y){
  assert.equal(x.raw.length,y.raw.length);
  const diff=[];
  for(const [i,[p,gapState,gap,head,leg,way]] of x.raw.entries()){
    const [q,state,other,top,target,direction]=y.raw[i];
    assert(gapState&&state);assert.deepEqual([head,leg,way],[top,target,direction]);
    const dx=p[0]-q[0],dy=p[1]-q[1],dz=p[2]-q[2],dist=Math.hypot(dx,dy,dz);
    if(dist||gap!==other)diff.push({i,leg,way,three:p,single:q,dist,xz:Math.hypot(dx,dz),y:Math.abs(dy),ray:Math.abs(gap-other)});
  }
  const max=k=>diff.length?diff.reduce((a,b)=>a[k]>=b[k]?a:b):null;
  return {labels:'Zero-based fixed steps. Distances in metres. XYZ and centre ray may differ. Contact, overhead, targets and directions are checked every step.',
    equal:x.file.equals(y.file),sameControls:x.result.controls===y.result.controls,
    differentSteps:diff.length,identicalPrefix:diff[0]?.i??x.raw.length,
    targets:[...new Set(diff.map(v=>v.way+'/'+v.leg))],first:diff[0],last:diff.at(-1),
    max3D:max('dist'),maxXZ:max('xz'),maxY:max('y'),maxRay:max('ray')};
}
const b=input('joint-off'),t=input('silver-off'),u=input('fixed-on'),v=input('fixed-off');
const pairs={joint:pair(a,b,'joint'),single:pair(s,t,'silver'),fixed:pair(u,v,'silver')};
const r=a.result,p=s.result,j=r.interlocks,f=u.result;
assert.equal(r.roster.length,3);assert(r.roster.every(x=>x[2]===0&&x[3]===0));
assert.deepEqual(r.roster.find(e=>e[0]===r.service),p.roster[0]);
assert(j.held&&!j.authorized&&!j.routeGrant&&j.shaftPrivate&&j.cap.hit>0&&j.cap.hit<1);
assert(j.forge.regions===10&&j.forge.endBuffers===2&&!j.forge.routable);
assert.equal(f.controls,r.controls);assert.equal(f.replay.source,r.trace);assert.equal(f.replay.single,p.controls);
for(const q of [p,f]){
  for(const k of ['pin','source','which','service','station','fixture','step','blockers','body','post','railSource','init','pavilion',
      'regions','air','faults','ticks','markers','lod'])assert.deepEqual(r[k],q[k],k);
  for(const [i,d]of r.births.entries())assert.deepEqual(d.result,q.births[i].result);
  const station=x=>x.stops.map(t=>[t.label,t.way,t.tick,t.stand,t.ground]);
  assert.deepEqual(station(q),station(r));
  const processRide=x=>x.snaps.map(({xyz,...rest})=>rest);
  assert.deepEqual(processRide(q),processRide(r));
  assert.deepEqual(r.snaps.at(-1),q.snaps.at(-1));
}
const cross={feedback:compare(a,s),sameInput:compare(a,u),recovered:f.replay,strict:{exit:strict.status,stderr:strict.stderr.trim()}};
assert.equal(cross.feedback.equal,allEqual);assert(cross.sameInput.sameControls);
const result={scope:'Original R20 three parked services, sealed Forge and yard, synthetic first platform, fixed-step physics. No renderer. Same-input replay uses the three-service directions on the single-service host.',
  init:r.init,pavilion:r.pavilion,on:pairs.joint.on,off:pairs.joint.off,single:pairs.single.on,rawStepEquality:allEqual,
  checked,pairs,cross,controls:r.controls,trace:r.trace,ticks:r.ticks,walk:r.walk,
  roster:r.roster,interlocks:r.interlocks,markers:r.markers,boot:r.boot,atStart:r.start,atEnd:r.end,
  births:r.births.map(({result,...rest})=>rest),snaps:r.snaps,strict:'HOLD'};
write(dir+'/joint-parity.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log({pairs:Object.keys(pairs),ticks:r.ticks,exactCrossExit:strict.status,feedback:cross.feedback.max3D,
  fixed:cross.sameInput.max3D,release:result.strict});
