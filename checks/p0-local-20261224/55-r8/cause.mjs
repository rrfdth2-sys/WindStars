// Repeat the *unpatched* passenger failure with one log on the native
// planner's existing rejection path. Do not alter the decision or any bound.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
assert.equal(process.argv.length,9,'node cause.mjs C03 SOURCE CLEAN_WEB RECOVERY SEED NEW_WORK ORIGINAL_RAW_55');
const [c03,root,web,recovery,seed,work,original]=process.argv.slice(2).map(p=>resolve(p));
let runner=readFileSync(new URL('native.mjs',import.meta.url),'utf8').replace(/\r\n/g,'\n');
const hash=createHash('sha256').update(runner).digest('hex');
assert.equal(hash,'b31467a14ca140b94597e7740038e9ed8067385345b05a73000861537e82e972');
const prior=JSON.parse(readFileSync(original));
assert.equal(prior.state,'HOLD');assert.equal(prior.version,'55');
const sub=(a,b)=>{assert.equal(runner.split(a).length,2,a);runner=runner.replace(a,()=>b)};
const reject='return fallback("out-of-domain-or-motion");';
const inspect=`{
  const m={from:a.at,to:a.next,radiusM:a.radiusM},b=box(m);
  const span=b.min.map((lo,i)=>Math.floor(b.max[i]/cellM)-Math.floor(lo/cellM)+1);
  console.log('P0_CAUSE '+JSON.stringify({
    role:a.role,player:a.id==="player",radiusM:a.radiusM,cellM,span,cells:span.reduce((x,y)=>x*y,1),
    valid:validBox(b),inside:!!domain&&contains(domain,b),maxCells,maxMotions,motions:motions.length,
    rejectedCells:cellKeys(b,cellM)===null
  }));
  ${reject}
}`;
const instrument=`if(id.endsWith('/studio/forge/p0-playable-guarded.ts')){
  const marker=${JSON.stringify(reject)};
  assert.equal(code.split(marker).length,2);
  return code.replace(marker,()=>${JSON.stringify(inspect)});
}`;
const before='    "        if(!id.endsWith(\'/cartography/m02-forge-p054.local.ts\'))return null;",';
sub(before,'    '+JSON.stringify(instrument)+',\n'+before);
const point="snapshot('first-fallback');report.firstFallback=report.ownership.at(-1);";
sub(point,point+'report.actionAtGuard=game.action;');
const parse="const report=JSON.parse(line.slice('C03_REPORT '.length));";
sub(parse,parse+`
const messages=run.stdout.split('\\n').filter(v=>v.startsWith('P0_CAUSE '));
assert.equal(messages.length,1);
report.denial=JSON.parse(messages[0].slice('P0_CAUSE '.length));`);
mkdirSync(work,{mode:0o700});
const file=join(work,'guard-detail.mjs');
writeFileSync(file,runner,{flag:'wx',mode:0o600});
const result=spawnSync(process.execPath,[file,'55',c03,root,web,recovery,seed,join(work,'case')],
  {encoding:'utf8',stdio:['ignore','pipe','inherit']});
assert.equal(result.status,1);
const repeat=JSON.parse(result.stdout);
const {measurements,test:observer,actionAtGuard,denial,...actual}=repeat,
  {measurements:timings,test:reference,...expected}=prior;
assert.notEqual(observer,reference);
assert.deepEqual(actual,expected);
assert(denial&&timings.length===measurements.length);
console.log(JSON.stringify({scope:'Unpatched isolated R8 controls, read-only report at the existing guard rejection.',
  status:'HOLD',harness:hash,reference,observer,sameTrace:true,tick:prior.firstFallback.tick,
  actionAtGuard,reason:prior.firstFallback.fallback,denial},null,2));
