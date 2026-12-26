// Redact only after full private state equality. Hash inputs are structured projections.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
process.umask(0o077);
const publish=process.argv[2]==='--export';
assert.equal(process.argv.length,publish?5:2,'node edges.mjs [--export PRIVATE_DIR OUT_DIR]');
const dir=publish?resolve(process.argv[4]):dirname(fileURLToPath(import.meta.url));
const H=x=>createHash('sha256').update(x).digest('hex'),hash=x=>H(JSON.stringify(x));
const json=(root,key)=>JSON.parse(read(join(root,key),'utf8'));
const build=json(dir,'build-on.json'),rev=json(dir,'build-reverse.json');
const fixed='9e86dc1a5ad90286d8425d716555ef25ece6616aac01933f77868aa367cadf96';
const counts={plate:102,policy:35,sensor:35,jump:132,guard:137,cross:118,fault:27,shape:33,brake:766,ride:2444};
const fallback={cross:[115,'out-of-domain-or-motion'],fault:[25,'shape-change:setRadius'],
 shape:[31,'query:intersectionWithShape'],ride:[1379,'dock55-owner']};
const rail={brake:['54cb20556189077680e66cc0f7dcf4e4cf20621ed92ff5070c920edad72276e9','508a7dc9388392b831eb81904d084181f5f6ccabc195634044ce81bb2cdaa97d'],
 ride:['504c25047bf3a5175d1a1195855d8441013008f48fdd3a167c2343dfdbf479f0','504c887451206737cff25f2125aaa4d5678ac2df13dcf6389db8f317a6d2cebb']};
const omit=(o,n)=>Object.fromEntries(Object.entries(o).filter(([k])=>!n.includes(k)));
const pick=(o,n)=>Object.fromEntries(n.filter(k=>Object.hasOwn(o,k)).map(k=>[k,o[k]]));
const ignore='sim inner world solve tree index query controller rail game scene school cpu pre other points body scan prepare masked extra70 reject70'.split(' ');
function sanitized(lane){
 const [a,b]=['A','B'].map(arm=>{
  const version=arm==='A'?rev:build;
  let path=join(resolve(process.argv[3]),arm+'-'+lane);
  if(lane==='plate'&&arm==='B'&&existsSync(path+'72/result.json')){
   const early=json(path,'private.json'),late=json(path+'72','private.json');
   assert.equal(early.ticks,58);assert(early.error.includes('Math.abs(ys.at(-1)-.48)'));
   assert.deepEqual(early.samples.map(x=>omit(x,ignore)),late.samples.slice(0,58).map(x=>omit(x,ignore)));
   path+='72';
  }
  const r=json(path,'private.json'),m=json(path,'result.json'),s=r.samples;
  const code=read(join(path,'yard.mjs'),'utf8'),host=read(join(path,'host.ts'),'utf8');
  assert.equal(H(code+host),m.driver);assert.equal(m.driver,r.test);
  const normalized=H(code.replace(version.source,rev.source).replace(version.web.sha256,rev.web.sha256)+host);
  assert.equal(m.arm,arm);assert.equal(m.lane,lane);assert.equal(m.source,version.source);
  assert.equal(r.source,m.source);assert.equal(r.inputs.manifest,m.web);assert.equal(m.web,version.web.sha256);
  assert.equal(r.fixed,fixed);assert.equal(m.fixed,r.fixed);
  assert.equal(r.ticks,counts[lane]);assert.equal(m.ticks,r.ticks);assert.equal(r.ticks,s.length);
  assert.equal(r.solver.steps,s.length);assert.equal(r.solver.steps,r.solver.restored+r.solver.bypass);
  assert(r.state.startsWith('PASS_')&&m.noRescueWarp&&m.proof&&m.quality===2&&m.dt===1/60);
  assert.deepEqual(m.pins,[true,true]);
  assert.equal(r.path.trace,m.physics);assert.equal(r.path.coachTrace,m.rail);
  assert.equal(hash(s.map(x=>[x.tick,x.pose,x.layer,x.active,x.scans,x.reused,x.original70,x.fallback,x.yard,x.health])),m.trace);
  // main.ts lets the rail controller own 56 boarding/standing ticks. The
  // world advances on all of them. The avatar's own game.time stands still.
  const transported=lane==='ride'?56:0;
  const owned=t=>Math.min(Math.max(t-1614,0),transported);
  assert(s.every((x,i)=>x.tick===i+1&&Math.abs(x.clock70-(x.tick-owned(x.tick))/60)<1e-8&&x.health===100&&x.solves===1&&x.outers===1&&
    x.masked===x.original70+x.extra70&&x.extra70>=0&&/^[a-f0-9]{64}$/.test(x.props70)&&/^[a-f0-9]{64}$/.test(x.save70)));
  if(arm==='A')assert(s.every(x=>x.extra70===0&&!x.reject70));
  else assert(r.solver.paths70===1395&&s[0].extra70>0);
  if(lane in fallback){
    const [t,why]=fallback[lane];assert.equal(m.fallback.tick,t);assert.equal(m.fallback.why,why);
    const first=s.find(x=>x.fallback);
    assert.equal(first.tick,t);assert(s.slice(t-1).every(x=>x.active===7784&&x.fallback===why&&x.masked===0));
  }else assert(!m.fallback&&s.every(x=>!x.fallback&&!x.bypass));
  const legacy=m.legacy??r.events.at(-1)?.legacy;
  if(lane in rail){assert.deepEqual([m.physics,m.rail],rail[lane]);assert.equal(legacy,8);}
  const projected=s.map(x=>omit(x,ignore)),same={
   normalized,driverBeforeAudit:m.baselineDriver,trace:m.trace,physics:m.physics,rail:m.rail,
   fixed,ticks:r.ticks,props:hash(s.map(x=>x.props70)),save:hash(s.map(x=>x.save70)),samples:hash(projected),
   events:hash(r.events),worldSteps:r.path.worldSteps,transported,clock:s.at(-1).clock70,legacy,fallback:m.fallback,
   firstBypass:s.find(x=>x.bypass)?.tick??null,bypass:r.solver.bypass,restored:r.solver.restored,
   queries:s.reduce((n,x)=>n+x.reads,0),active:m.active,path:hash(r.path),guards:hash(r.guards),pins:m.pins};
  const witnesses={driver:m.driver,initialExtra:s[0].extra70,lastExtra:s.at(-1).extra70,
   lastReason:s.at(-1).reject70,firstRejected:s.find(x=>x.reject70)?.tick??null};
  const check={projected,guards:r.guards,path:r.path,events:r.events,bootstrap:r.bootstrap,keys:r.candidateKeys,dock:r.dock62};
  return {same,witnesses,check,diagnostic:m.diagnostic};
 });
 assert.equal(hash(a.check),hash(b.check),lane+' state mismatch');assert.deepEqual(a.check,b.check);
 assert.deepEqual(a.same,b.same);assert.equal(a.same.normalized,a.witnesses.driver);
 const out={...a.same,A:a.witnesses,B:b.witnesses};
 if(lane==='plate'){
   assert(a.diagnostic.remoteInitiallyEnabled&&!b.diagnostic.remoteInitiallyEnabled);
   assert.deepEqual(omit(a.diagnostic,['remoteInitiallyEnabled']),omit(b.diagnostic,['remoteInitiallyEnabled']));
   out.test={remoteInitiallyEnabled:[true,false],...omit(b.diagnostic,['remoteInitiallyEnabled'])};
 }else if(['policy','sensor'].includes(lane)){
   out.test={A:a.diagnostic,B:b.diagnostic};
 }else if(lane in rail){
   out.test=b.check.events.map(e=>pick(e,['s','tick','grounded','at','speed','after','atNext','grantRefused','advanceM','held','door','rest','still','unchanged','safeReload','legacy','driftM','reopened','enabled','stepM','walkedM','queue']));
 }else{assert.deepEqual(a.diagnostic,b.diagnostic);out.test=b.diagnostic;}
 return out;
}
const file=join(dir,'edges.json');
if(publish){
 const data=Object.fromEntries(Object.keys(counts).map(lane=>[lane,sanitized(lane)]));
 const output=JSON.stringify(data,null,1)+'\n';
 if(!existsSync(file))write(file,output,{flag:'wx'});
 assert.equal(H(read(file)),H(output));
}
const cases=json(dir,'edges.json');
assert.deepEqual(Object.keys(cases),Object.keys(counts));
let total=0;
for(const [lane,c] of Object.entries(cases)){
 assert.equal(counts[lane],c.ticks);total+=2*c.ticks;
 assert.equal(c.fixed,fixed);assert.equal(c.normalized,c.A.driver);
 assert.equal(c.ticks,c.bypass+c.restored);assert.equal(c.A.initialExtra,0);assert(c.B.initialExtra>0);
 assert.equal(c.worldSteps,c.ticks);assert.equal(c.transported,lane==='ride'?56:0);
 assert(Math.abs((c.ticks-c.transported)/60-c.clock)<1e-8);assert.deepEqual(c.pins,[true,true]);
 if(lane in fallback){
  const [t,w]=fallback[lane];assert.equal(c.fallback.tick,t);assert.equal(c.fallback.why,w);
  assert.equal(c.fallback.active,7784);assert.equal(c.B.lastExtra,0);
 }else assert(!c.fallback&&!c.firstBypass&&c.bypass===0);
 if(lane in rail){assert.equal(c.legacy,8);assert.deepEqual([c.physics,c.rail],rail[lane]);}
 for(const k of ['samples','props','save','events','guards','trace','physics','path'])assert(/^[0-9a-f]{64}$/.test(c[k]));
 if(!['policy','sensor'].includes(lane))assert(!c.B.lastReason);
}
const {plate,policy,sensor,jump,cross,shape,fault,guard,brake,ride}=cases;
const p=plate.test;assert.deepEqual(p.remoteInitiallyEnabled,[true,false]);
assert(p.ray===.94&&p.ccd&&p.restoredBeforeRead&&p.awakeOnFirstApproach);
assert(p.height.length===72&&p.height[27]===.502403&&Math.min(...p.height)>.43&&Math.abs(p.height.at(-1)-.48)<.02);
for(const [c,reason] of [[policy,'coSetActiveCollisionTypes'],[sensor,'pair-policy']]){
 const {A,B}=c.test;assert(A.before===0&&B.before>0&&B.immediate===reason&&B.latch===reason&&B.next===0);
 assert.equal(A.applied,B.applied);assert.equal(A.afterRemoval,B.afterRemoval);assert.equal(B.applied,6193);
}
assert.deepEqual(jump.test,{firstInputStep:37,airborne:37,landed:118,peak:2.314108,firstAction:'jump',restored:true,legacy:0});
assert(cross.test.firstCrossing===53&&cross.test.firstOver===7784&&cross.test.halos.every(Boolean));
assert(shape.test.nativeHit&&shape.test.onReturn===7784);
assert.deepEqual(fault.test,{before:304,after:[304,304,304],active:7784});
assert(guard.test.request.sameTick&&guard.test.request.speed===0&&guard.test.request.queries===280);
assert(guard.test.revoked===426&&guard.test.motion.length===2&&guard.test.motion.every(x=>x.steps===50&&x.unlocked&&x.moved&&x.relocked));
const stop=brake.test.at(-1);assert(stop.atNext===stop.at+1&&stop.held==='user-stop'&&!stop.door&&stop.advanceM===0&&stop.still===30);
const phase=name=>ride.test.find(x=>x.s===name);
assert(phase('called').tick===1378&&phase('opened').tick===1382&&phase('seated').safeReload&&phase('ordinary-reload').reopened);
assert(phase('stand-40').driftM<.005);
console.log('PASS',Object.keys(counts).length,'paired diagnostics,',total,'ticks. Private equality checked at export.');
