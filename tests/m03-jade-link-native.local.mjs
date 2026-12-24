// Run serially in a fresh Node process. No renderer, local player storage,
// Chromium, input remapping or game source instrumentation.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,existsSync,mkdirSync} from 'node:fs';
import {basename,dirname,join,resolve} from 'node:path';
import {m,V,bank,open,pin,sha,reads} from './m03-jade-link-host.local.mjs';
import {parking} from './m03-jade-link-transfer.local.mjs';
import {measureTrack} from './m03-jade-link-track.local.mjs';
import {start,regress} from './m03-jade-link-saves.local.mjs';
import {walk} from './m03-jade-link-walk.local.mjs';

const out=resolve(process.argv[2]),raw=join(dirname(out),'private',basename(out)+'.trajectory.json');
assert.equal(basename(dirname(out)),'m03-jade-link');assert(!existsSync(out)&&!existsSync(raw));
const hashes=Object.fromEntries([
  ...['host','native','track','walk','saves','transfer','route'].map(n=>'tests/m03-jade-link-'+n+'.local.mjs'),
  ...['main','game','physics','land','core/u01-v2-copy','core/save','world/world',
    'cartography/m02-dual-entry','cartography/m02-world-ride','cartography/m02-jade-mirror-entry',
    'cartography/m02-jade-west-return-entry','cartography/roads'].map(n=>'src/'+n+'.ts'),
  'studio/examples/m02/jade-west-return.geometry.json','studio/examples/m02/jade-mirror-intertie.candidate.json',
].map(file=>[file,sha(read(file))]));
const clock=Date.now(),track=await measureTrack();
const f=await open(),{game,world,rail,d,phys,sync}=f;
const elapsed=()=>Math.round((Date.now()-clock)/10)/100;
const count=()=>({bodies:phys.world.bodies.len(),colliders:phys.world.colliders.len()});
console.log('unified',elapsed(),count());
const init=start(world,game,world.locate(new V(...bank.platform.center),0));
for(let i=0;i<8;i++){assert(!rail.tick(m.step));game.tick(new V(),false,false,0)}
sync();
const park=parking(f);assert.equal(park.receipt().initialAndFinalS,track.info.s);
const first=park.transfer('board');
const denied=park.transfer('exit',true);
assert.deepEqual(denied.xyz,first.xyz);
const alight=park.transfer('exit');
assert(phys.grounded&&phys.capsule.isEnabled()&&alight.canBoard==='true');
const initial=count();
console.log('real exit after final-ray denial',elapsed(),alight.xyz);
const {proof,trace,locations}=walk(f,track,park,game.p.clone());
const arrived=park.audit('returned');
assert(arrived.canBoard==='true'&&arrived.capsule&&arrived.grounded);
const final=park.transfer('board');
assert.deepEqual(first.xyz,final.xyz);assert(rail.mounted()&&!phys.capsule.isEnabled());
const last=count();
const parked=park.receipt();
const saves=regress(world,locations);
const ok=(n,v)=>assert(v,'failed '+n);
ok('station',proof.returnDeltaM<.20&&arrived.station===bank.id);
ok('layers',proof.regions.map(q=>q.region.split('/')[1]).join(',')==='L0,L-1,L0');
ok('photo',Math.abs(proof.roof.heightM-5)<.002&&proof.roof.normalY<-.90);
ok('supported',!proof.water.length&&!proof.faults.length&&proof.maxMove<.12&&proof.maxFootDelta<.32);
ok('joint',proof.joints.every(q=>q.xyz[2]>=200.879&&q.xyz[2]<=200.971));
ok('no obstacles',proof.guideSamples>1500&&!proof.crossings.length);
ok('parked',parked.faults.length===1&&parked.transfers.length===4&&parked.held.revision===0);
ok('critical stops',proof.stops.filter(q=>['crest','photo','platform'].includes(q.name)).every(q=>q.canStand&&q.grounded));
for(const name of ['originalMark','archivedMarker','bridgeLamps','bridgeEdge','portalEdge',
  'guideSign','guidePine','guideCart','guideRailBound','stationaryCart','pine','stationSignPost']){
  ok(name,proof.metrics[name].m>=.8);
}
const result={
  status:'NATIVE_SAME_CART_ROUNDTRIP',pin,hashes,init,parked,track:track.info,proof,saves,initial,last,
  water:{west:d.m02JadeReturnProtectedWater,lake:d.m02LakeProtectedWater},hostReads:reads.length,
  hold:{station:'station panel and moving sweep are below 0.8 m in the pre-existing transfer area',
    seamlessGrounding:'original short road lips and 0.09 m stair joint; keep ungrounded ticks and foot-ray offsets',
    historicalLifecycle:'covered refresh r2 / r3 unresolved',coldStart:'original Mirror North comparison unchanged'},
  scope:'Actual M02 dual-entry unified owner, rail UI handlers, riding physics, roads, shell, water and WorldCore methods. Empty DOM stubs, dry weather, no rendered assets. Existing scenery dimensions checked analytically. No driving or switch commands.',
  notRun:['browser','touch','actual game photos','Android','frame performance','save timing','full asset-dependent scene'],
  elapsedSeconds:elapsed()
};
phys.world.free();
mkdirSync(dirname(raw),{recursive:true});write(raw,JSON.stringify(trace),{flag:'wx'});
assert.equal(sha(read(raw)),proof.sha256);
write(out,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({status:result.status,s:parked.initialAndFinalS,ticks:proof.ticks,xyz:arrived.xyz,
  metres:proof.metres,sha:proof.sha256,seconds:result.elapsedSeconds}));
