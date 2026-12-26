// Verify the redacted records with no game installation. --export reads the
// independent private drivers and compares the already published R8-65 prefix.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
process.umask(0o077);
const emit=process.argv[2]==='--export';
assert.equal(process.argv.length,emit?6:2,'node boundaries.mjs [--export WORK66 PUBLIC66 CHECKS65]');
const dir=emit?resolve(process.argv[4]):dirname(fileURLToPath(import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const digest=x=>sha(JSON.stringify(x));
const get=k=>read(join(dir,k),'utf8'),json=k=>JSON.parse(get(k));
const take=(x,ks)=>Object.fromEntries(ks.map(k=>[k,x[k]]));
const put=(k,v)=>{
 const b=typeof v==='string'?v:JSON.stringify(v,null,1)+'\n';
 if(emit&&!existsSync(join(dir,k)))write(join(dir,k),b,{flag:'wx'});
 assert.equal(sha(get(k)),sha(b),k);
};
const base=json('profile.json').A,on=json('build-on.json'),off=json('build-off.json');
const specs={
 'guard-A':['A-guard','guard','A',137],'guard-B':['B-guard','guard','B',137],
 'fault-A':['A-fault2','fault','A',27],'fault-B':['B-fault2','fault','B',27],
 'brake-B':['B-brake','brake','B',766],'off':['off-profile','profile','off',300],
 'residual':['A-residual','residual','A',300],'planner':['A-planner','planner','A',300]};
function cols(lane){
 const extra=lane==='residual'||lane==='planner';
 const us=['sim','cpu','rail','world','inner','solve',
   ...(lane==='residual'?['pre','guard','sweeps','close','protect']:lane==='planner'?
     ['zones','roster','actor','planner','validate','collect']:[])];
 const counts=['reads','active','masked','scans','reused','revoked','bypass','solves','outers',
   ...(extra?['covered','hot']:lane==='brake'?[]:['calls','n','blocked']),
   ...(lane==='residual'?['passes']:lane==='planner'?['reason','tight','validateCount','collectCount','sameSets']:[])];
 const head=['tick',...us.map(k=>k+'_us'),...counts,'layer','yard','fault','pose'];
 return {us,counts,head};
}
const fields=['serial','steps','owner','active','scan','reused','full','reads','programs','added','draw','tri','ground','anim','action'];
const companion='d51bad9c02037586db86f2cb68126938270b495603f6cd4077e59dd8bb4e2320';
const comparable=(r,i)=>take(r,i<14?[...fields,'label','i','metres','rise']:fields);
const metaKeys=['entry','browser','engine','assets','smoke','warm','terrain','errors','khr','size','dpr','quality',
  'weather','sun','forge','regions','bones','clips','services','schema','pins','closed','fallback',
  'legacyAbsent','offline','walkBack','input'];
if(emit){
 const file=p=>read(join(process.argv[3],p),'utf8'),privateJson=p=>JSON.parse(file(p));
 const results={};
 for(const [k,[p,lane]] of Object.entries(specs)){
   const src=privateJson(p+'/private.json'),m=privateJson(p+'/result.json');
   assert(src.state.startsWith('PASS_')&&src.test===m.driver&&src.source===m.source&&m.ticks===src.samples.length);
   assert.equal(m.driver,sha(file(p+'/yard.mjs')+file(p+'/host.ts')));
   const {us,counts,head}=cols(lane),lines=[head.join(',')];
   for(const row of src.samples){
     const a=[row.tick,...us.map(f=>Math.round(row[f]*1000)),...counts.map(f=>row[f])];
     assert(a.every(n=>Number.isSafeInteger(n)&&n>=0)&&row.health===100);
     assert(['L0','L+1'].includes(row.layer)&&['wait','coach','brake-both'].includes(row.yard));
     assert(['','shape-change:setRadius'].includes(row.fallback)&&/^[a-f0-9]{24}$/.test(row.pose));
     lines.push([...a,row.layer,row.yard,+!!row.fallback,row.pose].join(','));
   }
   const data=lines.join('\n')+'\n';put('raw/'+k+'.csv',data);
   const out=take(m,['arm','lane','ticks','fixed','trace','driver','source','web','quality','dt','physics','rail',
     'legacy','proof','pins','solver','active','noRescueWarp']);
   out.fallback=m.fallback?take(m.fallback,['tick','active','why']):null;
   if(lane==='guard'||lane==='fault')out.diagnostic=m.diagnostic;
   if(lane==='brake')out.emergency=take(m.emergency,['at','speed','after','atNext','advanceM','held','door','rest','still','unchanged']);
   if(lane==='residual'||lane==='planner')out.guard=take(src.guards.guard,
     ['owned','bodies','dynamics','kinematic','groups','vehicles','lifts','plans','checks','covered','fallbacks']);
   results[k]={...out,sha256:sha(data)};
 }
 const oldData=read(join(process.argv[5],'q2-launch.json'));assert.equal(sha(oldData),companion);
 const old=JSON.parse(oldData);assert.equal(old.version,'65');assert.equal(old.web,base.web);
 const q=privateJson('prefix/prefix.json'),stage=privateJson('stage.json');
 assert.equal(sha(file('prefix/short-driver.mjs')),q.prefixDriver);
 assert.equal(sha(file('launch66/play.mjs')),stage.launcher);
 assert.equal(sha(file('launch66/dash.mjs')),stage.dash);
 assert.equal(sha(file('launch66/Start-WindStars.cmd')),stage.start);
 assert.deepEqual(take(q,metaKeys),take(old,metaKeys));
 assert.deepEqual(Object.keys(q).sort(),[...Object.keys(old).filter(k=>!['repeatOffset','repeatHeight','betweenSteps'].includes(k)),'prefixDriver'].sort());
 for(const r of q.rows)assert.deepEqual(Object.keys(r),Object.keys(old.rows[0]));
 put('stage.json',file('stage.json'));put('q2-prefix.json',file('prefix/prefix.json'));
 put('boundaries.json',{results,stage:sha(get('stage.json')),prefix:sha(get('q2-prefix.json')),
   reference:{sha256:companion,source:old.web,common:take(old,metaKeys),rows:old.rows.slice(0,15).map(comparable)}});
}
const proof=json('boundaries.json'),all=proof.results,replays={};
const stage=json('stage.json'),q=json('q2-prefix.json'),ref=proof.reference;
assert.equal(proof.stage,sha(get('stage.json')));assert.equal(proof.prefix,sha(get('q2-prefix.json')));
assert.equal(stage.oldWeb,base.web);assert.equal(stage.web,on.web.sha256);assert.equal(q.launcher,stage.launcher);
assert(stage.verified&&stage.unchangedRuntime===17&&stage.items===100&&stage.profile==='R8-66'&&stage.checkReference==='R8-65');
assert.equal(stage.launcher,'291db76e251fb4de0ab6fc081a438110f2dbf84e5e886d3d8b53e43c984fa532');
assert.equal(stage.dash,'6c91df447012e078be6b47be567cd9411ac2139dfbb93a929fd10f4cf60a75a9');
assert.equal(q.prefixDriver,'ecf79b854b12431dd382c6fd7c20bd4828f62a880fe81005a84eb52258d7aa70');
assert.equal(ref.sha256,companion);assert.equal(ref.source,base.web);assert.deepEqual(ref.common,take(q,metaKeys));
assert(q.compare.prefixOnly&&q.version==='66'&&q.web===stage.web&&q.offline&&q.legacyAbsent&&q.terrain&&!q.warm&&!q.smoke);
assert(q.engine.includes('SwiftShader')&&q.quality===2&&q.dpr===1&&q.weather===0&&q.sun===10.35);
assert.deepEqual(q.size,[1280,720]);assert.equal(q.rows.length,15);assert.equal(ref.rows.length,15);
assert(!q.errors.length&&q.pins===2&&q.closed&&!q.fallback&&q.forge===52211&&q.services===3);
assert.deepEqual(q.rows.slice(8,11).map(x=>x.active),[106,1181,2119]);
assert.equal(q.segments[1].metres,2.83);
for(const [i,r] of q.rows.entries()){
 assert.equal(r.steps,6);assert.equal(r.scan,6*232);assert.equal(r.reused,6*1182);
 assert(r.ground&&r.draw>0&&r.tri>0&&r.sim>0);
 assert.deepEqual({...comparable(r,i),reads:r.reads+304*r.steps},ref.rows[i]);
 if(i<8)assert.equal(r.reads,443);
}
function decode(data,header){
 const lines=data.trimEnd().split('\n'),head=lines.shift().split(',');
 if(header)assert.deepEqual(head,header);
 return lines.map(line=>{
   const a=line.split(',');assert.equal(a.length,head.length);
   return Object.fromEntries(head.map((key,j)=>{
     if(['layer','yard','pose'].includes(key))return [key,a[j]];
     assert(/^\d+$/.test(a[j])&&Number.isSafeInteger(+a[j]));return [key.replace(/_us$/,''),+a[j]];
   }));
 });
}
const same=(a,b,keys)=>assert.deepEqual(a.map(x=>take(x,keys)),b.map(x=>take(x,keys)));
const pinned=decode(get('raw/profile-A.csv'));
const shared=['tick','pose','reads','active','masked','scans','reused','revoked'];
for(const [k,[,lane,arm,ticks]] of Object.entries(specs)){
 const m=all[k],data=get('raw/'+k+'.csv'),rows=replays[k]=decode(data,cols(lane).head);
 assert.equal(sha(data),m.sha256);assert.equal(m.lane,lane);assert.equal(m.arm,arm);assert.equal(m.ticks,ticks);
 assert.equal(m.source,arm==='A'?base.source:on.source);assert.equal(m.web,arm==='A'?base.web:arm==='B'?on.web.sha256:off.web.sha256);
 assert.equal(m.fixed,base.fixed);assert.equal(m.dt,1/60);assert.equal(m.quality,2);
 assert(m.proof&&m.noRescueWarp&&m.solver===ticks&&rows.length===ticks);assert.deepEqual(m.pins,[true,true]);
 assert.deepEqual(m.active,[Math.min(...rows.map(x=>x.active)),Math.max(...rows.map(x=>x.active))]);
 assert.equal(m.trace,digest(rows.map(r=>[r.tick,r.pose,r.layer,r.active,r.scans,r.reused,r.masked,r.fault?'shape-change:setRadius':'',r.yard,100])));
 for(const [i,r] of rows.entries()){
   assert.equal(r.tick,i+1);assert(/^[a-f0-9]{24}$/.test(r.pose));
   assert(r.cpu>0&&r.sim>=r.rail+r.world-2&&r.world>=r.inner&&r.inner>=r.solve&&r.solves===1&&r.outers===1);
   const fail=lane==='fault'&&i>=24;
   assert.equal(r.fault,+fail);assert.equal(r.bypass,fail?i-23:0);
   if(lane==='guard'||lane==='fault'){
     assert.equal(r.calls,1);assert.equal(r.active,fail?7784:106);
     const intr=lane==='guard'&&i>=133;
     const moving=lane==='guard'&&((i>=30&&i<79)||(i>=80&&i<129));
     const idle=arm==='B'&&!moving&&!fail&&!(intr&&i>=134);
     assert.equal(r.n,idle?0:intr?280:304);assert.equal(r.blocked,idle?7:+intr);
     assert.equal(r.revoked,lane==='guard'&&i>=30?426:0);
     assert.equal(r.yard,intr&&i>=134?'brake-both':'wait');
   }
 }
 if(lane!=='fault')assert.equal(m.fallback,null);
 else assert.deepEqual(m.fallback,{tick:25,active:7784,why:'shape-change:setRadius'});
 if(lane==='profile'||lane==='residual'||lane==='planner'){
   assert.equal(m.trace,base.trace);assert.equal(m.physics,base.physics);
   same(rows,pinned,lane==='profile'?[...shared,'n','calls','blocked']:shared);
 }
}
for(const key of ['guard','fault']){
 const a=all[key+'-A'],b=all[key+'-B'];for(const f of ['trace','physics','rail','fallback'])assert.deepEqual(a[f],b[f]);
 const rows=replays[key+'-A'],other=replays[key+'-B'];
 rows.forEach((r,i)=>assert.equal(r.reads-other[i].reads,r.n-other[i].n));
 if(key==='guard'){
   for(const f of ['events','motion','revoked','mechanism','request'])assert.deepEqual(a.diagnostic[f],b.diagnostic[f]);
   assert.deepEqual(b.diagnostic.motion,['store','through'].map(target=>({target,steps:50,unlocked:true,moved:true,relocked:true,full:49})));
   assert.equal(b.diagnostic.revoked,426);
   assert.deepEqual(b.diagnostic.request,{reason:'route-blocked-or-storage-full',sameTick:true,speed:0,queries:280});
   assert.deepEqual(b.diagnostic.events.map(x=>[x.label,x.queries,x.blocked]),
     [['public-extra-arg',304,0],['idle-reset',304,0],['public-intrusion',280,1],['stale-reset',280,1],['public-clear',304,0]]);
   assert.deepEqual(b.diagnostic.initial,[0,7]);assert.deepEqual(b.diagnostic.afterLock,[0,7]);
   assert.equal(b.diagnostic.idleWithObstacle,7);assert.equal(a.diagnostic.idleWithObstacle,1);
 }else{
   for(const m of [a,b])assert.deepEqual(m.diagnostic,{before:m===a?304:0,after:[304,304,304],active:7784});
 }
}
assert.deepEqual(all['brake-B'].emergency,{at:734,speed:0.454294467544242,after:0,atNext:735,advanceM:0,held:'user-stop',door:false,rest:0,still:30,unchanged:8});
assert.equal(all['brake-B'].legacy,8);assert.equal(all['brake-B'].rail,'508a7dc9388392b831eb81904d084181f5f6ccabc195634044ce81bb2cdaa97d');
const u=replays.residual,p=replays.planner;
same(u,p,['covered','hot',...shared]);assert.deepEqual(all.residual.guard,all.planner.guard);
assert.deepEqual(all.residual.guard,{owned:7784,bodies:1414,dynamics:18,kinematic:1395,groups:37,vehicles:5,lifts:2,plans:121,checks:301,covered:180,fallbacks:0});
for(const [i,x] of p.entries()){
 const y=u[i],covered=x.covered-(p[i-1]?.covered??0);
 assert([0,1].includes(covered));assert.equal(y.passes,1);
 assert(Math.abs(y.world-y.inner-y.pre)<=2&&y.pre>=y.guard&&y.guard>=y.sweeps+y.close+y.protect-2);
 assert.equal(x.validateCount,x.collectCount);assert.equal(x.sameSets,covered?0:43);
 assert.equal(x.reason===0,!!covered);assert([0,1,3,7].includes(x.reason));
 assert.equal(x.planner>0,!covered);assert.equal(x.collectCount>0,!covered);assert(x.planner>=x.validate+x.collect-2);
 assert(x.tight<=1);
}
const stat=(rows,k)=>{
 const v=rows.map(r=>r[k]).sort((a,b)=>a-b);
 const ms=z=>+(z/1000).toFixed(3);
 return {p50:ms(v[Math.ceil(v.length*.5)-1]),p95:ms(v[Math.ceil(v.length*.95)-1]),mean:ms(v.reduce((a,b)=>a+b,0)/v.length)};
};
const report={};
for(const [k,[a,b]] of Object.entries({all:[30,300],idle:[30,108],dash:[108,156],walk:[222,252],flight:[270,300]})){
 const s=p.slice(a,b),v=u.slice(a,b),plans=s.filter(x=>x.reason),busy=v.filter((x,i)=>s[i].reason),hits=v.filter((x,i)=>!s[i].reason);
 const times=(rows,keys)=>Object.fromEntries(keys.map(key=>[key,stat(rows,key)]));
 const close=['guard','pre','sweeps','close','protect'];
 report[k]={steps:s.length,reused:hits.length,planned:busy.length,playerFirst:plans.filter(x=>x.reason===3).length,
    dynamicFirst:plans.filter(x=>x.reason===7).length,slack:plans.filter(x=>x.tight===1).length,
    duplicateLists:plans.reduce((a,r)=>a+r.sameSets,0),duplicateKeys:plans.reduce((a,r)=>a+r.collectCount,0),
    outer:times(v,[...close,'solve']),hit:times(hits,close),replan:times(busy,close),
    proof:times(s,['roster','actor','zones']),planner:times(plans,['planner','validate','collect'])};
}
assert(report.all.planned===106&&report.all.duplicateKeys===1503645&&report.idle.dynamicFirst===22);
put('remaining.json',report);
console.log('PASS',Object.keys(specs).length,'diagnostics,',q.rows.length,'launcher frames,',report.all.planned,
 'replans,',report.all.duplicateLists,'equal cell-key sequences,',report.all.duplicateKeys,'repeated keys');
