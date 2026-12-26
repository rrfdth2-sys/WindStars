// Only aggregate numbers, synthetic checkpoints and digests leave the private replay tree.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {json,sha,digest,prod} from './host.mjs';
export const candidate='4547f323d6a61b361c587a40cedd955c6e243688c76ae494fa39384287660ea2';
export const source={baseline:digest,candidate,webReference:prod};
export const round=x=>Number(x.toFixed(6));
export const hash=x=>sha(JSON.stringify(x));
export const pick=(obj,keys)=>Object.fromEntries(keys.split(' ').map(k=>[k,obj[k]]));
export const clean=events=>events.map(({p0,...e})=>e);
export const delta=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
export const observation=s=>[s.pos,s.ground,s.air,s.fly,s.swim,s.climb,s.health,s.action,s.speed];
const noTime=({simMs,stepMs,solveMs,rebuildMs,...row})=>row;
export function equalCounters(xs,ys){
  assert.deepEqual(xs.map(noTime),ys.map(noTime),'counter or state mismatch');
}
export function readRun(root,id){
  const x=json(join(root,id,'private.json')),rows=x.samples;
  const [v,name]=id.split('-');
  assert(x.state.startsWith('PASS_')&&(x.extension??x.lane)===name);
  assert.equal(x.source,v==='original'?source.baseline:candidate);
  assert.equal(x.inputs.manifest,prod);
  assert(x.path.noRescueWarp&&x.settlement&&x.ticks===rows.length&&x.path.worldSteps===x.ticks);
  const b=x.bootstrap;
  assert(b.active===106&&b.forgeCount===7784&&b.guarded56&&!b.publicRoute&&b.buffers.length===2&&b.buffers.every(Boolean));
  assert(b.vehicles===5&&b.lifts===2&&Math.abs(b.forgeM-1040.450733282509)<1e-8);
  let last=1;
  for(let i=0;i<rows.length;i++){
    const r=rows[i];
    assert.equal(r.tick,i+1);
    assert.equal(r.steps,i+1);
    assert.equal(r.active,b.active+r.woken-r.retired);
    assert(r.active>=2&&r.active<=7784&&r.full>=last&&r.demand<=r.explicit);
    assert.equal(r.full,1+r.explicit+r.stepBuilds);
    assert.equal(r.health,100);
    assert(r.pos.every(Number.isFinite)&&[r.speed,r.stepMs,r.solveMs,r.simMs,r.rebuildMs].every(n=>Number.isFinite(n)&&n>=0));
    assert.equal(r.active===7784,!!x.firstFallback&&x.firstFallback.tick<=r.tick);
    last=r.full;
  }
  if(x.actual){
    for(const a of x.actual)assert.equal(a.active,rows[a.tick-1].active);
    for(let i=0;i<rows.length;i++)if(!i||rows[i].active!==rows[i-1].active||!(rows[i].tick%30)){
      assert(x.actual.some(a=>a.tick===i+1));
    }
  }
  return x;
}
export function compare(a,b){
  assert.equal(a.ticks,b.ticks);assert.deepEqual(a.path,b.path);
  assert.deepEqual(a.bootstrap,b.bootstrap);assert.deepEqual(a.contacts,b.contacts);
  assert.deepEqual(clean(a.events),clean(b.events));
  const xs=a.samples.map(observation),ys=b.samples.map(observation);
  let maxDeltaM=0,unequal=0;
  xs.forEach((row,i)=>{
    const d=delta(row[0],ys[i][0]);
    if(d>0)unequal++;
    maxDeltaM=Math.max(maxDeltaM,d);
  });
  assert.deepEqual(xs,ys);
  return {ticks:a.ticks,observationsSHA:hash(xs),trace:a.path.trace,coachTrace:a.path.coachTrace,
    events:a.events.length,eventsSHA:hash(clean(a.events)),contactsEqual:true,noRescueWarp:a.path.noRescueWarp,
    unequal,maxDeltaM,endDeltaM:delta(xs.at(-1)[0],ys.at(-1)[0])};
}
export function window(x,from=1,to=x.ticks){
  assert(from>=1&&from<=to&&to<=x.ticks);
  const r=x.samples.slice(from-1,to),a=x.samples[from-2],b=r.at(-1);
  const diff=k=>b[k]-(a?.[k]??(k==='full'?1:0));
  const valid=r.filter(t=>t.active!==7784);
  const pickMax=k=>Math.max(...r.map(t=>t[k]));
  const peak=pickMax('active');
  return {start:r[0].active,peak,peakTick:r.find(t=>t.active===peak).tick,end:b.active,
    mean:round(r.reduce((n,t)=>n+t.active,0)/r.length),all:r.length-valid.length,
    selectedPeak:valid.length?Math.max(...valid.map(t=>t.selected)):null,
    reads:diff('reads'),updates:diff('full'),explicit:diff('explicit'),demand:diff('demand'),stepUpdates:diff('stepBuilds'),
    woken:diff('woken'),retired:diff('retired'),solverBypass:diff('bypass'),peakBodyMps:round(pickMax('speed'))};
}
export const pair=(a,b,from=1,to=a.ticks)=>({from,to,baseline:window(a,from,to),candidate:window(b,from,to)});
export const brief=x=>({state:x.state,ticks:x.ticks,firstFallback:x.firstFallback??null,
  updatesWithRegistration:x.samples.at(-1).full,observedActiveScans:x.actual?.length,...window(x)});
export function mark(a,b,tick){
  const u=a.samples[tick-1],v=b.samples[tick-1];
  return {tick,position:v.pos.map(round),deltaM:delta(u.pos,v.pos),baseline:u.active,candidate:v.active,
    selected:v.active===7784?null:v.selected,halos:v.active===7784?null:v.halos,ground:v.ground,fly:v.fly,action:v.action};
}
