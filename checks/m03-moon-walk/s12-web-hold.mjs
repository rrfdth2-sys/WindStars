// Archive the first strict production-Web contact interruption without claiming a return.
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {length,parkedGap,corridor} from './measure.mjs';
const [dir,out]=process.argv.slice(2);
assert(/^private\/[a-z0-9-]+$/.test(dir)&&/^private\/[a-z0-9-]+\.json$/.test(out));
const raw=read(dir+'/record.json'),r=JSON.parse(raw),{track,events}=JSON.parse(read(dir+'/trace.json'));
const sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(r.status,'HOLD');assert.equal(r.mode,'tide');assert(!r.observeSettling);
assert(r.logs.find(q=>q[0]==='failure')?.[1].includes('assert(s.capsule&&s.ground&&!s.swim)'));
assert.equal(sha(JSON.stringify(track)),r.trace);assert.equal(sha(JSON.stringify(events)),r.eventDigest);
const native=JSON.parse(read(new URL('native-s12.json',import.meta.url))),{radius,sweep}=native.walk.rail;
const rails=corridor('private',true,radius,sweep),station=r.logs.find(q=>q[0]==='station')[1];
assert(station.grant===false&&station.held&&!station.authorized&&station.shaft);
assert(track.every(q=>q[10]===JSON.stringify(station.trains)));
const left=r.logs.find(q=>q[0]==='tap exit')[1][1];
const frames=track.filter(q=>q[0]>=left.frame).map(q=>({frame:q[0],xyz:q[2].split(',').map(Number),grounded:q[3],capsule:q[4],owner:q[5]}));
const {side,along}=r.screens;
const segment=frames.filter(q=>q.frame>=side.state.frame&&q.frame<=along.state.frame);
assert(segment.length>4&&segment.every(q=>q.grounded&&q.capsule));
const dist=segment.map(q=>rails.nearest(q.xyz).gap);
assert(Math.min(...dist)>.44&&Math.max(...dist)<.46);
const misses=frames.filter(q=>!q.grounded);
assert(misses.length>0&&misses.every(q=>q.capsule&&Math.abs(q.xyz[0]+91.75)<.20));
const window=frames.filter(q=>q.frame>=misses[0].frame-2&&q.frame<=misses.at(-1).frame+2);
assert(window[0].grounded&&window.at(-1).grounded);
const controls=events.filter(e=>e[3]==='touch');assert(controls.every(e=>e[2]&&e[1]!=='pointercancel'));
const images={};
for(const [name,screen] of Object.entries(r.screens)){
  assert.equal(sha(read(dir+'/'+name+'-original.png')),screen.png.original.sha256);
  images[name]={frame:screen.state.frame,xyz:screen.state.p,grounded:screen.state.ground,canBoard:screen.state.board,
    pose:screen.pose,size:screen.size,live:screen.live,png:screen.png.original};
}
const record={scope:'Original R20 unified Web strict stopping check. The post-error image is after natural support recovery, not an airborne image.',
  status:'HOLD',exit:1,station:station.station,owner:station.owner,roster:station.trains,build:r.build,browser:r.browser,
  entry:r.entry,backend:side.backend,record:sha(raw),track:r.trace,events:r.eventDigest,actorCapsuleKept:frames.every(q=>q.capsule),
  contacts:controls.length,taps:r.logs.filter(q=>q[0].startsWith('tap ')),side:{from:segment[0],to:segment.at(-1),
    metres:length(segment[0].xyz,segment.at(-1).xyz),frames:segment.length,grounded:segment.filter(q=>q.grounded).length,
    min:Math.min(...dist),max:Math.max(...dist),parkedGapProjected:Math.min(...segment.map(q=>parkedGap(q.xyz,native.body,radius)))},
  lastStickReleaseFrame:controls.filter(e=>e[4]==='stick'&&e[1]==='pointerup').at(-1)[0],window,
  images,review:'M02',reboardObserved:false};
write(out,JSON.stringify(record,null,2)+'\n',{flag:'wx'});
console.log(record.side,record.lastStickReleaseFrame,misses);
