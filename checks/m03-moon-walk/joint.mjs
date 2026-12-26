// Verify a three-service traversal against the single-service pair using raw step data.
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const [dir]=process.argv.slice(2);
assert(/^private\/[a-z0-9-]+$/.test(dir));
const input=(file)=>{const bytes=read(dir+'/'+file+'.json'),result=JSON.parse(bytes),
  raw=JSON.parse(read(dir+'/'+file+'.trace'));assert.equal(sha(JSON.stringify(raw)),result.trace);
  return {bytes,result,raw}};
const a=input('joint-on'),b=input('joint-off'),s=input('silver-on');
assert.deepEqual(a.raw,b.raw);assert.deepEqual(a.raw,s.raw);
const r=a.result,q=b.result,p=s.result,j=r.interlocks;
assert.equal(r.mode,'on');assert.equal(q.mode,'off');assert.equal(p.mode,'on');
assert.equal(r.owner,'joint');assert.equal(q.owner,'joint');assert.equal(p.owner,'silver');
assert.equal(r.roster.length,3);assert(r.roster.every(x=>x[2]===0&&x[3]===0));
assert.deepEqual(r.roster.find(e=>e[0]===r.service),p.roster[0]);
assert(j.held&&!j.authorized&&!j.routeGrant&&j.shaftPrivate&&j.cap.hit>0&&j.cap.hit<1);
assert(j.forge.regions===10&&j.forge.endBuffers===2&&!j.forge.routable);
const checked=['pin','source','which','service','station','fixture','step','blockers','body','post','railSource',
  'walk','stops','regions','air','faults','maxAbsFloorGapM','minimumOverheadM','snaps','ticks','controls','trace','sample'];
for(const k of checked){assert.deepEqual(r[k],p[k],k);assert.deepEqual(q[k],r[k],k)}
for(const k of ['boot','roster','start','end','reseated','interlocks'])assert.deepEqual(q[k],r[k],k);
assert.deepEqual(r.start,r.end);assert.deepEqual(r.start,r.reseated);
assert(!r.air.length&&!r.faults.length&&r.sameCollider&&q.sameCollider);
assert(!q.markers.length&&!q.births.length&&!q.lod.length);
assert.deepEqual(r.markers,p.markers);assert.deepEqual(r.lod,p.lod);
for(const [i,birth]of r.births.entries()){
  assert.deepEqual(birth.before,birth.after);assert.deepEqual(birth.result,p.births[i].result);
}
const result={scope:'R20 three actual parked services, sealed Forge and yard, synthetic first platform, original fixed-step physics. No renderer.',
  on:sha(a.bytes),off:sha(b.bytes),single:sha(s.bytes),rawStepEquality:true,checked,
  offline:'No network or old saves',controls:r.controls,trace:r.trace,ticks:r.ticks,walk:r.walk,
  roster:r.roster,interlocks:r.interlocks,markers:r.markers,boot:r.boot,atStart:r.start,atEnd:r.end,
  births:r.births.map(({result,...rest})=>rest),snaps:r.snaps,strict:'HOLD'};
write(dir+'/joint-parity.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(r.ticks,r.trace,r.roster,result.strict);
