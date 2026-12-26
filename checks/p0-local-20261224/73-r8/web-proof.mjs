// Measure the real RAF interval for the same fixed-window physics steps.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const fix=x=>{assert(Number.isFinite(x));return +x.toFixed(5)};
const sum=(s,k)=>s.reduce((z,x)=>z+x[k],0);
const p95=a=>a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*.95)-1];
function windowStats(rows,previous){
 const n=rows.length,last=rows.at(-1),steps=sum(rows,'steps'),wall=sum(rows,'ms');
 assert.equal(last.t-previous.t,steps);assert.equal(steps,sum(rows,'solves'));
 assert(rows.every(x=>x.ms>0&&x.steps===6&&x.draw>0&&x.tri>0));
 return {frames:n,steps,solves:sum(rows,'solves'),trees:last.full-previous.full,reads:sum(rows,'reads'),
  heads:last.heads-previous.heads,body:last.shapes-previous.shapes,deltaM:fix(last.dist-previous.dist),
  wallMs:fix(wall),physicsSeconds:fix(steps/60),secondsPerRealSecond:fix(steps/60/(wall/1000)),
  intervalP95:fix(p95(rows.map(x=>x.ms))),simPerStep:fix(sum(rows,'sim')/steps),
  simFrameP95:fix(p95(rows.map(x=>x.sim))),rapierPerStep:fix(sum(rows,'solve')/steps),
  drawMean:fix(sum(rows,'draw')/n),triMean:fix(sum(rows,'tri')/n),renderPerFrame:fix(sum(rows,'render')/n)};
}
export function proof(get,world69,world73){
 let route,draw,empty;
 const runs=['A','B'].map(arm=>{
  const r=get('web'+arm,'run/station.json'),a=r.trace.frames,c=r.trace.clicks;
  assert.equal(r.web,arm==='A'?world69:world73);assert.equal(r.lane,'brake');
  assert.equal(r.launcher,arm==='A'?'146eb26a0792e392f69900dc202acbcd9479891db1453f606d20ef9bfc30bdbf':'8c6060a5aac6e319e2a5328ba136422186c4c6fa023fd602624d3fac07b090d9');
  assert(r.fresh&&r.start.offline&&r.start.legacy===8&&r.start.copy&&r.start.receiver&&r.start.canCall&&r.start.quality===0&&r.start.platform&&r.start.unselected&&r.start.ground&&r.arrive.active===106&&/SwiftShader/.test(r.start.engine));
  assert.equal(r.protectedKeys,8);assert.deepEqual(r.errors,[]);assert.deepEqual(r.viewport,{width:480,height:300});
  assert(a.every((x,j)=>x.t===x.step&&x.steps===x.solves&&x.safe&&x.draw>0&&x.tri>0&&x.point==='through'&&
        (!j||x.i===a[j-1].i+1&&x.t===a[j-1].t+x.steps)));
  assert(c.every(x=>x.trusted&&x.end>=x.begin&&x.raf>=x.end));
  const depart=c.find(x=>x.name==='depart'),stop=c.find(x=>x.name==='stop'),o=a.filter(x=>x.phase==='outbound'),first=o[0],last=o.at(-1);
  const anchor=a[a.indexOf(first)-1],calls=a.filter(x=>x.phase==='calling'),held=a.filter(x=>x.phase==='hold');
  assert(depart.at===anchor.t&&depart.frame===first.i&&depart.parts===21808&&depart.post===21809&&depart.active===106);
  assert(first.parts===21809&&o.length>=37&&anchor.door&&anchor.fixed&&anchor.seat==='seated'&&!anchor.capsule);
  assert(calls.length>=115&&calls.every(x=>!x.fallback&&x.active===106&&!x.door&&x.deck));
  assert([...o,...held].every(x=>x.parts===21809&&x.lock&&!x.door&&!x.fixed&&x.seat==='seated'&&
    x.rev===anchor.rev&&!x.gap&&!x.queued&&!x.capsule&&x.v>=0&&x.v<=1.18&&x.active===7784&&x.fallback==='new-attachment'&&!x.r72));
  assert(held.length>=6&&held.every(x=>x.v===0&&x.dist===last.dist&&x.hold==='user-stop'));
  assert.equal(stop.at,last.t);assert.equal(held[0].i,stop.frame);
  const track=hash(o.slice(0,37).map(x=>[x.dist,x.v,x.seat,x.capsule,x.rev,x.lock,x.leg,x.heads,x.shapes,x.parts]));
  route??=track;assert.equal(track,route);
  const render=hash(o.slice(0,37).map(x=>[x.tri,x.draw]));draw??=render;
  const emptyRoute=hash(calls.slice(5,-5).map(x=>[x.dist,x.v,x.point,x.heads,x.shapes,x.parts,x.active]));empty??=emptyRoute;assert.equal(empty,emptyRoute);
  const recall=windowStats(calls.slice(5,-5),calls[4]),steady=windowStats(o.slice(5,37),o[4]);
  assert(steady.steps===192&&steady.trees===192&&steady.heads===27732&&steady.body===4622);
  const press=x=>({at:x.at,handlerMs:fix(x.end-x.begin),toRafMs:fix(x.raf-x.time),before:x.active,after:x.after,reason:x.reason,delta:x.post-x.parts,trees:x.tree-x.full});
  return {arm,web:r.web,launcher:r.launcher,browser:r.browser,quality:r.start.quality,viewport:r.viewport,engine:r.start.engine,
   fresh:r.fresh,offline:r.start.offline,legacy:r.protectedKeys,errors:r.errors.length,assets:r.assets,frames:a.length,
   steps:sum(a,'steps'),solves:sum(a,'solves'),route:track,emptyRoute,render,renderCountsSameAsFirst:draw===render,arrival:r.arrive,recall,steady,
   controls:{through:true,sameSeat:true,gateDelta:first.parts-anchor.parts,allFramesSafe:true,buffers:2,peakGap:Math.max(...o.map(x=>x.gap))},
   depart:press(depart),launch:{simMs:first.sim,rapierMs:first.solve,active:first.active,steps:first.steps,lock:first.lock},
   stop:press(stop),halt:{firstVelocity:held[0].v,advanceM:held[0].dist-last.dist,hold:held[0].hold,locked:held[0].lock,
    priorV:last.v,priorMetres:fix(last.dist-anchor.dist),firstFrame:held[0].sim,firstRapier:held[0].solve,heldFrames:held.length},
   series:o.slice(5,37).map((x,i)=>[x.steps,x.solves,fix(x.ms),x.sim,x.solve,x.reads,x.full-o[i+4].full,x.heads-o[i+4].heads,x.shapes-o[i+4].shapes,x.draw,x.tri,x.active,fix(x.gap)])};
 });
 assert(runs[1].steady.reads<runs[0].steady.reads&&runs[1].recall.reads===runs[0].recall.reads);
 return {scope:'Offline production launcher, software WebGL. Unmodified RAF, fixed step and visuals. No hardware FPS. One ordered A then B pair.',
  columns:['steps','solves','intervalMs','simMs','rapierMs','reads','full','heads','body','draws','triangles','active','gap'],runs};
}
