// Check offline receipts from native.mjs, without inferring any release verdict.
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {summarise,corridor,parkedGap,length,horizontal} from './measure.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const f=new URL('./',import.meta.url),dir=process.argv[2];
assert(/^private\/[a-z0-9-]+$/.test(dir));
const checked=name=>{
  const path=dir+'/'+name,raw=read(path+'.json'),r=JSON.parse(raw),rows=JSON.parse(read(path+'.trace'));
  assert.equal(sha(JSON.stringify(rows)),r.trace,name);
  const start=r.snaps.find(q=>q.k==='exit-end'),seats=r.snaps.filter(q=>q.k==='board-end');
  assert(start&&start.capsule&&start.ground&&start.canBoard&&seats.length===2);
  assert.deepEqual(seats.map(q=>q.rev),[1,3]);assert.equal(start.rev,2);
  assert(seats.every(q=>!q.capsule&&q.active===r.service&&q.phase==='ride'&&q.station===r.station&&q.cart===start.cart));
  assert.deepEqual(seats[0].xyz,seats[1].xyz);assert(r.sameCollider);
  assert.equal(r.ticks,rows.length);
  const pts=[start.xyz,...rows.map(q=>q[0])],{radius,sweep}=r.walk.rail;
  assert(Math.abs(radius-.3)<1e-6&&sweep===1.145);
  const stats=summarise(pts,radius,sweep,corridor('private',r.which==='tide',radius,sweep),r.body,r.post);
  assert.deepEqual(r.walk,stats);
  assert.deepEqual(r.start,r.end);assert.deepEqual(r.start,r.reseated);
  assert(r.roster.every(q=>q[2]===0&&q[3]===0));
  assert(r.faults.length===0&&stats.maxStep<.12&&stats.deltaM<.18);
  assert(stats.parked.value>0&&stats.signPost.value>0&&stats.rail.nearest.gap>0);
  assert(r.stops.every(q=>q.stand));
  assert.deepEqual(rows.flatMap(([xyz,g,gap,h,leg,way],i)=>g?[]:[{i,leg,way,xyz,gap}]),r.air);
  return {r,rows,pts,hash:sha(raw)};
};
const pairs={};
for(const name of ['silver','tide']){
  const a=checked(name+'-off'),b=checked(name+'-on'),u=a.r,r=b.r;
  assert.equal(u.mode,'off');assert.equal(r.mode,'on');assert.equal(r.owner,name);
  const compared=['pin','source','which','owner','service','station','fixture','step','roster','blockers',
    'boot','start','end','reseated','init','pavilion','body','post','railSource','walk','stops','regions','air','faults',
    'maxAbsFloorGapM','minimumOverheadM','maxSideErrorM','snaps','ticks','controls','trace','sample'];
  for(const k of compared)assert.deepEqual(u[k],r[k],k);
  assert.deepEqual(a.rows,b.rows);assert(!u.births.length&&!u.markers.length&&!u.lod.length);
  const record=pairs[name]={off:a.hash,on:b.hash,compared,trace:r.trace,controls:r.controls,steps:r.ticks,
    metres:r.walk.metres,deltaM:r.walk.deltaM,station:r.station,cart:r.snaps[0].cart,seat:r.snaps[2].xyz,
    roster:r.roster,blockers:r.blockers,atStation:[r.start.colliders,r.start.bodies],standing:r.stops.length,
    groundedSteps:r.ticks-r.air.length,air:r.air.length,parkedGap:r.walk.parked.value,signPostGap:r.walk.signPost.value,
    sweepGap:r.walk.rail.nearest.gap,observedMinBelow080:r.walk.rail.countBelow080};
  if(name==='silver'){
    assert.equal(r.pavilion.length,3);assert(r.pavilion.every(b=>b.min>1.2));
    record.pavilion=r.pavilion;
    assert(r.walk.metres>200&&r.stops.every(q=>q.ground)&&!r.air.length);
    assert.deepEqual(r.markers.map(q=>q.slice(0,2)),[['silver','out'],['moon','out'],['moon','return'],['silver','return']]);
    assert.deepEqual(r.births.map(q=>q.i),[0,1]);
    for(const q of r.births){assert.deepEqual(q.before,q.after);assert.equal(q.result.status,'VISUAL_ONLY')}
    const structure=JSON.parse(read(dir+'/geometry.json'));
    assert.equal(structure.trace,r.trace);assert.deepEqual(structure.before,structure.after);
    assert(structure.data.length===2);
    for(const g of structure.data){
      const d=Math.min(...b.pts.map(p=>horizontal(p,g.bounds,r.walk.rail.radius)));
      assert.equal(d,g.nearest.xzToBoxAfterRadius);
      assert(d>1&&g.spatial.after1_28m>0&&g.spatial.sites.length===6&&g.spatial.sites.every(v=>v.gap>30));
      assert(g.probes.length===4&&g.probes.every(q=>q.steps.every(step=>step[3]<=2)));
    }
    record.lod=r.lod;record.nearest=structure.data.map(q=>q.nearest);
    const m=r.stops.find(q=>q.label==='overlook');
    record.outboundM=b.pts.slice(1,m.tick+1).reduce((s,p,i)=>s+length(b.pts[i],p),0);
  }else{
    assert(!r.births.length&&!r.markers.length&&r.lod.every(x=>x[1]==='-1,-1'));
    const [a,z]=r.stops,rows=b.rows.slice(a.tick,z.tick);assert(z.label==='along'&&a.label==='side');
    const walk=rows.map(q=>q[0]),min=Math.min(...walk.map(p=>Math.abs(p[2]+196.22)-r.walk.rail.sweep-r.walk.rail.radius));
    const max=Math.max(...walk.map(p=>Math.abs(p[2]+196.22)-r.walk.rail.sweep-r.walk.rail.radius));
    record.side={start:a.xyz,finish:z.xyz,steps:rows.length,straightM:length(a.xyz,z.xyz),min,max,
      bodyGapM:Math.min(...walk.map(p=>parkedGap(p,r.body,r.walk.rail.radius))),grounded:rows.every(q=>q[1])};
    assert(min>.44&&max<.46&&record.side.straightM>.80&&record.side.grounded);
    record.events=r.air;record.oldTraceRepeated=false;
    assert(r.ticks<800&&r.walk.metres<12);
  }
}
const old=read(new URL('../m03-rail-vein/walk-gates.json',f));
assert.equal(createHash('sha1').update('blob '+old.length+'\0').update(old).digest('hex'),'51294bb2e881e736e1ed2a77d6ec6f691d8d0441');
const prior=JSON.parse(old),crest=prior.ungroundedStops[0];
assert.equal(crest.tick,1311);assert(!crest.grounded);
const result={scope:'Fixed-step paired controls with original Silver or Tide service in R20. Rendering and the three-service owner are measured separately.',
  source:sha(read(new URL('native.mjs',f))),host:sha(read('source/tests/m03-moon-world.mjs')),checks:'ON_OFF_EQUAL',pairs,
  legacy:{commit:'ed6d0d64f1f836306b3d1416c8b87abd80264b10',source:'checks/m03-rail-vein/walk-gates.json',
    s12SideM:prior.metric.minRailM,crestSample:crest.tick,grounded:crest.grounded,footM:crest.xyz[1]-crest.floorY,decision:'HOLD'},
  gates:{silver080:pairs.silver.sweepGap>=.8?'MEETS':'HOLD',s12_080:pairs.tide.sweepGap>=.8?'MEETS':'HOLD',
    s12Ground:pairs.tide.air?'HOLD':'NO_EVENT_IN_THIS_RUN',review:'M02',release:'HOLD'}};
write(dir+'/native-parity.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(result.checks,result.gates,pairs.tide.side);
