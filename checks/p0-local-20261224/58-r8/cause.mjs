// Only instrument the pre-existing failure. Leave the caller and all guards intact.
import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {load,sub,sha,save,digest,prod} from './host.mjs';
const [lane,...paths]=process.argv.slice(2);
assert(['spawn','dash'].includes(lane)&&paths.length===5,'node cause.mjs spawn|dash CHECKS57 WORK57 RECOVERY SYNTHETIC_SEED NEW_DIR');
const [checks,work,rec,seed,out]=paths.map(x=>resolve(x));
const env=await load(checks,work,rec,seed);
const {code,original,run}=env.stage(lane,out);
const anchor='return fallback("out-of-domain-or-motion");';
const log=[
  '{const b=box({from:a.at,to:a.next,radiusM:a.radiusM});',
  ' const lo=b.min.map(x=>Math.floor(x/cellM)),hi=b.max.map(x=>Math.floor(x/cellM));',
  ' const span=lo.map((v,i)=>hi[i]-v+1);',
  ' const cause={id:a.id,role:a.role,radius:a.radiusM,cellM,span,volume:span.reduce((x,y)=>x*y,1),',
  '   valid:validBox(b),inside:!!domain&&contains(domain,b),maxCells,maxMotions,motions:motions.length,',
  '   rejectedCells:cellKeys(b,cellM)===null,occupied:cells.size,',
  '   candidates:[...byHandle.values()].filter(box=>intersects(b,box)).length,',
  '   halos:pinHalos.map(h=>intersects(b,h))};',
  ' console.error("guard-denied",JSON.stringify(cause));',
  ' (globalThis as any).__denial58=cause;',anchor,'}'
].join('\n');
let script=sub(code,'  plugins: [',[
  '  plugins: [{name:"observe-failure",enforce:"pre",transform(code,id){',
  '    if(!id.endsWith("/studio/forge/p0-playable-guarded.ts"))return null;',
  '    const anchor='+JSON.stringify(anchor)+';assert.equal(code.split(anchor).length,2);',
  '    return code.replace(anchor,()=>'+JSON.stringify(log)+');',
  '  }},'
].join('\n'));
script=sub(script,'w.step=function(...args){worldSteps++;return stepWorld.apply(this,args)};',[
  'w.step=function(...args){',
  ' const a=phys.body,t=a.translation(),n=a.nextTranslation(),u=a.linvel(),dt=w.timestep;',
  ' const speed=Math.hypot(u.x,u.y,u.z),nextM=Math.hypot(n.x-t.x,n.y-t.y,n.z-t.z);',
  ' const before=canvas.__p0SealedRead().active;',
  ' worldSteps++;const result=stepWorld.apply(this,args);',
  ' if(globalThis.__denial58&&!report.cause){',
  '   const after=canvas.__p0SealedRead();',
  '   report.cause={tick:worldSteps,before,after:after.active,reason:after.fallback,speed,dt,nextM,',
  '     action:game.action,fly:game.fly,...globalThis.__denial58};console.error("first",JSON.stringify(report.cause));',
  ' }',
  ' return result;',
  '};'
].join('\n'));
const {cause,test,...actual}=run(script),{test:prior,...expected}=original;
assert.deepEqual(actual,expected);
assert(cause.valid&&cause.inside&&cause.motions<cause.maxMotions&&cause.maxCells===8192);
assert(cause.rejectedCells&&cause.volume>cause.maxCells&&cause.cellM===6&&cause.id==='player'&&cause.role==='player');
assert.equal(cause.tick,lane==='dash'?36:45);
assert(cause.before===106&&cause.after===7784&&cause.reason==='out-of-domain-or-motion');
assert(lane==='dash'?cause.action==='lunge':cause.fly);
const result={lane,source:digest,manifest:prod,originalDriver:prior,observer:test,originalReceipt:sha(JSON.stringify(original)),
  replayTicks:actual.ticks,path:actual.path.trace,allOriginalFieldsEqualExceptDriver:true,cause};
save(join(out,'cause.json'),result);
console.log(JSON.stringify(result));
