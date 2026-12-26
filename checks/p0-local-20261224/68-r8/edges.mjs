// Differential tests on the two real planner functions. The tiny registry and
// bodies below are synthetic. Native trajectory tests are separate.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {join,resolve} from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const roots=process.argv.slice(2).map(p=>join(resolve(p),'coach'));
assert.equal(roots.length,2,'node edges.mjs WORK65 WORK68');
const H=b=>createHash('sha256').update(b).digest('hex'),digest=x=>H(JSON.stringify(x));
const req=createRequire(join(roots[0],'package.json')),es=req('esbuild');assert.equal(es.version,'0.25.12');
const sources=roots.map(p=>read(join(p,'studio/forge/p0-playable-guarded.ts'),'utf8'));
assert.deepEqual(sources.map(H),['e1ec48e3ac1f2f34811368d5a5fc350fedc4fb02d0e678f1328e93a57ddf1a1e','b973addc4602890fd3e5fc2840ac8f58b8374e38e30b4541f94bd981950d491c']);
const versions=await Promise.all(sources.map(async s=>{
  const code=es.transformSync(s,{format:'esm',target:'es2022',loader:'ts'}).code;
  return (await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))).createGuardedForgePlanner;
}));
const at=x=>[x,3,3];
const point=(id,role,x,radiusM)=>{const p=at(x);return {id,role,at:p,next:p,radiusM}};
const seg=(x,y,radiusM=.1)=>({from:at(x),to:at(y),radiusM});
const box=(x,r)=>({min:[x-r,3-r,3-r],max:[x+r,3+r,3+r]});
const owned=[9,2,5,10,4,1],pins=[9,1];
const original=()=>[point('body/1','dynamic',1,.1),point('player','player',17,1.2)];
function run(factory,name,change){
 const byHandle=new Map(owned.map((h,i)=>[h,{...box([-18,-9,1,8,17,18][i],.2),handle:h}]));
 const grid=new Map();for(const [h,b] of byHandle)for(let i=Math.floor(b.min[0]/6);i<=Math.floor(b.max[0]/6);i++){
   const key=i+',0,0';if(!grid.has(key))grid.set(key,[]);grid.get(key).push(h);
 }
 const logs=[],legacy=[];const cells=Object.assign(grid,{get(k){logs.push(k);return Map.prototype.get.call(this,k)}});
 const registry={cells,cellM:6,pins,pinHalos:[box(-18,2),box(18,2)],byHandle,
   plan(ms){legacy.push(...ms);return {handles:[...owned],fallback:false}}};
 const state=Object.fromEntries(owned.map(h=>[h,false])),writes=[];
 const world={getCollider(h){return {isValid:()=>true,parent:()=>null,isSensor:()=>false,isEnabled:()=>state[h],
   setEnabled:v=>{writes.push(h);state[h]=v}}},propagateModifiedBodyPositionsToColliders(){writes.push('propagate')},updateSceneQueries(){writes.push('update')}};
 const f={complete:true,actors:original(),geometryEpoch:1};
 const expected=()=>f.actors.map(({id,role})=>({id,role}));f.expected=expected();
 const policy={enabled:true,domain:box(0,1000000),geometryEpoch:1,playerPath58:()=>true};
 const config={f,policy,registry,expected,grid,byHandle,again:false,wake:false};
 change(config);
 const plan=factory(world,registry,owned,policy);
 logs.length=0;
 if(config.stale)byHandle.delete(5);
 let result,extra;
 try{
   result=(config.wake?plan.wakeFrame:plan.planFrame)(f);
   if(config.again){
     const next=at(-17);f.actors[0].at=next;f.actors[0].next=next;
     extra=plan.planFrame(f);assert.notDeepEqual(extra.handles,result.handles);
   }
 }catch(e){if(!config.stale)throw e;result={error:e.message}}
 return {result,extra,lookups:logs.length,order:digest(logs),legacy:legacy.length,writes};
}
const tests=[];
function check(name,reason='',change=()=>{},verify=()=>{}){
 const a=run(versions[0],name,change),b=run(versions[1],name,change);
 assert.deepEqual(a,b,name);const r=a.result;
 if(reason==='throws')assert.equal(r.error,'Guarded Forge stale cell');
 else {
   assert.equal(r.reason,reason,name);
   assert.equal(r.fallback,!!reason);
   if(reason){assert.deepEqual(r.handles,owned);assert.deepEqual(r.halos,[true,true])}
   else assert.deepEqual(r.handles,owned.filter(h=>r.handles.includes(h)));
 }
 verify(a);tests.push({name,reason,lookups:a.lookups,digest:digest(a)});
}
check('ordered-sparse-and-halos','',()=>{},x=>{assert.deepEqual(x.result.handles,[9,5,4,1]);assert.deepEqual(x.result.halos,[false,true])});
check('fresh-next-evaluation','',c=>c.again=true);
check('native-wake-order','',c=>c.wake=true,x=>assert.deepEqual(x.writes,[9,5,4,1,'propagate','update']));
check('legacy-all-motions','',c=>{c.policy.enabled=false;c.f.actors[0].itinerary=[seg(3,14)]},x=>assert.equal(x.legacy,4));
check('player-swept','',c=>c.f.actors[1].next=at(-12));
check('no-sparse','',c=>c.policy.playerPath58=undefined);
check('negative-grid-and-gap','',c=>c.f.actors[0].itinerary=[seg(-17,-10),seg(7,8)]);
check('complete-missing','incomplete-roster',c=>c.f.complete=false);
check('missing-observation','incomplete-roster',c=>c.f.actors.pop());
check('duplicate-roster','invalid-expected',c=>c.f.expected[1].id=c.f.expected[0].id);
check('unknown-role','invalid-actor',c=>c.f.actors[0].role='unknown');
check('player-missing','player-roster',c=>c.f.expected[1].role='vehicle');
check('bad-epoch','geometry-epoch',c=>c.f.geometryEpoch=2);
check('no-domain','unknown-domain',c=>c.policy.domain=undefined);
check('bad-domain','unknown-domain',c=>c.policy.domain.max[1]=-Infinity);
check('outside-domain','out-of-domain-or-motion',c=>c.f.actors[0].next=at(1000002));
check('bad-radius','invalid-actor',c=>c.f.actors[1].radiusM=1.14);
check('nonfinite','invalid-actor',c=>c.f.actors[0].at[2]=NaN);
check('invalid-lookahead','invalid-itinerary',c=>c.f.actors[0].itinerary=[seg(0,1,-1)]);
check('unbridgeable-lookahead','itinerary-gap',c=>c.f.actors[0].itinerary=[seg(60000,60001)]);
check('lookahead-excess','itinerary',c=>c.f.actors[0].itinerary=[seg(1,60000)]);
check('max-cells','',c=>c.f.actors[0].next=at(8191*6+3),x=>assert(x.lookups>=8192));
check('max-cells-plus-one','out-of-domain-or-motion',c=>c.f.actors[0].next=at(8192*6+3));
check('retention-limit-rebuild','',c=>c.f.actors[0].itinerary=Array.from({length:6},(_,i)=>i%2?seg(8191*6+3,1):seg(1,8191*6+3)),x=>assert(x.lookups>32768));
for(const count of [256,257])check('actors-'+count,count===256?'':'incomplete-roster',c=>{
  for(let i=2;i<count;i++)c.f.actors.push(point('prop'+i,'dynamic',1,.1));c.f.expected=c.expected();
});
for(const count of [2048,2049])check('motions-'+count,count===2048?'':'out-of-domain-or-motion',c=>c.f.actors[0].itinerary=Array.from({length:count-2},()=>seg(1,1)));
check('edited-after-validation','',c=>c.policy.playerPath58=()=>{c.f.actors[0].at[0]=8;return true},r=>assert.deepEqual(r.result.handles,[9,10,4,1]));
check('invalid-after-validation','cell-cover',c=>c.policy.playerPath58=()=>{c.f.actors[0].at[0]=NaN;return true});
check('oversized-after-validation','cell-cover',c=>{c.f.actors[0].next=at(1);c.policy.playerPath58=()=>{c.f.actors[0].next[0]=60000;return true}});
check('stale-handle','throws',c=>c.stale=true);
console.log(JSON.stringify({tests:tests.length,source:sources.map(H),results:tests},null,1));

