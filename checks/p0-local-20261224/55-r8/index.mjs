// Separate repeat for demand attribution, excluded from timing comparisons.
// Read the existing local-index observer and the first intersecting dirty leaf.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
assert.equal(process.argv.length,9,'node index.mjs C03 SOURCE CLEAN_WEB RECOVERY SEED NEW_WORK ORIGINAL_NATIVE_55');
const [c03,root,web,recovery,seed,work,original]=process.argv.slice(2).map(p=>resolve(p));
let runner=readFileSync(new URL('native.mjs',import.meta.url),'utf8').replace(/\r\n/g,'\n');
const digest=createHash('sha256').update(runner).digest('hex');
assert.equal(digest,'b31467a14ca140b94597e7740038e9ed8067385345b05a73000861537e82e972');
const before='    "        if(!id.endsWith(\'/cartography/m02-forge-p054.local.ts\'))return null;",';
assert.equal(runner.split(before).length,2);
const plug='if(id.endsWith("/world/local-index.ts"))return ('+diagnostic.toString()+')(code);';
runner=runner.replace(before,()=> '    '+JSON.stringify(plug)+',\n'+before);
const prior=JSON.parse(readFileSync(original));
assert.equal(prior.state,'PASS_NATIVE_YARD');assert.equal(prior.version,'55');
const key='deferred:l.deferred,';
assert.equal(runner.split(key).length,2);
mkdirSync(work,{mode:0o700});
const file=join(work,'native-detail.mjs');
writeFileSync(file,runner.replace(key,key+'local:l,origins:canvas.__p0Demand(),'),{flag:'wx',mode:0o600});
const proc=spawnSync(process.execPath,[file,'55-round-c03',c03,root,web,recovery,seed,join(work,'case')],
  {encoding:'utf8',stdio:['ignore','pipe','inherit']});
assert.equal(proc.status,0);
const repeat=JSON.parse(proc.stdout);
const {measurements,ownership,test:observer,...test}=repeat,
  {measurements:timings,ownership:baseline,test:reference,...expected}=prior;
assert.notEqual(observer,reference);
assert.deepEqual(test,expected);
assert.deepEqual(ownership.map(({local,origins,...row})=>row),baseline);
assert(measurements.length===timings.length);
const rows=ownership.map((r,i)=>{
  const b=ownership[i-1],cur=r.local,last=b?.local;
  assert.equal(r.fullIndexes,1+cur.stepBuilds+cur.explicit);
  assert.equal(cur.steps,cur.stepBuilds+cur.deferred);
  const delta=k=>cur[k]-(last?.[k]||0);
  const reasons=Object.fromEntries(Object.entries(cur.why).map(([k,v])=>[k,v-(last?.why?.[k]||0)]).filter(([,v])=>v));
  const direct=delta('explicit')-delta('demand'),demand=delta('demand'),postSolve=delta('stepBuilds');
  const total=r.fullIndexes-(b?.fullIndexes??1);
  assert.equal(postSolve+demand+direct,total);
  assert.equal(Object.values(reasons).reduce((n,x)=>n+x,0),postSolve+demand);
  const calls=Object.fromEntries(Object.entries(r.origins)
    .map(([k,v])=>[k,v-(b?.origins[k]||0)]).filter(([,v])=>v));
  assert.equal(Object.values(calls).reduce((n,x)=>n+x,0),reasons.intersectionWithShape??0);
  return {calls,label:r.label,steps:delta('steps'),deferred:delta('deferred'),postSolve,demand,direct,total,reasons};
});
console.log(JSON.stringify({scope:'55 round repeat with existing local-index observer. Delta counts exclude one initial build. No timing inference.',
  status:'PASS',harness:digest,observer,reference,sameTrace:true,ticks:repeat.ticks,rows},null,2));

// Unmeasured, in-memory Vite transform for the original query observer.
// Record why the extant guard asked for a rebuild. No hit or filter override.
function diagnostic(code){
  const sub=(a,b)=>{assert.equal(code.split(a).length,2,a);code=code.replace(a,()=>b)};
  const first='  function guard(name:string,';
  sub(first,`
  const sources:Record<string,number>={};
  Object.defineProperty(canvas,"__p0Demand",{value:()=>({...sources})});
  function inspectDemand(leaf?:R.Collider){
    const owner=JSON.parse(canvas.dataset.m02UnifiedYard??"null")?.dock?.serial;
    const parent=leaf?.parent();
    const kind=!leaf?"unbounded":leaf===phys.capsule?"player":
      parent&&parent.handle===owner?"mine":parent?.isDynamic()?"dynamic":"other";
    const stack=String(new Error().stack);
    const origin=stack.includes("m02-transfer-native-fixture")?(
        /\\boccupied\\b/.test(stack)?"yard-occupancy":"yard-fixture"):
      stack.includes("m02-transfer-travel")?"yard-travel":
      stack.includes("m02-loaded-lift-device")?"lift":
      stack.includes("m02-s43-carrier")?"carrier":
      stack.includes("m02-intertie-switch")?"switch":
      stack.includes("physics.ts")?"physics":"other";
    const key=origin+"/"+kind;
    sources[key]=(sources[key]??0)+1;
  }
`+first);
  const a='    stats.reads++;',b='        if(c.handle===exclude)continue;',c='    causes(invalid?"mutation":name);';
  sub(a,a+'\n    let suspect:R.Collider|undefined;');
  sub(b,b+'\n        if(name==="intersectionWithShape")suspect=c;');
  sub(c,'    if(name==="intersectionWithShape"&&!invalid)inspectDemand(suspect);\n'+c);
  return code;
}
