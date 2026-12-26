// Post-process complete R20 production Web runs. Every PNG remains private.
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {corridor,summarise,horizontal,length,parkedGap} from './measure.mjs';
const [dir,out]=process.argv.slice(2);
assert(/^private\/[a-z0-9-]+$/.test(dir)&&/^private\/[a-z0-9-]+\.json$/.test(out));
const sha=b=>createHash('sha256').update(b).digest('hex');
const data=name=>JSON.parse(read(new URL(name+'.json',import.meta.url)));
const report=JSON.parse(read(dir+'/record.json')),trace=JSON.parse(read(dir+'/trace.json'));
for(const name of ['web.mjs','route.mjs','observer.mjs'])
  assert.equal(report.scripts[name],sha(read(new URL(name,import.meta.url))));
assert.equal(report.status,'RETURNED_TO_SAME_CART');assert.deepEqual(report.errors,[]);
const {mode,build,entry,browser,viewport,dpr,legacy,screens,logs,checkpoints}=report;
const tide=mode==='tide',native=data(tide?'native-s12':'native-silver'),geom=data('geometry');
const {track,events}=trace;
assert.deepEqual(build,data('build').builds.on.result);
assert.equal(report.trace,sha(JSON.stringify(track)));assert.equal(report.eventDigest,sha(JSON.stringify(events)));
assert.equal(report.frames,track.length);assert.equal(report.eventCount,events.length);
const platform=report.platformXYZ,origin=report.originXYZ,position=report.initial;
assert(length(platform,native.fixture)<1e-6);
assert(length(position.xyz.map((x,i)=>x+origin[i]),platform.map((x,i)=>x+(i===1?.015:0)))<1e-8);
const before=logs.find(q=>q[0]==='station')[1],taps=logs.filter(q=>q[0].startsWith('tap '));
assert.equal(before.authorized,false);assert.equal(before.grant,false);assert(before.held&&before.shaft);
assert(before.sealed.endBuffers===2&&!before.sealed.routable);
assert.equal(before.cart,native.snaps[0].cart);
assert.equal(before.owner,native.service);
assert.equal(before.station,native.station);
assert.equal(before.trains.length,3);assert(before.trains.every(x=>x[2]===0&&x[3]===0));
assert(track.every((r,i)=>r[0]===i+1&&r[10]===JSON.stringify(before.trains)));
const sealedFrame=[true,false,true,false,10,2,false,3],relevant=track.slice(before.frame-1);
assert(relevant.length>0);
for(const q of relevant)assert.deepEqual(q[14],sealedFrame,'interlock or sealed Forge changed on frame '+q[0]);
assert.deepEqual(taps.map(t=>t[0]),['tap board','tap exit','tap board']);
assert.deepEqual(taps.map(t=>t[1][1].rev),[1,2,3]);
assert(taps.every(t=>t[1][2]===before.cart&&t[1][1].station===before.station&&t[1][1].owner===before.owner));
assert.deepEqual(taps[0][1][1].p,taps[2][1][1].p);assert(length(taps[0][1][1].p,native.snaps[2].xyz)<.00002);
assert.equal(legacy.length,2);assert(legacy.every(s=>s.unchanged&&s.oldCount===7));assert.equal(legacy[0].seven,legacy[1].seven);
assert(length(platform,before.p)<.08);
const begin=taps[1][1][1].frame,end=checkpoints.at(-1).frame,foot=track.slice(begin-1,end);
assert.equal(checkpoints.at(-1).label,'station');assert(checkpoints.at(-1).board);
assert(foot.every(r=>r[4]&&r[6]==='walk'&&(!r[5]||r[5]===native.service)));
const points=foot.map(r=>r[2].split(',').map(Number));
const {radius,sweep}=native.walk.rail,rails=corridor('private',tide,radius,sweep);
const stats=summarise(points,radius,sweep,rails,native.body,native.post);
assert.equal(stats.samples,report.walk.samples);assert.equal(stats.metres,report.walk.frameSumM);
assert(stats.deltaM<.39&&stats.maxStep<.74);
const flags=foot.filter(r=>!r[3]).map(r=>[r[0],r[2]]);
const lod=[];for(const q of foot){
  const value=[q[8]??'-1',q[9]??'-1'].join(',');
  if(lod.at(-1)?.[1]!==value)lod.push([q[0],value]);
  assert(value.split(',').filter(x=>x!=='-1').length<=1);
}
const contacts=events.filter(e=>!(e[1]==='pointermove'&&e[3]==='mouse'&&e[0]<before.frame));
const controls=contacts.filter(e=>e[1]==='pointerdown').map(e=>e[4]);
assert(contacts.every(e=>e[2]&&e[3]==='touch'&&e[1]!=='pointercancel'));
assert.deepEqual(controls.filter(k=>['board','exit'].includes(k)),['board','exit','board']);
assert(controls.includes('stick')&&controls.includes('world'));
const images={};
for(const [name,r]of Object.entries(screens)){
  assert.deepEqual(r.state.trains,before.trains);assert.equal(r.state.grant,false);
  assert(!r.state.authorized&&r.state.held&&r.state.shaft);
  for(const [suffix,v]of Object.entries(r.png)){
    const b=read(dir+'/'+name+'-'+suffix+'.png');assert.equal(sha(b),v.sha256);assert.equal(v.bytes,b.length);
    assert.equal(b.readUInt32BE(16),r.size[0]);assert.equal(b.readUInt32BE(20),r.size[1]);
  }
  if(r.hud)assert.equal(r.hud,sha(read(dir+'/'+name+'-ui.png')));
  const {pose,size,live,samePose,change,replay,off,on,submissions,png,hud}=r;
  const inc=on&&[on.calls-off.calls,on.triangles-off.triangles];
  images[name]={frame:r.state.frame,xyz:r.state.p,grounded:r.state.ground,canBoard:r.state.board,active:r.state.owner,phase:r.state.phase,capsule:r.state.capsule,lod:r.state.lod,pose,size,live,
    samePose,change,replay,off,on,submissions,delta:inc,hash:Object.fromEntries(Object.entries(png).map(([n,v])=>[n,v.sha256])),hud};
}
const boardChanges=[];
for(const q of foot)if(boardChanges.at(-1)?.[1]!==q[13])boardChanges.push([q[0],q[13],q[2]]);
const extra={boardChanges,locks:{from:before.frame,through:track.at(-1)[0],frames:relevant.length,
  fields:['jadeHeld','jadeAuthorized','shaftPrivate','yardGrant','regions','endBuffers','routable','owners'],
  stable:sealedFrame}};
// Preserve touch corrections rather than shortening the path at observation stops.
let prior=begin;
extra.legs=checkpoints.map(cp=>{
  const span=points.slice(prior-begin,cp.frame-begin+1);
  assert(span.length>0);assert.deepEqual(span.at(-1),cp.p);
  const metres=span.slice(1).reduce((n,p,i)=>n+length(p,span[i]),0);
  const directM=length(span.at(-1),span[0]);
  const target=([x,y,z])=>Math.hypot(x-cp.goal[0],z-cp.goal[1]);
  const first=span.findIndex(p=>target(p)<.30);
  const farthestAfter30cm=first<0?null:Math.max(...span.slice(first).map(target));
  const leg={to:cp.label,fromFrame:prior,toFrame:cp.frame,metres,directM,farthestAfter30cm};
  prior=cp.frame;return leg;
});
assert(Math.abs(extra.legs.reduce((n,q)=>n+q.metres,0)-stats.metres)<1e-8);
const offsets=native.stops.map(stop=>{
  const prior=points.map(p=>length(p,stop.xyz));
  const gap=Math.min(...prior),i=prior.indexOf(gap);
  return {label:stop.label,way:stop.way,gap,frame:begin+i};
});
const measured=offsets.map(q=>q.gap).sort((a,b)=>a-b);
extra.nearNative={count:offsets.length,comparison:'For each native checkpoint, closest rendered player position anywhere in this walk, in 3D. Not a time-aligned comparison.',
  medianM:measured[Math.floor(measured.length/2)],worst:offsets.find(q=>q.gap===measured.at(-1))};

if(tide){
  assert(lod.length===1&&lod[0][1]==='-1,-1');
  assert(stats.metres<15);
  const side=images.side,along=images.along;
  const segment=points.slice(side.frame-begin,along.frame-begin+1);
  assert(segment.length>3&&length(segment[0],segment.at(-1))>.7);
  const gaps=segment.map(p=>rails.nearest(p).gap);
  extra.side={from:side.xyz,to:along.xyz,travelM:length(side.xyz,along.xyz),frames:gaps.length,
    min:Math.min(...gaps),max:Math.max(...gaps),atStops:[gaps[0],gaps.at(-1)],
    groundedFrames:foot.slice(side.frame-begin,along.frame-begin+1).filter(r=>r[3]).length,
    parkedGap:Math.min(...segment.map(p=>parkedGap(p,native.body,radius)))};
  assert(extra.side.atStops.every(v=>Math.abs(v-.45)<.015));
  extra.side.boardableAtStops=[side.canBoard,along.canBoard];
  extra.seam=report.seam??[];
  let lastFrame=0;
  for(const q of extra.seam){
    assert(q.frame>lastFrame&&q.frame>=begin&&q.frame<=end);
    const frame=track[q.frame-1];
    assert.equal(q.grounded,frame[3]);assert(frame[4]);
    assert.deepEqual(q.xyz,frame[2].split(',').map(Number));
    const b=read(dir+'/seam-'+q.frame+'.png');
    assert.equal(sha(b),q.sha256);assert.equal(b.length,q.bytes);
    assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20)],side.size);
    lastFrame=q.frame;
  }
  extra.seamUncaptured=flags.filter(f=>!extra.seam.some(s=>s.frame===f[0]));
}else{
  assert(stats.metres>195);
  assert.deepEqual(checkpoints.filter(q=>['silver','moon'].includes(q.label)).map(q=>q.label),['silver','moon','moon','silver']);
  for(const label of ['silver','moon','overlook','silver-return']){
    const q=images[label];assert(q.samePose&&q.change.changed>0&&q.delta[0]>0);
    const main=q.submissions.filter(e=>e.pass==='main'),faces=es=>es.reduce((n,e)=>n+e.triangles,0);
    assert(main.length>0&&main.length<=2&&faces(main)<=(label.startsWith('silver')?242:568));
    q.main=[main.length,faces(main)];q.markerTotal=[q.submissions.length,faces(q.submissions)];
    q.residual=q.delta.map((n,i)=>n-q.markerTotal[i]);
    assert.equal(q.lod[label.startsWith('silver')?0:1],'0');
  }
  for(const id of ['trailhead-arrival','lake-arrival','westward']){
    const q=images[id];
    assert(q.grounded&&q.capsule&&!q.canBoard&&q.phase==='walk');
  }
  const outside=images.pavilion;
  assert(outside.grounded&&outside.capsule&&!outside.active&&!outside.canBoard&&outside.xyz[2]< -85.4);
  extra.pavilion=native.pavilion.map(box=>{
    const gaps=points.map(p=>parkedGap(p,box,radius)),min=Math.min(...gaps),i=gaps.indexOf(min);
    return {center:box.center,half:box.half,min,frame:begin+i,xyz:points[i]};
  });
  assert(extra.pavilion.every(q=>q.min>.75));
  extra.minimumXZ=geom.data.map(g=>{
    const distances=points.map(p=>horizontal(p,g.bounds,radius)),min=Math.min(...distances),i=distances.indexOf(min);
    return {name:g.name,min,frame:begin+i,xyz:points[i]};
  });
  // Keep the >1 m visual stand-off check, including transient touch corrections.
  // Persist the receipt before enforcing its exit code so a failure is inspectable.
  const misses=geom.data.flatMap(g=>points.flatMap((p,i)=>{
    const gap=horizontal(p,g.bounds,radius);
    return gap>1?[]:[{name:g.name,frame:begin+i,xyz:p,gap,grounded:foot[i][3]}];
  }));
  extra.visualStandOff={scope:'Supplemental >1 m visual stand-off after subtracting capsule radius from XZ distance to the world AABB. Not the station sweep test.',
    thresholdM:1,misses,status:misses.length?'HOLD':'CLEAR',expectedExit:misses.length?1:0};
  assert.equal(misses.length===0,extra.minimumXZ.every(q=>q.min>1));
}
const summary={mode,scripts:report.scripts,scope:'Local R20 production Web, SwiftShader, untouched game clock. Frame samples are not fixed steps. Distances to parked body and post project matching native R20 geometry, axis distances use the old M02 cartography.',
  status:report.status,build,entry,browser,viewport,dpr,quality:report.quality,backend:screens.alight.backend,
  raw:{record:sha(read(dir+'/record.json')),track:report.trace,events:report.eventDigest},station:native.station,service:native.service,
  fixture:{position,origin,platform,observed:before.p},firstReadySeconds:before.seconds,requests:report.visited.length,distinctFiles:new Set(report.visited).size,errors:report.errors,
  stepOrder:taps,roster:before.trains,closed:{jadeHeld:before.held,jadeAuthorized:before.authorized,shaftPrivate:before.shaft,yardGrant:before.grant,forge:before.sealed},
  start:begin,end,totalFrames:track.length,contactEvents:contacts.length,verifiedTouch:true,down:controls,legacy,
  stats,flags,observeSettling:report.observeSettling,stopHolds:report.stopHolds,lod,extra,checkpoints:checkpoints.map(q=>[q.label,q.frame,q.p,q.gap,q.ground]),images,release:'HOLD'};
write(out,JSON.stringify(summary,null,2)+'\n',{flag:'wx'});
console.log({mode,frames:track.length,metres:stats.metres,flags:flags.length,screens:Object.keys(images)});
if(!tide)assert(extra.minimumXZ.every(q=>q.min>1),'HOLD: >1 m visual stand-off to both candidate bounds');
