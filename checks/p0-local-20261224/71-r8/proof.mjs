// Separate diagnostic. Inject timing around the original guard and retain
// its exact input and result on the private host only. Never used in ABBA.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
process.umask(0o077);
const [f,n,a,b,rec,seed,dest]=process.argv.slice(2).map(x=>resolve(x));
assert.equal(process.argv.length,9,'node proof.mjs CHECKS57 NATIVE65 WORK65 WORK71 REC SEED NEW_DIRECTORY');
const H=x=>createHash('sha256').update(x).digest('hex');
const hash=x=>H(JSON.stringify(x));
const replay=read(new URL('./replay.mjs',import.meta.url),'utf8');
assert.equal(H(replay),'b2aa78ad9005052c75283a3ca621deb64328667c468b04b37052c41d736e1abb');
const source=replay.replace("put('host.ts',host);",`
// Match exact plan boundaries. Hash, storage and comparison happen after the clock stops.
edit("      name: 'pinned-r8-world',",\`      name: 'pinned-r8-world',
      transform(code,id){
        if(!id.endsWith('/src/world/p0-owner53.ts'))return;
        const key='const plan=planner.planFrame({complete:!fault,expected,actors:rows,geometryEpoch:epochByWorld.get(w)});';
        assert.equal(code.split(key).length,2);
        return code.replace(key,'const t=performance.now();'+key+'globalThis.__proof71(performance.now()-t,rows,plan,bounded);');
      },\`);
edit('  (await mod("world/sealed-cells")).armSealedCells(phys,canvas);',\`
  report.planRecords=[];
  globalThis.__proof71=(ms,rows,plan,bounded)=>{
    report.planRecords.push({tick:report.ticks+1,ms,record:JSON.parse(JSON.stringify([rows,plan,bounded]))});
  };
  (await mod("world/sealed-cells")).armSealedCells(phys,canvas);\`);
put('host.ts',host);`);
assert.notEqual(source,replay);
mkdirSync(dest);
const run=join(dest,'paired.mjs');
write(run,source,{flag:'wx'});
write(join(dest,'bridge.mjs'),read(new URL('./bridge.mjs',import.meta.url)),{flag:'wx'});
const timing=rows=>{
  const x=rows.filter(r=>r.tick>30).map(r=>r.ms).sort((a,b)=>a-b);
  const q=f=>+x[Math.ceil(x.length*f)-1].toFixed(3);
  return {n:x.length,p50:q(.5),p95:q(.95),max:q(1),sum:+x.reduce((v,n)=>v+n,0).toFixed(3)};
};
const output={scope:'Separate instrumentation. Complete ordered row inputs, planner result, exact handle order and player-path flag compared before redaction. No browser or render.',driver:H(source)};
for(const lane of ['grass','lower']){
 const [x,y]=['A','B'].map(arm=>{
  const dir=join(dest,lane+arm);
  execFileSync(process.execPath,[run,arm,lane,f,n,arm==='A'?a:b,rec,seed,dir],{cwd:dest,stdio:['ignore','ignore','inherit']});
  return JSON.parse(read(join(dir,'private.json')));
 });
 const project=d=>d.planRecords.map(({tick,record})=>[tick,record]);
 const before=project(x),after=project(y);
 assert.equal(before.length,lane==='grass'?121:20);
 assert.equal(hash(before),hash(after));
 assert.deepEqual(before,after);
 assert(before.every(([,v])=>v[0].length===44&&!v[1].fallback&&v[1].halos.length===2));
 const state=d=>d.samples.map(r=>[r.tick,r.pose,r.clock,r.reads,r.props,r.save,r.active,r.hot,r.masked,r.reused,r.scans]);
 assert.deepEqual(state(x),state(y));
 const masks=before.map(([,v])=>v[1].handles.length);
 output[lane]={records:before.length,matchedInputsResultsAndOrder:hash(before),state:hash(state(x)),
   handlesCompared:masks.reduce((s,v)=>s+v,0),minHandles:Math.min(...masks),maxHandles:Math.max(...masks),
   A:timing(x.planRecords),B:timing(y.planRecords),hits:y.samples.at(-1).grid.hits};
}
console.log(JSON.stringify(output,null,1));
