// Final hook only. Use the real openTideShaft owner in isolation. No proxy train,
// fake dispatch, berth, floor or new route. The complete three-service run is separate.
import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=(path,hash)=>{
 const s=read(path,'utf8');assert.equal(createHash('sha256').update(s).digest('hex'),hash);return s;
};
function put(path,s){
 if(existsSync(path))assert.equal(read(path,'utf8'),s);else write(path,s,{flag:'wx'});
}
const host=load('tests/m03-vault-host-on.mjs','b6b205b88dc95c5956bf7252a49cce41428ddd23aa411caf89f63cb9fdbdecb9')
 .replace('const entry=[',`const entry=[
  'export {openTideShaft} from "./src/cartography/m02-shaft-entry";',`)
 .replace('const rail=await m.openM02WorldRail({','const rail=await m.openTideShaft({combined:true,')
 .replace('m.atmosphere(scene);m.meadow(scene);','m.atmosphere(scene);')
 .replace('if(m.waters.ports.length)m.shieldBanks(scene,m.waters);','')
 .replace('m.buildInfrastructure(scene,phys,new T.Group());','');
assert(host.includes('m.openTideShaft({combined:true,'));
put('tests/m03-tide-owner.generated.mjs',host);
let s=load('tests/m03-vault-replay.generated.mjs','fc5abeb677d1266005a9047c4bbb5f1d50c455b7052004116e29814fd448dfe2');
function sub(a,b){assert.equal(s.split(a).length,2);s=s.replace(a,b)}
sub('m03-vault-host-on.mjs','m03-tide-owner.generated.mjs');
sub(`const roster=JSON.parse(d.m02DualTrains),mine=roster.find(q=>q[0]==='m02.ridge-tide');
  assert.equal(roster.length,3);assert(mine&&roster.every(q=>q[2]===0&&q[3]===0));`,`const map=rail.map(),state=rail.state();
  const mine=[map.atlas.id,state.s,state.v,map.dynamic.selected?.length??0],roster=[mine];
  assert.equal(mine[0],'m02.ridge-tide');assert.equal(mine[2],0);assert.equal(mine[3],0);`);
sub('owner:d.m02DualActive','owner:mine[0]');
sub('grant:!!JSON.parse(d.m02UnifiedYard).routeGrant','closed:shaft.noPublicRouting,westInactive:!shaft.oldTideWestInService');
sub('assert(!s.grant);','assert(s.closed&&s.westInactive);');
sub('const data={candidate:',`const data={rockFinish:sha(read('src/cartography/rock-finish.ts')),candidate:`);
sub('ON addition to isolated R20 native owner','Final rock-finish hook. Only original R20 openTideShaft mounted. No other rail owners, yard, surface roads or vegetation');
sub("['snapshots','start','endCounts','air','stops','regions','roster']","['air','stops','regions','faults','step','ticks','deltaM','metres']");
sub("console.log('identical controls, trace, stops, roster, inherited events and snapshots',data.trace);",`assert.deepEqual(recorded[0][0],off.roster.find(t=>t[0]==='m02.ridge-tide'));
 for(const [i,e] of snapshots.entries()){
   for(const k of ['k','s','phase','canBoard','xyz','grounded','capsule','cap'])assert.deepEqual(e[k],off.snapshots[i][k]);
   assert.equal(e.cart,init.cart);
 }
 console.log('same walk trace, all stops, boarding and parked Tide car with final hook',data.trace,'colliders',start.colliders);`);
const file=resolve('tests/m03-tide-walk.generated.mjs');put(file,s);
await import(pathToFileURL(file).href);
