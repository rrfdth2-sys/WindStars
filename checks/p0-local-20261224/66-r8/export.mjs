// Export numeric intervals and digests. Keep the game, logs, positions and saves private.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
process.umask(0o077);
const [work,pub]=process.argv.slice(2).map(p=>resolve(p));
const sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(process.argv.length,4,'node export.mjs WORK66 CHECKS66');
const get=p=>JSON.parse(read(join(work,p)));
function put(p,x){
 const file=join(pub,p),data=typeof x==='string'?x:JSON.stringify(x,null,2)+'\n';
 if(existsSync(file))assert.equal(sha(read(file)),sha(data),p);else write(file,data,{flag:'wx'});
}
mkdirSync(join(pub,'raw'),{recursive:true});
for(const mode of ['on','off','reverse']){
 const v=get(mode+'/verification.json');assert.equal(v.mode,mode);put('build-'+mode+'.json',v);
}
const us=['sim','cpu','rail','game','world','inner','solve','tree','index','controller','scene','school'];
const ints=['reads','active','masked','full','scans','reused','revoked'];
const detail=['prepare','points','body','scan'];
function exportRun(p,name,profile=false){
 const r=get(p+'/private.json'),meta=get(p+'/result.json'),s=r.samples;
 assert(r.state.startsWith('PASS_')&&r.fixed===meta.fixed&&s.length===meta.ticks);
 const time=profile?[...us,...detail]:us,counts=profile?[...ints,'n','calls','blocked']:ints;
 const lines=[['tick',...time.map(k=>k+'_us'),...counts,'pose'].join(',')];
 for(const row of s){
  const values=[row.tick,...time.map(k=>Math.round(row[k]*1000)),...counts.map(k=>row[k])];
  assert(values.every(n=>Number.isSafeInteger(n)&&n>=0));assert(/^[a-f0-9]{24}$/.test(row.pose));
  assert(row.solves===1&&row.outers===1&&row.health===100&&!row.fallback&&row.bypass===0);
  lines.push([...values,row.pose].join(','));
 }
 const csv=lines.join('\n')+'\n';put('raw/'+name+'.csv',csv);
 const {arm,lane,ticks,fixed,trace,driver,source,web,quality,dt,physics,legacy,proof,pins,solver,
    fallback,active,noRescueWarp,motion}=meta;
 return {arm,lane,ticks,fixed,trace,driver,source,web,quality,dt,physics,legacy,proof,pins,solver,fallback,active,noRescueWarp,motion,sha256:sha(csv)};
}
const profile={};
for(const arm of ['A','B'])profile[arm]=exportRun('profile2-'+arm,'profile-'+arm,true);
assert.equal(profile.A.trace,profile.B.trace);put('profile.json',profile);
if(existsSync(join(work,'abba/3-grass-A2/result.json'))){
 const entries={};
 for(let i=1;i<=3;i++)for(const s of ['lower','grass'])for(const j of ['A1','B1','B2','A2']){
  const key=[i,s,j].join('-');entries[key]=exportRun('abba/'+key,key);
 }
 put('native.json',entries);
}
console.log('Exported validated metrics only.');

