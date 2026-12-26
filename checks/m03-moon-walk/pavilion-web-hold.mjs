// Summarise the archived centreline failure using the same archived inputs.
// No game launch or movement. Requires the private record from 18e154b.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {parkedGap} from './measure.mjs';
import {paintedPlan} from './route.mjs';
const [dir,out]=process.argv.slice(2);
assert(/^private\/[a-z0-9-]+$/.test(dir)&&/^private\/[a-z0-9-]+\.json$/.test(out));
const sha=b=>createHash('sha256').update(b).digest('hex');
const here=name=>JSON.parse(read(new URL(name+'.json',import.meta.url)));
const r=JSON.parse(read(dir+'/record.json')),raw=JSON.parse(read(dir+'/trace.json'));
const {track,events}=raw,partial=here('pavilion-hold'),native=here('native-silver');
assert.equal(r.status,'HOLD');assert.equal(r.mode,'silver');assert.deepEqual(r.build,partial.build);
assert.equal(r.trace,sha(JSON.stringify(track)));assert.equal(r.eventDigest,sha(JSON.stringify(events)));
assert.equal(partial.firstSegment.track,sha(JSON.stringify(track.slice(0,partial.firstSegment.frames))));
const taps=r.logs.filter(x=>x[0].startsWith('tap '));
assert.deepEqual(taps.map(x=>x[0]),['tap board','tap exit']);
assert.equal(r.checkpoints.at(-1).label,'join');
const issue=r.logs.find(x=>x[0]==='failure')[1].split('\n')[0];
assert(issue.startsWith('Error: stuck at ring-32 '));
for(const q of partial.laterConsoleSamples.points){
  const sample=track[q.frame-1];assert.equal(sample[0],q.frame);
  assert.deepEqual(sample[2].split(',').map(Number),q.xyz);
}
const dist=(x,z)=>Math.hypot(x,z*1.06)+4*Math.sin(x*.08)+3*Math.cos(z*.12);
const goal=paintedPlan(dist).find(q=>q[0]==='ring-32');
const after=track.slice(partial.laterConsoleSamples.points[1].frame-1);
const walk=track.slice(taps[1][1][1].frame-1);
const range=n=>[Math.min(...n),Math.max(...n)];
const points=after.map(q=>q[2].split(',').map(Number));
const gaps=points.map(p=>Math.hypot(p[0]-goal[1],p[2]-goal[2]));
const sample=q=>[q[0],q[2],q[3],q[4],q[6]];
assert(after.length>10&&Math.min(...gaps)>4&&after.every(q=>q[4]&&q[6]==='walk'));
const png=r.screens.last.png.original;
assert.equal(png.sha256,sha(read(dir+'/last-original.png')));
const mark=r.screens.silver;
for(const [key,v]of Object.entries(mark.png))assert.equal(sha(read(dir+'/silver-'+key+'.png')),v.sha256);
const summary={scope:'End of the superseded production Web attempt. Body clearance is projected from the corresponding original native Rapier box. Same private files as the earlier partial extract.',
  status:r.status,build:r.build,source:'18e154b1a2fe48a599d019accec9024b93177e92',observedFailure:issue,record:sha(read(dir+'/record.json')),
  track:r.trace,events:r.eventDigest,totalFrames:track.length,eventCount:events.length,goal,
  controls:taps.map(q=>q[0]),reboard:false,walkFrames:walk.length,ungroundedFrames:walk.filter(r=>!r[3]).length,
  firstUngrounded:sample(walk.find(q=>!q[3])),groundedAfter406:after.filter(q=>q[3]).length,
  verifiedEarlierPrefix:partial.firstSegment.frames,verifiedConsoleSamples:partial.laterConsoleSamples.points.length,
  stuck:{start:sample(after[0]),end:sample(after.at(-1)),frames:after.length,rangesXYZ:[0,1,2].map(i=>range(points.map(p=>p[i]))),
    horizontalM:range(gaps),projectedBodyGapM:range(points.map(p=>parkedGap(p,native.pavilion[0],native.walk.rail.radius)))},
  last:{frame:r.screens.last.state.frame,xyz:r.screens.last.state.p,pose:r.screens.last.pose,size:r.screens.last.size,png},
  marker:{frame:mark.state.frame,original:mark.png.original.sha256,change:mark.change},release:'HOLD'};
write(out,JSON.stringify(summary,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(summary));
