// node paired-report.mjs r2|r3. Reproduce anonymised projection, submission and matrix checks.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
const folder=process.argv[2];
const read=name=>JSON.parse(readFileSync(join(folder,name+'.json'),'utf8'));
const run=read('run'),plan=read('inventory'),stock=read('still'),live=run.tag==='r3';
assert((live||run.tag==='r2')&&run.completed&&!run.interrupted&&!run.errors&&run.assetCount===89);
assert.equal(run.web,'809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a');
for(const z of [run.pre,run.post]){
 assert(z.pins&&z.regions===10&&z.parts===52211&&z.total===7784&&z.active===106&&!z.solver&&z.unselected);
 assert(z.q===1&&z.scale===1&&z.dpr===1&&z.visible&&z.ok&&z.offline&&z.res[0]===1280&&z.res[1]===720&&z.flags.every(x=>!x));
 assert(z.sun===10.35&&z.weather===0&&/RX\s*7700S.*D3D11/.test(z.gpu));
}
const round=v=>+v.toFixed(4),dist=(a,b)=>round(Math.hypot(a[0]-b[0],a[2]-b[2]));
const total=(a,fn=x=>x)=>a.reduce((s,x)=>s+fn(x),0),mean=(a,fn)=>round(total(a,fn)/a.length);
const all=stock.a,rows=all.slice(0,-1),dt=all.slice(1).map(x=>round(x.raf));
assert(all.every((x,i)=>x.serial===all[0].serial+i&&x.pins&&x.steps===x.solverCalls&&x.raf>0&&!x.fallback));
const report={tag:run.tag,web:run.web,launcher:run.launcherSHA,checks:run.logic,gate:run.gate,browser:run.browser,plan,
  stock:{from:rows[0].serial,to:rows.at(-1).serial,n:dt.length,step0:all[0].ownerSteps,step1:all.at(-1).ownerSteps,
  fps:round(1000*dt.length/total(dt)),p95:dt.slice().sort((a,b)=>a-b)[Math.ceil(.95*dt.length)-1],intervals:dt,
  draw:mean(rows,x=>x.draw),tri:mean(rows,x=>x.tri),frame:mean(rows,x=>x.frame),sim:mean(rows,x=>x.sim),submit:mean(rows,x=>x.render),metresXZ:dist(stock.p0,stock.p1)},
  columns:['serial','steps','moves','draw','tri','topology','same','changed','skyExact','matchedViews','versions','binds','bindDiff','unexplained','linked'],
  groupColumns:['test','reject','direct','draw','tri','key','version','space','shape','other','instances','repeat'],windows:{}};
if(live){report.columns.push('members','churn','nonM02Cells','m02Cells');report.groupColumns.push('eligible','broad','outside','unsafe')}
const phases=['mirror','screen','shadow'];
for(const name of ['stillPairs','turnPairs','walkPairs','afterPairs']){
 const z=read(name),r=z.rows;
 const out=report.windows[name]={n:r.length,metresXZ:dist(r[0].p,r.at(-1).p),full:0,groups:{},rows:[]};
 for(const [i,v] of r.entries()){
  const work=phases.flatMap(p=>v[p]);assert(v.serial===z.origin+i+1&&v.updates===2);
  for(const k of ['draw','tri'])assert.equal(total(work,b=>b[k]),v[k],name+' '+k);
  assert(work.every(g=>g.key===g.version+g.space+g.shape+g.other&&g.test>=g.reject&&g.key<=g.direct));
  if(live)assert(work.every(g=>g.eligible>=g.outside&&g.test>=g.eligible&&g.broad<=g.eligible&&g.unsafe===0));
  const complete=v.topology===0&&v.changed+v.same===(live?v.members:plan.nodes)&&v.skyExact===1&&v.changed===1&&v.matchedViews===2&&v.binds===2&&!v.bindDiff&&!v.unexplained&&!v.versions;
  if(complete)out.full++;
  out.rows.push(report.columns.map(k=>{assert(Number.isInteger(v[k])&&v[k]>=0);return v[k]}));
 }
 for(const p of phases)out.groups[p]=[0,1,2].map(j=>report.groupColumns.map(k=>total(r,v=>v[p][j][k])));
}
console.log(JSON.stringify(report));
